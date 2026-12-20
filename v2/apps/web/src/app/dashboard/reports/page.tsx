import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getReports } from "./data";
import { demoAs, demoReports, isDemo } from "./demo";
import { ReportsRoom } from "@/app/_ad/rooms/ReportsRoom";
import { AdRoomError } from "@/app/_ad/states";
import { REPORTS_ROOM } from "@/app/_ad/rooms/reports.meta";
import { roomView } from "@/app/_ad/view-server";
import { requestNow } from "@/app/_ad/now";
import { roomMetadata } from "@/app/_ad/metadata";

/**
 * **التقارير** (٢٠٢٦-١٢-٠٤، قرار محمد) — غرفةٌ واحدةٌ للطلب والتصميم والإرسال والحكم والأرشيف. على قالب «قائمة السجلّات».
 *
 * قفلُ الباب `manage_tasks` (في `lib/capabilities.ts`): من يكتب التقاريرَ ومن يطلبها هم أصحابُ المقاعد الذين يُسندون المهامّ
 * (القادةُ والمنسّقون والرئيسان)، والتقريرُ مربوطٌ بالمهامّ. **ومن يطلب ومن يكتب ومن يحكم تقوله القاعدة** (`reports_01_room`)،
 * فالشاشةُ تُخفي ما لا يُستطاع.
 *
 * **معاينةُ جهاز التطوير** (`?demo=1`، و`&as=ceo|president|leader|deputy|qa`): الرحلةُ كلُّها في ذاكرة الخادم (`demo.ts`)، موسومةً
 * في الصفحة، ومنها «سجلّ التسليم» (`&pos=log`). تُحذف بعد الاعتماد.
 */
export const metadata = roomMetadata(REPORTS_ROOM);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ demo?: string; as?: string }> }) {
  const sp = await searchParams;
  // المعاينةُ على جهاز التطوير وحده تتجاوز القفل (كرفة): مفتاحُ الباب `use_reports` مشتقٌّ في القاعدة ولا يوجد قبل ترحيله (محمد ٢٠٢٦-١٢-٠٨)
  const denied = isDemo(sp.demo) ? null : await denyUnless("/dashboard/reports");
  if (denied) return denied;
  const now = await requestNow();
  const demo = isDemo(sp.demo) ? { as: demoAs(sp.as), q: `?demo=1&as=${demoAs(sp.as)}` } : null;
  const data = demo ? demoReports(demo.as, now) : await getReports(now);
  if (data.error) return <AdRoomError {...REPORTS_ROOM} message={data.error} />;
  return <ReportsRoom data={data} now={now} demo={demo} view={await roomView(REPORTS_ROOM.viewKey, REPORTS_ROOM.defaultView)} />;
}
