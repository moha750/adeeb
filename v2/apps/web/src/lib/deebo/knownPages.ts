import type { KnowledgeChunk } from "./knowledge";
import type { DeeboCard } from "./cards";

/**
 * **صفحاتُ الموقع المعروفة لديبو** — سجلٌّ ثابتٌ في الكود لا في القاعدة: هذه عناوينُ الموقع
 * وروابطُه، لا وقائعَ متغيّرة (الاسمُ عنوانُ صفحةٍ موجودة، لا رقمٌ ولا شخص). حين يدلّ ديبو على
 * صفحةٍ بطاقةً (اتّفاقُ الجواب، نقطة ٤: «يكفي أن يدلّ ببطاقة صفحة») فمن هنا، لا من كشط متنها.
 *
 * **والانضمامُ أوّلُ ما يُستعمل له**: حقائقُه في `faq` (لا تُكشط نصوصُ `/join`)، وهذه البطاقةُ
 * الطريقُ إليها.
 */
export const KNOWN_PAGES: Record<string, { title: string; description: string; href: string }> = {
  join: { title: "الانضمامُ إلى أدِيب", description: "استمارةُ التسجيل عضوًا أو متطوّعًا في أدِيب.", href: "/join" },
  structure: { title: "هيكلةُ أدِيب", description: "المجالسُ والإداراتُ واللجانُ ومن يقودها اليوم.", href: "/structure" },
  activities: { title: "أنشطةٌ قادمة", description: "فعاليّاتُ أدِيب وبرامجُه القادمة، واحجز مقعدك منها.", href: "/activities" },
  news: { title: "آخرُ الأخبار", description: "مستجدّاتُ أدِيب أوّلًا بأوّل.", href: "/news" },
  library: { title: "مكتبةُ أدِيب", description: "إصداراتُ أدِيب المنشورة.", href: "/library" },
  regulations: { title: "أنظمةُ أدِيب", description: "الأنظمةُ المنشورة التي يسير عليها النادي.", href: "/regulations" },
  verify: { title: "تحقّقٌ من شهادة", description: "التحقّقُ من صحّة شهادةٍ صادرةٍ عن أدِيب.", href: "/verify" },
};

/** مقاطعُ معرفةٍ للصفحات المعروفة — كي يرى النموذجُ معرّفاتها («page-join») فيستشهد بها. */
export function loadKnownPagesKnowledge(): KnowledgeChunk[] {
  return Object.entries(KNOWN_PAGES).map(([key, p]) => ({
    slug: `page-${key}`,
    title: p.title,
    body: p.description,
  }));
}

/** بطاقةُ صفحةٍ معروفة من معرّفها («page-join»)، أو `null` إن لم يكن له باب. */
export function pageCardFor(key: string): DeeboCard | null {
  const p = KNOWN_PAGES[key];
  return p ? { kind: "page", title: p.title, description: p.description, href: p.href } : null;
}
