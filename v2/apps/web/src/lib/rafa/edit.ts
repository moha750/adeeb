/**
 * **محرّرُ صورة رفة: حسابُه النقيّ** (٢٠٢٦-١٢-٠٥، المحرّرُ الذي اعتمده محمد بعد أن رفض «ضبط الصورة» كلَّه) — بلا متصفّح، يقرؤه المحرّرُ
 * والرسّامُ (`post.ts`) والخادمُ ومِعيارُه (`__tests__/edit.test.ts`). فما يُرى في النافذة هو ما يُرسم في المنشور بالمصفوفة نفسِها.
 *
 * **ترتيبُ التعديل:** الأصلُ يُدار ربعَ دوراتٍ باتّجاه عقارب الساعة (`turn`)، ثمّ يُقلب أفقيًّا (`flip`) — هذه «الصورةُ القائمة» بمقاسها
 * W×H — ثمّ تميل حول وسطها بالدرجات (`angle`، الموجبُ مع عقارب الساعة)، ثمّ يُقصّ منها إطارُ القصّة (9:16) قائمًا على الشاشة.
 *
 * **والإطارُ يُحفظ في محاور الصورة القائمة** (يدور معها): مركزُه من وسطها ونصفُ عرضه بنقاطها (`RafaFrame`)، ونسبًا من W وH حين يُحفظ
 * (`RafaCrop`: x وy أوّلُه، وw وh عرضُه وارتفاعُه). فيبقى بين 0 و1 ما دام داخلَ الصورة المائلة (حتى 45°، انظر `rafaCropOf`).
 * والفراغُ (`crop: null`) أكبرُ إطارٍ في وسطها عند ميلها.
 *
 * **ولا ركنَ فارغًا أبدًا:** الإطارُ داخلَ الصورة المائلة شرطٌ في كلّ حركة، وشرطُه بسيط: في محاور الصورة يكون المركزُ داخل صندوقٍ
 * يضيق كلّما كبر الإطارُ أو مالت (`reach`). فكلُّ حركةٍ تنتهي بإسقاطٍ على ذلك الصندوق، وأقربُ موضعٍ صالحٍ هو قصُّ المركز على حدوده.
 */

/** أقصى الميل بالدرجات، في الاتّجاهين — مرآةُ `rafa_weeks_post_angle` */
export const RAFA_ANGLE_MAX = 45;
/** ارتفاعُ القصّة إلى عرضها (1920 إلى 1080) */
const TALL = 16 / 9;
/** أصغرُ إطارٍ نسبةً من أكبر إطارٍ يتّسع: ما دونه يُكبَّر المنشورُ من بكسلاتٍ قليلةٍ فيبهت */
const MIN_SHARE = 0.2;
/** سماحُ الحساب العشريّ (بنقاط الصورة): لا يُردّ إطارٌ لكسرٍ في الجزء المليون */
const EPS = 1e-6;
/** تسامحُ الحفظ في أن يتجاوز الإطارُ حدَّه بالتقريب — مرآةُ `1.0001` في `rafa_weeks_post_crop` و`rafa_set_edit` */
export const RAFA_CROP_SLACK = 1e-4;

export type RafaTurn = 0 | 1 | 2 | 3;
export type RafaCrop = { x: number; y: number; w: number; h: number };
export type RafaEdit = { turn: RafaTurn; flip: boolean; angle: number; crop: RafaCrop | null };
/** الصورةُ كما أُرسلت: بلا تدويرٍ ولا قلبٍ ولا ميل، وأكبرُ إطارٍ في وسطها */
export const RAFA_EDIT_PLAIN: RafaEdit = { turn: 0, flip: false, angle: 0, crop: null };
export const isRafaEditPlain = (e: RafaEdit): boolean => e.turn === 0 && !e.flip && e.angle === 0 && e.crop === null;
export const sameRafaEdit = (a: RafaEdit, b: RafaEdit): boolean =>
  a.turn === b.turn && a.flip === b.flip && a.angle === b.angle &&
  (a.crop === b.crop || (!!a.crop && !!b.crop && a.crop.x === b.crop.x && a.crop.y === b.crop.y && a.crop.w === b.crop.w && a.crop.h === b.crop.h));

