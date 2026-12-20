/**
 * مِعيارُ **شروط قبول صورة التوقيع** (`judgePhoto`، محمد ٢٠٢٦-١٢-٠٥) على صورٍ مصنوعة (`photo.ts`): صورُ الجوّال العاديّة لتوقيعٍ بقلمٍ
 * على ورقةٍ بيضاء تمرّ كلُّها (أحجامٌ مختلفة، ورقٌ رماديٌّ قليلًا أو تحت ضوءٍ دافئ، حبرٌ أزرقُ أو أسودُ أو رصاص، عتمةُ أركان، ظلٌّ
 * خفيف، طرفُ طاولة)، وكلُّ عيبٍ يُرفض بسببه هو لا بغيره.
 */
import { describe, expect, it } from "vitest";
import { judgePhoto, verdict, type Flaw, type PhotoMeasure } from "../clean";
import { photo, signature, textLines, type PhotoSpec } from "./photo";

const GOOD: Record<string, PhotoSpec> = {
  "ورقةٌ بيضاءُ وحبرٌ أزرق": { w: 600, h: 400, strokes: signature() },
  "ورقةٌ رماديّةٌ بضجيج الكاميرا": { w: 600, h: 400, paper: [190, 188, 182], strokes: signature(), noise: 6 },
  "حبرٌ أسودُ غليظ": { w: 800, h: 450, ink: [20, 20, 22], width: 7, strokes: signature(0.15, 0.25, 0.85, 0.75) },
  "عتمةُ الأركان": { w: 600, h: 400, vignette: 0.3, strokes: signature(), noise: 4 },
  "توقيعٌ في ثلث الصورة": { w: 900, h: 600, strokes: signature(0.35, 0.4, 0.65, 0.6), width: 4 },
  "حافّةٌ ليّنةٌ قليلًا": { w: 600, h: 400, strokes: signature(), blur: [1, 1] },
  "ضوءُ مصباحٍ دافئ": { w: 600, h: 400, paper: [240, 226, 196], strokes: signature() },
  "قلمُ رصاص": { w: 600, h: 400, ink: [115, 115, 120], strokes: signature(), width: 4, noise: 3 },
  "ضوءٌ مائلٌ من جهة": { w: 600, h: 400, shadow: { from: 0.5, k: 0.7, soft: 1 }, strokes: signature() },
  "ظلٌّ خفيف": { w: 600, h: 400, shadow: { from: 0.6, k: 0.78, soft: 0.2 }, strokes: signature() },
  // لونُ الورقة لا يُحكم (محمد ٢٠٢٦-١٢-٠٦): الأصفرُ والورديّ كانا يُرفضان
  "ورقٌ أصفر": { w: 600, h: 400, paper: [250, 238, 140], strokes: signature() },
  "ورقٌ ورديّ": { w: 600, h: 400, paper: [250, 185, 200], strokes: signature() },
  "ورقةٌ بيضاءُ تحت ضوءٍ أصفرَ قويّ": { w: 600, h: 400, paper: [235, 205, 140], strokes: signature() },
  "طرفُ طاولةٍ تحت الورقة": { w: 600, h: 400, desk: { share: 0.12, rgb: [90, 70, 55] }, strokes: signature(0.2, 0.2, 0.8, 0.6) },
};

const BAD: [string, PhotoSpec, Flaw][] = [
  ["أرضٌ داكنة", { w: 600, h: 400, paper: [70, 60, 55], ink: [10, 10, 10], strokes: signature() }, "paper"],
  ["ورقٌ مسطَّر", { w: 600, h: 400, lined: { every: 40, rgb: [170, 200, 230] }, strokes: signature() }, "lines"],
  ["الطاولةُ نصفُ الصورة", { w: 600, h: 400, desk: { share: 0.45, rgb: [90, 70, 55] }, strokes: signature(0.2, 0.1, 0.8, 0.45) }, "desk"],
  ["ظلٌّ كبير", { w: 600, h: 400, shadow: { from: 0.55, k: 0.55 }, strokes: signature() }, "light"],
  ["صورةٌ ضبابيّة", { w: 600, h: 400, strokes: signature(), width: 6, blur: [4, 4, 4] }, "light"],
  ["حبرٌ باهت", { w: 600, h: 400, ink: [175, 175, 180], strokes: signature() }, "faint"],
  ["صفحةٌ مكتوبة", { w: 600, h: 400, strokes: textLines(), width: 3 }, "alone"],
  ["مقصوصٌ عند الحافّة", { w: 600, h: 400, strokes: signature(-0.1, 0.3, 0.7, 0.7) }, "cut"],
  ["بعيدٌ صغير", { w: 1200, h: 800, strokes: signature(0.45, 0.47, 0.55, 0.53), width: 3 }, "small"],
  ["ورقةٌ فارغة", { w: 400, h: 300, strokes: [] }, "none"],
];

describe("judgePhoto", () => {
  for (const [name, spec] of Object.entries(GOOD)) {
    it(`يقبل: ${name}`, { timeout: 30000 }, () => {
      const r = judgePhoto(photo(spec));
      expect(r.ok ? "ok" : r.flaw).toBe("ok");
    });
  }
  for (const [name, spec, flaw] of BAD) {
    it(`يرفض: ${name}`, { timeout: 30000 }, () => {
      const r = judgePhoto(photo(spec));
      expect(r.ok ? "ok" : r.flaw).toBe(flaw);
    });
  }
  it("المقبولةُ تُقصّ على حبرها", () => {
    const r = judgePhoto(photo({ w: 600, h: 400, strokes: signature() }));
    if (!r.ok) throw new Error(r.flaw);
    expect(r.box.x).toBeGreaterThan(90);
    expect(r.box.x + r.box.w).toBeLessThan(510);
  });
});

describe("verdict", () => {
  const ok: PhotoMeasure = {
    paperLum: 0.9, paperSat: 0.03, offPaper: 0, shadow: 0, lines: 0, ink: 5000, faintMarks: 0.02, contrast: 0.8, edge: 2,
    inkShare: 0.02, density: 0.1, parts: 4, rows: 2, cut: false, reach: 0.6, side: 360,
  };
  it("السليمُ يمرّ", () => expect(verdict(ok)).toBeNull());
  it("يقول أوّلَ عيبٍ يُصلَح: الورقةُ قبل القصّ، والضوءُ قبل البهتان", () => {
    expect(verdict({ ...ok, paperLum: 0.2, cut: true })).toBe("paper");
    expect(verdict({ ...ok, paperSat: 0.4 })).toBeNull();
    expect(verdict({ ...ok, edge: 20, contrast: 0.3 })).toBe("light");
    expect(verdict({ ...ok, rows: 4, cut: true })).toBe("alone");
    expect(verdict({ ...ok, cut: true, reach: 0.05 })).toBe("cut");
  });
  it("لا حبرَ قويًّا وفي الصورة أثر: باهت، وإلّا فلا توقيع", () => {
    expect(verdict({ ...ok, ink: 0, faintMarks: 0.02 })).toBe("faint");
    expect(verdict({ ...ok, ink: 0, faintMarks: 0 })).toBe("none");
  });
});
