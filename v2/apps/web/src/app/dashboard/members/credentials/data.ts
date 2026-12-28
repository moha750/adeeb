import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { getCurrentAdmin } from "@/lib/auth";

/** من يغيّر صاحبُ الجلسة بياناتِ دخولهم: تقوله القاعدة (`credential_targets`)، فلا تعرض الغرفةُ اسمًا يُردّ عنده الحفظ. */
export async function getCredentialTargets(): Promise<{ ids: Set<string>; error: string | null }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  const me = await getCurrentAdmin();
  if (!url || !key || !me) return { ids: new Set(), error: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const { data, error } = await createAdeebServiceClient(url, key).rpc("credential_targets", { p_actor: me.id });
  return { ids: new Set((data ?? []) as string[]), error: error?.message ?? null };
}
