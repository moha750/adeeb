"use server";

/**
 * **توقيعي: يرفعه صاحبُه ويحفظه ويزيله من حسابه** (محمد ٢٠٢٦-١٢-٠٥) — تناديها صفحةُ الحساب لاحقًا.
 *
 * **بجلسة صاحبها الحقيقيّة لا بالمعاينة ولا بمفتاح الخدمة**: دوالُّ القاعدة تعرف الفاعلَ من `auth.uid()`، والعميلُ
 * `createSessionClient` لا `createClient`. فالمعاينةُ (`lib/view-as.ts`) تقرأ وتفعل باسم المُعايَن في كلّ شيء، إلّا أن ترفع
 * توقيعَه أو تمحوه: التوقيعُ خطُّ يد صاحبه على أوراق النادي، فلا يُعار. ومن أراد غيرَ ذلك بدّل العميلَ في `session()` وحدها.
 *
 * والرفعُ في خطوتين كملفّات المهامّ وصور التقارير: `requestSignatureUpload` يصكّ رابطًا يرفع إليه الجهازُ مباشرةً، ثمّ
 * `saveSignature` يقرأ ما في الدلو فعلًا (الحجمَ والنوعَ ورأسَ الصورة) قبل أن تحفظه القاعدة. والخادمُ يعيد كلَّ فحص.
 */
import { revalidatePath } from "next/cache";
import { getSessionAdmin } from "@/lib/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { inlineSignature } from "./read";
import {
  SIGNATURE_FILES_READY, dropSignatures, headSignature, presignSignatureUpload, readSignatureHeader,
  signatureKey, sweepSignatures,
} from "./files";
import {
  SIGNATURE_MAX_BYTES, SIGNATURE_TYPE, isSignatureKey, isSigningRole, signatureProblem, signatureSizeProblem,
  type SigningRole,
} from "./rules";

export type SignatureResult = { ok: boolean; message: string };
export type SignatureUploadTicket = SignatureResult & { url?: string; key?: string };
export type MySignature = SignatureResult & {
  /**
   * الدورُ الموقِّع الذي يشغله الآن (القيادةُ يوقّع بها كلَّ إنذار، والإشرافُ والرئاستان ما أصدره)، أو `null`: لا يرفع توقيعًا،
   * وله أن يزيل ما رفعه من قبل.
   */
  role: SigningRole | null;
  /**
   * هل يرفع توقيعًا؟ شاغلُ دورٍ موقِّع، أو من يملك إصدارَ الإنذار ولو بلا مقعد: من أصدر وقّع، ولا يُصدَر إنذارٌ بلا توقيعه
   * (قرار محمد ٢٠٢٦-١٢-٠٥)، فلا يُردّ عن الإصدار لتوقيعٍ لا بابَ له إليه (`_may_sign`).
   */
  maySign: boolean;
  signature: { url: string | null; size: number; createdAt: string } | null;
};

const ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "جلستك غير صالحة، سجّل دخولك من جديد.",
  NOT_A_SIGNER: "التوقيع لمن يصدر الإنذارات أو يوقّعها: قيادة الموارد البشرية ومشرفوها والرئيسان.",
  BAD_PATH: "ما وصلت الصورة كما يجب، ارفعها مرة ثانية.",
  TOO_LARGE: "الصورة أكبر من 2 ميغابايت، صغّرها وجرّب.",
  ALREADY_SAVED: "هذا التوقيع محفوظ من قبل.",
  NOTHING: "ما عندك توقيع محفوظ.",
};
const NOT_READY = "رفع التوقيع غير متاح الآن، أبلغ الإدارة.";
const TRY_AGAIN = "صار خلل، حاول مرة ثانية.";

type Mine = { ok?: boolean; code?: string; role?: string | null; may_sign?: boolean; current?: { path: string; size: number; created_at: string } | null; kept?: string[] };

async function session() {
  const me = await getSessionAdmin();
  if (!me) return null;
  return { me, sb: await createSessionClient() };
}

async function readMine(sb: Awaited<ReturnType<typeof createSessionClient>>): Promise<Mine | null> {
  const { data, error } = await sb.rpc("my_signature");
  if (error) return null;
  return (data ?? null) as Mine | null;
}

