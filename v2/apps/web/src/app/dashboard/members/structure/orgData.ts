import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { getCurrentAdmin } from "@/lib/auth";
import { positionLine } from "@/lib/positionLabel";
import type { RawCouncil, RawDept, RawCommittee, RawRole, RawUserRole, RawProfile, RawSupervision } from "./model";

export type OrgData = {
  councils: RawCouncil[];
  departments: RawDept[];
  committees: RawCommittee[];
  roles: RawRole[];
  /** من يجلس الآن: الأصيل الحيّ والتكليف الحيّ معًا (قد يكون للعضو صفّان، 20261010). */
  userRoles: RawUserRole[];
  /** الأصيلُ المجمَّد بتكليف: غائبٌ عن مقعده، والمقعدُ محجوزٌ له. لا يجلس في الوحدات؛ يقرؤه كرتُ المنصب وحده. */
  frozenRoles: RawUserRole[];
  profiles: RawProfile[];
  supervision: RawSupervision[];
  members: { id: string; name: string; avatar: string | null; gender: "male" | "female" | null; held: string | null; heldRole: string | null }[]; // لمنتقي الإسناد (بأفتار وموضعٍ حاليّ)
  error: string | null;
};

/** جلب هيكلة أدِيب كاملةً (خادميّ، عبر مفتاح الخدمة) — يُشارَك بين عارض الهيكلة وتبويب التعيينات. */
export async function getOrgData(): Promise<OrgData> {
  const empty = { councils: [], departments: [], committees: [], roles: [], userRoles: [], frozenRoles: [], profiles: [], supervision: [], members: [] };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) {
    return { ...empty, error: "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم." };
  }
  const sb = createAdeebServiceClient(url, key);

  // بِركةُ المنتقي تُسأل عنها القاعدة لا تُحسَب هنا: `assignable_members` تردّ من يجوز لهذا
  // المُنفّذ أن يُسنِد إليه — بحَكَمها هي (`can_assign_role`). ولو نُسخ الحكم إلى هنا لصار
  // للنظام حَكَمان يفترقان أوّلَ تغييرٍ في السلطات. والهويّة من `getCurrentAdmin` فتسري معاينة
  // «انظر بعين» على البِركة كما تسري على سائر الشاشة.
  const me = await getCurrentAdmin();

  const [c, d, com, r, ur, p, sup, pool] = await Promise.all([
    sb.from("councils").select("id, name_ar, head_role_name, description, group_link"),
    sb.from("departments").select("id, name_ar, display_order, description, group_link, icon").eq("is_active", true),
    sb.from("committees").select("id, committee_name_ar, department_id, council_id, leader_role_name, fallback_leader_role_name, member_role_name, supervises, description, group_link, icon").eq("is_active", true),
    sb.from("roles").select("id, role_name, role_name_ar, council_type, is_elected, membership_kind, vote_weight, holder_uniqueness, home_committee_id, prerequisite_role_name, requires_membership"),
    // الحيّ (أصيلًا كان أو تكليفًا) والمجمَّد معًا، ثمّ يُفرَزان أدناه
    sb.from("user_roles").select("id, user_id, role_name, committee_id, department_id, is_active, is_acting, acting_until, acting_parent_id, frozen_by, assigned_at").or("is_active.eq.true,frozen_by.not.is.null"),
    sb.from("members").select("id, full_name, avatar_url, gender, account_status"),
    // الإشراف جدولُه — لا صفوفُ المناصب. عضو الإدارة مُسنَدٌ إلى إدارته، وإشرافُه على
    // لجان التنفيذيّ علاقةٌ أخرى (20260731).
    sb.from("committee_supervision").select("committee_id, unit_id, supervisor_id, assigned_at"),
    me ? sb.rpc("assignable_members", { p_actor: me.id }) : Promise.resolve({ data: [] as string[], error: null }),
  ]);

  const error = c.error || d.error || com.error || r.error || ur.error || p.error || sup.error || pool.error;
  if (error) return { ...empty, error: error.message };

  // بِركةُ الإسناد = ما ردّته `assignable_members` للمُنفّذ: النشطون ممّن لا تحجبهم عنه
  // `position_authority.blocked_roles`. فلا يظهر لقائد الإدارة رئيسُ أدِيب ولا رئيسُ
  // المجلس التشغيليّ — **والظهور نفسه خطأ**، لا يكفي أن تردّه القاعدة بعد الاختيار.
  //
  // وهي تحمل بابَي الردّ معًا: الحالة (تريغر `enforce_assignment_status` — المعلَّق يُضمّ
  // إلى لجنةٍ عضوًا ولا يُسنَد منصبًا، والموقوف لا شيء)، والسلطة (جدول `position_authority`).
  //
  // ولا يُطرَح شاغلو المناصب لمجرّد شغلهم: عضويّة اللجنة نفسها منصب، ومنها يُرقَّى القادة.
  // لكنّ **من يملك التعيين في المقعد يملك إخلاءه** (20261010): لا يظهر للمُنفّذ صاحبُ مقعدٍ
  // لا يملكه، إلّا عضو اللجنة؛ فقائد الضمان لا يرى المنسّقين ولا أعضاء الموارد.
  //
  // أمّا **شرطُ المقعد** (منصبٌ بعينه، أو العضويّة لعضو الإدارة) فيضيّق البِركة لمقعدٍ بعينه،
  // وتطبّقه كلُّ شاشةٍ على مقعدها من `Position.prerequisite`/`requiresMembership` — بيانٌ
  // تقرؤه، لا حُكمٌ تستنسخه.
  //
  // ومن أراد **ضمّ** معلَّقٍ إلى لجنته فبِركتُه أوسع من هذه بحكم القاعدة — تُبنى في شاشتها
  // من `profiles` مباشرةً بحالتها، لا تُوسَّع هذه فتصير بِركةً واحدةً لقاعدتين.
  const allowed = new Set((pool.data ?? []) as string[]);

  // **الهيكلةُ تقول العضويّةَ السارية.** إنهاءُ العضوية يكتب الحالةَ في `profiles` ولا يمسّ
  // `user_roles` (`_apply_termination`)، والمعلَّقُ يُضمّ إلى لجنته عضوًا قبل أن يُكمل تسجيله —
  // فصفُّ الإسناد يبقى `is_active` في الحالتين، ولولا هذا الحدُّ لبقي الموقوف في كشف لجنته
  // كأنّه لم يغادر ولحُسب المعلَّق حاضرًا.
  //
  // والنخلُ **في المصدر لا في الشاشات**: كلُّ من يقرأ هذه البِركة (الهيكلة · التعيينات ·
  // إدارتي · قسمي · لجنتي) يرى الكشفَ نفسه والعددَ نفسه، فلا يُرصَّع مرشِّحٌ في كلِّ غرفة
  // ثمّ تُنسى غرفة. ومن أراد غيرَ الساري فبابُه صريح: «الموقوفون» و«قيد الإكمال» يُبنيان
  // من `getMembers` بحالتهما، والإنذاراتُ والشهاداتُ تقرآن سجلَّ من غادر عن قصد.
  const serving = new Set((p.data ?? []).filter((x) => x.account_status === "active").map((x) => x.id));
  const seated = (ur.data ?? []).filter((x) => serving.has(x.user_id));
  const userRoles = seated.filter((x) => x.is_active);
  const frozenRoles = seated.filter((x) => !x.is_active && x.frozen_by != null);
  //
  // ويحمل كلٌّ منهم **موضعه الحاليّ**: اسمًا للعرض (`held`) واسمَ دورٍ للشرط (`heldRole`).
  // يُبنى ممّا جُلب أصلًا (لا استعلامَ زائد)، من **الأصيل** وحده: للعضو أصيلٌ واحد (حيًّا أو مجمَّدًا)،
  // والتكليفُ فوقه لا يُعدّ موضعَه (20261010).
  const comAr = new Map((com.data ?? []).map((x) => [x.id, x.committee_name_ar]));
  const deptAr = new Map((d.data ?? []).map((x) => [x.id, x.name_ar]));
  // **شخصٌ لا مقعد**: رتبتُه كما هي، ووحدتُه من خانة إسناده (20260811)
  const roleAr = new Map((r.data ?? []).map((x) => [x.role_name, x.role_name_ar || x.role_name]));
  const genderOf = new Map((p.data ?? []).map((x) => [x.id, x.gender as string | null]));
  const held = new Map<string, string>();
  const heldRole = new Map<string, string>();
  for (const row of [...userRoles, ...frozenRoles]) {
    if (row.is_acting || held.has(row.user_id)) continue;
    const unitName = row.committee_id != null ? comAr.get(row.committee_id) ?? null
      : row.department_id != null ? deptAr.get(row.department_id) ?? null
        : null;
    held.set(row.user_id, positionLine(roleAr.get(row.role_name), unitName, genderOf.get(row.user_id)) ?? "");
    heldRole.set(row.user_id, row.role_name);
  }

  const members = (p.data ?? [])
    .filter((x) => x.full_name && allowed.has(x.id))
    .map((x) => ({ id: x.id, name: x.full_name as string, avatar: x.avatar_url ?? null, gender: x.gender === "male" || x.gender === "female" ? x.gender : null, held: held.get(x.id) ?? null, heldRole: heldRole.get(x.id) ?? null }))
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));

  return {
    councils: c.data ?? [],
    departments: d.data ?? [],
    committees: com.data ?? [],
    roles: r.data ?? [],
    userRoles,
    frozenRoles,
    profiles: p.data ?? [],
    supervision: sup.data ?? [],
    members,
    error: null,
  };
}
