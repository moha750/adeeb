/**
 * **تنظيفُ صورة التوقيع في المتصفّح** (محمد ٢٠٢٦-١٢-٠٥) — الناسُ يوقّعون على ورقةٍ ويصوّرونها بالجوّال، لا يرسمون PNG شفّافًا.
 * فالصورةُ (JPG أو PNG، وHEIC إن فكّها المتصفّح) تُنظَّف هنا قبل أن تُرفع، ثمّ تمضي في طريق الرفع القائم نفسِه
 * (`requestSignatureUpload` ← الدلو ← `saveSignature`)، فالخادمُ يرى PNG كما يشترط ويعيد فحصَه كلَّه.
 *
 * الخطوات:
 * ١) **أرضُ الورقة خريطةٌ لا رقمٌ واحد**: الصورةُ مربّعاتٌ، ولكلّ مربّعٍ لونُ ورقته (متوسّطُ أفتح عُشر فيه)، ويُقرأ بين المربّعات
 *    بخطٍّ مستقيم. فظلُّ اليد وميلُ الإضاءة وصفرةُ المصباح تُقسَم كلُّها على أرضها، والطاولةُ خلف الورقة تصير أرضًا هي الأخرى.
 * ٢) **الحبرُ بنصوعه بعد القسمة**: ما بلغ نصوعَ الورقة شفّاف، وما دون عتبة الحبر مصمت، وما بينهما يتدرّج (حوافُّ الخطّ ناعمة).
 *    ولونُه يُفصل عن بياض الورقة فيبقى الأزرقُ أزرقَ والأسودُ أسود.
 * ٣) **ما ليس توقيعًا يسقط**: الذرّاتُ (غبارٌ، حُبيباتُ الكاميرا)، والكتلةُ المصمتةُ على حافّة الصورة (طرفُ الطاولة أو الظلّ).
 *    فالخطّ مهما غلظ لا يملأ نصفَ مستطيله، والكتلةُ تملؤه.
 * ٤) **يبقى التوقيعُ وما قرب منه** (محمد ٢٠٢٦-١٢-٠٦، صورتُه الحقيقيّة): حافّةُ الورقة أو الطاولة خطٌّ طويلٌ رفيعٌ مستقيمٌ يلمس حافّةَ
 *    الصورة فيسقط، وما بَعُد عن كتلة التوقيع يسقط (`CLEAN.line*` و`CLEAN.near`).
 * ٥) **يُقصّ على حدود الحبر** بهامشٍ صغير.
 *
 * **وتُحكم الصورةُ قبل ذلك كلِّه، والمقبولةُ تصير رسمًا** (محمد ٢٠٢٦-١٢-٠٥): `judgePhoto` يقيس الورقةَ والضوءَ والحبرَ وما حوله
 * ويرفض بأوّل عيبٍ يُصلَح وجملتِه (`JUDGE` و`SAY`)، ثمّ يُتتبَّع الحبرُ خطوطًا (`trace.ts`) تُملأ بلون قلم لوح الرسم، فلا يصل إلى
 * الملفّ ملمسُ ورقٍ ولا ظلٌّ ولا حبرٌ يتفاوت.
 *
 * الحسابُ كلُّه نقيٌّ على مصفوفة البكسلات (`cleanInk`، `judgePhoto`، `cropPixels`، `fitSize`) ويُقاس في `__tests__/clean.test.ts`
 * و`judge.test.ts`؛ وما يلمس المتصفّحَ (فكُّ الصورة، واللوحة، والتصدير) في `cleanSignaturePhoto` وحدها.
 */
import { SIGNATURE_MAX_BYTES, SIGNATURE_MIN_SIDE, SIGNATURE_TYPE } from "./rules";
import { fieldOf, loopsPath, traceInk } from "./trace";

/** مصفوفةُ بكسلات RGBA كما يعطيها `getImageData`. */
export type Pixels = { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> };
export type Box = { x: number; y: number; w: number; h: number };

