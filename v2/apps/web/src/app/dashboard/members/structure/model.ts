// نموذج هيكلة أدِيب — بناء الشجرة من صفوف القاعدة (نقيّ، بلا استيراد خادميّ، قابل للاختبار).
//
// كلّ رابطٍ هنا مقروءٌ من عمودٍ مُصرَّح، لا مستنتَج ولا محفور:
//   councils.head_role_name     -> من يرأس المجلس
//   committees.leader_role_name -> من يقود الوحدة   · member_role_name -> من يمثّل عضويّتها
//   committees.council_id       -> أيّ مجلس تتبع     · departments.council_id
//   roles.membership_kind       -> عضوٌ في المجلس (يجلس ويقرّر) أم تابعٌ لفرعه (تحته لا فيه)
//
// الفرق الأخير هو ما يجعل «من في المجلس التشغيليّ؟» يعطي ٨ لا ١٥١.
// الترتيب بالاسم عبر roleRank — أُعدم role_level، فالهُويّة لا العدد.
import { roleRank } from "@/lib/roleOrder";
// اسم المنصب = الرتبة + وحدته الأمّ. مصدرٌ واحد لا تُركَّب الجملة في كلّ موضع.
import { positionParts, seatName } from "@/lib/positionLabel";

export type RawCouncil = { id: string; name_ar: string | null; head_role_name: string; description: string | null; group_link: string | null };
export type RawDept = { id: number; name_ar: string | null; display_order: number | null; description: string | null; group_link: string | null; icon?: string | null };
export type RawCommittee = { id: number; committee_name_ar: string | null; department_id: number | null; council_id: string; leader_role_name: string; member_role_name: string; supervises?: boolean;
  /** مقعدٌ يقود الوحدةَ ما دام مقعدُ قائدها خاليًا (`exec_leader_01_seat`، ٢٠٢٦-١٢-٢١): للإدارة التنفيذيّة الرئيسُ التنفيذيّ. */
  fallback_leader_role_name?: string | null; description: string | null; group_link: string | null; icon?: string | null };
export type RawRole = { id: number; role_name: string; role_name_ar: string | null; council_type: string | null; is_elected: boolean | null; membership_kind: string; vote_weight: number; holder_uniqueness: string; home_committee_id: number | null; prerequisite_role_name: string | null; requires_membership: boolean };
// والتكليف (20261010): صفُّ التكليف حيٌّ بجانب الأصيل (`is_acting`)، والأصيلُ المجمَّد منطفئٌ يُحجَز
// لصاحبه (`frozen_by` = صفُّ تكليفه). الحقول اختياريّة: من لا يجلبها يرى الأصيلَ وحده كما كان.
export type RawUserRole = {
  user_id: string; role_name: string; committee_id: number | null; department_id: number | null;
  id?: number; is_acting?: boolean; acting_until?: string | null; acting_parent_id?: number | null; frozen_by?: number | null;
  /** بدءُ الإسناد: به تُرسَم مدّةُ التكليف في «تعيين المناصب». */
  assigned_at?: string | null;
};
export type RawProfile = { id: string; full_name: string | null; avatar_url: string | null; gender: string | null; account_status: string | null };
// الإشراف: عضو إدارةٍ إداريّة (`unit_id`) يتابع لجنةً تنفيذيّة (`committee_id`) ليس **فيها**.
// جدولٌ مستقلّ منذ 20260731 — كان صفَّ منصبٍ يكذب بأنّه عضوٌ في تلك اللجنة.
export type RawSupervision = { committee_id: number; unit_id: number; supervisor_id: string; /** بدءُ الإشراف — «منذ…» في صفّ القيادة */ assigned_at?: string | null };

// وحدة تنظيميّة قابلة لتحرير بياناتها الوصفيّة (وصف + رابط قروب)
export type UnitMeta = { kind: "council" | "department" | "committee"; id: string | number; name: string; desc: string | null; link: string | null };

