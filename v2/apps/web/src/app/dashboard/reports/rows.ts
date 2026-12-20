// **قواعدُ غرفة التقارير بلا قاعدة** (رؤيةُ محمد ٢٠٢٦-١٢-٠٧): من يرى التقرير، ومن يكتب فيه، ومن يحكم عليه، ومن أعدّه، ولمن يذهب، وحالُه
// في سجلّ التسليم. **مصدرٌ واحدٌ للخادم والمعاينة**: `data.ts` يملؤه من الجداول، و`demo.ts` من ذاكرته، فلا تفترق المعاينةُ عن الحقيقة.
// وكلُّ قاعدةٍ هنا توأمُ دالّةٍ في `reports_02_vision` (اسمُها بجانبها): القاعدةُ تحكم، وهذا ما تعرضه الشاشة.
// ملفٌّ بلا إطار: يقرؤه الخادمُ، ويستورد المتصفّحُ أنواعَه وحدها.
import { rankFor } from "@/lib/positionLabel";
import {
  SELF_LABEL, SELF_SEAT, dayMonth, preparedLine, riyadhDay, seatTitle, type LogState, type ReportKind, type ReportStatus, type ReportVerdict,
} from "./vocab";

export type ReportPerson = { id: string; name: string; female: boolean };
/** من أعدّه: شخصٌ ورمزُ مقعده في وحدته (`L` `A` `E` `H` `D`) */
export type ReportPreparer = ReportPerson & { seat: string };

/** وحدةٌ يكتب القارئُ تقريرَها: مفتاحُها (`c:12` لجنةٌ أو إدارة، `d:3` قسم)، واسمُها، ومقعدُه فيها، ومن يكتبها معه الآن */
export type ReportUnit = { key: string; name: string; seat: string; writers: ReportPreparer[] };

/** مقعدٌ يُرسَل إليه ما لم يُطلب («إلى»): مفتاحُه (`ceo`، `president`، `c:5`، `d:2`) واسمُه بجنس شاغله الآن، ومجموعتُه في القائمة */
export type ReportSeatOption = { key: string; label: string; group: string };

/** تقريرٌ كما تعرضه القائمةُ ورأسُ صفحته */
export type ReportRow = {
  id: string;
  requestId: string | null;
  /** الشهريُّ الذي فُتح وحده يوم ٢٥ (`open_monthly_reports`) */
  auto: boolean;
  kind: ReportKind;
  title: string;
  /** «2026-11» أو لا فترة */
  period: string | null;
  unitKey: string;
  unitName: string;
  /** أوّلُ من أعدّه (القائدُ، أو النائبُ إن خلا مقعدُه): منه جنسُ «أُعفيت» و«ذكّرها» */
  author: ReportPerson;
  /** مقعدُ أوّل من أعدّه بجنسه: «قائد لجنة التصوير» */
  authorSeat: string;
  /** من أعدّه: ساعةَ الإرسال لما أُرسل (`prepared_by`)، وشاغلو مقاعد الوحدة الآن لما لم يُرسَل */
  preparers: ReportPreparer[];
  /** «بإعداد قائدة لجنة الفعاليات شيماء… ونائبها ريان…» */
  prepared: string;
  /** القارئُ ممّن أعدّه: كرتُه يقول «بإعدادك» */
  byMe: boolean;
  /** المقعدُ المستلم (`to_seat`) واسمُه بجنس شاغله الآن */
  toSeat: string;
  toLabel: string;
  toFemale: boolean;
  /** القارئُ يشغل المقعدَ المستلم */
  toMe: boolean;
  /** يختار القارئُ «لي وحدي» له: من فتحه وحده، ما لم يُطلب */
  canPrivate: boolean;
  /** إيصالُ القراءة لما لم يُطلب: «قرأته الرئيسة التنفيذية، 8 ديسمبر» */
  readAt: string | null;
  readLine: string | null;
  status: ReportStatus;
  pages: number | null;
  sentAt: string | null;
  updatedAt: string;
  /** موعدُه (`yyyy-mm-dd`): الممدَّدُ له وحده إن مُدّد (`reports.due_on`)، وإلّا موعدُ الطلب */
  dueOn: string | null;
  /** مُدّد موعدُه («مدّد الموعد»): `dueOn` موعدُه الجديد */
  extended: boolean;
  /** «بطلب الرئيسة التنفيذية»، أو للشهريّ الآليّ «إلى الرئيسة التنفيذية» */
  requestedBy: string | null;
  /** المقعدُ الذي يحكم عليه بجنس شاغله («الرئيسة التنفيذية»، «رئيس أدِيب») — لما طُلب وحده */
  asker: string | null;
  verdict: ReportVerdict | null;
  verdictNote: string | null;
  verdictAt: string | null;
  /** فات موعدُه ولم يُرسَل ولم يُحكم عليه */
  overdue: boolean;
  /** أُرسل بعد يوم موعده */
  late: boolean;
  /** كم يومًا مضى على موعده ولم يُرسَل (صفرٌ لما لم يفت موعدُه أو أُرسل) — ولو حُكم عليه */
  lateDays: number;
  /** للقارئ: يذكّر من يكتبه (شاغلُ المقعد المستلم، على مطلوبٍ لم يُرسَل ولم يُحكم عليه) */
  canRemind: boolean;
  /** للقارئ: يمدّد موعدَه (على ما يذكّر به نفسِه) */
  canExtend: boolean;
  /** ذُكّر اليومَ بيوم الرياض: لا تذكيرَ ثانٍ حتى الغد (تفرضه القاعدة) */
  remindedToday: boolean;
  /** للقارئ: يكتب فيه (شاغلُ مقعدٍ في وحدته، أو صاحبُ «لي وحدي»)، فيصمّمه ويرسله ما لم يُرسَل */
  mine: boolean;
  /** للقارئ: يحكم عليه (شاغلُ المقعد المستلم على ما طُلب، لا على ما تكتبه وحدتُه) */
  canJudge: boolean;
};

