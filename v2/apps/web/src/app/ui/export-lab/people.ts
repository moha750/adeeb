import type { MemberRow } from "@/app/dashboard/members/data";
import type { AppRow, OppDetail } from "@/app/dashboard/volunteering/data";
import type { CommitteeLead } from "@/app/_ad/rooms/committee-lead";
import { ROWS } from "./data";

const UNITS = [
  { id: 1, name: "لجنة التأليف", dept: "قسم صناعة المحتوى" }, { id: 2, name: "لجنة التصوير", dept: "قسم الإنتاج الإعلامي" },
  { id: 3, name: "لجنة الفعاليات", dept: "قسم الإنتاج الإعلامي" },
];
const COLLEGE = [["كلية الآداب", "اللغة العربية"], ["كلية إدارة الأعمال", "نظم المعلومات الإدارية"], ["كلية علوم الحاسب", "علوم الحاسب"]];

export const MEMBERS: MemberRow[] = ROWS.slice(0, 36).map((v, i) => {
  const u = UNITS[i % 3];
  const old = i >= 30;
  const role = i < 3 ? "قائد لجنة" : i < 6 ? "نائب قائد لجنة" : "عضو";
  const joined = `2025-${String(1 + (i % 12)).padStart(2, "0")}-14`;
  return {
    id: v.userId, name: v.name, email: v.email.replace("volunteer", "member"), phone: v.phone, avatar: null, gender: v.gender,
    dept: old ? null : u.dept, committee: old ? null : u.name, role: old ? null : role, status: old ? "suspended" : "active", joined, joinedRaw: joined,
    college: COLLEGE[i % 3][0], major: COLLEGE[i % 3][1], degree: null, degreeRaw: null, recordNo: "220000000", twitter: null, instagram: null, tiktok: null, linkedin: null,
    endReason: old ? "انشغال بالدراسة" : null, endKind: null, endDate: old ? "1 ديسمبر 2026" : "", endRaw: old ? "2026-12-01" : null, endAgo: "", endBy: null,
    canEnd: false, canEdit: false, canWarn: false, warnCount: 0, canCertify: false, certName: null, certPosition: null, certCount: 0,
    committeeId: old ? null : u.id, roleName: null, canMove: false, lastPosition: old ? `عضو ${u.name}` : null,
  };
});

const seat = (m: MemberRow) => ({ id: m.id, name: m.name, avatar: null, gender: m.gender, since: "2026-05-02T09:00:00Z" });
export const TEAM = MEMBERS.filter((m) => m.committeeId === 2);
export const LEADS: CommitteeLead[] = [{ id: 2, name: UNITS[1].name, dept: UNITS[1].dept, leader: seat(MEMBERS[1]), deputy: seat(MEMBERS[4]), supervisors: [] }];

export const OPP: OppDetail = {
  id: "00000000-0000-4000-9000-000000000002", title: "معرض الكتاب", status: "open", seats: 30, accepted: 0, pending: 0, committee: "لجنة الفعاليات", targetGender: null, dateLabel: "من 20 إلى 21 ديسمبر 2026", timeLabel: null,
  startsOn: "2026-12-20", endsOn: "2026-12-21", description: "استقبال الزوّار وتنظيم ركن أدِيب.", dailyFrom: null, dailyTo: null, durationNote: null, location: "قاعة المعارض", committeeId: 3, legacy: false, flexible: false, endedAt: null,
  periods: [
    { id: "p1", day: "2026-12-20", from: "16:00", to: "20:00", seats: 15, accepted: 12, pending: 0 },
    { id: "p2", day: "2026-12-21", from: "16:00", to: "20:00", seats: 15, accepted: 12, pending: 0 },
  ] as OppDetail["periods"],
};
export const APPS: AppRow[] = ROWS.slice(0, 28).map((v, i) => {
  const status = i % 9 === 8 ? "rejected" : i % 11 === 10 ? "excused" : "accepted";
  const attendance = status !== "accepted" ? null : i % 7 === 6 ? "absent" : "attended";
  return {
    id: `00000000-0000-4000-a000-${String(i + 1).padStart(12, "0")}`, userId: v.userId, periodId: i % 2 ? "p2" : "p1", name: v.name, phone: v.phone, gender: v.gender, status, decisionReason: status === "rejected" ? "اكتمل العدد" : null,
    excuseReason: status === "excused" ? "ظرف عائلي" : null, attendance, deservesCertificate: null, denialReason: null, distinctionNote: null, adminNote: null,
    certificateSerial: attendance === "attended" && i % 3 ? `ADB-V-${2000 + i}` : null,
  };
});
