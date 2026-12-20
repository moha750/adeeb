import type { ReactNode } from "react";

/**
 * **الكلامُ المكتوب يُقرأ: «السؤالُ وجوابُه»** — قطعةٌ مشتركة منذ ٢٠٢٦-١٢-٠٤ (محمد: «أرجّح البديل»، حين ظهر تسليمُ العضو وملحوظةُ
 * القائد في المهامّ مربّعاتٍ تشبه حقولَ الكتابة ولا تُكتب). اعتُمدت أوّلًا في «عرض تقييمي» (محمد ٢٠٢٦-١١-٢٠: «جيم بأيقونة») بعد
 * اثني عشر شكلًا رُدّت: النصُّ السائب، والفقاعة، وخطُّ الاقتباس، والشريطُ المضاء، وعلامةُ الاقتباس، والورقة، والمنقوش، ولسانُ
 * اللوح، والمعلَّقُ المصبوغ، و«سطرُ الملخّص» (GOV.UK)، و«كلامُك أوّلًا» (Typeform)، و«امتدادُ البنود» بلا رمز.
 *
 * رمزُه على المربّع المصبوغ، والسؤالُ (أو اسمُ الكلام) عنوانُه، والكلامُ تحته بأسطره، والفارغُ جملتُه خافتةً. وأصنافُه `.ad-rate-*`
 * في `ad.css` كما وُلدت في التقييم.
 */
export function SayItem({ q, a, icon, empty = "لم تكتب شيئًا" }: { q: string; a: string | null; icon: ReactNode; empty?: string }) {
  // الفارغُ قد يأتي نصًّا خاليًا لا `null` (حقلٌ لُمس ثمّ مُسح)، فالحكمُ على ما بعد التشذيب
  const said = a?.trim() ? a.trim() : null;
  return (
    <li className="ad-rate-v ad-rate-say" data-empty={said ? undefined : ""}>
      <span className="ad-rate-say-ic" aria-hidden>{icon}</span>
      <span className="ad-rate-qt"><b>{q}</b><span className="ad-rate-say-a">{said ?? empty}</span></span>
    </li>
  );
}

/** قائمةُ كلامٍ مكتوبٍ وحدها (حيث لا قائمةَ بنودٍ تحتضنه): بندٌ لكلّ كلام. */
export function AdSay({ items }: { items: { q: string; a: string | null; icon: ReactNode; empty?: string }[] }) {
  return <ol className="ad-rate-vs">{items.map((it) => <SayItem key={it.q} {...it} />)}</ol>;
}
