/**
 * **مرفقاتُ الاستبيانات — دلوٌ مغلقٌ على Cloudflare R2** (محمد ٢٠٢٦-١٢-٠٢). المصدرُ الواحدُ لكلّ ما يمسّ ملفّاتها.
 *
 * **لماذا R2 لا مخزن Supabase:** مخزنُ الخطّة المجّانيّة ١ غيغابايت يتقاسمه الموقعُ كلُّه (صورُ الأخبار والمكتبة
 * والأفتارات…)، واستبيانٌ واحدٌ بخمسين مرفقًا من ٥ ميغابايت يأكل ربعَه، فإذا امتلأ وقفت صورُ الأخبار عن الرفع.
 * ومجّانُ R2 عشرةُ غيغابايت بلا رسوم تنزيل، ويعمل فيه دلوُ الإذاعة من قبل (`lib/radio/r2.ts`) بالمفاتيح نفسِها.
 *
 * **ولماذا دلوٌ خاصّ لا مجلّدٌ في دلو الإذاعة:** دلوُ الإذاعة عامُّ القراءة (يُبثّ منه الصوت)، ومرفقاتُ المجيبين
 * قد تحمل سيرةً ذاتيّة أو صورةَ وجه. فهذا الدلوُ **بلا عنوانٍ عامّ**: لا يُقرأ ملفٌّ إلّا برابطٍ موقَّعٍ قصير العمر
 * يصكّه الخادمُ لمن يرى نتائجَ الاستبيان.
 *
 * **المسارُ:** `surveys/<رقم الاستبيان>/<uuid>.<امتداد>`، والقاعدةُ تحفظ المسارَ واسمَ الملفّ كما سمّاه صاحبه
 * (`submit_survey_response` تفحص صيغةَ المسار وأنّه لم يُنسب إلى إجابةٍ قبلها).
 */
import "server-only";
import { AwsClient } from "aws4fetch";
import { UPLOAD_RULES } from "@/lib/upload";

const ACCOUNT = process.env.R2_ACCOUNT_ID?.trim();
const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID?.trim();
const SECRET = process.env.R2_SECRET_ACCESS_KEY?.trim();
/** دلوُ المرفقات — اسمُه ثابتٌ ما لم يُضبط غيرُه، فلا متغيّرَ جديدًا يلزم Vercel. */
const BUCKET = process.env.R2_SURVEY_BUCKET?.trim() || "adeeb-surveys";
const ENDPOINT = ACCOUNT ? `https://${ACCOUNT}.r2.cloudflarestorage.com` : "";

export const SURVEY_FILES_READY = Boolean(ACCOUNT && ACCESS_KEY && SECRET);

let cached: AwsClient | null = null;
function client(): AwsClient | null {
  if (!SURVEY_FILES_READY) return null;
  cached ??= new AwsClient({ accessKeyId: ACCESS_KEY!, secretAccessKey: SECRET!, service: "s3", region: "auto" });
  return cached;
}

/** النوعُ يقرّر الامتداد، لا اسمُ الملفّ الذي يرسله المتصفّح. */
export const SURVEY_FILE_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
export const SURVEY_FILE_MAX = UPLOAD_RULES.surveyFileStored.maxBytes;

export const surveyPrefix = (surveyId: number) => `surveys/${surveyId}/`;
export const surveyFileKey = (surveyId: number, type: string) =>
  `${surveyPrefix(surveyId)}${crypto.randomUUID()}.${SURVEY_FILE_EXT[type]}`;
/** هل المسارُ من صنعنا لهذا الاستبيان؟ (الصيغةُ نفسُها في دالّة الإرسال) */
export const isSurveyFileKey = (surveyId: number, key: string) =>
  new RegExp(`^surveys/${surveyId}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(pdf|jpg|png|webp)$`).test(key);

const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");
const url = (key: string) => `${ENDPOINT}/${BUCKET}/${encodeKey(key)}`;

