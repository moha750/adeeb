/**
 * **رسمُ التوقيع على الموقع** (محمد ٢٠٢٦-١٢-٠٥): الطريقُ الثاني بجانب صورة التوقيع على ورقة، لمن لا ورقةَ عنده أو لا كاميرا.
 * لوحٌ أبيضُ عريض (٣:١) يُرسم عليه بالإصبع أو القلم أو الفأرة، ثمّ يُصدَّر كما تُصدَّر الصورةُ المنظَّفة تمامًا (`clean.ts`):
 * PNG شفّاف، مقصوصٌ على حدود الحبر بهامشٍ صغير، في حدّ عرضه وارتفاعه (`fitSize`)، فيمضي في طريق الرفع القائم نفسِه.
 *
 * الخطُّ بلا ضغط (غلظٌ واحدٌ كقلم الحبر)، ناعمٌ بمنحنياتٍ تربيعيّة تمرّ بأوساط ما بين النقاط وتنعطف عند النقاط نفسِها،
 * فلا يظهر الخطُّ قطعًا مستقيمةً مكسورة. واللوحُ بمقاسٍ ثابتٍ بنقاطه (لا بمقاس الشاشة)، فغلظُ الخطّ في الملفّ واحدٌ
 * في الجوّال والحاسوب. ولونُ الحبر يُقرأ من اللوح نفسِه (`color` في `.ad-sig-pad`) فيبقى قرارُه في الهويّة لا هنا.
 *
 * الحسابُ نقيٌّ (`padPoint`، `addPoint`، `smoothStroke`، `inkBox`) ويُقاس في `__tests__/draw.test.ts`؛ وما يلمس المتصفّح
 * (الرسمُ على اللوحة والتصدير) في `paintStrokes` و`exportDrawing` وحدهما.
 */
import { fitSize, type Box, type CleanResult } from "./clean";
import { SIGNATURE_MAX_BYTES, SIGNATURE_TYPE } from "./rules";

export type Point = { x: number; y: number };
export type Stroke = Point[];

export const PAD = {
  /** اللوحُ بنقاطه: عريضٌ كسطر التوقيع في الخطاب، وأعرضُ من حدّ الملفّ (١٠٠٠) فيُصغَّر ولا يُكبَّر */
  width: 1500,
  height: 500,
  /** غلظُ الخطّ بنقاط اللوح: نحوُ ١٪ من عرض توقيعٍ يملأ اللوح، غلظُ قلم الحبر على الورقة */
  line: 12,
  /** نقطةٌ أقربُ من هذا إلى سابقتها لا تُضاف (رجفةُ اليد تكسّر المنحنى) */
  step: 2,
} as const;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/** من موضع المؤشّر على الشاشة إلى نقاط اللوح، محصورًا فيه (الخطُّ الذي يخرج من الحافّة يقف عليها) */
export function padPoint(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }): Point {
  return {
    x: clamp(((clientX - rect.left) / Math.max(1, rect.width)) * PAD.width, 0, PAD.width),
    y: clamp(((clientY - rect.top) / Math.max(1, rect.height)) * PAD.height, 0, PAD.height),
  };
}

/** يضيف النقطةَ إلى الخطّ إن بعدت عن آخر نقطةٍ فيه، ويقول هل أضافها */
export function addPoint(stroke: Stroke, p: Point): boolean {
  const last = stroke[stroke.length - 1];
  if (last && Math.hypot(p.x - last.x, p.y - last.y) < PAD.step) return false;
  stroke.push(p);
  return true;
}

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** **الخطُّ الناعم**: نقطةٌ واحدةٌ نقطة، وما زاد مسارٌ من أوّله بمنحنياتٍ تربيعيّة، نقطةُ انعطافها النقطةُ ونهايتُها الوسطُ بعدها */
export type Seg = { kind: "dot"; at: Point } | { kind: "path"; from: Point; curves: { c: Point; to: Point }[] };
export function smoothStroke(s: Stroke): Seg | null {
  if (!s.length) return null;
  if (s.length === 1) return { kind: "dot", at: s[0] };
  const curves: { c: Point; to: Point }[] = [];
  for (let i = 1; i < s.length - 1; i++) curves.push({ c: s[i], to: mid(s[i], s[i + 1]) });
  const end = s[s.length - 1];
  curves.push({ c: end, to: end });
  return { kind: "path", from: s[0], curves };
}

