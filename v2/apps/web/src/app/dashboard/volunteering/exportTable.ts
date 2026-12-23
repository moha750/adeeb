import type { ArForms } from "@/lib/arabicCount";
import type { TableKind } from "@/lib/tableExport";
import { periodLabel } from "@/lib/volunteerPeriods";
import type { AppRow, OppDetail } from "./data";

/** الصفُّ طلبٌ لا متطوّع: من تقدّم لفترتين فله صفّان */
const AR_APPLICATION: ArForms = ["طلبٌ واحد", "طلبان", "طلبات", "طلبًا"];
const STATES: { value: AppRow["status"]; label: string }[] = [
  { value: "accepted", label: "مقبول" },
  { value: "pending", label: "بانتظار المراجعة" },
  { value: "excused", label: "اعتذر بعد قبوله" },
  { value: "rejected", label: "لم يُقبل" },
  { value: "withdrawn", label: "سحب طلبه" },
  { value: "expired", label: "انتهى الموعد قبل المراجعة" },
];

/**
 * **ملفُّ طلبات الفرصة التطوّعيّة** (اعتمد محمد حقولَه ٢٠٢٦-١٢-٢٣): الاسمُ والجوّالُ والفترةُ وحالُ الطلب والحضور، ويُضاف بالاختيار الجنسُ
 * ورقمُ الشهادة. **ولا يخرج أبدًا**: الملاحظةُ الإداريّة، وأسبابُ الرفض والاعتذار والحجب.
 */
export function opportunityExport(opp: Pick<OppDetail, "title" | "flexible" | "periods">): TableKind<AppRow> {
  const periods = new Map(opp.periods.map((p) => [p.id, periodLabel(p)]));
  const w = opp.flexible ? { head: "الإنجاز", attended: "أنجز", absent: "لم ينجز" } : { head: "الحضور", attended: "حضر", absent: "غاب" };
  return {
    idOf: (r) => r.id,
    noun: AR_APPLICATION,
    title: `متطوّعو ${opp.title}`,
    sheet: "الطلبات",
    columns: [
      { key: "name", label: "الاسم", fixed: true, cell: (r) => r.name },
      { key: "phone", label: "الجوّال", base: true, cell: (r) => r.phone?.trim() || null },
      // فرصةٌ بلا فترات (المرنةُ والقديمة) بلا عمودها
      { key: "period", label: "الفترة", base: true, when: () => periods.size > 0, cell: (r) => (r.periodId && periods.get(r.periodId)) || null },
      { key: "state", label: "حال الطلب", base: true, cell: (r) => STATES.find((s) => s.value === r.status)?.label ?? null },
      // الحضورُ للمقبول وحده، والفارغُ لم يُؤكَّد بعد
      { key: "attendance", label: w.head, base: true, cell: (r) => (r.status === "accepted" && r.attendance ? w[r.attendance] : null) },
      { key: "gender", label: "الجنس", cell: (r) => (r.gender === "male" ? "ذكر" : r.gender === "female" ? "أنثى" : null) },
      { key: "serial", label: "رقم الشهادة", cell: (r) => r.certificateSerial },
    ],
    filters: [
      { key: "state", label: "حال الطلب", options: STATES, of: (r) => r.status },
      {
        key: "attendance", label: w.head, of: (r) => (r.status === "accepted" && r.attendance) || "none",
        options: [{ value: "attended", label: w.attended }, { value: "absent", label: w.absent }, { value: "none", label: "لم يُؤكَّد" }],
      },
      { key: "period", label: "الفترة", options: [...[...periods].map(([value, label]) => ({ value, label })), { value: "", label: "بلا فترة" }], of: (r) => (r.periodId && periods.has(r.periodId) ? r.periodId : "") },
      { key: "gender", label: "الجنس", options: [{ value: "female", label: "إناث" }, { value: "male", label: "ذكور" }, { value: "none", label: "غير محدّد" }], of: (r) => r.gender ?? "none" },
    ],
    splits: [{ by: "period", label: "جدول لكل فترة" }, { by: "state", label: "جدول لكل حال" }, { by: "gender", label: "جدول لكل جنس" }],
  };
}
