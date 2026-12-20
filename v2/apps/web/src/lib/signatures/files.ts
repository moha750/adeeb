/**
 * **ملفّاتُ التواقيع** (محمد ٢٠٢٦-١٢-٠٥): في دلو R2 المغلق نفسِه الذي لمرفقات الاستبيان وملفّات المهامّ وصور التقارير، برابط
 * الرفع الموقَّع نفسِه وقارئه وكانسه (`lib/surveys/files`)، تحت مجلّدٍ لا يمسّ غيرَه: `signatures/<صاحبه>/<uuid>.png`.
 *
 * التوقيعُ خاصٌّ بصاحبه: لا يُقرأ إلّا برابطٍ قصير العمر يصكّه الخادمُ لصاحبه (`mySignature`) أو لمن يرى إنذارًا وقّع به
 * (`lib/signatures/read.ts`). والمسارُ يصنعه الخادم، والقاعدةُ تحفظه وتردّ ما يُحذف (`save_my_signature`).
 */
import "server-only";
import {
  SURVEY_FILES_READY, deleteBucketFiles, headSurveyFile, presignSurveyRead, presignSurveyUpload, sweepBucketFolder,
} from "@/lib/surveys/files";
import { SIGNATURE_TYPE, isAnySignatureKey, isSignatureKey, readPngSize, signatureFolder } from "./rules";

export const SIGNATURE_FILES_READY = SURVEY_FILES_READY;

/** مسارٌ جديدٌ لتوقيع صاحبه: الخادمُ يصنعه لا المتصفّح، والامتدادُ ثابت. */
export const signatureKey = (userId: string) => `${signatureFolder(userId)}${crypto.randomUUID()}.png`;

/** رابطُ رفعٍ موقَّعٌ عشرَ دقائق، والنوعُ موقَّعٌ معه فلا يُرفع به غيرُ PNG. */
export const presignSignatureUpload = (key: string) => presignSurveyUpload(key, SIGNATURE_TYPE);

/** رابطُ قراءةٍ (ساعةٌ واحدة) لمسار توقيعٍ، لا لغيره. */
export async function signSignatureRead(key: string | null | undefined): Promise<string | null> {
  if (!key || !isAnySignatureKey(key)) return null;
  return presignSurveyRead(key, "توقيع.png").catch(() => null);
}

/** ما في الدلو فعلًا لهذا المسار (حجمُه ونوعُه من الدلو لا من المتصفّح)، إن كان من مجلّد صاحبه. */
export async function headSignature(userId: string, key: string) {
  if (!isSignatureKey(userId, key)) return null;
  return headSurveyFile(key);
}

/**
 * **أبعادُ الصورة من الدلو نفسِه**: أوّلُ ٢٤ بايتًا وحدها (طلبُ مدًى)، فيُعرف أنّها PNG حقًّا وكم عرضُها. والرابطُ يُصكّ للخادم
 * ويُرمى بعد الطلب.
 */
export async function readSignatureHeader(userId: string, key: string): Promise<{ width: number; height: number } | null> {
  if (!isSignatureKey(userId, key)) return null;
  const url = await presignSurveyRead(key, "توقيع.png").catch(() => null);
  if (!url) return null;
  const res = await fetch(url, { headers: { Range: "bytes=0-23" }, cache: "no-store" }).catch(() => null);
  if (!res || !res.ok) return null;
  return readPngSize(new Uint8Array(await res.arrayBuffer()));
}

/**
 * **كنسُ يتامى صاحبٍ واحد**: صورةٌ رُفعت ولم تُحفظ (أُغلقت الصفحةُ، أو رُفضت الصورة) ومضى عليها يوم. و`kept` كلُّ ما تحفظه
 * القاعدةُ له (الحاليُّ وما وقّع به إنذار)، فلا يُمسّ منه شيء. يُنادى عند كلّ طلب رفعٍ للصاحب نفسِه.
 */
export async function sweepSignatures(userId: string, kept: ReadonlySet<string>): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(userId)) return;
  await sweepBucketFolder(signatureFolder(userId), kept, 24 * 60 * 60 * 1000);
}

/** حذفُ تواقيع ردّتها القاعدةُ (استُبدلت ولا يشير إليها إنذار). لا يُحذف إلّا ما تحت `signatures/`. */
export async function dropSignatures(keys: string[]): Promise<void> {
  const mine = keys.filter(isAnySignatureKey);
  if (mine.length) await deleteBucketFiles(mine).catch(() => false);
}
