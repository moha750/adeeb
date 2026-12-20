import "server-only";

import type { KnowledgeChunk } from "./knowledge";
import { loadLiveStructureKnowledge } from "./liveStructure";
import { loadLiveEventsKnowledge } from "./liveEvents";
import { loadLiveNewsKnowledge } from "./liveNews";
import { loadLiveLibraryKnowledge } from "./liveLibrary";
import { loadLiveJoinKnowledge } from "./liveJoin";
import { loadLiveRegulationsKnowledge } from "./liveRegulations";
import { loadKnownPagesKnowledge } from "./knownPages";

/**
 * **بوّابةُ المعرفة الحيّة** — كلُّ مصدرٍ لا يثبت في `deebo_knowledge` لأنه يتغيّر (الهيكلة،
 * الفعاليّات، الأخبار، المكتبة، لجانُ التطوّع، الأنظمةُ المنشورة)، وصفحاتُ الموقع المعروفة
 * (`knownPages.ts`، سجلٌّ ثابتٌ في الكود لا في القاعدة).
 *
 * **كلُّ مصدرٍ مستقلٌّ عن غيره**: يُقرأ بـ`Promise.allSettled` لا `Promise.all`، فتعثُّرُ واحدٍ
 * (الأخبار مثلًا) لا يُسقط ما نجح من غيره (الهيكلة). وهذا يخالف عمدًا `loadDeeboMind` التي
 * تُغلق الطلبَ كلَّه عند أيّ تعذّر — لأنّ تلك معرفتُه الأساس، وهذه بابٌ إضافيّ: غيابُه يُفقِر
 * الجوابَ ولا يُسقطه.
 */
export async function loadLiveKnowledge(): Promise<KnowledgeChunk[]> {
  const results = await Promise.allSettled([
    loadLiveStructureKnowledge(),
    loadLiveEventsKnowledge(),
    loadLiveNewsKnowledge(),
    loadLiveLibraryKnowledge(),
    loadLiveJoinKnowledge(),
    loadLiveRegulationsKnowledge(),
  ]);
  // صفحاتُ الموقع المعروفة سجلٌّ ثابتٌ في الكود لا قاعدةً تُستعلَم، فلا تعثُّر فيها يُخشى.
  return [...results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])), ...loadKnownPagesKnowledge()];
}
