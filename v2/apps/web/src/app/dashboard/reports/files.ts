/**
 * **صورُ التقارير** (٢٠٢٦-١٢-٠٥): في دلو R2 المغلق نفسِه الذي لمرفقات الاستبيان وملفّات المهامّ، برابط الرفع الموقَّع نفسِه وقارئه وكانسه
 * (`lib/surveys/files`)، تحت مجلّدٍ لا يمسّ غيرَه: `reports/<الكاتب>/<uuid>.<امتداد>`. والمستندُ يحفظ المسارَ، و`save_report` ترفض
 * مسارًا ليس في مجلّد كاتبه.
 *
 * لا تُقرأ صورةٌ إلّا برابطٍ قصير العمر يصكّه الخادمُ لمن يرى التقرير (`getReport`). **والمجلّدُ للكاتب لا للتقرير**: صورةُ التقرير
 * الجديد تُرفع قبل أن يُحفظ فيُعرف معرّفُه، والكاتبُ لا يتبدّل.
 */
import "server-only";
import {
  SURVEY_FILES_READY, deleteBucketFiles, headSurveyFile, presignSurveyRead, presignSurveyUpload, sweepBucketFolder,
} from "@/lib/surveys/files";
import { REPORT_IMAGE_EXT, isReportImageKey, type ImageUrls } from "@/lib/reports/doc";

export const REPORT_FILES_READY = SURVEY_FILES_READY;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const folder = (authorId: string) => `reports/${authorId}/`;
/** مسارُ صورةٍ في مجلّد أيّ كاتب: `reports/<كاتب>/<uuid>.<امتداد>` (الصيغةُ نفسُها في `save_report`) */
const ANY_KEY = /^reports\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/** مسارٌ جديدٌ لصورةٍ في تقارير كاتب: النوعُ يقرّر الامتداد، والخادمُ يصنعه لا المتصفّح */
export const reportImageKey = (authorId: string, type: string) => `${folder(authorId)}${crypto.randomUUID()}.${REPORT_IMAGE_EXT[type]}`;

export const presignReportUpload = presignSurveyUpload;

/**
 * روابطُ القراءة لصور تقرير (ساعةٌ واحدة) — لكلّ مسارٍ بصيغتنا في مستنده، **من أيّ مجلّد كاتب** (رؤيةُ محمد ٢٠٢٦-١٢-٠٧، البند ٤): القائدُ
 * ونائبُه يكتبان التقريرَ نفسَه، فصورُه من مجلّديهما. والمستندُ نفسُه هو الحارس: `save_report` لا تقبل صورةً إلّا من مجلّد حافظها أو
 * صورةً في المستند المحفوظ قبلها، ولا تُصكّ الروابطُ إلّا لمن ثبت أنّه يرى التقرير (`getReport`).
 */
export async function signReportImages(keys: string[]): Promise<ImageUrls> {
  const ok = [...new Set(keys)].filter((k) => ANY_KEY.test(k));
  const signed = await Promise.all(ok.map(async (k) => [k, await presignSurveyRead(k, `صورة.${k.split(".").pop()}`).catch(() => null)] as const));
  return Object.fromEntries(signed.filter((x): x is readonly [string, string] => !!x[1]));
}

/** ما في الدلو فعلًا لهذا المسار (حجمُه ونوعُه من الدلو لا من المتصفّح)، إن كان من مجلّد الكاتب */
export async function headReportImage(authorId: string, key: string) {
  if (!isReportImageKey(authorId, key)) return null;
  return headSurveyFile(key);
}

/**
 * **كنسُ يتامى كاتبٍ واحد**: صورةٌ رُفعت ولم تدخل مستندًا محفوظًا (أُغلق المحرّرُ بلا حفظ، أو أُزيلت قبله) ومضى عليها يوم. يومٌ كالمهامّ:
 * لا مسودّةَ في الجهاز تحفظ صورةً لم تُحفظ، واليومُ يحمي رفعًا جاريًا في نافذةٍ أخرى. يُنادى عند كلّ طلب رفعٍ وبعد كلّ حفظٍ للكاتب
 * نفسِه، و`kept` صورُ تقاريره كلِّها.
 */
export async function sweepReportImages(authorId: string, kept: ReadonlySet<string>): Promise<void> {
  if (!UUID.test(authorId)) return;
  await sweepBucketFolder(folder(authorId), kept, 24 * 60 * 60 * 1000);
}

/** حذفُ صورٍ خرجت من مستندٍ محفوظ (أُزيلت كتلتُها أو استُبدلت). لا يُحذف إلّا ما تحت `reports/`. */
export async function dropReportImages(keys: string[]): Promise<void> {
  const mine = keys.filter((k) => k.startsWith("reports/"));
  if (mine.length) await deleteBucketFiles(mine).catch(() => false);
}
