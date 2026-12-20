// ⚠️ مختبرُ صفحة الاستبيان (جهازُ التطوير وحده، مسارُ الصفحات العامّة ٢٠٢٦-١١-٢٤) — يُحذف بعد اعتماد الشكل الجديد.
// حالاتٌ لا تُتاح بالبيانات الحقيقيّة (لم يبدأ، انتهى…) وأسئلةٌ بكلّ الأنواع، كلُّها في الذاكرة: لا يُكتب منها شيءٌ في القاعدة.
import type { StateKind } from "./types";
import type { PublicQuestion } from "./types";
import type { AnswerValue } from "./logic";

export const LAB_STATES: StateKind[] = ["closed", "soon", "ended", "members", "inactive", "answered", "empty", "error"];

export const LAB_STATE_NAME: Record<StateKind | "open" | "done", string> = {
  closed: "مغلق", soon: "لم يبدأ بعد", ended: "انتهت مدّته", members: "للأعضاء ولم تدخل", inactive: "لست عضوًا",
  answered: "سبق أن شاركت", empty: "بلا أسئلة", error: "تعذّر التحميل", open: "مفتوحٌ للإجابة", done: "وصلت إجابتك",
};

/** كلُّ أنواع الأسئلة الخمسة عشر، ومعها أطولُ سؤالٍ ووصف وأقصرُهما */
export const LAB_QUESTIONS: PublicQuestion[] = [
  // ⚠️ «فاصل الأقسام» (معروضٌ ١٢-٠٢): عنوانُ قسمٍ لا سؤال
  { id: -30, divider: true, type: "short_text", text: "عنك", description: "أسئلةٌ قصيرة نعرفك بها.", required: false, choices: [], scale: null },
  { id: -1, type: "short_text", text: "الاسم", description: null, required: true, choices: [], scale: null },
  { id: -2, other: true, type: "single_choice", text: "لو خُيّرت بين أن تكتب نصًّا إذاعيًّا يُبثّ على الهواء أمام جمهور أدِيب كلّه، أو أن تكتب مقالًا طويلًا يُنشر في الموقع ويبقى أرشيفًا لمن يأتي بعدك، فأيّهما تختار ولماذا تظنّه أقرب إلى طريقتك في الكتابة؟",
    description: "اختر ما يشبهك أكثر، لا ما تظنّه الأصحّ. لا إجابةَ خاطئة هنا، وما تختاره يساعدنا أن نوزّع الكتّاب على البرامج بحسب ميولهم.", required: true,
    choices: [{ id: "a", label: "النصّ الإذاعيّ" }, { id: "b", label: "المقال الطويل في الموقع، لأنّه يبقى ويُقرأ أكثر من مرّة ويمكن أن أعود إليه وأحسّنه" }, { id: "c", label: "كلاهما" }], scale: null },
  { id: -3, other: true, type: "multiple_choice", text: "ما المجالات التي تهمّك؟", description: "نوزّع المشاركين على الفرق بحسب ما يختارونه هنا، فاختر ما تحبّ أن تعمل فيه هذا الفصل.", required: true,
    choices: [{ id: "a", label: "الكتابة" }, { id: "b", label: "التصوير" }, { id: "c", label: "التصميم" }, { id: "d", label: "الإلقاء" }, { id: "e", label: "المونتاج" }], scale: null },
  // قائمةٌ طويلة (ثلاثون خيارًا): تُري مفاتيحَ الأبجد كلَّها ثمّ الرقمين بعدها
  { id: -4, other: true, type: "dropdown", text: "كلّيتك", description: null, required: false,
    choices: Array.from({ length: 30 }, (_, i) => ({ id: `k${i}`, label: i < 4 ? ["الآداب", "إدارة الأعمال", "علوم الحاسب", "الطبّ"][i] : `خيار ${i + 1}` })), scale: null },
  { id: -31, divider: true, type: "short_text", text: "عن الفعاليّة", description: "رأيك فيما حضرته، وما تريد أن نحسّنه في المرّة القادمة.", required: false, choices: [], scale: null },
  { id: -5, type: "yes_no", text: "هل حضرت فعاليّةً لأدِيب من قبل؟", description: null, required: true, choices: [], scale: null },
  { id: -6, type: "rating_stars", text: "قيّم تجربتك", description: null, required: true, choices: [], scale: { min: 1, max: 5 } },
  // ⚠️ «اختيار صورة» (معروضٌ ١٢-٠٢): الخياراتُ صورٌ بأسمائها
  { id: -17, type: "single_choice", text: "أيّ التصاميم تختاره غلافًا لموجز؟", description: null, required: false,
    choices: [{ id: "a", label: "أدِيب" }, { id: "b", label: "درب" }, { id: "c", label: "إذاعة أدِيب" }], images: ["/share/adeeb.png", "/share/darb.jpg", "/share/radio.png"], scale: null },
  // ⚠️ «الترتيب» (معروضٌ ١٢-٠٢)
  { id: -21, rank: true, type: "multiple_choice", text: "رتّب برامج أدِيب بحسب اهتمامك", description: null, required: true,
    choices: [{ id: "a", label: "إذاعة أدِيب" }, { id: "b", label: "موجز" }, { id: "c", label: "موزون: برنامج المناظرات الشهري" }, { id: "d", label: "رُشد" }, { id: "e", label: "الورش الأسبوعية" }], scale: null },
  // ⚠️ «الموافقة» (معروضٌ ١٢-٠٢)
  { id: -22, consent: true, type: "yes_no", text: "الموافقة على التصوير", description: "نصوّر فعاليّات أدِيب وننشر صورها ومقاطعها في حساباتنا وموقعنا.", required: true,
    choices: [{ id: "yes", label: "أوافق على ظهوري في صور الفعاليّة ومقاطعها" }], scale: null },
  // ⚠️ «رفع ملف» (معروضٌ ١٢-٠٢)
  { id: -19, type: "short_text", file: true, text: "أرفق نموذجًا من أعمالك", description: "تصميمٌ أو نصٌّ كتبته أو صورٌ التقطتها.", required: false, choices: [], scale: null },
  { id: -20, type: "short_text", file: true, maxFiles: 5, text: "أرفق صورًا من أعمالك", description: null, required: false, choices: [], scale: null },
  // ⚠️ والحالةُ الصعبة: صورةٌ واحدة
  { id: -18, type: "single_choice", text: "هل تريد هذا التصميم في ركن المعرض؟", description: null, required: false,
    choices: [{ id: "a", label: "نعم، هذا" }], images: ["/share/darb.jpg"], scale: null },
  // ⚠️ «تقييم مجموعة» (معروضٌ ١٢-٠٢): بنودٌ كثيرة تحت سؤالٍ واحد، ومنها بندٌ طويل
  { id: -16, type: "rating_stars", items: ["التنظيم", "المحتوى وفقرات الركن", "المكان وتجهيزه وراحة الجلوس فيه طوال الفعاليّة", "التوقيت"], text: "قيّم الفعاليّة في هذه الجوانب",
    description: null, required: true, choices: [], scale: { min: 1, max: 5 } },
  { id: -7, type: "linear_scale", text: "من صفر إلى عشرة: كم ترشّح أدِيب لصديقك؟", description: null, required: false, choices: [], scale: { min: 0, max: 10 } },
  { id: -8, type: "long_text", text: "كلمة، نقد، اقتراح تحبّ توجّهه لنا", description: null, required: false, choices: [], scale: null },
  { id: -9, type: "number", text: "كم ساعةً تستطيع أن تتطوّع في الأسبوع؟", description: null, required: false, choices: [], scale: null },
  { id: -10, type: "email", text: "بريدك الإلكترونيّ", description: "نراسلك عليه بالنتيجة.", required: false, choices: [], scale: null },
  { id: -11, type: "phone", text: "رقم جوّالك", description: null, required: false, choices: [], scale: null },
  { id: -12, type: "url", text: "رابط أعمالك", description: null, required: false, choices: [], scale: null },
  { id: -13, type: "date", text: "متى تبدأ؟", description: null, required: false, choices: [], scale: null },
  { id: -14, type: "time", text: "أيّ ساعةٍ تناسبك؟", description: null, required: false, choices: [], scale: null },
  { id: -15, type: "datetime", text: "موعد المقابلة", description: null, required: false, choices: [], scale: null },
];