/**
 * القارئ: `ceo` و`president` مقعدا الرئاسة (يطلب الأوّلُ ويحكم كلٌّ على ما وصله)، و`seats` كلُّ مقعدٍ مستلمٍ يشغله، و`units` وحداتُ
 * ما يكتب، و`logs` يرى سجلَّ التسليم (الرئيسان، وقائدُ الضمان والجودة ومشرفوها).
 */
export type ReportsViewer = {
  id: string; name: string; female: boolean; ceo: boolean; president: boolean; logs: boolean; seats: string[]; units: ReportUnit[];
};

/** من تطلب منهم الرئيسةُ التقرير بيدها: أوّلُ من يكتب كلَّ وحدة (القائدُ، أو النائبُ إن خلا مقعدُه) */
export type ReportRecipient = { id: string; name: string; seat: string; group: string };

/** خانةٌ في سجلّ التسليم: حالُ الشهريّ، وأيّامُ تأخّره، وتقريرُه */
export type ReportLogCell = { state: LogState; lateDays: number; id: string };
/** **سجلُّ التسليم** (البند ٨): الوحداتُ سطور، والشهورُ أعمدة (`yyyy-mm` من الأقدم) */
export type ReportLog = { months: string[]; units: { key: string; name: string; cells: Record<string, ReportLogCell> }[] };

export type ReportsData = {
  viewer: ReportsViewer;
  reports: ReportRow[];
  recipients: ReportRecipient[];
  /** مقاعدُ «إلى» لما لم يُطلب (بلا «لي وحدي»: يضيفه المحرّرُ لمن يحقّ له) */
  seats: ReportSeatOption[];
  log: ReportLog | null;
  error: string | null;
  /** جداولُ الغرفة لم تُرحَّل بعد */
  pending: boolean;
};

/* ── الهيكل: الوحداتُ ومن يكتبها، والمقاعدُ ومن يشغلها ── */

/** رمزُ رأس الوحدة: `E` الإدارةُ التنفيذيّة، و`A` إدارة، و`L` لجنة، و`H` قسم */
export type OrgUnit = { key: string; name: string; lead: string; writers: { id: string; seat: string }[] };
/** `holders`: شاغلو كلّ مقعدٍ مستلم (`ceo`، `president`، `c:<id>`، `d:<id>`) — توأمُ `_report_seat_holders` */
export type Org = { units: Map<string, OrgUnit>; holders: Map<string, string[]>; people: Map<string, ReportPerson>; execKey: string | null };

