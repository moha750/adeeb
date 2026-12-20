import { redirect } from "next/navigation";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getRafaPost } from "../../../data";
import { demoRafaPost, rafaDemoOn } from "../../../demo";
import { isRafaWeekKey, rafaWeekName } from "../../../vocab";
import { RafaEditRoom } from "@/app/_ad/rooms/RafaEditRoom";
import { AdRoomError, AdRoomMissing } from "@/app/_ad/states";
import { RAFA_PICK_ROOM } from "@/app/_ad/rooms/rafa.meta";
import { requestNow } from "@/app/_ad/now";

/**
 * **محرّرُ صورة رفة** (محمد ٢٠٢٦-١٢-٠٧) — صفحةٌ كاملةٌ على قالب «مساحة العمل» مكانَ نافذة «تعديل الصورة» المرفوضة: الصورةُ تُحرَّك
 * وتُقرَّب داخل قالب رفة نفسِه، والقصّةُ (1080×1920) حيّةٌ وأنت تعمل. يُفتح بعد الاختيار، ويمضي إلى صفحة المنشور.
 * والأسبوعُ المنشورُ لا يُعدَّل: يُحوَّل إلى منشوره. والمعاينةُ على جهاز التطوير وحده: `?demo=1` (و`&chosen=` من صفحة الاختيار).
 */
export const metadata = { title: "تجهيز صورة رفة، بوّابة أدِيب" };

export default async function RafaEditPage({ params, searchParams }: {
  params: Promise<{ week: string }>;
  searchParams: Promise<{ demo?: string; chosen?: string }>;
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

  const data = demo ? demoRafaPost(week, await requestNow(), sp.chosen) : await getRafaPost(week);
  if (data.error) return <AdRoomError {...RAFA_PICK_ROOM} message={data.error} />;
  if (!data.week || !data.entry) {
    return <AdRoomMissing {...RAFA_PICK_ROOM} what="صورة الأسبوع" desc={`ما اختيرت صورة ${rafaWeekName(week)} بعد.`} back={back} />;
  }
  if (data.week.publishedAt) redirect(`${RAFA_PICK_ROOM.navPath}/${week}${demo ? "?demo=1&case=published" : ""}`);
  return <RafaEditRoom week={data.week} entry={data.entry} demo={demo} />;
}
