import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { isOverdue, isLateSubmission, taskToday, type TaskState, type TaskStatus } from "@adeeb/core/tasks";
import { MEMBER_STATUS_OF } from "@adeeb/core/member-status";
import { getMembers, type MemberRow, type MoveTarget } from "../data";
import type { PushDevice } from "@/lib/push/devices";
import { actingLine, positionLine } from "@/lib/positionLabel";
import { firstAndLastOf } from "@/lib/personName";
import { categoryLabel } from "@/lib/warnings/vocab";
import { fmtMonthYear } from "@/lib/dates";
import { percentText } from "@/lib/evaluation/score";
import { frac } from "@/app/dashboard/evaluation/shared";
import { verdictWord, type Verdict } from "@/app/dashboard/evaluation/vocab";
import { CANDIDATE_STATUS_META, type CandidateStatus } from "@/app/dashboard/elections/vocab";
import type { AdeebStanding } from "@/lib/standing";

/**
 * **الملفُّ الشخصيّ في البوّابة: ما يُقرأ عن شخصٍ واحد** (محمد ٢٠٢٦-١٢-٠٤، «أعد بناءه من جديد»). يقرؤه ثلاثة: الموارد البشريّة (أنشطٌ هو؟
 * أيصله الإشعار؟ أعليه إنذارات؟ كيف يسلّم مهامّه؟)، وقائدُ اللجنة (يتواصل مع عضوه ويعرف ما سلّم)، والرئيسان (الصورةُ كلُّها).
 *
 * **ولا يُجلب ما لا يحقّ للقارئ** (`sees`): كلُّ قسمٍ بقفل الغرفة التي تعرضه اليوم في البوّابة، لا قاعدةٌ جديدة —
 * الإنذاراتُ لصاحب `view_warnings` (ولمن يبلغ إنذارَه عددُها وحده، كما يقوله سجلُّ الأعضاء)، وشهاداتُ الخبرة لصاحب `manage_certificates`
 * أو من يبلغ إصدارَها، وشهاداتُ المشاركة والتطوّعُ لصاحب `manage_volunteering`، والتقييمُ لصاحب `view_leader_evaluation_results`، والترشّحاتُ لصاحب `view_election_candidates`، والنشاطُ في الموقع لصاحب `view_site_stats`، والمهامُّ (أعدادُها لا محتواها) لمن
 * يرى مهامَّ الشخص بسلّم المهامّ (`task_scope_of`، `task_reach_of`) أو يملك `view_members`. **والحجوزاتُ والحضورُ لكلّ من يبلغ الصفحة** (محمد ٢٠٢٦-١٢-٠٤): الحضورُ نشاطُ الشخص في أدِيب لا إدارةُ
 * الفعاليّات، والملفُّ للموارد البشريّة تتابع به حالَه؛ وكان مقفلًا بـ`manage_activities` فلا يراه إلّا رئيسُ أدِيب. وما لا يُجلب لا يبلغ المتصفّح.
 * **ولا يُقرأ أبدًا:** الصفحاتُ التي زارها، ومحادثاتُ ديبو، ورسائلُ عِرفان التي وصلته، وصوتُه في الانتخابات.
 *
 * **والسجلُّ بالأقفال نفسِها** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): سببُ إنهاء العضويّة يُقرأ في غرفة «أعضاء سابقون» وحدها، فلا يُكتب في السجلّ
 * إلّا لصاحب `view_suspended_members`؛ و«ببلوغ حدّ الإنذارات» خبرٌ عن إنذاراته، فلا يُقال إلّا لمن يرى إنذاراته أو عددَها. وما سواهما
 * يُقال بلا سببه («أُنهيت عضويّة فلان»).
 * **وفشلُ القراءة لا يصير ادّعاءً:** ما تعذّرت قراءتُه (آخرُ دخول، والأوسمة) يأتي `null` فيغيب سطرُه أو يقول إنّه لم يُقرأ، لا «لم يدخل» ولا
 * «لم ينل وسامًا».
 */

export type ProfileSees = {
  warnings: "list" | "count" | false;
  expCerts: boolean;
  volCerts: boolean;
  evaluation: boolean;
  events: boolean;
  volunteering: boolean;
  elections: boolean;
  site: boolean;
};

export type ProfileSeat = { key: string; line: string; since: string | null; until: string | null; now: boolean; frozen: boolean };
export type ProfileWarning = { id: string; at: string; category: string; reason: string; by: string | null };
export type ProfileCert = { id: string; kind: "exp" | "vol"; title: string; at: string; revoked: boolean };
export type ProfileVolunteer = { id: string; title: string; from: string | null; to: string | null; attendance: string | null };
export type ProfileCandidacy = { id: string; position: string; at: string | null; result: string; tone: "ok" | "warn" | "bad" | "muted" | undefined };
/**
 * **المهامّ كما تُحاسَب** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): الملغاةُ لا تُعدّ أصلًا (`total` بعدها)، و`due` مقامُ «سلّم»: ما حلّ موعدُه
 * أو أُغلق، بلا «معذور» (ظرفٌ يعرفه القائد لا تقصير) ولا معلّقةٍ لم يحلّ موعدُها (`upcoming`). و«متأخّرة الآن» (`overdue`، لم تُسلَّم وقد
 * مضى موعدُها) غيرُ «سُلّمت بعد الموعد» (`late`): الأولى ما زالت تنتظره، والثانية انتهت.
 */
