// يُستورَد من مكوّنات خادمية فقط (page.tsx). المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { ROLE_ORDER } from "@/lib/roleOrder";
import { seatScope, type SeatScope } from "@/lib/preview-seat";
import { seatName } from "@/lib/positionLabel";
import type { Dept, PermEvent, Seat } from "./scopes";
import { PERMS, SEAT_LABEL, SEAT_RANGE } from "./vocab";

/**
 * **مقعدٌ لا شخص**: قائمةٌ بلا إسنادٍ يُقرأ منه، فتُسمّى المقاعد بوحدتها الملازمة —
 * وبها وحدها يفترق «قائد إدارة الموارد البشرية» عن «قائد» اللجنة، وكلاهما رتبتُه «قائد».
 */
function titler(committees: { id: number; committee_name_ar: string }[]) {
  const home = new Map(committees.map((c) => [c.id, c.committee_name_ar]));
  return (r: { role_name: string; role_name_ar: string | null; home_committee_id: number | null }) =>
    seatName(r.role_name_ar ?? r.role_name, r.home_committee_id != null ? home.get(r.home_committee_id) ?? null : null);
}

export type PermMap = {
  seats: Seat[];
  depts: Dept[];
  /** لكلّ صلاحيةٍ حاملوها بنطاقهم (`committee_leader@c4`) */
  grants: Record<string, string[]>;
  log: PermEvent[];
  error: string | null;
};

/** الغرفةُ تكتب «لجنة» و«قسم» بنفسها في مواضعَ وتتركهما في أخرى، فالاسمُ يصلها مجرّدًا */
const bare = (name: string) => name.replace(/^(لجنة|قسم)\s+/, "");

const LOG_LIMIT = 200;

/**
 * من يحمل ماذا وفي أيّ نطاق، ومعه سجلُّ ما تغيّر: خادميّ بمفتاح الخدمة، خلف حارس الصفحة. والصلاحياتُ من `vocab.ts` لا من الجدول:
 * ما فيه ولا أثرَ له في الموقع لا يُعرَض، فتبديلُه يكتب صفًّا ولا يغيّر شيئًا يراه أحد.
 */
export async function getPermissionMap(): Promise<PermMap> {
  const empty = { seats: [], depts: [], grants: {}, log: [] };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) {
    return { ...empty, error: "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم." };
  }
  const sb = createAdeebServiceClient(url, key);

  const [rRes, pRes, rpRes, cRes, dRes, lRes] = await Promise.all([
    sb.from("roles").select("role_name, role_name_ar, home_committee_id"),
    sb.from("permissions").select("id, permission_key").in("permission_key", PERMS.map((p) => p.key)),
    sb.from("role_permissions").select("role_name, permission_id, committee_id, department_id"),
    sb.from("committees").select("id, committee_name_ar, department_id, is_active").order("id"),
    sb.from("departments").select("id, name_ar, is_active").order("display_order").order("id"),
    sb.from("permission_changes").select("id, changed_at, permission_key, added, removed, profiles(full_name)").order("changed_at", { ascending: false }).order("id", { ascending: false }).limit(LOG_LIMIT),
  ]);
  const err = rRes.error || pRes.error || rpRes.error || cRes.error || dRes.error || lRes.error;
  if (err) return { ...empty, error: err.message };

  const title = titler(cRes.data ?? []);
  const order = Object.keys(SEAT_LABEL);
  const rank = (name: string) => { const i = order.indexOf(name); return i === -1 ? order.length : i; };
  const seats: Seat[] = (rRes.data ?? [])
    .map((r) => ({ id: r.role_name as string, label: SEAT_LABEL[r.role_name] ?? title(r), ranged: SEAT_RANGE[r.role_name] }))
    .sort((a, b) => rank(a.id) - rank(b.id));

  // المنحةُ على وحدةٍ أُغلقت تبقى معروضةً باسمها حتى تُسحب، فالوحدةُ المغلقة تظهر ما دام لها منحة
  const used = new Set((rpRes.data ?? []).flatMap((x) => [x.committee_id ? `c${x.committee_id}` : "", x.department_id ? `d${x.department_id}` : ""]));
  const depts: Dept[] = (dRes.data ?? [])
    .map((d) => ({
      id: `d${d.id}`, name: bare(d.name_ar as string), live: d.is_active !== false,
      committees: (cRes.data ?? []).filter((c) => c.department_id === d.id && (c.is_active || used.has(`c${c.id}`))).map((c) => ({ id: `c${c.id}`, name: bare(c.committee_name_ar as string) })),
    }))
    .filter((d) => d.live || used.has(d.id) || d.committees.length)
    .map(({ id, name, committees }) => ({ id, name, committees }));

  const keyOf = new Map((pRes.data ?? []).map((p) => [p.id as number, p.permission_key as string]));
  const grants: Record<string, string[]> = Object.fromEntries(PERMS.map((p) => [p.key, []]));
  for (const x of rpRes.data ?? []) {
    const k = keyOf.get(x.permission_id as number);
    if (k) grants[k].push(`${x.role_name}${x.committee_id ? `@c${x.committee_id}` : x.department_id ? `@d${x.department_id}` : ""}`);
  }

  const nameOf = new Map(PERMS.map((p) => [p.key, p.name]));
  const log: PermEvent[] = (lRes.data ?? []).map((e) => ({
    id: String(e.id), at: e.changed_at as string, perm: nameOf.get(e.permission_key as string) ?? (e.permission_key as string),
    add: (e.added as string[]) ?? [], cut: (e.removed as string[]) ?? [],
    by: (e.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "حساب محذوف",
  }));

  return { seats, depts, grants, log, error: null };
}

