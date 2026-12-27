import "@adeeb/design-system/ad.css";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { fmtDate, fmtHijri, fmtWeekday } from "@adeeb/core/dates";
import { getPublicNews } from "./data";
import { NewsIndex } from "../_ad/rooms/PublicIndexRooms";
import { SiteHeader } from "../_components/SiteHeader";

export const revalidate = 60;

export const metadata = {
  title: "آخر الأخبار، أدِيب",
  description: "مستجدّات نادي أدِيب أوّلًا بأوّل: تغطيات وشراكات وإنجازات وإعلانات.",
};

/** سطرُ التاريخ في الترويسة: اليومُ بتوقيت النادي، بالميلاديّ والهجريّ (أمّ القرى). */
function today() {
  const now = new Date().toISOString();
  return [`${fmtWeekday(now)} ${fmtDate(now)}`, fmtHijri(now)];
}

export default async function NewsPage() {
  const items = await getPublicNews();

  // على قالب «الفهرس» العامّ الذي وُلد من ترويستها (٢٠٢٦-١١-١٥)، فلا تختلف تفاصيلُها عن الفعاليّات والمكتبة وأعمالنا
  return (
    <>
      <SiteHeader activeHref="/news" />
      <main className="ad-pub"><div className="ad-pub-wrap"><NewsIndex items={items} dateLine={today()} /></div></main>
      <SiteFooter />
    </>
  );
}
