import { MemberProfilePage } from "../../members/_profile/ProfilePage";

/** اسمُ التبويب كإخوته من صفحات السجلّ */
export const metadata = { title: "الملفّ الشخصيّ، بوّابة أدِيب" };

/** **الملفُّ الشخصيّ من «لجنتي»** (٢٠٢٦-١٢-٠٤): تحت الغرفة نفسِها، بحارسها ونطاقها (`_profile/reach.ts`). */
export default async function MemberProfileFromCommittee({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MemberProfilePage room="committee" id={id} />;
}
