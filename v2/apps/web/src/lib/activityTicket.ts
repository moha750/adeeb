import { toLatinDigits } from "@adeeb/core";
import type { PublicActivity } from "@/app/activities/data";
import { AUDIENCE_LABEL, TYPE_META } from "@/lib/activities";
import { arCount } from "@/lib/arabicCount";
import { dateOnlyParts, fmtWallClock } from "@/lib/dates";

/** تذكرةُ الفعاليّة في الرئيسيّة: ما يُكتب على كعبها وورقتها */
export type ActivityTicket = {
  id: string;
  name: string;
  /** نوعُها ولمن هي: «ورشة للنساء» */
  kind: string;
  day: string;
  /** الشهر، ومعه السنةُ لما مضى */
  month: string;
  /** ما يبقى من موعدها بعد اليوم والشهر: «الأربعاء، 10 صباحًا» */
  line: string;
  place: string | null;
  cover: string | null;
  href: string;
  state: { text: string; icon: "seat" | "closed" | "off" | "past" };
  /** تُحجز الآن */
  open: boolean;
};

const SEATS: Parameters<typeof arCount>[1] = ["مقعد واحد", "مقعدان", "مقاعد", "مقعدًا"];
/** حتى هذا العدد يُقال كم بقي، وفوقه «المقاعد متاحة» */
const FEW = 10;

const stateOf = (a: PublicActivity): ActivityTicket["state"] => {
  if (a.past) return { text: "انتهت", icon: "past" };
  if (a.cancelled) return { text: "أُلغيت", icon: "off" };
  if (a.full) return { text: "اكتملت المقاعد", icon: "seat" };
  if (a.closed) return { text: "أُغلق التسجيل", icon: "closed" };
  if (a.unlimited) return { text: "التسجيل مفتوح", icon: "seat" };
  const m = Math.max(a.maleRemaining ?? 0, 0), f = Math.max(a.femaleRemaining ?? 0, 0);
  const left = a.splitByGender ? m + f : a.totalRemaining ?? 0;
  // بقي لجنسٍ واحدٍ في فعاليّةٍ للجنسين: يُسمّى، كي لا يأتي من لا مقعد له
  const only = a.splitByGender && !a.targetGender && (!m || !f) ? (m ? " للرجال" : " للنساء") : "";
  return { text: `${left <= FEW ? `بقي ${arCount(left, SEATS)}` : "المقاعد متاحة"}${only}`, icon: "seat" };
};

export const activityTicket = (a: PublicActivity): ActivityTicket => {
  const d = dateOnlyParts(a.date);
  const kind = TYPE_META[a.type]?.label ?? "نشاط";
  return {
    id: a.id,
    name: toLatinDigits(a.name),
    kind: a.targetGender ? `${kind} ${AUDIENCE_LABEL[a.targetGender]}` : kind,
    day: String(d?.day ?? ""),
    month: [d?.month, a.past ? d?.year : null].filter(Boolean).join(" "),
    line: [d?.weekday, a.startTime ? fmtWallClock(a.startTime) : ""].filter(Boolean).join("، "),
    place: a.location ? toLatinDigits(a.location) : null,
    cover: a.cover,
    href: `/activities/${a.id}`,
    state: stateOf(a),
    open: !a.past && !a.cancelled && !a.full && !a.closed,
  };
};
