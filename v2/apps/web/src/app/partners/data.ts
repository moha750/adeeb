import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";

/**
 * قارئُ صفحة الشركاء: أرقامُ النادي وأعمالُه، بمفتاح الخدمة وبلا جلسة (الصفحةُ للعموم، وما تقرؤه أعدادٌ وأعمالٌ منشورة لا بياناتُ أحد).
 * وكلُّ رقمٍ تعذّرت قراءتُه يغيب ولا يُكتب صفرًا.
 */
function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

export type PartnerWork = { id: string; title: string; category: string | null; image_url: string | null; link_url: string | null };
/**
 * **الأعمالُ الستّة التي يراها الراعي، بترتيب محمد** (٢٠٢٦-١٢-٠٥): إبداع بجريرة، بُرعم، صناعة المحتوى الإبداعيّ، بيت الثقافة، ظهير بالظهيرة،
 * نِيام. بمعرّفاتها لا بأسمائها (الاسمُ يُصحَّح فلا يضيع العمل)، وما حُذف منها يغيب ولا يكسر الصفحة. والبقيّةُ في «كلّ أعمالنا».
 */
const SHOWCASE = [
  "d3172192-8195-4dc8-a34a-bae288769f39",
  "7aaf9213-9804-41c6-8712-29b1026c12e5",
  "bbeabd66-1684-4cb4-87af-4b6e43bb31bf",
  "9f03609f-d494-4cf7-ba5a-d459ea979f5c",
  "05e9282d-7795-4d66-8de1-6bcbf8e7e666",
  "84138c74-4a04-4038-bfbd-2013d962c150",
];

export type PartnersData = {
  /** كلُّ حضورٍ سُجّل في فعاليّات أدِيب (`activity_reservations.attended_at`)، فيكبر مع كلّ فعاليّة */
  attended: number | null;
  /** كلُّ من فتح حسابًا في أدِيب (`auth.users`، بلا نوعٍ ولا منزلة): مجتمعُ أدِيب الذي يصله الراعي، ويكبر مع كلّ تسجيل */
  community: number | null;
  works: PartnerWork[];
};

export async function getPartnersPage(): Promise<PartnersData> {
  const sb = service();
  if (!sb) return { attended: null, community: null, works: [] };
  const [att, people, works] = await Promise.all([
    sb.from("activity_reservations").select("id", { count: "exact", head: true }).not("attended_at", "is", null),
    // العددُ وحده من رأس الصفحة الأولى (`x-total-count`)، بلا قراءة حسابٍ واحد
    sb.auth.admin.listUsers({ page: 1, perPage: 1 }),
    sb.from("works").select("id,title,category,image_url,link_url").in("id", SHOWCASE),
  ]);
  return {
    attended: att.error ? null : att.count ?? null,
    community: people.error ? null : ("total" in people.data ? (people.data as { total?: number }).total || null : null),
    works: ((works.data ?? []) as PartnerWork[]).sort((a, b) => SHOWCASE.indexOf(a.id) - SHOWCASE.indexOf(b.id)),
  };
}