export const CLEAN = {
  /** أطولُ ضلعٍ يُحسب عليه (صورةُ الجوّال ٤٠٠٠ نقطة: لا حاجةَ إليها كلِّها، وتبطئ الجهاز) */
  workSide: 2000,
  /** ما يُرفع: عرضٌ أقصى وارتفاعٌ أقصى (توقيعٌ شفّافٌ عرضُه ألفُ نقطة يكفي الورقةَ المطبوعة بأضعاف) */
  outWidth: 1000,
  outHeight: 600,
  /** نصوعٌ (بعد القسمة على الورقة) من هنا فما فوق ورقة */
  paperAt: 0.85,
  /** ومن هنا فما دون حبرٌ مصمت */
  inkAt: 0.5,
  /** أخفُّ من هذا لا يُبقى (ضجيجُ الورقة) */
  faint: 0.12,
  /** قلبُ الخطّ: ما بلغه يُعدّ حبرًا في القصّ وفي عدّ القطع */
  core: 0.35,
  /** الذرّة: قطعةٌ أصغرُ من هذا الجزء من الصورة (وستّ نقاطٍ على الأقلّ) */
  speck: 0.00001,
  /** الكتلةُ على الحافّة: أكبرُ من هذا الجزء من الصورة، وتملأ أكثرَ من نصف مستطيلها */
  blob: 0.005,
  blobFill: 0.5,
  /**
   * **خطُّ حافّة الورقة أو الطاولة** (محمد ٢٠٢٦-١٢-٠٦): قطعةٌ تلمس حافّةَ الصورة، طولُها هذا الجزءُ من أطول ضلعيها فأكثر، ونحافتُها
   * (عرضُها ÷ طولُها من محوريها الرئيسيّين) دون `lineThin`. خطُّ القلم المنحني في التوقيع نحافتُه فوق ٠٫١ وإن طال، وحافّةُ الورقة
   * المصوّرة مائلةً دون ٠٫٠٢.
   */
  lineLong: 0.15,
  lineThin: 0.05,
  /**
   * **القرب من التوقيع**: الكتلةُ تبدأ بأكبر قطعةٍ ليست خطًّا مستقيمًا، ثمّ تضمّ كلَّ قطعةٍ لا تبعد عن مستطيلها أكثرَ من هذا الجزء
   * من أطول ضلعيه (ويكبر المستطيلُ بما ضمّ). جُرّب على صورة محمد الأولى (ومثبّتُها اليوم `__tests__/paper-edge-signature.png` بتوقيعٍ مخترَع): الكتلةُ نفسُها من ٠٫٢ إلى
   * ٠٫٦، وعند ٠٫٧ تُضمّ حافّةُ الورقة؛ فزخارفُه دون الخُمس والحافّةُ نحوُ ثلثي عرضه. والثلثُ في الوسط: يأخذ الزخارفَ ونقاطَها، ويصل
   * كلمتين بينهما فراغُ حرفين، ويترك ما بَعُد.
   */
  near: 0.33,
  /** الصورةُ قبل التنظيف: أكبرُ من هذا لا يُفتح */
  rawMax: 25 * 1024 * 1024,
} as const;

/** نصوعُ اللون بين ٠ و١ */
export const luminance = (r: number, g: number, b: number) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** شفافيّةُ البكسل من نصوعه بعد القسمة على ورقته: ٠ ورقة، ١ حبرٌ مصمت. */
export function inkAlpha(lum: number): number {
  if (lum >= CLEAN.paperAt) return 0;
  if (lum <= CLEAN.inkAt) return 1;
  const a = (CLEAN.paperAt - lum) / (CLEAN.paperAt - CLEAN.inkAt);
  return a < CLEAN.faint ? 0 : a;
}

/** **خريطةُ الورقة**: لكلّ مربّعٍ لونُ ورقته، متوسّطُ أفتح عُشرٍ من بكسلاته. */
export function paperMap(px: Pixels): { size: number; tx: number; ty: number; bg: Float32Array } {
  const { width: W, height: H, data } = px;
  const size = Math.max(16, Math.round(Math.max(W, H) / 10));
  const tx = Math.ceil(W / size), ty = Math.ceil(H / size);
  const bg = new Float32Array(tx * ty * 3);
  const hist = new Uint32Array(256);
  for (let j = 0; j < ty; j++) {
    for (let i = 0; i < tx; i++) {
      const x0 = i * size, y0 = j * size, x1 = Math.min(W, x0 + size), y1 = Math.min(H, y0 + size);
      hist.fill(0);
      let n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const o = (y * W + x) * 4;
          hist[Math.round(luminance(data[o], data[o + 1], data[o + 2]) * 255)]++;
          n++;
        }
      }
      // عتبةُ أفتح عُشر
      let need = Math.max(1, Math.ceil(n * 0.1)), cut = 255;
      for (; cut > 0; cut--) { need -= hist[cut]; if (need <= 0) break; }
      let r = 0, g = 0, b = 0, c = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const o = (y * W + x) * 4;
          if (Math.round(luminance(data[o], data[o + 1], data[o + 2]) * 255) >= cut) { r += data[o]; g += data[o + 1]; b += data[o + 2]; c++; }
        }
      }
      const k = (j * tx + i) * 3;
      bg[k] = c ? r / c : 255;
      bg[k + 1] = c ? g / c : 255;
      bg[k + 2] = c ? b / c : 255;
    }
  }
  return { size, tx, ty, bg };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** قطعةٌ متّصلةٌ من القناع (ثمانيُّ الجوار): عددُ نقاطها ومستطيلُها، وهل تبقى في التوقيع */
type Part = {
  count: number; minX: number; minY: number; maxX: number; maxY: number; kept: boolean;
  /** عزومُ نقاطها (مجموعُ x وy ومربّعاتِهما وحاصلِ ضربهما): منها محوراها، فيُعرف الخطُّ المستقيم */
  sx: number; sy: number; sxx: number; syy: number; sxy: number;
};

