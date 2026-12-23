"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { revalidatePath } from "next/cache";
import { refreshStructurePage } from "@/lib/structurePage";
import { kickDispatch } from "@/lib/notifications/emit";
import { getCurrentAdmin } from "@/lib/auth";
import { describeCandidates, type ActingCandidate } from "@/lib/actingCandidates";
import { isCatalogIcon } from "@/lib/unitIconCatalog";

export type ActionResult = { ok: boolean; message: string; code?: string; currentUserId?: string };

/**
 * بوّابة أوّليّة للإسناد والإزالة — **ترشيحٌ سريع لا حكم**. الحكم الدقيق (أيّ دور
 * في أيّ نطاق) في القاعدة وحدها: `can_assign_role` تقرؤها `assign_position`
 * و`revoke_position` معًا. فمن مرّ من هنا بلا سلطةٍ حقيقيّة ردّته القاعدة.
 *
 * البابان: `assign_positions` (تُشتقّ من `position_authority` — من له صفُّ سلطةٍ له المفتاح) ·
 * `assign_unit_members` (قائد وحدةٍ يوزّع دور عضوها من شاشة «إدارتي»).
 */
const MAY_ASSIGN = ["assign_positions", "assign_unit_members"];
const mayAssign = (caps: readonly string[]) => caps.some((c) => MAY_ASSIGN.includes(c));

/** المسارات التي تعرض التعيينات — تُبطَل معًا بعد كلّ إسنادٍ أو إزالة (ومنها تبويبات
 *  الهويّة الثلاثة: تعرض ما يُسنَد ولو لم تُسنِده هي). */
const TOUCHED = [
  "/dashboard/members/structure", "/dashboard/members/assignments",
  "/dashboard/unit", "/dashboard/department", "/dashboard/committee",
  // وكشوفُ الأعضاء معها: صفُّ العضو يحمل دورَه ولجنتَه، فالإسناد (والنقلُ من قائمته) يغيّر ما تعرضه.
  "/dashboard/members/active", "/dashboard/members/suspended",
];
// والصفحةُ العلنيّة معها: تعرض المقاعدَ نفسَها (`lib/structurePage.ts`).
const revalidateAll = () => { TOUCHED.forEach((p) => revalidatePath(p)); refreshStructurePage(); };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

/**
 * إسناد/إحلال منصب — عبر الدالّة الذرّيّة assign_position (SECURITY DEFINER).
 * الدالّة تفرض الصلاحية والنطاق والتفرّد خادميًّا؛ نمرّر هويّة الأدمن كـ p_actor للتدقيق ودفاع العمق.
 */
export async function assignPosition(input: {
  userId: string;
  roleName: string;
  committeeId?: number | null;
  departmentId?: number | null;
  replace?: boolean;
  /** إقرارُ المنفّذ (المادة 17 من نظام الانتخابات): أهذا النقلُ بطلب صاحبه؟ يُسأل عنه حين يكون له
   *  ترشّحٌ قائم، فإن خرج به من نطاق مقعده انتهى ترشّحُه «بطلبه»، وبقي «بغير طلبه». غيابُه = بغير طلبه. */
  onRequest?: boolean;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية إدارة الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("assign_position", {
    p_actor: admin.id,
    p_user: input.userId,
    p_role_name: input.roleName,
    p_committee: input.committeeId ?? null,
    p_department: input.departmentId ?? null,
    p_replace: input.replace ?? false,
    // يُرسَل حين يُقال وحده: فالنداءُ بلا إقرار يبقى صالحًا قبل ترحيل الرابعة-ب وبعده.
    ...(input.onRequest === undefined ? {} : { p_on_request: input.onRequest }),
  });
  if (error) return { ok: false, message: `تعذّر الإسناد: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string; current_user_id?: string };
  // إشعارُ المنصب يولد في دالّة القاعدة نفسِها، ويوزَّع بعد الردّ (`NOTIFICATIONS-SYSTEM.md` §٤)
  if (r.ok) { revalidateAll(); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "تمّ." : "تعذّر الإسناد."), code: r.code, currentUserId: r.current_user_id };
}

/**
 * إزالة منصب — عبر `revoke_position`، نظيرة `assign_position`. إلغاء تفعيل لا حذف صلب،
 * وقد يسحب ترشّحًا انتخابيًّا نشطًا (تريغر قاعدة). رئيس أدِيب محميّ.
 *
 * كانت تحديثًا مباشرًا على `user_roles` بمفتاح الخدمة — فضوابطُ الإزالة تُكتب هنا وضوابطُ
 * الإسناد في القاعدة، وبابان لفعلين متناظرين يفترقان يومًا. الآن يقرأ الفعلان الحَكَم نفسه.
 */
export async function removePosition(input: {
  userId: string;
  roleName: string;
  committeeId?: number | null;
  /** إقرارُ المنفّذ: أهذه الإزالةُ بطلب صاحبها؟ (المادة 17، كأختها في `assignPosition`) */
  onRequest?: boolean;
  /** اللجنةُ التي يرجع إليها عضوُ الإدارة إن لم تكن له لجنةٌ سابقة (محمد ٢٠٢٦-١٢-٠٧، `removalDestination`) */
  toCommittee?: number | null;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية إدارة الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("revoke_position", {
    p_actor: admin.id,
    p_user: input.userId,
    p_role_name: input.roleName,
    p_committee: input.committeeId ?? null,
    ...(input.onRequest === undefined ? {} : { p_on_request: input.onRequest }),
    ...(input.toCommittee ? { p_to: input.toCommittee } : {}),
  });
  if (error) return { ok: false, message: `تعذّرت الإزالة: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) { revalidateAll(); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "تمّت الإزالة." : "تعذّرت الإزالة."), code: r.code };
}

