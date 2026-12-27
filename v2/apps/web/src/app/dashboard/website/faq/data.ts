// يُستورَد فقط من مكوّنات خادميّة (page.tsx). المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import type { DeskCard } from "@/app/_components/deskQuestions";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // تنقية المفتاح من محارف دخيلة قد تلتصق عند اللصق (JWT لا يحوي إلا هذه)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

const KEY_HINT = "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم.";

/** `answer` الجوابُ كاملًا كما يقرؤه ديبو، و`card` هيئتُه على المكتب إن كانت له بطاقة */
export type FaqRow = { id: string; question: string; answer: string; onDesk: boolean; card: DeskCard | null };

/** الأسئلةُ كلُّها بترتيبها: ما على المكتب، وما يعرفه ديبو وحده */
export async function getFaqs(): Promise<{ faqs: FaqRow[]; error: string | null }> {
  const sb = service();
  if (!sb) return { faqs: [], error: KEY_HINT };
  const { data, error } = await sb.from("faq").select("id, question, answer, on_desk, card").order("order").order("created_at", { ascending: false })
    .returns<{ id: string; question: string; answer: string; on_desk: boolean; card: DeskCard | null }[]>();
  if (error) return { faqs: [], error: error.message };
  return { faqs: (data ?? []).map(({ on_desk, ...f }) => ({ ...f, onDesk: on_desk })), error: null };
}