/** **رابطُ رفع التوقيع** — لمن يوقّع (`_may_sign`). يُطلب ساعةَ تُختار الصورة، والمسارُ يصنعه الخادم في مجلّد صاحبه. */
export async function requestSignatureUpload(input: { type: string; size: number }): Promise<SignatureUploadTicket> {
  if (!SIGNATURE_FILES_READY) return { ok: false, message: NOT_READY };
  const problem = signatureProblem(input.type, input.size);
  if (problem) return { ok: false, message: problem };

  const s = await session();
  if (!s) return { ok: false, message: ERRORS.NOT_AUTHENTICATED };
  const mine = await readMine(s.sb);
  if (!mine) return { ok: false, message: TRY_AGAIN };
  if (!mine.ok) return { ok: false, message: ERRORS[mine.code ?? ""] ?? TRY_AGAIN };
  if (!mine.may_sign) return { ok: false, message: ERRORS.NOT_A_SIGNER };

  // كنسُ يتاماه قبل أن يُضاف إليها (ما رُفع ولم يُحفظ ومضى عليه يوم)
  await sweepSignatures(s.me.id, new Set(mine.kept ?? [])).catch(() => {});
  const key = signatureKey(s.me.id);
  const url = await presignSignatureUpload(key);
  return url ? { ok: true, message: "", url, key } : { ok: false, message: "تعذّر تجهيز الرفع، حاول مرة ثانية." };
}

/**
 * **حفظُ التوقيع بعد رفعه**: ما في الدلو يُقرأ من الدلو (الحجمُ والنوعُ وأبعادُ الصورة)، ثمّ تحفظه القاعدةُ توقيعًا حاليًّا وتردّ
 * ما استُبدل ولا يشير إليه إنذار، فيُحذف من الدلو. وما يشير إليه إنذارٌ يبقى: ورقةُ ذلك اليوم تحمله.
 */
export async function saveSignature(input: { key: string }): Promise<SignatureResult> {
  if (!SIGNATURE_FILES_READY) return { ok: false, message: NOT_READY };
  const s = await session();
  if (!s) return { ok: false, message: ERRORS.NOT_AUTHENTICATED };
  const key = String(input.key ?? "");
  if (!isSignatureKey(s.me.id, key)) return { ok: false, message: ERRORS.BAD_PATH };

  const head = await headSignature(s.me.id, key);
  if (!head) return { ok: false, message: "ما وصلت الصورة، ارفعها مرة ثانية." };
  const reject = async (message: string): Promise<SignatureResult> => {
    await dropSignatures([key]);
    return { ok: false, message };
  };
  if (head.type !== SIGNATURE_TYPE) return reject("التوقيع يُرفع صورة PNG فقط.");
  if (!(head.size > 0) || head.size > SIGNATURE_MAX_BYTES) return reject(ERRORS.TOO_LARGE);
  const dims = signatureSizeProblem(await readSignatureHeader(s.me.id, key));
  if (dims) return reject(dims);

  const { data, error } = await s.sb.rpc("save_my_signature", { p_path: key, p_size: head.size });
  if (error) return { ok: false, message: TRY_AGAIN };
  const r = (data ?? {}) as { ok?: boolean; code?: string; drop?: string[] };
  if (!r.ok) {
    // ما لم يُحفظ لا يبقى في الدلو، إلّا أن يكون محفوظًا من قبل
    if (r.code !== "ALREADY_SAVED") await dropSignatures([key]);
    return { ok: false, message: ERRORS[r.code ?? ""] ?? TRY_AGAIN };
  }
  await dropSignatures(r.drop ?? []);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "حُفظ توقيعك، وبيظهر على الإنذارات اللي تصدر من اليوم." };
}

/** **إزالةُ توقيعي**: لا يوقّع به إنذارٌ بعد اليوم، وما وقّع به من قبل يبقى عليه. */
export async function removeSignature(): Promise<SignatureResult> {
  const s = await session();
  if (!s) return { ok: false, message: ERRORS.NOT_AUTHENTICATED };
  const { data, error } = await s.sb.rpc("remove_my_signature");
  if (error) return { ok: false, message: TRY_AGAIN };
  const r = (data ?? {}) as { ok?: boolean; code?: string; drop?: string[] };
  if (!r.ok) return { ok: false, message: ERRORS[r.code ?? ""] ?? TRY_AGAIN };
  await dropSignatures(r.drop ?? []);
  revalidatePath("/dashboard", "layout");
  return { ok: true, message: "أُزيل توقيعك. الإنذارات اللي صدرت قبل تبقى بتوقيعها." };
}

/** **توقيعي الآن** ودوري الموقِّع — برابط قراءةٍ ساعةً واحدة لصاحبه وحده. */
export async function mySignature(): Promise<MySignature> {
  const none = { role: null, maySign: false, signature: null };
  const s = await session();
  if (!s) return { ok: false, message: ERRORS.NOT_AUTHENTICATED, ...none };
  const mine = await readMine(s.sb);
  if (!mine) return { ok: false, message: TRY_AGAIN, ...none };
  if (!mine.ok) return { ok: false, message: ERRORS[mine.code ?? ""] ?? TRY_AGAIN, ...none };

  const role = isSigningRole(mine.role) ? mine.role : null;
  const maySign = !!mine.may_sign;
  const cur = mine.current;
  if (!cur) return { ok: true, message: "", role, maySign, signature: null };
  return {
    ok: true,
    message: "",
    role,
    maySign,
    signature: { url: await inlineSignature(cur.path), size: cur.size, createdAt: cur.created_at },
  };
}
