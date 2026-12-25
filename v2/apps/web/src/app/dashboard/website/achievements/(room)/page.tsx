import { getStats } from "../data";
import { StatsRoom } from "../StatsRoom";
import { getWebsiteManager } from "@/lib/website/authz";
import { WebsiteDenied } from "../../_guard";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import { AdRoomError } from "@/app/_ad/states";
import { ACHIEVEMENTS_ROOM } from "@/app/_ad/rooms/achievements.meta";
import { roomMetadata } from "@/app/_ad/metadata";

export const metadata = roomMetadata(ACHIEVEMENTS_ROOM);

/**
 * غرفةُ «أدِيب بالأرقام» على قالب «قائمة السجلّات». المجموعةُ `(room)` تحصر حالتَي التحميل والخطأ في الغرفة وحدها: التحريرُ
 * والإنشاءُ (`[id]/edit`، `new`) أشقّاؤها، فلا يريان هيكلَ القائمة وهما يُفتحان.
 */
export default async function StatsPage() {
  const denied = await denyUnless("/dashboard/website/achievements");
  if (denied) return denied;

  if (!(await getWebsiteManager("achievements"))) return <WebsiteDenied section="الإحصاءات" />;

  const { items, error } = await getStats();
  if (error) return <AdRoomError {...ACHIEVEMENTS_ROOM} message={error} />;
  return <StatsRoom all={items} />;
}