export type ProfileTasks = { total: number; due: number; delivered: number; missed: number; overdue: number; late: number; excused: number; upcoming: number };
/**
 * **الفعاليّات** (المراجعة نفسها): الحجزُ الملغى لا يُعدّ، ومقامُ الحضور الحجوزاتُ المؤكّدةُ لفعاليّاتٍ مضت (`past`) لا كلُّ حجز —
 * فمن حجز ثلاثًا لم تُقم بعد لم «يغب» عنها. وما لم يُقم بعد يُقال وحده (`upcoming`).
 */
export type ProfileEvents = { booked: number; past: number; attended: number; upcoming: number; lastAt: string | null; lastName: string | null };
export type ProfileBadge = { key: string; name: string; icon: string; at: string };
/** واقعةٌ في السجلّ: نوعُها يختار رمزَها ونغمتَها في الغرفة، والجملةُ فيها اسمُ من وقعت عليه */
export type ProfileEvent = {
  id: string; at: string;
  kind: "seat" | "acting" | "seat_end" | "join" | "leave" | "back" | "warn" | "unwarn" | "cert" | "uncert" | "record" | "volunteer";
  text: string; by: string | null; note: string | null; self: boolean;
};

export type MemberProfile = {
  row: MemberRow;
  standing: AdeebStanding;
  /**
   * آخرُ نشاطٍ في الحساب (`member_last_active`: أحدثُ تجديدٍ لجلسةٍ أو دخول) — يقول «أنشطٌ هو؟». و`at: null` من لم يدخل قطّ،
   * و`null` حين تعذّرت القراءة: يغيب السطرُ ولا يُدّعى «لم يدخل»
   */
  lastActive: { at: string | null } | null;
  /** آخرُ نبضةٍ له (`member_presence`): منها «متصل الآن». و`null` من لم ينبض، أو لم تُطبَّق ترحيلتُها بعد، أو تعذّرت: يبقى «آخر نشاط» */
  seenAt: string | null;
  /** **الحسابُ في طور الحذف** (`profiles.deletion_requested_at` / `deleted_at`، كما يقرؤه كشفُ المتطوّعين): سطرٌ بنغمة التحذير في الرأس، وتغيب الأفعالُ التي لا معنى لها */
  leaving: { requestedAt: string | null; deletedAt: string | null } | null;
  push: PushDevice[] | null;
  seats: ProfileSeat[];
  /** الصفحةُ العلنيّة: الرابطُ والنطاقُ الظاهر من مصدره (`NEXT_PUBLIC_SITE_URL`) لا نصًّا مكتوبًا */
  publicPage: { href: string; label: string } | null;
  /** `null` حين تعذّرت قراءةُ الأوسمة (`badge_awards`) */
  badges: ProfileBadge[] | null;
  tasks: ProfileTasks | null;
  warnings: { limit: number; active: ProfileWarning[]; activeCount: number } | null;
  certificates: ProfileCert[] | null;
  /** آخرُ تقييمٍ منفَّذ؛ و`"none"` لمن يُقيَّم مقعدُه ولم يُنفَّذ له تقييمٌ بعد (يُقال «لم يُقيَّم بعد» بدل الغياب) */
  evaluation: { month: string; pct: string | null; verdict: string | null; tone: "ok" | "bad" | undefined; acting: boolean } | "none" | null;
  events: ProfileEvents | null;
  volunteering: ProfileVolunteer[] | null;
  candidacies: ProfileCandidacy[] | null;
  site: { surveys: number; osool: number; darb: number; likes: number; comments: number } | null;
  log: ProfileEvent[];
  moveTargets: MoveTarget[];
  warningLimit: number;
};

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

const KEY_MISSING = "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم.";

/**
 * **قراءةٌ خفيفةٌ قبل النطاق** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤، «النطاقُ قبل الجلب»): أموجودٌ هو، وأسابقٌ؟ — ما يحتاجه `reaches` وحده.
 * كان الملفُّ كلُّه يُبنى (خمسٌ وعشرون قراءة) ثمّ يُسأل النطاق، فمن فتح رابطَ شخصٍ خارج نطاقه كلّف القاعدةَ الملفَّ كاملًا ليرى «لم يُعثر».
 */
export async function getProfileHead(id: string): Promise<{ head: { former: boolean } | null; error: string | null }> {
  const sb = service();
  if (!sb) return { head: null, error: KEY_MISSING };
  const { data, error } = await sb.from("members").select("account_status").eq("id", id).maybeSingle();
  if (error) return { head: null, error: error.message };
  const status = data ? MEMBER_STATUS_OF[(data as { account_status: string }).account_status] ?? "inactive" : null;
  return { head: status ? { former: status === "suspended" } : null, error: null };
}

/**
 * **أفعل القارئُ بهذا الشخص شيئًا قبل لحظات؟** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): فعلٌ في الصفحة (إنهاءُ العضويّة، النقلُ إلى المتطوّعين،
 * النقلُ إلى لجنةٍ خارج إشرافه، إنذارٌ يبلغ الحدّ) قد يُخرج الشخصَ من نطاق القارئ، والنوافذُ تُنهي فعلَها بـ`router.refresh` فترسم
 * الصفحةُ «لم يُعثر» على من كان أمامه للتوّ. فإن كان خارجَ النطاق وأثرُ يد القارئ عليه في الدقيقتين الأخيرتين (سطرُ السجلّ بفاعله، أو
 * مقعدٌ أسنده هو)، عاد إلى غرفته الأمّ كزرّ العودة. والنوافذُ مشتركةٌ مع الكشف فلا يُغيَّر ختامُها لأجل الصفحة.
 */
