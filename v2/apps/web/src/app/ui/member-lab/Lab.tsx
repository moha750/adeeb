"use client";
import { useEffect } from "react";
import { ToastProvider } from "@/app/dashboard/_components/ToastProvider";
import { DashboardShell } from "@/app/dashboard/_shell/DashboardShell";
import { MemberProfileRoom } from "@/app/_ad/rooms/MemberProfileRoom";
import type { MemberProfile, ProfileEvent } from "@/app/dashboard/members/_profile/data";
import { MemberProfileRoom as RoomNow } from "./RoomNow";

const NOW = +new Date("2026-12-22T10:00:00Z");
const ev = (id: string, at: string, kind: ProfileEvent["kind"], text: string, note: string | null = null): ProfileEvent => ({ id, at, kind, text, by: "سلمان العتيبي", note, self: false });

const row = {
  id: "11111111-2222-4333-8444-555555555555", name: "عبدالرحمن بن خالد الدوسري", email: "abdulrahman.dosri@example.com", phone: "0500000000", avatar: null, gender: "male",
  dept: "قسم الإنتاج الإعلامي", committee: "لجنة التصوير", role: "قائد لجنة", status: "active", joined: "9 سبتمبر 2025", joinedRaw: "2025-09-09T09:00:00Z",
  college: "كلية إدارة الأعمال", major: "نظم المعلومات الإدارية", degree: "بكالوريوس", degreeRaw: "bachelor", recordNo: "220000000",
  twitter: "abdulrahman_d", instagram: "abdulrahman.d", tiktok: null, linkedin: null,
  endReason: null, endKind: null, endDate: "", endAgo: "", endBy: null, canEnd: true, canEdit: true, canWarn: true, warnCount: 0, canCertify: true,
  certName: null, certPosition: null, certCount: 0, committeeId: 1, roleName: "committee_leader", canMove: false, lastPosition: null,
} as unknown as MemberProfile["row"];

type P = MemberProfile & { lastSignIn: { at: string | null } | null };
const busy: P = {
  row, standing: "member", lastActive: { at: "2026-12-22T09:20:00Z" }, lastSignIn: { at: "2026-12-09T09:57:00Z" }, leaving: null, push: ["ios"],
  seats: [
    { key: "a", line: "قائد لجنة التصوير", since: "2026-05-02T09:00:00Z", until: null, now: true, frozen: false },
    { key: "b", line: "عضو لجنة التصوير", since: "2025-09-09T09:00:00Z", until: "2026-05-02T09:00:00Z", now: false, frozen: false },
  ],
  publicPage: { href: "#", label: "adeeb.club/abdulrahman" },
  badges: [{ key: "founder", name: "مؤسس", icon: "medal", at: "2025-09-09T09:00:00Z" }],
  tasks: { total: 0, due: 0, delivered: 0, missed: 0, overdue: 0, late: 0, excused: 0, upcoming: 0 },
  warnings: { limit: 3, active: [], activeCount: 0 },
  certificates: [{ id: "c1", kind: "vol", title: "سفراء معرض اليوم الوطني", at: "2026-10-01T09:00:00Z", revoked: false }],
  evaluation: "none", events: { booked: 0, past: 0, attended: 0, upcoming: 0, lastAt: null, lastName: null },
  volunteering: [{ id: "v", title: "سفراء معرض اليوم الوطني", from: "2026-09-21", to: "2026-09-23", attendance: "attended" }],
  candidacies: [{ id: "k", position: "قائد لجنة التصوير", at: "2026-04-20T09:00:00Z", result: "فاز", tone: "ok" }],
  site: { surveys: 4, osool: 6, darb: 11, likes: 9, comments: 2 },
  log: [
    ev("1", "2026-10-01T09:00:00Z", "cert", "صدرت لعبدالرحمن شهادة مشاركة", "سفراء معرض اليوم الوطني"),
    ev("2", "2026-05-02T09:00:00Z", "seat", "عُيّن عبدالرحمن قائد لجنة التصوير"),
    ev("3", "2026-05-02T08:59:00Z", "seat_end", "انتهى مقعد عبدالرحمن: عضو لجنة التصوير"),
    ev("4", "2025-10-12T09:00:00Z", "record", "أكمل عبدالرحمن سجلّه"),
    ev("5", "2025-09-09T09:00:00Z", "seat", "عُيّن عبدالرحمن عضو لجنة التصوير"),
    ev("6", "2025-09-09T08:00:00Z", "join", "انضمّ عبدالرحمن إلى أدِيب"),
  ],
  moveTargets: [], warningLimit: 3,
};
/** عضوٌ له أرقامٌ في الثلاثة: يُرى صفُّ الأرقام ممتلئًا */
const full: P = {
  ...busy, lastActive: { at: "2026-12-17T09:20:00Z" }, lastSignIn: { at: "2026-11-02T09:57:00Z" },
  tasks: { total: 9, due: 8, delivered: 7, missed: 1, overdue: 0, late: 1, excused: 0, upcoming: 1 },
  events: { booked: 5, past: 4, attended: 3, upcoming: 1, lastAt: "2026-12-01T16:00:00Z", lastName: "أمسية الشعر" },
  warnings: { limit: 3, activeCount: 1, active: [{ id: "warn1", at: "2026-11-11T09:00:00Z", category: "غياب", reason: "تغيّب عن اجتماع اللجنة مرّتين بلا عذر.", by: "سلمان العتيبي" }] },
};

export function Lab({ v, kase, dark, online }: { v: "now" | "next"; kase: "busy" | "new"; dark: boolean; online: boolean }) {
  useEffect(() => { document.documentElement.setAttribute("data-theme", dark ? "dark" : "light"); }, [dark]);
  // «متّصل الآن» شكلٌ معروضٌ للحكم وحده: لا مصدرَ له بعد، فيُكتب فوق السطر هنا لا في الغرفة
  useEffect(() => {
    if (!online) return;
    const line = [...document.querySelectorAll<HTMLElement>(".ad-rtk .ad-meta-line")].find((l) => l.textContent?.includes("آخر نشاط"));
    if (!line) return;
    line.dataset.tone = "ok";
    const t = line.querySelector("span");
    if (t) t.textContent = "متّصل الآن";
  }, [online]);
  const p = kase === "new" ? full : busy;
  const Room = v === "now" ? RoomNow : MemberProfileRoom;
  return (
    <ToastProvider>
      <DashboardShell user={{ fullName: "سلمان العتيبي", avatar: null, gender: "male" }} caps={["view_members", "view_own_membership", "use_portal"]} scope={{ unit: null, units: [], department: null, committee: null, elections: { canRun: false, hasCandidacy: false, canVote: false } }}>
        <p className="ad-note" role="note"><b>{v === "now" ? "الشكل الحالي" : online ? "المقترح وفيه «متّصل الآن»" : "المقترح"}</b>، بيانات خياليّة</p>
        <Room profile={p} room={{ navPath: "/dashboard/members/active", title: "أعضاء أدِيب" }} viewerId="x" canBan={false} serverNow={NOW} />
      </DashboardShell>
    </ToastProvider>
  );
}
