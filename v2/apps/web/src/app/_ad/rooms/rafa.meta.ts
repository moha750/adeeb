import type { RoomMeta } from "./meta";

/**
 * **هويّةُ غرف رفة** (صورةُ الأسبوع، ٢٠٢٦-١٢-٠٤). لم تُضف إلى `ROOMS` في `meta.ts` (ملفٌّ مشترك): فبلاغُ «أبلغ الدعم الفني» من حالة
 * خطئها يُردّ حتى تُضاف — مقترحٌ في تقرير العمل.
 */
/** غرفةُ المشارك: نموذجٌ وحساب، لا قائمة */
export const RAFA_ROOM: RoomMeta = { title: "رفة", navPath: "/dashboard/rafa", viewKey: "rafa-view", cols: 0, flat: true, what: "رفة" };
/**
 * غرفةُ الاختيار: المخزونُ في شبكة الصور الطوليّة **كروتًا وحدها** (محمد ٢٠٢٦-١٢-٠٧: الحكمُ على صورةٍ لا يكون من سطر)، فلا مبدّلَ عرض.
 * ومفتاحُ العرض جديد (`rafa-pick-shots`) كي لا يرسم هيكلُ التحميل جدولًا لمن اختاره في الغرفة القديمة
 */
export const RAFA_PICK_ROOM: RoomMeta = {
  title: "إدارة رفة", navPath: "/dashboard/rafa/pick", viewKey: "rafa-pick-shots", cols: 0, what: "صور رفة",
};