export async function actedOnRecently(viewerId: string, id: string): Promise<boolean> {
  const sb = service();
  if (!sb) return false;
  const since = new Date(Date.now() - 2 * 60_000).toISOString();
  const [log, seat] = await Promise.all([
    sb.from("activity_log").select("id", { count: "exact", head: true }).eq("user_id", viewerId).eq("target_id", id).gte("created_at", since),
    sb.from("user_roles").select("id", { count: "exact", head: true }).eq("user_id", id).eq("assigned_by", viewerId).gte("assigned_at", since),
  ]);
  return (log.count ?? 0) > 0 || (seat.count ?? 0) > 0;
}

/** المقاعدُ التي يُقيَّم شاغلُها شهريًّا (توأمُ شرط `evaluation_targets` في ترحيل التقييم الشهريّ: القائدُ ونائبُه ومنسّقُ القسم) */
const EVALUATED_ROLES = new Set(["committee_leader", "deputy_committee_leader", "department_head"]);

/** النطاقُ الظاهر من رابط الموقع (`NEXT_PUBLIC_SITE_URL`)، والأصلُ كالذي في `app/layout.tsx` */
const SITE = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://adeeb.club").replace(/\/+$/, "");
const SITE_HOST = (() => { try { return new URL(SITE).host; } catch { return "adeeb.club"; } })();

const none = { data: [] as never[], error: null, count: 0 };
const skip = <T,>(on: boolean, q: () => PromiseLike<T>): PromiseLike<T> | Promise<typeof none> => (on ? q() : Promise.resolve(none));

/**
 * **حالُ الترشّح بجنس صاحبه** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): مفرداتُ الانتخابات (`CANDIDATE_STATUS_META`) تقول الحالَ في صفوف المراجعة
 * بلفظٍ واحد («انسحب»)، والملفُّ جملةٌ عن شخصٍ بعينه فتتبع جنسَه. وما لا فعلَ فيه لصاحبه (قيد المراجعة، معتمَد) يبقى بلفظه هناك.
 */
const CAND_STATUS: Partial<Record<CandidateStatus, readonly [string, string]>> = {
  withdrawn: ["انسحب", "انسحبت"],
  ended: ["انتهى ترشّحه", "انتهى ترشّحها"],
  frozen: ["مُمهَل ليجيب", "مُمهَلة لتجيب"],
};

