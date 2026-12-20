"use client";

/**
 * غرفةُ المهامّ على قالب «قائمة السجلّات» (٢٠٢٦-١١-٠٢).
 *
 * **قراراتُ محمد (٢٠٢٦-١٢-٠٤):** السلّمُ خمسُ درجات تُحسب بين الفاعل والشخص بمقاعد الشخص، فمن يُسنَد إليه ومن يُؤشَّر عليه ومن
 * يعدّل المهمّة كلُّه من القاعدة (`pool`، `canMark`، `canEdit`)؛ والغرفةُ تُخفي ما لا يُستطاع ولا تحرسه. **أربعةُ وجوه:**
 * «كُلِّفتُ بها» (إسناداتُ القارئ، يسلّمها بشكل مهمّتها: ملفّاتٍ أو نصًّا أو «أنجزتها»، ويعتذر عنها قبل موعدها)، و«أسندتُها»
 * (مهامُّه بمن فيها ومتقدّمي مفتوحاتها)، و«أسندوها» (ما أسنده غيرُه إلى من تحته: يراه، ويؤشّر حيث تبلغ درجتُه درجةَ من أسند)،
 * و«مفتوحة» (المفتوحةُ التي يتقدّم لها). وكلُّ مهمّةٍ تقول من أسندها بالمصدر («بإسناد قائدة لجنة التصوير»).
 * و«متأخّرة» و«بعد الموعد» حالان مشتقّتان للعرض: الإسنادُ يبقى «معلّقة» حتى يحكم عليه من يؤشّر.
 */
import type { RoomView } from "../view";
import { TASKS_ROOM } from "./tasks.meta";
import { Fragment, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Field, Modal, ModalSectionHeading, Select, Textarea, matchesSearch } from "@adeeb/design-system";
import {
  CalendarBlank, ChatCenteredText, ClockCountdown, FilePdf, FileImage, Flask, HandPalm, HourglassMedium, HandWaving, ListChecks, LockSimple,
  LockSimpleOpen, Megaphone, Paperclip, PaperPlaneTilt, SealCheck, Signature, TextAlignRight, UserMinus, UserPlus, Users, UsersThree,
} from "@phosphor-icons/react";
import { ArrowCounterClockwise, CaretDown, Check, DownloadSimple, Eye, PencilSimple, Plus, Prohibit, X } from "@/app/_components/glyphs";
import { Avatar } from "@/app/dashboard/_components/Avatar";
import { DropdownMenu } from "@/app/dashboard/_components/DropdownMenu";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import {
  APPLICANT_META, DELIVER_META, DELIVER_VALUES, LATE_LABEL, MARKABLE, MODE_META, MODE_VALUES, OVERDUE_LABEL, STATE_META, STATUS_META,
  TASK_EXCUSE_MAX, TASK_FILES_LINE_MAX, TASK_MAX_FILES, TASK_MAX_SEATS, deliverBlock, seatsLeft,
  type DeliverKind, type TaskMode,
} from "@/app/dashboard/tasks/vocab";
import type { ManagedTask, MyTaskRow, OpenTaskRow, TaskAssignee, TaskFile, TaskState, TasksData } from "@/app/dashboard/tasks/data";
import {
  applyTask, assignTask, closeApplying, createTask, declineExcuse, markTask, pickApplicant, requestExcuse, requestTaskUpload,
  setTaskStatus, submitTask, unassignTask, updateTask, withdrawApplication, withdrawExcuse, withdrawSubmission,
} from "@/app/dashboard/tasks/actions";
import { UPLOAD_RULES, checkFile, shrinkImage } from "@/lib/upload";
import { formatBytesAr } from "@/lib/bytes";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { AdSay } from "../say";
import { AdLine } from "../account";
import { AdUpload } from "../upload";
import { FormHint } from "../form";
import { AdActs, AdBadge, AdButton, AdCard, AdConfirm, AdEmpty, AdNote, AdRow, type AdAction, type AdMeta, type AdOp, type AdTone } from "../primitives";
import { CollectionRoom, type Position } from "../collection";
import { dayParts, fmtNum } from "../format";

const AR_TASK: ArForms = ["مهمّة واحدة", "مهمّتان", "مهامّ", "مهمّة"];
/** بعد «إلى»: «مسندة إلى عضو واحد، إلى عضوين، إلى 3 أعضاء، إلى 12 عضوًا» (بلا تشكيلٍ لا يلزم، المراجعة المستقلّة ٢٠٢٦-١٢-٠٥) */
const AR_TO_MEMBER: ArForms = ["عضو واحد", "عضوين", "أعضاء", "عضوًا"];
/** مفعولًا به بعد «تحتاج»: «تحتاج شخصًا واحدًا» — كانت «تحتاج شخصٌ واحد» لحنًا (المدير السابع ٢٠٢٦-١٢-٠٤) */
const AR_PEOPLE_ACC: ArForms = ["شخصًا واحدًا", "شخصين", "أشخاص", "شخصًا"];
const AR_FILES: ArForms = ["ملفّ واحد", "ملفّان", "ملفات", "ملفًّا"];
/** والمعدودُ مفعولًا به («سلّمت ملفّين») — «سلّمت ملفّان» لحنٌ وُجد في الفحص (٢٠٢٦-١٢-٠٤) */
const AR_FILES_ACC: ArForms = ["ملفًّا واحدًا", "ملفّين", "ملفات", "ملفًّا"];
/** **الكلمةُ بجنس صاحبها** (المدير السابع ٢٠٢٦-١٢-٠٤): كانت «اعتذاره» و«إبقاؤها عليه» و«تقدّم» و«اختير» و«معذور» تُقال
 *  لريم ونورة. والمجهولُ جنسُه يُخاطَب بالمذكّر كما في بقيّة البوّابة. */
const byGender = (g: "male" | "female" | null | undefined, m: string, f: string) => (g === "female" ? f : m);
const APPLICANT_FEM: Record<keyof typeof APPLICANT_META, string> = { waiting: "تنتظر الاختيار", picked: "اختيرت", passed: "لم تُختر" };

const TONE: Record<(typeof STATE_META)[TaskState]["tone"], AdTone> = { neutral: "neutral", success: "ok", danger: "bad", warning: "warn" };
/** **«الحكم» كلمةٌ واحدةٌ في الصفحة** (محمد ٢٠٢٦-١٢-٠٤، من الحاليّة والبديل متجاورين): كانت «التأشير» في الزرّ والقائمة والملحوظة
 *  ولا يعرفها العضو، و«احكم» و«تنتظر الحكم» بجانبها اسمٌ ثانٍ للشيء نفسِه. فصارت «الإسناد والحكم» و«حفظ الحكم» و«الحكم على فلان»،
 *  وملحوظتُه عند العضو «ملحوظة على تسليمك». والقاعدةُ والكودُ يبقيان على `mark`. */
/** رموزُ الأحكام الثلاثة في قائمة المُسنَد: ما يُحكم به على تسليمه */
const MARK_ICON: Record<TaskState, ReactNode> = { pending: null, delivered: <Check />, missed: <X />, excused: <HandPalm /> };
/** رمزُ شكل التسليم: في شارته، وفي سطره */
const DELIVER_ICON: Record<DeliverKind, ReactNode> = { files: <Paperclip />, text: <TextAlignRight />, done: <SealCheck /> };

/** حالُ الإسناد كما تُعرض: «متأخّرة» مكانَ «معلّقة» حين يفوت الموعدُ بلا تسليم (حالٌ مشتقّة، والقاعدةُ تقول «معلّقة») */
const stateLabel = (state: TaskState, overdue: boolean, gender?: "male" | "female" | null) =>
  overdue ? OVERDUE_LABEL : state === "excused" ? byGender(gender, STATE_META.excused.label, "معذورة") : STATE_META[state].label;
const StateChip = ({ state, overdue, gender }: { state: TaskState; overdue: boolean; gender?: "male" | "female" | null }) => (
  <AdBadge tone={overdue ? "bad" : TONE[STATE_META[state].tone]}>{stateLabel(state, overdue, gender)}</AdBadge>
);
/**
 * **الشارةُ تقول مرحلةَ المهمّة، والدورُ على من** (محمد ٢٠٢٦-١٢-٠٤، المدير السابع). كانت «معلّقة» تُكتب للمهمّة الجديدة وللمسلَّمة
 * التي تنتظر الحكم معًا، فلا يعرف العضو أوصل تسليمُه أم لا، وتُقرأ «موقوفة». فصارت المراحلُ: «تنتظرك» (لم تُسلَّم والدورُ دورُه،
 * بلون الهويّة، وهي اسمُ موضعها في المبدّل)، و«متأخّرة»، و«تنتظر الحكم» (سلّمها والدورُ دورُ من أسند، محايدةً: لا شيءَ عليه)،
 * ثمّ الأحكامُ الثلاثة. والقاعدةُ تبقى «pending» للأوليين، والفرقُ بينهما التسليم. **والاعتذارُ المنتظرُ «تنتظر الحكم»** أيضًا:
 * الدورُ فيه دورُ من أسند، و«تنتظرك» فوق سطر «اعتذارك ينتظر الحكم» تناقضه.
 */
