import { fmtDayMonth } from "@/lib/dates";
import { firstNameOf } from "@/lib/personName";
import type { Holder } from "../structure/model";

/*
 * كان هذا الملفّ كرتَ المنصب (`PositionCard`) بأنماطه `.pcard-*`، وآخرُ من استعمله «توزيعُ الإشراف» في «إدارتي». صار ذلك القسمُ
 * سطورًا كسطور «تعيين المناصب» (محمد ٢٠٢٦-١٢-٢١)، فسقط الكرتُ وأنماطُه، وبقيت هنا جملةُ الشاغل وحدها لأنّ «تعيين المناصب» يقرؤها.
 */

/** ما يُقال عن الشاغل إن كان تكليفًا أو أصيلًا مجمَّدًا (20261010)، وإلّا لا شيء. */
export function holderNote(h: Holder): string | null {
  if (h.acting) {
    if (h.acting.awaits) return `تكليفًا حتى عودة ${firstNameOf(h.acting.awaits)}`;
    return h.acting.until ? `تكليفًا حتى ${fmtDayMonth(h.acting.until)}` : "تكليفًا";
  }
  // بجنس صاحبه (المراجع ٢٠٢٦-١١-١٤): «مجمَّدة» لها
  const frozen = h.gender === "female" ? "مجمَّدة" : "مجمَّد";
  if (h.frozen) return h.frozen.until ? `${frozen} حتى ${fmtDayMonth(h.frozen.until)}` : frozen;
  return null;
}
