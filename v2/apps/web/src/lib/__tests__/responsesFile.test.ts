import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { ResponseRow } from "@/app/dashboard/surveys/results-data";
import { buildResponsesFile, responsesSheet } from "@/lib/surveys/responsesFile";

const agg = {
  title: "رأيك في أمسية الشعر/الثانية",
  questions: [
    { qid: 7, text: "كيف كانت الأمسية؟", kind: "choice" as const },
    { qid: 8, text: "تقييمك من 5", kind: "number" as const },
    { qid: 9, text: "جوّالك", kind: "text" as const },
  ],
};
const rows: Pick<ResponseRow, "name" | "dateRaw" | "seconds" | "device" | "answers">[] = [
  { name: "نورة القحطاني", dateRaw: "2026-12-10T18:30:00Z", seconds: 200, device: "mobile", answers: { 7: "ممتازة", 8: "5", 9: "0500000010" } },
  { name: null, dateRaw: "2026-12-11T21:30:00Z", seconds: null, device: null, answers: { 7: "جيدة" } },
];

describe("responsesSheet", () => {
  const s = responsesSheet(agg, rows);
  it("المشاركُ أوّلًا ثمّ عمودٌ لكلّ سؤالٍ بترتيبه", () => {
    expect(s.columns.map((c) => c.title)).toEqual(["المشارك", "تاريخ المشاركة", "المدّة بالدقائق", "الجهاز", "كيف كانت الأمسية؟", "تقييمك من 5", "جوّالك"]);
    expect([s.title, s.note]).toEqual(["استبيان: رأيك في أمسية الشعر/الثانية", "مشاركتان"]);
  });
  it("التاريخُ بتوقيت الرياض، والتقييمُ عدد، والجوّالُ نصٌّ بصفره، ومن لا اسمَ له مجهول", () => {
    expect(s.rows[0]).toEqual(["نورة القحطاني", { stamp: "2026-12-10T21:30" }, 3.3, expect.any(String), "ممتازة", 5, "0500000010"]);
    expect(s.rows[1]).toEqual(["مجهول", { stamp: "2026-12-12T00:30" }, null, null, "جيدة", null, null]);
  });
  it("اسمُ الملفّ بلا محرفٍ ممنوع", () => {
    expect(buildResponsesFile(agg, rows, "2026-12-23", "نورة").name).toBe("نتائج استبيان، رأيك في أمسية الشعر الثانية، 2026-12-23.xlsx");
  });
});
