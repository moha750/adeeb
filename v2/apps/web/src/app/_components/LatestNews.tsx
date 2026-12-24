import { createAdeebServerClient, toLatinDigits } from "@adeeb/core";
import { AR_NEWS, arCount, type ArForms } from "@/lib/arabicCount";
import { fmtDate, fmtHijri, fmtMonthYear, fmtWeekday } from "@/lib/dates";
import { bylineOf } from "@/lib/news/byline";
import { newsHref } from "@/lib/news/link";
import { NewsPaper } from "./NewsPaper";

type NewsItem = {
  id: string;
  title: string;
  summary: string | null;
  image_url: string | null;
  published_at: string;
  authors: string[] | null;
  slug: string | null;
};

/** المعدودُ بعد «نشرنا» منصوب: «نشرنا خبرين» لا «خبران». */
const PUBLISHED: ArForms = ["خبرًا واحدًا", "خبرين", AR_NEWS[2], AR_NEWS[3]];

/** قسم حيّ: آخر أخبار أدِيب، جريدةٌ من منصّة أدِيب الإخبارية (محمد ٢٠٢٦-١٢-٢٤). */
export async function LatestNews() {
  const sb = createAdeebServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );

  const [{ data, error, count }, { data: oldest }] = await Promise.all([
    sb
      .from("news")
      .select("id,title,summary,image_url,published_at,authors,slug", { count: "exact" })
      .eq("workflow_status", "published")
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(5)
      .returns<NewsItem[]>(),
    sb
      .from("news")
      .select("published_at")
      .eq("workflow_status", "published")
      .order("published_at", { ascending: true })
      .limit(1)
      .returns<{ published_at: string }[]>(),
  ]);

  if (error) {
    return <p className="text-danger">تعذّر جلب الأخبار: {error.message}</p>;
  }
  if (!data || data.length === 0) return null;

  const latest = data[0].published_at;
  const first = oldest?.[0]?.published_at;
  return (
    <NewsPaper
      items={data.map((n) => ({
        id: n.id,
        title: toLatinDigits(n.title),
        summary: n.summary ? toLatinDigits(n.summary) : null,
        cover: n.image_url,
        date: fmtDate(n.published_at),
        by: bylineOf(n.authors ?? []),
        href: newsHref(n),
      }))}
      issue={{
        day: fmtWeekday(latest),
        date: fmtDate(latest),
        hijri: fmtHijri(latest),
        count: arCount(count ?? data.length, PUBLISHED),
        since: first ? `منذ ${fmtMonthYear(first)}` : "",
      }}
    />
  );
}