export type Size = { w: number; h: number };
/** إطارُ القصّة في محاور الصورة القائمة: مركزُه من وسطها، ونصفُ عرضه؛ ونصفُ ارتفاعه `hw × 16/9` */
export type RafaFrame = { cx: number; cy: number; hw: number };
/** مصفوفةُ رسمٍ بترتيب `setTransform(a, b, c, d, e, f)` */
export type Affine = [number, number, number, number, number, number];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** مقاسُ الصورة القائمة: ربعُ الدورة الفرديّ يبدّل العرضَ بالارتفاع (والقلبُ لا يغيّره) */
export const orientedSize = (nat: Size, turn: number): Size => (turn % 2 === 1 ? { w: nat.h, h: nat.w } : { w: nat.w, h: nat.h });

function trig(angle: number) {
  const t = (Math.abs(angle) * Math.PI) / 180;
  return { c: Math.cos(t), s: Math.sin(t) };
}

/** أكبرُ نصف عرضٍ يتّسع للإطار في وسط الصورة عند ميلها */
export function maxHalfWidth(o: Size, angle: number): number {
  const { c, s } = trig(angle);
  return Math.min(o.w / 2 / (c + TALL * s), o.h / 2 / (s + TALL * c));
}
/** أكبرُ نصف عرضٍ يتّسع حول مركزٍ بعينه */
function maxHalfWidthAt(o: Size, angle: number, cx: number, cy: number): number {
  const { c, s } = trig(angle);
  return Math.max(0, Math.min((o.w / 2 - Math.abs(cx)) / (c + TALL * s), (o.h / 2 - Math.abs(cy)) / (s + TALL * c)));
}
/** أصغرُ إطار (`MIN_SHARE` من أكبره)، ولا يزيد على أكبره */
export const rafaMinHalfWidth = (o: Size, angle: number): number => maxHalfWidth(o, angle) * MIN_SHARE;

/** صندوقُ المركز لإطارٍ بنصف عرضه: الإطارُ داخلَ الصورة المائلة ما دام `|cx| ≤ ex` و`|cy| ≤ ey` */
function reach(o: Size, angle: number, hw: number) {
  const { c, s } = trig(angle);
  const hh = hw * TALL;
  return { ex: Math.max(0, o.w / 2 - (hw * c + hh * s)), ey: Math.max(0, o.h / 2 - (hw * s + hh * c)) };
}

/** هل الإطارُ كلُّه داخلَ الصورة المائلة؟ (أركانُه الأربعة، فلا ركنَ فارغًا في المنشور) */
export function fitsRafaFrame(o: Size, angle: number, f: RafaFrame, eps = EPS): boolean {
  const { c, s } = trig(angle);
  const hh = f.hw * TALL;
  return f.hw > 0 && Math.abs(f.cx) + f.hw * c + hh * s <= o.w / 2 + eps && Math.abs(f.cy) + f.hw * s + hh * c <= o.h / 2 + eps;
}

/** أكبرُ إطارٍ في وسطها: ما يعود إليه «إعادة الضبط»، وما يعنيه الإطارُ الفارغ */
export const largestRafaFrame = (o: Size, angle: number): RafaFrame => ({ cx: 0, cy: 0, hw: maxHalfWidth(o, angle) });

/**
 * يعيد الإطارَ إلى داخل الصورة: يُحدّ مقاسُه بين أصغره وأكبره، ثمّ يُقصّ مركزُه على صندوقه — أقربُ موضعٍ صالح.
 * وما لا يُقرأ (رقمٌ غيرُ محدود) يعود أكبرَ إطارٍ في وسطها.
 */
export function clampRafaFrame(o: Size, angle: number, f: RafaFrame): RafaFrame {
  const max = maxHalfWidth(o, angle);
  if (!finite(f.cx) || !finite(f.cy) || !finite(f.hw)) return largestRafaFrame(o, angle);
  const hw = clamp(f.hw, Math.min(rafaMinHalfWidth(o, angle), max), max);
  const { ex, ey } = reach(o, angle, hw);
  return { cx: clamp(f.cx, -ex, ex), cy: clamp(f.cy, -ey, ey), hw };
}

