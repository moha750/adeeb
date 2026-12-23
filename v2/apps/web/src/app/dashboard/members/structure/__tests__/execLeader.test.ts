import { describe, expect, it } from "vitest";
import { committeeNodes, type RawCommittee, type RawProfile, type RawRole, type RawUserRole } from "../model";

// مقعدُ قائد الإدارة التنفيذيّة الاختياريّ (محمد ٢٠٢٦-١٢-٢١): إن خلا قادها الرئيسُ التنفيذيّ، وإن شُغل قادها قائدُها.
const role = (role_name: string, role_name_ar: string, home: number | null): RawRole => ({
  id: 0, role_name, role_name_ar, council_type: "administrative", is_elected: false, membership_kind: "member",
  vote_weight: 3.5, holder_uniqueness: "global", home_committee_id: home, prerequisite_role_name: null, requires_membership: false,
});
const roles: RawRole[] = [
  role("executive_council_president", "الرئيس التنفيذي", null),
  role("exec_committee_leader", "قائد", 37),
  { ...role("exec_admin_member", "عضو تنفيذي", 37), membership_kind: "subordinate", holder_uniqueness: "multi" },
];
const exec: RawCommittee = {
  id: 37, committee_name_ar: "الإدارة التنفيذية", department_id: null, council_id: "administrative",
  leader_role_name: "exec_committee_leader", member_role_name: "exec_admin_member", fallback_leader_role_name: "executive_council_president",
  description: null, group_link: null,
};
const profiles: RawProfile[] = ["ceo", "lead", "m1"].map((id) => ({ id, full_name: id, avatar_url: null, gender: "female", account_status: "active" }));
const ceo: RawUserRole = { user_id: "ceo", role_name: "executive_council_president", committee_id: null, department_id: null };
const member: RawUserRole = { user_id: "m1", role_name: "exec_admin_member", committee_id: 37, department_id: null };
const lead: RawUserRole = { user_id: "lead", role_name: "exec_committee_leader", committee_id: 37, department_id: null };

describe("قائد الإدارة التنفيذية", () => {
  it("مقعدُه خالٍ: يقودها الرئيس التنفيذي بلقبه", () => {
    const n = committeeNodes([exec], roles, [ceo, member], profiles, []).get(37)!;
    expect(n.leader?.userId).toBe("ceo");
    expect(n.leaderIsDirect).toBe(true);
    expect(n.leaderRoleAr).toBe("الرئيس التنفيذي");
    expect(n.directSeat).toBe("executive_council_president");
    expect(n.members.map((m) => m.userId)).toEqual(["m1"]);
  });

  it("مقعدُه مشغول: يقودها قائدُها كقائدَي الإدارتين", () => {
    const n = committeeNodes([exec], roles, [ceo, member, lead], profiles, []).get(37)!;
    expect(n.leader?.userId).toBe("lead");
    expect(n.leaderIsDirect).toBe(false);
    expect(n.leaderRoleAr).toBe("قائد الإدارة التنفيذية");
    expect(n.members.map((m) => m.userId)).toEqual(["m1"]);
  });

  it("القراءة القديمة (مقعدُ القيادة هو الرئيس التنفيذي) تبقى صحيحة", () => {
    const old: RawCommittee = { ...exec, leader_role_name: "executive_council_president", fallback_leader_role_name: undefined };
    const n = committeeNodes([old], roles, [ceo, member], profiles, []).get(37)!;
    expect(n.leader?.userId).toBe("ceo");
    expect(n.directSeat).toBeNull();
  });
});
