import { beforeEach, describe, expect, it, vi } from "vitest";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/volunteering", () => ({ service: () => ({ from: () => ({ insert }) }) }));

import type { ReservationRow } from "@/app/dashboard/events/data";
import type { MemberRow } from "@/app/dashboard/members/data";
import { membersExport } from "@/app/dashboard/members/exportTable";
import type { AppRow } from "@/app/dashboard/volunteering/data";
import { opportunityExport } from "@/app/dashboard/volunteering/exportTable";
import { eventExport } from "@/app/dashboard/events/exportTable";
import { baseColumns, selectRows, tableSheets, type TableSpec } from "@/lib/tableExport";
import { buildTableFile, issueTableFile } from "@/lib/tableFile";

const row = (id: string, p: Partial<ReservationRow>): ReservationRow => ({
  id, fullName: `اسم ${id}`, phone: "0500000010", email: null, gender: "female", accountType: "visitor", status: "confirmed", attendance: "registered",
  whatsappConfirmed: false, reservedAtLabel: "", reservedAtRaw: "2026-12-10T21:30:00Z", attendedAt: null, certificateSerial: null, certificateSent: false, ...p,
});
const rows = [row("a", { attendance: "attended" }), row("b", { gender: "male" }), row("c", { attendance: "attended", status: "cancelled" })];
const kind = eventExport({ name: "أمسية الشعر", date: "2026-12-20" });
const spec = (p: Partial<TableSpec>): TableSpec => ({ scope: "all", ids: [], filters: {}, columns: baseColumns(kind), split: "one", ...p });
const ids = (l: ReservationRow[]) => l.map((r) => r.id);

describe("تصديرُ حجوزات الفعاليّة", () => {
  it("ما تراه يخرج بترتيبه، والمعرّفُ الغريبُ والمكرّرُ يسقطان، ومرشّحُ «الكلّ» لا يمسّه", () => {
    expect(ids(selectRows(kind, rows, spec({ scope: "room", ids: ["c", "zzz", "a", "c"], filters: { gender: ["male"] } })))).toEqual(["c", "a"]);
  });
  it("«الكلّ» بمرشّحاته، والملغى ملغى ولو سُجّل حضورُه", () => {
    expect(ids(selectRows(kind, rows, spec({ filters: { state: ["attended"] } })))).toEqual(["a"]);
    expect(ids(selectRows(kind, rows, spec({ filters: { state: ["cancelled"] } })))).toEqual(["c"]);
  });
  it("الأعمدةُ الستّةُ المعتمدة، والوقتُ بتوقيت الرياض، والاسمُ لا يُلغى", () => {
    const [s] = tableSheets(kind, rows, spec({}));
    expect(s.columns.map((c) => c.title)).toEqual(["الاسم", "الجوّال", "البريد", "الجنس", "وقت الحجز", "الحضور"]);
    expect(s.rows[0]).toEqual(["اسم a", "0500000010", null, "أنثى", { stamp: "2026-12-11T00:30" }, "حاضر"]);
    expect(tableSheets(kind, rows, spec({ columns: ["__proto__"] }))[0].columns.map((c) => c.title)).toEqual(["الاسم"]);
  });
  it("جدولٌ لكلّ جنس، والفارغُ لا يُكتب", () => {
    expect(tableSheets(kind, rows, spec({ split: "gender" })).map((s) => [s.name, s.rows.length])).toEqual([["إناث", 2], ["ذكور", 1]]);
    expect(tableSheets(kind, rows, spec({ split: "state" })).map((s) => s.name)).toEqual(["حاضر", "مسجّل", "ملغى"]);
  });
  it("اختيارٌ مشوّهٌ يُردّ", () => {
    expect(buildTableFile(kind, rows, { scope: "everything" }, null).ok).toBe(false);
    expect(buildTableFile(kind, rows, spec({ scope: "picked", ids: ["zzz"] }), null).ok).toBe(false);
  });
});

