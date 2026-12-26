import { describe, expect, it } from "vitest";
import { cleanLogo, type LogoPixels } from "../logoClean";

type RGB = [number, number, number];
/** لوحةٌ بلون خلفيّةٍ (أو دالّةٍ منه) وعليها دوائرُ ومستطيلات */
function sheet(w: number, h: number, bg: (x: number, y: number) => number[], shapes: { hit: (x: number, y: number) => boolean; rgb: RGB }[] = []): LogoPixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // أربعُ عيّناتٍ في كلّ محور: حوافُّ ناعمةٌ كما في الصور
    const sum = [0, 0, 0, 0];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const u = x + (i + 0.5) / 4, v = y + (j + 0.5) / 4;
      const c = shapes.filter((s) => s.hit(u, v)).at(-1)?.rgb ?? bg(x, y);
      const a = c[3] ?? 255;
      sum[0] += c[0]; sum[1] += c[1]; sum[2] += c[2]; sum[3] += a;
    }
    data.set(sum.map((v) => v / 16), (y * w + x) * 4);
  }
  return { width: w, height: h, data };
}
const disc = (cx: number, cy: number, r: number, rgb: RGB) => ({ hit: (x: number, y: number) => Math.hypot(x - cx, y - cy) < r, rgb });
const at = (p: LogoPixels, x: number, y: number) => [...p.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)];
const GREEN: RGB = [31, 111, 92], WHITE: RGB = [255, 255, 255];
const cut = (px: LogoPixels) => { const r = cleanLogo(px); if (!("pixels" in r)) throw new Error(r.kind); return r; };

describe("cleanLogo", () => {
  it("ينزع المربّعَ الأبيض ويقصّ على حدود الشعار ولا يمسّ لونَه", () => {
    const r = cut(sheet(200, 160, () => WHITE, [disc(100, 70, 40, GREEN)]));
    expect(r.kind).toBe("cut");
    expect(Math.abs(r.pixels.width - 80)).toBeLessThanOrEqual(2);
    expect(Math.abs(r.pixels.height - 80)).toBeLessThanOrEqual(2);
    expect(at(r.pixels, 40, 40)).toEqual([...GREEN, 255]);
    expect(at(r.pixels, 0, 0)[3]).toBe(0);
  });
  it("أبيضُ داخل الشعار من الشعار فيبقى", () => {
    const r = cut(sheet(200, 160, () => WHITE, [disc(100, 70, 40, GREEN), disc(100, 70, 18, WHITE)]));
    expect(at(r.pixels, 40, 40)).toEqual([...WHITE, 255]);
  });
  it("حوافُّه بلا خيطٍ من لون الخلفيّة", () => {
    const { pixels: p } = cut(sheet(200, 160, () => WHITE, [disc(100, 70, 40, GREEN)]));
    for (let i = 0; i < p.data.length; i += 4) if (p.data[i + 3] > 60) expect(p.data[i]).toBeLessThan(GREEN[0] + 30);
  });
  it("خلفيّةٌ ملوّنةٌ تُفرَّغ معها فراغاتُ الحروف", () => {
    const r = cut(sheet(200, 160, () => [43, 63, 143], [disc(100, 70, 40, [255, 200, 60]), disc(100, 70, 18, [43, 63, 143])]));
    expect(at(r.pixels, 40, 40)[3]).toBe(0);
    expect(r.pale).toBe(false);
  });
  it("إضاءةٌ تميل من جهةٍ إلى جهةٍ لا تمنع النزع", () => {
    const r = cut(sheet(240, 160, (x, y) => { const v = 245 - x * 0.25 - y * 0.1; return [v, v, v - 6]; }, [disc(120, 80, 40, GREEN)]));
    expect(Math.abs(r.pixels.width - 80)).toBeLessThanOrEqual(3);
  });
  it("الشفّافُ من أصله يُقصّ فراغُه وحده", () => {
    const r = cut(sheet(200, 160, () => [0, 0, 0, 0], [disc(100, 70, 40, GREEN)]));
    expect(r.kind).toBe("clear");
    expect(r.pixels.width).toBe(80);
  });
  it("شعارٌ أبيضُ على داكنٍ يُعلَّم فاتحًا: يغيب على الورق", () => {
    expect(cut(sheet(200, 160, () => [20, 20, 24], [disc(100, 70, 40, WHITE)])).pale).toBe(true);
  });
  it("خلفيّةٌ منقوشةٌ لا تُنزع", () => {
    expect(cleanLogo(sheet(200, 160, (x, y) => [(x * 7) % 255, (y * 11) % 255, ((x + y) * 5) % 255], [disc(100, 70, 40, GREEN)])).kind).toBe("busy");
  });
  it("صفحةٌ بيضاء لا شعارَ فيها", () => {
    expect(cleanLogo(sheet(120, 90, () => WHITE)).kind).toBe("empty");
  });
});
