import { describe, expect, it } from "vitest";
import { rafaByline, rafaTweet } from "@/lib/rafa/post";

/**
 * **توقيعُ منشور رفة وتغريدتُه باسمك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): الاسمُ يُعطى كاملًا، ويُكتب بالشكل الذي اختاره صاحبُه
 * (`displayNameOf`)، ومن لم يختر فاسمُه واسمُ عائلته — لا الكاملُ كما كان.
 */
const full = "محمد إسماعيل المطر";

describe("rafaByline", () => {
  it("بالشكل المختار، وبجنس صاحب الصورة", () => {
    expect(rafaByline(full, false, "father")).toBe("المصور محمد إسماعيل");
    expect(rafaByline(full, false, "triple")).toBe("المصور محمد إسماعيل المطر");
    expect(rafaByline("ريم سعد الأحمد", true, "family")).toBe("المصورة ريم الأحمد");
  });

  it("من لم يختر: اسمُه واسمُ عائلته", () => {
    expect(rafaByline(full, false, null)).toBe("المصور محمد المطر");
    expect(rafaByline(full, false, undefined)).toBe("المصور محمد المطر");
  });

  it("الرباعيُّ بكلمات الوصل يُختصر بالأسماء لا بالكلمات", () => {
    expect(rafaByline("عبد الله بن سالم آل ناصر", false, "triple")).toBe("المصور عبد الله بن سالم آل ناصر");
    expect(rafaByline("نورة سعد عبد الرحمن القحطاني", true, "triple")).toBe("المصورة نورة سعد القحطاني");
  });
});

describe("rafaTweet", () => {
  it("الاسمُ نفسُه الذي في التوقيع", () => {
    expect(rafaTweet(full, "father")).toBe("حكاية هذا الأسبوع بعدسة «محمد إسماعيل»📸\n\n#رفة #صورة_الأسبوع");
    expect(rafaTweet(full, null)).toBe("حكاية هذا الأسبوع بعدسة «محمد المطر»📸\n\n#رفة #صورة_الأسبوع");
  });
});