/** ترتيبُ الوحدات في القوائم والسجلّ: الإدارةُ التنفيذيّة، ثمّ الإدارات، ثمّ اللجان، ثمّ الأقسام */
const LEAD_ORDER: Record<string, number> = { E: 0, A: 1, L: 2, H: 3 };
export const unitOrder = (a: OrgUnit, b: OrgUnit) => (LEAD_ORDER[a.lead] ?? 9) - (LEAD_ORDER[b.lead] ?? 9) || a.name.localeCompare(b.name, "ar");

const person = (org: Org, id: string | null | undefined): ReportPerson =>
  (id ? org.people.get(id) : undefined) ?? { id: id ?? "", name: "عضو أدِيب", female: false };

/** شاغلُ المقعد امرأة؟ (أوّلُ شاغليه؛ والخالي مذكّر) */
export const holderFemale = (org: Org, seat: string) => !!org.people.get(org.holders.get(seat)?.[0] ?? "")?.female;

/** **المقعدُ باسمه وجنسه** — توأمُ `_report_seat_title`: «الرئيسة التنفيذية»، «رئيس أدِيب»، «قائدة لجنة الفعاليات»، «لي وحدي» */
export function seatLabel(org: Org, seat: string, female = holderFemale(org, seat)): string {
  if (seat === SELF_SEAT) return SELF_LABEL;
  const g = female ? "female" : "male";
  if (seat === "ceo") return rankFor("الرئيس التنفيذي", g);
  if (seat === "president") return rankFor("رئيس أدِيب", g);
  const u = org.units.get(seat);
  return u ? seatTitle(u.lead, u.name, female) : seat;
}

/** مقاعدُ «إلى» كلُّها بأسماء شاغليها الآن — والإدارةُ التنفيذيّة مقعدُها `ceo` لا رقمُها */
export function seatOptions(org: Org): ReportSeatOption[] {
  const units = [...org.units.values()].filter((u) => u.key !== org.execKey).sort(unitOrder);
  const group: Record<string, string> = { A: "الإدارات", L: "قادة اللجان", H: "منسّقو الأقسام" };
  return [
    { key: "ceo", label: seatLabel(org, "ceo"), group: "الرئاسة" },
    { key: "president", label: seatLabel(org, "president"), group: "الرئاسة" },
    ...units.map((u) => ({ key: u.key, label: seatLabel(org, u.key), group: group[u.lead] ?? "قادة اللجان" })),
  ];
}

/** القارئُ من الهيكل: مقاعدُه المستلمة ووحداتُه */
export function viewerFrom(org: Org, me: ReportPerson, logs: boolean): ReportsViewer {
  const seats = [...org.holders].filter(([, ids]) => ids.includes(me.id)).map(([k]) => k);
  const units = [...org.units.values()].sort(unitOrder).flatMap((u) => {
    const w = u.writers.find((x) => x.id === me.id);
    return w ? [{ key: u.key, name: u.name, seat: w.seat, writers: u.writers.map((x) => ({ ...person(org, x.id), seat: x.seat })) }] : [];
  });
  return { ...me, ceo: seats.includes("ceo"), president: seats.includes("president"), logs, seats, units };
}

/** من يرسل إليهم الطلبَ بيده: أوّلُ كاتبٍ في كلّ وحدةٍ سوى وحدته */
export function recipientsOf(org: Org, me: string): ReportRecipient[] {
  const group: Record<string, string> = { A: "الإدارات", L: "قادة اللجان", H: "منسّقو الأقسام" };
  return [...org.units.values()].filter((u) => u.key !== org.execKey).sort(unitOrder).flatMap((u) => {
    const w = u.writers[0];
    if (!w || w.id === me) return [];
    const p = person(org, w.id);
    return [{ id: p.id, name: p.name, seat: seatTitle(w.seat, u.name, p.female), group: group[u.lead] ?? "قادة اللجان" }];
  });
}

/* ── التقرير الخام: ما في الجدول بعد قراءته، أو ما في ذاكرة المعاينة ── */

export type RawReport = {
  id: string; requestId: string | null; auto: boolean; kind: ReportKind; title: string; period: string | null;
  unitKey: string; unitName: string; authorId: string | null; authorSeat: string | null;
  status: ReportStatus; pages: number | null; sentAt: string | null; updatedAt: string;
  /** موعدُه الفعليّ: الممدَّدُ له أو موعدُ الطلب */
  dueOn: string | null; extended: boolean;
  verdict: ReportVerdict | null; verdictNote: string | null; verdictAt: string | null; remindedAt: string | null;
  toSeat: string; preparedBy: { id: string; seat: string }[] | null; readAt: string | null; readBy: string | null;
};

