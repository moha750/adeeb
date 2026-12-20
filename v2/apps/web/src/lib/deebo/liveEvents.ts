import "server-only";

import { getPublicActivities, type PublicActivity } from "@/app/activities/data";
import type { KnowledgeChunk } from "./knowledge";

/**
 * **معرفةُ ديبو الحيّة — الفعاليّات القادمة.**
 *
 * نفسُ سبب `liveKnowledge.ts`: تاريخُ فعاليّةٍ ومقاعدُها المتبقّية رقمٌ متغيّر، فلا يُكتب في
 * `deebo_knowledge`. تُقرأ هنا من `getPublicActivities` — المصدر نفسُه الذي يُبنى منه الفهرسُ
 * العامّ `/activities` (مفتاح anon، RLS: المنشورُ للزائر وحده) — فلا يَعِد ديبو بفعاليّةٍ لم
 * تُنشر بعد، ولا يُخفي عنه ما نُشر.
 *
 * **القادمةُ وحدها**: `past`/`cancelled` تُستبعدان — فديبو لا يُحدِّث زائرًا عن أمسٍ مضى، ولا
 * يَعِده بفعاليّةٍ أُلغيت. والترتيبُ بالتاريخ الأقرب أوّلًا، كما يرى الزائرُ الصفحةَ نفسَها.
 *
 * **ولكلّ فعاليّةٍ مقطعُها الخاصّ** (`event-<id>`) لا مقطعٌ واحدٌ جامع: حين تُبنى البطاقاتُ
 * (اتّفاقُ الجواب) يختار النموذجُ فعاليّةً بمعرّفها، فيحتاج معرّفًا لكلّ واحدةٍ من الآن.
 */

const seatsLine = (a: PublicActivity): string => {
  if (a.unlimited) return "تسجيلٌ غير محدود.";
  if (a.full) return "اكتملت مقاعدها.";
  if (a.splitByGender) return `متبقٍّ: ${a.maleRemaining ?? 0} للرجال، ${a.femaleRemaining ?? 0} للنساء.`;
  return `متبقٍّ ${a.totalRemaining ?? 0} مقعدًا.`;
};

const audienceLine = (a: PublicActivity): string | null =>
  a.targetGender === "male" ? "للرجال." : a.targetGender === "female" ? "للنساء." : null;

function eventBody(a: PublicActivity): string {
  const when = `في ${a.dateLabel}، ${a.timeLabel}${a.location ? ` — ${a.location}` : ""}.`;
  // وصفٌ مقصوصٌ لا كاملًا: معرفةُ ديبو حشوٌ في كلّ سؤال، والوصفُ الطويل ثمنُه رموزٌ بلا طائل هنا.
  const desc = a.description?.trim() ? a.description.trim().slice(0, 280) : null;
  const lines = [when, desc, audienceLine(a), seatsLine(a)].filter((l): l is string => !!l);
  return lines.join("\n");
}

export async function loadLiveEventsKnowledge(): Promise<KnowledgeChunk[]> {
  const activities = await getPublicActivities();
  const upcoming = activities
    .filter((a) => !a.past && !a.cancelled)
    .sort((a, b) => a.date.localeCompare(b.date));

  return upcoming.map((a) => ({
    slug: `event-${a.id}`,
    title: a.name,
    body: eventBody(a),
  }));
}
