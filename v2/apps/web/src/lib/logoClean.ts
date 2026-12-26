/**
 * **شعارٌ بلا خلفيّة ولا فراغٍ حوله** (محمد ٢٠٢٦-١٢-٢٦) — كثيرٌ من الشركاء يرسلون شعارهم صورةً على مربّعٍ أبيض. فيُنزع المربّعُ ويُقصّ ما
 * حول الشعار في المتصفّح قبل الرفع، ويرى صاحبُه الناتجَ على الورقة ويقدر أن يعود إلى الأصل.
 *
 * وليس هذا تنظيفَ التوقيع (`lib/signatures/clean.ts`): هناك حبرٌ واحدٌ يُعاد رسمُه بلونٍ واحد، وهنا ألوانٌ لا تُمسّ. فالخلفيّةُ تُعرف من
 * **حافّة الصورة** لا من النصوع: لونُها يُقاس على الإطار كلِّه ويُسمح له أن يميل (ظلٌّ خفيفٌ أو إضاءةٌ من جهة)، ثمّ تُملأ من الحافّة إلى الداخل،
 * فأبيضُ داخل الشعار يبقى لأنّه لا يتّصل بها. وحوافُّ الشعار يُفصل عنها لونُ الخلفيّة فلا يبقى حوله خيطٌ أبيض.
 *
 * **وما لا يُعرف لا يُخمَّن**: خلفيّةٌ فيها صورةٌ أو نقشٌ ترجع «busy» ويبقى الأصلُ كما هو.
 * الحسابُ نقيٌّ على مصفوفة البكسلات (`cleanLogo`) ويُقاس في `__tests__/logoClean.test.ts`؛ وما يلمس المتصفّحَ في `readLogo` وحدها.
 */
export type LogoPixels = { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> };

/** `cut` نُزعت الخلفيّة، و`clear` شفّافٌ من أصله فقُصّ فراغُه وحده، و`busy` خلفيّةٌ لا تُنزع، و`empty` لا شيء فيها */
export type LogoClean =
  | { kind: "cut" | "clear"; pixels: LogoPixels; /** موضعُ الشعار من الصورة */ box: { x: number; y: number; w: number; h: number }; /** الشعارُ نفسُه فاتحٌ فلا يُرى على ورقةٍ بيضاء */ pale: boolean }
  | { kind: "busy" | "empty" };

export const LOGO = {
  /** أطولُ ضلعٍ يُحسب عليه ويُرفع */
  side: 1200,
  /** دون هذا (بعد القصّ) يبهت الشعارُ على الشاشات الكثيفة */
  small: 280,
  /** إطارٌ أكثرُه شفّاف: الشعارُ مفرَّغٌ من أصله */
  clearShare: 0.5,
  /** أقلُّ ما يُتسامح به في لون الخلفيّة، وأكثرُه (فوقه نقشٌ أو صورة) */
  near: 14,
  nearMax: 42,
  /** أقلُّ نصيبٍ من الإطار يوافق الخلفيّة (الشعارُ قد يلمس حافّةً أو اثنتين) */
  ring: 0.7,
  /** خلفيّةٌ أفتحُ من هذا: ما حبسه الشعارُ من لونها أبيضُ من الشعار فيبقى. ودونه فراغاتُ الحروف، فتُفرَّغ */
  white: 232,
  /** نصوعٌ يغيب على الورقة البيضاء، ونصيبُه من الشعار الذي يجعله «فاتحًا» */
  paleAt: 0.88,
  paleShare: 0.6,
  /** وعلى خلفيّةٍ داكنةٍ (كلُّ قنواتها دون `dark`) يكفي أقلُّ: كتابةٌ بيضاءُ بجانب رمزٍ ملوّن */
  dark: 190,
  paleOnDark: 0.2,
  /** نصيبُ الحدّ الذائب من حدود الشعار: فوقه قُطعت الخلفيّةُ في وسطها */
  softShare: 0.15,
} as const;

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** حلُّ معادلاتٍ خطّيّةٍ صغيرة (غاوس بأكبر مرتكز) */
function solve(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (Math.abs(a[p][c]) < 1e-9) return null;
    [a[c], a[p]] = [a[p], a[c]];
    [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = a[r][c] / a[c][c];
      if (!k) continue;
      for (let j = c; j < n; j++) a[r][j] -= k * a[c][j];
      b[r] -= k * b[c];
    }
  }
  return b.map((v, i) => v / a[i][i]);
}

