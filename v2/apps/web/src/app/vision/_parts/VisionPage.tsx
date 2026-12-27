import type { Metadata } from "next";
import { Alert, Ambient, Container } from "@adeeb/design-system";
import { SiteFooter } from "@/app/_components/SiteFooter";
import { SiteHeader } from "@/app/_components/SiteHeader";
import { requestNow } from "@/app/_ad/now";
import { shareOg } from "@/lib/share";
import { getPublicVision } from "@/lib/vision/data";
import { VISION_PATH } from "@/lib/vision/vocab";
import { visionSpan } from "@/lib/vision/span";
import { coreTeam } from "@/lib/vision/team";
import type { PublicVision } from "@/lib/vision/types";
import { VisionView } from "./VisionView";

/**
 * هيكلُ صفحة الرؤية الواحد للمسارين: `/vision` (السارية، فإن لم تكن فآخرُ منتهية) و`/vision/<slug>` (رؤيةٌ بعينها).
 * وخطأُ القاعدة لا يُعرض للزائر: رسالةٌ عامّة، والتفصيلُ في سجلّ الخادم.
 */
export function visionDescription(v: PublicVision): string {
  const n = v.tracks.reduce((a, t) => a + t.goals.length, 0);
  return `${v.name}: رؤية نادي أدِيب ${visionSpan(v.starts_on, v.starts_label, v.horizon_on, v.horizon_label)}، بمساراتها وأهدافها الـ${n} وما تحقق منها، وفريقها.`;
}

export async function visionMetadata(slug?: string): Promise<Metadata> {
  const { data } = await getPublicVision(slug);
  if (!data) return { title: "رؤى أدِيب" };
  const description = visionDescription(data);
  const url = slug ? `${VISION_PATH}/${data.slug}` : VISION_PATH;
  return { title: data.name, description, openGraph: shareOg({ title: data.name, description, url }) };
}

export async function VisionPage({ slug }: { slug?: string }) {
  const [{ data, error }, now] = await Promise.all([getPublicVision(slug), requestNow()]);
  const team = data ? { core: coreTeam(data) } : null;
  if (error) console.error("[vision] get_public_vision:", error);
  return (
    <>
      <SiteHeader />
      <main className="amb-host">
        <Ambient />
        {data ? (
          <VisionView v={data} team={team} now={now} />
        ) : (
          <Container>
            <div className="vz-page">
              <Alert tone={error ? "danger" : "info"}>{error ? "تعذّر تحميل الرؤية الآن، أعد المحاولة بعد قليل." : "لا رؤية منشورة بعد."}</Alert>
            </div>
          </Container>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