/** ⚠️ المختبر: إجاباتٌ مصطنعةٌ لـ«سبق أن شاركت» — ليُرى «إجاباتك» بكلّ أنواعه، وسؤالٌ واحدٌ بلا إجابة */
export function labSample(qs: PublicQuestion[]): Record<number, AnswerValue> {
  const out: Record<number, AnswerValue> = {};
  qs.filter((q) => !q.divider).forEach((q, i) => {
    if (i === 3) return;
    const t = q.type;
    const v: AnswerValue | null = t === "yes_no" ? true
      : q.rank ? [...q.choices].reverse().map((c) => c.id)
      : t === "multiple_choice" ? q.choices.slice(0, 2).map((c) => c.id)
      : t === "single_choice" || t === "dropdown" ? q.choices[0]?.id ?? null
      : t === "rating_stars" ? (q.items ? q.items.map((_, k) => `${k}:${5 - (k % 3)}`) : 4) : t === "linear_scale" ? 8 : t === "number" ? 6
      : t === "email" ? "name@example.com" : t === "phone" ? "0500000000" : t === "url" ? "https://adeeb.club"
      : t === "date" ? "2026-12-10" : t === "time" ? "18:30" : t === "datetime" ? "2026-12-10T18:30"
      : t === "long_text" ? "أتمنّى أن تتكرّر الفعاليّة، وأن تكون في مكانٍ أوسع." : "محمد";
    if (v !== null) out[q.id] = v;
  });
  return out;
}
