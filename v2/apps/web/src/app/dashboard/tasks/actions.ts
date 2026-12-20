"use server";

import { revalidatePath } from "next/cache";
import { createAdeebServiceClient } from "@adeeb/core";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth";
import { kickDispatch } from "@/lib/notifications/emit";
import { TASK_EXCUSE_MAX, TASK_MAX_FILES, TASK_MAX_SEATS, isTaskFileKey, type DeliverKind, type TaskMode } from "./vocab";
import {
  TASK_FILES_READY, TASK_FILE_EXT, TASK_FILE_MAX, dropTaskFiles, headTaskFile, presignTaskUpload, sweepTaskFiles, taskFileKey,
} from "./files";

/**
 * أفعالُ غرفة المهامّ — **كلُّها بجلسة صاحبها لا بمفتاح الخدمة**.
 *
 * ودوالُّ القاعدة تقرأ الفاعلَ من `auth.uid()` لا من مُدخَل — وهذا قرارٌ لا عادة: ثغرةُ
 * `p_actor` (٢٠٢٦-٠٨-٠٦) كشفت أنّ دالّةً تصدّق من يقول إنّه الفاعل تصير بابَ انتحال. فمن
 * أراد أن يُسنِد أو يؤشّر فليأتِ بجلسته، والقاعدةُ تعرفه بنفسها.
 *
 * **والمعاينةُ كاملةٌ منذ ٢٠٢٦-١١-٢٠** (قرار المالك، `lib/view-as.ts`): من عاين قائدًا رأى غرفتَه وفعل
 * باسمه — `createClient()` يحمل رمزَ المعايَن، فـ`auth.uid()` في القاعدة هو المعايَن.
 *
 * **والإشعاراتُ تولد في القاعدة** (`notify_event` في دوالّ `tasks_05_rules`)، فيُنادى `kickDispatch()` بعد ردّها لتوزَّع في الطلب
 * نفسِه. **وملفّاتُ التسليم** تُرفع من جهاز صاحبها إلى الدلو مباشرةً برابطٍ يصكّه `requestTaskUpload`، ثمّ يُرسَل مسارُها مع
 * التسليم بعد أن يتحقّق الخادمُ أنّها في الدلو بحجمها ونوعها (`submitTask`).
 */

export type TaskResult = { ok: boolean; message: string };

type G = "male" | "female" | null;
/**
 * **الرسالةُ بجنس من يقرؤها** (المراجعة المستقلّة، ٢٠٢٦-١٢-٠٥): «سجّل دخولك» و«اختصره» و«ما تقدر…» كانت تصل ريم ونورة بالمذكّر.
 * فالجنسُ من الهويّة المعروضة نفسِها (`getCurrentAdmin`، مخبّأةٌ في الطلب)، ومن لا جنسَ في ملفّه يُخاطَب بالمذكّر كبقيّة البوّابة.
 */
const fm = (g: G, m: string, f: string) => (g === "female" ? f : m);
const actorGender = async (): Promise<G> => (await getCurrentAdmin().catch(() => null))?.gender ?? null;

