// يُستورَد من مكوّنات خادميّة وحدها — المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import { createAdeebServiceClient } from "@adeeb/core";
import { getCurrentAdmin } from "@/lib/auth";
import { fmtDate, fmtDateOnly } from "@/lib/dates";
import { positionLine } from "@/lib/positionLabel";
import { byLine, canExcuse, isLateSubmission, isOverdue, taskToday, type TaskSeat } from "./vocab";
import { presignTaskRead } from "./files";

/**
 * قارئُ غرفة المهامّ — **ما كُلِّفتَ به، وما أسندتَه، وما أسنده غيرُك إلى من تحتك، والمفتوحةُ لك** (محمد ٢٠٢٦-١٢-٠٤).
 *
 * **ومن يحكم على من تقوله القاعدة لا هذا الملفّ** (ترحيل `tasks_05_rules`): `task_reach_of` من يُسند إليهم القارئ، و`task_scope_of`
 * ما يراه من مهامّ غيره وأيَّها يؤشّر عليه وأيَّ مهمّةٍ يعدّل، و`task_open_for` المفتوحةُ له. فلو نُسخ الحكمُ ههنا لافترق يومًا عن
 * حارسه، فرأى في الشاشة ما لا يستطيعه في القاعدة. والقراءةُ بمفتاح الخدمة بمعرّفٍ من الجلسة، والدوالُّ لا تُمنح لمتصفّح.
 *
 * ويتبع **الهويّةَ المعروضة** لا صاحبَ الجلسة (`getCurrentAdmin`): من عاين قائدًا رأى غرفتَه.
 */

import type { ApplicantState, DeliverKind, TaskMode, TaskSource, TaskState, TaskStatus } from "@adeeb/core/tasks";
export type { TaskState, TaskStatus };

export type TaskPerson = {
  id: string;
  name: string;
  avatar: string | null;
  gender: "male" | "female" | null;
};

/** ملفٌّ في تسليم: اسمُه كما رفعه صاحبُه، ورابطُ تنزيله الموقَّع (ساعة)، أو `null` إن لم يُصكّ */
export type TaskFile = { path: string; name: string; size: number; type: string; url: string | null };

/** مهمّةٌ كما يراها صاحبُ الإسناد. */
export type MyTaskRow = {
  assignmentId: string;
  taskId: string;
  title: string;
  description: string | null;
  dueOn: string | null;
  dueLabel: string;
  status: TaskStatus;
  state: TaskState;
  deliver: DeliverKind;
  submission: string | null;
  submittedAt: string | null;
  submittedLabel: string;
  files: TaskFile[];
  note: string | null;
  /** «متأخّرة»: فات يومُ موعدها ولم تُسلَّم (حالٌ مشتقّةٌ للعرض، `isOverdue`) */
  overdue: boolean;
  /** «بعد الموعد»: سُلّمت بعد يوم موعدها (`isLateSubmission`) */
  late: boolean;
  /** من أسندها: «بإسناد قائدة لجنة التصوير» (مقعدُه يومَ أسند) */
  by: string | null;
  /** اعتذارُه المنتظر وسببُه (قرار المجلس الإداريّ)، وهل له أن يعتذر الآن */
  excuse: string | null;
  canExcuse: boolean;
  /** زملاءُ المهمّة: أسماؤهم وحدها، لا تسليماتُهم (قرار المجلس الإداريّ) */
  mates: TaskPerson[];
};

/** صفُّ شخصٍ داخل مهمّةٍ كما يراها من فوقه. */
export type TaskAssignee = TaskPerson & {
  assignmentId: string;
  state: TaskState;
  source: TaskSource;
  submission: string | null;
  submittedLabel: string;
  files: TaskFile[];
  note: string | null;
  overdue: boolean;
  late: boolean;
  by: string | null;
  /**
   * أسنده غيرُ صاحب المهمّة؟ (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): في مهمّةٍ يملكها القارئ لا يُكرَّر «بإسنادك» على كلّ صفّ،
   * ويُقال «من أسندها» حين أسند غيرُه فيها (من يؤشّر على كلّ من فيها يُسند فيها، `_task_editable`). ومُسنِدٌ مجهولٌ ليس «غيرًا».
   */
  byOther: boolean;
  excuse: string | null;
  /**
   * يحكم عليه القارئ؟ (`task_scope_of`) — فيُؤشّر ويُنزع إسنادُه ويحكم في اعتذاره. وإلّا فحالُه تُقرأ ولا تُمسّ. والحكمُ لشاغل المقعد
   * الذي أُسند منه وحده (قرار محمد ٢٠٢٦-١٢-٠٤، المدير السابع): من فوقه يرى ولا يحكم.
   */
  canMark: boolean;
};

