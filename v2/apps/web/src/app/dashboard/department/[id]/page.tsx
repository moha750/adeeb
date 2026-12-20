import { MemberProfilePage } from "../../members/_profile/ProfilePage";

/** اسمُ التبويب كإخوته من صفحات السجلّ */
export const metadata = { title: "الملفّ الشخصيّ، بوّابة أدِيب" };

/** **الملفُّ الشخصيّ من «قسمي»** (٢٠٢٦-١٢-٠٤): تحت الغرفة نفسِها، بحارسها ونطاقها (`_profile/reach.ts`). */
export default async function MemberProfileFromDepartment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MemberProfilePage room="department" id={id} />;
}
