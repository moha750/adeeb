/**
 * مِعيارُ قواعد التوقيع — **ما يُقاس هو الحرس**: لا يُحفظ مسارٌ في مجلّد غير صاحبه، ولا يمرّ ملفٌّ ليس PNG ولو سُمّي به.
 */
import { describe, expect, it } from "vitest";
import {
  SIGNATURE_MAX_BYTES, isAnySignatureKey, isSignatureKey, isSignerSeat, isSigningRole, readPngSize, signatureFolder,
  signatureProblem, signatureSizeProblem,
} from "../rules";

const ME = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const FILE = "0b1c2d3e-0000-4000-8000-000000000001";

/** رأسُ PNG بأبعادٍ معلومة: التوقيعُ الثابتُ ثمّ طولُ IHDR ونوعُه والعرضُ والارتفاع. */
function pngHeader(width: number, height: number): Uint8Array {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const v = new DataView(b.buffer);
  v.setUint32(16, width);
  v.setUint32(20, height);
  return b;
}

describe("مسار التوقيع", () => {
  it("يقبل مسارًا في مجلّد صاحبه", () => {
    expect(isSignatureKey(ME, `${signatureFolder(ME)}${FILE}.png`)).toBe(true);
  });
  it("يرفض مجلّد غيره", () => {
    expect(isSignatureKey(ME, `signatures/${OTHER}/${FILE}.png`)).toBe(false);
  });
  it("يرفض امتدادًا آخر والصعودَ في المجلّدات", () => {
    expect(isSignatureKey(ME, `signatures/${ME}/${FILE}.jpg`)).toBe(false);
    expect(isSignatureKey(ME, `signatures/${ME}/../${OTHER}/${FILE}.png`)).toBe(false);
    expect(isSignatureKey(ME, `surveys/1/${FILE}.png`)).toBe(false);
  });
  it("لا يُصنع مسارٌ لمعرّفٍ ليس uuid", () => {
    expect(isSignatureKey(".*", `signatures/x/${FILE}.png`)).toBe(false);
  });
  it("القارئ لا يصكّ إلّا مسار توقيع", () => {
    expect(isAnySignatureKey(`signatures/${OTHER}/${FILE}.png`)).toBe(true);
    expect(isAnySignatureKey(`tasks/${OTHER}/${FILE}.png`)).toBe(false);
  });
});

describe("الملف قبل الرفع", () => {
  it("PNG في الحدّ يمرّ", () => expect(signatureProblem("image/png", 50_000)).toBeNull());
  it("غير PNG يُردّ", () => expect(signatureProblem("image/jpeg", 50_000)).not.toBeNull());
  it("الفارغ والكبير يُردّان", () => {
    expect(signatureProblem("image/png", 0)).not.toBeNull();
    expect(signatureProblem("image/png", SIGNATURE_MAX_BYTES + 1)).not.toBeNull();
    expect(signatureProblem("image/png", SIGNATURE_MAX_BYTES)).toBeNull();
  });
});

describe("رأس PNG", () => {
  it("يقرأ الأبعاد", () => expect(readPngSize(pngHeader(1200, 400))).toEqual({ width: 1200, height: 400 }));
  it("ملفٌّ ليس PNG ولو سُمّي به", () => {
    const jpg = new Uint8Array(24);
    jpg.set([0xff, 0xd8, 0xff, 0xe0]);
    expect(readPngSize(jpg)).toBeNull();
  });
  it("رأسٌ مقطوع", () => expect(readPngSize(pngHeader(10, 10).slice(0, 20))).toBeNull());
  it("الأبعاد خارج الحدّ", () => {
    expect(signatureSizeProblem({ width: 1200, height: 400 })).toBeNull();
    expect(signatureSizeProblem({ width: 1200, height: 10 })).not.toBeNull();
    expect(signatureSizeProblem({ width: 5000, height: 400 })).not.toBeNull();
    expect(signatureSizeProblem(null)).not.toBeNull();
  });
});

describe("من يوقّع", () => {
  it("أربعةُ أدوارٍ موقِّعة لا خامس لها", () => {
    for (const r of ["hr_committee_leader", "hr_admin_member", "executive_council_president", "club_president"]) {
      expect(isSigningRole(r)).toBe(true);
    }
    expect(isSigningRole("qa_committee_leader")).toBe(false);
    expect(isSigningRole("adeeb_admin")).toBe(false);
    expect(isSigningRole(null)).toBe(false);
  });
  it("موضعان على الورقة: من أصدره والقائد", () => {
    expect(isSignerSeat("issuer")).toBe(true);
    expect(isSignerSeat("hr_leader")).toBe(true);
    // الموضعُ القديم قبل القاعدة المعتمدة: لم يعد رئيسُ أدِيب يوقّع كلَّ إنذار
    expect(isSignerSeat("president")).toBe(false);
  });
});
