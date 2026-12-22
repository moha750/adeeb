import type { ExportVolunteer } from "@/lib/volunteersExport";

export const COMMITTEES = [{ id: 1, name: "لجنة التأليف" }, { id: 2, name: "لجنة التصوير" }, { id: 3, name: "لجنة الفعاليات" }, { id: 4, name: "لجنة الرواة" }];
const F = ["نورة", "سارة", "ريم", "لمى", "هند", "جود", "أمل", "دانة"];
const M = ["عبدالله", "فهد", "سلمان", "خالد", "تركي", "ماجد", "ياسر", "بدر"];
const L = ["القحطاني", "العتيبي", "الدوسري", "الشهري", "الحربي", "الغامدي", "المالكي"];
const CITY = ["الأحساء", "الدمام", "الخبر", "القطيف", null];

/** أشخاصٌ خياليّون: جوّالاتٌ من نطاقٍ وهميّ وبريدُ `example.com` */
export const ROWS: ExportVolunteer[] = Array.from({ length: 42 }, (_, i) => {
  const she = i % 5 !== 1 && i % 5 !== 3;
  const day = String(1 + ((i * 7) % 28)).padStart(2, "0");
  const month = String(1 + ((i * 5) % 12)).padStart(2, "0");
  const prefs = i % 9 === 8 ? [] : [0, 1, 2].slice(0, 1 + (i % 3)).map((k) => COMMITTEES[(i + k) % 4]);
  const came = i % 4;
  return {
    userId: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    name: `${(she ? F : M)[i % 8]} ${M[(i * 3) % 8]} ${L[i % 7]}`,
    phone: `05000000${String(i + 10)}`, email: `volunteer${i + 1}@example.com`, gender: she ? "female" : "male", city: CITY[i % 5],
    status: i % 11 === 10 ? "former" : "active", endReason: i % 11 === 10 ? "انشغال بالدراسة" : null, acceptsMarketing: i % 3 !== 0, prefs,
    apps: Array.from({ length: came }, (_, k) => ({ opportunityId: `o${k}`, status: "accepted", attendance: "attended" as const })),
    certificates: Math.max(0, came - 1), applied: came + 1, accepted: came, attended: came, absent: 0,
    appliedIso: `2026-${month}-${day}T10:00:00Z`, endedIso: i % 11 === 10 ? "2026-12-01T10:00:00Z" : null,
    lastSignInIso: `2026-12-${day}T15:20:00Z`, prefsUpdatedIso: `2026-11-${day}T09:00:00Z`,
  };
});
