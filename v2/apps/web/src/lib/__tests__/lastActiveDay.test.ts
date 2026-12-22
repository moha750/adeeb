import { describe, expect, it } from "vitest";
import { lastActiveDay } from "@/app/_ad/format";

/** اليومُ يومُ الرياض (غرينتش +3): يبدأ في التاسعة مساءً بغرينتش */
describe("آخر نشاط بتوقيت الرياض", () => {
  const at = (iso: string) => Date.parse(iso);

  it("اليوم من منتصف ليل الرياض لا من منتصف ليل غرينتش", () => {
    const now = at("2026-12-22T06:00:00Z");
    expect(lastActiveDay("2026-12-21T21:00:00Z", now)).toBe("اليوم");
    expect(lastActiveDay("2026-12-21T20:59:00Z", now)).toBe("أمس");
  });

  it("بعد التاسعة مساءً بغرينتش صار غدًا في الرياض", () => {
    const now = at("2026-12-22T21:30:00Z");
    expect(lastActiveDay("2026-12-22T20:30:00Z", now)).toBe("أمس");
  });

  it("وما قبل أمس بتاريخه", () => {
    const now = at("2026-12-22T06:00:00Z");
    expect(lastActiveDay("2026-12-20T20:59:00Z", now)).toBe("20 ديسمبر 2026");
  });
});
