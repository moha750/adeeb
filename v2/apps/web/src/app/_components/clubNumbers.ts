/** رقمٌ من أرقام النادي: قيمتُه، وما يعدّه، و`over` إن كان الحقيقيُّ أكثرَ منه («أكثر من 2,500,000»)، و`image` صورةُ طابعه إن وُجدت (`at` لصورةٍ موضوعُها في وسطها أو أسفلها، والأصلُ أعلاها) */
export type ClubNumber = { id: string; value: number; over?: boolean; label: string; image?: string | null; at?: StampAt };

/** الأكبرُ أوّلًا، فهو صاحبُ العدّاد الكبير، والبقيّةُ بعده بترتيبها. وما لا قيمةَ له لا يُعرض: عدّادٌ واقفٌ على الصفر خيرٌ منه غيابُه */
export const rankNumbers = (items: ClubNumber[]) =>
  items.filter((x) => Number.isFinite(x.value) && x.value > 0).sort((a, b) => b.value - a.value);

export type StampAt = "top" | "mid" | "low";
/** أكثرُ ما يحمله القسم: طابعٌ كبيرٌ وأربعةٌ صغيرة */
export const MAX_STAMPS = 5;
/** يُقرَّب الرقمُ إلى أسفل فيبقى «أكثر من» صادقًا وهو يكبر: 2,563,410 تصير 2,500,000 */
export const roundDown = (n: number) => { const step = 10 ** Math.max(0, String(Math.floor(n)).length - 2); return Math.floor(n / step) * step; };
