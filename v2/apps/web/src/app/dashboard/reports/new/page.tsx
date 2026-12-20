import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getReports } from "../data";
import { demoAs, demoReports, isDemo } from "../demo";
import { ReportEditorRoom } from "@/app/_ad/rooms/ReportEditorRoom";
import { AdRoomDenied, AdRoomError } from "@/app/_ad/states";
import { REPORTS_ROOM } from "@/app/_ad/rooms/reports.meta";
import { requestNow } from "@/app/_ad/now";

export const metadata = { title: "تقرير جديد، بوّابة أدِيب" };

/** **تقريرٌ لم يُطلب** — يُصمَّم ويُؤرشف وحده (قرار محمد ٢٠٢٦-١٢-٠٤). لمن يكتب تقريرَ وحدةٍ وحده. */
export default async function NewReportPage({ searchParams }: { searchParams: Promise<{ demo?: string; as?: string }> }) {
  const [sp, now] = await Promise.all([searchParams, requestNow()]);
  // المعاينةُ على جهاز التطوير وحده تتجاوز القفل (كرفة): مفتاحُ الباب `use_reports` مشتقٌّ في القاعدة ولا يوجد قبل ترحيله (محمد ٢٠٢٦-١٢-٠٨)
  const denied = isDemo(sp.demo) ? null : await denyUnless("/dashboard/reports");
  if (denied) return denied;
  const demo = isDemo(sp.demo) ? { as: demoAs(sp.as), q: `?demo=1&as=${demoAs(sp.as)}` } : null;
  const data = demo ? demoReports(demo.as, now) : await getReports(now);
  if (data.error) return <AdRoomError {...REPORTS_ROOM} message={data.error} />;
  if (!data.viewer.units.length) {
    return <AdRoomDenied title={REPORTS_ROOM.title} navPath={REPORTS_ROOM.navPath} what="تقرير جديد"
      desc="التقرير يكتبه قادة اللجان ونوّابهم وقادة الإدارات ومنسّقو الأقسام لوحداتهم." />;
  }
  return <ReportEditorRoom report={null} viewer={data.viewer} seats={data.seats} demo={demo} />;
}
