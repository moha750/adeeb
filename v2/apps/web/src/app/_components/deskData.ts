import "server-only";
import { createAdeebServerClient } from "@adeeb/core";
import { DESK_MAX, type DeskCard, type DeskQuestion } from "./deskQuestions";

/** بطاقاتُ المكتب بترتيبها. وإن تعذّرت القراءةُ فلا قسم، ولا تسقط الصفحة. */
export async function getDesk(): Promise<DeskQuestion[]> {
  const sb = createAdeebServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data } = await sb.from("faq").select("id, question, card").eq("on_desk", true).order("order").limit(DESK_MAX)
    .returns<{ id: string; question: string; card: DeskCard }[]>();
  return (data ?? []).map((f) => ({ id: f.id, question: f.question, ...f.card }));
}