/**
 * رابطُ PUT موقَّعٌ يرفع إليه **جوّالُ المجيب مباشرةً** (فلا يمرّ الملفُّ بخادمنا ولا بحدّ جسم Server Action).
 * عشرُ دقائق تكفي ملفًّا واحدًا على شبكةٍ بطيئة، والنوعُ موقَّعٌ معه فلا يُرفع بالرابط نوعٌ آخر.
 */
export async function presignSurveyUpload(key: string, type: string): Promise<string | null> {
  const c = client();
  if (!c) return null;
  const signed = await c.sign(`${url(key)}?X-Amz-Expires=600`, {
    method: "PUT",
    headers: { "content-type": type },
    aws: { signQuery: true },
  });
  return signed.url;
}

/** رابطُ قراءةٍ موقَّعٌ لمن يرى النتائج — ساعةٌ واحدة، والملفُّ يُنزَّل باسمه الذي رفعه به صاحبه. */
export async function presignSurveyRead(key: string, name: string): Promise<string | null> {
  const c = client();
  if (!c) return null;
  const disposition = `attachment; filename*=UTF-8''${encodeURIComponent(name)}`;
  const signed = await c.sign(
    `${url(key)}?X-Amz-Expires=3600&response-content-disposition=${encodeURIComponent(disposition)}`,
    { method: "GET", aws: { signQuery: true } },
  );
  return signed.url;
}

/** ما في الدلو فعلًا لهذا المسار: حجمُه ونوعُه من الدلو لا من المتصفّح، أو `null` إن لم يُرفع. */
export async function headSurveyFile(key: string): Promise<{ size: number; type: string } | null> {
  const c = client();
  if (!c) return null;
  const res = await c.fetch(url(key), { method: "HEAD" });
  if (!res.ok) return null;
  return { size: Number(res.headers.get("content-length") ?? 0), type: res.headers.get("content-type") ?? "" };
}

/**
 * **كنسُ المرفقات اليتيمة** (محمد ٢٠٢٦-١٢-٠٢): ملفٌّ رُفع ثمّ لم تُرسَل إجابتُه (أغلق المجيبُ الصفحة، أو غيّر ملفَّه)
 * يُحذف بعد أسبوعٍ من رفعه، فلا تتراكم ملفّاتٌ لا صاحبَ لها. والأسبوعُ عمرُ مسودّة المجيب في جوّاله (`useRespond`):
 * من عاد إلى استبيانه بعد أيّامٍ يجد مرفقَه حيث تركه. يُنادى عند كلّ طلب رفعٍ في الاستبيان نفسِه — كنسٌ بقدر
 * الحاجة بلا مهمّةٍ مجدولة (خطّةُ Vercel المجّانيّة تحدّ المهامَّ بمرّةٍ في اليوم) — ولا يمسّ ما نُسب إلى إجابة.
 */
export async function sweepSurveyFiles(surveyId: number, kept: ReadonlySet<string>): Promise<void> {
  const c = client();
  if (!c) return;
  const res = await c.fetch(
    `${ENDPOINT}/${BUCKET}?list-type=2&prefix=${encodeURIComponent(surveyPrefix(surveyId))}&max-keys=1000`,
  );
  if (!res.ok) return;
  const xml = await res.text();
  const week = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const stale = [...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)]
    .map((m) => ({
      key: decodeXml(/<Key>([^<]+)<\/Key>/.exec(m[1])?.[1] ?? ""),
      at: Date.parse(/<LastModified>([^<]+)<\/LastModified>/.exec(m[1])?.[1] ?? ""),
    }))
    .filter((o) => o.key && Number.isFinite(o.at) && o.at < week && !kept.has(o.key));
  await Promise.all(stale.map((o) => c.fetch(url(o.key), { method: "DELETE" })));
}