/**
 * **أين يرجع من يُزال؟** (محمد ٢٠٢٦-١٢-٠٧) — تُسأل قبل التأكيد، فيقرأ المُخرِجُ «سترجع عضوةً في لجنة التصميم» قبل أن يضغط،
 * أو يختار اللجنةَ لعضو إدارةٍ لا لجنةَ سابقةَ له. القاعدةُ هي الحَكَم (`removal_destination`، الموضعُ نفسُه الذي يُرجِع منه
 * `revoke_position`)، والخادمُ يمرّر المنفّذَ من الجلسة وحدها.
 */
export type RemovalDestination = { backId: number | null; backName: string | null; needsPick: boolean; options: { id: number; name: string }[] };

export async function removalDestination(input: { userId: string; roleName: string; committeeId?: number | null }): Promise<
  { ok: true; data: RemovalDestination } | { ok: false; message: string }
> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية إدارة الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const { data, error } = await sb.rpc("removal_destination", {
    p_actor: admin.id, p_user: input.userId, p_role_name: input.roleName, p_committee: input.committeeId ?? null,
  });
  if (error) return { ok: false, message: `تعذّر معرفة وجهته: ${error.message}` };
  const r = (data ?? {}) as { back_id?: number | null; back_name?: string | null; needs_pick?: boolean; options?: { id: number; name: string }[] };
  return { ok: true, data: { backId: r.back_id ?? null, backName: r.back_name ?? null, needsPick: !!r.needs_pick, options: r.options ?? [] } };
}

/* ══ التكليف (20261010) ═════════════════════════════════════════════════════════════════
 * مقعدٌ مؤقّتٌ فوق المنصب الأصيل. الأبوابُ الثلاثة تنادي دوالَّ القاعدة بمفتاح الخدمة، وهي الحَكَم:
 * `assign_acting` و`extend_acting` و`end_acting`. والبوّابةُ هنا ترشيحٌ سريع كأخواتها، لا حكم. */

export type { ActingCandidate } from "@/lib/actingCandidates";

/**
 * بِركةُ التكليف لهذا الدور على يد هذا المُنفّذ — تُسأل عنها القاعدة (`actable_members`) لا تُحسَب هنا:
 * أعضاءٌ أحياء لا تكليفَ لهم الآن، تبلغهم يدُه، ولا يُكلَّف عضو إدارةٍ بمقعدٍ تشغيليّ. وتُجلب عند فتح
 * النافذة لأنّها تتبع الدور، ومعها موضعُ كلٍّ الأصيل (`describeCandidates`).
 */
export async function loadActingCandidates(roleName: string): Promise<{ ok: boolean; message?: string; members: ActingCandidate[] }> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية التكليف.", members: [] };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة).", members: [] };

  const pool = await sb.rpc("actable_members", { p_actor: admin.id, p_role_name: roleName });
  if (pool.error) return { ok: false, message: `تعذّر جلب المرشّحين: ${pool.error.message}`, members: [] };
  const r = await describeCandidates(sb, (pool.data ?? []) as string[]);
  if (r.error) return { ok: false, message: `تعذّر جلب المرشّحين: ${r.error}`, members: [] };
  return { ok: true, members: r.members };
}