/** عضوٌ قائمٌ في منصبه — هدفٌ صالح للمعاينة. */
export type ViewAsTarget = { id: string; name: string; roleAr: string };

/**
 * أهداف المعاينة — كلّ عضوٍ **نشطٍ** يشغل منصبًا، مُجمَّعًا بمنصبه.
 *
 * الهدف شخصٌ لا منصب — عمدًا: نطاق نصف التبويبات هويّةٌ لا قدرة (قائد الموارد يوزّع
 * وحدته هو)، فمعاينةُ «المنصب» مجرّدًا لا معنى لها. والمنصب هنا مجموعةٌ للعرض ليعرف
 * المُعاين بعينَي من ينظر.
 */
export async function getViewAsTargets(): Promise<ViewAsTarget[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return [];
  const sb = createAdeebServiceClient(url, key);

  const [rRes, urRes, pRes, cRes] = await Promise.all([
    sb.from("roles").select("role_name, role_name_ar, home_committee_id"),
    // الأصيلُ وحده (حيًّا أو مجمَّدًا): التكليفُ فوقه لا يُعدّ موضعَه (20261010)
    sb.from("user_roles").select("user_id, role_name").or("and(is_active.eq.true,is_acting.eq.false),frozen_by.not.is.null"),
    sb.from("members").select("id, full_name").eq("account_status", "active"),
    sb.from("committees").select("id, committee_name_ar"),
  ]);
  if (rRes.error || urRes.error || pRes.error || cRes.error) return [];

  const title = titler(cRes.data ?? []);
  // خريطةٌ واحدة بالاسم — كانت خريطتين بالرقم (رقم←عربيّ ورقم←اسم) لأنّ الصفّ يحمل الرقم.
  const roleAr = new Map((rRes.data ?? []).map((r) => [r.role_name as string, title(r)]));
  const name = new Map((pRes.data ?? []).map((p) => [p.id as string, (p.full_name as string) ?? "عضو"]));

  // العضو الواحد قد يحمل صفوفًا كثيرة (المشرف الإداريّ صفٌّ لكلّ لجنة) — يُعرَض مرّةً بأعلى مناصبه
  const rank = (n: string | undefined) => { const i = ROLE_ORDER.indexOf(n ?? ""); return i === -1 ? ROLE_ORDER.length : i; };
  const best = new Map<string, string>();
  for (const ur of urRes.data ?? []) {
    const uid = ur.user_id as string;
    const rn = ur.role_name as string;
    if (!name.has(uid)) continue; // غير نشطٍ — لا يُعايَن
    const cur = best.get(uid);
    if (cur === undefined || rank(rn) < rank(cur)) best.set(uid, rn);
  }

  const members = [...best.entries()]
    .map(([id, rn]) => ({ id, name: name.get(id)!, roleAr: roleAr.get(rn) ?? "بلا منصب", rank: rank(rn) }))
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, "ar"))
    .map(({ id, name: n, roleAr: r }) => ({ id, name: n, roleAr: r }));

  /**
   * **ومن لا منصبَ له: المتطوّعُ وصديقُ أدِيب** (٢٠٢٦-١٠-١٣) — صارت لهما بوّابةٌ بإطارٍ خفيف
   * وغرفٍ خاصّة، فلا تُعرَف كما يراها صاحبُها إلّا بعينه. مجموعتان في آخر القائمة، بعد المناصب.
   */
  const [vRes, fRes] = await Promise.all([
    sb.from("volunteers").select("user_id").eq("status", "active"),
    sb.from("profiles").select("id, full_name").is("deletion_requested_at", null).is("deleted_at", null),
  ]);
  if (vRes.error || fRes.error) return members;
  const vol = new Set((vRes.data ?? []).map((v) => v.user_id as string));
  const byName = (a: ViewAsTarget, b: ViewAsTarget) => a.name.localeCompare(b.name, "ar");
  const rest = (fRes.data ?? [])
    .filter((p) => !name.has(p.id as string) && (p.full_name as string | null)?.trim())
    .map((p) => ({ id: p.id as string, name: p.full_name as string, roleAr: vol.has(p.id as string) ? "متطوّع أدِيب" : "صديق أدِيب" }));
  return [
    ...members,
    ...rest.filter((t) => t.roleAr === "متطوّع أدِيب").sort(byName),
    ...rest.filter((t) => t.roleAr === "صديق أدِيب").sort(byName),
  ];
}

