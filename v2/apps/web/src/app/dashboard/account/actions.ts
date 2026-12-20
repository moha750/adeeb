"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isNameStyle } from "@/lib/personName";

export type NameStyleResult = { ok: boolean; message: string };

const ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "جلستك غير صالحة، سجّل دخولك من جديد.",
  BAD_STYLE: "اختر واحدًا من الأشكال الثلاثة.",
  NO_PROFILE: "ما لقينا حسابك، أكمل بياناتك أولًا.",
};
/** الدالّةُ أو العمودُ مفقودان: الترحيلُ لم يُطبَّق بعد — تُقال جملةً لا رمزًا (كرفة) */
const NOT_MIGRATED = "اختيار شكل الاسم مو جاهز الحين. أبلغ قسم نظم المعلومات.";
const migrationGap = (code?: string) => ["PGRST202", "42883", "42703"].includes(code ?? "");

/**
 * **اسمُك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): يختار صاحبُ الحساب كيف يظهر اسمُه للناس.
 *
 * بدالّة القاعدة `set_my_name_style` وهي تعرف الفاعلَ من `auth.uid()`، فلا معرّفَ يُمرَّر من المتصفّح. والعميلُ `createClient`
 * (لا `createSessionClient`): في «المعاينة كعضو» يحمل رمزَ المُعايَن، فيختار عنه كما تفعل سائرُ سطور حسابه (المعاينةُ كاملة،
 * المالك ٢٠٢٦-١١-٢٠). و`null` يُرجعه إلى الافتراضيّ.
 */
export async function setMyNameStyle(style: string | null): Promise<NameStyleResult> {
  if (style !== null && !isNameStyle(style)) return { ok: false, message: ERRORS.BAD_STYLE };
  const sb = await createClient();
  const { data, error } = await sb.rpc("set_my_name_style", { p_style: style });
  if (error) return { ok: false, message: migrationGap(error.code) ? NOT_MIGRATED : "صار خلل، حاول مرة ثانية." };
  const r = (data ?? {}) as { ok?: boolean; code?: string };
  if (!r.ok) return { ok: false, message: ERRORS[r.code ?? ""] ?? "صار خلل، حاول مرة ثانية." };
  // الاسمُ المختارُ يظهر في رفة وفي حسابك
  revalidatePath("/dashboard/account");
  revalidatePath("/dashboard/rafa", "layout");
  return { ok: true, message: "حُفظ، وصار اسمك يظهر بهذا الشكل." };
}