/** ما يُقرأ من الملفّ: `null` حين لا عضوَ بهذا المعرّف، و`error` حين تعذّرت القراءة. */
export async function getMemberProfile(
  id: string,
  viewer: { id: string; caps: readonly string[] },
): Promise<{ profile: MemberProfile | null; error: string | null }> {
  const sb = service();
  if (!sb) return { profile: null, error: KEY_MISSING };
  const has = (c: string) => viewer.caps.includes(c);

  // ما يتوقّف على القفل وحده يُقرأ مع الصفّ في جولةٍ واحدة؛ وما يتوقّف على سلطة القارئ على هذا الصفّ (`canWarn`، `canCertify`) يُقرأ بعده
  const seesFixed = {
    warningsList: has("view_warnings"),
    expCertsByCap: has("manage_certificates"),
    volCerts: has("manage_volunteering"),
    evaluation: has("view_leader_evaluation_results"),
    events: true,
    volunteering: has("manage_volunteering"),
    elections: has("view_election_candidates"),
    site: has("view_site_stats"),
  };
  const expSelect = "id, issued_by, position_title, status, revoked_by, revoked_at, created_at";
  const count = (table: string, col = "user_id") => sb.from(table).select("id", { count: "exact", head: true }).eq(col, id);

  const [
    base, activeRes, seenRes, std, prof, seatsRes, badgeRes, awardRes, logRes, taskRes,
    warnRes, expCapRes, volCertRes, evalRes, resRes, appRes, candRes, survRes, osoolRes, darbRes, nlRes, clRes, ncRes,
  ] = await Promise.all([
    // الصفُّ نفسُه الذي يبنيه سجلُّ الأعضاء (السلطةُ على كلّ فعلٍ من القاعدة)، لهذا الشخص وحده — ومعه وصولُ الإشعار وأسماءُ المفردات،
    // فلا يُقرأ `push_subscriptions` ولا الأدوارُ واللجانُ والأقسامُ مرّةً ثانية هنا
    getMembers(id),
    sb.rpc("member_last_active", { p_user: id }),
    sb.from("member_presence").select("seen_at").eq("user_id", id).maybeSingle(),
    sb.rpc("adeeb_standing", { p_user: id }),
    sb.from("profiles").select("public_slug, account_status, deletion_requested_at, deleted_at").eq("id", id).maybeSingle(),
    sb.from("user_roles").select("id, role_name, committee_id, department_id, is_active, is_acting, frozen_by, assigned_at, assigned_by, ended_at").eq("user_id", id),
    sb.from("badges").select("id, badge_key, name_ar, icon, sort_order").eq("is_active", true).eq("kind", "computed").order("sort_order"),
    sb.rpc("badge_awards"),
    sb.from("activity_log").select("id, user_id, action_type, details, created_at").eq("target_id", id)
      .in("action_type", ["grant_membership", "create_gift_membership", "terminate_membership", "restore_membership", "member_to_volunteer", "complete_onboarding", "complete_member_record", "volunteer_apply", "end_volunteering"]),
    sb.from("task_assignments").select("id, state, submitted_at, tasks(status, due_on, committee_id)").eq("user_id", id),
    // القائمةُ لصاحب `view_warnings` وحده؛ ومن يبلغ إنذارَه بلا القفل يرى عددَها من الصفّ (`warnCount`) فلا يُقرأ له شيء
    skip(seesFixed.warningsList, () => sb.from("member_warnings").select("id, issued_by, category, reason, status, cancelled_by, cancelled_at, cancel_reason, created_at").eq("user_id", id)),
    skip(seesFixed.expCertsByCap, () => sb.from("experience_certificates").select(expSelect).eq("user_id", id)),
    skip(seesFixed.volCerts, () => sb.from("participation_certificates").select("id, issued_by, opportunity_title, status, revoked_by, revoked_at, issued_at").eq("user_id", id)),
    skip(seesFixed.evaluation, () => sb.from("evaluation_targets").select("final_num, final_den, verdict, acting, evaluation_cycles!inner(due_on, status)").eq("user_id", id).eq("evaluation_cycles.status", "executed")),
    // الملغى لا يُعدّ، وتاريخُ الفعاليّة يقول أمضت أم لم تُقم بعد
    skip(seesFixed.events, () => sb.from("activity_reservations").select("status, attendance_status, attended_at, activities(name, activity_date)").eq("user_id", id).neq("status", "cancelled")),
    // الفرصةُ مضمّنةٌ في طلبها (مفتاحٌ واحدٌ بين الجدولين) لا جولةٌ ثانية
    skip(seesFixed.volunteering, () => sb.from("volunteer_applications").select("id, status, attendance, applied_at, volunteer_opportunities(title, starts_on, ends_on)").eq("user_id", id).eq("status", "accepted")),
    // المفتاحُ باسمه: بين الجدولين علاقتان (الانتخابُ ومرشّحُه الفائز `elections_winner_fk`)، فالتضمينُ بلا اسمٍ يلتبس
    skip(seesFixed.elections, () => sb.from("election_candidates").select("id, status, submitted_at, elections!election_candidates_election_id_fkey(id, status, target_role_name, target_committee_id, target_department_id, winner_candidate_id)").eq("user_id", id)),
    // المشاركةُ المكتملة وحدها، وجولاتُ «مدارس الأصول» لا زياراتُها (`kind = open` فتحُ اللعبة)
    skip(seesFixed.site, () => count("survey_responses").not("completed_at", "is", null)),
    skip(seesFixed.site, () => count("osool_plays").eq("kind", "round")),
    skip(seesFixed.site, () => sb.from("darb_players").select("runs").eq("user_id", id)),
    skip(seesFixed.site, () => count("news_likes")),
    skip(seesFixed.site, () => count("comment_likes")),
    // التعليقاتُ المعتمدةُ وحدها: ما لم يُعتمد لم يظهر لأحد، فليس نشاطًا في الموقع
    skip(seesFixed.site, () => count("news_public_comments").eq("is_approved", true)),
  ]);

  if (base.error) return { profile: null, error: base.error };
  const row = base.members[0];
  if (!row) return { profile: null, error: null };
  const failed = [std, prof, seatsRes, logRes, taskRes, warnRes, expCapRes, volCertRes, evalRes, resRes, appRes, candRes, survRes, osoolRes, darbRes, nlRes, clRes, ncRes]
    .find((r) => r && "error" in r && r.error)?.error;
  if (failed) return { profile: null, error: failed.message };

  const female = row.gender === "female";
  const g = (m: string, f: string) => (female ? f : m);
  const who = firstAndLastOf(row.name);
  const sees: ProfileSees = {
    warnings: seesFixed.warningsList ? "list" : row.canWarn ? "count" : false,
    expCerts: seesFixed.expCertsByCap || row.canCertify,
    volCerts: seesFixed.volCerts,
    evaluation: seesFixed.evaluation,
    events: seesFixed.events,
    volunteering: seesFixed.volunteering,
    elections: seesFixed.elections,
    site: seesFixed.site,
  };

  const roleAr = base.names?.roles ?? new Map<string, string>();
  const comName = base.names?.committees ?? new Map<number, string>();
  const deptName = base.names?.departments ?? new Map<number, string>();
  const unitOf = (c: number | null, d: number | null) => (c != null ? comName.get(c) ?? null : d != null ? deptName.get(d) ?? null : null);

  /* ── المقاعد: الحاليّةُ ثمّ السابقة، كلٌّ بمسمّاه بجنس صاحبه من مصدره الواحد ── */
  type Seat = { id: number; role_name: string; committee_id: number | null; department_id: number | null; is_active: boolean; is_acting: boolean; frozen_by: number | null; assigned_at: string | null; assigned_by: string | null; ended_at: string | null };
  const seatRows = (seatsRes.data ?? []) as Seat[];
  const plainLine = (s: Seat) => positionLine(roleAr.get(s.role_name) ?? s.role_name, unitOf(s.committee_id, s.department_id), row.gender) ?? (roleAr.get(s.role_name) ?? s.role_name);
  const lineOf = (s: Seat) => actingLine(plainLine(s), s.is_acting) ?? plainLine(s);
  const seats: ProfileSeat[] = seatRows
    .map((s) => ({ key: String(s.id), line: lineOf(s), since: s.assigned_at, until: s.ended_at, now: s.is_active || s.frozen_by != null, frozen: s.frozen_by != null }))
    .sort((a, b) => Number(b.now) - Number(a.now) || +new Date(b.until ?? b.since ?? 0) - +new Date(a.until ?? a.since ?? 0));

  /* ── الأوسمة: تُحسب حيّةً بقواعدها (`badge_awards()`) كما في «عضويتي»، والمنالُ وحده ── */
  type Award = { user_id: string; badge_id: string; earned_at: string };
  const mine = new Map(((awardRes.data ?? []) as Award[]).filter((a) => a.user_id === id).map((a) => [a.badge_id, a.earned_at]));
  // فشلُ القراءة `null` لا قائمةٌ فارغة: «لم ينل وسامًا» حكمٌ لا يصحّ على ما لم يُقرأ
  const badges: ProfileBadge[] | null = awardRes.error || badgeRes.error ? null : ((badgeRes.data ?? []) as { id: string; badge_key: string; name_ar: string; icon: string }[])
    .filter((b) => mine.has(b.id))
    .map((b) => ({ key: b.badge_key, name: b.name_ar, icon: b.icon, at: mine.get(b.id)! }));

  // الصفحةُ العلنيّة بشرط بابها في القاعدة (`my_public_slug`): حسابٌ قائمٌ له منصبٌ حيّ أو تطوّعٌ نشط
  const p = prof.data as { public_slug: string | null; account_status: string; deletion_requested_at: string | null; deleted_at: string | null } | null;
  const standing = ((std.data as string | null) === "visitor" ? "account" : (std.data as AdeebStanding | null)) ?? "account";
  const publicSlug = p?.public_slug && p.account_status === "active" && (seatRows.some((s) => s.is_active) || standing === "volunteer") ? p.public_slug : null;
  const publicPage = publicSlug ? { href: `/m/${encodeURIComponent(publicSlug)}`, label: `${SITE_HOST}/m/${publicSlug}` } : null;
  const leaving = p?.deletion_requested_at || p?.deleted_at ? { requestedAt: p.deletion_requested_at, deletedAt: p.deleted_at } : null;

  /* ── المهامّ: أعدادُ ما يراه القارئُ من مهامّ الشخص بسلّم المهامّ، لا بلجانها ──
   * (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة) كان الحسابُ بلجنة المهمّة وبـ`can_manage_tasks_of`، والمهامُّ الجديدةُ بلا لجنة
   * (`tasks_05_rules`: «المهمّةُ تشمل من تحت صاحبها أيًّا كانت لجانُهم»)، فلا يرى أحدٌ منها شيئًا. فصار الحكمُ للقاعدة كما في غرفة
   * المهامّ: من فوق الشخص (`task_reach_of`) يعدّ مهامَّه كلَّها، ومن يرى بعضَها (صاحبُ مهمّةٍ هو فيها، مشرفُ لجنته) يعدّ ما يراه
   * (`task_scope_of`)، و**صاحبُ `view_members` يعدّها كلَّها** (قرار ٢٠٢٦-١٢-٠٤: الموارد البشريّة تتابع حالَ الجميع). أعدادٌ وحدها، بلا
   * عنوانٍ ولا تسليم. وما دامت القاعدةُ قبل الترحيل (`PGRST202`) يبقى الحكمُ القديمُ بلجانها، كما تفعل الغرفة (`dashboard/tasks/data.ts`). */
  type Assign = { id: string; state: TaskState; submitted_at: string | null; tasks: { status: TaskStatus; due_on: string | null; committee_id: number | null } | null };
  const assigns = (taskRes.data ?? []) as unknown as Assign[];

  /** ما يُعدّ من إسنادات الشخص، أو `null` حين لا يرى القارئُ مهامَّه */
  const taskScope = async (): Promise<Set<string> | null> => {
    const all = new Set(assigns.map((a) => a.id));
    if (has("view_members") || viewer.id === id) return all;
    const [reachRes, scopeRes] = await Promise.all([
      sb.rpc("task_reach_of", { p_actor: viewer.id }),
      sb.rpc("task_scope_of", { p_actor: viewer.id }),
    ]);
    if (reachRes.error?.code === "PGRST202" || scopeRes.error?.code === "PGRST202") {
      // قبل الترحيل: ما في لجانٍ يدير القارئُ مهامَّها، ولجنتُه الحاليّة تقول أيرى فراغَها
      const committees = [...new Set([row.committeeId, ...assigns.map((a) => a.tasks?.committee_id ?? null)].filter((c): c is number => c != null))];
      const may = new Set<number>();
      await Promise.all(committees.map(async (c) => {
        const { data } = await sb.rpc("can_manage_tasks_of", { p_actor: viewer.id, p_committee: c });
        if (data === true) may.add(c);
      }));
      return may.size === 0 ? null : new Set(assigns.filter((a) => a.tasks?.committee_id != null && may.has(a.tasks.committee_id)).map((a) => a.id));
    }
    // تعذّرُ القراءة يُخفي القسمَ ولا يكشف (الخطأُ لا يصير إذنًا)
    if (reachRes.error || scopeRes.error) return null;
    if (((reachRes.data ?? []) as { user_id: string }[]).some((r) => r.user_id === id)) return all;
    const seen = new Set(((scopeRes.data ?? []) as { assignment_id: string | null }[])
      .map((s) => s.assignment_id).filter((x): x is string => !!x && all.has(x)));
    return seen.size ? seen : null;
  };

  // الجولةُ الثانية: ما يتوقّف على الصفّ — ما يُعدّ من مهامّه، وشهاداتُ الخبرة لمن يبلغ إصدارَها بلا القفل
  const [taskSeen, expRowRes] = await Promise.all([
    taskScope(),
    skip(!seesFixed.expCertsByCap && row.canCertify, () => sb.from("experience_certificates").select(expSelect).eq("user_id", id)),
  ]);
  if (expRowRes.error) return { profile: null, error: expRowRes.error.message };
  const expRes = seesFixed.expCertsByCap ? expCapRes : expRowRes;

  const today = taskToday(Date.now());
  // الملغاةُ خارج الحساب كلِّه: لم يُطلب منه شيءٌ فيها
  const seenTasks = taskSeen ? assigns.filter((a) => a.tasks && a.tasks.status !== "cancelled" && taskSeen.has(a.id)) : [];
  const tasks: ProfileTasks | null = taskSeen === null ? null : (() => {
    const t: ProfileTasks = { total: seenTasks.length, due: 0, delivered: 0, missed: 0, overdue: 0, late: 0, excused: 0, upcoming: 0 };
    for (const a of seenTasks) {
      const task = a.tasks!;
      const one = { state: a.state, status: task.status, dueOn: task.due_on, submittedAt: a.submitted_at };
      // «سلّم»: أُشّر عليها مسلَّمة، أو سلّمها وتنتظر التأشير
      const delivered = a.state === "delivered" || (a.state === "pending" && !!a.submitted_at);
      if (a.state === "excused") { t.excused++; continue; }
      if (delivered) {
        t.delivered++; t.due++;
        if (isLateSubmission(a.submitted_at, task.due_on)) t.late++;
        continue;
      }
      if (a.state === "missed") { t.missed++; t.due++; continue; }
      if (isOverdue(one, today)) { t.overdue++; t.due++; continue; }
      // معلّقةٌ لم يحلّ موعدُها في مهمّةٍ مفتوحة: ليست في المقام بعد؛ ومعلّقةٌ في مهمّةٍ أُغلقت حلّ أمرُها بلا تسليم
      if (task.status === "open") t.upcoming++; else t.due++;
    }
    return t;
  })();

  /* ── أسماءُ الفاعلين: من أصدر وألغى وعيّن وأنهى ── */
  type Warn = { id: string; issued_by: string | null; category: string; reason: string; status: string; cancelled_by: string | null; cancelled_at: string | null; cancel_reason: string | null; created_at: string };
  type Exp = { id: string; issued_by: string | null; position_title: string | null; status: string; revoked_by: string | null; revoked_at: string | null; created_at: string };
  type Vol = { id: string; issued_by: string | null; opportunity_title: string | null; status: string; revoked_by: string | null; revoked_at: string | null; issued_at: string };
  type Log = { id: number; user_id: string | null; action_type: string; details: Record<string, unknown> | null; created_at: string };
  const warns = (warnRes.data ?? []) as Warn[];
  const exps = (expRes.data ?? []) as Exp[];
  const vols = (volCertRes.data ?? []) as Vol[];
  const logs = (logRes.data ?? []) as Log[];
  const actorIds = [...new Set([
    ...seatRows.map((s) => s.assigned_by), ...logs.map((l) => l.user_id),
    ...warns.flatMap((w) => [w.issued_by, w.cancelled_by]), ...exps.flatMap((e) => [e.issued_by, e.revoked_by]), ...vols.flatMap((v) => [v.issued_by, v.revoked_by]),
  ].filter((x): x is string => !!x && x !== id))];
  const people = actorIds.length ? ((await sb.from("profiles").select("id, full_name").in("id", actorIds)).data ?? []) as { id: string; full_name: string | null }[] : [];
  const nameOf = new Map(people.map((x) => [x.id, x.full_name]));
  const by = (x: string | null) => (!x ? null : x === id ? row.name : nameOf.get(x) ?? null);

  const warnings = !sees.warnings ? null : {
    limit: base.warningLimit,
    activeCount: sees.warnings === "list" ? warns.filter((w) => w.status === "active").length : row.warnCount,
    active: sees.warnings === "list"
      ? warns.filter((w) => w.status === "active").sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
        .map((w) => ({ id: w.id, at: w.created_at, category: categoryLabel(w.category), reason: w.reason, by: by(w.issued_by) }))
      : [],
  };

  const certificates = !sees.expCerts && !sees.volCerts ? null : [
    ...exps.map((e) => ({ id: e.id, kind: "exp" as const, title: e.position_title ?? "شهادة خبرة", at: e.created_at, revoked: e.status !== "active" })),
    ...vols.map((v) => ({ id: v.id, kind: "vol" as const, title: v.opportunity_title ?? "شهادة مشاركة", at: v.issued_at, revoked: v.status !== "active" })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at));

  /* ── التقييم الشهريّ: آخرُ تقييمٍ حُكم فيه ── */
  type Ev = { final_num: number | null; final_den: number | null; verdict: Verdict | null; acting: boolean | null; evaluation_cycles: { due_on: string } | null };
  const lastEval = ((evalRes.data ?? []) as unknown as Ev[]).filter((e) => e.evaluation_cycles).sort((a, b) => (b.evaluation_cycles!.due_on > a.evaluation_cycles!.due_on ? 1 : -1))[0];
  // من يشغل مقعدًا يُقيَّم ولم يُنفَّذ له تقييمٌ بعد: «لم يُقيَّم بعد» لصاحب القفل، لا غيابٌ يُقرأ «لا تقييمَ له»
  const evaluable = seatRows.some((s) => s.is_active && s.frozen_by == null && EVALUATED_ROLES.has(s.role_name));
  const evaluation = !lastEval ? (sees.evaluation && evaluable ? "none" as const : null) : (() => {
    const f = frac(lastEval.final_num, lastEval.final_den);
    return {
      month: fmtMonthYear(lastEval.evaluation_cycles!.due_on),
      pct: f ? `${percentText(f)}%` : null,
      // المكلَّفُ يُقيَّم للتطوير: لا حكمَ له (محمد ٢٠٢٦-١١-٢٧)
      verdict: lastEval.acting || !lastEval.verdict ? null : verdictWord(lastEval.verdict, row.gender),
      tone: lastEval.acting ? undefined : lastEval.verdict === "kept" ? "ok" as const : lastEval.verdict === "removed" ? "bad" as const : undefined,
      acting: !!lastEval.acting,
    };
  })();

  /* ── الفعاليّات ── */
  type Res = { status: string; attendance_status: string; attended_at: string | null; activities: { name: string | null; activity_date: string | null } | null };
  const reservations = ((resRes.data ?? []) as unknown as Res[]).filter((r) => r.status !== "cancelled");
  const attended = reservations.filter((r) => r.attendance_status === "attended").sort((a, b) => +new Date(b.attended_at ?? 0) - +new Date(a.attended_at ?? 0));
  // مضت: يومُها قبل اليوم بتوقيت الرياض، أو حُضرت فعلًا (يُؤشَّر الحضورُ يومَها)
  const confirmed = reservations.filter((r) => r.status === "confirmed");
  const pastOf = (r: Res) => r.attendance_status === "attended" || (!!r.activities?.activity_date && r.activities.activity_date < today);
  const events: ProfileEvents | null = !sees.events ? null : {
    booked: reservations.length,
    past: confirmed.filter(pastOf).length,
    attended: attended.length,
    upcoming: confirmed.filter((r) => !pastOf(r)).length,
    lastAt: attended[0]?.attended_at ?? null,
    lastName: attended[0]?.activities?.name ?? null,
  };

  /* ── التطوّع: الفرصُ التي قُبل فيها ── */
  type App = { id: string; attendance: string | null; applied_at: string; volunteer_opportunities: { title: string | null; starts_on: string | null; ends_on: string | null } | null };
  const apps = (appRes.data ?? []) as unknown as App[];
  const volunteering = !sees.volunteering ? null : apps
    .sort((a, b) => +new Date(b.applied_at) - +new Date(a.applied_at))
    .map((a) => ({ id: a.id, title: a.volunteer_opportunities?.title ?? "فرصة تطوّعيّة", from: a.volunteer_opportunities?.starts_on ?? null, to: a.volunteer_opportunities?.ends_on ?? null, attendance: a.attendance }));

  /* ── الترشّحات ونتائجُها (لا صوتُه ولا هل صوّت) ── */
  type Cand = { id: string; status: CandidateStatus; submitted_at: string | null; elections: { status: string; target_role_name: string; target_committee_id: number | null; target_department_id: number | null; winner_candidate_id: string | null } | null };
  const candidacies = !sees.elections ? null : ((candRes.data ?? []) as unknown as Cand[])
    .filter((c) => c.elections)
    .sort((a, b) => +new Date(b.submitted_at ?? 0) - +new Date(a.submitted_at ?? 0))
    .map((c) => {
      const e = c.elections!;
      const rank = roleAr.get(e.target_role_name) ?? e.target_role_name;
      const position = positionLine(rank, unitOf(e.target_committee_id, e.target_department_id)) ?? rank;
      const won = e.winner_candidate_id === c.id;
      const r: Pick<ProfileCandidacy, "result" | "tone"> =
        won ? { result: g("فاز بالمقعد", "فازت بالمقعد"), tone: "ok" }
          : e.status === "cancelled" ? { result: "أُلغي الانتخاب", tone: "muted" }
            : c.status !== "approved" ? { result: CAND_STATUS[c.status]?.[female ? 1 : 0] ?? CANDIDATE_STATUS_META[c.status]?.label ?? c.status, tone: "muted" }
              : e.status === "completed" ? { result: g("لم يفز", "لم تفز"), tone: undefined }
                : { result: "الانتخاب جارٍ", tone: "warn" };
      return { id: c.id, position, at: c.submitted_at, ...r };
    });

  const site = !sees.site ? null : {
    surveys: survRes.count ?? 0,
    osool: osoolRes.count ?? 0,
    darb: ((darbRes.data ?? []) as { runs: number | null }[]).reduce((n, d) => n + (d.runs ?? 0), 0),
    likes: (nlRes.count ?? 0) + (clRes.count ?? 0),
    comments: ncRes.count ?? 0,
  };

  /* ── السجلّ: وقائعُه المعروفة بجملةٍ فيها اسمُه، والفاعلُ تحتها ── */
  const log: ProfileEvent[] = [];
  const push1 = (e: Omit<ProfileEvent, "self">, actor: string | null) => log.push({ ...e, self: actor === id });
  for (const s of seatRows) {
    // «كُلّف فلان قائدَ لجنة كذا» لا «… تكليفًا»: الفعلُ قال التكليف، فالمسمّى بلا لاحقته
    if (s.assigned_at) push1({ id: `s${s.id}`, at: s.assigned_at, kind: s.is_acting ? "acting" : "seat", text: `${s.is_acting ? g("كُلّف", "كُلّفت") : g("عُيّن", "عُيّنت")} ${who} ${s.is_acting ? plainLine(s) : lineOf(s)}`, by: by(s.assigned_by), note: null }, s.assigned_by);
    if (s.ended_at) push1({ id: `e${s.id}`, at: s.ended_at, kind: "seat_end", text: `انتهى مقعد ${who}: ${lineOf(s)}`, by: null, note: null }, null);
  }
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  // سببُ الإنهاء بقفل غرفته، وخبرُ حدّ الإنذارات بقفل الإنذارات (انظر رأسَ الملفّ)
  const reasonOf = (d: Record<string, unknown>) => (has("view_suspended_members") ? str(d.reason) : null);
  for (const l of logs) {
    const d = l.details ?? {};
    const base1 = { id: `l${l.id}`, at: l.created_at, by: by(l.user_id) };
    switch (l.action_type) {
      case "grant_membership": push1({ ...base1, kind: "join", text: `${g("مُنح", "مُنحت")} ${who} عضويّة أدِيب`, note: null }, l.user_id); break;
      case "create_gift_membership": push1({ ...base1, kind: "join", text: `${g("أُهدي", "أُهديت")} ${who} عضويّة أدِيب`, note: null }, l.user_id); break;
      case "restore_membership": push1({ ...base1, kind: "back", text: `أُعيدت عضويّة ${who}`, note: null }, l.user_id); break;
      case "member_to_volunteer": push1({ ...base1, kind: "leave", text: `${g("نُقل", "نُقلت")} ${who} إلى المتطوّعين`, note: reasonOf(d) }, l.user_id); break;
      case "terminate_membership":
        // النقلُ إلى المتطوّعين يكتب سطرين في معاملةٍ واحدة (`member_to_volunteer` ثمّ هذا بـ`source = to_volunteer`)، فيُروى مرّةً بسطره
        if (d.source === "to_volunteer") break;
        push1({
          ...base1, kind: "leave", note: reasonOf(d),
          text: d.source === "self_exit" ? `${who} ${g("أنهى عضويّته بنفسه", "أنهت عضويّتها بنفسها")}`
            : d.source === "warning_threshold" && sees.warnings ? `انتهت عضويّة ${who} ببلوغ حدّ الإنذارات` : `أُنهيت عضويّة ${who}`,
        }, l.user_id);
        break;
      case "complete_onboarding":
      case "complete_member_record": push1({ ...base1, kind: "record", text: `${who} ${g("أكمل سجلّه", "أكملت سجلّها")}`, note: null }, l.user_id); break;
      case "volunteer_apply": if (sees.volunteering) push1({ ...base1, kind: "volunteer", text: `${who} ${g("انضمّ", "انضمّت")} إلى متطوّعي أدِيب`, note: null }, l.user_id); break;
      case "end_volunteering": if (sees.volunteering) push1({ ...base1, kind: "leave", text: `انتهى تطوّع ${who}`, note: str(d.reason) }, l.user_id); break;
    }
  }
  if (sees.warnings === "list") {
    for (const w of warns) {
      push1({ id: `w${w.id}`, at: w.created_at, kind: "warn", text: `${g("أُنذر", "أُنذرت")} ${who}: ${categoryLabel(w.category)}`, by: by(w.issued_by), note: w.reason }, w.issued_by);
      if (w.cancelled_at) push1({ id: `wc${w.id}`, at: w.cancelled_at, kind: "unwarn", text: `أُلغي إنذار عن ${who}`, by: by(w.cancelled_by), note: w.cancel_reason }, w.cancelled_by);
    }
  }
  for (const e of exps) {
    push1({ id: `x${e.id}`, at: e.created_at, kind: "cert", text: `صدرت لـ${who} شهادة خبرة`, by: by(e.issued_by), note: e.position_title }, e.issued_by);
    if (e.revoked_at) push1({ id: `xr${e.id}`, at: e.revoked_at, kind: "uncert", text: `سُحبت شهادة خبرة ${who}`, by: by(e.revoked_by), note: null }, e.revoked_by);
  }
  for (const v of vols) {
    push1({ id: `v${v.id}`, at: v.issued_at, kind: "cert", text: `صدرت لـ${who} شهادة مشاركة`, by: by(v.issued_by), note: v.opportunity_title }, v.issued_by);
    if (v.revoked_at) push1({ id: `vr${v.id}`, at: v.revoked_at, kind: "uncert", text: `سُحبت شهادة مشاركة ${who}`, by: by(v.revoked_by), note: null }, v.revoked_by);
  }

  return {
    profile: {
      row,
      standing,
      lastActive: activeRes.error ? null : { at: (activeRes.data as string | null) ?? null },
      seenAt: (seenRes.data as { seen_at: string } | null)?.seen_at ?? null,
      leaving,
      push: row.push ?? null,
      seats,
      publicPage,
      badges,
      tasks,
      warnings,
      certificates,
      evaluation,
      events,
      volunteering,
      candidacies,
      site,
      log,
      moveTargets: base.moveTargets,
      warningLimit: base.warningLimit,
    },
    error: null,
  };
}