const PendingChip = ({ submitted, overdue }: { submitted: boolean; overdue: boolean }) =>
  overdue ? <AdBadge tone="bad">{OVERDUE_LABEL}</AdBadge>
    : submitted ? <AdBadge tone="neutral" icon={<HourglassMedium />}>تنتظر الحكم</AdBadge>
    : <AdBadge tone="info" icon={<PaperPlaneTilt />}>تنتظرك</AdBadge>;

/** سطرُ التسليم تحت اسم المُسنَد: متى سُلّم (و«بعد الموعد» إن تأخّر)، أو أنّه لم يُسلَّم وفات موعدُه */
const submittedLine = (p: TaskAssignee) =>
  p.submittedLabel
    ? `سُلّم في ${p.submittedLabel}${p.late ? `، ${LATE_LABEL}` : ""}`
    : p.overdue ? "لا تسليم، وفات الموعد." : "لا تسليم بعد.";

/** «سلّمتَ 3 ملفات»، «سلّمتَ: نصّه»، «أنجزتَها»: سطرُ تسليم القارئ في كرته بشكل مهمّته */
const mySubmittedLine = (m: MyTaskRow): string | null => {
  if (!m.submittedAt) return null;
  if (m.deliver === "files") return `سلّمت ${arCount(m.files.length, AR_FILES_ACC)}${m.submission ? `: ${m.submission}` : ""}`;
  if (m.deliver === "done") return `أنجزتها في ${m.submittedLabel}`;
  return m.submission ? `تسليمك: ${m.submission}` : null;
};

/** المرفقُ كما يُختار ويُرفع: مسارُه في الدلو، واسمُه، وحجمُه ونوعُه بعد التصغير */
type Draft = { path: string; name: string; size: number; type: string };
const fileRow = (f: { name: string; size: number; type: string }) => ({
  name: f.name, meta: formatBytesAr(f.size), icon: f.type.startsWith("image/") ? <FileImage /> : <FilePdf />,
});

/** ملفّاتُ تسليمٍ للقراءة: سطرٌ لكلّ ملفٍّ باسمه وفعلِ «تنزيل» (رابطٌ موقَّعٌ لساعة، كمرفقات الاستبيان في نتائجه) */
function FilesRead({ files, label }: { files: TaskFile[]; label: string }) {
  if (!files.length) return null;
  return (
    <ul className="ad-lines">
      {files.map((f, k) => (
        <AdLine key={f.path} icon={<Paperclip />} k={k ? undefined : label} v={f.name} disabled={!f.url}
          onClick={f.url ? () => window.open(f.url!, "_blank", "noopener") : undefined}
          act={{ icon: <DownloadSimple />, text: "تنزيل", label: `تنزيل ${f.name}` }} />
      ))}
    </ul>
  );
}

/** سجلُّ الغرفة: إسنادُ القارئ، أو مهمّةٌ يراها بمن فيها (له أو لغيره)، أو مفتوحةٌ له. */
type Item =
  | { kind: "mine"; id: string; title: string; dueOn: string | null; m: MyTaskRow }
  | { kind: "unit"; id: string; title: string; dueOn: string | null; t: ManagedTask }
  | { kind: "open"; id: string; title: string; dueOn: string | null; o: OpenTaskRow };

type Result = { ok: boolean; message: string };

/** نافذةُ المهمّة: إنشاءٌ (`taskId: null`) أو تعديل، و`was` ما كانت عليه فلا يُحفظ التعديلُ قبل أوّل تغيير */
type TaskForm = {
  taskId: string | null; title: string; desc: string; due: string; mode: TaskMode; seats: string; deliver: DeliverKind;
  was?: { title: string; desc: string; due: string };
};
/** خطوةُ الحكم في نافذة الإسناد: حالٌ تُؤشَّر، أو «إبقاؤها عليه» (ردُّ الاعتذار)، وملحوظتُها قبل الحفظ */
type Marking = { id: string; state: TaskState | "keep"; note: string };

/**
 * **أسماءُ المواضع** (محمد ٢٠٢٦-١٢-٠٥، من الحاليّة والبديل متجاورَين على 320 و360 و390): كانت «ما كُلِّفتُ به» و«أسندها غيري»
 * و«مفتوحة لي» تنكسر سطرين في جوّالٍ عرضُه 320، والمبدّلُ سطرٌ واحدٌ في الجوّال (`DESIGN.md`). فصارت أفعالًا قصيرةً بالمعنى نفسِه،
 * و«مفتوحة» اسمُ ما يختاره القائدُ حين ينشئها، و«لي» مفهومةٌ لأنّ الموضعَ لا يعرض إلّا ما يحقّ له التقدّمُ إليه.
 */
const NAMES = { mine: "كُلِّفتُ بها", unit: "أسندتُها", others: "أسندوها", open: "مفتوحة" };
/** المعاينة: بعين قائدٍ يُسند أو عضوٍ لا يُسند */
export type TasksDemo = { as: "leader" | "member" };