/** **حدودُ الحبر** بغلظ الخطّ وهامشٍ صغير (كقصّ الصورة المنظَّفة)، محصورةً في اللوح. `null` إن لم يُرسم شيء. */
export function inkBox(strokes: Stroke[], line: number = PAD.line): Box | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }
  if (maxX < minX) return null;
  const half = line / 2;
  const pad = Math.max(4, Math.round(0.03 * Math.max(maxX - minX + line, maxY - minY + line)));
  const x0 = Math.max(0, Math.floor(minX - half - pad)), y0 = Math.max(0, Math.floor(minY - half - pad));
  const x1 = Math.min(PAD.width, Math.ceil(maxX + half + pad)), y1 = Math.min(PAD.height, Math.ceil(maxY + half + pad));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** يرسم الخطوطَ على لوحةٍ بمقاس اللوح، بعد أن يمسحها (الأرضُ شفّافة: البياضُ من الهويّة لا من الملفّ) */
export function paintStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[], color: string, line: number = PAD.line) {
  ctx.clearRect(0, 0, PAD.width, PAD.height);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = line;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const s of strokes) {
    const seg = smoothStroke(s);
    if (!seg) continue;
    ctx.beginPath();
    if (seg.kind === "dot") {
      ctx.arc(seg.at.x, seg.at.y, line / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo(seg.from.x, seg.from.y);
    for (const q of seg.curves) ctx.quadraticCurveTo(q.c.x, q.c.y, q.to.x, q.to.y);
    ctx.stroke();
  }
}

const SAY = {
  empty: "ارسم توقيعك أولًا.",
  tooBig: "التوقيع كبير جدًا، امسحه وارسمه من جديد.",
  failed: "صار خلل في تجهيز التوقيع، حاول مرة ثانية.",
} as const;

/** **من الرسم إلى توقيعٍ شفّاف** جاهزٍ للرفع: يُرسم من جديدٍ على لوحةٍ خفيّة، ثمّ يُقصّ ويُصغَّر كالصورة المنظَّفة تمامًا. */
export async function exportDrawing(strokes: Stroke[], color: string): Promise<CleanResult> {
  const box = inkBox(strokes);
  if (!box) return { ok: false, message: SAY.empty };
  try {
    const src = document.createElement("canvas");
    src.width = PAD.width;
    src.height = PAD.height;
    const sx = src.getContext("2d");
    if (!sx) return { ok: false, message: SAY.failed };
    paintStrokes(sx, strokes, color);

    const fit = fitSize(box.w, box.h);
    const out = document.createElement("canvas");
    out.width = fit.cw;
    out.height = fit.ch;
    const ox = out.getContext("2d");
    if (!ox) return { ok: false, message: SAY.failed };
    ox.imageSmoothingEnabled = true;
    ox.imageSmoothingQuality = "high";
    ox.drawImage(src, box.x, box.y, box.w, box.h, Math.floor((fit.cw - fit.w) / 2), Math.floor((fit.ch - fit.h) / 2), fit.w, fit.h);
    const blob = await new Promise<Blob | null>((ok) => out.toBlob(ok, SIGNATURE_TYPE));
    if (!blob) return { ok: false, message: SAY.failed };
    if (blob.size > SIGNATURE_MAX_BYTES) return { ok: false, message: SAY.tooBig };
    return { ok: true, blob, width: fit.cw, height: fit.ch };
  } catch {
    return { ok: false, message: SAY.failed };
  }
}
