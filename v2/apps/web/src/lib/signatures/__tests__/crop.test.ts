/**
 * مِعيارُ **القصّ على كتلة التوقيع** (محمد ٢٠٢٦-١٢-٠٦): صورتُه الأولى (طوليّةٌ والتوقيعُ في أعلاها وفي أسفلها حافّةُ الورقة مائلةً)
 * كان قصُّها يمتدّ إلى الحافّة فيصير التوقيعُ فوق فراغٍ كبير. **والمثبّتُ (`paper-edge-signature.png`) ورقتُه نفسُها وتوقيعُها مخترَع:**
 * مُحي توقيعُه الحقيقيّ ورُسم مكانه توقيعٌ لا يخصّ أحدًا، وبقيت حافّةُ الورقة والذرّاتُ كما صُوّرت (المدير ٢٠٢٦-١٢-٠٦: توقيعُ
 * شخصٍ حقيقيّ لا يدخل المستودع). ومعها صورٌ مصنوعة: حافّةُ ورقةٍ متقطّعة،
 * ونقاطٌ قريبةٌ تبقى وبعيدةٌ تسقط، وكلمتان بينهما فراغ.
 */
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { cleanInk, judgePhoto, type Pixels } from "../clean";
import { photo, signature, type P } from "./photo";
import { readPng } from "./png";

const PAPER_EDGE = fileURLToPath(new URL("./paper-edge-signature.png", import.meta.url));

/** أدنى سطرٍ وأقصى عمودٍ فيه حبرٌ ظاهر داخل مستطيل */
function inkReach(px: Pixels, x0: number, y0: number, x1: number, y1: number) {
  let maxY = -1, maxX = -1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (px.data[(y * px.width + x) * 4 + 3] >= 128) { if (y > maxY) maxY = y; if (x > maxX) maxX = x; }
  }
  return { maxY, maxX };
}

describe("صورةُ ورقةٍ حقيقيّة بحافّتها", () => {
  it("تُقبل، والقصُّ ينتهي تحت سطر التوقيع السفليّ بهامشه لا عند حافّة الورقة", () => {
    const src = readPng(PAPER_EDGE);
    expect(src.width).toBe(479);
    expect(src.height).toBe(640);
    const r = judgePhoto(src);
    if (!r.ok) throw new Error(r.flaw);
    // التوقيعُ في الصورة بين السطرين ١٧٥ و٣٢٢ تقريبًا، وحافّةُ الورقة تحت ٥٢٠
    const sig = inkReach(r.pixels, 0, 0, src.width, 400);
    expect(sig.maxY).toBeGreaterThan(310);
    expect(sig.maxY).toBeLessThan(335);
    const bottom = r.box.y + r.box.h;
    expect(bottom).toBeGreaterThan(sig.maxY);
    expect(bottom - sig.maxY).toBeLessThan(0.08 * r.box.w);
    // لا حبرَ باقٍ في أسفل الصورة، ولا يبلغ القصُّ حافّتَها اليمنى
    expect(inkReach(r.pixels, 0, 400, src.width, src.height).maxY).toBe(-1);
    expect(r.box.x + r.box.w).toBeLessThan(src.width - 30);
    // والنقطتان بعد آخر حروفه باقيتان
    expect(sig.maxX).toBeGreaterThan(405);
    expect(r.box.x + r.box.w).toBeGreaterThan(sig.maxX);
  });
});

describe("الكتلة", () => {
  /** حافّةُ ورقةٍ مائلةٌ متقطّعة في أسفل الصورة، لا يلمس الحافّةَ إلّا آخرُ قطعها (كما في صورة محمد) */
  const dashed = (): P[][] => {
    const out: P[][] = [];
    for (let i = 0; i < 7; i++) out.push([[0.1 + i * 0.1, 0.86 + i * 0.006], [0.1 + i * 0.1 + 0.085, 0.865 + i * 0.006]]);
    out.push([[0.8, 0.905], [1.02, 0.92]]);
    return out;
  };

  it("حافّةُ الورقة المتقطّعة تسقط من القصّ", () => {
    const r = cleanInk(photo({ w: 600, h: 800, strokes: [...signature(0.2, 0.15, 0.8, 0.4), ...dashed()], width: 3 }))!;
    expect(r).not.toBeNull();
    expect(r.box.y + r.box.h).toBeLessThan(0.45 * 800);
  });

  it("حافّةٌ متّصلةٌ تعبر الصورة: تسقط، ولا تُرفض الصورةُ بها", { timeout: 30000 }, () => {
    // قبلها كانت تُعدّ سطرًا ثالثًا فتُرفض الصورةُ «صوّر التوقيع وحده»
    const r = judgePhoto(photo({ w: 600, h: 800, strokes: [...signature(0.2, 0.15, 0.8, 0.4), [[-0.02, 0.85], [1.02, 0.9]]], width: 3 }));
    if (!r.ok) throw new Error(r.flaw);
    expect(r.box.y + r.box.h).toBeLessThan(0.45 * 800);
  });

  it("نقطةٌ قريبةٌ تبقى، وبعيدةٌ تسقط", () => {
    const px = photo({ w: 600, h: 600, strokes: [...signature(0.2, 0.2, 0.7, 0.45), [[0.78, 0.3]], [[0.1, 0.92]]], width: 5 });
    const r = cleanInk(px)!;
    expect(r).not.toBeNull();
    expect(r.box.x + r.box.w).toBeGreaterThan(0.78 * 600);
    expect(r.box.y + r.box.h).toBeLessThan(0.6 * 600);
  });

  it("كلمتان بينهما فراغٌ تبقيان معًا", () => {
    const px = photo({ w: 900, h: 400, strokes: [...signature(0.08, 0.3, 0.45, 0.7), ...signature(0.55, 0.32, 0.92, 0.68)], width: 5 });
    const r = cleanInk(px)!;
    expect(r).not.toBeNull();
    expect(r.box.x).toBeLessThan(0.1 * 900);
    expect(r.box.x + r.box.w).toBeGreaterThan(0.9 * 900);
  });
});
