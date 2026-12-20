// تحويل صفوف القاعدة إلى شكلَي صفحة الاستبيان (PublicSurvey/PublicQuestion) — **مصدرٌ واحد**
// تقرؤه الصفحةُ العلنيّة (page.tsx) والمعاينةُ (فعل getSurveyPreview) معًا، فلا ينحرف الاثنان
// يوم يُضاف حقلٌ أو نوعُ سؤال. دوالّ نقيّة بلا أثر (لا جلب ولا أسرار) فتصلح للخادم حيثما استُدعيت.
import type { QuestionOptions, QuestionType } from "@/app/dashboard/surveys/vocab";
import type { PublicSurvey, PublicQuestion } from "./types";

/** أعمدة الاستبيان اللازمة للعرض العلنيّ (مجموعة جزئيّة من صفّ surveys). */
type SurveyRow = {
  id: number;
  code: string;
  title: string;
  description: string | null;
  thank_you_message: string | null;
  show_progress_bar: boolean | null;
  allow_anonymous: boolean | null;
  allow_multiple_responses: boolean | null;
  end_date: string | null;
};

/** أعمدة السؤال اللازمة للعرض العلنيّ (مجموعة جزئيّة من صفّ survey_questions). */
type QuestionRow = {
  id: number;
  question_text: string;
  question_description: string | null;
  question_type: string;
  is_required: boolean | null;
  options: unknown;
};

export function toPublicSurvey(s: SurveyRow): PublicSurvey {
  return {
    id: s.id,
    code: s.code,
    title: s.title,
    description: s.description ?? null,
    thankYou: s.thank_you_message ?? null,
    showProgress: !!s.show_progress_bar,
    endDate: s.end_date ?? null,
    anonymous: !!s.allow_anonymous,
    allowMultiple: !!s.allow_multiple_responses,
  };
}

/**
 * يتوقّع صفوفًا مرتّبة بـ question_order — المتقاعد لا يُعرض للمجيب (يعيش في التجميع التاريخيّ وحده).
 *
 * **الأنواعُ الجديدة** (٢٠٢٦-١٢-٠٢) تُحفظ في القاعدة أنواعًا مستقلّة، والصفحةُ اعتُمدت وهي تقرؤها أعلامًا على أنواعٍ
 * قائمة (`rank` على المتعدّد، `items` على النجوم…). فتُترجم هنا ذهابًا، و`toPayload` في `logic.ts` يترجم الإجاباتِ إيابًا.
 */
export function toPublicQuestions(rows: QuestionRow[]): PublicQuestion[] {
  return rows.map((q) => {
    const options = (q.options ?? null) as QuestionOptions;
    const live = <T extends { retired?: boolean }>(xs: T[] | undefined) => (xs ?? []).filter((c) => !c.retired);
    const choices = live(options?.choices);
    const base: PublicQuestion = {
      id: q.id,
      text: q.question_text,
      description: q.question_description ?? null,
      type: q.question_type as QuestionType,
      required: !!q.is_required,
      choices: choices.map((c) => ({ id: c.id, label: c.label })),
      scale: options?.scale ?? null,
      other: options?.other || undefined,
    };
    switch (q.question_type) {
      case "rating_group": {
        const items = live(options?.items);
        return { ...base, type: "rating_stars", scale: options?.scale ?? { min: 1, max: 5 }, items: items.map((i) => i.label), itemIds: items.map((i) => i.id), other: undefined };
      }
      case "image_choice":
        // «أكثرُ من صورة» (`options.multi`، محمد ٢٠٢٦-١٢-٠٢): الصفحةُ تعرضه اختيارًا متعدّدًا بصوره
        return { ...base, type: options?.multi ? "multiple_choice" : "single_choice", images: choices.map((c) => c.image ?? ""), other: undefined };
      case "ranking":
        return { ...base, type: "multiple_choice", rank: true, other: undefined };
      case "consent":
        return { ...base, type: "yes_no", consent: true, other: undefined };
      case "file_upload":
        return { ...base, type: "short_text", file: true, maxFiles: Math.min(10, Math.max(1, options?.max_files ?? 1)), choices: [], other: undefined };
      case "section":
        return { ...base, type: "short_text", divider: true, required: false, choices: [], other: undefined };
      default:
        return base;
    }
  });
}
