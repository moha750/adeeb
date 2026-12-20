// يُستورَد فقط من مكوّنات خادمية (page.tsx). المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import { createAdeebServiceClient } from "@adeeb/core";
import { pushReach } from "@/lib/push/reach";
import type { PushDevice } from "@/lib/push/devices";
import { positionLine } from "@/lib/positionLabel";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { formatDegree, type TerminationKind } from "./vocab";
import { roleRank } from "@/lib/roleOrder";
import { fmtDateOnly } from "@/lib/dates";
import { MEMBER_STATUS_OF, type MemberStatus } from "@/lib/memberStatus";

import { getCurrentAdmin } from "@/lib/auth";

// الحالة ومفرداتها في `lib/memberStatus` (مصدرٌ واحد يشاركه العرض) — ويُعاد تصديرها من هنا
// فلا يُكسَر مستوردٌ قائم (`MembersScreen` · `[status]/page` · `CredentialsView`).
export type { MemberStatus };
export type MemberRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  gender: "male" | "female" | null; // لأيقونة الأفتار حين لا صورة
  dept: string | null;
  committee: string | null;
  role: string | null;
  status: MemberStatus;
  joined: string;
  joinedRaw: string; // ISO للفرز الزمنيّ الصحيح (بدل النصّ المنسّق)
  // أكاديميّ (من member_details)
  college: string | null;
  major: string | null;
  degree: string | null;
  degreeRaw: string | null; // الرمز الخام للشروط (degree مُعرَّب للعرض، فلا يُقارَن به)
  recordNo: string | null;
  // تواصل اجتماعيّ (من member_details)
  twitter: string | null;
  instagram: string | null;
  tiktok: string | null;
  linkedin: string | null;
  // إنهاء العضوية (للموقوفين) — السبب من termination_reason، والتاريخ الحقيقيّ من terminated_at (يُختَم لحظة الإيقاف عبر تريغر، فلا يتذبذب بتعديلات لاحقة)
  endReason: string | null;
  /** فئةُ سبب الخروج (`termination_kind`) — لا تخلو لعضويّةٍ منتهية، ويحرس ذلك قيدُ القاعدة. */
  endKind: TerminationKind | null;
  endDate: string;
  /** يومُ الخروج خامًا بتوقيت الرياض (YYYY-MM-DD): نهايةُ فترة شهادة الخبرة المقترحة (٢٠٢٦-١٢-٢٠) */
  endRaw?: string | null;
  endAgo: string; // مدّة نسبيّة منذ الإنهاء («منذ ٣ أشهر»)
  /**
   * من أنهى العضوية — نصًّا معروضًا: الاسم، ويُلحَق به «· بحدّ الإنذارات» حين كان السحبُ آليًّا.
   *
   * ومصدرُه `activity_log` لا `profiles`: **الفاعل لا عمودَ له في الملفّ**، وسطرُه يُكتب في معاملة
   * الإنهاء نفسِها (`_apply_termination`) فهو أوثقُ ما يُقال. ومن أُنهيت عضويّته قبل هذا السجلّ
   * (زمنُ V1) لا فاعلَ له، فيُقال «غير مسجّل» ولا يُخترَع اسم.
   */
  endBy: string | null;
  /**
   * أجهزتُه التي يصلها إشعارُ أدِيب (محمد ٢٠٢٦-١٢-٠٤، لقسم الموارد البشريّة): فارغةٌ = لا يصله، و`null` = لم يُسأل
   * (غرفُ اللجان وغيرُها تبني صفوفَها بجلبٍ آخر فلا تحملها، والسطرُ يغيب عندها؛ وفشلُ القراءة كذلك لا يكسر الكشف).
   */
  push?: PushDevice[] | null;
  /**
   * هل تبلغ سلطةُ قارئ الشاشة هذا الصفّ؟ — جوابان من القاعدة لا من هنا: `members_in_my_reach`
   * تقرأ الحَكَمين نفسَيهما اللذين تقرؤهما الأفعال (`can_end_membership` · `can_edit_member_data`).
   * فالزرّ يغيب حيث يمنع الباب — إخفاءٌ **فوق** منعٍ لا بدلًا منه.
   *
   * ويفترقان في النفس: لا تُنهي عضويّتك، ولك أن تعدّل بياناتك.
   */
  canEnd: boolean;
  canEdit: boolean;
  /**
   * وجوابٌ ثالثٌ من القاعدة: هل يبلغ القارئُ **إنذارَ** هذا العضو (`can_issue_warning`)؟
   * قدرةُ الفعل ومدى السلطة معًا — فبند «إصدار إنذار» يغيب حيث يمنع الباب.
   */
  canWarn: boolean;
  /** عدد إنذاراته السارية — يُقال في نافذة الإصدار («عليه اثنان من ثلاثة»). */
  warnCount: number;
  /**
   * وجوابٌ رابع: هل يبلغ القارئُ إصدارَ **شهادة خبرة** له (`can_issue_certificate`)؟
   * والاقتراحان معه من القاعدة نفسها (`certificate_targets`) لا من هذه الشاشة: الاسمُ الذي
   * سيُرسَم والمسمّى كاملًا — فلا تخترع الواجهةُ لقطةً تخالف ما تكتبه الدالّة.
   */
  canCertify: boolean;
  certName: string | null;
  certPosition: string | null;
  /** شهاداته السارية — تحذيرُ النافذة من إصدارٍ ثانٍ. */
  certCount: number;
  /** لجنتُه بمعرّفها — لقطةٌ تُكتب في الإنذار (اسمُها وحده لا يكفي للكتابة). */
  committeeId: number | null;
  /**
   * اسمُ دوره الخام لا تسميتُه المعروضة — الشروط تُقرأ به: «عضو» تسمّي `committee_member`
   * و`hr_admin_member` و`qa_admin_member` معًا، فالمقارنة بالتسمية تخلط الثلاثة.
   */
  roleName: string | null;
  /**
   * وجوابٌ خامس: هل يبلغ القارئُ **نقلَ** هذا العضو إلى لجنةٍ أخرى؟ — شرطان من القاعدة
   * لا من هنا: `can_assign_role(actor,'committee_member')` (أيملك المفتاح أصلًا) و
   * `assignable_members` (أيطول هذا الشخصَ بعينه). ويُضاف إليهما شرطُ الشاشة الواحد:
   * أن يكون **عضوَ لجنةٍ** الآن — فقائدُ اللجنة ونائبُها منصبان يُنقلان من «تعيين المناصب»،
   * ولو نُقلا من هنا لسقطا عن قيادتهما صامتَين (`assign_position` تُخلي ما قبلها).
   */
  canMove: boolean;
  /**
   * **موقعُه الأخير قبل انتهاء عضويّته** — للسابقين وحدهم («عضو لجنة الرواة»)، ليُعرف من أين خرج (محمد ٢٠٢٦-١١-٠٢).
   * من آخر إسنادٍ أصيلٍ منتهٍ له في `user_roles` (الإنهاءُ يُطفئ الإسنادَ ولا يمحوه)؛ وعند تساوي الختم أعلاها رتبةً.
   */
  lastPosition?: string | null;
};