/** **القطعُ المتّصلة**: لكلّ نقطةٍ رقمُ قطعتها (٠ لا شيء)، والقطعُ بأرقامها (الأولى فارغةٌ مكانَ الصفر) */
function components(mask: Uint8Array, W: number, H: number): { label: Int32Array; parts: Part[] } {
  const N = W * H;
  const label = new Int32Array(N);
  const stack = new Int32Array(N);
  const parts: Part[] = [{ count: 0, minX: 0, minY: 0, maxX: -1, maxY: -1, kept: false, sx: 0, sy: 0, sxx: 0, syy: 0, sxy: 0 }];
  for (let p = 0; p < N; p++) {
    if (!mask[p] || label[p]) continue;
    const id = parts.length;
    let top = 0, count = 0, minX = W, minY = H, maxX = -1, maxY = -1, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    stack[top++] = p;
    label[p] = id;
    while (top) {
      const q = stack[--top];
      const qx = q % W, qy = (q - qx) / W;
      count++;
      sx += qx; sy += qy; sxx += qx * qx; syy += qy * qy; sxy += qx * qy;
      if (qx < minX) minX = qx;
      if (qx > maxX) maxX = qx;
      if (qy < minY) minY = qy;
      if (qy > maxY) maxY = qy;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = qy + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = qx + dx;
          if (nx < 0 || nx >= W) continue;
          const r = ny * W + nx;
          if (mask[r] && !label[r]) { label[r] = id; stack[top++] = r; }
        }
      }
    }
    parts.push({ count, minX, minY, maxX, maxY, kept: true, sx, sy, sxx, syy, sxy });
  }
  return { label, parts };
}

/**
 * **طولُ القطعة ونحافتُها** من محوريها الرئيسيّين: التباينُ على المحور الأطول λ١ والأقصر λ٢، وخطٌّ مستقيمٌ طولُه L تباينُه L²/12؛
 * فالطولُ √(12 λ١)، والنحافةُ √(λ٢ ÷ λ١) (صفرٌ للمستقيم التامّ، وواحدٌ للدائرة).
 */
function shapeOf(c: Part): { length: number; thin: number } {
  const n = Math.max(1, c.count);
  const mx = c.sx / n, my = c.sy / n;
  const a = c.sxx / n - mx * mx, b = c.syy / n - my * my, d = c.sxy / n - mx * my;
  const mid = (a + b) / 2, r = Math.sqrt(((a - b) / 2) ** 2 + d * d);
  const l1 = mid + r, l2 = Math.max(0, mid - r);
  return { length: Math.sqrt(12 * l1), thin: l1 > 0 ? Math.sqrt(l2 / l1) : 1 };
}

/** هل القطعةُ خطٌّ طويلٌ رفيعٌ مستقيم؟ (حافّةُ ورقة، أو طرفُ طاولة، أو سطرٌ مطبوع) */
const isLine = (c: Part, side: number) => {
  const s = shapeOf(c);
  return s.length >= CLEAN.lineLong * side && s.thin < CLEAN.lineThin;
};

/** ما تقرؤه الصورةُ مرّةً واحدة: الحبرُ المنظَّف، والعتمةُ بعد القسمة على الورقة لكلّ نقطة، وقطعُ قلب الخطّ، وخريطةُ الورقة */
type Reading = {
  W: number; H: number;
  out: Uint8ClampedArray<ArrayBuffer>;
  /** ١ − النصوع بعد القسمة على الورقة: ٠ ورقة، وما علا فحبر */
  dark: Float32Array;
  label: Int32Array;
  parts: Part[];
  map: ReturnType<typeof paperMap>;
};

function readInk(px: Pixels): Reading | null {
  const { width: W, height: H, data } = px;
  const N = W * H;
  if (!N) return null;
  const map = paperMap(px);
  const { size, tx, ty, bg } = map;
  const out = new Uint8ClampedArray(N * 4);
  const dark = new Float32Array(N);
  const core = new Uint8Array(N);

  for (let y = 0; y < H; y++) {
    // القراءةُ بين مراكز المربّعات بخطٍّ مستقيم
    const fy = Math.min(ty - 1, Math.max(0, (y + 0.5) / size - 0.5));
    const j0 = Math.floor(fy), j1 = Math.min(ty - 1, j0 + 1), wy = fy - j0;
    for (let x = 0; x < W; x++) {
      const fx = Math.min(tx - 1, Math.max(0, (x + 0.5) / size - 0.5));
      const i0 = Math.floor(fx), i1 = Math.min(tx - 1, i0 + 1), wx = fx - i0;
      const o = (y * W + x) * 4;
      // ثلاثُ قنواتٍ بأسمائها لا مصفوفةً تُنشأ لكلّ بكسل (ملايينُ منها في صورة الجوّال)
      const k00 = (j0 * tx + i0) * 3, k01 = (j0 * tx + i1) * 3, k10 = (j1 * tx + i0) * 3, k11 = (j1 * tx + i1) * 3;
      const paperOf = (c: number) => (bg[k00 + c] * (1 - wx) + bg[k01 + c] * wx) * (1 - wy) + (bg[k10 + c] * (1 - wx) + bg[k11 + c] * wx) * wy;
      const nr = Math.min(1, data[o] / Math.max(paperOf(0), 1));
      const ng = Math.min(1, data[o + 1] / Math.max(paperOf(1), 1));
      const nb = Math.min(1, data[o + 2] / Math.max(paperOf(2), 1));
      const lum = luminance(nr * 255, ng * 255, nb * 255);
      dark[y * W + x] = 1 - lum;
      const alpha = inkAlpha(lum);
      if (alpha <= 0) continue;
      // لونُ الحبر مفصولًا عن بياض الورقة: البكسلُ = حبرٌ × ألفا + أبيضُ × (١ − ألفا)
      out[o] = Math.round(255 * clamp01((nr - (1 - alpha)) / alpha));
      out[o + 1] = Math.round(255 * clamp01((ng - (1 - alpha)) / alpha));
      out[o + 2] = Math.round(255 * clamp01((nb - (1 - alpha)) / alpha));
      out[o + 3] = Math.round(alpha * 255);
      if (alpha >= CLEAN.core) core[y * W + x] = 1;
    }
  }

  // ما ليس توقيعًا يسقط: الذرّة، والكتلةُ المصمتةُ على الحافّة، والخطُّ المستقيمُ الذي يلمسها (حافّةُ الورقة أو الطاولة)
  const { label, parts } = components(core, W, H);
  const minSpeck = Math.max(6, Math.round(N * CLEAN.speck));
  const side = Math.max(W, H);
  const margin = Math.max(2, Math.round(JUDGE.edgeMargin * side));
  for (let id = 1; id < parts.length; id++) {
    const c = parts[id];
    const edge = c.minX === 0 || c.minY === 0 || c.maxX === W - 1 || c.maxY === H - 1;
    const fill = c.count / ((c.maxX - c.minX + 1) * (c.maxY - c.minY + 1));
    const blob = edge && c.count > N * CLEAN.blob && fill > CLEAN.blobFill;
    const near = c.minX < margin || c.minY < margin || c.maxX >= W - margin || c.maxY >= H - margin;
    const rim = near && isLine(c, side);
    c.kept = c.count >= minSpeck && !blob && !rim;
  }
  return { W, H, out, dark, label, parts, map };
}

