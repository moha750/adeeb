import "@adeeb/design-system/ad.css";
import type { Metadata } from "next";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { SiteHeader } from "@/app/_components/SiteHeader";
import { shareOg } from "@/lib/share";
import { getPartnersPage } from "./data";
import { PartnersRoom } from "./PartnersRoom";

export const metadata: Metadata = {
  title: "شركاء أدِيب",
  description: "نادٍ ثقافيٌّ في جامعة الملك فيصل، يصنع الفعاليّات والمحتوى مع مجتمعٍ من الطلّاب والمبدعين. وشريكُه يصنع معه الأثر.",
  openGraph: shareOg({
    title: "شركاء نادي أَدِيب",
    description: "لنصنع أثرًا معًا: الرعايةُ والشراكةُ مع نادي أدِيب.",
  }),
};

export const revalidate = 300;

/**
 * **صفحةُ الشركاء والرعاة** (محمد ٢٠٢٦-١٢-٠٥، مستعجلة): صفحةٌ يُرسَل رابطُها لكلّ جهةٍ تواصل معها النادي، فترى أدِيب كلَّه في مكانٍ
 * واحد. على قالب «الإقناع» نفسِه الذي في «انضمّ إلى أدِيب»: لوحٌ بالدعوة وأرقامِه، ثمّ ورقاتٌ تشرح، ثمّ الدعوةُ الأخيرة.
 * **والأرقامُ من القاعدة لا مكتوبةٌ باليد**، فلا تشيخ.
 */
export default async function PartnersPage() {
  const data = await getPartnersPage();
  return (
    <>
      <SiteHeader />
      <main className="ad-pub">
        <div className="ad-pub-wrap">
          <PartnersRoom data={data} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
