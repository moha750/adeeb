import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { getCurrentAdmin } from "@/lib/auth";
import { imageKeys, readDoc, type ImageUrls, type ReportDoc } from "@/lib/reports/doc";
import { signReportImages } from "./files";
import {
  buildLog, canSee, canWrite, recipientsOf, seatOptions, shapeRow, viewerFrom,
  type Org, type OrgUnit, type RawReport, type ReportPerson, type ReportRow, type ReportsData, type ReportsViewer,
} from "./rows";
import type { ReportKind, ReportStatus, ReportVerdict } from "./vocab";

export * from "./rows";

/**
 * قارئُ غرفة التقارير — **بمفتاح الخدمة، بمعرّفٍ من الجلسة وحدها** (عُرفُ V2)، ويتبع الهويّةَ المعروضة (`getCurrentAdmin`).
 *
 * **رؤيةُ محمد (٢٠٢٦-١٢-٠٧)**: التقريرُ للوحدة لا لكاتبه، ويذهب إلى مقعدٍ لا إلى شخص. فالقارئُ يُعرف بمقاعده الآن: ما تكتبه وحداتُه
 * (القائدُ ونائبُه معًا)، وما يصل مقعدَه المستلم، و«لي وحدي» لصاحبه، ورئيسُ أدِيب الأرشيفَ كلَّه. والقواعدُ في `rows.ts` (توأمُ
 * `reports_02_vision`): هذا الملفُّ يملأ الهيكلَ من الجداول ويقرأ التقارير، والشاشةُ تُخفي ما لا يُستطاع، والقاعدةُ تردّه إن حوول.
 *
 * **والغرفةُ قبل ترحيلها** (`reports_01_room` و`reports_02_vision` لم يُطبَّقا): الجدولُ أو العمودُ المفقود (`PGRST205`، `42P01`،
 * `42703`) لا يكسر الغرفة، بل يقول `pending` فتُعرض فارغةً بتنبيهٍ يقول ذلك.
 */

/** التقريرُ بمستنده، وروابطُ صوره (قصيرةُ العمر، تُصكّ لمن يراه وحده) */
export type ReportFull = ReportRow & { doc: ReportDoc; images: ImageUrls };

const missing = (e: { code?: string } | null) => !!e && (e.code === "PGRST205" || e.code === "42P01" || e.code === "42703" || e.code === "PGRST204");

type Row = {
  id: string; request_id: string | null; kind: ReportKind; title: string; period: string | null;
  committee_id: number | null; department_id: number | null; unit_name: string; author_id: string | null; author_seat: string | null;
  doc?: unknown; pages: number | null; status: ReportStatus; sent_at: string | null; updated_at: string;
  verdict: ReportVerdict | null; verdict_note: string | null; verdict_at: string | null; last_reminded_at: string | null;
  due_on: string | null; to_seat: string; prepared_by: { id: string; seat: string }[] | null; read_at: string | null; read_by: string | null;
};
type Req = { id: string; due_on: string | null; requested_by: string | null; auto: boolean };

const COLS = "id, request_id, kind, title, period, committee_id, department_id, unit_name, author_id, author_seat, pages, status, sent_at, updated_at, verdict, verdict_note, verdict_at, last_reminded_at, due_on, to_seat, prepared_by, read_at, read_by";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

type Sb = NonNullable<ReturnType<typeof service>>;

/** أدوارُ من يرى سجلَّ التسليم (البند ٨): الرئيسان، وقائدُ الضمان والجودة ومشرفوها */
const LOG_ROLES = new Set(["club_president", "executive_council_president", "qa_committee_leader", "qa_admin_member"]);

/**
 * **الهيكلُ من المقاعد القائمة** — توأمُ `_report_unit_writers` و`_report_seat_holders`: كلُّ لجنةٍ وإدارةٍ وقسمٍ ومن يكتب تقريرَه الآن
 * (القائدُ قبل النائب)، وكلُّ مقعدٍ مستلمٍ ومن يشغله. وقادةُ الإدارات يُعرفون بأدوارهم (دورُ الرئيسة التنفيذيّة بلا لجنةٍ في القاعدة).
 */
