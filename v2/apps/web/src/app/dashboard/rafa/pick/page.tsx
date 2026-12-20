import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getRafaPick } from "../data";
import { asPickCase, demoRafaPick, rafaDemoOn } from "../demo";
import { RafaPickRoom } from "@/app/_ad/rooms/RafaPickRoom";
import { AdRoomError } from "@/app/_ad/states";
import { RAFA_PICK_ROOM } from "@/app/_ad/rooms/rafa.meta";
import { requestNow } from "@/app/_ad/now";
import { roomMetadata } from "@/app/_ad/metadata";

/**
 * **إدارة رفة: الاختيار** (محمد ٢٠٢٦-١٢-٠٧) — صورُ المخزون كلُّها في شبكة الصور الطوليّة، ومنها تُختار صورةُ هذا الأسبوع (يتبدّل
 * الاختيارُ حتى «نُشرت»)، و«المختارة» صورُ الأسابيع الماضية. ثمّ المحرّرُ (`[week]/edit`) ثمّ صفحةُ المنشور (`[week]`).
 *
 * قفلُ الباب `curate_rafa`: مفتاحٌ مشتقٌّ من المقعد (`rafa_curator` في القاعدة)، لا قدرةٌ تُمنح. والمعاينةُ على جهاز التطوير وحده
 * تتجاوز القفل (`rafaDemoOn`) ولا تقرأ القاعدة: `?demo=1` و`&case=empty|pool|chosen|published`.
 */
export const metadata = roomMetadata(RAFA_PICK_ROOM);

export default async function RafaPickPage({ searchParams }: { searchParams: Promise<{ demo?: string; case?: string }> }) {
  const sp = await searchParams;
  const demo = rafaDemoOn(sp.demo);
  if (!demo) {
    const denied = await denyUnless("/dashboard/rafa/pick");
    if (denied) return denied;
  }

  const now = await requestNow();
  const kase = asPickCase(sp.case);
  const data = demo ? demoRafaPick(now, kase) : await getRafaPick(now);
  if (data.error) return <AdRoomError {...RAFA_PICK_ROOM} message={data.error} />;

  return <RafaPickRoom key={demo ? `demo-${kase}` : "live"} data={data} demo={demo ? kase : undefined} />;
}