type Ground = { at: (x: number, y: number, c: number) => number; near: number };

/** **لونُ الخلفيّة من الإطار**: أكثرُ لونٍ تكرارًا فيه، ثمّ سطحٌ من الدرجة الثانية يمرّ بما وافقه (الإضاءةُ تميل من جهةٍ إلى جهة، وتعتم الأركان) */
const TERMS = 6;
const terms = (u: number, v: number) => [1, u, v, u * u, v * v, u * v];
function groundOf({ width: W, height: H, data }: LogoPixels): Ground | null {
  const ring: number[] = [];
  const band = Math.max(1, Math.round(Math.min(W, H) * 0.01));
  const step = Math.max(1, Math.round((W + H) / 1500));
  const put = (x: number, y: number) => { const p = y * W + x; if (data[p * 4 + 3] > 250) ring.push(p); };
  for (let k = 0; k < band; k++) {
    for (let x = 0; x < W; x += step) { put(x, k); put(x, H - 1 - k); }
    for (let y = band; y < H - band; y += step) { put(k, y); put(W - 1 - k, y); }
  }
  if (ring.length < 8) return null;
  const bins = new Map<number, number>();
  for (const p of ring) { const o = p * 4, k = ((data[o] >> 4) << 8) | ((data[o + 1] >> 4) << 4) | (data[o + 2] >> 4); bins.set(k, (bins.get(k) ?? 0) + 1); }
  const top = [...bins].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  let plane = [8, 4, 0].map((s) => [((top >> s) & 15) * 16 + 8, 0, 0, 0, 0, 0]);
  const at = (x: number, y: number, c: number) => { const q = plane[c], u = x / W, v = y / H; return q[0] + (q[1] + q[3] * u + q[5] * v) * u + (q[2] + q[4] * v) * v; };
  const off = (p: number) => { const x = p % W, y = (p - x) / W, o = p * 4; return Math.max(Math.abs(data[o] - at(x, y, 0)), Math.abs(data[o + 1] - at(x, y, 1)), Math.abs(data[o + 2] - at(x, y, 2))); };
  for (let round = 0; round < 6; round++) {
    const reach = round < 4 ? 48 : 30;
    const m = Array.from({ length: TERMS }, () => Array<number>(TERMS).fill(0)), v = [0, 1, 2].map(() => Array<number>(TERMS).fill(0));
    let n = 0;
    for (const p of ring) {
      if (off(p) > reach) continue;
      n++;
      const x = p % W, f = terms(x / W, (p - x) / W / H);
      for (let i = 0; i < TERMS; i++) { for (let j = 0; j < TERMS; j++) m[i][j] += f[i] * f[j]; for (let c = 0; c < 3; c++) v[c][i] += f[i] * data[p * 4 + c]; }
    }
    if (n < 8) return null;
    const next = v.map((b) => solve(m.map((r) => [...r]), [...b]));
    if (next.some((q) => !q)) break;
    plane = next as number[][];
  }
  const fits = ring.map(off).filter((d) => d <= LOGO.nearMax).sort((a, b) => a - b);
  if (fits.length < ring.length * LOGO.ring) return null;
  // ضجيجُ الإطار نفسِه يقول كم يُتسامح: ورقةٌ نظيفةٌ قليلٌ، وJPG المضغوطُ أكثر
  const noise = fits[Math.floor(fits.length * 0.97)];
  if (noise > LOGO.nearMax * 0.7) return null;
  return { at, near: Math.min(LOGO.nearMax, Math.max(LOGO.near, noise * 1.6 + 6)) };
}

/** القصُّ على حدود ما يُرى، والمقاسُ الجديدُ مقاسُه */
function trim({ width: W, height: H, data }: LogoPixels, paleShare: number = LOGO.paleShare): { pixels: LogoPixels; box: { x: number; y: number; w: number; h: number }; pale: boolean } | null {
  let x0 = W, y0 = H, x1 = -1, y1 = -1, solid = 0, light = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4;
    if (data[o + 3] < 24) continue;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (data[o + 3] < 128) continue;
    solid++;
    if ((0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255 > LOGO.paleAt) light++;
  }
  if (!solid) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) out.set(data.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x0 + w) * 4), y * w * 4);
  return { pixels: { width: w, height: h, data: out }, box: { x: x0, y: y0, w, h }, pale: light / solid > paleShare };
}