const errors = (g: G): Record<string, string> => ({
  NOT_AUTHENTICATED: `جلستك غير صالحة. ${fm(g, "سجّل", "سجّلي")} دخولك من جديد.`,
  NOT_AUTHORIZED: fm(g, "ما تقدر تعدّل هذه المهمّة أو تسند فيها.", "ما تقدرين تعدّلين هذه المهمّة أو تسندين فيها."),
  TITLE_REQUIRED: "عنوان المهمّة مطلوب.",
  TASK_NOT_FOUND: "ما لقينا المهمّة.",
  // تلميحُ الفتح لمن يملكه (أفعالُ من يدير المهمّة)؛ وصاحبُ الإسناد يُقال له ما يخصّه (`memberClosed`)
  TASK_CLOSED: `المهمّة مغلقة، ${fm(g, "افتحها", "افتحيها")} أوّلًا.`,
  TASK_CANCELLED: "المهمّة ملغاة، ما يُحكم فيها على أحد.",
  ASSIGNMENT_NOT_FOUND: "ما لقينا الإسناد.",
  NOT_OWNER: "هذا الإسناد ليس لك.",
  NOT_ON_SELF: fm(g, "ما تقدر تسند لنفسك أو تحكم على نفسك.", "ما تقدرين تسندين لنفسك أو تحكمين على نفسك."),
  // **الحكمُ للمقعد لا للدرجة** (قرار محمد ٢٠٢٦-١٢-٠٤، المدير السابع): الإسنادُ بالسلّم، والحكمُ لشاغل المقعد الذي أُسند منه،
  // والمهمّةُ لشاغل مقعد من أنشأها؛ ومن فوقهما يرى ولا يحكم. والجملةُ تقول ذلك بكلام الناس لا بكلام اللائحة (المراجعة المستقلّة)
  TARGET_NOT_BELOW: fm(g, "ما تقدر تسند إلا لمن تحتك.", "ما تقدرين تسندين إلا لمن تحتك."),
  NOT_JUDGE: "الحكم هنا لمن أسندها، ومن فوقه يرى ولا يحكم.",
  TASK_LOCKED: "تعديل المهمّة وإغلاقها لصاحبها.",
  // مبنيٌّ للمجهول: يقرؤه صاحبُ التسليم بعد أن حكم عليه غيرُه
  ALREADY_MARKED: "حُكم على تسليمك، فما يتعدّل بعد الحكم.",
  BAD_STATE: "حالة غير معروفة.",
  BAD_STATUS: "حالة غير معروفة.",
  BAD_MODE: "طريقة إسناد غير معروفة.",
  BAD_DELIVER: "طريقة تسليم غير معروفة.",
  SEATS_REQUIRED: `${fm(g, "حدّد كم شخصًا تحتاج", "حدّدي كم شخصًا تحتاجين")}، من 1 إلى ${TASK_MAX_SEATS}.`,
  SEATS_FULL: "اكتمل العدد في هذه المهمّة.",
  NOT_TASK_OWNER: "الاختيار وإغلاق التقدّم لصاحب المهمّة وحده.",
  NOT_OPEN_TASK: "هذه المهمّة ليست مفتوحة للتقدّم.",
  APPLYING_CLOSED: "أُغلق التقدّم لهذه المهمّة.",
  ALREADY_IN: `${fm(g, "أنت", "أنتِ")} في هذه المهمّة من قبل.`,
  NOT_ELIGIBLE: "هذه المهمّة ليست مفتوحة لك.",
  APPLICANT_NOT_FOUND: "ما فيه طلب ينتظر الاختيار.",
  FILES_REQUIRED: `${fm(g, "أرفق", "أرفقي")} ملفًّا واحدًا على الأقل.`,
  TOO_MANY_FILES: `الحد ${TASK_MAX_FILES} ملفات.`,
  BAD_FILE: `في الملفات ملف ما وصلنا كاملًا، ${fm(g, "أرفقه", "أرفقيه")} من جديد.`,
  SUBMISSION_TOO_LONG: `التسليم أطول من المسموح، ${fm(g, "اختصره", "اختصريه")}.`,
  REASON_REQUIRED: `${fm(g, "اكتب", "اكتبي")} سبب اعتذارك.`,
  REASON_TOO_LONG: `السبب أطول من ${TASK_EXCUSE_MAX} حرف، ${fm(g, "اختصره", "اختصريه")}.`,
  ALREADY_SUBMITTED: `سلّمتها من قبل، ${fm(g, "فما تقدر تعتذر عنها", "فما تقدرين تعتذرين عنها")}.`,
  EXCUSE_LATE: `فات موعد المهمّة، ${fm(g, "فما تقدر تعتذر عنها", "فما تقدرين تعتذرين عنها")} الآن.`,
  NO_EXCUSE: "ما فيه اعتذار ينتظر.",
  EXCUSE_PENDING: `اعتذارك ينتظر الحكم. ${fm(g, "اسحبه أوّلًا إذا تبي تسلّمها", "اسحبيه أوّلًا إذا تبين تسلّمينها")}.`,
});
/**
 * **الرمزُ الواحد يُقال بحسب من يقرؤه** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): «افتحها أوّلًا» كانت تصل العضوَ الذي يسلّم أو
 * يعتذر، وهو لا يملك فتحها؛ و`ALREADY_SUBMITTED` في النزع غيرُه في الاعتذار. فلكلّ فعلٍ أن يبدّل ما يخصّه، والباقي من `errors`.
 */
