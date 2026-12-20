import { denyUnless } from "@/app/dashboard/_shell/guard";
import { WarningPreviewRoom } from "@/app/_ad/rooms/PaperPreviewRooms";

/**
 * معاينة خطاب الإنذار بالتصنيفات السبعة — صفحةٌ فرعيّة تحت غرفة الإنذارات، فتستعير قفلها
 * (`view_warnings`). ولا بيانات فيها من القاعدة: عيّنةٌ متخيَّلة تُرسَم في المتصفّح بالورقة المعتمدة («التذكرة»).
 */
export const metadata = { title: "نموذج الخطاب، بوّابة أدِيب" };

export default async function WarningLetterPreviewPage({ searchParams }: { searchParams: Promise<{ by?: string }> }) {
  const denied = await denyUnless("/dashboard/members/warnings");
  if (denied) return denied;

  // على الهويّة الجديدة (٢٠٢٦-١١-١٤): المعرضُ — العيّناتُ في الجانب والمختارةُ ورقتُها كبيرة.
  // و«من أصدره» يُفتح عليه برابط (`?by=sup|pres|ceo`) ثمّ يُبدَّل في الصفحة نفسِها؛ وسقط مبدّلُ التوجّهات بعد اعتماد «التذكرة».
  const sp = await searchParams;
  const dev = process.env.NODE_ENV !== "production";
  const by = sp.by === "sup" || sp.by === "pres" || sp.by === "ceo" || (dev && (sp.by === "vacant" || sp.by === "shapes")) ? sp.by : "lead";
  return <WarningPreviewRoom by={by} />;
}