async function loadOrg(sb: Sb, me: string) {
  const [roles, committees, departments] = await Promise.all([
    sb.from("user_roles").select("user_id, role_name, committee_id, department_id").eq("is_active", true),
    // `*` لا قائمة: `fallback_leader_role_name` يُقرأ إن كان، فيصحّ الكودُ قبل ترحيل `exec_leader_01_seat` وبعده
    sb.from("committees").select("*"),
    sb.from("departments").select("id, name_ar, is_active"),
  ]);
  const err = roles.error ?? committees.error ?? departments.error;
  if (err) return { error: err.message } as const;
  const units = new Map<string, OrgUnit>();
  const holders = new Map<string, string[]>();
  const hold = (seat: string, id: string) => holders.set(seat, [...new Set([...(holders.get(seat) ?? []), id])]);
  const rs = roles.data ?? [];
  let execKey: string | null = null;
  for (const c of committees.data ?? []) {
    if (!c.is_active || (c.council_id !== "administrative" && c.council_id !== "executive")) continue;
    const key = `c:${c.id}`;
    // من يقودها الآن — توأمُ `unit_leader_role` (`exec_leader_01_seat`، ٢٠٢٦-١٢-٢١): مقعدُ قائدها إن شُغل فيها، وإلّا مقعدُها البديل.
    // فالإدارةُ التنفيذيّة يكتب تقريرَها قائدُها (`A`) إلى الرئيسة التنفيذيّة، فإن خلا مقعدُه كتبته الرئيسةُ (`E`) إلى رئيس أدِيب.
    const ownLead = rs.some((r) => r.role_name === c.leader_role_name && r.committee_id === c.id);
    const leadRole: string = !ownLead && c.fallback_leader_role_name ? c.fallback_leader_role_name : c.leader_role_name;
    const lead = leadRole === "executive_council_president" ? "E" : c.council_id === "administrative" ? "A" : "L";
    if (lead === "E") execKey = key;
    const leaders = rs.filter((r) => r.role_name === leadRole && (r.committee_id === c.id || c.council_id === "administrative"));
    const deputies = c.council_id === "executive" ? rs.filter((r) => r.role_name === "deputy_committee_leader" && r.committee_id === c.id) : [];
    const writers = [...leaders.map((r) => ({ id: r.user_id as string, seat: lead })), ...deputies.map((r) => ({ id: r.user_id as string, seat: "D" }))]
      .filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i);
    units.set(key, { key, name: c.committee_name_ar, lead, writers });
    leaders.forEach((r) => hold(key, r.user_id));
  }
  for (const d of departments.data ?? []) {
    if (d.is_active === false) continue;
    const key = `d:${d.id}`;
    const heads = rs.filter((r) => r.role_name === "department_head" && r.department_id === d.id);
    units.set(key, { key, name: d.name_ar, lead: "H", writers: heads.map((r) => ({ id: r.user_id as string, seat: "H" })) });
    heads.forEach((r) => hold(key, r.user_id));
  }
  for (const r of rs) {
    if (r.role_name === "executive_council_president") hold("ceo", r.user_id);
    if (r.role_name === "club_president") hold("president", r.user_id);
  }
  const logs = rs.some((r) => r.user_id === me && LOG_ROLES.has(r.role_name));
  return { units, holders, execKey, logs } as const;
}

async function people(sb: Sb, ids: string[]) {
  const list = [...new Set(ids.filter(Boolean))];
  if (!list.length) return new Map<string, ReportPerson>();
  const { data } = await sb.from("profiles").select("id, full_name, gender").in("id", list);
  return new Map((data ?? []).map((p) => [p.id as string, { id: p.id as string, name: (p.full_name as string | null)?.trim() || "عضو أدِيب", female: p.gender === "female" }]));
}

const unitKey = (r: { committee_id: number | null; department_id: number | null }) => (r.committee_id ? `c:${r.committee_id}` : `d:${r.department_id}`);

function rawOf(r: Row, req: Req | undefined): RawReport {
  return {
    id: r.id, requestId: r.request_id, auto: !!req?.auto, kind: r.kind, title: r.title, period: r.period ? r.period.slice(0, 7) : null,
    unitKey: unitKey(r), unitName: r.unit_name, authorId: r.author_id, authorSeat: r.author_seat,
    status: r.status, pages: r.pages, sentAt: r.sent_at, updatedAt: r.updated_at,
    dueOn: r.due_on ?? req?.due_on ?? null, extended: !!r.due_on,
    verdict: r.verdict, verdictNote: r.verdict_note, verdictAt: r.verdict_at, remindedAt: r.last_reminded_at,
    toSeat: r.to_seat ?? "ceo", preparedBy: Array.isArray(r.prepared_by) ? r.prepared_by : null, readAt: r.read_at, readBy: r.read_by,
  };
}

