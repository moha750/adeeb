import { notFound } from "next/navigation";
import { MemberProfilePage } from "../../_profile/ProfilePage";

/** اسمُ التبويب كإخوته من صفحات السجلّ */
export const metadata = { title: "الملفّ الشخصيّ، بوّابة أدِيب" };

/**
 * **الملفُّ الشخصيّ من «أعضاء أدِيب»** (٢٠٢٦-١٢-٠٤): تحت الغرفة نفسِها فيقول الفتاتُ والعودةُ «أعضاء أدِيب». و`[status]` حالةُ الكشف،
 * وصفحتُه الوحيدةُ القائمة `active` («أعضاء سابقون» صار موضعًا فيها)، فلا ملفَّ تحت غيرها.
 */
export default async function MemberProfileFromMembers({ params }: { params: Promise<{ status: string; id: string }> }) {
  const { status, id } = await params;
  if (status !== "active") notFound();
  return <MemberProfilePage room="members" id={id} />;
}