/**
 * **كتلةُ التوقيع** (محمد ٢٠٢٦-١٢-٠٦): كان القصُّ يمتدّ على كلّ قطعةٍ باقية، فبقيت حافّةُ الورقة في أسفل صورته (خطًّا متقطّعًا لا
 * يلمس الحافّةَ إلّا طرفُه) وصار التوقيعُ فوق فراغٍ كبير. فالكتلةُ تبدأ بأكبر قطعةٍ ليست خطًّا مستقيمًا (جسمُ التوقيع)، وتضمّ ما قرب
 * من مستطيلها (`CLEAN.near`) مرّةً بعد مرّة حتى لا يقرب شيء، وما بقي خارجها يسقط. نقاطُ التوقيع وزخارفُه قريبةٌ فتُضمّ.
 * يُنادى بعد الحكم: الحكمُ يرى الصورةَ كلَّها (صفحةٌ مكتوبةٌ تُرفض بكثرة قطعها، لا تُقصّ على كلمةٍ منها).
 */
function cluster(r: Reading) {
  const { W, H, parts } = r;
  const side = Math.max(W, H);
  let seed = 0;
  for (let pass = 0; pass < 2 && !seed; pass++) {
    for (let id = 1; id < parts.length; id++) {
      const c = parts[id];
      if (!c.kept || (pass === 0 && isLine(c, side))) continue;
      if (!seed || c.count > parts[seed].count) seed = id;
    }
  }
  if (!seed) return;
  const s = parts[seed];
  let x0 = s.minX, y0 = s.minY, x1 = s.maxX, y1 = s.maxY;
  const inside = new Uint8Array(parts.length);
  inside[seed] = 1;
  for (let grew = true; grew; ) {
    grew = false;
    const reach = CLEAN.near * Math.max(x1 - x0 + 1, y1 - y0 + 1);
    for (let id = 1; id < parts.length; id++) {
      const c = parts[id];
      if (!c.kept || inside[id]) continue;
      // البعدُ بين المستطيلين (صفرٌ إن تداخلا)
      const dx = Math.max(0, c.minX - x1, x0 - c.maxX), dy = Math.max(0, c.minY - y1, y0 - c.maxY);
      if (Math.hypot(dx, dy) > reach) continue;
      inside[id] = 1;
      grew = true;
      x0 = Math.min(x0, c.minX); y0 = Math.min(y0, c.minY); x1 = Math.max(x1, c.maxX); y1 = Math.max(y1, c.maxY);
    }
  }
  for (let id = 1; id < parts.length; id++) if (!inside[id]) parts[id].kept = false;
}

/** الحبرُ الباقي وحده، والقصُّ على حدوده بهامش. `null` إن لم يبقَ شيء. (يغيّر `out` في القراءة: يُنادى مرّةً واحدة.) */
function finish(r: Reading): { pixels: Pixels; box: Box } | null {
  cluster(r);
  const { W, H, out, label, parts } = r;
  const N = W * H;
  let minX = W, minY = H, maxX = -1, maxY = -1;
  const keep = new Uint8Array(N);
  for (let p = 0; p < N; p++) {
    if (!label[p] || !parts[label[p]].kept) continue;
    keep[p] = 1;
    const x = p % W, y = (p - x) / W;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (maxX < 0) return null;

  // ما لا يجاور قلبَ خطٍّ باقٍ يُمحى: الحافّةُ الناعمةُ حول الخطّ تبقى، وضجيجُ الورقة وظلُّ ما سقط لا يبقيان
  const R = 2;
  const across = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let on = 0;
      for (let d = -R; d <= R && !on; d++) { const nx = x + d; if (nx >= 0 && nx < W && keep[y * W + nx]) on = 1; }
      across[y * W + x] = on;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let on = 0;
      for (let d = -R; d <= R && !on; d++) { const ny = y + d; if (ny >= 0 && ny < H && across[ny * W + x]) on = 1; }
      if (!on) { const o = (y * W + x) * 4; out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; }
    }
  }

  const pad = Math.max(4, Math.round(0.03 * Math.max(maxX - minX + 1, maxY - minY + 1)));
  const x0 = Math.max(0, minX - pad), y0 = Math.max(0, minY - pad);
  const x1 = Math.min(W - 1, maxX + pad), y1 = Math.min(H - 1, maxY + pad);
  return { pixels: { width: W, height: H, data: out }, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}

