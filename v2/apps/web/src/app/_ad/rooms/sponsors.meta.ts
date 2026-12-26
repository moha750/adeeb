import type { RoomMeta } from "./meta";

/** غرفةُ شركاء أدِيب (كانت «الرعاة والشركاء»: كلُّ راعٍ عندنا شريك، محمد ٢٠٢٦-١٢-٢٥) — `viewKey` مفتاحُ `usePersistentView` القديم نفسُه، فيبقى اختيارُ العضو بين الكروت والجدول. */
export const SPONSORS_ROOM: RoomMeta = { title: "شركاء أدِيب", navPath: "/dashboard/website/sponsors", viewKey: "sponsors-view", cols: 1, textCols: 1, stub: true, flat: true, listOnly: true, what: "الشركاء" };
