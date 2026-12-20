"use client";

/**
 * **مسوّدةُ الاستبيان — مصدرٌ واحدٌ لحال المحرّر** (٢٠٢٦-١١-١٢، لقالب «مساحة العمل»): كانت كلُّها داخل `BuilderView`، فاستُخرجت
 * كما هي — الإعداداتُ والرسائلُ والأسئلةُ وخياراتُها، والترتيبُ والتكرارُ والحذف، و«أثمّة ما يُحفظ؟»، والمعاينةُ الحيّة — كي يبني
 * عليها الشكلُ الجديد ولا يُعاد كتابةُ السلوك. وسلوكُها سلوكُ المحرّر القديم حرفًا (الحفظُ نفسُه، والتحقّقُ الحاسمُ في الفعل الخادميّ).
 * وأُضيف `moveTo` للسحب (كان ▲/▼ وحدهما).
 */
import { useMemo, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import type { SurveyDetail } from "./data";
import { canOther, hasChoices, hasItems, hasScale, type AccessType, type QuestionType } from "./vocab";
import { toPublicQuestions } from "@/app/s/[code]/public";
import type { QuestionInput, SurveyInput } from "./actions";
import type { PublicSurvey, PublicQuestion } from "@/app/s/[code]/types";

/** سؤال قيد التحرير — مفتاح React ثابت مستقلّ عن id القاعدة (الجديد بلا id بعد). */
export type QuestionDraft = {
  key: string;
  id: number | null;
  text: string;
  description: string;
  type: QuestionType;
  required: boolean;
  /** الخيارات، وصورةُ كلٍّ منها في «اختيار صورة» (رابطُها العامّ بعد رفعها) */
  choices: { id: string | null; label: string; image?: string | null }[];
  /** «أخرى» آخرَ الخيارات (الخيار الواحد والمتعدّد) */
  other: boolean;
  /** «اختيار صورة»: يُختار أكثرُ من صورة */
  multi: boolean;
  /** بنودُ «تقييم مجموعة» */
  items: { id: string | null; label: string }[];
  /** نصُّ «الموافقة» */
  consent: string;
  /** أقصى عددٍ من الملفّات في «رفع ملف» */
  maxFiles: number;
  scaleMin: number;
  scaleMax: number;
  /** حقلُ بياناتٍ أم سؤالُ رأي — `null` يتبع افتراضَ النوع (`isDataType`) حتى يختار صاحبُ الاستبيان */
  data: boolean | null;
  /** كم إجابة مخزّنة — يمنع تغيير النوع ويجعل الحذف مصادَقًا عليه. */
  answers: number;
};

let draftSeq = 0;
const draftKey = () => `q${Date.now()}_${draftSeq++}`;

/** و`key` الأوّلِ ثابتٌ (`q0`): السؤالُ الذي يولد مع الاستبيان الجديد يُرسَم في الخادم ثم في المتصفّح، والوقتُ بينهما يختلف —
 *  فكان معرّفُ قطعته (`#q-…`) في الصفحة غيرَ الذي يعرفه React، فلا يُنقل إليه ولا يُنزل (خطأُ إماهة، ٢٠٢٦-١١-١٣) */
export const blankQuestion = (key = draftKey()): QuestionDraft => ({
  key, id: null, text: "", description: "", type: "short_text", required: false,
  choices: [{ id: null, label: "" }, { id: null, label: "" }], other: false, multi: false,
  items: [{ id: null, label: "" }, { id: null, label: "" }], consent: "", maxFiles: 1,
  scaleMin: 1, scaleMax: 5, data: null, answers: 0,
});

const fromDetail = (s: SurveyDetail): QuestionDraft[] =>
  s.questions.map((q) => ({
    key: `db${q.id}`, id: q.id, text: q.text, description: q.description ?? "", type: q.type, required: q.required,
    // المتقاعد لا يُحرَّر هنا — يتولّاه الخادم فيبقيه متقاعدًا في options
    choices: q.type === "consent" ? [{ id: null, label: "" }, { id: null, label: "" }]
      : q.choices.filter((c) => !c.retired).map((c) => ({ id: c.id, label: c.label, image: c.image ?? null })),
    other: q.other,
    multi: q.multi,
    items: q.items.length ? q.items.filter((c) => !c.retired).map((c) => ({ id: c.id, label: c.label })) : [{ id: null, label: "" }, { id: null, label: "" }],
    consent: q.type === "consent" ? q.choices[0]?.label ?? "" : "",
    maxFiles: q.maxFiles,
    scaleMin: q.scale?.min ?? 1, scaleMax: q.scale?.max ?? 5, data: q.data, answers: q.answers,
  }));

/** معرّفُ معاينةٍ ثابتٌ لسؤالٍ لم يُحفظ بعد: سالبٌ من مفتاحه فلا يلتقي بمعرّفات القاعدة */
export const previewId = (key: string) => -[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** ISO من القاعدة → قيمة datetime-local (بتوقيت المتصفّح المحلّيّ). */
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
/** قيمة datetime-local → ISO (أو null للفارغ). */
const toIso = (local: string): string | null => (local ? new Date(local).toISOString() : null);

export function useSurveyDraft(survey: SurveyDetail | null) {
  const [title, setTitle] = useState(survey?.title ?? "");
  const [description, setDescription] = useState(survey?.description ?? "");
  const [access, setAccess] = useState<AccessType>(survey?.access ?? "public");
  const [allowMultiple, setAllowMultiple] = useState(survey?.allowMultiple ?? false);
  const [allowAnonymous, setAllowAnonymous] = useState(survey?.allowAnonymous ?? false);
  const [showProgress, setShowProgress] = useState(survey?.showProgress ?? true);
  const [startDate, setStartDate] = useState(toLocalInput(survey?.startDate ?? null));
  const [endDate, setEndDate] = useState(toLocalInput(survey?.endDate ?? null));
  const [thankYou, setThankYou] = useState(survey?.thankYou ?? "");
  const [closedMessage, setClosedMessage] = useState(survey?.closedMessage ?? "");
  const [questions, setQuestions] = useState<QuestionDraft[]>(survey ? fromDetail(survey) : [blankQuestion("q0")]);
  const [confirmRemove, setConfirmRemove] = useState<QuestionDraft | null>(null);

  const patch = (key: string, p: Partial<QuestionDraft>) => setQuestions((qs) => qs.map((q) => (q.key === key ? { ...q, ...p } : q)));
  const move = (index: number, dir: -1 | 1) =>
    setQuestions((qs) => {
      const to = index + dir;
      if (to < 0 || to >= qs.length) return qs;
      return arrayMove(qs, index, to);
    });
  const moveTo = (fromKey: string, toKey: string) =>
    setQuestions((qs) => {
      const i = qs.findIndex((q) => q.key === fromKey), j = qs.findIndex((q) => q.key === toKey);
      return i < 0 || j < 0 ? qs : arrayMove(qs, i, j);
    });
  const duplicate = (q: QuestionDraft): string => {
    // نسخة جديدة — لا ترث id ولا إجابات
    const copy: QuestionDraft = {
      ...q, key: draftKey(), id: null, answers: 0,
      choices: q.choices.map((c) => ({ id: null, label: c.label, image: c.image ?? null })),
      items: q.items.map((c) => ({ id: null, label: c.label })),
    };
    setQuestions((qs) => {
      const i = qs.findIndex((x) => x.key === q.key);
      return [...qs.slice(0, i + 1), copy, ...qs.slice(i + 1)];
    });
    return copy.key;
  };
  const add = (): string => {
    const q = blankQuestion();
    setQuestions((qs) => [...qs, q]);
    return q.key;
  };
  /** سؤال له إجابات مخزّنة: الحذف يُسقطها سلسلةً — يُصادَق عليه صراحةً */
  const remove = (q: QuestionDraft) => {
    if (q.answers > 0) setConfirmRemove(q);
    else setQuestions((qs) => qs.filter((x) => x.key !== q.key));
  };
  const confirmRemoveNow = () => {
    if (confirmRemove) setQuestions((qs) => qs.filter((x) => x.key !== confirmRemove.key));
    setConfirmRemove(null);
  };

  const toInput = (): SurveyInput => ({
    title, description, access, allowMultiple, allowAnonymous, showProgress,
    startDate: toIso(startDate), endDate: toIso(endDate), thankYou, closedMessage,
    questions: questions.map((q): QuestionInput => ({
      id: q.id, text: q.text, description: q.description, type: q.type, required: q.required,
      choices: hasChoices(q.type) ? q.choices.filter((c) => c.label.trim()) : undefined,
      scale: hasScale(q.type) ? { min: q.scaleMin, max: q.scaleMax } : undefined,
      other: canOther(q.type) && q.other ? true : undefined,
      multi: q.type === "image_choice" && q.multi ? true : undefined,
      items: hasItems(q.type) ? q.items.filter((c) => c.label.trim()) : undefined,
      consent: q.type === "consent" ? q.consent : undefined,
      maxFiles: q.type === "file_upload" ? q.maxFiles : undefined,
      data: q.data ?? undefined,
    })),
  });

  /** **أثمّة ما يُحفَظ؟** — المقارنةُ بلَقطةِ `toInput()` التي تُرسَل، والأصلُ يُجمَّد مرّةً (الشاشةُ تُغادَر بعد الحفظ). */
  const snapshot = JSON.stringify(toInput());
  const [origin] = useState(snapshot);
  const dirty = snapshot !== origin;
  // النشر يتطلّب سؤالًا واحدًا بنصّ (حارس النشر نفسه)
  const canPublish = questions.some((q) => q.text.trim().length > 0);

  // معاينة حيّة تُعيد استعمال صفحة الاستبيان الحقيقيّة — تُغذّى من الحالة الحاليّة بلا حفظ
  const previewSurvey: PublicSurvey = {
    id: survey?.id ?? 0, code: "",
    title: title.trim() || "استبيان بلا عنوان",
    description: description.trim() || null, thankYou: thankYou.trim() || null,
    showProgress, endDate: toIso(endDate), anonymous: allowAnonymous, allowMultiple,
  };
  // المعاينةُ تقرأ المسوّدةَ كما تقرأ الصفحةُ صفوفَ القاعدة (`toPublicQuestions`)، فالأنواعُ الجديدة تُرى فيها كما ستُرى حيّةً
  const previewQuestions: PublicQuestion[] = useMemo(
    () => toPublicQuestions(questions.filter((q) => q.text.trim()).map((q) => ({
      // معرّفٌ ثابتٌ للسؤال لا موضعُه: المعاينةُ الحيّةُ تحفظ ما أُجيب فيها، فإن رُقّمت بالموضع انتقلت الأجوبةُ إلى غير أسئلتها بعد كلّ ترتيب
      id: q.id ?? previewId(q.key), question_text: q.text.trim(), question_description: q.description.trim() || null,
      question_type: q.type, is_required: q.type !== "section" && q.required,
      options: {
        choices: q.type === "consent" ? [{ id: "yes", label: q.consent.trim() || "أوافق" }]
          : hasChoices(q.type) ? q.choices.filter((c) => c.label.trim()).map((c, ci) => ({ id: c.id ?? `p${ci + 1}`, label: c.label.trim(), image: c.image ?? undefined })) : undefined,
        scale: hasScale(q.type) ? { min: q.scaleMin, max: q.scaleMax } : undefined,
        other: canOther(q.type) && q.other ? true : undefined,
        multi: q.type === "image_choice" && q.multi ? true : undefined,
        items: hasItems(q.type) ? q.items.filter((c) => c.label.trim()).map((c, ci) => ({ id: c.id ?? `p${ci + 1}`, label: c.label.trim() })) : undefined,
        max_files: q.type === "file_upload" ? q.maxFiles : undefined,
      },
    }))),
    [questions],
  );

  return {
    title, setTitle, description, setDescription, access, setAccess, allowMultiple, setAllowMultiple,
    allowAnonymous, setAllowAnonymous, showProgress, setShowProgress, startDate, setStartDate, endDate, setEndDate,
    thankYou, setThankYou, closedMessage, setClosedMessage,
    questions, patch, move, moveTo, duplicate, add, remove, confirmRemove, setConfirmRemove, confirmRemoveNow,
    toInput, dirty, canPublish, previewSurvey, previewQuestions,
  };
}
export type SurveyDraft = ReturnType<typeof useSurveyDraft>;