/**
 * **الورقةُ شفّافةٌ والحبرُ بلونه**، والقصُّ على حدود الحبر. `null` إن لم يبقَ حبر (صورةٌ بلا توقيع، أو ورقةٌ فارغة).
 * المصفوفةُ الخارجة بمقاس الداخلة، و`box` ما يُقصّ منها.
 */
export function cleanInk(px: Pixels): { pixels: Pixels; box: Box } | null {
  const r = readInk(px);
  return r ? finish(r) : null;
}

/**
 * **شروطُ قبول الصورة** (محمد ٢٠٢٦-١٢-٠٥: «ترفضها وتقول السبب والحلّ»). العتباتُ متسامحة عمدًا: صورةُ جوّالٍ عاديّةٌ لتوقيعٍ بقلمٍ على
 * ورقةٍ بيضاء تمرّ (ورقةٌ رماديّةٌ قليلًا، حبرٌ أزرقُ أو أسود، عتمةٌ خفيفةٌ في الأركان)، وما يُرفض بيّنُ العيب. تُقاس كلُّها في
 * `__tests__/judge.test.ts` على صورٍ مصنوعة.
 */
export const JUDGE = {
  /** **الورقة** (من خريطتها، مربّعًا مربّعًا): وسيطُ نصوعها دون هذا فالأرضُ داكنة */
  darkPaper: 0.35,
  // ولونُ الورقة لا يُحكم (محمد ٢٠٢٦-١٢-٠٦: رُفضت ورقتُه البيضاءُ تحت ضوء الغرفة الأصفر «صوّر على ورقة بيضاء»): التنظيفُ يقسم كلَّ
  // نقطةٍ على ورقتها هي، والمحفوظُ حبرٌ واحدٌ على شفّاف، فالورقةُ الصفراءُ أو الورديّةُ أو الضوءُ الدافئ لا يبقى منه شيء. الشرطُ أن
  // يكون الحبرُ أغمقَ بوضوحٍ من ورقته (`faint`)، والورقةُ فاتحةٌ لا داكنة (`darkPaper`)، بلا سطور. و`paperSat` يُقاس ولا يُحكم به.
  /** مربّعٌ أعتمُ من هذا الجزء من أنصع الورق ليس ورقًا (طاولة)، فإن بلغ ثلثَ الصورة فالأرضُ ليست ورقة */
  offPaper: 0.4,
  offPaperShare: 0.3,
  /** وما بين ذلك وهذا الجزء ظلٌّ كبير، فإن بلغ خُمسَ الصورة فالضوءُ رديء (عتمةُ الأركان أخفُّ منه) */
  shadowAt: 0.66,
  shadowShare: 0.2,
  /** **السطور**: أثرٌ خفيف (عتمتُه فوق هذا) يمتدّ نصفَ الصورة رفيعًا، وأغلبُ نقاطه دون `lineDark`؛ اثنان منه ورقٌ مسطَّر أو مربّعات */
  markAt: 0.1,
  lineDark: 0.4,
  lineFaint: 0.7,
  lines: 2,
  /** **الحبر الباهت**: عتمةُ أغمق الحبر (المئين ٩٥) دون هذا */
  faint: 0.42,
  /** وإن لم يبقَ قلبُ خطٍّ أصلًا وفي الصورة أثرٌ بهذا القدر منها فهو توقيعٌ باهتٌ لا صورةٌ بلا توقيع */
  faintMarks: 0.004,
  /** **الضبابيّة**: عرضُ حافّة الخطّ بالنقاط (على صورة العمل) فوق هذا. الحادّةُ نحوُ ٢، والليّنةُ قليلًا نحوُ ٥، والضبابيّةُ فوق ١٤ */
  blur: 8,
  /** **المقصوص**: قطعةٌ تلمس حافّةَ الصورة (في هذا الجزء منها) وفيها من الحبر هذا الجزءُ فأكثر؛ وأصغرُ منها يُترك كذرّة */
  edgeMargin: 0.004,
  edgeShare: 0.03,
  /** **الصغير**: الحبرُ لا يبلغ هذا الجزءَ من عرض الصورة ولا من ارتفاعها، أو أطولُ ضلعيه دون هذه النقاط */
  small: 0.15,
  smallPx: 80,
  /** **ليس وحده**: الحبرُ أكثرُ من هذا الجزء من الصورة، أو يملأ أكثرَ من هذا من مستطيله، أو قطعُه أكثرُ من هذا، أو سطورُه ثلاثةٌ عريضة */
  inkShare: 0.15,
  dense: 0.45,
  parts: 30,
  rows: 3,
  rowWide: 0.35,
} as const;

/** ما يُقاس في الصورة قبل الحكم (يُعاد مع الحكم ليُرى في المِعيار لماذا قُبلت أو رُفضت) */
export type PhotoMeasure = {
  paperLum: number; paperSat: number; offPaper: number; shadow: number; lines: number;
  ink: number; faintMarks: number; contrast: number; edge: number;
  inkShare: number; density: number; parts: number; rows: number; cut: boolean; reach: number; side: number;
};

