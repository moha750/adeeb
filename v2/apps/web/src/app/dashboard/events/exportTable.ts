import type { ArForms } from "@/lib/arabicCount";
import { fmtDateOnly, toClubInput } from "@/lib/dates";
import { standingName, standingOfAccountType } from "@/lib/standing";
import type { TableKind } from "@/lib/tableExport";
import type { EventDetail, ReservationRow } from "./data";
import { ATTENDANCE_META, RESERVATION_STATUS_META } from "./vocab";

export const AR_BOOKING: ArForms = ["حجزٌ واحد", "حجزان", "حجوزات", "حجزًا"];

/** الحضورُ كلمةً واحدة: الملغى ملغى ولو سُجّل قبل إلغائه — بكلمات الصفحة نفسِها */
const stateOf = (r: ReservationRow) => (r.status === "cancelled" ? "cancelled" : r.attendance);
const STATES = [
  { value: "attended", label: ATTENDANCE_META.attended.label },
  { value: "registered", label: ATTENDANCE_META.registered.label },
  { value: "no_show", label: ATTENDANCE_META.no_show.label },
  { value: "cancelled", label: RESERVATION_STATUS_META.cancelled.label },
];
const GENDERS = [{ value: "female", label: "إناث" }, { value: "male", label: "ذكور" }];

/**
 * **ملفُّ حجوزات الفعاليّة** (اعتمد محمد حقولَه ٢٠٢٦-١٢-٢٣): الاسمُ والجوّالُ والبريدُ والجنسُ ووقتُ الحجز والحضور، ويُضاف إليها بالاختيار ما
 * تعرضه الصفحةُ (الصفة، وتأكيدُ واتساب، ورقمُ الشهادة). ولا يخرج ما لا تعرضه.
 */
export function eventExport(event: Pick<EventDetail, "name" | "date">): TableKind<ReservationRow> {
  return {
    idOf: (r) => r.id,
    noun: AR_BOOKING,
    title: `حجوزات ${event.name}`,
    note: `فعالية ${fmtDateOnly(event.date)}`,
    sheet: "الحجوزات",
    columns: [
      { key: "name", label: "الاسم", fixed: true, cell: (r) => r.fullName ?? "مشارك" },
      // نصٌّ لا عدد: «0501234567» عددًا يسقط صفرُه الأوّل
      { key: "phone", label: "الجوّال", base: true, cell: (r) => r.phone?.trim() || null },
      { key: "email", label: "البريد", base: true, cell: (r) => r.email?.trim() || null },
      { key: "gender", label: "الجنس", base: true, cell: (r) => (r.gender === "female" ? "أنثى" : "ذكر") },
      { key: "at", label: "وقت الحجز", base: true, cell: (r) => (r.reservedAtRaw ? { stamp: toClubInput(r.reservedAtRaw) } : null) },
      { key: "state", label: "الحضور", base: true, cell: (r) => STATES.find((s) => s.value === stateOf(r))!.label },
      { key: "standing", label: "الصفة", cell: (r) => standingName(standingOfAccountType(r.accountType), r.gender) },
      { key: "whatsapp", label: "أكّد بواتساب", cell: (r) => (r.whatsappConfirmed ? "نعم" : "لا") },
      { key: "serial", label: "رقم الشهادة", cell: (r) => r.certificateSerial },
    ],
    filters: [
      { key: "state", label: "الحضور", options: STATES, of: stateOf },
      { key: "gender", label: "الجنس", options: GENDERS, of: (r) => r.gender },
    ],
    splits: [{ by: "gender", label: "جدول لكل جنس" }, { by: "state", label: "جدول لكل حال حضور" }],
  };
}
