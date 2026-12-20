import { describe, expect, it } from "vitest";
import { isLateSubmission, isOverdue, taskToday } from "../vocab";

/**
 * **ما بعد الموعد** (محمد ٢٠٢٦-١٢-٠٤): «متأخّرة» و«بعد الموعد» حالان مشتقّتان للعرض بيوم الرياض، لا قيمتان في القاعدة.
 * والحدُّ الذي يُخطَأ فيه: يومُ الموعد كلُّه في وقته، والساعاتُ بين التاسعة ليلًا ومنتصفه بالرياض يومٌ آخرُ بغرينتش.
 */
const open = { state: "pending" as const, status: "open" as const, dueOn: "2026-12-10", submittedAt: null };

describe("يومُ النادي", () => {
  it("يُقرأ بالرياض لا بغرينتش", () => {
    expect(taskToday(Date.parse("2026-12-10T20:59:00Z"))).toBe("2026-12-10");
    expect(taskToday(Date.parse("2026-12-10T21:00:00Z"))).toBe("2026-12-11");
  });
});

describe("«متأخّرة»", () => {
  it("لا قبل الموعد ولا يومَه، وتبدأ بعد مضيّه كلِّه", () => {
    expect(isOverdue(open, "2026-12-09")).toBe(false);
    expect(isOverdue(open, "2026-12-10")).toBe(false);
    expect(isOverdue(open, "2026-12-11")).toBe(true);
  });

  it("لا تتأخّر ما سُلّمت، ولا ما أُشّر عليه، ولا مهمّةٌ مغلقةٌ أو ملغاةٌ أو بلا موعد", () => {
    expect(isOverdue({ ...open, submittedAt: "2026-12-11T08:00:00Z" }, "2026-12-12")).toBe(false);
    expect(isOverdue({ ...open, state: "missed" }, "2026-12-12")).toBe(false);
    expect(isOverdue({ ...open, status: "closed" }, "2026-12-12")).toBe(false);
    expect(isOverdue({ ...open, status: "cancelled" }, "2026-12-12")).toBe(false);
    expect(isOverdue({ ...open, dueOn: null }, "2026-12-12")).toBe(false);
  });
});

describe("«بعد الموعد»", () => {
  it("التسليمُ يومَ الموعد حتى آخره بالرياض في وقته", () => {
    // 23:30 بالرياض يومَ الموعد = 20:30 بغرينتش
    expect(isLateSubmission("2026-12-10T20:30:00Z", "2026-12-10")).toBe(false);
  });

  it("وبعد منتصف ليله بالرياض بعد الموعد، ولو كان غرينتش ما يزال في يوم الموعد", () => {
    // 00:30 بالرياض من اليوم التالي = 21:30 بغرينتش يومَ الموعد
    expect(isLateSubmission("2026-12-10T21:30:00Z", "2026-12-10")).toBe(true);
    expect(isLateSubmission("2026-12-12T08:00:00Z", "2026-12-10")).toBe(true);
  });

  it("لا تسليمَ أو لا موعد: ليس بعد الموعد", () => {
    expect(isLateSubmission(null, "2026-12-10")).toBe(false);
    expect(isLateSubmission("2026-12-12T08:00:00Z", null)).toBe(false);
  });
});
