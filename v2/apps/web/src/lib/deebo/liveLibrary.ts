import "server-only";

import { getShelf } from "@/app/library/shelf";
import type { KnowledgeChunk } from "./knowledge";

/**
 * **معرفةُ ديبو الحيّة — المكتبة.**
 *
 * مصدرُها `getShelf` نفسُه الذي يبني رفّ `/library` العامّ (anon + RLS: المنشورُ وحده). تُقتصّ
 * على ما تعرضه الصفحةُ لكلّ كتاب: عنوانُه ونوعُه وسنتُه — لا وصفٌ، لأنّ `getShelf` لا تُخرجه
 * (ملخّصُ الكتاب غيرُ مُستعمَلٍ في الصفحة نفسِها، فلا يُقرأ من مصدرٍ ثانٍ يُخالفها).
 *
 * **ولكلّ كتابٍ مقطعُه الخاصّ** (`book-<id>`) لا مقطعٌ واحدٌ جامع (كان كذلك حتّى ١١-٢٤): حين
 * تُبنى بطاقاتُ الكتب (اتّفاقُ الجواب) يختار النموذجُ كتابًا بمعرّفه، كما يختار فعاليّةً أو
 * خبرًا من قبل.
 */
export async function loadLiveLibraryKnowledge(): Promise<KnowledgeChunk[]> {
  const { books, error } = await getShelf();
  if (error || !books.length) return [];

  return books.map((b) => ({
    slug: `book-${b.id}`,
    title: b.title,
    body: `${b.kindLabel}${b.yearLabel ? `، ${b.yearLabel}` : ""}.`,
  }));
}