type Overrides = (g: G) => Record<string, string>;
const memberClosed: Overrides = (g) => ({ TASK_CLOSED: `المهمّة مغلقة، ${fm(g, "ما تقدر تسلّمها", "ما تقدرين تسلّمينها")} الحين.` });
const excuseClosed: Overrides = (g) => ({ TASK_CLOSED: `المهمّة مغلقة، ${fm(g, "ما تقدر تعتذر عنها", "ما تقدرين تعتذرين عنها")} الحين.` });
const applyClosed: Overrides = (g) => ({ TASK_CLOSED: `المهمّة مغلقة، ${fm(g, "ما تقدر تتقدّم لها", "ما تقدرين تتقدّمين لها")} الحين.` });
const unassignErrors: Overrides = (g) => ({
  ALREADY_SUBMITTED: `سُلّمت هذه المهمّة، ${fm(g, "فاحكم", "فاحكمي")} عليها بدل نزع الإسناد.`,
  ALREADY_MARKED: "حُكم على هذا الإسناد، فما يُنزع بعد الحكم.",
});
const retry = (g: G) => `تعذّر تنفيذ الطلب. ${fm(g, "حاول", "حاولي")} مرّة ثانية.`;

const toArabic = (raw: string, g: G, overrides?: Overrides): string => {
  const map = overrides ? { ...errors(g), ...overrides(g) } : errors(g);
  const code = Object.keys(map)
    .sort((a, b) => b.length - a.length)
    .find((c) => raw.includes(c));
  return code ? map[code] : retry(g);
};
/** رسالةُ رمزٍ بجنس الفاعل، لما يُردّ قبل نداء القاعدة */
const refuse = async (code: string): Promise<TaskResult> => ({ ok: false, message: errors(await actorGender())[code] });

/** النداءُ بجلسة صاحبه، ومعه ما ترجعه الدالّة (مساراتُ ما حذفه النزع) — لا يخرج منه إلى المتصفّح إلّا ما يقوله `call` */
async function rpc(fn: string, args: Record<string, unknown>, okMsg: string, notifies: boolean, overrides?: Overrides) {
  const sb = await createClient();
  const { data, error } = await sb.rpc(fn, args);
  if (error) return { result: { ok: false, message: toArabic(error.message, await actorGender(), overrides) } as TaskResult, data: null as unknown };
  revalidatePath("/dashboard/tasks");
  if (notifies) kickDispatch();
  return { result: { ok: true, message: okMsg } as TaskResult, data: data as unknown };
}

/** كلُّ فعلٍ يمرّ من هنا: نداءٌ واحدٌ بجلسة صاحبه، وترجمةٌ واحدة، وتحديثٌ واحد للصفحة. */
async function call(fn: string, args: Record<string, unknown>, okMsg: string, notifies = false, overrides?: Overrides): Promise<TaskResult> {
  return (await rpc(fn, args, okMsg, notifies, overrides)).result;
}

/** مفتاحُ الخدمة لقراءة ما يلزم الخادمَ وحده (ملفّاتُ تسليمٍ قبل استبدالها) — بعد أن قالت القاعدةُ إنّ الفاعلَ صاحبُه */
function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}
async function filesOf(assignmentId: string): Promise<string[]> {
  const sb = service();
  if (!sb) return [];
  const { data } = await sb.from("task_files").select("path").eq("assignment_id", assignmentId);
  return ((data ?? []) as { path: string }[]).map((f) => f.path);
}

export async function createTask(input: {
  title: string; description: string; dueOn: string; mode: TaskMode; seats: number | null; deliver: DeliverKind;
}): Promise<TaskResult> {
  if (!input.title.trim()) return refuse("TITLE_REQUIRED");
  return call("create_task", {
    p_title: input.title.trim(),
    p_description: input.description.trim() || null,
    p_committee: null,
    p_due_on: input.dueOn || null,
    p_mode: input.mode,
    p_seats: input.mode === "open" ? input.seats : null,
    p_deliver: input.deliver,
  }, input.mode === "open" ? "طُرحت المهمّة، ووصل خبرها من تحتك." : "أُنشئت المهمّة.", input.mode === "open");
}

