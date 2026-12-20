import "@adeeb/design-system/components.dash.css";
import "@adeeb/design-system/ad.css";
import { notFound } from "next/navigation";
import { DashboardShell } from "@/app/dashboard/_shell/DashboardShell";
import { ToastProvider } from "@/app/dashboard/_components/ToastProvider";
import { VolunteersRoom } from "@/app/_ad/rooms/VolunteersRoom";
import { VOLUNTEERS_ROOM } from "@/app/_ad/rooms/volunteers.meta";
import { AdNote } from "@/app/_ad/primitives";
import { roomView } from "@/app/_ad/view-server";
import { requestNow } from "@/app/_ad/now";
import { NO_SCOPE } from "@/lib/myScope";
import { LAB_COMMITTEES, LAB_ROWS } from "./fixtures";
import { exportLab } from "./actions";

/**
 * مختبر (لا يُرفع، ٢٠٢٦-١١-٢٤): **غرفةُ «سجلّ المتطوّعين» نفسُها بزرّ التصدير ونافذته** في هيكل البوّابة، ببياناتٍ وهميّة تُرى بلا دخول
 * (المتصفّحُ المدمج بلا جلسة). والملفُّ يُبنى بالطريق الحقيقيّ من هذه البيانات، ولا يُقرأ من القاعدة ولا يُكتب فيها شيء. والغرفةُ
 * الحقيقيّة ببياناتها: `/dashboard/volunteering/volunteers?f=dry` (يُخرج الملفّ ولا يسجّل). ولا يُفتح في الإنتاج.
 */
export const metadata = { title: "معاينة: تصدير المتطوّعين" };

export default async function ExportLab() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <ToastProvider>
      <DashboardShell user={{ fullName: "معاينة التصدير", avatar: null, gender: "male" }} caps={["manage_volunteering"]} scope={NO_SCOPE}>
        <AdNote tone="info" label="معاينة" title="بياناتٌ وهميّة، والملفُّ يُبنى منها ولا يُسجَّل شيء" />
        <VolunteersRoom
          rows={LAB_ROWS}
          committees={LAB_COMMITTEES}
          canGrant={false}
          serverNow={await requestNow()}
          view={await roomView(VOLUNTEERS_ROOM.viewKey, VOLUNTEERS_ROOM.defaultView)}
          exporter={exportLab}
        />
      </DashboardShell>
    </ToastProvider>
  );
}
