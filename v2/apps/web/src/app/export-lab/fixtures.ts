import type { VolunteerRow } from "@/app/dashboard/volunteering/data";
import { fmtDate, fmtStamp } from "@/lib/dates";

/**
 * مختبرُ التصدير (لا يُرفع، ٢٠٢٦-١١-٢٤): **متطوّعون وهميّون في الذاكرة** بحالات الغرفة كلّها وأصعبها — بلا رغبات، والجنسُ غيرُ محدّد،
 * واسمٌ طويل، وبريدٌ لا ينكسر، وبلا جوّال، وسابقون، ومن صاروا أعضاء، وتواريخُ تتوزّع على المدد. لا يمسّ القاعدة: الأسماءُ مصطنعة.
 */
export const LAB_COMMITTEES = [
  { id: 1, name: "لجنة التأليف" },
  { id: 2, name: "لجنة التصوير" },
  { id: 3, name: "لجنة الفعاليات" },
  { id: 4, name: "لجنة الإعلام" },
  { id: 5, name: "لجنة التصميم" },
  { id: 6, name: "لجنة العلاقات العامّة" },
  { id: 7, name: "لجنة الإنتاج المرئيّ والمسموع والبودكاست" },
  { id: 8, name: "لجنة الموارد البشريّة" },
  { id: 9, name: "لجنة الإلقاء" },
];

const FIRST_F = ["نورة", "سارة", "ريم", "هيا", "لمى", "جود", "شهد", "رغد", "دانة", "أسماء", "مها", "غلا", "العنود", "رهف"];
const FIRST_M = ["عبدالله", "فهد", "خالد", "سلمان", "تركي", "ماجد"];
const LAST = ["القحطاني", "الدوسري", "العتيبي", "الحربي", "الشمري", "المطيري", "الغامدي", "الزهراني", "السبيعي", "الهاجري"];

const DAY = 86400000;
const NOW = Date.parse("2026-11-24T12:00:00Z");
const iso = (daysAgo: number, h = 9) => new Date(NOW - daysAgo * DAY + (h - 12) * 3600000).toISOString();
const C = (id: number) => LAB_COMMITTEES[id - 1];

function person(i: number, p: Partial<VolunteerRow>): VolunteerRow {
  const female = p.gender === undefined ? i % 6 !== 0 : p.gender === "female";
  const name = p.name ?? `${(female ? FIRST_F : FIRST_M)[i % (female ? FIRST_F.length : FIRST_M.length)]} ${LAST[(i * 3) % LAST.length]}`;
  const applied = p.appliedIso ?? iso((i * 4) % 92, 8 + (i % 14));
  const prefs = p.prefs ?? [];
  return {
    userId: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    name, phone: `05${String(30000000 + i * 104729).slice(-8)}`, email: `volunteer${i + 1}@example.com`,
    gender: female ? "female" : "male", city: i % 3 === 0 ? null : i % 3 === 1 ? "الأحساء" : "الهفوف",
    avatarUrl: null, bio: null, publicSlug: null,
    accountStatus: "active", accountCreatedAt: "", acceptsMarketing: i % 4 !== 0, deletionRequestedAt: null, deletionReason: null,
    lastSignInAt: i % 5 === 0 ? null : "23 نوفمبر 2026 الساعة 9:15 مساءً", seenLast30: i % 5 !== 0, providers: ["email"], emailConfirmed: true,
    status: "active", appliedAt: fmtDate(applied), appliedStamp: fmtStamp(applied), endedAt: null, endedBy: null, endReason: null, returnedAt: null,
    prefs, prefsUpdatedAt: prefs.length ? "2 نوفمبر 2026" : null,
    apps: i % 4 === 1 ? [{ id: `a${i}`, opportunityId: `o${i % 3}`, opportunity: "فرصة تنظيم", committee: null, status: "accepted", appliedAt: "", decidedBy: null, decidedAt: null, decisionReason: null, excuseReason: null, attendance: "attended", attendanceAt: null, attendanceBy: null, deservesCertificate: null, denialReason: null, distinctionNote: null, adminNote: "ملاحظةٌ إداريّة لا تخرج في الملفّ", evaluatedBy: null, evaluatedAt: null }] : [],
    certs: [], applied: i % 4 === 1 ? 1 : 0, pending: 0, accepted: i % 4 === 1 ? 1 : 0, rejected: 0, withdrawn: 0, attended: i % 4 === 1 ? 1 : 0, absent: 0,
    certificates: i % 4 === 1 ? 1 : 0,
    trace: { reservations: 0, reservedAttended: 0, activities: [], badges: [], pageviews: 0, devices: 0, lastSeenAt: null },
    appliedIso: applied, endedIso: null, lastSignInIso: i % 5 === 0 ? null : iso(1, 21), prefsUpdatedIso: prefs.length ? iso(22) : null,
    ...p,
  };
}

const PREFS: number[][] = [[1, 2, 3], [2, 1], [3], [4, 5, 6], [7, 1, 9], [8], [1], [5, 2], [6, 7, 8], [9, 3], [2], [1, 4]];

export const LAB_ROWS: VolunteerRow[] = [
  ...Array.from({ length: 22 }, (_, i) => person(i, { prefs: i % 7 === 6 ? [] : PREFS[i % PREFS.length].map(C) })),
  // أصعبُ الحالات
  person(22, { name: "عبدالرحمن بن عبدالعزيز بن محمد آل الشيخ الحمّادي", gender: "male", prefs: [C(7), C(1), C(2)] }),
  person(23, { name: "جواهر الدوسري", email: "a.very.long.unbreakable.email.address.volunteer@student.kfu.edu.sa", prefs: [C(4)] }),
  person(24, { name: "بلا جنس محدّد", gender: null, phone: "", prefs: [] }),
  person(25, { name: "رنا الشمري", gender: null, prefs: [C(3), C(9)] }),
  person(26, { name: "أمل الحربي", status: "former", endReason: "نال العضويّة", endedIso: iso(10), prefs: [C(1)] }),
  person(27, { name: "فيصل المطيري", gender: "male", status: "former", endReason: "نال العضويّة", endedIso: iso(30), prefs: [C(2), C(3)] }),
  person(28, { name: "منيرة الغامدي", status: "former", endReason: "انشغلت بالدراسة وطلبت أن تُعفى من التطوّع حتى نهاية الفصل", endedIso: iso(5), prefs: [C(5)] }),
  person(29, { name: "تركي السبيعي", gender: "male", status: "former", endReason: null, endedIso: iso(40), prefs: [] }),
];
