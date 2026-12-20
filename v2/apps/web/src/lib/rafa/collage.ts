/**
 * **كاشفُ الصور المجمّعة في رفة** (محمد ٢٠٢٦-١٢-٠٥: «رفة صورة وحدة») — حسابٌ نقيّ على بكسلات RGBA، بلا متصفّح. الغرفةُ
 * (`RafaRoom`) تصغّر الصورةَ إلى نحو 256 نقطةً في ضلعها الأطول وتعطيه بكسلاتها، ومِعيارُه في `__tests__/collage.test.ts`.
 *
 * المجمّعةُ صورتان إلى أربعٍ فوق بعضها أو جنبًا إلى جنب، بفاصلٍ أبيض أو أسود أو بلا فاصل. فنبحث على المحورين عن أثرين:
 *
 * - **شريطٌ فاصل** (`band`): أسطرٌ متتاليةٌ لونُها واحدٌ تقريبًا على 97% من العرض كلِّه على الأقلّ، سمكُها من 1.5% إلى 10% من الضلع،
 *   كلُّها بين 15% و85% منه، حافّتاها حادّتان، وعلى جانبيها محتوًى فيه تفاصيل.
 * - **قطعٌ حادّ** (`seam`): سطرٌ واحدٌ مستقيمٌ بين 15% و85% يختلف ما فوقه عمّا تحته اختلافًا كبيرًا في 85% من العرض على الأقلّ،
 *   وكلُّ جانبٍ أشبهُ بجاره منه بالجانب الآخر بثلاثة أضعاف. ويُسمح بين الجانبين بسطرٍ ممزوجٍ واحد (أثرُ التصغير)
 *   أو بخطٍّ فاصلٍ رفيعٍ أرقَّ من حدّ الشريط.
 *
 * **والخطأُ المكلف هو ردُّ صورةٍ حقيقية**، لا تفويتُ مجمّعة؛ فكلُّ شرطٍ هنا مضبوطٌ ليسكت عند الشكّ، ولهذا ثلاثةُ موانع للقطع:
 * أن يكون أحدُ جانبيه أملسَ بلا تفاصيل (سماءٌ فوق بحر، خلفيةُ استوديو)، وأن تستمرّ خطوطُ المشهد الطولية عبره (ظلٌّ على أرضيةٍ
 * واحدة: المشهدُ نفسُه أغمق)، وأن يعود المشهدُ نفسُه بعد قليل (حافّةُ رفٍّ أو كورنيش: شريطٌ ثمّ الواجهةُ ذاتُها).
 */

/** بكسلاتُ الصورة كما يعطيها `getImageData`: أربعُ قيمٍ لكلّ نقطة، سطرًا بعد سطر */
export type RafaPixels = { data: ArrayLike<number>; width: number; height: number };
/** `rows`: الأثرُ أفقيّ (صورٌ فوق بعض)، و`cols`: طوليّ (جنبًا إلى جنب). و`at` موضعُه نسبةً من الضلع */
export type RafaCollageHit = { kind: "band" | "seam"; axis: "rows" | "cols"; at: number };
export type RafaCollageVerdict = { collage: boolean; hits: RafaCollageHit[] };

/** حدودُ الموضع: ما قرب من الحافّة إطارٌ أو سماءٌ أو أرض، لا لوحٌ ثانٍ */
const SIDE_MIN = 0.15;
const SIDE_MAX = 0.85;
/** السطرُ «واحدُ اللون» إذا لم تبعد نقاطُه عن متوسّطه أكثرَ من هذا (من 255، في أبعد القنوات) */
const FLAT_TOL = 14;
/** ونسبةُ نقاطه المطلوبة لذلك */
const FLAT_SHARE = 0.97;
/** سمكُ الشريط نسبةً من الضلع: أرقُّ منه يُعامَل خطًّا في القطع، وأثخنُ منه جدارٌ أو سماء */
const BAND_MIN = 0.015;
const BAND_MAX = 0.1;
/** فرقٌ «كبير» بين نقطتين (من 255، في أبعد القنوات) */
const BIG_DIFF = 24;
/** نسبةُ العرض التي يلزم أن يقطعها القطع */
const CUT_SHARE = 0.85;
/** كم ضعفًا يزيد الفرقُ عبر القطع على الفرق بين كلّ جانبٍ وجاره */
const CUT_RATIO = 3;
/** أرضيةُ الضجيج: جانبٌ أملسُ تمامًا لا يجعل أيَّ فرقٍ يبدو هائلًا */
const NOISE_FLOOR = 2;
/** متوسّطُ الفرق بين النقاط المتجاورة في المنطقة: أقلُّ منه منطقةٌ ملساء لا تفاصيل فيها */
const DETAIL_MIN = 3;
/** ارتباطُ تفاصيل الجانبين: أكثرُ منه يعني أنّ المشهد نفسَه يستمرّ عبر الخطّ */
const SAME_SCENE = 0.5;
/** كم يُنظر وراء القطع بحثًا عن عودة المشهد نفسه، نسبةً من الضلع */
const RETURN_REACH = 0.1;

