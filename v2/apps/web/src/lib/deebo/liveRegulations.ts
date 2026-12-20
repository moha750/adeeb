import "server-only";

import { docs, REG_BASE } from "@/lib/regulations/data";
import type { KnowledgeChunk } from "./knowledge";

/**
 * **معرفةُ ديبو الحيّة — أنظمة أدِيب المنشورة.**
 *
 * عناوينُ الأنظمة وملخّصاتُها وحدها، لا الموادّ: نصُّ نظامٍ دقيقٌ قانونيًّا، واقتباسُه في جوابٍ
 * يُخاطر بخطإٍ لا يُمسكه حارسُ الأرقام (فهو يحجب عددًا لا مادّةً مَنسوبةً خطأً). فديبو يقول ما
 * النظامُ وأين يُقرأ، لا ما تنصّ عليه مادّتُه السابعة.
 *
 * `docs()` **ترمي** عند فشل القراءة (قرارُ `lib/regulations/data.ts`: صفحةٌ قديمةٌ خيرٌ من
 * فهرسٍ فارغ) — وهنا تُلتقَط ضمن `Promise.allSettled` في `live.ts`، فلا تُسقط غيرَها.
 */
export async function loadLiveRegulationsKnowledge(): Promise<KnowledgeChunk[]> {
  const all = await docs();
  if (!all.length) return [];

  return all.map((d) => ({
    slug: `regulation-${d.slug}`,
    title: d.title,
    body: `${d.summary}\nتفاصيلُه كاملةً في صفحة الأنظمة: ${REG_BASE}/${d.slug}`,
  }));
}
