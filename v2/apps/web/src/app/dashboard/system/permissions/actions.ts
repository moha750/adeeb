"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { PERMS } from "./vocab";

export type PermResult = { ok: boolean; message: string };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

const isGrants = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 200 && v.every((x) => typeof x === "string");

/**
 * **من يحمل هذه الصلاحية؟** يُكتب الجوابُ كلُّه دفعةً: الكتابةُ الوحيدة على `role_permissions` من الواجهة، وتمرّ من دالّةٍ واحدة
 * (`set_permission_grants`) تكتب المنحَ وسطرَ السجلّ معًا أو لا تكتب شيئًا.
 *
 * والحارسُ مرّتان: هنا بقدرة صاحب الجلسة، وفي القاعدة بمعرّفه. وفيها ما لا يُتجاوَز: لا تُسحب «الصلاحيات والسلطة» من رئيس أدِيب، ولا
 * نطاقَ لمن مقعدُه واحد، ومن فتح النافذة على حالٍ قديمة لا يكتب فوق غيره (`before`).
 */
export async function savePermissionGrants(input: { perm: string; before: string[]; after: string[] }): Promise<PermResult> {
  const admin = await getCurrentAdmin();
  if (!admin || !admin.caps.includes("manage_permissions")) return { ok: false, message: "لا تملك صلاحية إدارة الصلاحيات." };
  if (!PERMS.some((p) => p.key === input?.perm) || !isGrants(input.before) || !isGrants(input.after)) return { ok: false, message: "اختيار غير صحيح." };

  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data, error } = await sb.rpc("set_permission_grants", { p_actor: admin.id, p_key: input.perm, p_before: input.before, p_after: input.after });
  if (error) return { ok: false, message: `تعذّر الحفظ: ${error.message}` };
  const res = data as PermResult;
  if (res.ok) revalidatePath("/dashboard/system/permissions");
  return { ok: res.ok, message: res.message };
}