/**
 * **كنسُ مجلّدٍ بعينه في الدلو** — للمهامّ (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): ملفٌّ رُفع لتسليمٍ ثمّ لم يُسلَّم يبقى تحت
 * `tasks/<الإسناد>/` بلا صفّ. القاعدةُ نفسُها التي في `sweepSurveyFiles` (ما لم يُحفظ وقد مضى عليه `maxAgeMs`)، بمجلّدٍ يسمّيه المنادي،
 * والصفحةُ الأولى وحدها (ألفُ ملفّ تكفي مجلّدَ إسنادٍ واحد، والحدُّ عشرةٌ في التسليم). ولم تُمسّ `sweepSurveyFiles` كي لا يتغيّر
 * سلوكُ الاستبيانات. ولا يُكنس مجلّدٌ لا ينتهي بـ`/` (فلا يمتدّ `tasks/ab` إلى `tasks/abc…`).
 */
export async function sweepBucketFolder(prefix: string, kept: ReadonlySet<string>, maxAgeMs: number): Promise<void> {
  const c = client();
  if (!c || !prefix.endsWith("/")) return;
  const res = await c.fetch(`${ENDPOINT}/${BUCKET}?list-type=2&prefix=${encodeURIComponent(prefix)}&max-keys=1000`);
  if (!res.ok) return;
  const xml = await res.text();
  const before = Date.now() - maxAgeMs;
  const stale = [...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)]
    .map((m) => ({
      key: decodeXml(/<Key>([^<]+)<\/Key>/.exec(m[1])?.[1] ?? ""),
      at: Date.parse(/<LastModified>([^<]+)<\/LastModified>/.exec(m[1])?.[1] ?? ""),
    }))
    .filter((o) => o.key.startsWith(prefix) && Number.isFinite(o.at) && o.at < before && !kept.has(o.key));
  await Promise.all(stale.map((o) => c.fetch(url(o.key), { method: "DELETE" })));
}

/**
 * **ملفّاتُ الاستبيان كلُّها حين يُحذف نهائيًّا** (محمد ٢٠٢٦-١٢-٠٣): كان الحذفُ النهائيُّ يُسقط الصفَّ وحده، فتبقى مرفقاتُ
 * المجيبين في الدلو بلا صاحبٍ ولا من يراها (وفيها ما يخصّهم). يُفرَغ مجلّدُ الاستبيان كلُّه، صفحةً بعد صفحة (ألفُ ملفٍّ
 * في القائمة الواحدة). ويرجع `false` إن تعذّر شيء، ليُقال ذلك لا ليُوقَف الحذف: الصفُّ قد ذهب، والكنسُ يُعاد بيده.
 */
export async function purgeSurveyFiles(surveyId: number): Promise<boolean> {
  const c = client();
  if (!c) return false;
  let token: string | null = null;
  do {
    const after = token ? `&continuation-token=${encodeURIComponent(token)}` : "";
    const res = await c.fetch(
      `${ENDPOINT}/${BUCKET}?list-type=2&prefix=${encodeURIComponent(surveyPrefix(surveyId))}&max-keys=1000${after}`,
    );
    if (!res.ok) return false;
    const xml = await res.text();
    const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => decodeXml(m[1]));
    const done = await Promise.all(keys.map((k) => c.fetch(url(k), { method: "DELETE" }).then((r) => r.ok)));
    if (done.includes(false)) return false;
    token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
      ? decodeXml(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(xml)?.[1] ?? "") || null
      : null;
  } while (token);
  return true;
}

/**
 * **حذفُ ملفّاتٍ بأعيانها من الدلو** — للمهامّ (٢٠٢٦-١٢-٠٤): ملفّاتُ تسليمٍ استُبدلت أو رُجع عنها، أو إسنادٌ نُزع. الدلوُ نفسُه دلوُ
 * المرفقات المغلق، والمهامُّ تحت `tasks/` لا تمسّ `surveys/`. ويرجع `false` إن تعذّر شيء، ليُترك ولا يُوقف ما قبله.
 */
export async function deleteBucketFiles(keys: string[]): Promise<boolean> {
  const c = client();
  if (!c || !keys.length) return !keys.length;
  const done = await Promise.all(keys.map((k) => c.fetch(url(k), { method: "DELETE" }).then((r) => r.ok).catch(() => false)));
  return !done.includes(false);
}

const decodeXml = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