/** المحورُ مسطّحًا: `lines` أسطرٌ متوازيةٌ مع الأثر المبحوث، طولُ كلٍّ منها `len`، ونقاطُها RGB متتابعة */
type Plane = { lines: number; len: number; px: Float32Array };

function planeOf(img: RafaPixels, axis: "rows" | "cols"): Plane {
  const { width: w, height: h, data } = img;
  const lines = axis === "rows" ? h : w;
  const len = axis === "rows" ? w : h;
  const px = new Float32Array(lines * len * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const s = (y * w + x) * 4;
      const d = axis === "rows" ? (y * len + x) * 3 : (x * len + y) * 3;
      px[d] = data[s];
      px[d + 1] = data[s + 1];
      px[d + 2] = data[s + 2];
    }
  }
  return { lines, len, px };
}

/** الفرقُ بين نقطتين في أبعد القنوات الثلاث */
function gap(p: Float32Array, a: number, b: number): number {
  return Math.max(Math.abs(p[a] - p[b]), Math.abs(p[a + 1] - p[b + 1]), Math.abs(p[a + 2] - p[b + 2]));
}

/** متوسّطُ السطر ونسبةُ نقاطه القريبة منه */
function flatness(pl: Plane, l: number): { mean: [number, number, number]; share: number } {
  const { len, px } = pl;
  const base = l * len * 3;
  const mean: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < len; i++) for (let c = 0; c < 3; c++) mean[c] += px[base + i * 3 + c];
  for (let c = 0; c < 3; c++) mean[c] /= len;
  let near = 0;
  for (let i = 0; i < len; i++) {
    const o = base + i * 3;
    const d = Math.max(Math.abs(px[o] - mean[0]), Math.abs(px[o + 1] - mean[1]), Math.abs(px[o + 2] - mean[2]));
    if (d <= FLAT_TOL) near++;
  }
  return { mean, share: near / len };
}

/** متوسّطُ الفرق بين سطرين نقطةً بنقطة */
function lineGap(pl: Plane, a: number, b: number): number {
  const { len, px } = pl;
  let sum = 0;
  for (let i = 0; i < len; i++) sum += gap(px, (a * len + i) * 3, (b * len + i) * 3);
  return sum / len;
}

/** تفاصيلُ المنطقة: متوسّطُ الفرق بين النقاط المتجاورة على طول الأسطر من `from` إلى `to` (شاملًا) */
function detail(pl: Plane, from: number, to: number): number {
  const { len, px, lines } = pl;
  const lo = Math.max(0, Math.min(from, to));
  const hi = Math.min(lines - 1, Math.max(from, to));
  let sum = 0;
  let n = 0;
  for (let l = lo; l <= hi; l++) {
    for (let i = 0; i + 1 < len; i++) {
      sum += gap(px, (l * len + i) * 3, (l * len + i + 1) * 3);
      n++;
    }
  }
  return n ? sum / n : 0;
}

/** نسبةُ نقاط السطر البعيدة عن لونٍ معلوم */
function farFrom(pl: Plane, l: number, color: [number, number, number]): number {
  const { len, px } = pl;
  let far = 0;
  for (let i = 0; i < len; i++) {
    const o = (l * len + i) * 3;
    const d = Math.max(Math.abs(px[o] - color[0]), Math.abs(px[o + 1] - color[1]), Math.abs(px[o + 2] - color[2]));
    if (d > BIG_DIFF) far++;
  }
  return far / len;
}

