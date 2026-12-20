/**
 * **بطاقاتُ جواب ديبو** — نوعُها انتقل إلى `lib/deebo/cards.ts` (١١-٢٤) ليقرأه الخادمُ أيضًا
 * (العقلُ يملؤها من القاعدة، `lib/deebo/cardSource.ts`)، وهذا الملفّ يعيد تصديره فلا يتغيّر
 * مسارُ استيراده هنا. الشكلُ نفسُه في اتّفاق الصفحة والعقل (`claude/deebo-answer-contract.md`).
 */
import type { Turn } from "@/lib/deebo/useDeebo";

export type { DeeboCard } from "@/lib/deebo/cards";
import type { DeeboCard } from "@/lib/deebo/cards";

/** الدورُ كما تعرضه الصفحة: دورُ المحادثة ومعه بطاقاتُه إن كانت */
export type ShownTurn = Turn & { cards?: DeeboCard[] };