export async function updateTask(input: {
  taskId: string; title: string; description: string; dueOn: string;
}): Promise<TaskResult> {
  if (!input.title.trim()) return refuse("TITLE_REQUIRED");
  return call("update_task", {
    p_task: input.taskId,
    p_title: input.title.trim(),
    p_description: input.description.trim() || null,
    p_due_on: input.dueOn || null,
  }, "حُفظت المهمّة.", true);
}

export async function assignTask(taskId: string, userId: string): Promise<TaskResult> {
  return call("assign_task", { p_task: taskId, p_user: userId }, "أُسندت المهمّة.", true);
}

/**
 * **النزعُ يأخذ ملفّاتِ تسليمه من الدلو معه** (الصفُّ يذهب، فلا يبقى في الدلو ما لا صاحبَ له).
 *
 * **وما يُحذف تقوله القاعدة لا المتصفّح** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): كان `assignmentId` الذي يرسله المتصفّح
 * يُقرأ بمفتاح الخدمة وتُحذف ملفّاتُه بعد نزعٍ يرجع ساكتًا إن لم يجد إسنادًا، فيُحذف تسليمُ أيّ أحد. فصارت `unassign_task` تُرجع
 * مساراتِ ما حذفته هي، ولا يُحذف من الدلو غيرُها؛ ويُتحقَّق قبل النداء أنّ الإسنادَ لهذه المهمّة ولهذا الشخص (احتياطٌ ثانٍ،
 * والحكمُ للقاعدة). والتوقيعُ باقٍ بمعاملاته الثلاثة لأنّ الغرفةَ تناديه به.
 */
export async function unassignTask(taskId: string, userId: string, assignmentId: string): Promise<TaskResult> {
  const sb = service();
  if (sb) {
    const { data } = await sb.from("task_assignments").select("task_id, user_id").eq("id", assignmentId).maybeSingle();
    const a = data as { task_id: string; user_id: string } | null;
    if (!a || a.task_id !== taskId || a.user_id !== userId) return refuse("ASSIGNMENT_NOT_FOUND");
  }
  const { result, data } = await rpc("unassign_task", { p_task: taskId, p_user: userId }, "نُزع الإسناد.", true, unassignErrors);
  if (result.ok && Array.isArray(data)) {
    await dropTaskFiles((data as unknown[]).filter((p): p is string => typeof p === "string" && p.startsWith(`tasks/${assignmentId}/`)));
  }
  return result;
}

/** `gender`: جنسُ المختار كما تعرفه الغرفة، فالجملةُ عنه بجنسه («اخترتها، ووصلها…») */
export async function pickApplicant(taskId: string, userId: string, gender: G = null): Promise<TaskResult> {
  return call("pick_task_applicant", { p_task: taskId, p_user: userId }, fm(gender, "اخترته، ووصله إشعار الإسناد.", "اخترتها، ووصلها إشعار الإسناد."), true);
}

export async function closeApplying(taskId: string): Promise<TaskResult> {
  return call("close_task_applying", { p_task: taskId }, "أُغلق التقدّم.", true);
}

export async function applyTask(taskId: string): Promise<TaskResult> {
  return call("apply_task", { p_task: taskId }, "تقدّمت لها، وطلبك ينتظر الاختيار.", true, applyClosed);
}

export async function withdrawApplication(taskId: string): Promise<TaskResult> {
  return call("withdraw_task_application", { p_task: taskId }, "سحبت تقدّمك.");
}

export type TaskUploadTicket = { ok: true; url: string; path: string } | { ok: false; message: string };

/**
 * **رابطُ رفع ملفٍّ واحد في تسليم** — كمرفقات الاستبيان (`requestSurveyUpload`): يُطلب ساعةَ يختار صاحبُ الإسناد ملفَّه، فيرفعه
 * جهازُه إلى الدلو مباشرةً. ولا يُصكّ إلّا لصاحب إسنادٍ معلّقٍ في مهمّةٍ مفتوحة تسليمُها ملفّات، بنوعٍ وحجمٍ يقبلهما الدلو.
 * (القراءةُ بجلسته: سياسةُ الإسناد تُريه إسنادَه وحده.)
 */
