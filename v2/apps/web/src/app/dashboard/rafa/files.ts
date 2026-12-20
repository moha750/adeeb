/**
 * **صورُ رفة في الدلو** (٢٠٢٦-١٢-٠٤): في دلو R2 المغلق نفسِه الذي لمرفقات الاستبيان والمهامّ (`lib/surveys/files`)، تحت مجلّدٍ لها
 * لا يمسّ غيرَها: `rafa/<خميس أسبوع الرفع>/<uuid>.<امتداد>`. المجلّدُ أسبوعُ الرفع لا أسبوعُ الاختيار (الصورةُ في المخزون بلا أسبوع،
 * ٢٠٢٦-١٢-٠٦)، وبه وحده يُكنس ما رُفع ولم يُرسَل. ولا يُقرأ منها شيءٌ إلّا برابطٍ موقَّعٍ قصير العمر يصكّه الخادم: لصاحبها في غرفته،
 * ولمن يختار في غرفة الاختيار.
 *
 * **وقبل التشغيل الحقيقيّ:** رسمُ المنشور في المتصفّح (`lib/rafa/post.ts`) يقرأ الصورةَ إلى لوح الرسم، والمتصفّحُ لا يسمح بتصدير
 * لوحٍ رُسمت فيه صورةٌ من نطاقٍ آخر إلّا إذا أذن الدلو (CORS للقراءة من نطاق الموقع). فيُراجَع إذنُ الدلو قبل أوّل اختيارٍ حقيقيّ.
 */
import "server-only";
import { SURVEY_FILES_READY, deleteBucketFiles, headSurveyFile, presignSurveyRead, presignSurveyUpload, sweepBucketFolder } from "@/lib/surveys/files";
import { isRafaKey, rafaExtOf } from "./vocab";

export const RAFA_FILES_READY = SURVEY_FILES_READY;

/** مسارٌ جديدٌ لصورةٍ في مجلّد أسبوع رفعها: النوعُ يقرّر الامتداد، لا اسمُ الملفّ */
export const rafaFileKey = (weekOf: string, type: string) => `rafa/${weekOf}/${crypto.randomUUID()}.${rafaExtOf(type)}`;

export const presignRafaUpload = presignSurveyUpload;
export const presignRafaRead = presignSurveyRead;

/** ما في الدلو فعلًا لهذا المسار، إن كان من مسارات مجلّد هذا الأسبوع */
export async function headRafaFile(weekOf: string, key: string) {
  if (!isRafaKey(weekOf, key)) return null;
  return headSurveyFile(key);
}

/**
 * **كنسُ الصور اليتيمة** (مراجعةٌ مستقلّة ٢٠٢٦-١٢-٠٥): صورةٌ رُفعت ثمّ لم تُرسَل (أغلق الصفحة، أو اختار غيرها قبل الإرسال) تبقى تحت
 * `rafa/<الخميس>/` بلا صفّ. تُكنس بعد يومٍ من رفعها، في مجلّدَي هذا الأسبوع والذي قبله، عند كلّ طلب رفع — نمطُ المهامّ (`sweepBucketFolder`).
 * وصورُ المخزون في المجلّدين محفوظةٌ بصفوفها (`kept`) مهما طال بقاؤها.
 * واليومُ أطولُ بكثيرٍ من عمر رابط الرفع (عشرُ دقائق)، فلا تُكنس صورةٌ رُفعت ولم يُضغط «أرسل» بعد.
 */
export async function sweepRafaFiles(weeks: string[], kept: ReadonlySet<string>): Promise<void> {
  await Promise.all(weeks.map((w) => sweepBucketFolder(`rafa/${w}/`, kept, 24 * 60 * 60 * 1000).catch(() => undefined)));
}

/** حذفُ صورٍ لم تعد في المخزون (سُحبت). لا يُحذف إلّا ما تحت `rafa/` */
export async function dropRafaFiles(keys: (string | null | undefined)[]): Promise<void> {
  const mine = keys.filter((k): k is string => typeof k === "string" && k.startsWith("rafa/"));
  if (mine.length) await deleteBucketFiles(mine).catch(() => false);
}