export function cleanLogo(px: LogoPixels): LogoClean {
  const { width: W, height: H, data } = px;
  const N = W * H;
  let edge = 0, clear = 0;
  for (let x = 0; x < W; x++) for (const y of [0, H - 1]) { edge++; if (data[(y * W + x) * 4 + 3] < 24) clear++; }
  for (let y = 0; y < H; y++) for (const x of [0, W - 1]) { edge++; if (data[(y * W + x) * 4 + 3] < 24) clear++; }
  if (clear >= edge * LOGO.clearShare) { const t = trim(px); return t ? { kind: "clear", ...t } : { kind: "empty" }; }

  const g = groundOf(px);
  if (!g) return { kind: "busy" };
  // بُعدُ كلِّ نقطةٍ عن لون الخلفيّة في موضعها
  const far = new Float32Array(N);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    const o = p * 4;
    far[p] = Math.max(Math.abs(data[o] - g.at(x, y, 0)), Math.abs(data[o + 1] - g.at(x, y, 1)), Math.abs(data[o + 2] - g.at(x, y, 2)));
  }
  // الملءُ من الحافّة إلى الداخل
  const ground = new Uint8Array(N), stack = new Int32Array(N);
  let top = 0;
  const take = (p: number) => { if (!ground[p] && far[p] <= g.near) { ground[p] = 1; stack[top++] = p; } };
  for (let x = 0; x < W; x++) { take(x); take(N - 1 - x); }
  for (let y = 0; y < H; y++) { take(y * W); take(y * W + W - 1); }
  while (top) {
    const p = stack[--top], x = p % W;
    if (x) take(p - 1);
    if (x < W - 1) take(p + 1);
    if (p >= W) take(p - W);
    if (p < N - W) take(p + W);
  }
  const mid = [0, 1, 2].map((c) => g.at(W / 2, H / 2, c));
  if (Math.min(...mid) < LOGO.white) for (let p = 0; p < N; p++) if (far[p] <= g.near * 0.8) ground[p] = 1;

  // ذرّةٌ وحدها ليست من الشعار (غبارُ الصورة وضجيجُ الضغط): كانت تمدّ القصَّ إلى مكانها
  const seen = new Uint8Array(N), speck = Math.max(4, Math.round(N * 0.00002));
  for (let s = 0; s < N; s++) {
    if (ground[s] || seen[s]) continue;
    let head = 0, tail = 0, peak = 0;
    stack[tail++] = s; seen[s] = 1;
    while (head < tail) {
      const p = stack[head++], x = p % W;
      if (far[p] > peak) peak = far[p];
      for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W < N ? p + W : -1]) if (q >= 0 && !ground[q] && !seen[q]) { seen[q] = 1; stack[tail++] = q; }
    }
    if (tail < speck || peak < g.near * 1.5) for (let k = 0; k < tail; k++) ground[stack[k]] = 1;
  }

  // **الحافّة**: ما لاصق الخلفيّةَ خليطٌ من لونين. يُؤخذ لونُ الشعار من أبعد جارٍ عنها، فتُعرف نسبةُ الخليط ويُنزع منه لونُها
  const out = new Uint8ClampedArray(data);
  const R = 3;
  let rim = 0, soft = 0;
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    const o = p * 4;
    let touch = false, best = p, bare = 0;
    for (let j = Math.max(0, y - R); j <= Math.min(H - 1, y + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(W - 1, x + R); i++) {
      const q = j * W + i;
      if (ground[q] !== ground[p] && Math.abs(i - x) <= 2 && Math.abs(j - y) <= 2) touch = true;
      if (ground[q]) bare++;
      if (!ground[q] && (ground[best] || far[q] > far[best])) best = q;
    }
    if (!touch || ground[best]) { if (ground[p]) out[o + 3] = 0; continue; }
    // نقطةٌ باهتةٌ أكثرُ ما حولها خلفيّة: أثرُ ضغط JPG بجانب الشعار لا طرفُه
    if (!ground[p] && far[best] < g.near * 2.5 && bare > 24) { out[o + 3] = 0; continue; }
    if (!ground[p]) { rim++; if (far[best] < g.near * 1.8) soft++; }
    let dot = 0, len = 0;
    for (let c = 0; c < 3; c++) { const b = g.at(x, y, c), f = data[best * 4 + c] - b; dot += (data[o + c] - b) * f; len += f * f; }
    const a = clamp01(dot / Math.max(len, 1));
    if (a < (ground[p] ? 0.12 : 0.04)) { out[o + 3] = 0; continue; }
    if (a > 0.96) continue;
    // كلّما خفّت النقطةُ كبُر خطأُ الفصل، فيُؤخذ لونُها من الشعار نفسِه (كانت ذرّاتٌ داكنةٌ تظهر حول الشعار)
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(a * clamp255((data[o + c] - (1 - a) * g.at(x, y, c)) / a) + (1 - a) * data[best * 4 + c]);
    out[o + 3] = Math.round(a * 255);
  }
  // حدٌّ يذوب في الخلفيّة ليس حدَّ شعار: ضوءٌ أو ظلٌّ قُطع في وسطه
  if (soft > rim * LOGO.softShare) return { kind: "busy" };
  const t = trim({ width: W, height: H, data: out }, Math.max(...mid) < LOGO.dark ? LOGO.paleOnDark : LOGO.paleShare);
  return t ? { kind: "cut", ...t } : { kind: "empty" };
}

