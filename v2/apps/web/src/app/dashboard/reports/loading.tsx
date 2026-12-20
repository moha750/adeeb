import { AdRoomLoading } from "@/app/_ad/states";
import { REPORTS_ROOM } from "@/app/_ad/rooms/reports.meta";
import { roomView } from "@/app/_ad/view-server";

/** تحميلُ الغرفة: هيكلُها ينبض بالعرض الذي اختاره العضو (القالب، ٢٠٢٦-١٠-٣١). */
export default async function Loading() {
  return <AdRoomLoading {...REPORTS_ROOM} view={await roomView(REPORTS_ROOM.viewKey, REPORTS_ROOM.defaultView)} />;
}