/** من محاور الصورة إلى محاور الشاشة (تدويرٌ بالميل)، وعكسُه */
function toScreen(angle: number, x: number, y: number) {
  const t = (angle * Math.PI) / 180;
  return { x: x * Math.cos(t) - y * Math.sin(t), y: x * Math.sin(t) + y * Math.cos(t) };
}
const toPhoto = (angle: number, x: number, y: number) => toScreen(-angle, x, y);

/** مركزُ الإطار على الشاشة (من وسط الصورة، بنقاطها): يقرؤه المحرّرُ ليضع الإطارَ فوق السطح */
export const rafaFrameCenter = (angle: number, f: RafaFrame) => toScreen(angle, f.cx, f.cy);

/** السحبُ داخل الإطار: يتحرّك على الشاشة بـ`dx`/`dy` (نقاطُ الصورة)، ويبقى داخلها */
export function moveRafaFrame(o: Size, angle: number, f: RafaFrame, dx: number, dy: number): RafaFrame {
  const d = toPhoto(angle, dx, dy);
  return clampRafaFrame(o, angle, { cx: f.cx + d.x, cy: f.cy + d.y, hw: f.hw });
}

/**
 * السحبُ من ركن: الركنُ المقابل ثابتٌ على الشاشة، والإطارُ يكبر أو يصغر نحو المؤشّر بنسبته (`sx`/`sy` جهةُ الركن المسحوب: +1 يمينٌ
 * وأسفل). والمؤشّرُ `px`/`py` على الشاشة من وسط الصورة بنقاطها. وإن خرج يقف الإطارُ عند أكبر ما يتّسع في جهته.
 * ما يصلح من المقاسات على هذا الخطّ متّصلٌ من الصفر (الركنُ الثابتُ داخل الصورة، والشرطُ محدّب)، فالتنصيفُ يجد حدَّه.
 */
export function resizeRafaFrame(o: Size, angle: number, f: RafaFrame, sx: 1 | -1, sy: 1 | -1, px: number, py: number): RafaFrame {
  const c = toScreen(angle, f.cx, f.cy);
  const ox = c.x - sx * f.hw;
  const oy = c.y - sy * f.hw * TALL;
  const at = (hw: number): RafaFrame => {
    const p = toPhoto(angle, ox + sx * hw, oy + sy * hw * TALL);
    return { cx: p.x, cy: p.y, hw };
  };
  const min = Math.min(rafaMinHalfWidth(o, angle), maxHalfWidth(o, angle));
  const want = Math.max((sx * (px - ox)) / 2, (sy * (py - oy)) / 2 / TALL, min);
  if (fitsRafaFrame(o, angle, at(want))) return at(want);
  if (!fitsRafaFrame(o, angle, at(min))) return f;
  let lo = min;
  let hi = want;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (fitsRafaFrame(o, angle, at(mid), 0)) lo = mid;
    else hi = mid;
  }
  return at(lo);
}

/** القرصُ بإصبعين: الإطارُ يكبر ويصغر حول مركزه، وإن لم يتّسع في موضعه انزاح إلى الداخل */
export const zoomRafaFrame = (o: Size, angle: number, f: RafaFrame, hw: number): RafaFrame => clampRafaFrame(o, angle, { cx: f.cx, cy: f.cy, hw });

/**
 * **الميل:** يبقى مركزُ الإطار على الموضع نفسِه من الصورة (الموضوعُ لا يهرب)، ويصغر الإطارُ إن لزم حتى لا يظهر ركنٌ فارغ.
 * ويُحسب من الإطار كما كان قبل أن يبدأ الميل (`base`)، فإن رجع الشريطُ رجع الإطارُ بمقاسه. و`base` الفارغُ أكبرُ إطارٍ في وسطها
 * عند كلّ ميل.
 */
export function tiltRafaFrame(o: Size, angle: number, base: RafaFrame | null): RafaFrame {
  if (!base) return largestRafaFrame(o, angle);
  return clampRafaFrame(o, angle, { ...base, hw: Math.min(base.hw, maxHalfWidthAt(o, angle, base.cx, base.cy)) });
}

/**
 * الإطارُ نسبًا من الصورة القائمة كما يُحفظ. ويبقى بين 0 و1 حتى ميل 45°: الإطارُ داخلَ الصورة المائلة يعني `|cx| + hw·cos + hh·sin ≤ W/2`،
 * و`hw·cos + hh·sin ≥ hw` و`hw·sin + hh·cos ≥ hh` لكلّ ميلٍ دون 58° بنسبة القصّة.
 */
