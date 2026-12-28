import { describe, expect, it } from "vitest";
import { DASHBOARD_CAPS, DERIVED_CAPS } from "@/lib/capabilities";
import { scopeTools, type Dept, type Seat } from "../scopes";
import { PERMS, PERM_GROUPS, SEAT_LABEL, SEAT_RANGE } from "../vocab";

const seats: Seat[] = Object.entries(SEAT_LABEL).map(([id, label]) => ({ id, label, ranged: SEAT_RANGE[id] }));
const depts: Dept[] = [
  { id: "d2", name: "التواصل المجتمعي", committees: [{ id: "c4", name: "السفراء" }, { id: "c1", name: "الفعاليات" }] },
  { id: "d3", name: "صناعة المحتوى", committees: [{ id: "c2", name: "الرواة" }] },
];
const t = scopeTools(seats, depts);

describe("قائمةُ الصلاحيات", () => {
  it("تعرض كلَّ مفتاحٍ يفتح غرفةً ولا يُشتقّ", () => {
    const listed = new Set(PERMS.map((p) => p.key));
    expect(DASHBOARD_CAPS.filter((c) => !DERIVED_CAPS.includes(c) && !listed.has(c))).toEqual([]);
  });
  it("ولا تعرض مشتقًّا ولا مكرّرًا ولا يتيمًا بلا مجموعة", () => {
    expect(PERMS.filter((p) => DERIVED_CAPS.includes(p.key))).toEqual([]);
    expect(new Set(PERMS.map((p) => p.key)).size).toBe(PERMS.length);
    expect(PERMS.filter((p) => !PERM_GROUPS.some((g) => g.key === p.group))).toEqual([]);
  });
});

describe("النطاق كما يُقرأ", () => {
  it("اللجنةُ والقسمُ والكلّ", () => {
    expect(t.label("committee_leader@c4")).toBe("قائد لجنة السفراء");
    expect(t.label("committee_member@d2")).toBe("أعضاء لجان قسم التواصل المجتمعي");
    expect(t.label("department_head")).toBe("منسّقو كل الأقسام");
  });
  it("القائدُ ونائبُه في النطاق نفسِه جملةٌ واحدة", () => {
    expect(t.say(["club_president", "deputy_committee_leader@c4", "committee_leader@c4"])).toBe("رئيس أدِيب، قائد لجنة السفراء ونائبه");
  });
  it("ومن حملها الجميعُ قيل ذلك", () => {
    expect(t.say(seats.map((s) => s.id))).toBe("كل أعضاء أدِيب، وحساب أدِيب");
  });
  it("الفرقُ يعرف أنّ القسمَ لجانُه", () => {
    expect(t.diff(["committee_leader@d2"], ["committee_leader@c4", "committee_leader@c1"])).toEqual({ add: [], cut: [] });
    expect(t.diff(["committee_leader@c4"], ["committee_leader@d2"]).add).toEqual(["committee_leader@d2"]);
  });
  it("ووحدةٌ حُذفت لا تكسر سطرَ السجلّ", () => {
    expect(t.label("committee_leader@c99")).toBe("قائد لجنة محذوفة");
  });
});