// كلّ ظهور = تعيين واحد (شخص في منصب ضمن نطاق) — لا شخص واحد
export type Holder = {
  userId: string;
  name: string;
  avatar: string | null;
  gender: "male" | "female" | null;
  roleName: string;
  /** رتبتُه مجرّدةً كما في `roles.role_name_ar` — «عضو» · «قائد». */
  roleAr: string;
  /** وحدةُ إسناده باسمها — تُقال معه **حين يُعرَض خارج وحدته** (المشرفان)، وتُسكت داخلها. */
  unitName: string | null;
  committeeId: number | null;
  departmentId: number | null;
  /** صفُّ الإسناد في `user_roles`: به يُمدَّد التكليف ويُنهى. */
  rowId?: number | null;
  /** بدءُ الإسناد (`assigned_at`) — «منذ…» في صفّ القيادة (٢٠٢٦-١١-٠٣). */
  since?: string | null;
  /** تكليفٌ لا أصيل (20261010): آخرُ يومه، أو صاحبُ المقعد المجمَّد الذي ينتهي التكليف بعودته، وبدؤه (`since`). */
  acting?: { until: string | null; awaits: string | null; since?: string | null } | null;
  /** أصيلٌ مجمَّد: المقعدُ محجوزٌ له وهو مكلَّفٌ في غيره، حتى آخر يوم تكليفه (`until`). */
  frozen?: { until: string | null } | null;
};

export type CommitteeNode = {
  id: number;
  name: string;
  kind: "operational" | "admin";
  desc: string | null;
  link: string | null;
  /** اسم مقعد القيادة كما تُصرّح به الوحدة (`leader_role_name`) — **يُقال فارغًا كان أو مشغولًا**:
   *  «قائد اللجنة» اسمُ مقعدٍ لا وصفُ شخص، ومن لا يعرف الألقاب لا يتعلّمها من الأسماء وحدها. */
  leaderRoleAr: string;
  /** أمنتخَبٌ مقعدُها أم معيَّن (`roles.is_elected`) — تُقرأ منه لغةُ الفارغ: «لم يُنتخب» أو «لم يُعيَّن». */
  leaderElected: boolean;
  leader: Holder | null;
  /**
   * المقعدُ الذي يقودها مباشرةً حين يخلو مقعدُ قائدها (`fallback_leader_role_name`)، أو `null` لوحدةٍ لا بديلَ لها.
   * للإدارة التنفيذيّة: الرئيسُ التنفيذيّ، فهي ذراعُه المباشرة قادها قائدٌ أو لم يقدها (محمد ٢٠٢٦-١٢-٢١).
   */
  directSeat: string | null;
  /** القائدُ الظاهر شاغلُ المقعد البديل لا قائدٌ في مقعدها: مقعدُها خالٍ فيقودها صاحبُ `directSeat`. */
  leaderIsDirect: boolean;
  deputy: Holder | null;
  // لكلّ لجنة مشرفان مستقلّان — واحد من كلّ إدارة. يفرضه فهرس المقعد في
  // `committee_supervision` (لجنة + إدارة)، لا تفرّدُ منصبٍ في `user_roles`.
  // والمشرف ليس **في** اللجنة: `committeeId` عنده إدارتُه هو (حيث انتماؤه فعلًا).
  hrOverseer: Holder | null;
  qaOverseer: Holder | null;
  members: Holder[];
  total: number;
};

export type DepartmentNode = {
  id: number;
  name: string;
  desc: string | null;
  link: string | null;
  /** اسم مقعد التنسيق وحالُه — كنظيرَيه في اللجنة (المقعد يُسمّى ولو خلا). */
  headRoleAr: string;
  headElected: boolean;
  head: Holder | null;
  committees: CommitteeNode[];
  total: number;
};

export type CouncilInfo = { id: string; name: string; desc: string | null; link: string | null };

// مقعدٌ في هيئة المجلس: دورٌ عضويّته member — فارغًا كان أو مشغولًا.
// (الفارغ يُعرض أيضًا: منصبٌ قائمٌ لا شاغل له إخفاؤه يكذب.)
export type CouncilSeat = {
  roleName: string;
  roleAr: string;
  isHead: boolean;
  isElected: boolean;
  voteWeight: number;
  holders: Holder[];
};

