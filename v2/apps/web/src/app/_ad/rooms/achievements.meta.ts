import type { RoomMeta } from "./meta";

/**
 * غرفةُ «أدِيب بالأرقام» (كانت «ملخص المسيرة») — قائمةٌ وحدها (`listOnly`)، وترتيبُها من الرقم. عموداها الرقمُ والطابع، وكعبُها صورتُه.
 */
export const ACHIEVEMENTS_ROOM: RoomMeta = { title: "أدِيب بالأرقام", navPath: "/dashboard/website/achievements", viewKey: "achievements-view", cols: 2, stub: true, flat: true, listOnly: true, what: "الإحصاءات" };