/** **الأرشيف**: ما أُرسل ولم يُطلب، أو طُلب وحُكم عليه «سُلّمت» — ما يقرؤه رئيسُ أدِيب، وخانةُ «الأرشيف» في الغرفة */
export const archived = (r: { status: ReportStatus; requestId: string | null; verdict: ReportVerdict | null }) =>
  r.status === "sent" && (!r.requestId || r.verdict === "delivered");

/** يكتب في وحدته الآن، أو فتحه — توأمُ `_report_writes_unit`: من كان كذلك لا يحكم عليه */
export const writesUnit = (r: RawReport, v: ReportsViewer, org: Org) =>
  r.authorId === v.id || !!org.units.get(r.unitKey)?.writers.some((w) => w.id === v.id);

/** يكتب فيه — توأمُ `_report_can_write`: «لي وحدي» لصاحبه، وغيرُه لشاغلي مقاعد وحدته الآن (القائدُ ونائبُه معًا) */
export const canWrite = (r: RawReport, v: ReportsViewer, org: Org) =>
  r.toSeat === SELF_SEAT ? r.authorId === v.id : !!org.units.get(r.unitKey)?.writers.some((w) => w.id === v.id);

/**
 * **من يرى التقرير** (البندان ١ و٧): «لي وحدي» صاحبُه وحده؛ وشاغلو مقاعد وحدته الآن كلَّ تقاريرها (فالأرشيفُ للوحدة يرثه من يخلفهم)؛
 * وشاغلُ المقعد المستلم ما طُلب بكلّ حالاته (يذكّر ويمدّد ويحكم) وما لم يُطلب بعد إرساله؛ والرئيسان الأرشيفَ كلَّه (محمد ٢٠٢٦-١٢-٠٧).
 */
export function canSee(r: RawReport, v: ReportsViewer, org: Org): boolean {
  if (r.toSeat === SELF_SEAT) return r.authorId === v.id;
  if (writesUnit(r, v, org)) return true;
  if (v.seats.includes(r.toSeat)) return r.requestId ? true : r.status === "sent";
  // **والرئيسان يقرآن الأرشيفَ كلَّه** (قاعدةُ محمد ٢٠٢٦-١١-٢٤: «الرئيسان لهما السلطةُ العليا في كلّ شيء»)، ومنه ما بين قائدَين
  return (v.president || v.ceo) && archived(r);
}

/** من أعدّه: المحفوظُ ساعةَ الإرسال، أو شاغلو مقاعد الوحدة الآن، أو صاحبُ «لي وحدي» — القائدُ قبل النائب */
function preparersOf(r: RawReport, org: Org): ReportPreparer[] {
  const list = r.preparedBy ?? (r.toSeat === SELF_SEAT
    ? (r.authorId ? [{ id: r.authorId, seat: r.authorSeat ?? "L" }] : [])
    : org.units.get(r.unitKey)?.writers ?? []);
  return list.map((x) => ({ ...person(org, x.id), seat: x.seat })).sort((a, b) => Number(a.seat === "D") - Number(b.seat === "D"));
}

/** يومُ الإرسال بتوقيت الرياض بعد يوم الموعد؟ */
export function deriveTiming(r: { status: ReportStatus; dueOn: string | null; sentAt: string | null; verdict: ReportVerdict | null; remindedAt?: string | null }, now: number) {
  const today = riyadhDay(now);
  const overdue = r.status !== "sent" && !r.verdict && !!r.dueOn && r.dueOn < today;
  const late = !!r.sentAt && !!r.dueOn && riyadhDay(+new Date(r.sentAt)) > r.dueOn;
  // الفرقُ بين يومين من أعمدة `date` بالظهر غرينتش، فلا يميل بساعةٍ صيفيّة ولا بمنطقة
  const lateDays = r.status !== "sent" && r.dueOn && r.dueOn < today ? daysBetween(r.dueOn, today) : 0;
  const remindedToday = !!r.remindedAt && riyadhDay(+new Date(r.remindedAt)) === today;
  return { overdue, late, lateDays, remindedToday };
}

/** أيّامٌ بين يومين (`yyyy-mm-dd`)، بالظهر غرينتش */
export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

