import "server-only";
import type { Section } from "@/lib/capabilities";
import { getDepartedInMyWatch } from "@/lib/mySupervision";
import { getMyScope } from "@/lib/myScope";
import { getMembers, type MemberRow } from "./data";
import type { MembersRoomKey } from "./exportTable";
import { getOrgData } from "./structure/orgData";
import { committeeNodes } from "./structure/model";
import { myCommittees } from "./supervised/model";

/**
 * **من في كلّ غرفةٍ من غرف الأشخاص** — مصدرٌ واحدٌ تقرؤه الصفحةُ (`_ad/rooms/people-rooms.tsx`) وتصديرُها (`export.ts`): لو حُسب النطاقُ
 * مرّتين لافترقا، فخرج في الملفّ من لا يظهر في الصفحة (٢٠٢٦-١٢-٢٣؛ كان الحسابُ في الغرف وحدها ونُقل حرفًا).
 */
export const ROOM_PATH: Record<MembersRoomKey, Section> = {
  members: "/dashboard/members/active",
  supervised: "/dashboard/members/supervised",
  department: "/dashboard/department",
  committee: "/dashboard/committee",
};

/**
 * «أعضاء أدِيب»: السابقون لا يُرسَلون إلى من لا يراهم (`view_suspended_members`). **ومن ليس في أحد موضعيها («أعضاء»، «سابقون») لا يخرج في
 * ملفّها**: حالُ `inactive` لا موضعَ لها في الصفحة، وكان «الكلّ» يكتب صاحبَها «عضوًا» (٢٠٢٦-١٢-٢٣، واحدٌ في السجلّ)
 */
export const visibleMembers = (members: MemberRow[], caps: readonly string[]) =>
  members.filter((m) => m.status === "active" || (m.status === "suspended" && caps.includes("view_suspended_members")));

export async function supervisedPeople(userId: string) {
  const [{ members, warningLimit, moveTargets, error }, org, departed] = await Promise.all([getMembers(), getOrgData(), getDepartedInMyWatch(userId)]);
  const failed = error ?? org.error ?? departed.error;
  if (failed) return { failed } as const;
  const { unit, list } = myCommittees(userId, org.committees, org.departments, org.roles, org.userRoles, org.supervision, org.profiles);
  // والقائدُ ونائبُه كرتان بين أعضاء لجنتهما بشارة دورهما (كانا في كرت اللجنة وحده) — وسلطةُ المشرف عليهما ما تقوله القاعدة لكلّ صفّ
  const ids = new Set(list.flatMap((c) => [c.leader?.userId, c.deputy?.userId, ...c.members.map((m) => m.userId)].filter(Boolean) as string[]));
  const rows = [
    ...members.filter((m) => ids.has(m.id) && m.status !== "suspended"),
    ...members.filter((m) => departed.ids.has(m.id)),
  ];
  return { failed: null, rows, members, warningLimit, moveTargets, org, unit, list } as const;
}

export async function departmentPeople(department: { id: number }) {
  const [org, { members, error }] = await Promise.all([getOrgData(), getMembers()]);
  const failed = org.error ?? error;
  if (failed) return { failed } as const;
  const nodes = committeeNodes(org.committees, org.roles, org.userRoles, org.profiles, org.supervision);
  const committees = org.committees
    .filter((c) => c.department_id === department.id)
    .sort((a, b) => a.id - b.id)
    .flatMap((c) => { const n = nodes.get(c.id); return n ? [n] : []; });
  const mine = new Set(committees.flatMap((c) => [c.leader?.userId, c.deputy?.userId, ...c.members.map((m) => m.userId)].filter(Boolean) as string[]));
  return { failed: null, rows: members.filter((m) => mine.has(m.id) && m.status !== "suspended"), members, org, committees } as const;
}

export async function committeePeople(committee: { id: number }) {
  const [org, { members, error }] = await Promise.all([getOrgData(), getMembers()]);
  const failed = org.error ?? error;
  if (failed) return { failed } as const;
  const node = committeeNodes(org.committees, org.roles, org.userRoles, org.profiles, org.supervision).get(committee.id);
  const mine = new Set(node ? [node.leader?.userId, node.deputy?.userId, ...node.members.map((m) => m.userId)].filter(Boolean) as string[] : []);
  return { failed: null, rows: members.filter((m) => mine.has(m.id) && m.status !== "suspended"), members, org, node } as const;
}

/** عنوانُ الملفّ من غرفته: «أعضاء أدِيب»، و«من أشرف عليهم»، و«أعضاء لجنة التصوير» */
export const unitTitle = (name: string) => `أعضاء ${name}`;

/** كشفُ الغرفة لصاحبها، أو `null` إن تعذّر أو لم تكن له وحدة */
export async function membersOfRoom(room: MembersRoomKey, viewer: { id: string; caps: readonly string[] }): Promise<{ rows: MemberRow[]; title: string; target: string } | null> {
  if (room === "members") {
    const { members, error } = await getMembers();
    return error ? null : { rows: visibleMembers(members, viewer.caps), title: "أعضاء أدِيب", target: room };
  }
  if (room === "supervised") {
    const d = await supervisedPeople(viewer.id);
    return d.failed !== null ? null : { rows: d.rows, title: "من أشرف عليهم", target: room };
  }
  const scope = await getMyScope(viewer.id);
  if (room === "department") {
    if (!scope.department) return null;
    const d = await departmentPeople(scope.department);
    return d.failed !== null ? null : { rows: d.rows, title: unitTitle(scope.department.name), target: `department:${scope.department.id}` };
  }
  if (!scope.committee) return null;
  const d = await committeePeople(scope.committee);
  return d.failed !== null || !d.node ? null : { rows: d.rows, title: unitTitle(d.node.name), target: `committee:${d.node.id}` };
}
