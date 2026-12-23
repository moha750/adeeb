import "server-only";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { toClubInput } from "@/lib/dates";
import { deviceName } from "@/lib/devices";
import { xlsx, XLSX_MIME, type XCell, type XSheet } from "@/lib/xlsx";
import type { SurveyAggregates } from "./aggregate";
import type { ResponseRow } from "@/app/dashboard/surveys/results-data";

const RESP: ArForms = ["مشاركةٌ واحدة", "مشاركتان", "مشاركات", "مشاركةً"];

type Agg = { title: string; questions: Pick<SurveyAggregates["questions"][number], "qid" | "text" | "kind">[] };
type Row = Pick<ResponseRow, "name" | "dateRaw" | "seconds" | "device" | "answers">;

/**
 * **ملفُّ نتائج الاستبيان** على قالب ملفّات أدِيب (اعتمده محمد ٢٠٢٦-١٢-٢٣، وكان CSV بلا تصميم): المشاركُ أوّلًا، ثمّ متى شارك وكم
 * أخذ وبأيّ جهاز، ثمّ عمودٌ لكلّ سؤالٍ بترتيبه. والتاريخُ تاريخٌ والدقائقُ والتقييمُ أعداد، فتُفرز وتُحسب لا نصوصًا.
 */
export function responsesSheet(agg: Agg, rows: Row[], of = rows.length): XSheet {
  const answer = (q: Agg["questions"][number], r: Row): XCell => {
    const t = r.answers[q.qid]?.trim() ?? "";
    if (!t) return null;
    return q.kind === "number" && Number.isFinite(Number(t)) ? Number(t) : t;
  };
  return {
    name: "المشاركات",
    title: `استبيان: ${agg.title}`,
    // المصفّاةُ تقول إنّها بعضٌ من كلّ: من يفتح الملفَّ بعد شهرٍ لا يحسبها النتائجَ كلَّها
    note: rows.length < of ? `${arCount(rows.length, RESP)} من أصل ${of}` : arCount(rows.length, RESP),
    columns: ["المشارك", "تاريخ المشاركة", "المدّة بالدقائق", "الجهاز", ...agg.questions.map((q) => q.text)].map((title) => ({ title })),
    rows: rows.map((r) => [
      r.name ?? "مجهول",
      r.dateRaw ? { stamp: toClubInput(r.dateRaw) } : null,
      r.seconds === null ? null : Math.round(r.seconds / 6) / 10,
      r.device ? deviceName(r.device) : null,
      ...agg.questions.map((q) => answer(q, r)),
    ]),
  };
}

export function buildResponsesFile(agg: Agg, rows: Row[], today: string, by: string | null, of = rows.length): { name: string; type: string; data: string } {
  return {
    name: `${`نتائج استبيان، ${agg.title}، ${today}`.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ")}.xlsx`,
    type: XLSX_MIME,
    data: xlsx([responsesSheet(agg, rows, of)], { day: today, by }).toString("base64"),
  };
}
