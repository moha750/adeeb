/**
 * مِعيارُ تنظيف صورة التوقيع — **الحسابُ النقيّ وحده** (فكُّ الصورة واللوحةُ في المتصفّح): ورقةٌ مصنوعةٌ في الذاكرة بظلٍّ وذرّاتٍ
 * وطرفِ طاولة، وعليها خطٌّ أزرق. يُقاس: الورقةُ شفّافة، والحبرُ مصمتٌ بلونه، والقصُّ على حدوده، وما ليس توقيعًا يسقط.
 */
import { describe, expect, it } from "vitest";
import { CLEAN, cleanInk, cropPixels, fitSize, inkAlpha, looksLikePhoto, type Pixels } from "../clean";
import { SIGNATURE_MIN_SIDE } from "../rules";

type RGB = [number, number, number];

/** ورقةٌ بلونٍ يتدرّج من اليمين إلى اليسار (ظلٌّ وإضاءةٌ مائلة) */
function paper(w: number, h: number, from: RGB, to: RGB = from): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = w > 1 ? x / (w - 1) : 0, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(from[c] * (1 - t) + to[c] * t);
      data[o + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

/** مستطيلٌ ملوّن */
function fill(px: Pixels, x0: number, y0: number, w: number, h: number, rgb: RGB) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const o = (y * px.width + x) * 4;
      px.data[o] = rgb[0]; px.data[o + 1] = rgb[1]; px.data[o + 2] = rgb[2]; px.data[o + 3] = 255;
    }
  }
}

const at = (px: Pixels, x: number, y: number) => {
  const o = (y * px.width + x) * 4;
  return [px.data[o], px.data[o + 1], px.data[o + 2], px.data[o + 3]];
};

const BLUE: RGB = [20, 40, 160];

/** «توقيع»: خطٌّ أفقيٌّ وخطٌّ مائلٌ رفيعان، من (60,40) إلى (139,69) */
function sign(px: Pixels, rgb: RGB = BLUE) {
  fill(px, 60, 60, 80, 3, rgb);
  for (let i = 0; i < 30; i++) fill(px, 60 + i * 2, 40 + i, 3, 3, rgb);
}

describe("inkAlpha", () => {
  it("الورقةُ شفّافة، والحبرُ مصمت، وما بينهما يتدرّج", () => {
    expect(inkAlpha(1)).toBe(0);
    expect(inkAlpha(CLEAN.paperAt)).toBe(0);
    expect(inkAlpha(0.1)).toBe(1);
    expect(inkAlpha(CLEAN.inkAt)).toBe(1);
    const mid = inkAlpha((CLEAN.paperAt + CLEAN.inkAt) / 2);
    expect(mid).toBeGreaterThan(0.4);
    expect(mid).toBeLessThan(0.6);
  });
  it("الأخفُّ من حدّ الضجيج لا يبقى", () => {
    expect(inkAlpha(CLEAN.paperAt - 0.01)).toBe(0);
  });
});

describe("cleanInk", () => {
  it("ورقةٌ بيضاءُ بلا حبر: لا توقيع", () => {
    expect(cleanInk(paper(200, 120, [250, 250, 248]))).toBeNull();
  });

  it("الورقةُ شفّافةٌ والحبرُ بلونه، والقصُّ على حدود الخطّ بهامش", () => {
    const px = paper(200, 120, [245, 243, 235]);
    sign(px);
    const r = cleanInk(px)!;
    expect(r).not.toBeNull();
    expect(at(r.pixels, 5, 5)[3]).toBe(0);
    expect(at(r.pixels, 180, 110)[3]).toBe(0);
    const ink = at(r.pixels, 100, 61);
    expect(ink[3]).toBe(255);
    // الأزرقُ يبقى أزرق
    expect(ink[2]).toBeGreaterThan(ink[0] + 60);
    const { box } = r;
    expect(box.x).toBeLessThanOrEqual(60);
    expect(box.x).toBeGreaterThan(48);
    expect(box.y).toBeLessThanOrEqual(40);
    expect(box.y).toBeGreaterThan(28);
    expect(box.x + box.w).toBeGreaterThanOrEqual(140);
    expect(box.x + box.w).toBeLessThan(152);
    expect(box.y + box.h).toBeGreaterThanOrEqual(71);
    expect(box.y + box.h).toBeLessThan(84);
  });

  it("الظلُّ المائلُ على الورقة لا يُحسب حبرًا", () => {
    // من ورقةٍ ناصعةٍ إلى رماديٍّ في ظلّ اليد: لو كانت العتبةُ رقمًا واحدًا لصار نصفُها حبرًا
    const px = paper(300, 120, [250, 250, 250], [120, 118, 112]);
    sign(px, [10, 10, 10]);
    const r = cleanInk(px)!;
    expect(r).not.toBeNull();
    expect(at(r.pixels, 290, 100)[3]).toBe(0);
    expect(r.box.x + r.box.w).toBeLessThan(160);
  });

  it("الذرّاتُ وطرفُ الطاولة على الحافّة يسقطان", () => {
    const px = paper(240, 140, [240, 240, 236]);
    sign(px);
    fill(px, 200, 20, 1, 1, [30, 30, 30]); // ذرّة
    fill(px, 0, 120, 240, 20, [60, 50, 40]); // طاولةٌ تحت الورقة على حافّة الصورة
    const r = cleanInk(px)!;
    expect(r).not.toBeNull();
    expect(at(r.pixels, 200, 20)[3]).toBe(0);
    expect(at(r.pixels, 120, 130)[3]).toBe(0);
    expect(r.box.y + r.box.h).toBeLessThan(100);
    expect(r.box.x + r.box.w).toBeLessThan(160);
  });
});

describe("cropPixels", () => {
  it("يقصّ المستطيلَ كما هو", () => {
    const px = paper(10, 10, [255, 255, 255]);
    fill(px, 3, 4, 2, 2, [1, 2, 3]);
    const c = cropPixels(px, { x: 3, y: 4, w: 2, h: 2 });
    expect(c.width).toBe(2);
    expect(c.height).toBe(2);
    expect(at(c, 1, 1)).toEqual([1, 2, 3, 255]);
  });
});

describe("fitSize", () => {
  it("يصغّر في حدّي العرض والارتفاع ولا يكبّر", () => {
    expect(fitSize(2000, 600)).toEqual({ w: CLEAN.outWidth, h: 300, cw: CLEAN.outWidth, ch: 300 });
    expect(fitSize(800, 1200)).toEqual({ w: 400, h: CLEAN.outHeight, cw: 400, ch: CLEAN.outHeight });
    expect(fitSize(300, 100)).toEqual({ w: 300, h: 100, cw: 300, ch: 100 });
  });
  it("التوقيعُ القصيرُ جدًّا في لوحةٍ بأصغر ضلعٍ تقبله القاعدة", () => {
    const f = fitSize(200, 12);
    expect(f.h).toBe(12);
    expect(f.ch).toBe(SIGNATURE_MIN_SIDE);
  });
});

describe("looksLikePhoto", () => {
  it("الصورُ بنوعها، وHEIC بامتداده", () => {
    expect(looksLikePhoto("image/jpeg", "a.jpg")).toBe(true);
    expect(looksLikePhoto("", "IMG_1.HEIC")).toBe(true);
    expect(looksLikePhoto("application/pdf", "a.pdf")).toBe(false);
  });
});