export type TaskApplicant = TaskPerson & { state: ApplicantState; appliedLabel: string };

export type ManagedTask = {
  id: string;
  title: string;
  description: string | null;
  dueOn: string | null;
  dueLabel: string;
  status: TaskStatus;
  mode: TaskMode;
  deliver: DeliverKind;
  seats: number | null;
  applyingClosed: boolean;
  /**
   * صاحبُها القارئ («أسندتُها»)، أو أسندها غيرُه إلى من تحته («أسندوها»). و«صاحبُها» شاغلُ مقعد من أنشأها اليوم (`_task_editable`،
   * قرار محمد ٢٠٢٦-١٢-٠٤): من خلف المنشئَ في مقعده صاحبُها، والمنشئُ بعد مغادرته مقعدَه يراها ولا يملكها.
   */
  own: boolean;
  /** صاحبُها حين لا يكون القارئ: «بإسناد منسّق قسم الإنتاج الإعلامي» */
  ownerBy: string | null;
  people: TaskAssignee[];
  /** المتقدّمون لمفتوحةٍ يملكها القارئ: المنتظرون أوّلًا */
  applicants: TaskApplicant[];
  /** يعدّلها القارئ ويغلقها ويلغيها ويُسند فيها؟ (`_task_editable` من القاعدة نفسِها: شاغلُ مقعد صاحبها وحده) */
  canEdit: boolean;
};

/** مهمّةٌ مفتوحة يستطيع القارئ أن يتقدّم لها، أو تقدّم لها وينتظر. */
export type OpenTaskRow = {
  taskId: string;
  title: string;
  description: string | null;
  dueOn: string | null;
  dueLabel: string;
  deliver: DeliverKind;
  seats: number;
  taken: number;
  by: string | null;
  applied: ApplicantState | null;
};

export type TasksData = {
  mine: MyTaskRow[];
  managed: ManagedTask[];
  open: OpenTaskRow[];
  /** من يُسند إليهم القارئ (`task_reach_of`): قائمةُ الإسناد في كلّ مهمّةٍ يعدّلها */
  pool: TaskPerson[];
  /** يملك القدرةَ وتحته أحد؟ (وإلّا فلا إنشاء) */
  canManage: boolean;
  /** جنسُ القارئ (الهويّةُ المعروضة): شاراتُه وما يُقال له بجنسه («معذورة»، «اضغطي «أنجزتها»»)، والمجهولُ بالمذكّر */
  gender: "male" | "female" | null;
  error?: string;
};

const EMPTY: TasksData = { mine: [], managed: [], open: [], pool: [], canManage: false, gender: null };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

type RawTask = {
  id: string; title: string; description: string | null; status: TaskStatus; due_on: string | null; created_at: string;
  created_by: string; assign_mode: TaskMode; deliver_kind: DeliverKind; seats: number | null;
  applying_closed_at: string | null; owner_seat: TaskSeat | null;
};
type RawAssignment = {
  id: string; task_id: string; user_id: string; state: TaskState; source: TaskSource;
  submission: string | null; submitted_at: string | null; note: string | null;
  assigned_by: string | null; assigned_seat: TaskSeat | null; excuse: string | null;
};
type RawApplicant = { task_id: string; user_id: string; state: ApplicantState; created_at: string };
type RawFile = { assignment_id: string; path: string; name: string; size: number; type: string; created_at: string };
type RawPerson = { id: string; full_name: string | null; avatar_url: string | null; gender: string | null };

const TASK_COLS = "id, title, description, status, due_on, created_at, created_by, assign_mode, deliver_kind, seats, applying_closed_at, owner_seat";
const ASSIGNMENT_COLS = "id, task_id, user_id, state, source, submission, submitted_at, note, assigned_by, assigned_seat, excuse";

