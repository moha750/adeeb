import { AdRoomLoading } from "@/app/_ad/states";
import { RAFA_PICK_ROOM } from "@/app/_ad/rooms/rafa.meta";
import { roomView } from "@/app/_ad/view-server";

/** تحميلُ الغرفة: هيكلُها ينبض بالعرض الذي اختاره العضو (القالب، ٢٠٢٦-١٠-٣١). */
export default async function Loading() {
  return <AdRoomLoading {...RAFA_PICK_ROOM} view={await roomView(RAFA_PICK_ROOM.viewKey, RAFA_PICK_ROOM.defaultView)} />;
}