/** سببُ الرفض، وكلٌّ له جملتُه وحلُّه (`SAY`) */
export type Flaw = "paper" | "lines" | "desk" | "light" | "none" | "faint" | "alone" | "cut" | "small";

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const quantile = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

/** **القياس** (ويُسقط من الحبر قطعَ الحافّة الصغيرة: ذرّاتٌ لا توقيعٌ مقصوص) */
function measure(r: Reading): PhotoMeasure {
  const { W, H, dark, label, parts, map } = r;
  const N = W * H;

  // ١) الورقة من خريطتها
  const tl: number[] = [], ts: number[] = [];
  for (let t = 0; t < map.tx * map.ty; t++) {
    const R = map.bg[t * 3], G = map.bg[t * 3 + 1], B = map.bg[t * 3 + 2];
    tl.push(luminance(R, G, B));
    const mx = Math.max(R, G, B);
    ts.push(mx > 0 ? (mx - Math.min(R, G, B)) / mx : 0);
  }
  const ref = quantile(tl, 0.9);
  const offPaper = tl.filter((v) => v < JUDGE.offPaper * ref).length / tl.length;
  const shadow = tl.filter((v) => v >= JUDGE.offPaper * ref && v < JUDGE.shadowAt * ref).length / tl.length;

  // ٢) السطور: الأثرُ الخفيفُ الممتدّ رفيعًا (أو شبكةٌ واحدةٌ تعمّ الصورة)
  const markMask = new Uint8Array(N);
  for (let p = 0; p < N; p++) if (dark[p] > JUDGE.markAt) markMask[p] = 1;
  const marks = components(markMask, W, H);
  const faintIn = new Uint32Array(marks.parts.length);
  for (let p = 0; p < N; p++) if (marks.label[p] && dark[p] < JUDGE.lineDark) faintIn[marks.label[p]]++;
  let lines = 0, markCount = 0;
  for (let id = 1; id < marks.parts.length; id++) {
    const c = marks.parts[id];
    markCount += c.count;
    if (faintIn[id] / c.count < JUDGE.lineFaint) continue;
    const bw = c.maxX - c.minX + 1, bh = c.maxY - c.minY + 1;
    if (bw >= 0.5 * W && bh <= 0.12 * H) lines++;
    else if (bh >= 0.5 * H && bw <= 0.12 * W) lines++;
    else if (bw >= 0.6 * W && bh >= 0.6 * H && c.count / (bw * bh) < 0.3) lines += 2;
  }

  // ٣) الحبر: قطعُ الحافّة — الكبيرةُ توقيعٌ مقصوص، والصغيرةُ ذرّةٌ تُترك
  const margin = Math.max(2, Math.round(JUDGE.edgeMargin * Math.max(W, H)));
  let total = 0;
  for (let id = 1; id < parts.length; id++) if (parts[id].kept) total += parts[id].count;
  let cut = false;
  for (let id = 1; id < parts.length; id++) {
    const c = parts[id];
    if (!c.kept) continue;
    const touches = c.minX < margin || c.minY < margin || c.maxX >= W - margin || c.maxY >= H - margin;
    if (!touches) continue;
    if (c.count >= JUDGE.edgeShare * total) cut = true;
    else c.kept = false;
  }
  total = 0;
  let minX = W, minY = H, maxX = -1, maxY = -1, count = 0;
  for (let id = 1; id < parts.length; id++) {
    const c = parts[id];
    if (!c.kept) continue;
    total += c.count;
    if (c.minX < minX) minX = c.minX;
    if (c.minY < minY) minY = c.minY;
    if (c.maxX > maxX) maxX = c.maxX;
    if (c.maxY > maxY) maxY = c.maxY;
  }
  for (let id = 1; id < parts.length; id++) if (parts[id].kept && parts[id].count >= Math.max(6, 0.001 * total)) count++;
  const none: PhotoMeasure = {
    paperLum: median(tl), paperSat: median(ts), offPaper, shadow, lines,
    ink: 0, faintMarks: markCount / N, contrast: 0, edge: 0, inkShare: 0, density: 0, parts: 0, rows: 0, cut: false, reach: 0, side: 0,
  };
  if (!total) return none;
  const bw = maxX - minX + 1, bh = maxY - minY + 1;

  // ٤) التباين: عتمةُ أغمق الحبر
  const hist = new Uint32Array(256);
  for (let p = 0; p < N; p++) if (label[p] && parts[label[p]].kept) hist[Math.min(255, Math.round(dark[p] * 255))]++;
  let need = Math.ceil(total * 0.05), at = 255;
  for (; at > 0; at--) { need -= hist[at]; if (need <= 0) break; }
  const contrast = at / 255;

  // ٥) الضبابيّة: عرضُ الحافّة = نقاطُ ما بين ربع العتمة وثلاثة أرباعها ÷ (مجموعُ ميلها ÷ العتمة)
  let band = 0, slope = 0;
  const lo = 0.25 * contrast, hi = 0.75 * contrast, g = 8;
  for (let y = Math.max(1, minY - g); y <= Math.min(H - 2, maxY + g); y++) {
    for (let x = Math.max(1, minX - g); x <= Math.min(W - 2, maxX + g); x++) {
      const p = y * W + x, d = dark[p];
      if (d < lo || d > hi) continue;
      band++;
      slope += Math.hypot((dark[p + 1] - dark[p - 1]) / 2, (dark[p + W] - dark[p - W]) / 2);
    }
  }
  const edge = slope > 0 ? (band * contrast) / slope : 0;

  // ٦) السطور العريضة: صفوفٌ فيها حبرٌ تتّصل (فجوةٌ صغيرةٌ لا تقطعها)، ويُعدّ منها ما امتدّ في عرض الحبر
  const rowMin = new Int32Array(bh).fill(W), rowMax = new Int32Array(bh).fill(-1);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const l = label[y * W + x];
      if (!l || !parts[l].kept) continue;
      if (x < rowMin[y - minY]) rowMin[y - minY] = x;
      if (x > rowMax[y - minY]) rowMax[y - minY] = x;
    }
  }
  const gap = Math.max(2, Math.round(0.02 * bh));
  let rows = 0, bandMin = W, bandMax = -1, bandH = 0, holes = 0;
  const close = () => { if (bandMax >= 0 && bandMax - bandMin + 1 >= JUDGE.rowWide * bw && bandH >= Math.max(3, 0.04 * bh)) rows++; bandMin = W; bandMax = -1; bandH = 0; };
  for (let y = 0; y < bh; y++) {
    if (rowMax[y] < 0) { if (bandMax >= 0 && ++holes > gap) close(); continue; }
    if (bandMax >= 0) bandH += holes;
    holes = 0;
    bandH++;
    if (rowMin[y] < bandMin) bandMin = rowMin[y];
    if (rowMax[y] > bandMax) bandMax = rowMax[y];
  }
  close();

  return {
    ...none,
    ink: total, contrast, edge, inkShare: total / N, density: total / (bw * bh), parts: count, rows, cut,
    reach: Math.max(bw / W, bh / H), side: Math.max(bw, bh),
  };
}

