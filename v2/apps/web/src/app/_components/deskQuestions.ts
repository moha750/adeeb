/**
 * بطاقةُ المكتب في «اسأل ديبو»: مفرداتُها وحدودُها، للرئيسيّة ولتبويب الأسئلة في اللوحة معًا (بلا إطار، فيقرؤها الخادمُ والمتصفّح).
 * الحدودُ من حجم البطاقة على أضيق جوّال: ما زاد عليها يكسر سطرًا أو يغطّي وجهَ ديبو.
 */
export const DESK_MAX = 6;
export const DESK_LIMITS = { question: 40, step: 14, text: 90, label: 16 } as const;

/** وجوهُ ديبو الكبيرة التي يقف بها خلف المكتب (`public/deebo/hero`)، وما تقوله لقارئ الشاشة */
export const DESK_FACES = {
  waving: "يلوّح", welcome: "يرحّب", idea: "عنده فكرة", "thumbs-up": "يؤيّد", "good-morning": "معه قهوته",
  congratulations: "يهنّئ", celebrating: "يحتفل", writing: "يكتب", thinking: "يفكّر", unsure: "محتار",
} as const;
export type DeskFace = keyof typeof DESK_FACES;

/** إلى أين تقود الخطوةُ التالية: صفحاتُ الموقع وحدها، فلا رابطَ يُكتب باليد فينكسر */
export const DESK_PAGES = [
  { value: "/join", label: "الانضمام" }, { value: "/activities", label: "الفعاليات" }, { value: "/structure", label: "أهل الدفّة" },
  { value: "/works", label: "أعمالنا" }, { value: "/news", label: "الأخبار" }, { value: "/library", label: "المكتبة" },
  { value: "/radio", label: "الإذاعة" }, { value: "/regulations", label: "الأنظمة" }, { value: "/partners", label: "الشراكات" },
];

/** الجوابُ كلمةٌ (`lead`) أو خطوتان (`steps`)، ثم شرحُه، ثم الخطوةُ التالية ووجهُ ديبو */
export type DeskCard = { lead: "نعم" | "لا" | null; steps: [string, string] | null; text: string; href: string; label: string; face: DeskFace };
export type DeskQuestion = DeskCard & { id: string; question: string };

/** الجوابُ جملةً كاملة: ما يقرؤه ديبو حين يُسأل، فلا يفترق جوابُه عن بطاقته */
export const sayCard = (c: DeskCard): string => (c.steps ? `${c.steps[0]}، ثم ${c.steps[1]}. ${c.text}` : `${c.lead}، ${c.text}`);

/** أوّلُ ما ينقص البطاقةَ أو يزيد فيها، أو `null` إن صحّت */
export function cardFault(question: string, c: DeskCard): string | null {
  const L = DESK_LIMITS;
  if (question.length > L.question) return `السؤال أطول من البطاقة. أقصاه ${L.question} حرفًا.`;
  if (c.steps ? !c.steps.every(Boolean) : c.lead !== "نعم" && c.lead !== "لا") return c.steps ? "اكتب الخطوتين." : "اختر كلمة الجواب.";
  if (c.steps?.some((s) => s.length > L.step)) return `الخطوة أطول من البطاقة. أقصاها ${L.step} حرفًا.`;
  if (!c.text) return "اكتب شرح الجواب.";
  if (c.text.length > L.text) return `الشرح أطول من البطاقة. أقصاه ${L.text} حرفًا.`;
  if (!DESK_PAGES.some((p) => p.value === c.href)) return "اختر الصفحة التي تفتحها البطاقة.";
  if (!c.label || c.label.length > L.label) return c.label ? `كلام الخطوة أطول من مكانه. أقصاه ${L.label} حرفًا.` : "اكتب كلام الخطوة التالية.";
  if (!(c.face in DESK_FACES)) return "اختر وجه ديبو.";
  return null;
}