/**
 * هل تستمرّ تفاصيلُ المشهد عبر الخطّ؟ نأخذ ملمحَ الإضاءة على طول ثلاثة أسطرٍ من كلّ جانب، ونقارن تغيّراتِه بارتباط بيرسون.
 * صورتان مختلفتان لا يرتبط ملمحاهما؛ وظلٌّ يقع على المشهد نفسه يبقي حوافَّه في مواضعها.
 */
function sameScene(pl: Plane, a: number, b: number): boolean {
  const { len, px, lines } = pl;
  const profile = (from: number, to: number) => {
    const out = new Float32Array(len);
    let n = 0;
    for (let l = Math.max(0, from); l <= Math.min(lines - 1, to); l++, n++) {
      for (let i = 0; i < len; i++) {
        const o = (l * len + i) * 3;
        out[i] += (px[o] + px[o + 1] + px[o + 2]) / 3;
      }
    }
    const steps = new Float32Array(len - 1);
    for (let i = 0; i + 1 < len; i++) steps[i] = (out[i + 1] - out[i]) / Math.max(1, n);
    return steps;
  };
  const u = profile(a - 2, a);
  const v = profile(b, b + 2);
  let mu = 0;
  let mv = 0;
  for (let i = 0; i < u.length; i++) { mu += u[i]; mv += v[i]; }
  mu /= u.length;
  mv /= v.length;
  let uv = 0;
  let uu = 0;
  let vv = 0;
  for (let i = 0; i < u.length; i++) {
    const du = u[i] - mu;
    const dv = v[i] - mv;
    uv += du * dv;
    uu += du * du;
    vv += dv * dv;
  }
  if (uu < 1e-6 || vv < 1e-6) return false;
  return uv / Math.sqrt(uu * vv) >= SAME_SCENE;
}

function bandsOf(pl: Plane, flat: { mean: [number, number, number]; share: number }[]): number[] {
  const { lines } = pl;
  const minT = Math.max(2, Math.ceil(BAND_MIN * lines));
  const maxT = Math.ceil(BAND_MAX * lines);
  const reach = Math.max(4, Math.round(0.08 * lines));
  const found: number[] = [];
  let l = 0;
  while (l < lines) {
    if (flat[l].share < FLAT_SHARE) { l++; continue; }
    // شريطٌ واحدُ اللون: الأسطرُ المتتاليةُ المسطّحةُ التي لا يبتعد لونُها عن لون أوّلها
    const color = flat[l].mean;
    let end = l + 1;
    while (end < lines && flat[end].share >= FLAT_SHARE
      && Math.max(...flat[end].mean.map((m, c) => Math.abs(m - color[c]))) <= FLAT_TOL) end++;
    const start = l;
    l = end;
    const t = end - start;
    if (t < minT || t > maxT) continue;
    if (start < SIDE_MIN * lines || end > SIDE_MAX * lines) continue;
    // حافّتان حادّتان: خلال ثلاثة أسطرٍ من كلّ حافّة يظهر سطرٌ نصفُه على الأقلّ بعيدٌ عن لون الشريط
    let sharpBefore = false;
    let sharpAfter = false;
    for (let k = 1; k <= 3; k++) {
      if (start - k >= 0 && farFrom(pl, start - k, color) >= 0.5) sharpBefore = true;
      if (end - 1 + k < lines && farFrom(pl, end - 1 + k, color) >= 0.5) sharpAfter = true;
    }
    if (!sharpBefore || !sharpAfter) continue;
    // وعلى الجانبين صورتان: تفاصيلُ بعد تخطّي سطرين من المزج
    if (detail(pl, start - 3, start - 2 - reach) < DETAIL_MIN) continue;
    if (detail(pl, end + 2, end + 1 + reach) < DETAIL_MIN) continue;
    found.push((start + end) / 2 / lines);
  }
  return found;
}