export async function requestTaskUpload(input: { assignmentId: string; type: string; size: number }): Promise<TaskUploadTicket> {
  // الهويّةُ المعروضة (في المعاينة الكاملة: المعايَن، كما يراه `auth.uid()` في القاعدة)، والإسنادُ لها وحدها: من يرى إسنادَ غيره
  // (مشرفٌ أو من فوقه) لا يُصكّ له رفعٌ في تسليمه. ومنها جنسُ من تُكتب له الرسالة
  const me = await getCurrentAdmin();
  const g: G = me?.gender ?? null;
  const E = errors(g);
  const fail = (message: string): TaskUploadTicket => ({ ok: false, message });
  if (!TASK_FILES_READY) return fail(`رفع الملفات غير متاح الآن. ${fm(g, "أبلغ", "أبلغي")} الإدارة.`);
  if (!TASK_FILE_EXT[input.type]) return fail("الصيغة غير مدعومة، المدعوم PDF أو صورة.");
  if (!(input.size > 0) || input.size > TASK_FILE_MAX) return fail("الملف أكبر من 10 ميغابايت.");

  const sb = await createClient();
  const { data: a } = await sb.from("task_assignments").select("id, user_id, state, task_id").eq("id", input.assignmentId).maybeSingle();
  if (!a || !me || a.user_id !== me.id) return fail(E.ASSIGNMENT_NOT_FOUND);
  if (a.state !== "pending") return fail(E.ALREADY_MARKED);
  // ولا رفعَ والاعتذارُ قائم (محمد ٢٠٢٦-١٢-٠٤): القاعدةُ ترفض التسليمَ نفسَه، فلا يُصكّ له رفعٌ يتيم
  const { data: ex } = await sb.from("task_assignments").select("excuse").eq("id", input.assignmentId).maybeSingle();
  if (ex?.excuse) return fail(E.EXCUSE_PENDING);
  const { data: t } = await sb.from("tasks").select("status, deliver_kind").eq("id", a.task_id).maybeSingle();
  if (!t || t.status !== "open") return fail(memberClosed(g).TASK_CLOSED);
  if (t.deliver_kind !== "files") return fail("تسليم هذه المهمّة ليس ملفات.");

  // **كنسُ يتامى هذا الإسناد** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): ملفٌّ رُفع ثمّ لم يُسلَّم (أُغلقت الصفحة، أو استُبدل قبل
  // الإرسال) يبقى في الدلو بلا صفّ. يُكنس عند كلّ طلب رفعٍ في الإسناد نفسِه، كمرفقات الاستبيان (`sweepSurveyFiles`)، ولا يُمسّ
  // ما في التسليم المحفوظ. والقراءةُ بمفتاح الخدمة بعد أن ثبت أنّ الإسنادَ للقارئ.
  const kept = new Set(await filesOf(input.assignmentId));
  await sweepTaskFiles(input.assignmentId, kept).catch(() => {});

  const path = taskFileKey(input.assignmentId, input.type);
  const signed = await presignTaskUpload(path, input.type);
  return signed ? { ok: true, url: signed, path } : fail(`تعذّر تجهيز الرفع. ${fm(g, "حاول", "حاولي")} مرّة ثانية.`);
}

/**
 * **التسليمُ بشكل مهمّته**: النصُّ كما كان، والملفّاتُ قائمتُها كاملةً (يُتحقَّق من كلّ ملفٍّ في الدلو، ويُكتب حجمُه ونوعُه من الدلو
 * لا من المتصفّح)، و«أنجزتها» بلا شيء. وما خرج من القائمة يُحذف من الدلو بعد نجاح الحفظ.
 */
