/**
 * مِعيارُ رسم التوقيع — **الحسابُ النقيّ وحده** (اللوحةُ والتصديرُ في المتصفّح): موضعُ المؤشّر على اللوح، وتركُ رجفة اليد،
 * والخطُّ الناعم، وحدودُ الحبر التي يُقصّ عليها.
 */
import { describe, expect, it } from "vitest";
import { PAD, addPoint, inkBox, padPoint, smoothStroke, type Stroke } from "../draw";

describe("padPoint", () => {
  const rect = { left: 100, top: 50, width: 300, height: 100 };
  it("يحوّل موضعَ الشاشة إلى نقاط اللوح", () => {
    expect(padPoint(100, 50, rect)).toEqual({ x: 0, y: 0 });
    expect(padPoint(250, 100, rect)).toEqual({ x: PAD.width / 2, y: PAD.height / 2 });
  });
  it("يحصر ما خرج من الحافّة عليها", () => {
    expect(padPoint(0, 400, rect)).toEqual({ x: 0, y: PAD.height });
  });
});

describe("addPoint", () => {
  it("يترك النقطةَ الملاصقة لسابقتها ويأخذ البعيدة", () => {
    const s: Stroke = [];
    expect(addPoint(s, { x: 10, y: 10 })).toBe(true);
    expect(addPoint(s, { x: 10.5, y: 10.5 })).toBe(false);
    expect(addPoint(s, { x: 20, y: 10 })).toBe(true);
    expect(s).toHaveLength(2);
  });
});

describe("smoothStroke", () => {
  it("الخطُّ الفارغ لا شيء، والنقطةُ الواحدة نقطة", () => {
    expect(smoothStroke([])).toBeNull();
    expect(smoothStroke([{ x: 5, y: 5 }])).toEqual({ kind: "dot", at: { x: 5, y: 5 } });
  });
  it("يمرّ بأوساط ما بين النقاط وينتهي عند آخرها", () => {
    const seg = smoothStroke([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    expect(seg?.kind).toBe("path");
    if (seg?.kind !== "path") return;
    expect(seg.from).toEqual({ x: 0, y: 0 });
    expect(seg.curves).toEqual([
      { c: { x: 10, y: 0 }, to: { x: 10, y: 5 } },
      { c: { x: 10, y: 10 }, to: { x: 10, y: 10 } },
    ]);
  });
});

describe("inkBox", () => {
  it("لا حبرَ بلا خطوط", () => {
    expect(inkBox([])).toBeNull();
    expect(inkBox([[]])).toBeNull();
  });
  it("يحيط بالخطوط كلّها بغلظها وهامشه", () => {
    const box = inkBox([[{ x: 200, y: 100 }, { x: 600, y: 150 }], [{ x: 400, y: 300 }]], 10)!;
    expect(box.x).toBeLessThan(200 - 5);
    expect(box.y).toBeLessThan(100 - 5);
    expect(box.x + box.w).toBeGreaterThan(600 + 5);
    expect(box.y + box.h).toBeGreaterThan(300 + 5);
    // الهامشُ صغير: لا يتجاوز عُشرَ العرض
    expect(box.w).toBeLessThan((600 - 200 + 10) * 1.1);
  });
  it("لا يخرج عن اللوح", () => {
    const box = inkBox([[{ x: 0, y: 0 }, { x: PAD.width, y: PAD.height }]])!;
    expect(box).toEqual({ x: 0, y: 0, w: PAD.width, h: PAD.height });
  });
});