// المجلس هيئةٌ لا حاوية: له رئيسٌ وأعضاءٌ يجلسون، وفرعٌ يقع تحته.
export type CouncilBody = CouncilInfo & {
  headRoleName: string;
  headRoleAr: string;
  head: Holder | null;
  seats: CouncilSeat[];
  memberCount: number;      // من يجلس في المجلس
  subordinateCount: number; // من يقع تحت فرعه
};

// لا حقل `president` هنا: رئيس أدِيب عضوٌ في المجلس الإداريّ ورئيسُه، تقوله
// القاعدة (council_type + membership_kind + head_role_name) — فيظهر في مقاعده
// لا في قسمٍ محفورٍ فوق الشجرة. مصدرٌ واحد لا اثنان.
export type StructureModel = {
  administrative: CouncilBody & { committees: CommitteeNode[] };
  executive: CouncilBody & { departments: DepartmentNode[] };
  // الإدارة ليست لجنة — وإن سكنت جدولها. تُعدّ على حدة أو نكذب بالرقم.
  stats: { councils: number; administrations: number; departments: number; committees: number; assignments: number; people: number };
};

// ما بقي من الأسماء المحفورة. ذاب سبعةٌ منها حين صارت القاعدة تقول ما كانت
// تقوله: الرئاسة في head_role_name، والقيادة في leader_role_name، والعضويّة في
// member_role_name، والمجلس في council_type + membership_kind.
// والباقيان دورٌ لا تُصرّح به وحدةٌ بعد:
//   deptHead — القسم لا يحمل عمود «دور منسّقه» (يُشتقّ من department_id في التعيين)
//   deputy   — نائب اللجنة لا عمود له في committees
// لو أضيف departments.head_role_name وcommittees.deputy_role_name، ذابا أيضًا.
const R = {
  deptHead: "department_head",
  deputy: "deputy_committee_leader",
} as const;

/**
 * اسم **المقعد**: رتبتُه ووحدتُه الملازمة إن كانت له. يُقال فارغًا كان أو مشغولًا، فلا
 * إسنادَ يُقرأ منه — وبه وحده يفترق «قائد إدارة الموارد البشرية» عن «قائد» اللجنة.
 *
 * ولا يُستعمل لشخص: وحدةُ الشخص من خانة إسناده (`Holder.unitName`).
 */
function roleTitler(roles: RawRole[], committees: RawCommittee[]): (roleName: string) => string {
  const roleByName = new Map(roles.map((r) => [r.role_name, r]));
  const committeeName = new Map(committees.map((c) => [c.id, c.committee_name_ar]));
  return (roleName: string) => {
    const r = roleByName.get(roleName);
    if (!r) return roleName;
    return seatName(r.role_name_ar ?? r.role_name, r.home_committee_id != null ? committeeName.get(r.home_committee_id) ?? null : null);
  };
}