export async function submitTask(
  assignmentId: string,
  submission: string,
  files?: { path: string; name: string }[],
): Promise<TaskResult> {
  let stored: { path: string; name: string; size: number; type: string }[] | null = null;
  let before: string[] = [];
  if (files) {
    if (files.length > TASK_MAX_FILES) return refuse("TOO_MANY_FILES");
    // الإسنادُ للقارئ قبل أن يُمسّ الدلو (القاعدةُ تحكم بـ`NOT_OWNER` بعدُ، وهذا كي لا يُحذف أدناه ملفٌّ في تسليم غيره)
    const me = await getCurrentAdmin();
    const sb = service();
    const own = me && sb ? ((await sb.from("task_assignments").select("user_id").eq("id", assignmentId).maybeSingle()).data as { user_id: string } | null) : null;
    if (!me || !own || own.user_id !== me.id) return refuse("ASSIGNMENT_NOT_FOUND");
    before = await filesOf(assignmentId);
    stored = [];
    for (const f of files) {
      if (typeof f?.path !== "string" || !isTaskFileKey(assignmentId, f.path)) return refuse("BAD_FILE");
      const head = await headTaskFile(assignmentId, f.path);
      if (!head || !TASK_FILE_EXT[head.type] || head.size > TASK_FILE_MAX) {
        // **ما رُفض يُحذف لحظتَه** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): رابطُ الرفع لا يوقّع الحجم (`aws4fetch` يُسقط
        // `content-length` من التوقيع)، فقد يصل الدلوَ ملفٌّ أكبر من الحدّ؛ والفحصُ هنا يردّه، فلا يبقى في الدلو ينتظر الكنس.
        // ولا يُمسّ ملفٌّ في التسليم المحفوظ.
        if (head && !before.includes(f.path)) await dropTaskFiles([f.path]);
        return refuse("BAD_FILE");
      }
      stored.push({ path: f.path, name: (f.name ?? "").slice(0, 200).trim() || "ملف", size: head.size, type: head.type });
    }
  }
  const r = await call("submit_task", { p_assignment: assignmentId, p_submission: submission, p_files: stored }, "حُفظ تسليمك.", true, memberClosed);
  if (r.ok && stored) await dropTaskFiles(before.filter((p) => !stored!.some((f) => f.path === p)));
  return r;
}

export async function withdrawSubmission(assignmentId: string): Promise<TaskResult> {
  const before = await filesOf(assignmentId);
  const r = await call("withdraw_task_submission", { p_assignment: assignmentId }, "رجعت عن تسليمك.", false, memberClosed);
  if (r.ok) await dropTaskFiles(before);
  return r;
}

export async function markTask(assignmentId: string, state: string, note: string): Promise<TaskResult> {
  return call("mark_task", { p_assignment: assignmentId, p_state: state, p_note: note.trim() || null }, state === "pending" ? "انفتح التسليم من جديد." : "حُفظ الحكم.", true);
}

export async function setTaskStatus(taskId: string, status: string): Promise<TaskResult> {
  const msg = status === "closed" ? "أُغلقت المهمّة، ووصل الخبر من لم يسلّم." : status === "cancelled" ? "أُلغيت المهمّة." : "فُتحت المهمّة.";
  return call("set_task_status", { p_task: taskId, p_status: status }, msg, true);
}

/** **الاعتذار** (قرار المجلس الإداريّ ٢٠٢٦-١٢-٠٤): طلبٌ بسببه يصل من يحكم، ولا يغيّر الحال. */
export async function requestExcuse(assignmentId: string, reason: string): Promise<TaskResult> {
  if (!reason.trim()) return refuse("REASON_REQUIRED");
  return call("request_task_excuse", { p_assignment: assignmentId, p_reason: reason.trim() }, "وصل اعتذارك، والحكم لمن أسندها.", true, excuseClosed);
}

export async function withdrawExcuse(assignmentId: string): Promise<TaskResult> {
  return call("withdraw_task_excuse", { p_assignment: assignmentId }, "سحبت اعتذارك.", false, excuseClosed);
}

/** **إبقاؤها عليه**: يُطوى الاعتذار وتبقى المهمّةُ معلّقة، ويصله ذلك. (وقبولُه حكمُ «معذور».) `gender`: جنسُ صاحب الاعتذار من الغرفة. */
export async function declineExcuse(assignmentId: string, note: string, gender: G = null): Promise<TaskResult> {
  return call("decline_task_excuse", { p_assignment: assignmentId, p_note: note.trim() || null }, fm(gender, "بقيت المهمّة عليه، ووصله إشعار.", "بقيت المهمّة عليها، ووصلها إشعار."), true);
}