/** كلُّ من يُذكر في الغرفة: كاتبو الوحدات وشاغلو المقاعد، ومن فتح التقاريرَ وأعدّها وقرأها */
const idsOf = (units: Map<string, OrgUnit>, holders: Map<string, string[]>, rows: Row[]) => [
  ...[...units.values()].flatMap((u) => u.writers.map((w) => w.id)),
  ...[...holders.values()].flat(),
  ...rows.flatMap((r) => [r.author_id ?? "", r.read_by ?? "", ...(Array.isArray(r.prepared_by) ? r.prepared_by.map((p) => p.id) : [])]),
];

const EMPTY_VIEWER = (id: string, name: string, female: boolean): ReportsViewer =>
  ({ id, name, female, ceo: false, president: false, logs: false, seats: [], units: [] });

async function requests(sb: Sb, ids: string[]) {
  if (!ids.length) return new Map<string, Req>();
  const { data } = await sb.from("report_requests").select("id, due_on, requested_by, auto").in("id", ids);
  return new Map(((data ?? []) as Req[]).map((r) => [r.id, r]));
}

/** ما يُقرأ للقارئ قبل الفرز الدقيق (`canSee`): وحداتُه، وما فتحه، وما يصل مقاعدَه، وللرئيس ما أُرسل كلُّه */
function scopeOf(viewer: ReportsViewer) {
  const cs = viewer.units.filter((u) => u.key.startsWith("c:")).map((u) => u.key.slice(2));
  const ds = viewer.units.filter((u) => u.key.startsWith("d:")).map((u) => u.key.slice(2));
  return [
    `author_id.eq.${viewer.id}`,
    ...(cs.length ? [`committee_id.in.(${cs.join(",")})`] : []),
    ...(ds.length ? [`department_id.in.(${ds.join(",")})`] : []),
    ...(viewer.seats.length ? [`to_seat.in.(${viewer.seats.map((s) => `"${s}"`).join(",")})`] : []),
    ...(viewer.president || viewer.ceo ? ["status.eq.sent"] : []),
  ].join(",");
}

/** **سجلُّ التسليم**: الشهريُّ الآليُّ لآخر ستّة شهور، حالُه وحدها (لا مستندُه) */
async function readLog(sb: Sb, org: Org, now: number) {
  const reqs = await sb.from("report_requests").select("id, due_on, requested_by, auto, period").eq("auto", true).order("period", { ascending: false }).limit(6);
  if (reqs.error || !reqs.data?.length) return buildLog([], org, now);
  const map = new Map(((reqs.data ?? []) as Req[]).map((r) => [r.id, r]));
  const rows = await sb.from("reports").select(COLS).in("request_id", [...map.keys()]);
  return buildLog(((rows.data ?? []) as Row[]).map((r) => rawOf(r, map.get(r.request_id ?? ""))), org, now);
}