function seamsOf(pl: Plane, flat: { mean: [number, number, number]; share: number }[]): number[] {
  const { lines, len, px } = pl;
  const reach = Math.max(4, Math.round(0.08 * lines));
  const back = Math.max(3, Math.round(RETURN_REACH * lines));
  const maxGap = Math.max(3, Math.ceil(BAND_MIN * lines) + 2);
  const found: number[] = [];
  let last = -Infinity;
  for (let a = Math.max(2, Math.ceil(SIDE_MIN * lines)); a < lines; a++) {
    for (let g = 0; g <= maxGap; g++) {
      const b = a + 1 + g;
      if (b > SIDE_MAX * lines || b + 2 >= lines) break;
      // بين الجانبين: لا شيء، أو سطرُ مزجٍ واحد، أو خطٌّ رفيعٌ واحدُ اللون يختلف عن الجانبين معًا (لا تدرّجٌ بينهما)
      if (g >= 2) {
        let line = false;
        for (let k = a + 1; k < b; k++) {
          if (flat[k].share >= 0.9 && farFrom(pl, a, flat[k].mean) >= 0.5 && farFrom(pl, b, flat[k].mean) >= 0.5) line = true;
        }
        if (!line) continue;
      }
      // الفرقُ عبر القطع كبيرٌ في 85% من العرض على الأقلّ
      let wide = 0;
      let cross = 0;
      for (let i = 0; i < len; i++) {
        const d = gap(px, (a * len + i) * 3, (b * len + i) * 3);
        cross += d;
        if (d >= BIG_DIFF) wide++;
      }
      cross /= len;
      if (wide / len < CUT_SHARE) continue;
      // وكلُّ جانبٍ أشبهُ بجاره منه بالجانب الآخر: قطعٌ مفاجئ، لا تدرّجٌ ولا خطٌّ مائلٌ يتنقّل بين الأسطر
      const within = Math.max(lineGap(pl, a, a - 1), lineGap(pl, b, b + 1), NOISE_FLOOR);
      if (cross < CUT_RATIO * within) continue;
      // جانبٌ أملس (سماء، خلفيةُ استوديو، جدار): هذا أفقٌ أو حدُّ خلفية، لا لوحان
      if (detail(pl, a, a - reach + 1) < DETAIL_MIN || detail(pl, b, b + reach - 1) < DETAIL_MIN) continue;
      // المشهدُ نفسُه يستمرّ عبر الخطّ (ظلّ، تغيّرُ إضاءة)
      if (sameScene(pl, a, b)) continue;
      // أو يعود بعد قليل: شريطٌ عابرٌ في المشهد (حافّةُ رفّ، كورنيش)، والواجهةُ هي هي على جانبيه
      let returns = false;
      for (let k = b + 1; k <= Math.min(lines - 1, b + back) && !returns; k++) if (lineGap(pl, a, k) < 0.5 * cross) returns = true;
      for (let k = a - 1; k >= Math.max(0, a - back) && !returns; k--) if (lineGap(pl, b, k) < 0.5 * cross) returns = true;
      if (returns) continue;
      // القطعُ الواحدُ قد يُلتقط من سطرين متجاورين: يُعدّ مرّة
      const at = (a + b + 1) / 2;
      if (at - last > maxGap + 1) found.push(at / lines);
      last = at;
      break;
    }
  }
  return found;
}

/** الحكمُ: مجمّعةٌ إن وُجد شريطٌ فاصلٌ أو قطعٌ حادٌّ على أيّ المحورين، ومعه ما وُجد وأين (للمِعيار) */
export function rafaCollage(img: RafaPixels): RafaCollageVerdict {
  const hits: RafaCollageHit[] = [];
  if (img.width < 16 || img.height < 16) return { collage: false, hits };
  for (const axis of ["rows", "cols"] as const) {
    const pl = planeOf(img, axis);
    const flat = Array.from({ length: pl.lines }, (_, l) => flatness(pl, l));
    for (const at of bandsOf(pl, flat)) hits.push({ kind: "band", axis, at });
    for (const at of seamsOf(pl, flat)) hits.push({ kind: "seam", axis, at });
  }
  return { collage: hits.length > 0, hits };
}