/** **الحكم** على ما قيس، بترتيبٍ يقول أوّلَ عيبٍ يُصلَح: الورقة، ثمّ الضوء، ثمّ الحبر، ثمّ ما حوله، ثمّ القصّ، ثمّ البعد. */
export function verdict(m: PhotoMeasure): Flaw | null {
  if (m.paperLum < JUDGE.darkPaper) return "paper";
  if (m.offPaper >= JUDGE.offPaperShare) return "desk";
  if (m.lines >= JUDGE.lines) return "lines";
  if (m.shadow >= JUDGE.shadowShare) return "light";
  if (!m.ink) return m.faintMarks >= JUDGE.faintMarks ? "faint" : "none";
  if (m.edge > JUDGE.blur) return "light";
  if (m.contrast < JUDGE.faint) return "faint";
  if (m.inkShare > JUDGE.inkShare || m.density > JUDGE.dense || m.parts > JUDGE.parts || m.rows >= JUDGE.rows) return "alone";
  if (m.cut) return "cut";
  if (m.reach < JUDGE.small || m.side < JUDGE.smallPx) return "small";
  return null;
}

/** **صورةُ التوقيع: تُقبل أو تُرفض بسببها**، والمقبولةُ حبرُها المنظَّفُ ومستطيلُ قصّه (كـ`cleanInk`) */
export function judgePhoto(px: Pixels):
  | { ok: false; flaw: Flaw; m: PhotoMeasure | null }
  | { ok: true; pixels: Pixels; box: Box; m: PhotoMeasure } {
  const r = readInk(px);
  if (!r) return { ok: false, flaw: "none", m: null };
  const m = measure(r);
  const flaw = verdict(m);
  if (flaw) return { ok: false, flaw, m };
  const done = finish(r);
  if (!done) return { ok: false, flaw: "none", m };
  return { ok: true, ...done, m };
}

/** قصُّ مستطيلٍ من المصفوفة. */
export function cropPixels(px: Pixels, box: Box): Pixels {
  const data = new Uint8ClampedArray(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const from = ((box.y + y) * px.width + box.x) * 4;
    data.set(px.data.subarray(from, from + box.w * 4), y * box.w * 4);
  }
  return { width: box.w, height: box.h, data };
}

/**
 * **مقاسُ الصورة المرفوعة**: تصغيرٌ لا تكبير، في حدّي العرض والارتفاع. و`cw`/`ch` لوحتُها: لا تقلّ عن أصغر ضلعٍ تقبله القاعدة
 * (`SIGNATURE_MIN_SIDE`)، فتوقيعٌ قصيرٌ جدًّا يُوضع في وسط لوحةٍ شفّافة لا يُمطّ.
 */
export function fitSize(w: number, h: number): { w: number; h: number; cw: number; ch: number } {
  const s = Math.min(1, CLEAN.outWidth / w, CLEAN.outHeight / h);
  const dw = Math.max(1, Math.round(w * s)), dh = Math.max(1, Math.round(h * s));
  return { w: dw, h: dh, cw: Math.max(SIGNATURE_MIN_SIDE, dw), ch: Math.max(SIGNATURE_MIN_SIDE, dh) };
}

/** هل يُحاول فتحَ هذا الملفّ؟ صورةٌ بنوعها، أو HEIC بامتداده (بعض الأجهزة تسلّمه بلا نوع). */
export const looksLikePhoto = (type: string, name: string) => type.startsWith("image/") || /\.(heic|heif)$/i.test(name);

