import "server-only";
import type { createAdeebServiceClient } from "@adeeb/core";

/** حدُّ صفوف الطلب الواحد في Supabase: ما زاد عليه يسقط **بلا خطأ** */
const PAGE = 1000;
/** والمعرّفاتُ في الرابط لا في الجسم: دفعاتٌ لا رابطٌ يطول حتى يُردّ */
const CHUNK = 200;
type Failure = { message: string } | null;

/** كلُّ الصفوف صفحةً صفحة. والاستعلامُ يُرتَّب بما لا يتكرّر، وإلّا سقط صفٌّ بين صفحتين أو تكرّر */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: Failure }>): Promise<{ data: T[]; error: Failure }> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) return { data: [], error };
    out.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGE) return { data: out, error: null };
  }
}

/**
 * **إجاباتُ المشاركات كلُّها** (٢٠٢٦-١٢-٢٣): كانت تُقرأ في طلبٍ واحد، فاستبيانٌ بمئتي مشاركةٍ وستّة أسئلة يتجاوز الألف وتنقص إجاباتُه في
 * الصفحة وفي ملفّها بلا تنبيه. ولم يبلغها استبيانٌ بعد (أكبرُها ٢١٠ إجابات يومَ كُتب هذا).
 */
export async function answersOf<T>(sb: ReturnType<typeof createAdeebServiceClient>, responseIds: number[], columns: string): Promise<{ data: T[]; error: Failure }> {
  const parts: number[][] = [];
  for (let i = 0; i < responseIds.length; i += CHUNK) parts.push(responseIds.slice(i, i + CHUNK));
  const read = await Promise.all(parts.map((ids) => allRows<T>((from, to) =>
    sb.from("survey_answers").select(columns).in("response_id", ids).order("id").range(from, to) as unknown as PromiseLike<{ data: T[] | null; error: Failure }>)));
  const failed = read.find((r) => r.error);
  return failed ? { data: [], error: failed.error } : { data: read.flatMap((r) => r.data), error: null };
}