export async function getReports(now: number): Promise<ReportsData> {
  const admin = await getCurrentAdmin();
  const sb = service();
  const viewer0 = EMPTY_VIEWER(admin?.id ?? "", admin?.fullName ?? "", admin?.gender === "female");
  const blank = { viewer: viewer0, reports: [], recipients: [], seats: [], log: null, pending: false };
  if (!admin) return { ...blank, error: "جلستك غير صالحة." };
  if (!sb) return { ...blank, error: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const o = await loadOrg(sb, admin.id);
  if ("error" in o) return { ...blank, error: o.error ?? "تعذّر جلب المقاعد." };
  const org0: Org = { units: o.units, holders: o.holders, execKey: o.execKey, people: new Map() };
  const me = { id: admin.id, name: viewer0.name, female: viewer0.female };
  const rows = await sb.from("reports").select(COLS).or(scopeOf(viewerFrom(org0, me, o.logs))).order("updated_at", { ascending: false }).limit(500);
  if (missing(rows.error)) {
    const org = { ...org0, people: await people(sb, idsOf(o.units, o.holders, [])) };
    return { ...blank, viewer: viewerFrom(org, me, false), pending: true, error: null };
  }
  if (rows.error) return { ...blank, error: rows.error.message };
  const list = (rows.data ?? []) as Row[];
  const reqMap = await requests(sb, list.map((r) => r.request_id).filter((x): x is string => !!x));
  const org: Org = { ...org0, people: await people(sb, idsOf(o.units, o.holders, list)) };
  const viewer = viewerFrom(org, me, o.logs);
  const raws = list.map((r) => rawOf(r, r.request_id ? reqMap.get(r.request_id) : undefined)).filter((r) => canSee(r, viewer, org));

  return {
    viewer,
    reports: raws.map((r) => shapeRow(r, viewer, org, now)),
    recipients: viewer.ceo ? recipientsOf(org, admin.id) : [],
    seats: viewer.units.length ? seatOptions(org) : [],
    log: viewer.logs ? await readLog(sb, org, now) : null,
    error: null,
    pending: false,
  };
}

/** تقريرٌ واحدٌ بمستنده، لمن يراه وحده (`canSee`) — أو لا شيء */
export async function getReport(id: string, now: number): Promise<{ report: ReportFull | null; viewer: ReportsViewer; seats: ReportsData["seats"]; error: string | null; pending: boolean }> {
  const admin = await getCurrentAdmin();
  const sb = service();
  const viewer0 = EMPTY_VIEWER(admin?.id ?? "", admin?.fullName ?? "", admin?.gender === "female");
  const none = { report: null, viewer: viewer0, seats: [] };
  if (!admin) return { ...none, error: "جلستك غير صالحة.", pending: false };
  if (!sb) return { ...none, error: "إعداد الخادم ناقص (مفتاح الخدمة).", pending: false };
  const o = await loadOrg(sb, admin.id);
  if ("error" in o) return { ...none, error: o.error ?? "تعذّر جلب المقاعد.", pending: false };
  const me = { id: admin.id, name: viewer0.name, female: viewer0.female };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ...none, error: null, pending: false };

  const row = await sb.from("reports").select(`${COLS}, doc`).eq("id", id).maybeSingle();
  if (missing(row.error)) return { ...none, error: null, pending: true };
  if (row.error) return { ...none, error: row.error.message, pending: false };
  const r = row.data as Row | null;
  const org: Org = { units: o.units, holders: o.holders, execKey: o.execKey, people: await people(sb, idsOf(o.units, o.holders, r ? [r] : [])) };
  const viewer = viewerFrom(org, me, o.logs);
  const seats = viewer.units.length ? seatOptions(org) : [];
  if (!r) return { report: null, viewer, seats, error: null, pending: false };
  const req = r.request_id ? (await requests(sb, [r.request_id])).get(r.request_id) : undefined;
  const raw = rawOf(r, req);
  if (!canSee(raw, viewer, org)) return { report: null, viewer, seats, error: null, pending: false };

  const doc = readDoc(r.doc);
  // الروابطُ بعد أن ثبت أنّه يراه، ولما في مستنده وحده (والقاعدةُ لا تحفظ صورةً إلّا من مجلّد حافظها)
  const images = await signReportImages(imageKeys(doc));
  return { report: { ...shapeRow(raw, viewer, org, now), doc, images }, viewer, seats, error: null, pending: false };
}

/**
 * **صورُ كاتبٍ في التقارير** — لطلب الرفع وللحفظ (`actions.ts`): هل يكتب تقريرًا جديدًا (له وحدة)، وحالُ كلّ تقريرٍ يكتب فيه أو كتب فيه
 * يومًا، ومساراتُ صوره، وهل يكتب فيه الآن. **و«كتب فيه يومًا» من `writers`** (`reports_02_vision`): نائبٌ ترك مقعدَه وصورُه في تقرير
 * لجنته القديمة لا يكنسها كانسُه حين يرفع في لجنته الجديدة. ولا شيءَ إن تعذّر (أو لم تُرحَّل الغرفة).
 */
export async function writerImages(me: string): Promise<{ canWrite: boolean; reports: Map<string, { status: ReportStatus; keys: string[]; writable: boolean }> } | null> {
  const sb = service();
  if (!sb) return null;
  const o = await loadOrg(sb, me);
  if ("error" in o) return null;
  const org: Org = { units: o.units, holders: o.holders, execKey: o.execKey, people: new Map() };
  const viewer = viewerFrom(org, { id: me, name: "", female: false }, false);
  const cs = viewer.units.filter((u) => u.key.startsWith("c:")).map((u) => u.key.slice(2));
  const ds = viewer.units.filter((u) => u.key.startsWith("d:")).map((u) => u.key.slice(2));
  const ors = [`author_id.eq.${me}`, `writers.cs.{${me}}`, ...(cs.length ? [`committee_id.in.(${cs.join(",")})`] : []), ...(ds.length ? [`department_id.in.(${ds.join(",")})`] : [])];
  const rows = await sb.from("reports").select(`${COLS}, doc`).or(ors.join(","));
  if (rows.error) return null;
  const reports = new Map(((rows.data ?? []) as Row[]).map((r) => [r.id, {
    status: r.status, keys: imageKeys(readDoc(r.doc)),
    writable: r.status !== "sent" && !r.verdict && canWrite(rawOf(r, undefined), viewer, org),
  }]));
  return { canWrite: viewer.units.length > 0, reports };
}

