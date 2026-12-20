import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getRafaPost } from "../../data";
import { demoRafaPost, rafaDemoOn } from "../../demo";
import { isRafaWeekKey, rafaWeekName } from "../../vocab";
import { RafaPostRoom } from "@/app/_ad/rooms/RafaPostRoom";
import { AdRoomError, AdRoomMissing } from "@/app/_ad/states";
import { RAFA_PICK_ROOM } from "@/app/_ad/rooms/rafa.meta";
import { requestNow } from "@/app/_ad/now";

/**
 * **منشورُ رفة** (محمد ٢٠٢٦-١٢-٠٧): آخرُ الرحلة — تنزيلُ القصّة، ونسخُ نصّ التغريدة، ثمّ «نُشرت» التي تقفل الأسبوعَ وتوصل المصوّرَ إشعارَه.
 * وقبلها يرجع من يختار إلى المحرّر أو إلى المخزون فيبدّل الصورة بلا إشعار. بقفل «إدارة رفة» نفسِه، والأسبوعُ بخميسه في الرابط.
 * والمعاينةُ على جهاز التطوير وحده: `?demo=1` (و`&chosen=` من صفحة الاختيار، و`&case=published` بعد «نُشرت»).
 */
export const metadata = { title: "منشور رفة، بوّابة أدِيب" };

export default async function RafaPostPage({ params, searchParams }: {
  params: Promise<{ week: string }>;
  searchParams: Promise<{ demo?: string; chosen?: string; case?: string }>;
}) {
  const sp = await searchParams;
  const demo = rafaDemoOn(sp.demo);
  if (!demo) {
    const denied = await denyUnless("/dashboard/rafa/pick");
    if (denied) return denied;
  }

  const { week } = await params;
  const back = { label: "العودة إلى إدارة رفة", href: demo ? `${RAFA_PICK_ROOM.navPath}?demo=1` : RAFA_PICK_ROOM.navPath };
  if (!isRafaWeekKey(week)) return <AdRoomMissing {...RAFA_PICK_ROOM} what="صورة الأسبوع" desc="الرابط لا يشير إلى أسبوع من أسابيع رفة." back={back} />;

  const data = demo ? demoRafaPost(week, await requestNow(), sp.chosen, sp.case === "published") : await getRafaPost(week);
  if (data.error) return <AdRoomError {...RAFA_PICK_ROOM} message={data.error} />;
  if (!data.week || !data.entry) {
    return <AdRoomMissing {...RAFA_PICK_ROOM} what="صورة الأسبوع" desc={`ما اختيرت صورة ${rafaWeekName(week)} بعد.`} back={back} />;
  }
  return <RafaPostRoom key={demo ? `demo-${sp.case ?? ""}` : "live"} week={data.week} entry={data.entry} demo={demo} />;
}
