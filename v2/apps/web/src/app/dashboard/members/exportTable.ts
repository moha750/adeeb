import type { ArForms } from "@/lib/arabicCount";
import { positionLine } from "@/lib/positionLabel";
import type { TableFilter, TableKind } from "@/lib/tableExport";
import type { MemberRow } from "./data";

export const AR_MEMBER: ArForms = ["عضوٌ واحد", "عضوان", "أعضاء", "عضوًا"];
/** الغرفُ التي يُصدَّر منها كشفُ أعضاء */
export type MembersRoomKey = "members" | "supervised" | "department" | "committee";

const former = (m: MemberRow) => m.status === "suspended";
const anyFormer = (list: MemberRow[]) => list.some(former);

/** خياراتٌ ممّا في الكشف بترتيب ظهورها، ومن لا قيمةَ له خيارٌ أخير: التقسيمُ بها لا يُسقط أحدًا */
function byValue(rows: MemberRow[], key: string, label: string, of: (m: MemberRow) => string | null, none: string): TableFilter<MemberRow> {
  const values = [...new Set(rows.map(of).filter((v): v is string => !!v))];
  return { key, label, options: [...values.map((v) => ({ value: v, label: v })), { value: "", label: none }], of: (m) => of(m) ?? "" };
}

/**
 * **ملفُّ كشف الأعضاء** (اعتمد محمد حقولَه ٢٠٢٦-١٢-٢٣) لغرفه الأربع: أعضاء أدِيب، ومن أشرف عليهم، وقسمي، ولجنتي. كلُّ حقلٍ فيه ممّا
 * يعرضه الكشفُ أو الملفُّ الشخصيُّ لصاحب الغرفة. **ولا يخرج أبدًا**: الرقمُ الأكاديميّ، وسببُ إنهاء العضويّة ومن أنهاها، والإنذارات.
 */
export function membersExport(title: string, rows: MemberRow[]): TableKind<MemberRow> {
  return {
    idOf: (m) => m.id,
    noun: AR_MEMBER,
    title,
    sheet: "الأعضاء",
    columns: [
      { key: "name", label: "الاسم", fixed: true, cell: (m) => m.name },
      // للسابق موقعُه الأخير كما تقوله شارتُه في الكشف
      { key: "role", label: "المنصب", base: true, cell: (m) => (former(m) ? m.lastPosition ?? null : positionLine(m.role, null, m.gender)) },
      { key: "committee", label: "اللجنة", base: true, cell: (m) => m.committee },
      { key: "dept", label: "القسم", base: true, cell: (m) => m.dept },
      // عمودا السابقين حيث في الملفّ سابقٌ وحده: عمودٌ كلُّه «عضو» لا يقول شيئًا
      { key: "state", label: "الحال", base: true, when: anyFormer, cell: (m) => (former(m) ? "سابق" : "عضو") },
      { key: "ended", label: "انتهاء العضوية", base: true, when: anyFormer, cell: (m) => (former(m) && m.endRaw ? { day: m.endRaw } : null) },
      { key: "college", label: "الكلية", base: true, cell: (m) => m.college },
      { key: "major", label: "التخصص", base: true, cell: (m) => m.major },
      { key: "joined", label: "تاريخ الانضمام", base: true, cell: (m) => (m.joinedRaw ? { day: m.joinedRaw.slice(0, 10) } : null) },
      // نصٌّ لا عدد: «0501234567» عددًا يسقط صفرُه الأوّل
      { key: "phone", label: "الجوّال", base: true, cell: (m) => m.phone?.trim() || null },
      { key: "email", label: "البريد", base: true, cell: (m) => m.email || null },
      { key: "gender", label: "الجنس", cell: (m) => (m.gender === "male" ? "ذكر" : m.gender === "female" ? "أنثى" : null) },
    ],
    filters: [
      { key: "state", label: "الحال", options: [{ value: "active", label: "أعضاء" }, { value: "former", label: "سابقون" }], of: (m) => (former(m) ? "former" : "active") },
      byValue(rows, "dept", "القسم", (m) => m.dept, "بلا قسم"),
      byValue(rows, "committee", "اللجنة", (m) => m.committee, "بلا لجنة"),
      { key: "gender", label: "الجنس", options: [{ value: "female", label: "إناث" }, { value: "male", label: "ذكور" }, { value: "none", label: "غير محدّد" }], of: (m) => m.gender ?? "none" },
    ],
    splits: [{ by: "committee", label: "جدول لكل لجنة" }, { by: "dept", label: "جدول لكل قسم" }, { by: "gender", label: "جدول لكل جنس" }],
  };
}
