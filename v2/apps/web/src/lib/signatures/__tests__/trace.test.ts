/**
 * مِعيارُ **تتبّع الحبر** (`trace.ts`): الشكلُ يعود كما دخل (مساحتُه وحدودُه)، وثقوبُ الحروف تبقى مفتوحة، والذرّاتُ والثقوبُ
 * الصغيرةُ تسقط، والتبسيطُ لا يغيّر الشكل.
 */
import { describe, expect, it } from "vitest";
import { TRACE, fieldOf, insideEvenOdd, loopArea, loopsPath, simplifyLoop, traceInk, type Loop } from "../trace";

/** حقلٌ من دالّة: ١ حيث تصدق */
function field(w: number, h: number, ink: (x: number, y: number) => boolean) {
  const f = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) f[y * w + x] = ink(x + 0.5, y + 0.5) ? 1 : 0;
  return f;
}

function bounds(loops: Loop[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of loops) for (const p of l) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return { x0, y0, x1, y1 };
}

describe("traceInk", () => {
  it("الحلقةُ (حرفٌ بثقب): حدّان متعاكسان، والثقبُ مفتوح", () => {
    const w = 100, h = 100;
    const f = field(w, h, (x, y) => { const r = Math.hypot(x - 50, y - 50); return r >= 15 && r <= 35; });
    const loops = traceInk(f, w, h);
    expect(loops).toHaveLength(2);
    const [a, b] = loops.map(loopArea).sort((p, q) => Math.abs(q) - Math.abs(p));
    expect(Math.sign(a)).toBe(-Math.sign(b));
    expect(Math.abs(a)).toBeGreaterThan(Math.PI * 35 * 35 * 0.93);
    expect(Math.abs(a)).toBeLessThan(Math.PI * 35 * 35 * 1.05);
    expect(Math.abs(b)).toBeGreaterThan(Math.PI * 15 * 15 * 0.9);
    expect(Math.abs(b)).toBeLessThan(Math.PI * 15 * 15 * 1.12);
    expect(insideEvenOdd(loops, 50, 50)).toBe(false);
    expect(insideEvenOdd(loops, 50, 25)).toBe(true);
    expect(insideEvenOdd(loops, 50, 5)).toBe(false);
  });

  it("الخطُّ الغليظ يعود بمساحته وحدوده", () => {
    const w = 200, h = 100;
    const seg = (x: number, y: number) => {
      const ax = 20, ay = 30, bx = 180, by = 70;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      return Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))) <= 4;
    };
    const f = field(w, h, seg);
    let want = 0;
    for (const v of f) want += v;
    const loops = traceInk(f, w, h);
    expect(loops).toHaveLength(1);
    // المساحةُ الهندسيّة (لا عدُّ النقاط: إزاحةُ الحدّ جزءًا من نقطةٍ تقلب عمودًا كاملًا من مراكزها). والحدُّ على عتبة ٠٫٤ أغلظُ
    // من الحبر بخُمس نقطةٍ في كلّ جهة، فلا يزيد عليه أكثرَ من عُشره
    const got = Math.abs(loops.map(loopArea).reduce((p, q) => p + q, 0));
    expect(Math.abs(got - want) / want).toBeLessThan(0.1);
    const b = bounds(loops);
    expect(Math.abs(b.x0 - 16)).toBeLessThan(2);
    expect(Math.abs(b.x1 - 184)).toBeLessThan(2);
    expect(Math.abs(b.y0 - 26)).toBeLessThan(2);
    expect(Math.abs(b.y1 - 74)).toBeLessThan(2);
  });

  it("الخطُّ الرفيع (نقطةٌ واحدةٌ عرضًا) لا ينقطع", () => {
    const w = 60, h = 20;
    const f = field(w, h, (x, y) => y > 10 && y < 11 && x > 5 && x < 55);
    const loops = traceInk(f, w, h);
    expect(loops).toHaveLength(1);
    const b = bounds(loops);
    expect(b.x1 - b.x0).toBeGreaterThan(45);
  });

  it("الذرّةُ تسقط، والثقبُ بحجم نقطةٍ يُسدّ", () => {
    const w = 60, h = 60;
    const f = field(w, h, (x, y) => (x > 10 && x < 40 && y > 10 && y < 40 && !(Math.floor(x) === 25 && Math.floor(y) === 25)) || (Math.floor(x) === 52 && Math.floor(y) === 52));
    const loops = traceInk(f, w, h);
    expect(loops).toHaveLength(1);
    expect(insideEvenOdd(loops, 25.5, 25.5)).toBe(true);
  });

  it("قطرانِ يتلامسان بركنٍ (السرج) لا يكسران الحلقات", () => {
    const f = field(4, 4, (x, y) => (x < 2 && y < 2) || (x > 2 && y > 2));
    const loops = traceInk(f, 4, 4);
    for (const l of loops) expect(l.length).toBeGreaterThanOrEqual(3);
  });

  it("ورقةٌ فارغة: لا شيء", () => {
    expect(traceInk(new Float32Array(100), 10, 10)).toEqual([]);
  });
});

describe("simplifyLoop", () => {
  it("يُسقط النقاطَ ولا يغيّر الشكل", () => {
    const circle: Loop = [];
    for (let i = 0; i < 400; i++) { const a = (i / 400) * Math.PI * 2; circle.push({ x: 50 + 30 * Math.cos(a), y: 50 + 30 * Math.sin(a) }); }
    const s = simplifyLoop(circle);
    expect(s.length).toBeLessThan(circle.length / 4);
    expect(Math.abs(loopArea(s) - loopArea(circle)) / Math.abs(loopArea(circle))).toBeLessThan(0.01);
  });
});

describe("fieldOf", () => {
  it("يصغّر ما زاد على الحدّ بمتوسّط المربّعات", () => {
    const w = TRACE.maxWidth * 2 + 2, h = 10;
    const f = fieldOf(new Uint8Array(w * h).fill(255), w, h);
    expect(f.k).toBe(3);
    expect(f.w).toBe(Math.ceil(w / 3));
    expect(f.field[0]).toBeCloseTo(1);
  });
});

describe("loopsPath", () => {
  it("مسارٌ مغلقٌ لكلّ حلقة، بمنحنياتٍ تربيعيّة، مكبَّرٌ ومُزاح", () => {
    const sq: Loop = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    const d = loopsPath([sq, sq], 2, 5, 5);
    expect(d.match(/M/g)).toHaveLength(2);
    expect(d.match(/Z/g)).toHaveLength(2);
    expect(d.match(/Q/g)).toHaveLength(8);
    expect(d.startsWith("M5 15Q5 5 15 5")).toBe(true);
  });
});