function buildHolders(roles: RawRole[], committees: RawCommittee[], userRoles: RawUserRole[], profiles: RawProfile[], departments: RawDept[] = []): Holder[] {
  const roleByName = new Map(roles.map((r) => [r.role_name, r]));
  const comName = new Map(committees.map((c) => [c.id, c.committee_name_ar]));
  const depName = new Map(departments.map((d) => [d.id, d.name_ar]));
  const profileById = new Map(profiles.map((p) => [p.id, p]));
  // التكليف: صفُّ التكليف بمعرّفه، وصاحبُ كلّ مقعدٍ مجمَّد بمعرّف التكليف الذي جمّده.
  const rowById = new Map(userRoles.filter((u) => u.id != null).map((u) => [u.id as number, u]));
  const ownerOfFreeze = new Map(userRoles.filter((u) => u.frozen_by != null).map((u) => [u.frozen_by as number, u.user_id]));
  const holders: Holder[] = [];
  for (const ur of userRoles) {
    const role = roleByName.get(ur.role_name);
    if (!role) continue;
    const prof = profileById.get(ur.user_id);
    holders.push({
      userId: ur.user_id,
      name: prof?.full_name ?? "—",
      avatar: prof?.avatar_url ?? null,
      gender: prof?.gender === "male" || prof?.gender === "female" ? prof.gender : null,
      roleName: role.role_name,
      // **شخصٌ لا مقعد**: رتبتُه مجرّدةً، ووحدتُه من خانة إسناده — لا وحدةَ ملازمة في طريقه
      roleAr: role.role_name_ar ?? role.role_name,
      unitName: ur.committee_id != null ? comName.get(ur.committee_id) ?? null
        : ur.department_id != null ? depName.get(ur.department_id) ?? null
          : null,
      committeeId: ur.committee_id,
      departmentId: ur.department_id,
      rowId: ur.id ?? null,
      since: ur.assigned_at ?? null,
      acting: ur.is_acting
        ? {
            until: ur.acting_until ?? null,
            awaits: ur.acting_parent_id != null
              ? profileById.get(ownerOfFreeze.get(ur.acting_parent_id) ?? "")?.full_name ?? null
              : null,
            since: ur.assigned_at ?? null,
          }
        : null,
      frozen: ur.frozen_by != null ? { until: rowById.get(ur.frozen_by)?.acting_until ?? null } : null,
    });
  }
  return holders;
}

/**
 * عقدةُ كلّ لجنةٍ (وإدارة) بمعرّفها — **مصدرٌ واحد لشكل اللجنة** تقرؤه الشجرةُ الكاملة
 * وتبويبا «لجنتي» و«قسمي». يُستخرَج من `buildStructure` لا يُنسَخ عنه: من أراد لجنةً
 * واحدة لا يبني الهرم كلَّه ثمّ يفتّش فيه — ولا تسقط منه لجنةٌ بلا قسم (تلك تسقط من
 * التعشيش لا من هذه الخريطة).
 */
