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

/* ══ الإسنادُ والتسليم بأشكالهما (محمد ٢٠٢٦-١٢-٠٤، ترحيل `tasks_05_rules`) ═══════════════════════════════════
 * كلُّ قيمةٍ هنا يحرسها قيدٌ في القاعدة: `tasks_assign_mode_check`، و`tasks_deliver_kind_check`، و`task_assignments_source_check`،
 * وحالُ المتقدّم في `task_applicants`. فلا تُزاد قيمةٌ قبل ترحيلٍ يوسّع قيدَها. */

/** إلى أشخاصٍ بأعيانهم، أم مفتوحةٌ يتقدّم لها من يستطيع صاحبُها الإسنادَ إليه */
export type TaskMode = "direct" | "open";
/** ما يسلّمه صاحبُ الإسناد: ملفّاتٌ وصورٌ (ومعها سطرٌ اختياريّ)، أو نصٌّ مكتوب، أو «أنجزتها» وحدها */
export type DeliverKind = "files" | "text" | "done";
/** كيف صار في المهمّة: أُسند إليه، أم اختاره صاحبُها من المتقدّمين */
export type TaskSource = "assigned" | "applied";
/** طلبُ التقدّم: ينتظر الاختيار، أو اختير، أو لم يُختر (اكتمل العددُ أو أُغلق التقدّم) */
export type ApplicantState = "waiting" | "picked" | "passed";

export const MODE_META: Record<TaskMode, { label: string }> = {
  direct: { label: "إلى أشخاص تختارهم" },
  open: { label: "مفتوحة يتقدّم لها من تحتك" },
};
export const MODE_VALUES = Object.keys(MODE_META) as TaskMode[];

/** `label` في نموذج الإنشاء وسطرِ النافذة، و`chip` في شارة الكرت (قصيرةٌ تقول النوع) */
export const DELIVER_META: Record<DeliverKind, { label: string; chip: string }> = {
  files: { label: "ملفات وصور", chip: "ملفات" },
  text: { label: "نص مكتوب", chip: "نص" },
  done: { label: "زر «أنجزتها» وحده", chip: "أنجزتها" },
};
export const DELIVER_VALUES = Object.keys(DELIVER_META) as DeliverKind[];

export const APPLICANT_META: Record<ApplicantState, { label: string }> = {
  waiting: { label: "ينتظر الاختيار" },
  picked: { label: "اختير" },
  passed: { label: "لم يُختر" },
};

/** أكثرُ ما يُرفق بتسليمٍ واحد (توأمُ `TOO_MANY_FILES` في `submit_task`) */
export const TASK_MAX_FILES = 10;
/** حدُّ عدد المفتوحة (توأمُ `tasks_seats_check`) */
export const TASK_MAX_SEATS = 50;
/** حدُّ سبب الاعتذار (توأمُ `task_assignments_excuse_check`) */
export const TASK_EXCUSE_MAX = 500;
/** حدُّ السطر الذي يرافق الملفّات (توأمُ `SUBMISSION_TOO_LONG` في `submit_task`) */
export const TASK_FILES_LINE_MAX = 300;

/** مقعدُ من أسند أو طرح كما تحفظه القاعدة (`_task_seat`: رتبةٌ ووحدةٌ وتكليف) */
export type TaskSeat = { rank: string | null; unit: string | null; acting?: boolean };

/**
 * **من أسندها، بالمصدر** (قانونُ الهويّة: «بتنظيم لجنة التأليف» لا «نظّمها»، فلا يُخطأ في جنس الفعل): «بإسناد قائدة لجنة التصوير»،
 * والمقعدُ بجنس صاحبه، و«تكليفًا» للمكلَّف. وإن لم يُعرف المقعدُ فاسمُه. `verb`: «إسناد» أو «طرح» (للمفتوحة).
 */
export function byLine(
  seat: TaskSeat | null | undefined,
  female: boolean,
  name: string | null,
  line: (rank: string | null, unit: string | null, gender: "male" | "female") => string | null,
  verb: "إسناد" | "طرح" = "إسناد",
): string | null {
  const s = seat ? line(seat.rank, seat.unit, female ? "female" : "male") : null;
  const who = s ? (seat?.acting ? `${s} تكليفًا` : s) : name;
  return who ? `ب${verb} ${who}` : null;
}

/** ما بقي من عدد المفتوحة: لا يقلّ عن صفر */
export const seatsLeft = (seats: number | null, taken: number): number => Math.max(0, (seats ?? 0) - taken);

/**
 * **مسارُ ملفّ التسليم في الدلو**: `tasks/<الإسناد>/<uuid>.<امتداد>` — توأمُ القيد `task_files_path_shape`، فلا يُنسب إلى تسليمٍ
 * ملفٌّ رُفع لإسنادٍ آخر.
 */
export function isTaskFileKey(assignmentId: string, key: string): boolean {
  const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
  if (!new RegExp(`^${uuid}$`).test(assignmentId)) return false;
  return new RegExp(`^tasks/${assignmentId}/${uuid}\\.(pdf|jpg|png|webp)$`).test(key);
}

/**
 * **أيُرسَل التسليم؟** بشكل مهمّته: النصُّ بكلامٍ غير فارغ، والملفّاتُ بملفٍّ واحدٍ على الأقلّ وفي حدّها والسطرُ في حدّه، و«أنجزتها»
 * دائمًا. يُرجع سببَ المنع جملةً بلغة أدِيب أو `null`.
 */
export function deliverBlock(kind: DeliverKind, text: string, files: number): string | null {
  if (kind === "text") return text.trim() ? null : "اكتب ما أنجزته أولًا.";
  if (kind === "files") {
    if (files === 0) return "أرفق ملفًّا واحدًا على الأقل.";
    if (files > TASK_MAX_FILES) return `الحد ${TASK_MAX_FILES} ملفات.`;
    if (text.trim().length > TASK_FILES_LINE_MAX) return `السطر أطول من ${TASK_FILES_LINE_MAX} حرف.`;
  }
  return null;
}

/**
 * **أيعتذر؟** (قرار المجلس الإداريّ ٢٠٢٦-١٢-٠٤) إسنادٌ معلّقٌ لم يُسلَّم في مهمّةٍ مفتوحة لم يمضِ يومُ موعدها بتوقيت الرياض — توأمُ
 * `request_task_excuse`. يومُ الموعد نفسُه ما زال قبله.
 */
export function canExcuse(
  a: { state: TaskState; status: TaskStatus; dueOn: string | null; submittedAt: string | null },
  today: string,
): boolean {
  return a.status === "open" && a.state === "pending" && !a.submittedAt && (!a.dueOn || !today || today <= a.dueOn);
}
