import "server-only";
import type { CurrentAdmin } from "./auth";
import { service } from "./volunteering";

/** من صدّر: صاحبُ الجلسة الحقيقيّ ولو كان يعاين بعين غيره — اسمُه في الملفّ كاسمه في السجلّ */
export const issuerOf = (admin: Pick<CurrentAdmin, "fullName" | "viewAs">): string | null =>
  (admin.viewAs ? admin.viewAs.realName : admin.fullName)?.trim() || null;

export const NOT_LOGGED = "تعذّر تسجيلُ التنزيل، فلم يُجهَّز الملفّ. حاول مرّةً أخرى.";

/**
 * **سجلُّ التصدير** (`activity_log`): من صدّر أيَّ ملفٍّ ومتى وما فيه — مصدرٌ واحدٌ لكلّ ملفٍّ يخرج من البوّابة (محمد ٢٠٢٦-١٢-٢٣، وكان
 * للمتطوّعين وحدهم). **ويُنادى قبل أن يخرج الملفّ**: إن أعاد `false` لم يخرج (`NOT_LOGGED`)، فالملفُّ الذي لا يُعرف من أخرجه لا يخرج.
 * والفاعلُ صاحبُ الجلسة الحقيقيّ، ومن عاينه في التفاصيل. ولا تُكتب في التفاصيل بياناتُ من في الملفّ: عددُهم والاختيارُ يكفيان.
 */
export async function logExport(
  admin: Pick<CurrentAdmin, "id" | "viewAs">,
  entry: { action: `export_${string}`; targetType: string; targetId: string; details: Record<string, unknown> },
): Promise<boolean> {
  const sb = service();
  if (!sb) return false;
  const { error } = await sb.from("activity_log").insert({
    user_id: admin.viewAs?.realId ?? admin.id,
    action_type: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId,
    details: { ...entry.details, ...(admin.viewAs ? { previewed_as: admin.id } : {}) },
  });
  return !error;
}
