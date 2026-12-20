/**
 * **مفرداتُ رفة** (صورةُ الأسبوع، ٢٠٢٦-١٢-٠٤؛ مخزونٌ مفتوحٌ طولَ السنة بقرار محمد ٢٠٢٦-١٢-٠٦) — بلا إطار، يقرؤها الخادمُ والمتصفّح.
 * وكلُّ حدٍّ هنا يطابق قيدَه في القاعدة (`supabase/migrations/20261204150000_rafa_01.sql`): لا يُغيَّر رقمٌ هنا بلا ترحيلٍ يغيّره هناك.
 */
import { clubDayKey, dateOnlyParts } from "@/lib/dates";
import type { UploadRule } from "@/lib/upload";
import { RAFA_EDIT_PLAIN, asRafaEdit, type RafaEdit } from "@/lib/rafa/edit";

/**
 * **الوصفُ ستّون حرفًا** (محمد ٢٠٢٦-١٢-٠٥): رقمٌ واحدٌ لوصف المصوّر وللوصف كما يُنشر — سطرٌ واحدٌ تحت الشعار يتّسع لها بمقاس القالب.
 * قيدا `rafa_submissions_caption_len` و`rafa_weeks_caption_len`، وفحصُ `rafa_submit` و`rafa_set_my_caption` و`rafa_pick` و`rafa_set_caption`.
 */
export const RAFA_CAPTION_MAX = 60;

/**
 * **حدُّ اليوم خمسُ صور للشخص** (قرار محمد ٢٠٢٦-١٢-٠٦)، ولا حدَّ كلّيّ: اليومُ يومُ الرياض. يفرضه `rafa_submit` في القاعدة (`DAILY_CAP`)
 * بالرقم نفسِه، ويسأل عنه `requestRafaUpload` قبل الرفع لئلّا تُرفع صورةٌ تُردّ بعده.
 */
export const RAFA_DAILY_MAX = 5;
export const RAFA_DAILY_CAP_MSG = "وصلت حدّ اليوم، أرسل باقي صورك بكرة.";

/**
 * **الصورةُ كما تُختار**: صورةُ كاميرا أو جوّال، تُصغَّر في الجهاز قبل الرفع إلى أطول ضلعٍ 2560 (تكفي منشورًا بعرض 1080 وما يُقصّ منه)،
 * فحدُّ الأصل الخام عشرون ميغابايت. **وكما تُحفظ** حدُّها حدُّ الدلو (`rafa_submissions_size`).
 * لا `image/heic`: آيفون يحوّل صورَ الألبوم إلى JPEG حين لا يُذكر في `accept` (قاعدةُ `lib/upload.ts`).
 */
export const RAFA_PHOTO: UploadRule = {
  maxBytes: 20 * 1024 * 1024,
  mimes: ["image/jpeg", "image/png", "image/webp"],
  accept: "image/jpeg,image/png,image/webp",
  formats: "JPG أو PNG أو WEBP",
  maxSide: 2560,
};
/**
 * **الصورةُ طوليّةٌ وواضحة** (محمد ٢٠٢٦-١٢-٠٥): المنشورُ قصّةٌ 1080×1920، والعرضيّةُ لا يبقى منها فيه إلّا نحو ثلث عرضها فيضيع موضوعُها،
 * والمصوّرُ أعرفُ بلقطته من مدير رفة. فلا تُقبل إلّا صورةٌ طولُها أكبرُ من عرضها، وعرضُها بعد التصغير لا يقلّ عن عرض القصّة (وإلّا تشوّشت).
 */
export const RAFA_PHOTO_MIN_W = 1080;
export const RAFA_PHOTO_STORED_MAX = 10 * 1024 * 1024;
export const RAFA_PHOTO_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
/** امتدادُ النوع المقبول أو `null` — بمفاتيح القاموس نفسِه لا بما يرثه (`__proto__` نوعٌ يصل من خارج الغرفة) */
export const rafaExtOf = (type: unknown): string | null =>
  typeof type === "string" && Object.hasOwn(RAFA_PHOTO_EXT, type) ? RAFA_PHOTO_EXT[type] : null;

const DAY = 86_400_000;
const keyPlus = (key: string, days: number) => new Date(Date.parse(`${key}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);

/** **خميسُ الأسبوع** بتوقيت الرياض: الأسبوعُ يبدأ الخميس (يومُ التذكير) وينتهي الأربعاء — مرآةُ `rafa_week_now()` في القاعدة */
export function rafaWeekOf(now: number): string {
  const key = clubDayKey(new Date(now).toISOString());
  const dow = new Date(Date.parse(`${key}T12:00:00Z`)).getUTCDay();
  return keyPlus(key, -((dow - 4 + 7) % 7));
}

/**
 * **مجلّدا الرفع المقبولان**: أسبوعُ اليوم والذي قبله — رابطُ رفعٍ صُكّ قبل منتصف ليل الخميس بدقائق يُرسَل بعده. مرآةُ فحص `rafa_submit`،
 * وبهما يُكنس ما رُفع ولم يُرسَل (`rafaUploadState`).
 */
export const rafaUploadWeeks = (now: number): string[] => {
  const week = rafaWeekOf(now);
  return [week, keyPlus(week, -7)];
};


/** هل النصُّ خميسُ أسبوعٍ بصيغة المفتاح (`2026-12-03`)؟ — للأسبوع في رابط صفحتَي المنشور والمحرّر */
export const isRafaWeekKey = (w: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(w) && new Date(`${w}T12:00:00Z`).getUTCDay() === 4;

/** «أسبوع 4 ديسمبر» — اسمُ الأسبوع بخميسه */
export function rafaWeekName(weekOf: string): string {
  const p = dateOnlyParts(weekOf);
  return p ? `أسبوع ${p.day} ${p.month}` : "";
}

/** هل المسارُ من صنع الخادم في مجلّد هذا الأسبوع؟ (شكلُ القيد `rafa_submissions_path_shape`) */
export const isRafaKey = (weekOf: string, key: string): boolean =>
  new RegExp(`^rafa/${weekOf}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$`).test(key);

/**
 * **تعديلُ الصورة** كما في صفّ الأسبوع (`rafa_weeks.post_turn / post_flip / post_angle / post_crop_*`، ٢٠٢٦-١٢-٠٥) بقاعدة القاعدة نفسِها
 * (`asRafaEdit` في `lib/rafa/edit.ts`). وما لا يُقرأ منه يعود الصورةَ كما أُرسلت.
 */
export function rafaEditOf(row: {
  post_turn?: unknown; post_flip?: unknown; post_angle?: unknown;
  post_crop_x?: unknown; post_crop_y?: unknown; post_crop_w?: unknown; post_crop_h?: unknown;
} | null | undefined): RafaEdit {
  if (!row) return RAFA_EDIT_PLAIN;
  const { post_crop_x: x, post_crop_y: y, post_crop_w: w, post_crop_h: h } = row;
  const crop = x == null && y == null && w == null && h == null ? null : { x, y, w, h };
  return asRafaEdit({ turn: row.post_turn ?? 0, flip: row.post_flip ?? false, angle: row.post_angle ?? 0, crop }) ?? RAFA_EDIT_PLAIN;
}
