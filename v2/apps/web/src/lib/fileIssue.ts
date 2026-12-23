import { fmtDateOnly } from "./dates";

/** **إصدارُ الملفّ**: يومُه بتوقيت الرياض (`YYYY-MM-DD`)، ومن صدّره (محمد ٢٠٢٦-١٢-٢٣: يُكتب في الملفّ نفسِه، فيُعرف مصدرُه أينما وصل) */
export type FileIssue = { day: string; by: string | null };

/** سطرُ اللوح تحت العنوان: «43 حجزًا، صدر في 23 ديسمبر 2026، صدّره: فلان» — مصدرُه واحدٌ للملفّ ولمعاينته */
export function issueLine(note: string | undefined, issued: FileIssue): string {
  return [note, issued.day ? `صدر في ${fmtDateOnly(issued.day)}` : "", issued.by ? `صدّره: ${issued.by}` : ""].filter(Boolean).join("، ");
}