export function committeeNodes(
  committees: RawCommittee[],
  roles: RawRole[],
  userRoles: RawUserRole[],
  profiles: RawProfile[],
  supervision: RawSupervision[],
): Map<number, CommitteeNode> {
  // المجمَّد غائبٌ عن مقعده حتى يعود، فلا يُجلَس في الوحدة (20261010)؛ يقوله كرتُ المنصب وحده.
  const holders = buildHolders(roles, committees, userRoles, profiles).filter((h) => !h.frozen);
  const titleOf = roleTitler(roles, committees);
  const roleByName = new Map(roles.map((r) => [r.role_name, r]));
  const inCommittee = (cid: number) => holders.filter((h) => h.committeeId === cid);

  // مقاعد الإشراف: (اللجنة + دورُ عضو الإدارة المُشرِفة) ← مشرفُها. الدور يُقرأ من
  // `member_role_name` لإدارته، فلا اسمَ محفورًا هنا.
  const profileById = new Map(profiles.map((p) => [p.id, p]));
  const committeeById = new Map(committees.map((c) => [c.id, c]));
  const overseers = new Map<string, Holder>();
  for (const s of supervision) {
    const unit = committeeById.get(s.unit_id);
    if (!unit) continue;
    const prof = profileById.get(s.supervisor_id);
    overseers.set(`${s.committee_id}|${unit.member_role_name}`, {
      userId: s.supervisor_id,
      name: prof?.full_name ?? "—",
      avatar: prof?.avatar_url ?? null,
      gender: prof?.gender === "male" || prof?.gender === "female" ? prof.gender : null,
      roleName: unit.member_role_name,
      // يُعرَض داخل لجنةٍ ليس منها، فرتبتُه وحدها لا تكفي — وحدتُه تُقال معه
      roleAr: roleByName.get(unit.member_role_name)?.role_name_ar ?? unit.member_role_name,
      unitName: unit.committee_name_ar,
      committeeId: unit.id, // إدارتُه هو — لا اللجنة التي يشرف عليها
      departmentId: null,
      since: s.assigned_at ?? null,
    });
  }
  const overseerOf = (committeeId: number, memberRoleName: string): Holder | null =>
    overseers.get(`${committeeId}|${memberRoleName}`) ?? null;

  const node = (c: RawCommittee): CommitteeNode => {
    const inside = inCommittee(c.id);
    // القائد = من يشغل الدور الذي تُصرّح الوحدة بأنه يقودها (committees.leader_role_name).
    // يعمل للإدارات واللجان سواءً — لا حالة خاصّة ولا مطابقة اسم.
    // فإن خلا مقعدُه وللوحدة مقعدٌ بديل (`fallback_leader_role_name`) قادها شاغلُ البديل حيث كان، ومقعدُه عامّ بلا وحدة:
    // الإدارةُ التنفيذيّة يقودها الرئيسُ التنفيذيّ ما خلا مقعدُ قائدها (محمد ٢٠٢٦-١٢-٢١؛ وكان مقعدُه قائدَها وحده منذ ٢٠٢٦-١٠-١٠).
    // والسطرُ الثالث يُبقي القراءةَ القديمة صحيحةً (مقعدُ القيادة نفسُه عامّ) إلى أن يُطبَّق الترحيل.
    const global = (role: string) => holders.find((h) => h.roleName === role && h.committeeId === null && h.departmentId === null) ?? null;
    const own = inside.find((h) => h.roleName === c.leader_role_name) ?? global(c.leader_role_name);
    const direct = !own && c.fallback_leader_role_name ? global(c.fallback_leader_role_name) : null;
    const leader = own ?? direct;
    const deputy = inside.find((h) => h.roleName === R.deputy) ?? null;
    // مشرفان مستقلّان: الموارد والضمان — لكلّ إدارة مشرفها على هذه اللجنة. يُقرآن من
    // جدول الإشراف: المشرف عضوٌ في إدارته لا في هذه اللجنة، فلا يُعدّ في أعضائها.
    const hrOverseer = overseerOf(c.id, "hr_admin_member");
    const qaOverseer = overseerOf(c.id, "qa_admin_member");
    const skip = new Set<string>([c.leader_role_name, R.deputy, ...(c.fallback_leader_role_name ? [c.fallback_leader_role_name] : [])]);
    const exclude = new Set([leader?.userId, deputy?.userId].filter(Boolean) as string[]);
    // `committee_id` واحدٌ في معناه لكلّ صفّ: الوحدة التي هذا المقعد فيها. فأعضاء الإدارة
    // مُسنَدون إليها كأعضاء اللجنة إلى لجنتهم — لا فرعَ ولا إزالةَ تكرار.
    const members = inside.filter((h) => !skip.has(h.roleName) && !exclude.has(h.userId));
    return {
      id: c.id,
      name: c.committee_name_ar ?? `لجنة #${c.id}`,
      kind: c.council_id === "administrative" ? "admin" : "operational",
      desc: c.description ?? null,
      link: c.group_link ?? null,
      // فإن قادها البديلُ قيل مقعدُه هو («الرئيس التنفيذي») لا مقعدُها الخالي
      leaderRoleAr: titleOf(direct ? (c.fallback_leader_role_name as string) : c.leader_role_name),
      leaderElected: !!roleByName.get(c.leader_role_name)?.is_elected,
      leader,
      directSeat: c.fallback_leader_role_name ?? null,
      leaderIsDirect: !!direct,
      deputy,
      hrOverseer,
      qaOverseer,
      members,
      total: (leader ? 1 : 0) + (deputy ? 1 : 0) + members.length,
    };
  };

  return new Map(committees.map((c) => [c.id, node(c)]));
}

