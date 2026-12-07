import { denyUnless } from "../_shell/guard";
import { AllDoors } from "./AllDoors";

/**
 * **«الكلّ» في تطبيق أدِيب للجوّال** (قرار محمد 2026-12-07، الخيار «ب»): شريطُ آيفون صار شريطَ البوّابة
 * بأربعِ غرفٍ و«الكلّ»، وزرُّ الشريط لا يفتح ورقةً بل صفحة — فهذه الصفحةُ هي الورقةُ نفسُها
 * (`MobileSheet`) قائمةً لا تُغلق، وفيها خريطةُ صاحب الحساب كاملةً ومعها أبوابُ أدِيب العامّة.
 *
 * لا بندَ لها في الخريطة ولا في الجزيرة: لا يبلغها إلّا شريطُ التطبيق. وقفلُها قفلُ صدر البوّابة.
 */
export const metadata = { title: "الكلّ، بوّابة أدِيب" };

export default async function AllPage() {
  const denied = await denyUnless("/dashboard/all");
  if (denied) return denied;
  return <AllDoors />;
}
