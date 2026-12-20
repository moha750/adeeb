import { describe, expect, it } from "vitest";
import { positionLine } from "@/lib/positionLabel";
import { byLine, canExcuse, deliverBlock, isTaskFileKey, seatsLeft, TASK_MAX_FILES } from "../vocab";

/**
 * **قراراتُ ٢٠٢٦-١٢-٠٤ في منطقها الخالص**: سطرُ من أسند بالمصدر وجنس صاحبه، ومسارُ ملفّ التسليم (توأمُ قيد القاعدة)، وحكمُ «أيُرسَل
 * التسليم» بأشكاله الثلاثة، وعددُ المفتوحة، ومتى يُعتذر. والسلّمُ نفسُه في القاعدة يُختبر على Postgres لا هنا.
 */

describe("من أسندها", () => {
  it("بالمصدر، والمقعدُ بجنس صاحبه", () => {
    expect(byLine({ rank: "قائد", unit: "لجنة التصوير" }, true, "سارة", positionLine)).toBe("بإسناد قائدة لجنة التصوير");
    expect(byLine({ rank: "منسّق", unit: "قسم الإنتاج الإعلامي" }, false, "خالد", positionLine)).toBe("بإسناد منسّق قسم الإنتاج الإعلامي");
  });
  it("والمسمّى التامّ وحده، والمكلَّفُ «تكليفًا»، والمفتوحةُ «بطرح»", () => {
    expect(byLine({ rank: "رئيس أدِيب", unit: null }, false, null, positionLine)).toBe("بإسناد رئيس أدِيب");
    expect(byLine({ rank: "قائد", unit: "إدارة الموارد البشرية", acting: true }, false, null, positionLine)).toBe("بإسناد قائد إدارة الموارد البشرية تكليفًا");
    expect(byLine({ rank: "قائد", unit: "لجنة التصوير" }, false, null, positionLine, "طرح")).toBe("بطرح قائد لجنة التصوير");
  });
  it("وبلا مقعدٍ معروف اسمُه، وبلا شيءٍ لا سطر", () => {
    expect(byLine({ rank: null, unit: null }, false, "خالد العمر", positionLine)).toBe("بإسناد خالد العمر");
    expect(byLine(null, false, null, positionLine)).toBeNull();
  });
});

describe("مسارُ ملفّ التسليم", () => {
  const a = "0b8c1c9e-0d2a-4c1b-9d77-6c1e2f3a4b5c";
  const f = "11111111-2222-4333-8444-555555555555";
  it("مقيَّدٌ بإسناده وصيغته", () => {
    expect(isTaskFileKey(a, `tasks/${a}/${f}.pdf`)).toBe(true);
    expect(isTaskFileKey(a, `tasks/${a}/${f}.webp`)).toBe(true);
    expect(isTaskFileKey(a, `tasks/${f}/${f}.pdf`)).toBe(false);
    expect(isTaskFileKey(a, `surveys/9/${f}.pdf`)).toBe(false);
    expect(isTaskFileKey(a, `tasks/${a}/${f}.html`)).toBe(false);
    expect(isTaskFileKey(a, `tasks/${a}/../${f}.pdf`)).toBe(false);
  });
  it("ولا يُصدَّق معرّفُ إسنادٍ ليس على صيغته", () => {
    expect(isTaskFileKey(".*", `tasks/x/${f}.pdf`)).toBe(false);
  });
});

describe("أيُرسَل التسليم", () => {
  it("النصُّ بكلام", () => {
    expect(deliverBlock("text", "  ", 0)).not.toBeNull();
    expect(deliverBlock("text", "تمّ", 0)).toBeNull();
  });
  it("والملفّاتُ بملفٍّ في حدّها، والسطرُ في حدّه", () => {
    expect(deliverBlock("files", "", 0)).not.toBeNull();
    expect(deliverBlock("files", "", 1)).toBeNull();
    expect(deliverBlock("files", "", TASK_MAX_FILES + 1)).not.toBeNull();
    expect(deliverBlock("files", "س".repeat(301), 1)).not.toBeNull();
  });
  it("و«أنجزتها» دائمًا", () => {
    expect(deliverBlock("done", "", 0)).toBeNull();
  });
});

describe("المفتوحة", () => {
  it("ما بقي من العدد لا يقلّ عن صفر", () => {
    expect(seatsLeft(3, 1)).toBe(2);
    expect(seatsLeft(2, 3)).toBe(0);
    expect(seatsLeft(null, 0)).toBe(0);
  });
});

describe("الاعتذار", () => {
  const a = { state: "pending" as const, status: "open" as const, dueOn: "2026-12-10", submittedAt: null };
  it("قبل الموعد ويومَه، لا بعده", () => {
    expect(canExcuse(a, "2026-12-09")).toBe(true);
    expect(canExcuse(a, "2026-12-10")).toBe(true);
    expect(canExcuse(a, "2026-12-11")).toBe(false);
  });
  it("ولا بعد التسليم ولا التأشير ولا في مغلقة، وبلا موعدٍ متى شاء", () => {
    expect(canExcuse({ ...a, submittedAt: "2026-12-09T08:00:00Z" }, "2026-12-09")).toBe(false);
    expect(canExcuse({ ...a, state: "excused" }, "2026-12-09")).toBe(false);
    expect(canExcuse({ ...a, status: "closed" }, "2026-12-09")).toBe(false);
    expect(canExcuse({ ...a, dueOn: null }, "2027-01-01")).toBe(true);
  });
});