/** `demo`: معاينةُ الحالات على جهاز التطوير وحده (`dashboard/tasks/demo.ts`)، موسومةً فوق الغرفة. تُحذف بعد الاعتماد. */
export function TasksRoom({ data, view, demo }: { data: TasksData; serverNow: number; view?: RoomView; demo?: TasksDemo | false }) {
  const N = NAMES;
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  // النوافذُ تقرأ سجلَّها من البيانات نفسِها لا من نسخةٍ محفوظة — فتتبع تحديثَ الخادم بعد كلّ فعل
  const [mineId, setMineId] = useState<string | null>(null);
  const [unitId, setUnitId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [excuseId, setExcuseId] = useState<string | null>(null);
  const [excuseText, setExcuseText] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [fileDrafts, setFileDrafts] = useState<Record<string, Draft[]>>({});
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [over, setOver] = useState(0);
  const [pick, setPick] = useState("");
  const [marking, setMarking] = useState<Marking | null>(null);
  const [form, setForm] = useState<TaskForm | null>(null);
  const [cancelling, setCancelling] = useState<ManagedTask | null>(null);
  const [unassigning, setUnassigning] = useState<{ taskId: string; person: TaskAssignee } | null>(null);

  const run = (fn: () => Promise<Result>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast.success(r.message); after?.(); router.refresh(); } else toast.error(r.message);
    });

  const items = useMemo<Item[]>(() => [
    ...data.mine.map((m) => ({ kind: "mine" as const, id: `m:${m.assignmentId}`, title: m.title, dueOn: m.dueOn, m })),
    ...data.managed.map((t) => ({ kind: "unit" as const, id: `u:${t.id}`, title: t.title, dueOn: t.dueOn, t })),
    ...data.open.map((o) => ({ kind: "open" as const, id: `o:${o.taskId}`, title: o.title, dueOn: o.dueOn, o })),
  ], [data.mine, data.managed, data.open]);

  const mine = mineId ? data.mine.find((m) => m.assignmentId === mineId) ?? null : null;
  const unit = unitId ? data.managed.find((t) => t.id === unitId) ?? null : null;
  const open = openId ? data.open.find((o) => o.taskId === openId) ?? null : null;
  const excusing = excuseId ? data.mine.find((m) => m.assignmentId === excuseId) ?? null : null;
  const marked = marking && unit ? unit.people.find((p) => p.assignmentId === marking.id) ?? null : null;
  const editable = (m: MyTaskRow) => m.state === "pending" && m.status === "open";
  /** **يسلّم من لا اعتذارَ له قائم** (محمد ٢٠٢٦-١٢-٠٤): «أنجزتها» بجانب «اعتذارك ينتظر الحكم» يقول أمرين متناقضين، فمن اعتذر
   *  يسحب اعتذارَه أوّلًا ثمّ يسلّم. والقاعدةُ ترفض التسليم والاعتذارُ قائم (`EXCUSE_PENDING`). */
  const deliverable = (m: MyTaskRow) => editable(m) && !m.excuse;
  const draftOf = (m: MyTaskRow) => drafts[m.assignmentId] ?? m.submission ?? "";
  const filesOf = (m: MyTaskRow): Draft[] => fileDrafts[m.assignmentId] ?? m.files.map(({ path, name, size, type }) => ({ path, name, size, type }));

  const openMine = (m: MyTaskRow) => { setUploadError(null); setOver(0); setMineId(m.assignmentId); };
  const closeMine = () => { if (!pending && !uploading) setMineId(null); };
  const openUnit = (t: ManagedTask) => { setPick(""); setMarking(null); setUnitId(t.id); };
  const closeUnit = () => { if (!pending) { setUnitId(null); setMarking(null); } };
  const openExcuse = (m: MyTaskRow) => { setExcuseText(m.excuse ?? ""); setExcuseId(m.assignmentId); };
  const openCreate = () => setForm({ taskId: null, title: "", desc: "", due: "", mode: "direct", seats: "", deliver: "text" });
  const openEdit = (t: ManagedTask) => {
    const was = { title: t.title, desc: t.description ?? "", due: t.dueOn ?? "" };
    setForm({ taskId: t.id, ...was, mode: t.mode, seats: t.seats ? String(t.seats) : "", deliver: t.deliver, was });
  };
  const closeForm = () => { if (!pending) setForm(null); };
  const seatsNum = form ? Number(form.seats) : 0;
  const seatsBad = !!form && !form.taskId && form.mode === "open" && !(Number.isInteger(seatsNum) && seatsNum >= 1 && seatsNum <= TASK_MAX_SEATS);
  const formChanged = !!form && (!form.was || form.title !== form.was.title || form.desc !== form.was.desc || form.due !== form.was.due);
  const saveForm = () => {
    if (!form) return;
    run(
      () => form.taskId
        ? updateTask({ taskId: form.taskId, title: form.title, description: form.desc, dueOn: form.due })
        : createTask({ title: form.title, description: form.desc, dueOn: form.due, mode: form.mode, seats: form.mode === "open" ? seatsNum : null, deliver: form.deliver }),
      () => setForm(null),
    );
  };

  /**
   * **رفعُ ملفٍّ ساعةَ يُختار** (كمرفقات الاستبيان، `useRespond`): يُفحص بحدود مرفقات الاستبيان نفسِها، وتُصغَّر الصورة، ثمّ يُطلب رابطٌ
   * موقَّعٌ ويُرفع إلى الدلو مباشرةً. والقائمةُ مسودّةٌ في الصفحة حتى «حفظ التسليم». والمعاينةُ لا ترفع شيئًا.
   */
  const uploadOne = async (m: MyTaskRow, picked: File): Promise<Draft | string> => {
    const why = checkFile(picked, UPLOAD_RULES.surveyFile);
    if (why) return why;
    const file = await shrinkImage(picked, UPLOAD_RULES.surveyFile);
    const stored = UPLOAD_RULES.surveyFileStored.maxBytes;
    if (file.size > stored) return `الحجم ${formatBytesAr(file.size)} والحد ${formatBytesAr(stored)}: ${byGender(data.gender, "اختر", "اختاري")} أصغر منه`;
    const ref = { name: picked.name, size: file.size, type: file.type };
    if (demo) return { path: `tasks/${m.assignmentId}/${crypto.randomUUID()}.pdf`, ...ref };
    const t = await requestTaskUpload({ assignmentId: m.assignmentId, type: file.type, size: file.size });
    if (!t.ok) return t.message;
    try {
      const res = await fetch(t.url, { method: "PUT", body: file, headers: { "content-type": file.type } });
      if (!res.ok) return `تعذّر رفع الملف. ${byGender(data.gender, "حاول", "حاولي")} مجدّدًا.`;
    } catch {
      return `انقطع الاتصال أثناء الرفع. ${byGender(data.gender, "حاول", "حاولي")} مجدّدًا.`;
    }
    return { path: t.path, ...ref };
  };
  /** يرفع الملفّاتِ واحدًا واحدًا، ويُبقي ما نجح ويقول أوّلَ ما تعثّر */
  const uploadMany = async (m: MyTaskRow, files: File[]): Promise<Draft[]> => {
    setUploadError(null);
    setUploading(files.length);
    const done: Draft[] = [];
    let first: string | null = null;
    for (const f of files) {
      const r = await uploadOne(m, f);
      if (typeof r === "string") first ??= r; else done.push(r);
      setUploading((n) => Math.max(0, n - 1));
    }
    setUploading(0);
    setUploadError(first);
    return done;
  };
  const putFiles = (m: MyTaskRow, next: Draft[]) => setFileDrafts((d) => ({ ...d, [m.assignmentId]: next }));
  const clearDraft = (id: string) => {
    setDrafts((d) => { const n = { ...d }; delete n[id]; return n; });
    setFileDrafts((d) => { const n = { ...d }; delete n[id]; return n; });
  };
  const saveSubmission = (m: MyTaskRow) => {
    const files = m.deliver === "files" ? filesOf(m).map(({ path, name }) => ({ path, name })) : undefined;
    run(() => submitTask(m.assignmentId, m.deliver === "done" ? "" : draftOf(m), files), () => { setMineId(null); clearDraft(m.assignmentId); });
  };

  /**
   * **المواضع** (محمد ٢٠٢٦-١٢-٠٤): الأربعةُ الأولى ظاهرةٌ وما بعدها في «المزيد» (القالب). «كُلِّفتُ بها» لكلّ أحد؛ و«أسندتُها» لمن
   * يُسند؛ و«أسندوها» لمن تحته من أسند إليه غيرُه؛ و«مفتوحة» لمن له مفتوحة. ثمّ حالاتُ ما كُلِّف به. والملغاةُ نادرة.
   */
  const anyOthers = data.managed.some((t) => !t.own);
  const anyOwn = data.canManage || data.managed.some((t) => t.own);
  const positions: Position<Item>[] = [
    { key: "mine", label: N.mine, match: (i) => i.kind === "mine", empty: "ما عليك مهامّ" },
    ...(anyOwn
      ? [{ key: "unit", label: N.unit, match: (i: Item) => i.kind === "unit" && i.t.own && i.t.status !== "cancelled", empty: "ما أسندت مهامّ بعد", canCreate: true }]
      : []),
    ...(anyOthers
      ? [{ key: "others", label: N.others, match: (i: Item) => i.kind === "unit" && !i.t.own && i.t.status !== "cancelled", empty: "ما فيه مهامّ أسندها غيرك لمن تحتك." }]
      : []),
    ...(data.open.length
      ? [{ key: "open", label: N.open, match: (i: Item) => i.kind === "open", empty: "ما فيه مهامّ مفتوحة لك الحين." }]
      : []),
    { key: "waiting", label: "تنتظرك", match: (i) => i.kind === "mine" && deliverable(i.m) && !i.m.submittedAt, empty: "ما فيه مهمّة تنتظرك." },
    { key: "delivered", label: STATE_META.delivered.label, match: (i) => i.kind === "mine" && i.m.state === "delivered", empty: "ما فيه مهمّة سُلّمت بعد." },
    { key: "missed", label: STATE_META.missed.label, match: (i) => i.kind === "mine" && i.m.state === "missed", empty: "ما فيه مهمّة فات تسليمها." },
    ...(data.managed.some((t) => t.status === "cancelled")
      ? [{ key: "cancelled", label: "الملغاة", match: (i: Item) => i.kind === "unit" && i.t.status === "cancelled", empty: "ما فيه مهمّة ملغاة.", rare: true }]
      : []),
  ];

  /** الشاراتُ: الحالُ أوّلًا بلونها، ثمّ النوعُ محايدًا برمزه (المفتوحة). */
  const chips = (i: Item) => {
    if (i.kind === "mine") {
      return (
        <>
          {/* **والمغلقةُ «تنتظر الحكم» لا «تنتظرك»** (المدير التاسع ٢٠٢٦-١٢-٠٥، تتمّةُ قاعدة الدور): لا تسليمَ فيها، فالدورُ دورُ من أسند.
              والملغاةُ «ملغاة» وحدها: بلغه «ما عليك فيها شيء»، فلا مرحلةَ تُكتب فوقها */}
          {i.m.state === "pending" && i.m.status === "cancelled" ? null : i.m.state === "pending" ? <PendingChip submitted={!!i.m.submittedAt || !!i.m.excuse || i.m.status !== "open"} overdue={i.m.overdue && i.m.status === "open"} /> : <StateChip state={i.m.state} overdue={false} gender={data.gender} />}
          {i.m.status !== "open" && <AdBadge>{STATUS_META[i.m.status].label}</AdBadge>}
          {/* ولا شارةَ «اعتذرت» (محمد ٢٠٢٦-١٢-٠٤): الماضي يُقرأ اعتذارًا مقبولًا وهو ينتظر الحكم، والسطرُ الكهرمانيّ يقوله
              كاملًا، وإذا قُبل صارت شارةُ الحال نفسُها «معذور». */}
          {/* **لا شارةَ لشكل التسليم** (محمد ٢٠٢٦-١٢-٠٤، المدير السابع): «أنجزتها» على مهمّةٍ لم تُنجز تُقرأ حكمًا، و«تأكيد» مثلُها
              تضليلًا. والزرُّ الأساسيّ يقول الشكلَ بنفسه («رفع التسليم»، «تسليم المهمّة»، «أنجزتها»)، وسطرُ التسليم يقول ما سُلّم،
              ونوعُه مكتوبٌ في نافذة المهمّة. فالشارةُ هنا للحال وحدها. */}
        </>
      );
    }
    if (i.kind === "open") {
      return i.o.applied === "waiting"
        ? <AdBadge tone="warn">{byGender(data.gender, APPLICANT_META.waiting.label, APPLICANT_FEM.waiting)}</AdBadge>
        : <AdBadge icon={<Megaphone />}>مفتوحة</AdBadge>;
    }
    const waiting = i.t.applicants.filter((a) => a.state === "waiting").length;
    return (
      <>
        {/* **حالُ المهمّة لا تُكتب وهي جارية** (المدير السابع ٢٠٢٦-١٢-٠٤): كانت «مفتوحة» الخضراء بجانب شارة «مفتوحة» (طريقةُ الإسناد)
            كلمةً واحدةً بمعنيين في كرتٍ واحد. فتُكتب «مغلقة» و«ملغاة» وحدهما، كما في كروت «كُلِّفتُ بها» أعلاه. */}
        {i.t.status !== "open" && <AdBadge>{STATUS_META[i.t.status].label}</AdBadge>}
        {i.t.mode === "open" ? <AdBadge icon={<Megaphone />}>{i.t.applyingClosed ? "مفتوحة، أُغلق التقدّم" : "مفتوحة"}</AdBadge> : null}
        {waiting ? <AdBadge tone="warn">{`ينتظر الاختيار ${fmtNum(waiting)}`}</AdBadge> : null}
        {i.t.people.some((p) => p.excuse && p.canMark) ? <AdBadge tone="warn" icon={<HandWaving />}>اعتذار ينتظرك</AdBadge> : null}
      </>
    );
  };

  /**
   * **السطورُ مصدرُها واحدٌ في العرضين**: من أسندها أوّلًا (قرار محمد: كلُّ مهمّةٍ تقول من أسندها)، ثمّ التفصيل، ثمّ ما يخصّ الوجه:
   * للقارئ زملاؤه وملحوظةُ من أشّر وتسليمُه واعتذارُه، ولمن يُسند من فيها وحالُ تسليمهم بأعدادها وعددُ المفتوحة، وللمتقدّم ما تحتاجه.
   */
  const info = (i: Item): AdMeta[] => {
    if (i.kind === "mine") {
      const m = i.m;
      const out: AdMeta[] = [];
      if (m.by) out.push({ icon: <Signature />, text: m.by });
      if (m.description) out.push({ icon: <TextAlignRight />, text: m.description, clip: true });
      if (m.mates.length) out.push({ icon: <UsersThree />, text: `معك فيها: ${m.mates.map((p) => p.name).join("، ")}`, clip: true });
      if (m.note) out.push({ icon: <ChatCenteredText />, text: `ملحوظة على تسليمك: ${m.note}`, clip: true });
      const sent = mySubmittedLine(m);
      if (sent) out.push({ icon: DELIVER_ICON[m.deliver], text: sent, clip: true });
      if (m.late) out.push({ icon: <ClockCountdown />, text: `التسليم ${LATE_LABEL}`, tone: "warn" });
      if (m.excuse) out.push({ icon: <HandWaving />, text: `اعتذارك ينتظر الحكم: ${m.excuse}`, tone: "warn", clip: true });
      return out;
    }
    if (i.kind === "open") {
      const o = i.o;
      return [
        ...(o.by ? [{ icon: <Signature />, text: o.by }] : []),
        ...(o.description ? [{ icon: <TextAlignRight />, text: o.description, clip: true }] : []),
        { icon: <Users />, text: `تحتاج ${arCount(o.seats, AR_PEOPLE_ACC)}، بقي ${fmtNum(seatsLeft(o.seats, o.taken))}` },
        { icon: DELIVER_ICON[o.deliver], text: `التسليم: ${DELIVER_META[o.deliver].label}` },
      ];
    }
    const t = i.t;
    const out: AdMeta[] = [
      ...(t.ownerBy ? [{ icon: <Signature />, text: t.ownerBy }] : []),
      ...(t.description ? [{ icon: <TextAlignRight />, text: t.description, clip: true }] : []),
    ];
    const people = t.people;
    if (t.mode === "open" && t.seats) {
      out.push({ icon: <Users />, text: `اختير ${fmtNum(people.length)} من ${fmtNum(t.seats)}، وتقدّم ${fmtNum(t.applicants.length)}` });
    } else {
      out.push({ icon: <Users />, text: people.length ? `مسندة إلى ${arCount(people.length, AR_TO_MEMBER)}${t.own ? "" : " تحتك"}` : "ما أُسندت لأحد بعد." });
    }
    // **«معلّقة» كانت تجمع حالين** (المراجعة المستقلّة ٢٠٢٦-١٢-٠٥): من سلّم وينتظر الحكم، ومن لم يسلّم شيئًا. فصارت عدّين لا يتداخلان،
    // والاعتذارُ المنتظرُ «تنتظر الحكم» (الدورُ دورُ من أسند، كشارة `PendingChip`)، و«متأخّرة» لمن فات موعدُه بلا تسليمٍ ولا اعتذار.
    const live = people.filter((p) => p.state === "pending");
    const counts: [string, number][] = [
      ["تنتظر الحكم", live.filter((p) => !!p.submittedLabel || !!p.excuse).length],
      ["بلا تسليم", live.filter((p) => !p.submittedLabel && !p.excuse && !p.overdue).length],
      [OVERDUE_LABEL, live.filter((p) => p.overdue && !p.excuse).length],
      ...MARKABLE.map((s) => [STATE_META[s].label, people.filter((p) => p.state === s).length] as [string, number]),
    ];
    const states = counts.filter(([, n]) => n > 0).map(([label, n]) => `${label} ${fmtNum(n)}`);
    if (states.length) out.push({ icon: <ListChecks />, text: states.join("، ") });
    return out;
  };
  /** الكعبُ: موعدُ التسليم يومًا وشهرًا وسنة؛ والمهمّةُ بلا موعدٍ كعبُها قماشُه. */
  const stubOf = (i: Item) => {
    if (!i.dueOn) return undefined;
    const d = dayParts(`${i.dueOn}T12:00:00+03:00`); // بيوم الرياض لا بيوم الجهاز
    return { big: d.day, small: d.month };
  };

  /** من يُسند إليه في هذه المهمّة: من تحت القارئ (من القاعدة) ممّن ليس فيها بعد */
  const poolOf = (t: ManagedTask) => data.pool.filter((m) => !t.people.some((p) => p.id === m.id));
  const seatsFull = (t: ManagedTask) => t.mode === "open" && !!t.seats && t.people.length >= t.seats;

  /**
   * **الأساسيُّ يفتح نافذةَ السجلّ**؛ و«أنجزتها» فعلٌ مباشر لا نافذة (ضغطةٌ هي التسليم كلُّه). وبعده للقارئ «أعتذر عنها» أو سحبُ
   * اعتذاره والرجوعُ عن «أنجزتها»، ولمن يعدّل المهمّة تعديلُها وإغلاقُها وإلغاؤها، ولصاحب المفتوحة إغلاقُ التقدّم، وللمتقدّم سحبُ تقدّمه.
   */
  const primaryOf = (i: Item): AdAction => {
    if (i.kind === "open") {
      return i.o.applied === "waiting"
        ? { label: "عرض المهمّة", icon: <Eye />, onClick: () => setOpenId(i.o.taskId) }
        : { label: "أتقدّم لها", icon: <HandWaving />, onClick: () => run(() => applyTask(i.o.taskId)), busy: pending };
    }
    if (i.kind === "unit") {
      const t = i.t;
      const waiting = t.own && t.applicants.some((a) => a.state === "waiting") && t.status === "open";
      if (waiting) return { label: "اختيار المتقدّمين", icon: <UserPlus />, onClick: () => openUnit(t) };
      const acts = t.status === "open" && ((t.canEdit && !seatsFull(t) && poolOf(t).length > 0) || t.people.some((p) => p.canMark));
      return acts
        ? { label: "الإسناد والحكم", icon: <Users />, onClick: () => openUnit(t) }
        : { label: "عرض المهمّة", icon: <Eye />, onClick: () => openUnit(t) };
    }
    const m = i.m;
    if (!editable(m)) return { label: "عرض المهمّة", icon: <Eye />, onClick: () => openMine(m) };
    if (m.excuse) return { label: "سحب اعتذاري", icon: <ArrowCounterClockwise />, onClick: () => run(() => withdrawExcuse(m.assignmentId)), busy: pending };
    if (m.deliver === "done") {
      return m.submittedAt
        ? { label: "عرض المهمّة", icon: <Eye />, onClick: () => openMine(m) }
        : { label: "أنجزتها", icon: <SealCheck />, onClick: () => run(() => submitTask(m.assignmentId, "")), busy: pending };
    }
    const label = m.submittedAt ? "تعديل التسليم" : m.deliver === "files" ? "رفع التسليم" : "تسليم المهمّة";
    return { label, icon: m.submittedAt ? <PencilSimple /> : m.deliver === "files" ? <Paperclip /> : <PaperPlaneTilt />, onClick: () => openMine(m) };
  };
  const opsOf = (i: Item): AdOp[] => {
    if (i.kind === "open") {
      return i.o.applied === "waiting"
        ? [{ key: "withdraw", label: "سحب تقدّمي", icon: <ArrowCounterClockwise />, onClick: () => run(() => withdrawApplication(i.o.taskId)), disabled: pending }]
        : [{ key: "view", label: "عرض المهمّة", icon: <Eye />, onClick: () => setOpenId(i.o.taskId) }];
    }
    if (i.kind === "mine") {
      const m = i.m;
      const out: AdOp[] = [];
      if (m.deliver === "done" && m.submittedAt && editable(m)) {
        out.push({ key: "undo", label: "تراجعت عنها", icon: <ArrowCounterClockwise />, onClick: () => run(() => withdrawSubmission(m.assignmentId)), disabled: pending });
      }
      if (m.excuse && editable(m)) {
        out.push({ key: "excuse", label: "تعديل اعتذاري", icon: <PencilSimple />, onClick: () => openExcuse(m), disabled: pending });
        out.push({ key: "view", label: "عرض المهمّة", icon: <Eye />, onClick: () => openMine(m) });
      } else if (m.canExcuse) {
        out.push({ key: "excuse", label: "أعتذر عنها", icon: <HandWaving />, onClick: () => openExcuse(m), disabled: pending });
      }
      return out;
    }
    const t = i.t;
    const out: AdOp[] = [];
    if (t.own && t.mode === "open" && !t.applyingClosed && t.status === "open") {
      out.push({ key: "closeApply", label: "إغلاق التقدّم", icon: <LockSimple />, onClick: () => run(() => closeApplying(t.id)), disabled: pending });
    }
    if (!t.canEdit) return out;
    const reopen: AdOp = { key: "open", label: "إعادة فتحها", icon: <LockSimpleOpen />, onClick: () => run(() => setTaskStatus(t.id, "open")), disabled: pending };
    if (t.status !== "open") return [...out, reopen];
    return [
      ...out,
      { key: "edit", label: "تعديل المهمّة", icon: <PencilSimple />, onClick: () => openEdit(t), disabled: pending },
      { key: "close", label: "إغلاق المهمّة", icon: <LockSimple />, onClick: () => run(() => setTaskStatus(t.id, "closed")), disabled: pending },
      { key: "cancel", label: "إلغاء المهمّة", icon: <Prohibit />, onClick: () => setCancelling(t), disabled: pending },
    ];
  };
  const acts = (i: Item, inRow?: boolean) => <AdActs inRow={inRow} primary={primaryOf(i)} ops={opsOf(i)} />;
  const onOpen = (i: Item) => (i.kind === "mine" ? openMine(i.m) : i.kind === "unit" ? openUnit(i.t) : setOpenId(i.o.taskId));

  const create = data.canManage ? <AdButton variant="fill" icon={<Plus />} onClick={openCreate}>مهمّة جديدة</AdButton> : undefined;
  const pool = unit ? poolOf(unit) : [];
  const canAssign = !!unit && unit.status === "open" && unit.canEdit && !seatsFull(unit) && pool.length > 0;
  const mineFiles = mine ? filesOf(mine) : [];
  const mineBlock = mine && deliverable(mine) ? deliverBlock(mine.deliver, draftOf(mine), mineFiles.length) : null;
  const left = mine ? TASK_MAX_FILES - mineFiles.length : 0;

  return (
    <>
      {demo ? (
        <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة">
          {demo.as === "member" ? "بعين عضوٍ لا يُسند. " : "بعين قائدٍ يُسند. "}
          على جهاز التطوير وحده، والأفعالُ هنا لا تعمل.
        </AdNote>
      ) : null}
      <CollectionRoom<Item>
        navPath={TASKS_ROOM.navPath}
        title={TASKS_ROOM.title}
        action={data.canManage ? { label: "مهمّة جديدة", icon: <Plus />, onClick: openCreate } : undefined}
        noun={AR_TASK}
        items={items}
        positions={positions}
        defaultPosition={data.mine.length ? "mine" : anyOwn ? "unit" : data.open.length ? "open" : "mine"}
        searchPlaceholder="ابحث باسم المهمّة أو من فيها…"
        matchSearch={(i, q) =>
          i.kind === "mine"
            ? matchesSearch(q, `${i.m.title} ${i.m.description ?? ""} ${i.m.by ?? ""}`)
            : i.kind === "open"
              ? matchesSearch(q, `${i.o.title} ${i.o.description ?? ""} ${i.o.by ?? ""}`)
              : matchesSearch(q, `${i.t.title} ${i.t.description ?? ""} ${i.t.ownerBy ?? ""} ${i.t.people.map((p) => p.name).join(" ")}`)
        }
        viewKey={TASKS_ROOM.viewKey}
        initialView={view}
        idOf={(i) => i.id}
        table={{
          head: "المهمّة",
          headSortBy: (i) => i.title,
          stub: { key: "due", label: "الموعد", icon: <CalendarBlank />, sortBy: (i) => (i.dueOn ? +new Date(`${i.dueOn}T12:00:00+03:00`) : 0) },
          columns: [],
        }}
        emptyAll={
          data.canManage
            ? { title: "ما فيه مهامّ بعد", desc: "" }
            : { title: "ما عليك مهامّ", desc: "" }
        }
        createAction={create}
        renderCard={(i) => (
          <AdCard key={i.id} seed={i.id} stub={stubOf(i)} chips={chips(i)} title={i.title} onOpen={() => onOpen(i)} meta={info(i)} foot={acts(i)} />
        )}
        renderRow={(i) => (
          <AdRow key={i.id} title={i.title} onOpen={() => onOpen(i)} stub={{ ...stubOf(i), seed: i.id }} badge={chips(i)} sub={info(i)} cells={[]} acts={acts(i, true)} />
        )}
      />

      {/* **تسليمُ القارئ بشكل مهمّته**: النصُّ حقلُه، والملفّاتُ قطعةُ الرفع المعتمدة (أكثرُ من ملفّ، كرفع الاستبيان) ومعها سطرٌ اختياريّ،
          و«أنجزتها» زرُّ النافذة. وما لا يُعدَّل (أُشّر عليه، أو أُغلقت) يُقرأ: الكلامُ بقطعة «السؤال وجوابه»، والملفّاتُ أزرارُ تنزيل. */}
      <Modal
        open={!!mine}
        onClose={closeMine}
        busy={pending || !!uploading}
        size="md"
        title={mine?.title ?? ""}
        description={mine ? [mine.by, mine.dueLabel ? `الموعد ${mine.dueLabel}` : ""].filter(Boolean).join("، ") || undefined : undefined}
        footer={
          mine ? (
            <>
              {deliverable(mine) && mine.deliver !== "done" ? (
                <Button variant="primary" size="md" loading={pending} disabled={!!mineBlock || !!uploading} onClick={() => saveSubmission(mine)}>
                  حفظ التسليم
                </Button>
              ) : null}
              {deliverable(mine) && mine.deliver === "done" && !mine.submittedAt ? (
                <Button variant="primary" size="md" loading={pending} onClick={() => saveSubmission(mine)}>أنجزتها</Button>
              ) : null}
              {editable(mine) && mine.excuse ? (
                <Button variant="primary" size="md" loading={pending} onClick={() => run(() => withdrawExcuse(mine.assignmentId))}>سحب اعتذاري</Button>
              ) : null}
              {editable(mine) && mine.submittedAt && mine.deliver !== "text" ? (
                <Button variant="ghost" size="md" disabled={pending} onClick={() => run(() => withdrawSubmission(mine.assignmentId), () => { setMineId(null); clearDraft(mine.assignmentId); })}>
                  {mine.deliver === "done" ? "تراجعت عنها" : "الرجوع عن التسليم"}
                </Button>
              ) : null}
              <Button variant="ghost" size="md" onClick={closeMine} disabled={pending}>إغلاق</Button>
            </>
          ) : null
        }
      >
        {mine ? (
          <>
            {mine.description ? <p>{mine.description}</p> : null}
            {mine.note ? <Alert tone={STATE_META[mine.state].tone === "success" ? "success" : "info"} title="ملحوظة على تسليمك">{mine.note}</Alert> : null}
            {mine.excuse ? <Alert tone="warning" title="اعتذارك ينتظر الحكم">{mine.excuse}</Alert> : null}
            {mine.mates.length ? <AdSay items={[{ q: "معك فيها", a: mine.mates.map((p) => p.name).join("، "), icon: <UsersThree /> }]} /> : null}
            {mine.deliver === "text" && !(editable(mine) && mine.excuse) ? (
              deliverable(mine) ? (
                <Textarea
                  label="تسليمك" icon={<PencilSimple />} innerIcon={<PencilSimple />} placeholder={byGender(data.gender, "اكتب ما أنجزته أو ضع رابطه", "اكتبي ما أنجزته أو ضعي رابطه")} rows={3}
                  value={draftOf(mine)} onChange={(e) => setDrafts((d) => ({ ...d, [mine.assignmentId]: e.target.value }))} required
                />
              ) : (
                <AdSay items={[{ q: "تسليمك", a: mine.submission, icon: <PaperPlaneTilt />, empty: byGender(data.gender, "لم تسلّم شيئًا", "لم تسلّمي شيئًا") }]} />
              )
            ) : null}
            {mine.deliver === "files" && !(editable(mine) && mine.excuse) ? (
              deliverable(mine) ? (
                <>
                  {mineFiles.map((f, k) => (
                    <AdUpload key={f.path} label="ملف" icon={<Paperclip />} unlabeled noun="file" value={null} accept={UPLOAD_RULES.surveyFile.accept} alt=""
                      file={fileRow(f)}
                      onFile={async (nf) => { const [v] = await uploadMany(mine, [nf]); if (v) putFiles(mine, mineFiles.map((y, j) => (j === k ? v : y))); }}
                      onClear={() => { setOver(0); putFiles(mine, mineFiles.filter((_, j) => j !== k)); }} />
                  ))}
                  {left > 0 ? (
                    <AdUpload label="ملفات" icon={<Paperclip />} add multiple noun="file" value={null} accept={UPLOAD_RULES.surveyFile.accept} alt=""
                      busy={uploading || undefined} error={uploadError ?? undefined}
                      help={mineFiles.length ? `بقي ${left} من ${TASK_MAX_FILES}` : `PDF أو صور، حتى ${TASK_MAX_FILES} ملفات`}
                      onFiles={async (files) => {
                        const sent = await uploadMany(mine, files.slice(0, left));
                        putFiles(mine, [...mineFiles, ...sent]);
                        setOver(Math.max(0, files.length - left));
                      }} />
                  ) : null}
                  {over ? <FormHint tone="bad">{`لم يُضف ${arCount(over, AR_FILES)}: الحد ${arCount(TASK_MAX_FILES, AR_FILES)}.`}</FormHint> : null}
                  {uploadError && left <= 0 ? <FormHint tone="bad">{uploadError}</FormHint> : null}
                  <Field
                    label="سطر مع الملفات" icon={<ChatCenteredText />} innerIcon={<PencilSimple />} placeholder="ما يفيد من يقرأ تسليمك"
                    value={draftOf(mine)} count={{ max: TASK_FILES_LINE_MAX }} onChange={(e) => setDrafts((d) => ({ ...d, [mine.assignmentId]: e.target.value }))} optional
                  />
                </>
              ) : (
                <>
                  <FilesRead files={mine.files} label="ملفاتك" />
                  {mine.submission ? <AdSay items={[{ q: "سطرك", a: mine.submission, icon: <ChatCenteredText /> }]} /> : null}
                  {!mine.files.length ? <AdEmpty icon={<Paperclip />} title="ما رفعت ملفات" /> : null}
                </>
              )
            ) : null}
            {mine.deliver === "done" && !(editable(mine) && mine.excuse) ? (
              <AdSay items={[{ q: "التسليم", a: mine.submittedAt ? `أنجزتها في ${mine.submittedLabel}` : null, icon: <SealCheck />, empty: byGender(data.gender, "اضغط «أنجزتها» حين تنتهي منها", "اضغطي «أنجزتها» حين تنتهين منها") }]} />
            ) : null}
            {mineBlock && deliverable(mine) && (mine.deliver === "files" ? mineFiles.length > 0 : draftOf(mine).length > 0) ? <FormHint tone="bad">{mineBlock}</FormHint> : null}
          </>
        ) : null}
      </Modal>

      {/* **الاعتذار** (قرار المجلس الإداريّ): سببٌ إلزاميّ يصل من أسندها، والحكمُ له؛ ولا يغيّر الاعتذارُ وحده الحال. */}
      <Modal
        open={!!excusing}
        onClose={() => { if (!pending) setExcuseId(null); }}
        busy={pending}
        size="md"
        title={excusing ? `الاعتذار عن «${excusing.title}»` : ""}
        footer={
          excusing ? (
            <>
              <Button variant="primary" size="md" loading={pending} disabled={!excuseText.trim() || excuseText.trim().length > TASK_EXCUSE_MAX}
                onClick={() => run(() => requestExcuse(excusing.assignmentId, excuseText), () => setExcuseId(null))}>
                {excusing.excuse ? "حفظ الاعتذار" : "إرسال الاعتذار"}
              </Button>
              <Button variant="ghost" size="md" onClick={() => setExcuseId(null)} disabled={pending}>إلغاء</Button>
            </>
          ) : null
        }
      >
        {excusing ? (
          <>
            <Textarea
              label="سبب الاعتذار" icon={<HandWaving />} innerIcon={<PencilSimple />} placeholder={byGender(data.gender, "اكتب سببك باختصار", "اكتبي سببك باختصار")} rows={3}
              value={excuseText} count={{ max: TASK_EXCUSE_MAX }} onChange={(e) => setExcuseText(e.target.value)} required
            />
          </>
        ) : null}
      </Modal>

      {/* **المفتوحةُ لمن يتقدّم**: تفصيلُها ومن طرحها وما تحتاجه، ثمّ التقدّمُ أو سحبُه. */}
      <Modal
        open={!!open}
        onClose={() => { if (!pending) setOpenId(null); }}
        busy={pending}
        size="md"
        title={open?.title ?? ""}
        description={open ? [open.by, open.dueLabel ? `الموعد ${open.dueLabel}` : ""].filter(Boolean).join("، ") || undefined : undefined}
        footer={
          open ? (
            <>
              {open.applied === "waiting" ? (
                <Button variant="ghost" size="md" loading={pending} onClick={() => run(() => withdrawApplication(open.taskId), () => setOpenId(null))}>سحب تقدّمي</Button>
              ) : (
                <Button variant="primary" size="md" loading={pending} onClick={() => run(() => applyTask(open.taskId), () => setOpenId(null))}>أتقدّم لها</Button>
              )}
              <Button variant="ghost" size="md" onClick={() => setOpenId(null)} disabled={pending}>إغلاق</Button>
            </>
          ) : null
        }
      >
        {open ? (
          <>
            {open.applied === "waiting" ? <Alert tone="info" title="طلبك ينتظر الاختيار">يختار من طرحها من المتقدّمين، ويوصلك إشعار.</Alert> : null}
            {open.description ? <p>{open.description}</p> : null}
            <AdSay items={[
              { q: "تحتاج", a: `${arCount(open.seats, AR_PEOPLE_ACC)}، بقي ${fmtNum(seatsLeft(open.seats, open.taken))}`, icon: <Users /> },
              { q: "التسليم", a: DELIVER_META[open.deliver].label, icon: DELIVER_ICON[open.deliver] },
            ]} />
          </>
        ) : null}
      </Modal>

      {/* الإسنادُ والتأشير: صفٌّ لكلّ مُسنَدٍ بحاله وتسليمه وأزرار حكمه ونزعِ إسناده، لمن يؤشّر عليه القارئ وحده (`canMark`)، ومن لا
          يؤشّر عليه حالُه شارةٌ تُقرأ. ثمّ متقدّمو المفتوحة لصاحبها، ثمّ «إسناد إلى». واختيارُ حالٍ يفتح **خطوةَ الحكم** في النافذة نفسِها:
          الحالُ المختارة (أو «إبقاؤها عليه» ردًّا على اعتذار) وملحوظةٌ اختياريّة، ثمّ «حفظ» أو «رجوع». */}
      <Modal
        open={!!unit}
        onClose={closeUnit}
        busy={pending}
        size="md"
        title={unit?.title ?? ""}
        description={
          unit
            ? marked
              ? `${marking?.state === "keep" ? "الردّ على اعتذار" : marking?.state === "pending" ? "إلغاء الحكم على" : "الحكم على"} ${marked.name}`
              : [unit.ownerBy, unit.dueLabel ? `الموعد ${unit.dueLabel}` : ""].filter(Boolean).join("، ") || undefined
            : undefined
        }
        footer={
          unit ? (
            marked && marking ? (
              <>
                <Button
                  variant="primary" size="md" loading={pending}
                  onClick={() => run(
                    () => (marking.state === "keep" ? declineExcuse(marked.assignmentId, marking.note, marked.gender) : markTask(marked.assignmentId, marking.state, marking.note)),
                    () => setMarking(null),
                  )}
                >
                  {marking.state === "keep" ? byGender(marked.gender, "إبقاؤها عليه", "إبقاؤها عليها") : marking.state === "pending" ? "إلغاء الحكم" : "حفظ الحكم"}
                </Button>
                <Button variant="ghost" size="md" onClick={() => setMarking(null)} disabled={pending}>رجوع</Button>
              </>
            ) : (
              <>
                {canAssign ? (
                  <Button variant="primary" size="md" loading={pending} disabled={!pick} onClick={() => run(() => assignTask(unit.id, pick), () => setPick(""))}>
                    أسنِد
                  </Button>
                ) : null}
                <Button variant="ghost" size="md" onClick={closeUnit} disabled={pending}>إغلاق</Button>
              </>
            )
          ) : null
        }
      >
        {unit && marked && marking ? (
          <>
            <div className="lrow">
              <div className="lrow-i">
                <Avatar src={marked.avatar ?? undefined} name={marked.name} gender={marked.gender} size="md" />
                <span className="lrow-tx">
                  <b>{marked.name}</b>
                  <span>{submittedLine(marked)}</span>
                </span>
                <span className="lrow-end">
                  {marking.state === "keep" || marking.state === "pending" ? <AdBadge tone="neutral">{byGender(marked.gender, "تعود إليه", "تعود إليها")}</AdBadge> : <StateChip state={marking.state} overdue={false} gender={marked.gender} />}
                </span>
              </div>
            </div>
            {marked.excuse ? <AdSay items={[{ q: byGender(marked.gender, "اعتذاره", "اعتذارها"), a: marked.excuse, icon: <HandWaving /> }]} /> : null}
            {marked.submission ? <AdSay items={[{ q: "التسليم", a: marked.submission, icon: <PaperPlaneTilt /> }]} /> : null}
            <FilesRead files={marked.files} label="الملفات" />
            <Textarea
              label="ملحوظتك" icon={<ChatCenteredText />} innerIcon={<PencilSimple />}
              placeholder={marked.gender === "female" ? "اكتب ما يفيدها" : "اكتب ما يفيده"}
              rows={3} value={marking.note} onChange={(e) => setMarking({ ...marking, note: e.target.value })} optional
            />
          </>
        ) : unit ? (
          <>
            {unit.description ? <p>{unit.description}</p> : null}
            <AdSay items={[
              { q: "التسليم", a: DELIVER_META[unit.deliver].label, icon: DELIVER_ICON[unit.deliver] },
              ...(unit.mode === "open" && unit.seats
                ? [{ q: "العدد", a: `اختير ${fmtNum(unit.people.length)} من ${fmtNum(unit.seats)}${unit.applyingClosed ? "، وأُغلق التقدّم" : ""}`, icon: <Megaphone /> }]
                : []),
            ]} />
            <ModalSectionHeading icon={<Users />} title={unit.own ? "المُسنَدون" : "من تحتك فيها"} />
            {unit.people.length === 0 ? (
              <AdEmpty icon={<Users />} title="ما أُسندت لأحد بعد" />
            ) : (
              unit.people.map((p) => (
                <Fragment key={p.assignmentId}>
                  <div className="lrow">
                    <div className="lrow-i">
                      <Avatar src={p.avatar ?? undefined} name={p.name} gender={p.gender} size="md" />
                      <span className="lrow-tx">
                        <b>{p.name}</b>
                        <span>{submittedLine(p)}</span>
                      </span>
                      <span className="lrow-end">
                        {/* **لا حكمَ في الملغاة** (محمد ٢٠٢٦-١٢-٠٥): بلغ صاحبَها «ما عليك فيها شيء»، والقاعدةُ ترفضه (`TASK_CANCELLED`) */}
                        {p.canMark && unit.status !== "cancelled" ? (
                          <>
                            <DropdownMenu
                              ariaLabel={`الحكم على ${p.name}`}
                              triggerClassName="abtn abtn-ghost abtn-sm lrow-sel"
                              trigger={<>{p.state === "pending" ? "احكم" : stateLabel(p.state, false, p.gender)} <CaretDown size={14} /></>}
                              groups={[{
                                header: "الحكم",
                                items: [
                                  ...MARKABLE.map((s) => ({
                                    label: stateLabel(s, false, p.gender),
                                    icon: MARK_ICON[s],
                                    disabled: pending,
                                    onSelect: () => setMarking({ id: p.assignmentId, state: s, note: p.note ?? "" }),
                                  })),
                                  // **ردُّ الاعتذار** (قرار المجلس الإداريّ): قبولُه «معذور» أعلاه، وهذا إبقاؤها عليه
                                  // **لا ردَّ اعتذارٍ ولا إرجاعَ إلى «معلّقة» في مهمّةٍ مغلقةٍ أو ملغاة** (المراجع المستقلّ، المدير السابع ٢٠٢٦-١٢-٠٤):
                                  // كان العضو يُبلَّغ «تقدر تسلّمها» ثمّ يُرفض تسليمُه لأنّ المهمّة مغلقة، والقاعدةُ ترفضهما الآن.
                                  ...(p.excuse && unit.status === "open" ? [{
                                    label: byGender(p.gender, "إبقاؤها عليه", "إبقاؤها عليها"),
                                    icon: <HandWaving />,
                                    disabled: pending,
                                    onSelect: () => setMarking({ id: p.assignmentId, state: "keep" as const, note: "" }),
                                  }] : []),
                                  // **الرجوعُ يفتح التسليمَ المتأخّر**: بلاه يُغلقه أوّلُ «لم تُسلَّم»، وصاحبُه يُبلَّغ
                                  ...(p.state !== "pending" && unit.status === "open" ? [{
                                    label: "إلغاء الحكم",
                                    icon: <ArrowCounterClockwise />,
                                    disabled: pending,
                                    onSelect: () => setMarking({ id: p.assignmentId, state: "pending" as const, note: "" }),
                                  }] : []),
                                ],
                              },
                              // **نزعُ الإسناد كلمةٌ حمراء آخرَ القائمة بعد فاصل، ثمّ نافذةُ تأكيد** (المدير السابع ٢٠٢٦-١٢-٠٤): كان رمزًا
                              // أحمرَ وحده بجانب القائمة (أيقونةٌ لا تُفهم إلّا بالتلميح، `DESIGN.md` §٦) يُنفَذ بنقرةٍ ويُرسل إشعارًا بلا سؤال.
                              // ولا نزعَ بعد التسليم (المراجع المستقلّ): كان يمحو التسليمَ وملفّاتِه بلا رجعة، والحكمُ عليه هو الطريق.
                              ...(p.state === "pending" && !p.submittedLabel ? [{
                                items: [{
                                  label: "نزع الإسناد",
                                  icon: <UserMinus />,
                                  danger: true,
                                  disabled: pending,
                                  onSelect: () => setUnassigning({ taskId: unit.id, person: p }),
                                }],
                              }] : [])]}
                            />
                          </>
                        ) : (
                          p.state === "pending" ? (p.overdue || p.submittedLabel ? <PendingChip submitted={!!p.submittedLabel} overdue={p.overdue} /> : null) : <StateChip state={p.state} overdue={false} gender={p.gender} />
                        )}
                      </span>
                    </div>
                  </div>
                  {/* الكلامُ المكتوب يُقرأ لا يُكتب، والملفّاتُ أزرارُ تنزيل. ومن أسندها حين لا يكون صاحبَ المهمّة نفسَه */}
                  {p.excuse || p.submission || p.note || (p.by && (!unit.own || p.byOther)) ? (
                    <AdSay items={[
                      ...(p.by && (!unit.own || p.byOther) ? [{ q: "من أسندها", a: p.by, icon: <Signature /> }] : []),
                      ...(p.excuse ? [{ q: byGender(p.gender, "اعتذاره", "اعتذارها"), a: p.excuse, icon: <HandWaving /> }] : []),
                      ...(p.submission ? [{ q: unit.deliver === "files" ? byGender(p.gender, "كتب مع ملفاته", "كتبت مع ملفاتها") : "التسليم", a: p.submission, icon: <PaperPlaneTilt /> }] : []),
                      ...(p.note ? [{ q: p.canMark ? "ملحوظتك" : byGender(p.gender, "ملحوظة على تسليمه", "ملحوظة على تسليمها"), a: p.note, icon: <ChatCenteredText /> }] : []),
                    ]} />
                  ) : null}
                  <FilesRead files={p.files} label="الملفات" />
                </Fragment>
              ))
            )}
            {unit.own && unit.mode === "open" ? (
              <>
                <ModalSectionHeading icon={<HandWaving />} title="المتقدّمون" />
                {unit.applicants.length === 0 ? (
                  <AdEmpty icon={<HandWaving />} title="ما تقدّم أحد بعد" />
                ) : (
                  unit.applicants.map((a) => (
                    <div className="lrow" key={a.id}>
                      <div className="lrow-i">
                        <Avatar src={a.avatar ?? undefined} name={a.name} gender={a.gender} size="md" />
                        <span className="lrow-tx">
                          <b>{a.name}</b>
                          <span>{`${byGender(a.gender, "تقدّم", "تقدّمت")} في ${a.appliedLabel}`}</span>
                        </span>
                        <span className="lrow-end">
                          {a.state === "waiting" && unit.status === "open" && !seatsFull(unit) ? (
                            <AdButton variant="soft" size="sm" icon={<Check />} held={pending} onClick={() => run(() => pickApplicant(unit.id, a.id, a.gender))}>اختيار</AdButton>
                          ) : (
                            <AdBadge tone={a.state === "picked" ? "ok" : a.state === "waiting" ? "warn" : "neutral"}>{a.gender === "female" ? APPLICANT_FEM[a.state] : APPLICANT_META[a.state].label}</AdBadge>
                          )}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </>
            ) : null}
            {canAssign ? (
              <>
                <ModalSectionHeading icon={<UserPlus />} title={unit.mode === "open" ? "إسناد بنفسك" : "إسناد"} />
                <Select
                  label="إسناد إلى"
                  icon={<Users />}
                  options={[{ value: "", label: "اختر من تحتك" }, ...pool.map((m) => ({ value: m.id, label: m.name }))]}
                  value={pick}
                  onValueChange={setPick}
                  optional
                />
              </>
            ) : null}
          </>
        ) : null}
      </Modal>

      {/* إنشاءُ المهمّة وتعديلُها. **طريقةُ الإسناد وشكلُ التسليم يُختاران عند الإنشاء** ولا يتبدّلان بعده: من سلّم ملفّاتٍ لا يُطلب منه
          نصٌّ بعدها. والقائمةُ لما جوابُه واحد (قانونُ الهويّة: اختيارٌ واحدٌ قائمة). */}
      <Modal
        open={!!form}
        onClose={closeForm}
        busy={pending}
        size="md"
        title={form?.taskId ? "تعديل المهمّة" : "مهمّة جديدة"}
        footer={
          <>
            <Button variant="primary" size="md" loading={pending} disabled={!formChanged || seatsBad} onClick={saveForm}>
              {form?.taskId ? "حفظ" : form?.mode === "open" ? "طرح المهمّة" : "إنشاء"}
            </Button>
            <Button variant="ghost" size="md" onClick={closeForm} disabled={pending}>إلغاء</Button>
          </>
        }
      >
        {form ? (
          <div className="form-grid">
            <Field
              className="form-full" label="عنوان المهمّة" icon={<ListChecks />} innerIcon={<PencilSimple />}
              placeholder="كتابة سكربت الحلقة الثالثة" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
            />
            {!form.taskId ? (
              <Select
                label="طريقة الإسناد" icon={<Users />}
                options={MODE_VALUES.map((v) => ({ value: v, label: MODE_META[v].label }))}
                value={form.mode} onValueChange={(v) => setForm({ ...form, mode: v as TaskMode })} required
              />
            ) : null}
            {!form.taskId && form.mode === "open" ? (
              <Field
                label="كم شخصًا تحتاج" type="number" inputMode="numeric" min={1} max={TASK_MAX_SEATS} icon={<UsersThree />} innerIcon={<Users />}
                placeholder="3" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} required
              />
            ) : null}
            {!form.taskId ? (
              <Select
                label="طريقة التسليم" icon={<PaperPlaneTilt />}
                options={DELIVER_VALUES.map((v) => ({ value: v, label: DELIVER_META[v].label }))}
                value={form.deliver} onValueChange={(v) => setForm({ ...form, deliver: v as DeliverKind })} required
              />
            ) : null}
            <Field
              label="موعد التسليم" type="date" icon={<CalendarBlank />} innerIcon={<CalendarBlank />}
              placeholder="" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} optional
            />
            <Textarea
              className="form-full" label="تفصيلها" icon={<TextAlignRight />} innerIcon={<PencilSimple />}
              placeholder="ما المطلوب بالضبط؟" rows={3} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} optional
            />
          </div>
        ) : null}
      </Modal>

      {/* نزعُ الإسناد: يُستردّ بإسنادها إليه من جديد، فالنافذةُ تحذيرٌ كهرمانيّ لا حذفٌ أحمر (كإلغاء المهمّة) */}
      <AdConfirm
        open={!!unassigning}
        onClose={() => { if (!pending) setUnassigning(null); }}
        tone="warning"
        icon={<UserMinus />}
        title={unassigning ? `نزع المهمّة عن ${unassigning.person.name}؟` : ""}
        text={unassigning
          ? byGender(unassigning.person.gender,
              "تنشال المهمّة عنه ويوصله إشعار بذلك. وتقدر تسندها له مرّة ثانية.",
              "تنشال المهمّة عنها ويوصلها إشعار بذلك. وتقدر تسندها لها مرّة ثانية.")
          : ""}
        confirmLabel="نزع الإسناد"
        cancelLabel="تراجع"
        loading={pending}
        onConfirm={() => { if (unassigning) run(() => unassignTask(unassigning.taskId, unassigning.person.id, unassigning.person.assignmentId), () => setUnassigning(null)); }}
      />

      {/* إلغاءُ المهمّة: يُستردّ («إعادة فتحها» من «الملغاة»)، فالنافذةُ تحذيرٌ كهرمانيّ لا حذفٌ أحمر */}
      <AdConfirm
        open={!!cancelling}
        onClose={() => { if (!pending) setCancelling(null); }}
        tone="warning"
        icon={<Prohibit />}
        title={cancelling ? `إلغاء «${cancelling.title}»؟` : ""}
        text="يوصل من عليهم إشعار بالإلغاء، وتبقى عندهم موسومة «ملغاة» فما يقدرون يسلّمونها. وتقدر تعيد فتحها من «الملغاة»."
        confirmLabel="إلغاء المهمّة"
        cancelLabel="تراجع"
        loading={pending}
        onConfirm={() => { if (cancelling) run(() => setTaskStatus(cancelling.id, "cancelled"), () => setCancelling(null)); }}
      />
    </>
  );
}