/** لجنةٌ تُصرّح بمقعد «عضو لجنة» — وجهةُ النقل. تُقرأ من `member_role_name` لا من قائمةٍ محفورة. */
export type MoveTarget = { id: number; name: string };

// مدّة نسبيّة عربيّة — date-fns بلغة ar (مصانة)، مع تلميع للإيجاز والنحو:
// حذف «تقريبًا» و«واحد/واحدة»، وتصحيح «يومان»→«يومين».
const agoPhrase = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return formatDistanceToNow(d, { addSuffix: true, locale: ar })
    .replace(/ تقريب\S*/g, "")
    .replace(/ واحدة/g, "")
    .replace(/ واحد/g, "")
    .replace(/يومان/g, "يومين")
    .trim();
};
/**
 * جلب الأعضاء من قاعدة البيانات الحيّة (خادميّ، عبر مفتاح الخدمة).
 * ويعود معهم **حدُّ الإنذارات** لأنّ بند «إصدار إنذار» يسكن قائمة العضو — والحدُّ من القاعدة
 * (`warning_limit`) لا رقمٌ محفورٌ في شاشة.
 */
/**
 * `only`: **عضوٌ واحدٌ بصفّه كاملًا** (صفحةُ الملفّ الشخصيّ، ٢٠٢٦-١٢-٠٤) — القارئُ نفسُه لا توأمٌ له (نمطُ `listVolunteers(only)`):
 * كلُّ استعلامٍ يخصّ الأشخاصَ يُقيَّد بمعرّفه، وتبقى المفرداتُ (الأدوار والأقسام واللجان) والمرايا (`members_in_my_reach` وأخواتها)
 * كما هي، فيُبنى صفُّه بالشروط نفسِها التي يُبنى بها في الكشف.
 */
