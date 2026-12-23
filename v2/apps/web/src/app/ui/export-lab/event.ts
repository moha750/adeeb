import type { EventDetail, ReservationRow } from "@/app/dashboard/events/data";
import { ROWS } from "./data";

const reservations: ReservationRow[] = ROWS.map((v, i) => {
  const off = i % 13 === 12;
  const came = !off && i % 6 !== 5;
  return {
    id: v.userId, fullName: v.name, phone: v.phone, email: v.email.replace("volunteer", "guest"), gender: v.gender ?? "female",
    accountType: (["visitor", "volunteer", "visitor", "member"] as const)[i % 4], status: off ? "cancelled" : "confirmed", attendance: off ? "registered" : came ? "attended" : "no_show",
    whatsappConfirmed: i % 3 !== 0, reservedAtLabel: "", reservedAtRaw: `2026-12-${String(1 + (i % 14)).padStart(2, "0")}T${String(8 + (i % 10)).padStart(2, "0")}:20:00Z`,
    attendedAt: null, certificateSerial: came ? `ADB-2026-${String(1000 + i)}` : null, certificateSent: came && i % 4 !== 0,
  };
});
const n = (f: (r: ReservationRow) => boolean) => reservations.filter(f).length;
const live = n((r) => r.status === "confirmed");

/** فعاليّةٌ خياليّةٌ انتهت: لبعضها شهاداتٌ لم تُرسل، فتفتح الصفحةُ على مرحلتها */
export const EVENT: EventDetail = {
  id: "00000000-0000-4000-9000-000000000001", name: "أمسية الشعر الثانية", type: "activity", date: "2026-12-16", dateLabel: "", timeLabel: "", startTime: "19:00", endTime: "21:00",
  location: "مسرح المكتبة المركزية", locationUrl: null, totalSeats: 60, unlimited: false, coverImageUrl: null, status: "ended", isPast: true, isToday: false, splitByGender: false, targetGender: null,
  stats: {
    registered_count: live, whatsapp_confirmed_count: n((r) => r.whatsappConfirmed && r.status === "confirmed"), attended_count: n((r) => r.attendance === "attended"), no_show_count: n((r) => r.attendance === "no_show"),
    pending_attendance_count: 0, certificates_issued_count: n((r) => !!r.certificateSerial), certificates_sent_count: n((r) => r.certificateSent), cancelled_count: n((r) => r.status === "cancelled"), attendance_rate: 0.8,
  },
  seats: { male_seats: null, female_seats: null, male_booked: 0, female_booked: 0, male_remaining: null, female_remaining: null, total_seats: 60, total_booked: live, total_remaining: 60 - live },
  reservations,
};
