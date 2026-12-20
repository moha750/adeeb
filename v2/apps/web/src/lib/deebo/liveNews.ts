import "server-only";

import { getPublicNews } from "@/app/news/data";
import type { KnowledgeChunk } from "./knowledge";

/**
 * **معرفةُ ديبو الحيّة — آخر الأخبار.**
 *
 * `getPublicNews` تُعيد كلَّ خبرٍ منشورٍ منذ أوّل يوم، الأحدثَ أوّلًا — وديبو لا يحتاج الأرشيفَ
 * كلَّه في كلّ سؤال، بل «آخر الأخبار» كما طُلب (نقطة ١ من مهمّة تغذيته). فيُقتصّ أعلاه على
 * الأحدث فقط (`RECENT_LIMIT`)، وما قبلها يبقى في صفحة `/news` لمن يريد القِدَم.
 */
const RECENT_LIMIT = 8;

export async function loadLiveNewsKnowledge(): Promise<KnowledgeChunk[]> {
  const news = await getPublicNews();
  const recent = news.slice(0, RECENT_LIMIT);

  return recent.map((n) => {
    const summary = n.summary?.trim() || n.content?.trim().slice(0, 280) || null;
    const body = [n.dateLabel ? `نُشر في ${n.dateLabel}.` : null, summary].filter((l): l is string => !!l).join("\n");
    return { slug: `news-${n.id}`, title: n.title, body: body || n.title };
  });
}
