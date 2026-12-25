import { describe, expect, it } from "vitest";
import { stretchName } from "../kashida";

describe("stretchName", () => {
  it("يمدّ قبل الحرف الأخير", () => {
    expect(stretchName("محمد", 2)).toBe("محمــد");
    expect(stretchName("سارة", 2)).toBe("ســارة");
    expect(stretchName("نورة", 1)).toBe("نـورة");
  });
  it("لا يكسر «لا» ولا لفظَ الجلالة", () => {
    expect(stretchName("علا", 2)).toBe("عــلا");
    expect(stretchName("عبدالله", 1)).toBe("عبـدالله");
  });
  it("لا يمدّ ما لا وصلَ فيه", () => {
    expect(stretchName("دارا", 3)).toBe("دارا");
    expect(stretchName("", 3)).toBe("");
  });
  it("يمدّ الكلمةَ الأخيرة من الاسم المركّب", () => {
    expect(stretchName("عبد الرحمن", 1)).toBe("عبد الرحمـن");
  });
});