/** «المهامّ (٥) لم تُطبَّق بعد»: الدالّةُ المفقودة وحدها (`PGRST202`) أو العمودُ المفقود (`42703`) — تُقال جملةً لا رمزًا،
 *  وبلا اسم الترحيل (المراجعة المستقلّة ٢٠٢٦-١٢-٠٥): القارئُ لا يعرف الترحيلات */
const NOT_MIGRATED = "غرفة المهامّ ما جهزت بعد. أبلغ قسم نظم المعلومات.";
const LOAD_FAILED = "تعذّر تحميل المهامّ. حاول مرّة ثانية.";
const migrationGap = (e: { code?: string } | null) => !!e && (e.code === "PGRST202" || e.code === "42703");
/** **نصُّ القاعدة الخامُ لا يصل الناس**: يُكتب في سجلّ الخادم، ويُقال للقارئ جملةٌ تُفهم */
const readError = (e: { code?: string; message?: string }): string => {
  if (migrationGap(e)) return NOT_MIGRATED;
  console.error("[tasks] read failed:", e.code ?? "", e.message ?? "");
  return LOAD_FAILED;
};

/** `now`: لحظةُ الطلب (`requestNow`) — منها يومُ الرياض الذي تُقاس به «متأخّرة». */
export async function getTasks(now: number): Promise<TasksData> {
  const me = await getCurrentAdmin();
  if (!me) return { ...EMPTY, error: "جلستك غير صالحة." };

  const sb = service();
  if (!sb) return { ...EMPTY, error: "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم." };
  const today = taskToday(now);

  // الحكمُ كلُّه من القاعدة: من تحته، وما يراه، والمفتوحةُ له
  const [reachRes, scopeRes, openRes] = await Promise.all([
    sb.rpc("task_reach_of", { p_actor: me.id }),
    sb.rpc("task_scope_of", { p_actor: me.id }),
    sb.rpc("task_open_for", { p_actor: me.id }),
  ]);
  for (const r of [reachRes, scopeRes, openRes]) {
    if (r.error) return { ...EMPTY, error: readError(r.error) };
  }
  const reach = (reachRes.data ?? []) as { user_id: string; degree: number }[];
  const scope = (scopeRes.data ?? []) as { task_id: string; assignment_id: string | null; can_mark: boolean; can_edit: boolean }[];
  const openIds = ((openRes.data ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : (x as { task_open_for: string }).task_open_for));

  const markable = new Set(scope.filter((s) => s.can_mark && s.assignment_id).map((s) => s.assignment_id!));
  const seenIds = new Set(scope.filter((s) => s.assignment_id).map((s) => s.assignment_id!));
  const editable = new Set(scope.filter((s) => s.can_edit).map((s) => s.task_id));

  // إسناداتُه هو، وطلباتُه
  const [mineRes, appsRes] = await Promise.all([
    sb.from("task_assignments").select(ASSIGNMENT_COLS).eq("user_id", me.id),
    sb.from("task_applicants").select("task_id, user_id, state, created_at").eq("user_id", me.id),
  ]);
  if (mineRes.error) return { ...EMPTY, error: readError(mineRes.error) };
  const myAssignments = (mineRes.data ?? []) as RawAssignment[];
  const myApps = (appsRes.data ?? []) as RawApplicant[];

  const myTaskIds = [...new Set(myAssignments.map((a) => a.task_id))];
  const allTaskIds = [...new Set([...scope.map((s) => s.task_id), ...myTaskIds, ...openIds])];
  const { data: tasksRaw, error: tErr } = allTaskIds.length
    ? await sb.from("tasks").select(TASK_COLS).in("id", allTaskIds)
    : { data: [] as RawTask[], error: null };
  if (tErr) return { ...EMPTY, error: readError(tErr) };
  const taskById = new Map<string, RawTask>(((tasksRaw ?? []) as RawTask[]).map((t) => [t.id, t]));

  // إسناداتُ المهامّ المعروضة كلِّها: ما يراه منها (`seenIds`)، وزملاءُ مهامّه (أسماءٌ وحدها)، وعددُ المأخوذ في المفتوحة
  const scopeTaskIds = [...new Set([...scope.map((s) => s.task_id), ...myTaskIds, ...openIds])];
  const { data: allAsgRaw } = scopeTaskIds.length
    ? await sb.from("task_assignments").select(ASSIGNMENT_COLS).in("task_id", scopeTaskIds)
    : { data: [] as RawAssignment[] };
  const allAssignments = (allAsgRaw ?? []) as RawAssignment[];
  const visible = allAssignments.filter((a) => seenIds.has(a.id));

  // المتقدّمون لمفتوحاته، والملفّاتُ لما يراه ولما سلّمه
  const ownedOpen = [...taskById.values()].filter((t) => editable.has(t.id) && t.assign_mode === "open").map((t) => t.id);
  const fileAsg = [...new Set([...visible.map((a) => a.id), ...myAssignments.map((a) => a.id)])];
  const [applRes, filesRes] = await Promise.all([
    ownedOpen.length
      ? sb.from("task_applicants").select("task_id, user_id, state, created_at").in("task_id", ownedOpen)
      : Promise.resolve({ data: [] as RawApplicant[] }),
    fileAsg.length
      ? sb.from("task_files").select("assignment_id, path, name, size, type, created_at").in("assignment_id", fileAsg).order("created_at")
      : Promise.resolve({ data: [] as RawFile[] }),
  ]);
  const applicants = (applRes.data ?? []) as RawApplicant[];
  const filesRaw = (filesRes.data ?? []) as RawFile[];

  // الأسماءُ: من يراهم، وزملاؤه، والمتقدّمون، ومن أسند، وأصحابُ المهامّ، ومن يُسند إليهم
  const personIds = [...new Set([
    ...allAssignments.map((a) => a.user_id),
    ...allAssignments.map((a) => a.assigned_by).filter((x): x is string => !!x),
    ...applicants.map((a) => a.user_id),
    ...[...taskById.values()].map((t) => t.created_by),
    ...reach.map((r) => r.user_id),
  ])];
  const { data: peopleRaw } = personIds.length
    ? await sb.from("profiles").select("id, full_name, avatar_url, gender").in("id", personIds)
    : { data: [] as RawPerson[] };
  const toPerson = (p: RawPerson): TaskPerson => ({
    id: p.id,
    name: p.full_name ?? "بلا اسم",
    avatar: p.avatar_url ?? null,
    gender: p.gender === "male" || p.gender === "female" ? p.gender : null,
  });
  const personById = new Map<string, TaskPerson>(((peopleRaw ?? []) as RawPerson[]).map((p) => [p.id, toPerson(p)]));
  const person = (id: string): TaskPerson => personById.get(id) ?? { id, name: "بلا اسم", avatar: null, gender: null };

  // روابطُ التنزيل الموقَّعة: لما يراه القارئُ وحده (القاعدةُ قالت من يرى)
  const files = new Map<string, TaskFile[]>();
  await Promise.all(filesRaw.map(async (f) => {
    const url = await presignTaskRead(f.path, f.name).catch(() => null);
    const list = files.get(f.assignment_id) ?? [];
    list.push({ path: f.path, name: f.name, size: f.size, type: f.type, url });
    files.set(f.assignment_id, list);
  }));

  /** «بإسناد قائدة لجنة التصوير»: مقعدُ من أسند يومَ أسند، بجنسه */
  const byOf = (seat: TaskSeat | null, userId: string | null, verb: "إسناد" | "طرح" = "إسناد") => {
    if (!userId) return null;
    const p = person(userId);
    return byLine(seat, p.gender === "female", p.name, positionLine, verb);
  };

  /** حالا ما بعد الموعد وتاريخُ التسليم بيوم الرياض */
  const timing = (a: RawAssignment, t: RawTask) => ({
    submittedLabel: fmtDate(a.submitted_at),
    overdue: isOverdue({ state: a.state, status: t.status, dueOn: t.due_on, submittedAt: a.submitted_at }, today),
    late: isLateSubmission(a.submitted_at, t.due_on),
  });

  const mine: MyTaskRow[] = myAssignments
    .map((a) => {
      const t = taskById.get(a.task_id);
      if (!t) return null;
      return {
        assignmentId: a.id,
        taskId: t.id,
        title: t.title,
        description: t.description,
        dueOn: t.due_on,
        dueLabel: fmtDateOnly(t.due_on),
        status: t.status,
        state: a.state,
        deliver: t.deliver_kind,
        submission: a.submission,
        submittedAt: a.submitted_at,
        files: files.get(a.id) ?? [],
        note: a.note,
        by: byOf(a.assigned_seat, a.assigned_by),
        excuse: a.state === "pending" ? a.excuse : null,
        canExcuse: canExcuse({ state: a.state, status: t.status, dueOn: t.due_on, submittedAt: a.submitted_at }, today),
        mates: allAssignments
          .filter((x) => x.task_id === t.id && x.user_id !== me.id)
          .map((x) => person(x.user_id))
          .sort((x, y) => x.name.localeCompare(y.name, "ar")),
        ...timing(a, t),
      } satisfies MyTaskRow;
    })
    .filter((r): r is MyTaskRow => r !== null)
    // المعلَّقُ أوّلًا ثمّ الأقربُ موعدًا — ما ينتظرك قبل ما انتهى
    .sort((x, y) => {
      if (x.state === "pending" && y.state !== "pending") return -1;
      if (y.state === "pending" && x.state !== "pending") return 1;
      return (x.dueOn ?? "9999").localeCompare(y.dueOn ?? "9999");
    });

  const scopeTasks = [...new Set(scope.map((s) => s.task_id))].map((id) => taskById.get(id)).filter((t): t is RawTask => !!t);
  const managed: ManagedTask[] = scopeTasks
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((t) => {
      // صاحبُها من يشغل مقعدَ منشئها اليوم، لا منشئُها بعد أن يغادره
      const own = editable.has(t.id);
      const people = visible
        .filter((a) => a.task_id === t.id)
        .map((a) => ({
          ...person(a.user_id),
          assignmentId: a.id,
          state: a.state,
          source: a.source,
          submission: a.submission,
          files: files.get(a.id) ?? [],
          note: a.note,
          by: byOf(a.assigned_seat, a.assigned_by),
          byOther: !!a.assigned_by && a.assigned_by !== t.created_by,
          excuse: a.state === "pending" ? a.excuse : null,
          canMark: markable.has(a.id),
          ...timing(a, t),
        } satisfies TaskAssignee))
        .sort((a, b) => a.name.localeCompare(b.name, "ar"));
      const order: Record<ApplicantState, number> = { waiting: 0, picked: 1, passed: 2 };
      return {
        id: t.id,
        title: t.title,
        description: t.description,
        dueOn: t.due_on,
        dueLabel: fmtDateOnly(t.due_on),
        status: t.status,
        mode: t.assign_mode,
        deliver: t.deliver_kind,
        seats: t.seats,
        applyingClosed: !!t.applying_closed_at,
        own,
        ownerBy: own ? null : byOf(t.owner_seat, t.created_by, t.assign_mode === "open" ? "طرح" : "إسناد"),
        people,
        applicants: own
          ? applicants
              .filter((a) => a.task_id === t.id)
              .map((a) => ({ ...person(a.user_id), state: a.state, appliedLabel: fmtDate(a.created_at) }))
              .sort((a, b) => order[a.state] - order[b.state] || a.name.localeCompare(b.name, "ar"))
          : [],
        canEdit: editable.has(t.id),
      } satisfies ManagedTask;
    });

  const appByTask = new Map(myApps.map((a) => [a.task_id, a.state]));
  const open: OpenTaskRow[] = openIds
    .map((id) => taskById.get(id))
    .filter((t): t is RawTask => !!t)
    .map((t) => ({
      taskId: t.id,
      title: t.title,
      description: t.description,
      dueOn: t.due_on,
      dueLabel: fmtDateOnly(t.due_on),
      deliver: t.deliver_kind,
      seats: t.seats ?? 0,
      taken: allAssignments.filter((a) => a.task_id === t.id).length,
      by: byOf(t.owner_seat, t.created_by, "طرح"),
      applied: appByTask.get(t.id) ?? null,
    }))
    .sort((a, b) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"));

  const pool = reach.map((r) => person(r.user_id)).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  return { mine, managed, open, pool, canManage: pool.length > 0 && me.caps.includes("manage_tasks"), gender: me.gender };
}