export function buildStructure(
  councils: RawCouncil[],
  departments: RawDept[],
  committees: RawCommittee[],
  roles: RawRole[],
  userRoles: RawUserRole[],
  profiles: RawProfile[],
  supervision: RawSupervision[],
): StructureModel {
  const holders = buildHolders(roles, committees, userRoles, profiles).filter((h) => !h.frozen);
  const byRole = (name: string) => holders.filter((h) => h.roleName === name);
  const firstOf = (name: string) => byRole(name)[0] ?? null;
  const roleByName = new Map(roles.map((r) => [r.role_name, r]));
  const titleOf = roleTitler(roles, committees);
  const nodes = committeeNodes(committees, roles, userRoles, profiles, supervision);

  // هيئة المجلس تُبنى من القاعدة: رئيسه من head_role_name، وأعضاؤه كلّ دورٍ
  // عضويّته member في هذا المجلس. لا قائمة محفورة — أضِف دورًا عضوًا غدًا فيظهر.
  const councilBody = (id: string, fallback: string): CouncilBody => {
    const c = councils.find((x) => x.id === id);
    const headRole = c ? roleByName.get(c.head_role_name) : undefined;
    const seats: CouncilSeat[] = roles
      .filter((r) => r.council_type === id && r.membership_kind === "member")
      .sort((a, b) => roleRank(a.role_name) - roleRank(b.role_name))
      .map((r) => ({
        roleName: r.role_name,
        roleAr: titleOf(r.role_name),
        isHead: r.role_name === c?.head_role_name,
        isElected: !!r.is_elected,
        voteWeight: r.vote_weight,
        holders: byRole(r.role_name),
      }));
    return {
      id,
      name: c?.name_ar ?? fallback,
      desc: c?.description ?? null,
      link: c?.group_link ?? null,
      headRoleName: c?.head_role_name ?? "",
      headRoleAr: headRole ? titleOf(headRole.role_name) : c?.head_role_name ?? "—",
      head: c ? firstOf(c.head_role_name) : null,
      seats,
      memberCount: new Set(seats.flatMap((s) => s.holders.map((h) => h.userId))).size,
      subordinateCount: new Set(
        roles
          .filter((r) => r.council_type === id && r.membership_kind === "subordinate")
          .flatMap((r) => byRole(r.role_name).map((h) => h.userId)),
      ).size,
    };
  };

  const nodeOf = (c: RawCommittee): CommitteeNode => nodes.get(c.id) as CommitteeNode;

  const operational = committees.filter((c) => c.council_id !== "administrative");
  const adminCommittees = committees
    .filter((c) => c.council_id === "administrative")
    .map(nodeOf);

  const sortedDepts = [...departments].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999));
  const departmentNodes: DepartmentNode[] = sortedDepts.map((d) => {
    const head = holders.find((h) => h.roleName === R.deptHead && h.departmentId === d.id) ?? null;
    const comNodes = operational.filter((c) => c.department_id === d.id).map(nodeOf);
    return {
      id: d.id,
      name: d.name_ar ?? `قسم #${d.id}`,
      desc: d.description ?? null,
      link: d.group_link ?? null,
      headRoleAr: titleOf(R.deptHead),
      headElected: !!roleByName.get(R.deptHead)?.is_elected,
      head,
      committees: comNodes,
      total: comNodes.reduce((s, c) => s + c.total, 0),
    };
  });

  const administrative = councilBody("administrative", "المجلس الإداري");
  const executive = councilBody("executive", "المجلس التشغيلي");

  return {
    administrative: { ...administrative, committees: adminCommittees },
    executive: { ...executive, departments: departmentNodes },
    stats: {
      councils: councils.length,
      administrations: adminCommittees.length,
      departments: departments.length,
      committees: operational.length,
      assignments: holders.length,
      people: new Set(holders.map((h) => h.userId)).size,
    },
  };
}

