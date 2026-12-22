// مفرداتُ المهامّ — **مصدرٌ واحدٌ للّوحة والجوّال**. لا شيءَ خادميّ ههنا ولا إطار.
// وكلُّ قيمةٍ يحرسها قيدٌ في القاعدة (`task_assignments_state_check` · `tasks_status_check`)،
// فلا تُزاد قيمةٌ قبل توسيع القيد بترحيل. ويقرأ منها **الإنذارُ الآليّ** حالَ `missed`،
// فهي مفرداتُ حكمٍ لا زينة.

import { clubDayKey } from "./dates";
export type TaskState = "pending" | "delivered" | "missed" | "excused";
export type TaskStatus = "open" | "closed" | "cancelled";

export const STATE_META: Record<TaskState, { label: string; tone: "neutral" | "success" | "danger" | "warning" }> = {
  pending: { label: "معلّقة", tone: "neutral" },
  delivered: { label: "سُلّمت", tone: "success" },
  missed: { label: "لم تُسلَّم", tone: "danger" },
  // «معذور» صمّامُ الأمان: ظرفٌ يعرفه القائد، فلا يصير إنذارًا آليًّا.
  excused: { label: "معذور", tone: "warning" },
};

export const STATE_VALUES = Object.keys(STATE_META) as TaskState[];

/** ما يؤشّره القائد — «معلّقة» ليست تأشيرًا بل عودةٌ إلى الانتظار، فتُعرَض منفصلةً. */
export const MARKABLE: TaskState[] = ["delivered", "missed", "excused"];

export const STATUS_META: Record<TaskStatus, { label: string }> = {
  open: { label: "مفتوحة" },
  closed: { label: "مغلقة" },
  cancelled: { label: "ملغاة" },
};

/* ══ ما بعد الموعد: حالان مشتقّتان للعرض (محمد ٢٠٢٦-١٢-٠٤) ═══════════════════════════════════════════
 * **لا يحكم النظامُ وحده بعد الموعد**: الإسنادُ يبقى «معلّقة» في القاعدة حتى يؤشّر عليه من يحكم على صاحبه، والشاشةُ تقول
 * «متأخّرة» ليراها العضوُ والقائد. والتسليمُ المتأخّرُ مقبولٌ ما دامت المهمّةُ مفتوحة، ويُعرض «بعد الموعد». فلا قيمةَ حالٍ جديدة
 * ولا عمود: الاثنتان من `due_on` (يومٌ بلا ساعة) و`submitted_at` بيوم الرياض. */

export const OVERDUE_LABEL = "متأخّرة";
export const LATE_LABEL = "بعد الموعد";

/** مفتاحُ يوم النادي لهذه اللحظة (`YYYY-MM-DD` بالرياض): ما يُقارَن به `due_on`. */
export const taskToday = (now: number): string => clubDayKey(new Date(now).toISOString());

/**
 * **«متأخّرة»**: إسنادٌ معلّقٌ لم يُسلَّم في مهمّةٍ مفتوحة، مضى يومُ موعدها كلُّه بتوقيت الرياض. يومُ الموعد نفسُه ليس تأخّرًا:
 * الموعدُ «الخميس» يعني حتى آخره. ومهمّةٌ بلا موعدٍ لا تتأخّر.
 */
export function isOverdue(
  a: { state: TaskState; status: TaskStatus; dueOn: string | null; submittedAt: string | null },
  today: string,
): boolean {
  return a.status === "open" && a.state === "pending" && !a.submittedAt && !!a.dueOn && !!today && today > a.dueOn;
}

/** **«بعد الموعد»**: سُلّمت في يومٍ بعد يوم موعدها بتوقيت الرياض (تسليمُ الحادية عشرة ليلًا يومَ الموعد في وقته). */
export function isLateSubmission(submittedAt: string | null, dueOn: string | null): boolean {
  if (!submittedAt || !dueOn) return false;
  const day = clubDayKey(submittedAt);
  return !!day && day > dueOn;
}
