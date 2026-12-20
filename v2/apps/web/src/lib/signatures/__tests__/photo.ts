/**
 * **صورٌ مصنوعةٌ لمِعيار الحكم** (`judge.test.ts`): ورقةٌ بلونها وظلّها وعتمة أركانها، وعليها توقيعٌ يُرسم بالمسافة إلى خطوطه
 * (حافّتُه ناعمةٌ كما تلتقطها الكاميرا)، ثمّ ضبابٌ إن طُلب. لا متصفّح: مصفوفةُ بكسلات كما يعطيها `getImageData`.
 */
import type { Pixels } from "../clean";

export type RGB = [number, number, number];
export type P = [number, number];

export type PhotoSpec = {
  w: number;
  h: number;
  paper?: RGB;
  /** عتمةُ الأركان: ٠ بلا، و٠٫٢ يعتم الركنُ خُمسًا */
  vignette?: number;
  /** ظلٌّ على جزءٍ من الورقة: من هذا الجزء من العرض إلى آخره، بهذه النسبة من النصوع */
  shadow?: { from: number; k: number; soft?: number };
  /** طاولةٌ تحت الورقة في أسفل الصورة: هذا الجزءُ منها بلونها */
  desk?: { share: number; rgb: RGB };
  /** خطوطُ التوقيع بإحداثيّاتٍ بين ٠ و١ من الصورة */
  strokes: P[][];
  ink?: RGB;
  /** غلظُ الخطّ بالنقاط */
  width?: number;
  /** سطورُ ورقٍ مسطَّر: كلَّ كذا نقطة، بلونها */
  lined?: { every: number; rgb: RGB };
  /** ضبابٌ: أنصافُ أقطارِ تمويهٍ صندوقيٍّ يُكرَّر */
  blur?: number[];
  /** ضجيجُ الكاميرا (± مستويات) */
  noise?: number;
};

function segDist(px: number, py: number, a: P, b: P) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0;
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}

/** مولّدٌ ثابتُ البذرة: الضجيجُ نفسُه في كلّ تشغيل */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function boxBlur(ch: Float32Array, w: number, h: number, r: number) {
  const t = new Float32Array(ch.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let d = -r; d <= r; d++) { const xx = x + d; if (xx >= 0 && xx < w) { s += ch[y * w + xx]; n++; } }
    t[y * w + x] = s / n;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, n = 0;
    for (let d = -r; d <= r; d++) { const yy = y + d; if (yy >= 0 && yy < h) { s += t[yy * w + x]; n++; } }
    ch[y * w + x] = s / n;
  }
}

export function photo(spec: PhotoSpec): Pixels {
  const { w, h } = spec;
  const paper = spec.paper ?? [238, 236, 230];
  const ink = spec.ink ?? [25, 35, 120];
  const half = (spec.width ?? 5) / 2;
  const segs: [P, P][] = [];
  for (const s of spec.strokes) {
    const pts = s.map(([x, y]) => [x * w, y * h] as P);
    for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i]]);
    if (pts.length === 1) segs.push([pts[0], pts[0]]);
  }
  // المسافةُ إلى أقرب خطّ: كلُّ قطعةٍ تحدّث ما حولها وحده (لا كلَّ الصورة)
  const dist = new Float32Array(w * h).fill(Infinity);
  for (const [a, b] of segs) {
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - half - 2)), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0]) + half + 2));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - half - 2)), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1]) + half + 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = segDist(x + 0.5, y + 0.5, a, b);
      if (v < dist[y * w + x]) dist[y * w + x] = v;
    }
  }
  const chans = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
  const rand = rng(7);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      let light = 1;
      if (spec.vignette) {
        const r = Math.hypot((cx / w - 0.5) * 2, (cy / h - 0.5) * 2) / Math.SQRT2;
        light *= 1 - spec.vignette * r * r;
      }
      if (spec.shadow) {
        // حافّةُ الظلّ ناعمةٌ بعرض `soft` من الصورة
        const s = spec.shadow.soft ?? 0;
        const t = s ? Math.max(0, Math.min(1, (cx / w - spec.shadow.from) / s + 0.5)) : cx / w > spec.shadow.from ? 1 : 0;
        light *= 1 - (1 - spec.shadow.k) * t;
      }
      let base: RGB = paper;
      if (spec.lined && Math.abs((cy % spec.lined.every) - spec.lined.every / 2) < 1) base = spec.lined.rgb;
      if (spec.desk && cy / h > 1 - spec.desk.share) base = spec.desk.rgb;
      const cov = Math.max(0, Math.min(1, half + 0.5 - dist[y * w + x]));
      for (let c = 0; c < 3; c++) chans[c][y * w + x] = (base[c] * (1 - cov) + ink[c] * cov) * light;
    }
  }
  for (const r of spec.blur ?? []) for (const ch of chans) boxBlur(ch, w, h, r);
  const data = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const n = spec.noise ? (rand() * 2 - 1) * spec.noise : 0;
    data[p * 4] = chans[0][p] + n;
    data[p * 4 + 1] = chans[1][p] + n;
    data[p * 4 + 2] = chans[2][p] + n;
    data[p * 4 + 3] = 255;
  }
  return { width: w, height: h, data };
}

/** **توقيعٌ مكتوبٌ باليد** بين (x0,y0) و(x1,y1) من الصورة: خطٌّ متموّجٌ بعقدة، وذيلٌ تحته، ونقطتان */
export function signature(x0 = 0.2, y0 = 0.3, x1 = 0.8, y1 = 0.7): P[][] {
  const W = x1 - x0, H = y1 - y0;
  const at = (u: number, v: number): P => [x0 + u * W, y0 + v * H];
  const body: P[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    body.push(at(t, 0.5 + 0.28 * Math.sin(t * 13) * (1 - 0.5 * t) - 0.1 * Math.sin(t * 3)));
  }
  const loop: P[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    loop.push(at(0.35 + 0.08 * Math.cos(a), 0.35 + 0.2 * Math.sin(a)));
  }
  const tail: P[] = [at(0.15, 0.9), at(0.55, 0.97), at(0.95, 0.85)];
  return [body, loop, tail, [at(0.62, 0.12)], [at(0.68, 0.1)]];
}

/** **سطورٌ مكتوبة** (صفحةٌ لا توقيع): كلماتٌ قصيرةٌ متفرّقةٌ في `lines` سطور */
export function textLines(lines = 4, words = 6): P[][] {
  const out: P[][] = [];
  for (let l = 0; l < lines; l++) {
    const y = 0.2 + (l * 0.6) / Math.max(1, lines - 1);
    for (let k = 0; k < words; k++) {
      const x = 0.1 + k * (0.8 / words);
      out.push([[x, y], [x + 0.03, y - 0.04], [x + 0.06, y], [x + 0.09, y - 0.03]]);
    }
  }
  return out;
}
