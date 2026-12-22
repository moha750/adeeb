import { MemberProfileLoading } from "@/app/_ad/rooms/MemberProfileRoom";
import { SUPERVISED_ROOM } from "@/app/_ad/rooms/supervised.meta";

/**
 * تحميلُ الملفّ الشخصيّ: حدُّ تحميلٍ للصفحة نفسِها، وإلّا ورثت هيكلَ كشف الغرفة الأمّ بمبدّله وأدواته فبدا الملفُّ قائمةً تُحمَّل.
 * **والهيكلُ تذكرةُ السجلّ المفرد لا القائمة** (المدير السابع ٢٠٢٦-١٢-٠٤): كان `AdRoomLoading` نفسُه يرسم لوحَ غرفةٍ وكروتًا تنبض، فيُفتح
 * الملفُّ قائمةً ثمّ يقفز إلى تذكرة (`MemberProfileLoading`). والغرفةُ الأمّ تعطيه زرَّ العودة ومسارَها.
 */
export default function Loading() {
  return <MemberProfileLoading room={SUPERVISED_ROOM} />;
}
