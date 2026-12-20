import type { RoomMeta } from "./meta";

/**
 * غرفةُ التقارير على قالب «قائمة السجلّات» (٢٠٢٦-١٢-٠٤). أعمدةُ الجدول: الوحدة، وكاتبُه، والحال — والكعبُ موعدُه أو يومُ إرساله.
 * والأرشيفُ مجمّعٌ تحت وحداته (قائمةٌ وحدها فيه).
 */
export const REPORTS_ROOM: RoomMeta = {
  title: "التقارير", navPath: "/dashboard/reports", viewKey: "reports-view", cols: 3, stub: true, textCols: 2, what: "التقارير",
};
