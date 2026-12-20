import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { getDepartedInMyWatch, getSupervisedUserIds } from "@/lib/mySupervision";
import { getMyScope } from "@/lib/myScope";

/**
 * **من يبلغ ملفَّ شخصٍ، ومن أيّ غرفة** (صفحةُ الملفّ الشخصيّ، ٢٠٢٦-١٢-٠٤). الصفحةُ تُفتح من الغرف الأربع التي كان زرُّ «الملفّ الشخصيّ»
 * فيها يفتح النافذة، ولكلّ غرفةٍ مسارُها تحتها (`<الغرفة>/<المعرّف>`) فيقول الفتاتُ والعودةُ من أين جاء القارئ. والحكمُ حكمُ تلك الغرفة
 * نفسِها، لا قاعدةٌ جديدة: الحارسُ (`denyUnless`) يفتح الباب، وهذا يقول أيقع الشخصُ في نطاقها.
 * - **سجلُّ الأعضاء** (`view_members`): كلُّ عضو، والسابقُ لصاحب `view_suspended_members` وحده (الغرفةُ لا ترسله إلى غيره).
 * - **من أشرف عليهم**: شاغلو مقاعد لجانه (`getSupervisedUserIds`)، ومن غادرها أثناء ولايته (`getDepartedInMyWatch`)، ومشرفوها (وجوهُ صفّ القيادة).
 * - **قسمي**: شاغلو مقاعد لجان قسمه، ومنسّقُه، ومشرفو لجانه.
 * - **لجنتي**: شاغلو مقاعد لجنته، ومشرفوها.
 * والسابقُ خارج «من أشرف عليهم» لا يُبلَغ: الغرفُ الثلاث تُسقطه من كشفها.
 */
export type ProfileRoom = "members" | "supervised" | "department" | "committee";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

/** شاغلو مقاعد لجانٍ بعينها ومشرفوها (ومنسّقُ القسم إن طُلب) — مقاعدُ الكشف ووجوهُ صفّ القيادة معًا */
async function unitPeople(committees: number[], departmentId?: number): Promise<Set<string> | null> {
  const sb = service();
  if (!sb) return null;
  if (!committees.length && departmentId == null) return new Set();
  const [seats, sups, head] = await Promise.all([
    committees.length ? sb.from("user_roles").select("user_id").in("committee_id", committees).eq("is_active", true) : Promise.resolve({ data: [], error: null }),
    committees.length ? sb.from("committee_supervision").select("supervisor_id").in("committee_id", committees) : Promise.resolve({ data: [], error: null }),
    departmentId != null ? sb.from("user_roles").select("user_id").eq("department_id", departmentId).eq("is_active", true) : Promise.resolve({ data: [], error: null }),
  ]);
  if (seats.error || sups.error || head.error) return null;
  return new Set([
    ...((seats.data ?? []) as { user_id: string }[]).map((r) => r.user_id),
    ...((sups.data ?? []) as { supervisor_id: string }[]).map((r) => r.supervisor_id),
    ...((head.data ?? []) as { user_id: string }[]).map((r) => r.user_id),
  ]);
}

/**
 * أيبلغ القارئُ هذا الشخصَ من هذه الغرفة؟ `former`: عضويّتُه منتهية. وفشلُ القراءة جوابُه «لا» (آمنٌ افتراضًا، كـ`lib/auth.ts`).
 */
export async function reaches(room: ProfileRoom, viewer: { id: string; caps: readonly string[] }, target: string, former: boolean): Promise<boolean> {
  if (room === "members") return !former || viewer.caps.includes("view_suspended_members");

  if (room === "supervised") {
    const [mine, departed] = await Promise.all([getSupervisedUserIds(viewer.id), getDepartedInMyWatch(viewer.id)]);
    if (mine.error || departed.error) return false;
    if (departed.ids.has(target)) return true;
    if (former) return false;
    if (mine.ids.has(target) || target === viewer.id) return true;
    // ومشرفو لجانه (نظيرُه في الإدارة الأخرى): وجوهُهم في صفّ القيادة تفتح ملفّاتهم
    const sb = service();
    if (!sb) return false;
    const { data, error } = await sb.from("committee_supervision").select("committee_id").eq("supervisor_id", viewer.id);
    if (error) return false;
    const people = await unitPeople([...new Set((data ?? []).map((r) => r.committee_id as number))]);
    return !!people?.has(target);
  }

  if (former) return false;
  const scope = await getMyScope(viewer.id);

  if (room === "department") {
    if (!scope.department) return false;
    const sb = service();
    if (!sb) return false;
    const { data, error } = await sb.from("committees").select("id").eq("department_id", scope.department.id).eq("is_active", true);
    if (error) return false;
    const people = await unitPeople((data ?? []).map((c) => c.id as number), scope.department.id);
    return !!people?.has(target);
  }

  if (!scope.committee) return false;
  const people = await unitPeople([scope.committee.id]);
  return !!people?.has(target);
}