describe("كشفُ الأعضاء", () => {
  const m = (id: string, p: Partial<MemberRow>) => ({ id, name: `اسم ${id}`, status: "active", role: "عضو", committee: "لجنة التصوير", dept: null, gender: "male", joinedRaw: "2025-09-09", phone: null, email: "", college: null, major: null, recordNo: "220011", endReason: "سرّ", endBy: "فلان", endRaw: null, ...p }) as MemberRow;
  const now = [m("a", {}), m("b", { committee: null, role: null })];
  const old = m("c", { status: "suspended", committee: null, role: null, lastPosition: "عضو لجنة الرواة", endRaw: "2026-12-01" });
  const all = (k: ReturnType<typeof membersExport>) => ({ scope: "all" as const, ids: [], filters: {}, columns: k.columns.map((c) => c.key), split: "one" });
  it("عمودا السابقين حيث فيه سابقٌ وحده، والرقمُ الأكاديميّ وسببُ الخروج لا يخرجان", () => {
    const k = membersExport("أعضاء أدِيب", [...now, old]);
    expect(tableSheets(k, now, all(k))[0].columns.map((c) => c.title)).not.toContain("انتهاء العضوية");
    const [s] = tableSheets(k, [...now, old], all(k));
    expect(s.columns.map((c) => c.title)).toContain("انتهاء العضوية");
    expect(JSON.stringify(s)).not.toMatch(/220011|سرّ|فلان/);
    expect(s.rows[2]).toContain("عضو لجنة الرواة");
  });
  it("التقسيمُ باللجنة لا يُسقط من لا لجنةَ له", () => {
    const k = membersExport("أعضاء أدِيب", now);
    expect(tableSheets(k, now, { ...all(k), split: "committee" }).map((s) => [s.name, s.rows.length])).toEqual([["لجنة التصوير", 1], ["بلا لجنة", 1]]);
  });
});

describe("طلباتُ الفرصة", () => {
  const a = (id: string, p: Partial<AppRow>) => ({ id, name: `اسم ${id}`, phone: "05", periodId: null, status: "accepted", attendance: null, gender: null, certificateSerial: null, adminNote: "سرّ", decisionReason: "سبب", excuseReason: "ظرف", denialReason: "مخالفة", ...p }) as AppRow;
  it("الحضورُ للمقبول وحده، ولا ملاحظةَ ولا سببَ يخرج، وبلا فتراتٍ بلا عمودها", () => {
    const k = opportunityExport({ title: "معرض", flexible: true, periods: [] });
    const [s] = tableSheets(k, [a("1", { attendance: "attended" }), a("2", { status: "rejected" })], { scope: "all", ids: [], filters: {}, columns: k.columns.map((c) => c.key), split: "one" });
    expect(s.columns.map((c) => c.title)).toEqual(["الاسم", "الجوّال", "حال الطلب", "الإنجاز", "الجنس", "رقم الشهادة"]);
    expect(s.rows.map((r) => r.slice(2, 4))).toEqual([["مقبول", "أنجز"], ["لم يُقبل", null]]);
    expect(JSON.stringify(s)).not.toMatch(/سرّ|سبب|ظرف|مخالفة/);
  });
});

describe("سجلُّ التصدير", () => {
  beforeEach(() => insert.mockReset());
  const go = (viewAs?: { realId: string; realName: string }) =>
    issueTableFile({ kind, rows, spec: spec({}), admin: { id: "u1", fullName: "نورة", viewAs }, action: "export_event_reservations", targetType: "activity", targetId: "e1" });
  it("يُسجَّل من صدّر، والمعاينُ يُسجَّل باسمه الحقيقيّ", async () => {
    insert.mockResolvedValue({ error: null });
    expect((await go()).ok).toBe(true);
    expect(insert.mock.calls[0][0]).toMatchObject({ user_id: "u1", action_type: "export_event_reservations", target_id: "e1", details: { count: 3 } });
    await go({ realId: "r1", realName: "سلمان" });
    expect(insert.mock.calls[1][0]).toMatchObject({ user_id: "r1", details: { previewed_as: "u1" } });
  });
  it("تعذّرُ التسجيل يمنع الملفّ", async () => {
    insert.mockResolvedValue({ error: { message: "x" } });
    expect(await go()).toEqual({ ok: false, message: "تعذّر تسجيلُ التصدير، فلم يُجهَّز الملفّ. حاول مرّةً أخرى." });
  });
});