/**
 * **أسماءُ المفردات لصفحة الملفّ** (`only` وحده، ٢٠٢٦-١٢-٠٤): الأدوارُ واللجانُ والأقسامُ يجلبها هذا القارئُ أصلًا، فتعود معه بدل أن
 * تجلبها الصفحةُ مرّةً ثانية. والكشفُ لا يطلبها فلا تُبنى له.
 */
export type MemberNames = { roles: Map<string, string>; committees: Map<number, string>; departments: Map<number, string> };

export async function getMembers(only?: string): Promise<{ members: MemberRow[]; warningLimit: number; moveTargets: MoveTarget[]; names?: MemberNames; error: string | null }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // تنقية المفتاح من أيّ محرف دخيل من اللصق (مسافات/اقتباس/محارف خفيّة) — JWT لا يحوي إلا هذه المحارف
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) {
    return { members: [], warningLimit: 3, moveTargets: [], error: "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم." };
  }
  const sb = createAdeebServiceClient(url, key);

  // هويّة القارئ — لتُسأل القاعدةُ عمّن تبلغه سلطتُه. بلا هويّة لا مدّ (آمنٌ افتراضًا).
  const me = await getCurrentAdmin();

  // من يصله إشعارُ أدِيب — بجانب الجلب لا داخله: إن فشلت قراءتُه غاب سطرُه وبقي الكشف
  const pushP = pushReach(sb);
  const [pRes, urRes, rRes, dRes, cRes, mdRes, reachRes, warnRes, limitRes, certRes, endRes, moveRes, mayMoveRes, pastRes] = await Promise.all([
    // `members` لا `profiles`: الجدولُ صار بيتَ كلِّ صاحبِ حساب بعد توحيد الهويّة، والعرضُ
    // ينخل من له تاريخُ انضمام. وهذا تبويبُ الحالات الصريح فيأخذ الأعضاء كلَّهم لا السارين.
    (only ? sb.from("members").select("id, full_name, email, phone, avatar_url, gender, account_status, joined_date, termination_reason, terminated_at, termination_kind").eq("id", only)
      : sb.from("members").select("id, full_name, email, phone, avatar_url, gender, account_status, joined_date, termination_reason, terminated_at, termination_kind")).order("joined_date", { ascending: false }),
    // الأصيلُ وحده (حيًّا أو مجمَّدًا): التكليفُ فوقه لا يُعدّ موضعَه في الكشف (20261010)
    (only ? sb.from("user_roles").select("user_id, role_name, department_id, committee_id, assigned_at").eq("user_id", only)
      : sb.from("user_roles").select("user_id, role_name, department_id, committee_id, assigned_at")).or("and(is_active.eq.true,is_acting.eq.false),frozen_by.not.is.null"),
    sb.from("roles").select("role_name, role_name_ar"),
    sb.from("departments").select("id, name_ar"),
    sb.from("committees").select("id, department_id, committee_name_ar, member_role_name, is_active"),
    only ? sb.from("member_details").select("user_id, academic_record_number, academic_degree, college, major, twitter_account, instagram_account, tiktok_account, linkedin_account").eq("user_id", only)
      : sb.from("member_details").select("user_id, academic_record_number, academic_degree, college, major, twitter_account, instagram_account, tiktok_account, linkedin_account"),
    me ? sb.rpc("members_in_my_reach", { p_actor: me.id }) : Promise.resolve({ data: null, error: null }),
    // ومن يبلغهم إنذارُه — مرآةٌ ثانية للسؤال نفسه بفعلٍ آخر (`can_issue_warning`)
    me ? sb.rpc("members_i_may_warn", { p_actor: me.id }) : Promise.resolve({ data: null, error: null }),
    sb.rpc("warning_limit"),
    // ومن تبلغهم شهادتُه — المرآة نفسها التي تقرؤها غرفة الشهادات، فالاقتراح واحدٌ في الموضعين
    me ? sb.rpc("certificate_targets", { p_actor: me.id }) : Promise.resolve({ data: null, error: null }),
    // ومن أنهى كلَّ عضويّة — سطرُ الإنهاء في السجلّ. `_apply_termination` وحدها تكتبه، وبابا الإنهاء
    // كلاهما يمرّان بها: قرارُ صاحبِ سلطة (`authority`) وسحبٌ آليٌّ ببلوغ حدّ الإنذارات (`warning_threshold`).
    (only ? sb.from("activity_log").select("user_id, target_id, details, created_at").eq("action_type", "terminate_membership").eq("target_id", only)
      : sb.from("activity_log").select("user_id, target_id, details, created_at").eq("action_type", "terminate_membership")).order("created_at", { ascending: false }),
    // ومن يبلغهم **نقلُه** — البِركة نفسُها التي يقرؤها تبويب التعيينات (`assignable_members`)،
    // مسؤولةً عن مقعد «عضو لجنة» بعينه. فلا حَكَمَ ثانٍ يُنسَخ في هذه الشاشة.
    me ? sb.rpc("assignable_members", { p_actor: me.id, p_role_name: "committee_member" }) : Promise.resolve({ data: null, error: null }),
    // وأيملك المفتاحَ أصلًا؟ — `committee_member` ليس من `own_unit_roles` لأحد، فالجواب واحدٌ
    // في كلّ اللجان ويُسأل مرّةً بلا نطاق (ومن قُيّد بوحدته غدًا سقط البند عنه، وهو الاتّجاه الآمن).
    me ? sb.rpc("can_assign_role", { p_actor: me.id, p_role_name: "committee_member", p_committee: null }) : Promise.resolve({ data: false, error: null }),
    // والإسناداتُ المنتهية الأصيلة — منها موقعُ العضو السابق الأخير (`lastPosition`)
    (only ? sb.from("user_roles").select("user_id, role_name, department_id, committee_id, assigned_at, ended_at").eq("user_id", only)
      : sb.from("user_roles").select("user_id, role_name, department_id, committee_id, assigned_at, ended_at")).eq("is_active", false).eq("is_acting", false),
  ]);

  const { reach: pushOf, error: pushErr } = await pushP;
  const firstErr = pRes.error || urRes.error || rRes.error || dRes.error || cRes.error || mdRes.error || reachRes.error || warnRes.error || certRes.error || endRes.error || moveRes.error || mayMoveRes.error || pastRes.error;
  if (firstErr) return { members: [], warningLimit: 3, moveTargets: [], error: firstErr.message };

  const reach = new Map(
    ((reachRes.data ?? []) as Array<{ user_id: string; may_end: boolean; may_edit: boolean }>)
      .map((r) => [r.user_id, r] as const),
  );
  const warnable = new Map(
    ((warnRes.data ?? []) as Array<{ user_id: string; active_count: number }>)
      .map((r) => [r.user_id, r] as const),
  );

  // من يجوز نقلُه (سلطةً) — ويبقى شرطُ الشاشة (أن يكون عضو لجنةٍ الآن) يُطبَّق مع كلّ صفّ.
  const movable = new Set((moveRes.data ?? []) as string[]);
  const mayMove = mayMoveRes.data === true;

  const certifiable = new Map(
    ((certRes.data ?? []) as Array<{
      user_id: string; suggested_name: string; position_title: string | null; issued_count: number;
    }>).map((r) => [r.user_id, r] as const),
  );

  // فاعلُ الإنهاء لكلّ عضو — الأحدث يفوز (الترتيب تنازليّ): من أُعيدت عضويّته ثمّ أُنهيت له سطران.
  const endedBy = new Map<string, { actor: string; at: string; auto: boolean }>();
  for (const r of (endRes.data ?? []) as Array<{ user_id: string; target_id: string; details: { source?: string } | null; created_at: string }>) {
    if (!endedBy.has(r.target_id)) endedBy.set(r.target_id, { actor: r.user_id, at: r.created_at, auto: r.details?.source === "warning_threshold" });
  }
  // واسمُه من القائمة نفسها لا باستعلامٍ ثانٍ: لا يُنهي إلّا ذو دورٍ حيّ (شرطُ `can_end_membership`)، فهو فيها.
  const nameById = new Map((pRes.data ?? []).map((p) => [p.id as string, p.full_name as string]));
  // وللعضو الواحد (`only`) القائمةُ هو وحدَه: فاعلو إنهائه يُقرؤون بأسمائهم هنا (سطرٌ أو سطران، لا الكشف)
  if (only) {
    const actors = [...new Set([...endedBy.values()].map((e) => e.actor))].filter((a) => !nameById.has(a));
    if (actors.length) {
      const { data } = await sb.from("members").select("id, full_name").in("id", actors);
      for (const a of data ?? []) nameById.set(a.id as string, a.full_name as string);
    }
  }

  const roleByName = new Map((rRes.data ?? []).map((r) => [r.role_name, r]));
  const deptById = new Map((dRes.data ?? []).map((d) => [d.id, d.name_ar as string]));
  const committeeDept = new Map((cRes.data ?? []).map((c) => [c.id, c.department_id as number | null]));
  const committeeName = new Map((cRes.data ?? []).map((c) => [c.id, c.committee_name_ar as string]));
  const detailsByUser = new Map((mdRes.data ?? []).map((d) => [d.user_id, d]));

  // أفضل دور نشط لكلّ عضو = الأعلى في الترتيب القياسيّ (بالاسم، لا برقم — أُعدم role_level).
  // الأصغر رتبةً = الأعلى؛ والمجهول (لا اسم له في الترتيب) يقع آخرًا فيخسر أمام أيّ دور معروف.
  const bestRole = new Map<string, { role_name: string; department_id: number | null; committee_id: number | null; rank: number }>();
  for (const ur of urRes.data ?? []) {
    const rank = roleRank(ur.role_name);
    const cur = bestRole.get(ur.user_id);
    if (!cur || rank < cur.rank) {
      bestRole.set(ur.user_id, { role_name: ur.role_name, department_id: ur.department_id, committee_id: ur.committee_id, rank });
    }
  }

  // آخرُ إسنادٍ منتهٍ لكلّ عضو: الأحدثُ ختمًا (انتهاؤه، وإلّا إسنادُه)، وعند التساوي — إسناداتٌ أُطفئت معًا بالإنهاء — أعلاها رتبةً.
  const lastRole = new Map<string, { role_name: string; department_id: number | null; committee_id: number | null; at: number; rank: number }>();
  for (const ur of pastRes.data ?? []) {
    const at = +new Date(String(ur.ended_at ?? ur.assigned_at ?? 0));
    const rank = roleRank(ur.role_name);
    const cur = lastRole.get(ur.user_id);
    if (!cur || at > cur.at || (at === cur.at && rank < cur.rank)) {
      lastRole.set(ur.user_id, { role_name: ur.role_name, department_id: ur.department_id, committee_id: ur.committee_id, at, rank });
    }
  }
  const pastLine = (id: string, gender: string | null): string | null => {
    const lr = lastRole.get(id);
    if (!lr) return null;
    const r = roleByName.get(lr.role_name);
    const unit = lr.committee_id != null
      ? committeeName.get(lr.committee_id) ?? null
      : lr.department_id != null ? deptById.get(lr.department_id) ?? null : null;
    return positionLine(r ? (r.role_name_ar ?? r.role_name) : null, unit, gender);
  };

  const members: MemberRow[] = (pRes.data ?? []).map((p) => {
    const br = bestRole.get(p.id);
    const role = br ? roleByName.get(br.role_name) : undefined;
    const deptId = br?.department_id ?? (br?.committee_id != null ? committeeDept.get(br.committee_id) ?? null : null);
    const md = detailsByUser.get(p.id);
    // فاعلُ **هذا** الإنهاء بعينه: `terminated_at` يُمحى عند الإعادة (تريغر `set_terminated_at`)، فبلا
    // ختمٍ لا فاعل؛ وسطرٌ أقدمُ من الختم أثرُ إنهاءٍ سابقٍ أُعيد بعده، فلا يُنسَب إلى الجاري.
    const ended = p.terminated_at ? endedBy.get(p.id) : undefined;
    const endedNow = ended && new Date(ended.at) >= new Date(String(p.terminated_at)) ? ended : undefined;
    const endByName = endedNow ? nameById.get(endedNow.actor) ?? null : null;
    return {
      id: p.id,
      name: p.full_name,
      email: p.email,
      phone: p.phone ?? null,
      avatar: p.avatar_url ?? null,
      gender: p.gender === "male" || p.gender === "female" ? p.gender : null,
      dept: deptId != null ? deptById.get(deptId) ?? null : null,
      // **شخصٌ لا مقعد**: رتبتُه كما هي، ووحدتُه من خانة إسناده وحدها — لا وحدةَ ملازمة
      // في طريقه، فلا ازدواجيّةَ تُسكَت ولا قاعدةَ تُنسى.
      committee: br?.committee_id != null ? committeeName.get(br.committee_id) ?? null : null,
      role: role ? (role.role_name_ar ?? role.role_name) : null,
      status: MEMBER_STATUS_OF[p.account_status] ?? "inactive",
      joined: fmtDateOnly(p.joined_date),
      joinedRaw: p.joined_date ?? "",
      college: md?.college ?? null,
      major: md?.major ?? null,
      degree: formatDegree(md?.academic_degree),
      degreeRaw: md?.academic_degree ?? null,
      recordNo: md?.academic_record_number ?? null,
      twitter: md?.twitter_account ?? null,
      instagram: md?.instagram_account ?? null,
      tiktok: md?.tiktok_account ?? null,
      linkedin: md?.linkedin_account ?? null,
      endReason: p.termination_reason ?? null,
      endKind: (p.termination_kind as TerminationKind | null) ?? null,
      endDate: fmtDateOnly(p.terminated_at ? String(p.terminated_at).slice(0, 10) : null),
      endRaw: p.terminated_at ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(String(p.terminated_at))) : null,
      endAgo: agoPhrase(p.terminated_at ?? null),
      // «بحدّ الإنذارات» تُقال مع الاسم لا بدلًا منه: صاحبُه أصدر الإنذار الثالث، والسحبُ بعده
      // حكمُ اللائحة لا قرارُه — فنسبتُه إليه وحده تُحمّله ما لم يفعل.
      push: pushErr ? null : pushOf.get(p.id) ?? [],
      endBy: endByName && endedNow?.auto ? `${endByName}، بحدّ الإنذارات` : endByName,
      canEnd: reach.get(p.id)?.may_end ?? false,
      canEdit: reach.get(p.id)?.may_edit ?? false,
      canWarn: warnable.has(p.id),
      warnCount: warnable.get(p.id)?.active_count ?? 0,
      canCertify: certifiable.has(p.id),
      certName: certifiable.get(p.id)?.suggested_name ?? null,
      certPosition: certifiable.get(p.id)?.position_title ?? null,
      certCount: certifiable.get(p.id)?.issued_count ?? 0,
      committeeId: br?.committee_id ?? null,
      roleName: br?.role_name ?? null,
      canMove: mayMove && br?.role_name === "committee_member" && movable.has(p.id),
      lastPosition: p.account_status === "suspended" && !br ? pastLine(p.id, p.gender ?? null) : null,
    };
  });

  // وجهاتُ النقل — كلّ لجنةٍ حيّةٍ تُصرّح بمقعد «عضو لجنة» (`seat_declared_by_unit` تفحصه
  // في القاعدة). فالإدارتان الإداريّتان تسقطان: مقعدُ عضوهما دورٌ آخر يُسنَد من «إدارتي».
  const moveTargets: MoveTarget[] = (cRes.data ?? [])
    .filter((c) => c.member_role_name === "committee_member" && c.is_active !== false)
    .map((c) => ({ id: c.id as number, name: (c.committee_name_ar as string) ?? `لجنة #${c.id}` }))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));

  const names: MemberNames | undefined = only
    ? {
        roles: new Map((rRes.data ?? []).map((r) => [r.role_name as string, (r.role_name_ar ?? r.role_name) as string])),
        committees: committeeName as Map<number, string>,
        departments: deptById as Map<number, string>,
      }
    : undefined;
  return { members, warningLimit: typeof limitRes.data === "number" ? limitRes.data : 3, moveTargets, names, error: null };
}