export function rafaCropOf(o: Size, f: RafaFrame): RafaCrop {
  const hh = f.hw * TALL;
  return { x: 0.5 + (f.cx - f.hw) / o.w, y: 0.5 + (f.cy - hh) / o.h, w: (2 * f.hw) / o.w, h: (2 * hh) / o.h };
}

/** الإطارُ المحفوظ بنقاط الصورة، مقصوصًا على داخلها (صورةٌ بمقاسٍ آخر أو تقريبُ الحفظ لا يُظهر ركنًا فارغًا) */
export function rafaFrameOf(o: Size, angle: number, crop: RafaCrop | null): RafaFrame {
  if (!crop) return largestRafaFrame(o, angle);
  const hw = Math.min((crop.w * o.w) / 2, (crop.h * o.h) / 2 / TALL);
  return clampRafaFrame(o, angle, { cx: (crop.x + crop.w / 2 - 0.5) * o.w, cy: (crop.y + crop.h / 2 - 0.5) * o.h, hw });
}

/** القلب: المنشورُ نفسُه معكوسًا — الميلُ يُعكس، والإطارُ ينعكس في الصورة، فلا يتغيّر ما فيه */
export const flipRafaEdit = (e: RafaEdit): RafaEdit => ({
  ...e, flip: !e.flip, angle: e.angle === 0 ? 0 : -e.angle, crop: e.crop ? { ...e.crop, x: 1 - e.crop.x - e.crop.w } : null,
});

/**
 * ربعُ دورةٍ مع عقارب الساعة كما تُرى: والمقلوبةُ تُدار في الأصل عكسَها (القلبُ بعد التدوير). والإطارُ يعود أكبرَ ما في وسطها:
 * القصّةُ الطوليّةُ لا تبقى طوليّةً إن دار ما فيها. والميلُ يبقى (التدويران يتبادلان).
 */
export const turnRafaEdit = (e: RafaEdit): RafaEdit => ({ ...e, turn: ((e.turn + (e.flip ? 3 : 1)) % 4) as RafaTurn, crop: null });

/** ما يُحفظ: الإطارُ بستّة أرقامٍ عشريّة، وأكبرُ إطارٍ في وسطها فارغٌ، والميلُ درجاتٌ صحيحة */
export function tidyRafaEdit(o: Size, e: RafaEdit): RafaEdit {
  const angle = clamp(Math.round(e.angle), -RAFA_ANGLE_MAX, RAFA_ANGLE_MAX);
  if (!e.crop) return { ...e, angle };
  const f = rafaFrameOf(o, angle, e.crop);
  const big = maxHalfWidth(o, angle);
  if (Math.abs(f.cx) < big * 1e-4 && Math.abs(f.cy) < big * 1e-4 && f.hw > big * (1 - 1e-4)) return { ...e, angle, crop: null };
  const r = (v: number) => Math.round(v * 1e6) / 1e6;
  const c = rafaCropOf(o, f);
  return { ...e, angle, crop: { x: r(c.x), y: r(c.y), w: r(c.w), h: r(c.h) } };
}

/**
 * التعديلُ كما يصل من خارج الغرفة (المتصفّح، صفُّ القاعدة)، بقاعدة القاعدة نفسِها (`rafa_set_edit`، `rafa_weeks_post_*`):
 * ما خرج عنها يُرفض لا يُصحَّح بصمت.
 */
export function asRafaEdit(raw: unknown): RafaEdit | null {
  if (!raw || typeof raw !== "object") return null;
  const { turn, flip, angle, crop } = raw as Record<string, unknown>;
  if (turn !== 0 && turn !== 1 && turn !== 2 && turn !== 3) return null;
  if (typeof flip !== "boolean") return null;
  if (!finite(angle) || Math.abs(angle) > RAFA_ANGLE_MAX) return null;
  if (crop === null || crop === undefined) return { turn, flip, angle, crop: null };
  if (typeof crop !== "object") return null;
  const { x, y, w, h } = crop as Record<string, unknown>;
  if (!finite(x) || !finite(y) || !finite(w) || !finite(h)) return null;
  if (x < 0 || y < 0 || !(w > 0) || !(h > 0) || x + w > 1 + RAFA_CROP_SLACK || y + h > 1 + RAFA_CROP_SLACK) return null;
  return { turn, flip, angle, crop: { x, y, w, h } };
}

