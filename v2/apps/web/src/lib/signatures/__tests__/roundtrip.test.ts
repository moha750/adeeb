/**
 * مِعيارُ **الطريق كلِّه** (محمد ٢٠٢٦-١٢-٠٥): صورةُ توقيعٍ مصنوعةٌ تُحكم (`judgePhoto`) ثمّ يُتتبَّع حبرُها (`trace.ts`)، فيعود رسمًا
 * بمساحة حبره وحدوده تقريبًا، وعقدتُه ثقبٌ مفتوح. ما يلمس المتصفّح (اللوحةُ و`Path2D`) خارجَه.
 */
import { describe, expect, it } from "vitest";
import { cropPixels, judgePhoto } from "../clean";
import { fieldOf, insideEvenOdd, loopArea, traceInk, type Loop } from "../trace";
import { photo, signature } from "./photo";

function evenOddArea(loops: Loop[], w: number, h: number) {
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (insideEvenOdd(loops, x + 0.5, y + 0.5)) n++;
  return n;
}

function bounds(loops: Loop[]) {
  let x0 = Infinity, x1 = -Infinity;
  for (const l of loops) for (const p of l) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
  return { x0, x1 };
}

describe("من الصورة إلى رسم", () => {
  it("توقيعٌ مصوَّر يعود رسمًا بمساحة حبره وحدوده تقريبًا", { timeout: 30000 }, () => {
    const r = judgePhoto(photo({ w: 600, h: 400, strokes: signature(), width: 6 }));
    if (!r.ok) throw new Error(r.flaw);
    const cut = cropPixels(r.pixels, r.box);
    const alpha = new Uint8Array(cut.width * cut.height);
    let want = 0;
    for (let i = 0; i < alpha.length; i++) { alpha[i] = cut.data[i * 4 + 3]; if (alpha[i] >= 128) want++; }
    const f = fieldOf(alpha, cut.width, cut.height);
    const loops = traceInk(f.field, f.w, f.h);
    expect(loops.length).toBeGreaterThan(0);
    const got = evenOddArea(loops, f.w, f.h);
    expect(Math.abs(got - want) / want).toBeLessThan(0.15);
    const b = bounds(loops);
    expect(b.x0).toBeLessThan(cut.width * 0.08);
    expect(b.x1).toBeGreaterThan(cut.width * 0.92);
    // عقدةُ التوقيع (حلقةٌ في الحبر) تبقى ثقبًا مفتوحًا
    expect(loops.some((l) => Math.sign(loopArea(l)) !== Math.sign(loopArea(loops[0])))).toBe(true);
  });
});