// ============================================================
// المناصب — قائمة مسطّحة لكلّ منصب قياديّ (لتبويب «تعيين المناصب» الغنيّ)
// ============================================================
export type Position = {
  key: string;
  roleName: string;
  roleAr: string;
  scope: string; // نصّ النطاق: «قيادة النادي» / «قسم …» / «لجنة …»
  // المجلس كما تقوله القاعدة (roles.council_type). لا «قيادة النادي» — كانت
  // تصنيفًا محفورًا لا وجود له في القاعدة، ورئيسُ أدِيب عضوٌ في المجلس الإداريّ.
  council: "executive" | "administrative";
  committeeId: number | null;
  departmentId: number | null;
  // الشاغلون — جمعٌ لا مفرد: منصبٌ كـ«عضو إدارة الموارد البشرية» يقبل أكثر من شاغل،
  // ولو حُفظ مفردًا لاختفى الثاني بلا أثر (وهو ما كان يقع).
  holders: Holder[];
  // منصب مفرد (يُستبدَل لا يُضاف). لا يُحفر هنا: مصدره `roles.holder_uniqueness`
  // في القاعدة — يقرؤه `assign_position` وحارسُ الجدول والواجهة من مكانٍ واحد.
  singleton: boolean;
  elected: boolean; // منتخَب (منسّق قسم/قائد/نائب) مقابل معيَّن
  // وزن صوت شاغل المنصب في الانتخابات (roles.vote_weight). قرارٌ يُرى وأنت تُسنِد،
  // لا يُكتشف في انتخاب: قائدة الموارد تزن 3.0 ونظيرتها في الضمان 1.0 — سياسةٌ مقصودة.
  voteWeight: number;
  councilMember: boolean; // يجلس في المجلس ويقرّر (membership_kind='member') لا تابعٌ لفرعه
  // شرطُ المقعد: منصبٌ بعينه يجب أن يشغله المرشّح قبله (لا مقعدَ يشترطه منذ 20261010).
  // مصدره `roles.prerequisite_role_name`، تقرؤه القاعدة والمنتقي من مكانٍ واحد.
  prerequisite: string | null;
  prerequisiteAr: string | null;
  // شرطُ العضويّة: لا يُسنَد إلّا لعضوٍ في أدِيب الآن، أيًّا كان مقعده — لا لمتطوّعٍ ولا لزائر
  // (عضو الإدارة، قرار محمد 20261010). مصدره `roles.requires_membership`.
  requiresMembership: boolean;
  /** يقبل التكليف (20261010): لا تكليف في عضو الموارد ولا عضو الضمان (جهتا رقابة)، ولا في حساب النادي.
   *  وما سوى ذلك تحكمه القاعدة (`assign_acting`). */
  actable?: boolean;
};

/** مقاعدُ لا تكليفَ فيها — توأمُ `NOT_ACTABLE` في `assign_acting`. */
const NOT_ACTABLE = new Set(["adeeb_admin", "hr_admin_member", "qa_admin_member"]);