/* ── المصفوفات: الرسّامُ والمحرّرُ والمِعيارُ يقرؤونها نفسَها ── */

const mul = (m: Affine, n: Affine): Affine => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const chain = (...ms: Affine[]): Affine => ms.reduce(mul);
const move = (x: number, y: number): Affine => [1, 0, 0, 1, x, y];
const scale = (sx: number, sy = sx): Affine => [sx, 0, 0, sy, 0, 0];
const rotate = (deg: number): Affine => {
  const t = (deg * Math.PI) / 180;
  return [Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0];
};
/** أرباعُ الدورة بقيمٍ صحيحة لا بجيبٍ تقريبيّ */
const QUARTER: Affine[] = [[1, 0, 0, 1, 0, 0], [0, 1, -1, 0, 0, 0], [-1, 0, 0, -1, 0, 0], [0, -1, 1, 0, 0, 0]];

/** من الأصل (بكسلاته من ركنه) إلى الصورة القائمة من وسطها */
const orient = (nat: Size, e: Pick<RafaEdit, "turn" | "flip">): Affine =>
  chain(scale(e.flip ? -1 : 1, 1), QUARTER[e.turn], move(-nat.w / 2, -nat.h / 2));

export const applyAffine = (m: Affine, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

/**
 * **مصفوفةُ المنشور:** تضع الإطارَ على القصّة كلِّها (`out`). و`bleed` بنقاط القصّة: يُقصّ الإطارُ من داخله بقدرها، فلا يلمس حدُّ الصورة
 * المائل ركنَ القصّة فيترك فيه بكسلًا نصفَ شفّاف (يصير أسودَ في JPEG).
 */
export function rafaPostMatrix(nat: Size, e: RafaEdit, f: RafaFrame, out: Size, bleed = 0): Affine {
  const s = (out.w + 2 * bleed) / (2 * f.hw);
  return chain(move(out.w / 2, out.h / 2), scale(s), rotate(e.angle), move(-f.cx, -f.cy), orient(nat, e));
}

/** تكبيرُ السطح: الصورةُ المائلةُ كلُّها داخل صندوق الصورة القائمة */
export function rafaStageZoom(o: Size, angle: number): number {
  const { c, s } = trig(angle);
  return Math.min(o.w / (o.w * c + o.h * s), o.h / (o.w * s + o.h * c));
}

/** **مصفوفةُ السطح:** الصورةُ كاملةً مائلةً في لوحٍ بنسبة الصورة القائمة (`stage` بكسلاته) */
export function rafaStageMatrix(nat: Size, e: Pick<RafaEdit, "turn" | "flip" | "angle">, stage: Size): Affine {
  const o = orientedSize(nat, e.turn);
  const k = (stage.w / o.w) * rafaStageZoom(o, e.angle);
  return chain(move(stage.w / 2, stage.h / 2), scale(k), rotate(e.angle), orient(nat, e));
}

/** الإطارُ فوق السطح نسبًا منه (`x`/`y` ركنُه الأيسرُ الأعلى، و`w`/`h` مقاسُه): يكتبها المحرّرُ متغيّراتٍ في الأوراق */
export function rafaFrameBox(o: Size, angle: number, f: RafaFrame) {
  const z = rafaStageZoom(o, angle);
  const c = toScreen(angle, f.cx, f.cy);
  const hh = f.hw * TALL;
  return { x: 0.5 + (z * (c.x - f.hw)) / o.w, y: 0.5 + (z * (c.y - hh)) / o.h, w: (2 * z * f.hw) / o.w, h: (2 * z * hh) / o.h };
}

/** نقطةٌ على السطح (نسبٌ من 0 إلى 1) إلى الشاشة من وسط الصورة بنقاطها: ما يقرؤه السحبُ من المؤشّر */
export function rafaStagePoint(o: Size, angle: number, u: number, v: number) {
  const z = rafaStageZoom(o, angle);
  return { x: ((u - 0.5) * o.w) / z, y: ((v - 0.5) * o.h) / z };
}
