import "server-only";

import { getCommittees } from "@/app/join/data";
import type { KnowledgeChunk } from "./knowledge";

/**
 * **معرفةُ ديبو الحيّة — لجان التطوّع (صفحة الانضمام).**
 *
 * `getCommittees` نفسُها التي تبني متنَ صفحة `/join` لكلّ زائر (`volunteer_committee_options`،
 * دالّةٌ لا تقرأ جلسةً). هذا يحلّ تحديدًا سؤالًا حقيقيًّا لم يُجَب من قبل: «ماهي اللجان في
 * نادي أدِيب؟». واللجانُ قد تُضاف أو تُعاد تسميتُها، فلا تُكتب أسماؤها في `deebo_knowledge`.
 */
export async function loadLiveJoinKnowledge(): Promise<KnowledgeChunk[]> {
  const committees = await getCommittees();
  if (!committees || !committees.length) return [];

  const lines = committees.map((c) => `- ${c.name}: ${c.description}`);

  return [
    {
      slug: "live-join-committees",
      title: "لجان التطوّع في أدِيب (من صفحة الانضمام)",
      body: lines.join("\n"),
    },
  ];
}
