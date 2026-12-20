import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getReport } from "../data";
import { demoAs, demoMarkRead, demoReport, isDemo } from "../demo";
import { createClient } from "@/lib/supabase/server";
import { ReportEditorRoom } from "@/app/_ad/rooms/ReportEditorRoom";
import { DatesLab } from "../dates/DatesLab";
import { ReportRecordRoom } from "@/app/_ad/rooms/ReportRecordRoom";
import { AdRoomError, AdRoomMissing } from "@/app/_ad/states";
import { REPORTS_ROOM } from "@/app/_ad/rooms/reports.meta";
import { requestNow } from "@/app/_ad/now";

export const metadata = { title: "تقرير، بوّابة أدِيب" };

/**
 * **التقريرُ الواحد** — صفحةٌ بوجهين بحسب قارئها وحالِه: **المصمّمُ** لصاحبه ما لم يُرسَل (`ReportEditorRoom`، وهو ما يفتحه
 * «افتح التقرير» في «مهامّي» بعد ربط المهامّ)، **والتذكرةُ المفتوحة** لمن سواه أو بعد الإرسال (`ReportRecordRoom`: صفحاتُه،
 * و«نزّل PDF»، وحكمُ شاغل المقعد المستلم).
 *
 * **وإيصالُ القراءة** (رؤيةُ محمد ٢٠٢٦-١٢-٠٧، البند ٦): ما أُرسل ولم يُطلب، يفتحه شاغلُ المقعد المستلم أوّلَ مرّة، فيُحفظ متى
 * (`mark_report_read` بجلسته، والقاعدةُ تحكم من يُحسب ومتى، ولا تحسب المعاينةَ كعضو). وفشلُه لا يمنع القراءة.
 */
export default async function ReportPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ demo?: string; as?: string; foot?: string; lab?: string }>;
}) {
  const [{ id }, sp, now] = await Promise.all([params, searchParams, requestNow()]);
  // المعاينةُ على جهاز التطوير وحده تتجاوز القفل (كرفة): مفتاحُ الباب `use_reports` مشتقٌّ في القاعدة ولا يوجد قبل ترحيله (محمد ٢٠٢٦-١٢-٠٨)
  const denied = isDemo(sp.demo) ? null : await denyUnless("/dashboard/reports");
  if (denied) return denied;
  // مختبرٌ مؤقّت (٢٠٢٦-١٢-٠٨): التاريخُ على غلاف كلّ نوع، يُحذف بعد قرار محمد
  if (isDemo(sp.demo) && sp.lab === "dates") return <DatesLab />;
  const demo = isDemo(sp.demo) ? { as: demoAs(sp.as), q: `?demo=1&as=${demoAs(sp.as)}`, foot: sp.foot === "empty" ? "empty" as const : sp.foot === "now" ? "now" as const : undefined } : null;
  const { report, viewer, seats, error, pending } = demo ? { ...demoReport(id, demo.as, now), error: null, pending: false } : await getReport(id, now);
  if (error) return <AdRoomError {...REPORTS_ROOM} message={error} />;
  if (!report) {
    return <AdRoomMissing title={REPORTS_ROOM.title} navPath={REPORTS_ROOM.navPath} what="التقرير"
      desc={pending ? "غرفة التقارير تنتظر تفعيلها." : "ربما حُذف، أو ليس من تقاريرك."} back={{ label: "العودة إلى التقارير", href: `/dashboard/reports${demo?.q ?? ""}` }} />;
  }
  if (report.mine && report.status !== "sent" && !report.verdict) return <ReportEditorRoom report={report} viewer={viewer} seats={seats} demo={demo} />;
  if (report.toMe && !report.requestId && report.status === "sent" && !report.readAt && !report.mine) {
    if (demo) demoMarkRead(demo.as, id, now);
    else await (await createClient()).rpc("mark_report_read", { p_report: id }).then(() => null, () => null);
  }
  return <ReportRecordRoom report={report} viewer={viewer} now={now} demo={demo} />;
}
