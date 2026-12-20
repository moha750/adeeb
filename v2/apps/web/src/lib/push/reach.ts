import "server-only";
import type { createAdeebServiceClient } from "@adeeb/core";
import { deviceOfAgent, type PushDevice } from "./devices";

/**
 * **من يصله إشعارُ أدِيب، وعلى أيّ جهاز** (محمد ٢٠٢٦-١٢-٠٤) — لسجلَّي الأعضاء والمتطوّعين.
 *
 * يقرأ `push_subscriptions` بمفتاح الخدمة (لا سياسةَ عليه لأحد)، ويُخرج للحساب أجهزتَه بلا تكرار.
 * والصفوفُ تتبع الجلسة: من خرج من جهازه يُكنَس صفُّه عند أوّل إرسالٍ إليه (`push_targets`)، وما ردّته
 * خدمةُ الدفع ميّتًا يُحذف في `lib/push/send.ts`. فالجدولُ قراءةُ «من يصله» بلا كنس؛ ولا يُنادى
 * `push_targets` من هنا لأنّها تكتب (تحذف)، والقراءةُ لا تكتب.
 */
export async function pushReach(
  sb: ReturnType<typeof createAdeebServiceClient>,
): Promise<{ reach: Map<string, PushDevice[]>; error: string | null }> {
  const { data, error } = await sb.from("push_subscriptions").select("user_id, user_agent");
  if (error) return { reach: new Map(), error: error.message };
  const reach = new Map<string, PushDevice[]>();
  for (const row of (data ?? []) as Array<{ user_id: string; user_agent: string | null }>) {
    const d = deviceOfAgent(row.user_agent);
    const had = reach.get(row.user_id) ?? [];
    if (!had.includes(d)) reach.set(row.user_id, [...had, d]);
  }
  return { reach, error: null };
}
