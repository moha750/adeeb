"use server";

import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import { issuerOf, logExport, NOT_LOGGED } from "@/lib/exportLog";
import { clubDayKey } from "@/lib/dates";
import type { FileResult } from "@/lib/download";
import { getSurveyAggregates } from "@/lib/surveys/aggregate";
import { authorizeSurvey } from "@/lib/surveys/authz";
import { buildResponsesFile } from "@/lib/surveys/responsesFile";
import { getSurveyResponses } from "../../results-data";

/** ملفُّ نتائج الاستبيان: حارسا صفحته نفسُهما، ثمّ قراءتُها نفسُها. ولا يأخذ من المتصفّح إلّا رقمَ الاستبيان وأرقامَ
 * ما يعرضه جدولُه بعد البحث والتصفية (`only`، وبلاها الكلّ): تختار ممّا قرأه الخادمُ ولا تضيف إليه. ويُسجَّل من صدّر قبل أن يخرج الملفّ */
export async function exportSurveyResults(surveyId: number, only?: number[]): Promise<FileResult> {
  if (await denyUnless("/dashboard/surveys")) return { ok: false, message: "حسابك لا يملك صلاحية تصدير النتائج." };
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, message: "انتهت جلستك، فادخل من جديد." };
  if (!Number.isInteger(surveyId) || surveyId <= 0) return { ok: false, message: "الاستبيان غير موجود." };
  const grant = await authorizeSurvey(surveyId, "results");
  if (!grant.ok) return { ok: false, message: "الاستبيان غير موجود." };

  const [aggRes, respRes] = await Promise.all([getSurveyAggregates(surveyId), getSurveyResponses(surveyId)]);
  if (aggRes.error || respRes.error || !aggRes.agg) return { ok: false, message: "تعذّر تجهيز الملفّ. حاول مرّةً أخرى." };
  const wanted = Array.isArray(only) ? new Set(only) : null;
  const rows = wanted ? respRes.rows.filter((r) => wanted.has(r.id)) : respRes.rows;
  if (!rows.length) return { ok: false, message: "لا مشاركات لتصديرها." };
  const file = buildResponsesFile(aggRes.agg, rows, clubDayKey(new Date().toISOString()), issuerOf(admin), respRes.rows.length);
  const logged = await logExport(admin, {
    action: "export_survey_results", targetType: "survey", targetId: String(surveyId),
    details: { count: rows.length, of: respRes.rows.length, scope: wanted ? "room" : "all", file: file.name },
  });
  if (!logged) return { ok: false, message: NOT_LOGGED };
  return { ok: true, message: "جُهّز ملفّ Excel.", file };
}