export function buildPositions(
  councils: RawCouncil[],
  departments: RawDept[],
  committees: RawCommittee[],
  roles: RawRole[],
  userRoles: RawUserRole[],
  profiles: RawProfile[],
): Position[] {
  const holders = buildHolders(roles, committees, userRoles, profiles);
  const roleByName = new Map(roles.map((r) => [r.role_name, r]));
  const ar = roleTitler(roles, committees);
  const el = (rn: string) => !!roleByName.get(rn)?.is_elected;
  // صفات الدور تُقرأ من الكتالوج لا تُحفر في كلّ موضع إنشاء
  const traits = (rn: string) => ({
    voteWeight: roleByName.get(rn)?.vote_weight ?? 1,
    councilMember: roleByName.get(rn)?.membership_kind === "member",
    prerequisite: roleByName.get(rn)?.prerequisite_role_name ?? null,
    prerequisiteAr: roleByName.get(rn)?.prerequisite_role_name ? ar(roleByName.get(rn)!.prerequisite_role_name as string) : null,
    requiresMembership: roleByName.get(rn)?.requires_membership ?? false,
    actable: !NOT_ACTABLE.has(rn),
  });

  // كلّ من يشغل هذا الدور في هذا النطاق — لا أوّلُهم. المفرد يعطي واحدًا بطبعه
  // (تحرسه القاعدة)، والمتعدّد يعطي ما عنده كاملًا.
  const holdersOf = (rn: string, opts?: { committeeId?: number; departmentId?: number }) =>
    holders.filter((h) =>
      h.roleName === rn &&
      (opts?.committeeId == null || h.committeeId === opts.committeeId) &&
      (opts?.departmentId == null || h.departmentId === opts.departmentId),
    );

  // التفرّد يقوله الكتالوج: 'multi' وحدها تقبل أكثر من شاغل.
  const isSingle = (rn: string) => (roleByName.get(rn)?.holder_uniqueness ?? "multi") !== "multi";

  const out: Position[] = [];

  // مقاعد المجالس تُقرأ من القاعدة لا من جدولٍ محفور. الجدول القديم كان يكذب
  // في صفّين: يضع الرئيس في «قيادة النادي» (تصنيفٌ لا وجود له)، والرئيسَ التنفيذيّ
  // في المجلس التشغيليّ — وهو عضوٌ في الإداريّ ويرأس التنفيذيّ (head_role_name).
  // فالعضويّة والمجلس يقولهما العمودان.
  const councilName = (id: string) => councils.find((c) => c.id === id)?.name_ar ?? id;
  for (const r of roles.filter((x) => x.membership_kind === "member" && x.council_type).sort((a, b) => roleRank(a.role_name) - roleRank(b.role_name))) {
    // المقاعد ذات النطاق (منسّق قسم/قائد/نائب) تُبنى أدناه بنطاقها، لا هنا
    if (["department_head", "committee_leader", "deputy_committee_leader"].includes(r.role_name)) continue;
    const council = r.council_type as Position["council"];
    out.push({
      key: r.role_name, roleName: r.role_name, roleAr: ar(r.role_name),
      // مقعدٌ له إدارةٌ أمّ (قائد الموارد البشريّة/الجودة) يُسنَد فيها — والقاعدة ترفضه بلا لجنة
      scope: councilName(council), council, committeeId: r.home_committee_id ?? null, departmentId: null,
      holders: holdersOf(r.role_name), singleton: isSingle(r.role_name), elected: el(r.role_name), ...traits(r.role_name),
    });
  }

  const sortedDepts = [...departments].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999));
  for (const d of sortedDepts) {
    // كرتُ المنصب يضع الرتبةَ في سطرٍ ونطاقَها في سطر، فلا يصلهما نصًّا — فالقطعتان
    // تُبنيان من المصدر الواحد (`positionParts`) لا من نصٍّ يُركَّب هنا.
    const name = positionParts(ar("department_head"), d.name_ar ?? `قسم #${d.id}`).scope ?? (d.name_ar ?? `قسم #${d.id}`);
    out.push({ key: `head-${d.id}`, roleName: "department_head", roleAr: ar("department_head"), scope: name, council: "executive", committeeId: null, departmentId: d.id, holders: holdersOf("department_head", { departmentId: d.id }), singleton: isSingle("department_head"), elected: el("department_head"), ...traits("department_head") });
  }

  const operational = committees.filter((c) => c.council_id !== "administrative").sort((a, b) => a.id - b.id);
  for (const c of operational) {
    const name = c.committee_name_ar ?? `لجنة #${c.id}`;
    out.push({ key: `lead-${c.id}`, roleName: "committee_leader", roleAr: ar("committee_leader"), scope: name, council: "executive", committeeId: c.id, departmentId: null, holders: holdersOf("committee_leader", { committeeId: c.id }), singleton: isSingle("committee_leader"), elected: el("committee_leader"), ...traits("committee_leader") });
    out.push({ key: `dep-${c.id}`, roleName: "deputy_committee_leader", roleAr: ar("deputy_committee_leader"), scope: name, council: "executive", committeeId: c.id, departmentId: null, holders: holdersOf("deputy_committee_leader", { committeeId: c.id }), singleton: isSingle("deputy_committee_leader"), elected: el("deputy_committee_leader"), ...traits("deputy_committee_leader") });
    // ولا مقعدَ إشرافٍ هنا: الإشراف ليس منصبًا يُسنَد في هذه اللجنة، بل تكليفٌ لعضو إدارةٍ
    // أخرى — مقاعدُه في «توزيع الإشراف» ومصدرُها `committee_supervision` (20260731).
  }

  return out;
}
