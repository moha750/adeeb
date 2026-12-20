import { MemberProfilePage } from "../../_profile/ProfilePage";

/** اسمُ التبويب كإخوته من صفحات السجلّ */
export const metadata = { title: "الملفّ الشخصيّ، بوّابة أدِيب" };

/** **الملفُّ الشخصيّ من «من أشرف عليهم»** (٢٠٢٦-١٢-٠٤): تحت الغرفة نفسِها، بحارسها ونطاقها (`_profile/reach.ts`). */
export default async function MemberProfileFromSupervised({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MemberProfilePage room="supervised" id={id} />;
}