/** ما يُعرض ويُرفع: الشعارُ منظَّفًا إن أمكن، والأصلُ دائمًا (والفاتحُ على داكنٍ أصلُه مقصوصُ الفراغ بخلفيّته) */
export type LogoRead = { kind: LogoClean["kind"]; clean: File | null; original: File; pale: boolean; small: boolean };

const paint = (w: number, h: number) => { const el = document.createElement("canvas"); el.width = w; el.height = h; return el; };
async function save(el: HTMLCanvasElement, name: string): Promise<File | null> {
  const to = (type: string) => new Promise<Blob | null>((ok) => el.toBlob(ok, type, 0.92));
  let blob = await to("image/webp");
  // سفاري لا يكتب WEBP ويعيد PNG بصمت، وهو يحفظ الشفافيّة
  if (!blob) blob = await to("image/png");
  return blob && new File([blob], `${name}.${blob.type === "image/webp" ? "webp" : "png"}`, { type: blob.type });
}

/**
 * يفتح الملفَّ وينظّفه. وSVG يُرسم صورةً هنا ولا يُرفع نصُّه (قد يحمل ما ليس رسمًا)، فيقبله الموقعُ بأمانٍ وبمقاسٍ كبير.
 * `null`: الملفُّ لا يُفتح.
 */
export async function readLogo(file: File): Promise<LogoRead | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const vector = file.type === "image/svg+xml";
    const iw = img.naturalWidth || LOGO.side, ih = img.naturalHeight || LOGO.side;
    const k = vector ? LOGO.side / Math.max(iw, ih) : Math.min(1, LOGO.side / Math.max(iw, ih));
    const el = paint(Math.max(1, Math.round(iw * k)), Math.max(1, Math.round(ih * k)));
    const ctx = el.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, el.width, el.height);
    const name = file.name.replace(/\.[^.]+$/, "") || "logo";
    const original = await save(el, name);
    if (!original) return null;
    const r = cleanLogo(ctx.getImageData(0, 0, el.width, el.height));
    if (!("pixels" in r)) return { kind: r.kind, clean: null, original, pale: false, small: Math.max(iw, ih) < LOGO.small && !vector };
    const cut = paint(r.pixels.width, r.pixels.height);
    cut.getContext("2d")!.putImageData(new ImageData(r.pixels.data, r.pixels.width, r.pixels.height), 0, 0);
    // الفاتحُ يُعرض بخلفيّته، فيُقصّ فراغُها ويبقى حوله هامشٌ منها
    let framed: File | null = null;
    if (r.kind === "cut" && r.pale) {
      const m = Math.round(Math.max(r.box.w, r.box.h) * 0.12);
      const x = Math.max(0, r.box.x - m), y = Math.max(0, r.box.y - m), w = Math.min(el.width, r.box.x + r.box.w + m) - x, h = Math.min(el.height, r.box.y + r.box.h + m) - y;
      const frame = paint(w, h);
      frame.getContext("2d")!.drawImage(el, x, y, w, h, 0, 0, w, h);
      framed = await save(frame, name);
    }
    return { kind: r.kind, clean: await save(cut, name), original: framed ?? original, pale: r.pale, small: Math.max(cut.width, cut.height) < LOGO.small };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
