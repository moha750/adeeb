"use client";

/**
 * **معاينةُ الاستبيان كما يراه المشارك** (`SurveyPreview` في محرّر الاستبيان و`/frame/survey` في المنضدة): الصفحةُ الحقيقيّة نفسُها
 * بهيئة «الدمج» المعتمدة (محمد ٢٠٢٦-١٢-٠٢)، في وضع المعاينة: تفرض التحقّقَ كالحقيقيّة، ولا ترسل، ولا تحفظ مسوّدة.
 */
import { SurveyRoom } from "@/app/_ad/rooms/SurveyRoom";
import type { PublicQuestion, PublicSurvey } from "./types";

export function Respond({ survey, questions, preview }: { survey: PublicSurvey; questions: PublicQuestion[]; preview?: boolean }) {
  return <SurveyRoom preview={preview} survey={survey} questions={questions} />;
}
