import { describe, expect, it } from "vitest";
import { isRafaKey, rafaUploadWeeks, rafaWeekOf } from "../vocab";

/**
 * أسبوعُ رفة ومجلّدا الرفع (المخزونُ المفتوح، ٢٠٢٦-١٢-٠٦) — مرآةُ `rafa_week_now()` وفحصِ `rafa_submit` في القاعدة، فيُختبر الحدُّ نفسُه
 * الذي يختبره مِخبرُ الترحيلات: منتصفُ ليل الخميس بالرياض (الأربعاء 21:00 بغرينتش).
 */
describe("أسبوع رفة", () => {
  it("الخميسُ أوّلُ الأسبوع بتوقيت الرياض", () => {
    expect(rafaWeekOf(Date.parse("2026-12-05T09:00:00Z"))).toBe("2026-12-03");
    expect(rafaWeekOf(Date.parse("2026-12-09T20:59:59Z"))).toBe("2026-12-03");
    expect(rafaWeekOf(Date.parse("2026-12-09T21:00:30Z"))).toBe("2026-12-10");
    expect(rafaWeekOf(Date.parse("2026-12-16T20:59:00Z"))).toBe("2026-12-10");
  });

  it("مجلّدا الرفع: هذا الأسبوعُ والذي قبله", () => {
    expect(rafaUploadWeeks(Date.parse("2026-12-09T21:00:30Z"))).toEqual(["2026-12-10", "2026-12-03"]);
  });

  it("المسارُ من صنع الخادم في مجلّده وحده", () => {
    const key = "rafa/2026-12-10/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png";
    expect(isRafaKey("2026-12-10", key)).toBe(true);
    expect(isRafaKey("2026-12-03", key)).toBe(false);
    expect(isRafaKey("2026-12-10", "rafa/2026-12-10/../aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png")).toBe(false);
    expect(isRafaKey("2026-12-10", "rafa/2026-12-10/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.gif")).toBe(false);
  });
});