/** تكليفٌ بمقعد — `assign_acting`. آخرُ يومٍ إلزاميّ إلّا على مقعدٍ مجمَّد (ينتهي بعودة صاحبه). */
export async function assignActing(input: {
  userId: string;
  roleName: string;
  committeeId?: number | null;
  departmentId?: number | null;
  until: string | null;
  freeze: boolean;
  reason: string;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية التكليف." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  if (input.reason.trim().length < 5) return { ok: false, message: "اكتب سبب التكليف، خمسة أحرفٍ فأكثر." };

  const { data, error } = await sb.rpc("assign_acting", {
    p_actor: admin.id,
    p_user: input.userId,
    p_role_name: input.roleName,
    p_committee: input.committeeId ?? null,
    p_department: input.departmentId ?? null,
    p_until: input.until,
    p_freeze: input.freeze,
    p_reason: input.reason.trim(),
  });
  if (error) return { ok: false, message: `تعذّر التكليف: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) { revalidateAll(); revalidatePath("/"); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "تمّ التكليف." : "تعذّر التكليف."), code: r.code };
}

/** تعديل آخر يومٍ في التكليف — `extend_acting`. والتابعُ لا تاريخ له (ينتهي بعودة صاحب المقعد). */
export async function extendActing(input: { rowId: number; until: string }): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية التكليف." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("extend_acting", { p_actor: admin.id, p_row: input.rowId, p_until: input.until });
  if (error) return { ok: false, message: `تعذّر التعديل: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) { revalidateAll(); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "عُدِّل آخر يوم." : "تعذّر التعديل."), code: r.code };
}

/** إنهاء التكليف قبل أجله — `end_acting`. يعود الأصيل المجمَّد، وينتهي التابعون. */
export async function endActing(input: { rowId: number }): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية التكليف." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("end_acting", { p_actor: admin.id, p_row: input.rowId });
  if (error) return { ok: false, message: `تعذّر الإنهاء: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) { revalidateAll(); revalidatePath("/"); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "انتهى التكليف." : "تعذّر الإنهاء."), code: r.code };
}

/**
 * توزيع الإشراف — `assign_supervision`. **ليست إسنادَ منصب:** لا تكتب في `user_roles` بل
 * في `committee_supervision`، وتشترط أن يكون العضو في الإدارة أصلًا (فالضمّ سابقٌ للتوزيع).
 * والحَكَم واحد: الدالّة تقرأ `can_assign_role` نفسها التي يقرؤها الإسناد.
 */
export async function assignSupervision(input: {
  userId: string;
  committeeId: number;
  unitId: number;
  replace?: boolean;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية توزيع الإشراف." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("assign_supervision", {
    p_actor: admin.id,
    p_user: input.userId,
    p_committee: input.committeeId,
    p_unit: input.unitId,
    p_replace: input.replace ?? false,
  });
  if (error) return { ok: false, message: `تعذّر التوزيع: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string; current_user_id?: string };
  if (r.ok) { revalidateAll(); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "تمّ." : "تعذّر التوزيع."), code: r.code, currentUserId: r.current_user_id };
}

