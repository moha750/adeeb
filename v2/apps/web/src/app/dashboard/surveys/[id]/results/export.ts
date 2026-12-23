"use server";

import { denyUnless } from "@/app/dashboard/_shell/guard";
import { clubDayKey } from "@/lib/dates";
import type { FileResult } from "@/lib/download";
import { getSurveyAggregates } from "@/lib/surveys/aggregate";
import { authorizeSurvey } from "@/lib/surveys/authz";
import { buildResponsesFile } from "@/lib/surveys/responsesFile";
import { getSurveyResponses } from "../../results-data";

/** ملفُّ نتائج الاستبيان: حارسا صفحته نفسُهما، ثمّ قراءتُها نفسُها. ولا يأخذ من المتصفّح إلّا رقمَ الاستبيان */
export async function exportSurveyResults(surveyId: number): Promise<FileResult> {
  if (await denyUnless("/dashboard/surveys")) return { ok: false, message: "حسابك لا يملك صلاحية تصدير النتائج." };
  if (!Number.isInteger(surveyId) || surveyId <= 0) return { ok: false, message: "الاستبيان غير موجود." };
  const grant = await authorizeSurvey(surveyId, "results");
  if (!grant.ok) return { ok: false, message: "الاستبيان غير موجود." };

  const [aggRes, respRes] = await Promise.all([getSurveyAggregates(surveyId), getSurveyResponses(surveyId)]);
  if (aggRes.error || respRes.error || !aggRes.agg) return { ok: false, message: "تعذّر تجهيز الملفّ. حاول مرّةً أخرى." };
  if (!respRes.rows.length) return { ok: false, message: "لا مشاركات لتصديرها." };
  return { ok: true, message: "جُهّز ملفّ Excel.", file: buildResponsesFile(aggRes.agg, respRes.rows, clubDayKey(new Date().toISOString())) };
}