/** ما يقبله حقلُ الاختيار */
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/heic,image/heif,image/webp,.heic,.heif";

export type CleanResult = { ok: true; blob: Blob; width: number; height: number } | { ok: false; message: string };

/** جملُ الرفض بلغة الشاشة: السببُ ثمّ الحلّ */
const SAY = {
  notPhoto: "اختر صورة لتوقيعك: JPG أو PNG.",
  tooBig: "الصورة كبيرة جدًا، اختر صورة أصغر.",
  unreadable: "ما قدرنا نفتح الصورة، جرّب صورة JPG أو PNG.",
  failed: "صار خلل في تجهيز الصورة، حاول مرة ثانية.",
  none: "ما لقينا توقيعًا في الصورة، صوّره على ورقة فاتحة وجرّب.",
  paper: "التوقيع ما يبان على الورقة، وقّع بقلم أغمق على ورقة فاتحة.",
  lines: "صوّر توقيعك على ورقة بلا سطور.",
  desk: "قرّب الجوال من الورقة حتى تملأ الصورة.",
  light: "الصورة مو واضحة، صوّرها في ضوء أحسن.",
  faint: "التوقيع باهت، وقّع بقلم أغمق.",
  alone: "صوّر التوقيع وحده.",
  cut: "التوقيع مقصوص، صوّره كامل.",
  small: "قرّب الجوال من الورقة.",
} as const satisfies Record<Flaw | "notPhoto" | "tooBig" | "unreadable" | "failed", string>;

/** فكُّ الصورة باتّجاهها الصحيح (صورُ الجوّال تحمل دورانَها في بياناتها)، أو `null` إن لم يفكّها المتصفّح (HEIC في أكثر غير سفاري). */
async function decode(file: Blob): Promise<{ src: CanvasImageSource; width: number; height: number; done: () => void } | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { src: bmp, width: bmp.width, height: bmp.height, done: () => bmp.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      return { src: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
    } catch {
      URL.revokeObjectURL(url);
      return null;
    }
  }
}

/**
 * **من صورة الورقة إلى توقيعٍ مرسوم** جاهزٍ للرفع (محمد ٢٠٢٦-١٢-٠٥): تُحكم الصورةُ أوّلًا (`judgePhoto`) فتُرفض بسببها وحلّه، ثمّ يُنظَّف
 * حبرُها ويُتتبَّع خطوطًا (`trace.ts`) تُملأ بلون `ink` (لونِ قلم لوح الرسم نفسِه) على أرضٍ شفّافة، مقصوصةً على حدودها بهامش، في حدّ
 * العرض نفسِه (`fitSize`). فلا يصل من الصورة إلى الملفّ إلّا شكلُ الحبر.
 */
export async function cleanSignaturePhoto(file: File, ink: string): Promise<CleanResult> {
  if (!looksLikePhoto(file.type, file.name)) return { ok: false, message: SAY.notPhoto };
  if (file.size > CLEAN.rawMax) return { ok: false, message: SAY.tooBig };
  const img = await decode(file);
  if (!img || !img.width || !img.height) return { ok: false, message: SAY.unreadable };
  try {
    const s = Math.min(1, CLEAN.workSide / Math.max(img.width, img.height));
    const W = Math.max(1, Math.round(img.width * s)), H = Math.max(1, Math.round(img.height * s));
    const work = document.createElement("canvas");
    work.width = W;
    work.height = H;
    const wx = work.getContext("2d", { willReadFrequently: true });
    if (!wx) return { ok: false, message: SAY.failed };
    // أرضٌ بيضاء أوّلًا: صورةُ PNG شفّافةٌ أصلًا تبقى شفّافة، لا سوداء
    wx.fillStyle = "white";
    wx.fillRect(0, 0, W, H);
    wx.drawImage(img.src, 0, 0, W, H);
    const read = judgePhoto(wx.getImageData(0, 0, W, H));
    if (!read.ok) return { ok: false, message: SAY[read.flaw] };

    // الحبرُ المقصوص حقلًا، ثمّ خطوطًا
    const cut = cropPixels(read.pixels, read.box);
    const alpha = new Uint8Array(cut.width * cut.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = cut.data[i * 4 + 3];
    const f = fieldOf(alpha, cut.width, cut.height);
    const loops = traceInk(f.field, f.w, f.h);
    if (!loops.length) return { ok: false, message: SAY.none };

    const fit = fitSize(cut.width, cut.height);
    const outC = document.createElement("canvas");
    outC.width = fit.cw;
    outC.height = fit.ch;
    const ox = outC.getContext("2d");
    if (!ox) return { ok: false, message: SAY.failed };
    ox.fillStyle = ink;
    ox.fill(new Path2D(loopsPath(loops, (fit.w / cut.width) * f.k, (fit.cw - fit.w) / 2, (fit.ch - fit.h) / 2)), "evenodd");
    const blob = await new Promise<Blob | null>((ok) => outC.toBlob(ok, SIGNATURE_TYPE));
    if (!blob) return { ok: false, message: SAY.failed };
    if (blob.size > SIGNATURE_MAX_BYTES) return { ok: false, message: SAY.tooBig };
    return { ok: true, blob, width: fit.cw, height: fit.ch };
  } catch {
    return { ok: false, message: SAY.failed };
  } finally {
    img.done();
  }
}