/** سحب الإشراف — نظيرة `assignSupervision`، وتقرأ الحَكَم نفسه. حذفٌ صلب: تكليفٌ لا منصب. */
export async function revokeSupervision(input: {
  userId: string;
  committeeId: number;
  unitId: number;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية توزيع الإشراف." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("revoke_supervision", {
    p_actor: admin.id,
    p_user: input.userId,
    p_committee: input.committeeId,
    p_unit: input.unitId,
  });
  if (error) return { ok: false, message: `تعذّر السحب: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) { revalidateAll(); kickDispatch(); }
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "سُحب الإشراف." : "تعذّر السحب."), code: r.code };
}

/**
 * تحرير البيانات الوصفيّة لوحدة تنظيميّة — الأيقونةُ والوصفُ ورابطُ قروب الواتساب (الاسم غير قابل للتعديل).
 * والوصفُ والرابطُ إلزاميّان هنا وفي الإنشاء (المالك ٢٠٢٦-١٠-١١)، والأيقونةُ اختياريّة.
 * منخفض الخطر (لا يمسّ التعيينات ولا سلامة الهيكل). وبابُه نافذةُ «تعديل الوحدة» في «تعيين المناصب»
 * (٢٠٢٦-١٠-١٠)، والقفلُ `manage_positions` كما كان.
 *
 * والأيقونةُ للقسم واللجنة وحدهما (المجلسُ لا عمودَ له)، ومفتاحُها من مكتبة الأيقونات (`lib/unitIconCatalog.ts`)
 * أو فارغ: مفتاحٌ لا تعرفه المكتبةُ يُردّ هنا، فلا يُخزَّن ما سيُرسم عامًّا بلا علم صاحبه.
 */
export async function updateOrgUnit(input: {
  kind: "council" | "department" | "committee";
  id: string | number;
  description?: string | null;
  groupLink?: string | null;
  icon?: string | null;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.caps.includes("manage_positions")) return { ok: false, message: "لا تملك صلاحية تعديل الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  // الوصفُ والرابطُ إلزاميّان (المالك ٢٠٢٦-١٠-١١)
  const description = input.description?.trim() || null;
  const link = input.groupLink?.trim() || null;
  if (!description) return { ok: false, message: "الوصف مطلوب." };
  if (!link) return { ok: false, message: "رابط قروب الواتساب مطلوب." };
  if (!/^https?:\/\/\S+$/i.test(link)) return { ok: false, message: "رابط القروب غير صالح (يبدأ بـ http/https)." };

  if (input.icon !== undefined && input.kind === "council") return { ok: false, message: "المجلس لا أيقونةَ له." };
  if (input.icon != null && !isCatalogIcon(input.icon)) return { ok: false, message: "أيقونةٌ غير معروفة." };

  const patch: { description: string | null; group_link: string | null; icon?: string | null } = {
    description, group_link: link,
  };
  if (input.icon !== undefined) patch.icon = input.icon;
  const table = input.kind === "council" ? "councils" : input.kind === "department" ? "departments" : "committees";

  const { error } = await sb.from(table).update(patch).eq("id", input.id);
  if (error) return { ok: false, message: `تعذّر الحفظ: ${error.message}` };

  revalidatePath("/dashboard/members/structure");
  revalidatePath("/dashboard/members/assignments");
  refreshStructurePage();
  return { ok: true, message: "حُفظت البيانات." };
}

/**
 * **إنشاء وحدة** — قسمٌ في المجلس التشغيليّ، أو لجنةٌ في قسم (المالك ٢٠٢٦-١٠-١١). بابُه نافذةُ الوحدة نفسُها
 * في «تعيين المناصب»، وقفلُه `manage_positions` كالتعديل.
 *
 * والمقاعدُ لا تُنشأ هنا: تُشتقّ من الوحدة (`buildPositions`)، فالقسمُ الجديد يولد بمقعد منسّقٍ فارغ، واللجنةُ
 * بمقعدَي القائد والنائب فارغَين. واللجنةُ تأخذ مجلسَ قسمها (تريغرُ القاعدة يرفض المخالفة) ودورَي اللجان
 * التشغيليّة؛ فلجانُ المجلس الإداريّ (الإدارات) ليست من هذا الباب. والقسمُ آخرُ الأقسام ترتيبًا.
 */
export async function createOrgUnit(input: {
  kind: "department" | "committee";
  name: string;
  departmentId?: number | null;
  description?: string | null;
  groupLink?: string | null;
  icon?: string | null;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.caps.includes("manage_positions")) return { ok: false, message: "لا تملك صلاحية تعديل الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 60) return { ok: false, message: "الاسم بين 3 و60 حرفًا." };
  const description = input.description?.trim() || null;
  const link = input.groupLink?.trim() || null;
  if (!description) return { ok: false, message: "الوصف مطلوب." };
  if (!link) return { ok: false, message: "رابط قروب الواتساب مطلوب." };
  if (!/^https?:\/\/\S+$/i.test(link)) return { ok: false, message: "رابط القروب غير صالح (يبدأ بـ http/https)." };
  if (input.icon != null && !isCatalogIcon(input.icon)) return { ok: false, message: "أيقونةٌ غير معروفة." };
  const meta = { description, group_link: link, icon: input.icon ?? null };

  if (input.kind === "department") {
    const last = await sb.from("departments").select("display_order").order("display_order", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
    if (last.error) return { ok: false, message: `تعذّر الحفظ: ${last.error.message}` };
    const { error } = await sb.from("departments").insert({ name_ar: name, council_id: "executive", display_order: (last.data?.display_order ?? 0) + 1, ...meta });
    if (error) return { ok: false, message: error.code === "23505" ? "يوجد قسمٌ بهذا الاسم." : `تعذّر الحفظ: ${error.message}` };
  } else {
    if (input.departmentId == null) return { ok: false, message: "اللجنة تُضاف إلى قسم." };
    const dept = await sb.from("departments").select("id, council_id").eq("id", input.departmentId).eq("is_active", true).maybeSingle();
    if (dept.error) return { ok: false, message: `تعذّر الحفظ: ${dept.error.message}` };
    if (!dept.data) return { ok: false, message: "القسم غير موجود." };
    const { error } = await sb.from("committees").insert({
      committee_name_ar: name, department_id: dept.data.id, council_id: dept.data.council_id,
      leader_role_name: "committee_leader", member_role_name: "committee_member", supervises: false, ...meta,
    });
    if (error) return { ok: false, message: error.code === "23505" ? "توجد لجنةٌ بهذا الاسم." : `تعذّر الحفظ: ${error.message}` };
  }

  revalidateAll();
  return { ok: true, message: input.kind === "department" ? "أُضيف القسم." : "أُضيفت اللجنة." };
}

/* ══ دفعاتُ المناصب (٢٠٢٦-١٠-٢٣) ══════════════════════════════════════════════════════════
 * عدّةُ نقلاتٍ تُطبَّق معًا أو لا يُطبَّق منها شيء — `create_position_batch`، والقاعدةُ هي الحَكَم: كلُّ نقلةٍ تمرّ
 * بـ`assign_position` نفسِها، وتُفحص الدفعةُ كاملةً قبل التنفيذ. «يسري في» يجعلها مجدولة، والسببُ سجلٌّ داخليّ. */

/** `onRequest`: إقرارُ المنفّذ لكلّ نقلة، أهي بطلب صاحبها (المادة 17). تحمله النقلةُ إلى القاعدة كما هو. */
export type BatchMoveInput = {
  userId: string; roleName: string; committeeId: number | null; departmentId: number | null; onRequest?: boolean;
};

export async function applyPositionBatch(input: {
  moves: BatchMoveInput[];
  effectiveOn: string | null;
  reason: string;
}): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية إدارة الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  if (!input.moves.length) return { ok: false, message: "لا نقلات في الدفعة." };
  if (input.effectiveOn && !/^\d{4}-\d{2}-\d{2}$/.test(input.effectiveOn)) return { ok: false, message: "تاريخ السريان غير صالح." };

  const { data, error } = await sb.rpc("create_position_batch", {
    p_actor: admin.id,
    p_moves: input.moves,
    p_reason: input.reason.trim() || undefined,
    p_effective_on: input.effectiveOn ?? undefined,
  });
  if (error) return { ok: false, message: `تعذّر التطبيق: ${error.message}` };

  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string; status?: string; changed?: number };
  if (!r.ok) return { ok: false, message: r.message ?? "تعذّر التطبيق.", code: r.code };
  revalidateAll();
  if (r.status === "scheduled") return { ok: true, message: "جُدولت النقلات، وتُطبَّق في يومها." };
  kickDispatch();
  return { ok: true, message: input.moves.length > 1 ? "طُبّقت النقلات كلُّها." : "تمّ الإسناد بنجاح." };
}

/** إلغاءُ دفعةٍ مجدولة — منشئُها والرئيسان (`cancel_position_batch`). */
export async function cancelPositionBatch(input: { id: number }): Promise<ActionResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !mayAssign(admin.caps)) return { ok: false, message: "لا تملك صلاحية إدارة الهيكلة." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const { data, error } = await sb.rpc("cancel_position_batch", { p_actor: admin.id, p_batch: input.id });
  if (error) return { ok: false, message: `تعذّر الإلغاء: ${error.message}` };
  const r = (data ?? {}) as { ok?: boolean; message?: string; code?: string };
  if (r.ok) revalidatePath("/dashboard/members/assignments");
  return { ok: !!r.ok, message: r.message ?? (r.ok ? "أُلغيت الدفعة." : "تعذّر الإلغاء."), code: r.code };
}