/** منصبٌ بلا شاغل — يُعايَن بإجلاس الشاغل المؤقّت عليه (`lib/preview-seat.ts`). */
export type VacantSeat = { roleName: string; roleAr: string; scope: SeatScope; units: { id: number; name: string }[] };

/**
 * المناصب الفارغة — كلّ دورٍ لا يشغله عضوٌ نشط، ومعه **الوحدات التي يصحّ فيها**.
 *
 * الوحدات مقروءةٌ من الهيكلة لا مُخمَّنة: من يقود وحدةً (`leader_role_name`) وحداتُه هي؛
 * ومن كان دورَ عضوها (`member_role_name`) فوحدتُه أمُّه — إدارةً كانت أو لجنة. (كانت وحداتُ
 * عضو الإدارة لجانَ التنفيذيّ يوم كان الإشراف منصبًا فيها؛ وقد فُصل الإشراف عن الانتماء
 * فصار يُسنَد إلى إدارته وحدها — وهو ما يقبله `assign_position` اليوم ولا يقبل غيره.)
 */
export async function getVacantPositions(): Promise<VacantSeat[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return [];
  const sb = createAdeebServiceClient(url, key);

  const [rRes, urRes, pRes, cRes, dRes] = await Promise.all([
    sb.from("roles").select("role_name, role_name_ar, home_committee_id"),
    // المشغولُ مَن جلس فيه (أصيلًا أو مكلَّفًا) أو حُجز لصاحبه المجمَّد (20261010): لا يُجلَس فيه الشاغلُ المؤقّت
    sb.from("user_roles").select("user_id, role_name").or("is_active.eq.true,frozen_by.not.is.null"),
    sb.from("members").select("id").eq("account_status", "active"),
    sb.from("committees").select("id, committee_name_ar, council_id, leader_role_name, member_role_name").eq("is_active", true),
    sb.from("departments").select("id, name_ar").eq("is_active", true),
  ]);
  if (rRes.error || urRes.error || pRes.error || cRes.error || dRes.error) return [];

  const title = titler(cRes.data ?? []);
  const active = new Set((pRes.data ?? []).map((p) => p.id as string));
  const occupied = new Set((urRes.data ?? []).filter((ur) => active.has(ur.user_id as string)).map((ur) => ur.role_name as string));

  const committees = (cRes.data ?? []).map((c) => ({
    id: c.id as number,
    name: (c.committee_name_ar as string) ?? `لجنة #${c.id}`,
    council: c.council_id as string,
    leader: c.leader_role_name as string | null,
    member: c.member_role_name as string | null,
  }));
  const executive = committees.filter((c) => c.council === "executive").map((c) => ({ id: c.id, name: c.name }));
  const departments = (dRes.data ?? []).map((d) => ({ id: d.id as number, name: (d.name_ar as string) ?? `قسم #${d.id}` }));

  const unitsFor = (roleName: string): { id: number; name: string }[] => {
    const leads = committees.filter((c) => c.leader === roleName);
    if (leads.length) return leads.map((c) => ({ id: c.id, name: c.name }));
    const home = committees.find((c) => c.member === roleName);
    if (home) return [{ id: home.id, name: home.name }];
    return executive; // دورٌ لا تسمّيه وحدةٌ بعينها — مقاعدُه لجانُ التنفيذيّ
  };

  const rank = (name: string) => { const i = ROLE_ORDER.indexOf(name); return i === -1 ? ROLE_ORDER.length : i; };
  return (rRes.data ?? [])
    .filter((r) => !occupied.has(r.role_name as string))
    .map((r) => {
      const roleName = r.role_name as string;
      const scope = seatScope(roleName);
      return {
        roleName,
        roleAr: title(r),
        scope,
        units: scope === "committee" ? unitsFor(roleName) : scope === "department" ? departments : [],
        rank: rank(roleName),
      };
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ roleName, roleAr, scope, units }) => ({ roleName, roleAr, scope, units }));
}