export function shapeRow(r: RawReport, v: ReportsViewer, org: Org, now: number): ReportRow {
  const preparers = preparersOf(r, org);
  const unitName = r.unitName;
  const lead = preparers[0] ?? { ...person(org, r.authorId), seat: r.authorSeat ?? org.units.get(r.unitKey)?.lead ?? "L" };
  const toFemale = holderFemale(org, r.toSeat);
  const toLabel = seatLabel(org, r.toSeat, toFemale);
  const toMe = v.seats.includes(r.toSeat);
  const writes = writesUnit(r, v, org);
  const reader = r.readBy ? org.people.get(r.readBy) : undefined;
  const asked = !!r.requestId && toMe && !writes;
  const open = r.status !== "sent" && !r.verdict;
  return {
    id: r.id, requestId: r.requestId, auto: r.auto, kind: r.kind, title: r.title, period: r.period,
    unitKey: r.unitKey, unitName,
    author: { id: lead.id, name: lead.name, female: lead.female },
    authorSeat: seatTitle(lead.seat, unitName, lead.female),
    preparers,
    prepared: preparers.length ? preparedLine(preparers, unitName) : `بإعداد ${unitName}`,
    byMe: preparers.some((p) => p.id === v.id),
    toSeat: r.toSeat, toLabel, toFemale, toMe,
    canPrivate: !r.requestId && (!r.authorId || r.authorId === v.id),
    readAt: r.readAt,
    // «قرأته» بجنس من قرأه هو، لا بجنس شاغل المقعد اليوم
    readLine: r.readAt ? `قرأته ${seatLabel(org, r.toSeat, reader?.female ?? toFemale)}، ${dayMonth(r.readAt)}` : null,
    status: r.status, pages: r.pages, sentAt: r.sentAt, updatedAt: r.updatedAt,
    dueOn: r.dueOn, extended: r.extended,
    requestedBy: r.requestId ? (r.auto ? `إلى ${toLabel}` : `بطلب ${toLabel}`) : null,
    asker: r.requestId ? toLabel : null,
    verdict: r.verdict, verdictNote: r.verdictNote, verdictAt: r.verdictAt,
    ...deriveTiming(r, now),
    mine: canWrite(r, v, org),
    canJudge: asked,
    canRemind: asked && open,
    canExtend: asked && open,
  };
}

/* ── سجلُّ التسليم (البند ٨) ── */

/** حالُ شهريٍّ واحد: الإعفاءُ وعدمُ التسليم حكمان، ثمّ يومُ إرساله من موعده، وما لم يصل بعد موعده «لم يُسلَّم» */
export function logCell(r: RawReport, now: number): ReportLogCell {
  const today = riyadhDay(now);
  if (r.verdict === "exempt") return { state: "exempt", lateDays: 0, id: r.id };
  if (r.verdict === "missed") return { state: "missed", lateDays: 0, id: r.id };
  if (r.sentAt) {
    const late = r.dueOn ? daysBetween(r.dueOn, riyadhDay(+new Date(r.sentAt))) : 0;
    return late > 0 ? { state: "late", lateDays: late, id: r.id } : { state: "ontime", lateDays: 0, id: r.id };
  }
  if (r.dueOn && r.dueOn < today) return { state: "missed", lateDays: 0, id: r.id };
  return { state: "open", lateDays: 0, id: r.id };
}

/** الشهريُّ الآليُّ وحده (ما يُفتح يوم ٢٥)، لآخر ستّة شهور فُتح فيها، والوحداتُ بترتيب الهيكل ثمّ ما زال منه */
export function buildLog(raws: RawReport[], org: Org, now: number): ReportLog {
  const monthly = raws.filter((r) => r.auto && r.period);
  const months = [...new Set(monthly.map((r) => r.period!))].sort().slice(-6);
  const rows = new Map<string, { key: string; name: string; cells: Record<string, ReportLogCell> }>();
  for (const r of monthly) {
    if (!months.includes(r.period!)) continue;
    const row = rows.get(r.unitKey) ?? { key: r.unitKey, name: r.unitName, cells: {} };
    row.cells[r.period!] = logCell(r, now);
    rows.set(r.unitKey, row);
  }
  const rank = (k: string) => {
    const u = org.units.get(k);
    return u ? [...org.units.values()].sort(unitOrder).indexOf(u) : 999;
  };
  return { months, units: [...rows.values()].sort((a, b) => rank(a.key) - rank(b.key) || a.name.localeCompare(b.name, "ar")) };
}
