"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { createClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";
import { submitErrorMessage } from "@/app/dashboard/surveys/vocab";
import {
  SURVEY_FILE_EXT, SURVEY_FILE_MAX, SURVEY_FILES_READY, headSurveyFile, isSurveyFileKey,
  presignSurveyUpload, surveyFileKey, sweepSurveyFiles,
} from "@/lib/surveys/files";

export type SubmitResult = { ok: boolean; message: string };

/**
 * إرسال مشاركة — الطريق الوحيد للكتابة: لا سياسة RLS تسمح بإدراجٍ من المتصفّح،
 * وكلّ الفرض (النافذة الزمنيّة · العضويّة · الاستجابة الواحدة · صحّة كلّ إجابة بنوعها)
 * في دالّة القاعدة submit_survey_response (SECURITY DEFINER، ذرّيّة، لا يستدعيها إلا الخادم).
 * الهويّة تُقرأ من الجلسة هنا — لا يُؤتمن العميل على p_user_id.
 */
export async function submitSurveyResponse(input: {
  surveyId: number;
  /** {questionId: قيمة بحسب النوع} — الدالّة تتحقّق من كلّ قيمة. */
  answers: Record<string, unknown>;
  seconds?: number;
  device?: string;
  /** رمز Turnstile من الودجة — يُتحقَّق منه قبل لمس القاعدة. */
  turnstileToken?: string;
}): Promise<SubmitResult> {
  if (!Number.isInteger(input.surveyId) || input.surveyId <= 0) return { ok: false, message: "استبيان غير معروف." };
  if (!input.answers || typeof input.answers !== "object") return { ok: false, message: "لا إجابات لإرسالها." };

  // درع مكافحة الروبوتات أوّلًا — قبل أيّ استعلامٍ أو كتابة
  const shieldError = await verifyTurnstile(input.turnstileToken);
  if (shieldError) return { ok: false, message: shieldError };

  // هويّة المجيب إن كان مسجَّلًا — اختياريّة؛ الزائر يمرّ بلا جلسة
  const session = await createClient();
  const { data: { user } } = await session.auth.getUser();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return { ok: false, message: "إعداد الخادم ناقص. أبلغ الإدارة." };
  const sb = createAdeebServiceClient(url, key);

  const device = ["mobile", "tablet", "desktop"].includes(input.device ?? "") ? input.device : null;
  const seconds = Number.isFinite(input.seconds) && (input.seconds as number) >= 0 ? Math.round(input.seconds as number) : null;

  // المرفقاتُ: الدلوُ خارج القاعدة، فالخادمُ يتحقّق أنّ كلَّ ملفٍّ رُفع فعلًا ويكتب حجمَه ونوعَه من الدلو لا من المتصفّح
  const answers = await withStoredFiles(sb, input.surveyId, input.answers);
  if (!answers) return { ok: false, message: submitErrorMessage("bad_file") };

  const { error } = await sb.rpc("submit_survey_response", {
    p_survey_id: input.surveyId,
    p_user_id: user?.id ?? null,
    p_answers: answers,
    p_time_spent_seconds: seconds,
    p_device_type: device,
  });
  if (error) return { ok: false, message: submitErrorMessage(error.message) };

  return { ok: true, message: "أُرسلت إجاباتك، شكرًا لمشاركتك." };
}

type Service = ReturnType<typeof createAdeebServiceClient>;
type FileIn = { path?: unknown; name?: unknown };

/** أسئلةُ «رفع ملف» في الاستبيان، وحدُّ كلٍّ منها — من القاعدة لا من الصفحة. */
async function fileQuestions(sb: Service, surveyId: number): Promise<Map<string, number>> {
  const { data } = await sb.from("survey_questions").select("id, options").eq("survey_id", surveyId).eq("question_type", "file_upload");
  return new Map((data ?? []).map((q: { id: number; options: { max_files?: number } | null }) =>
    [String(q.id), Math.min(10, Math.max(1, q.options?.max_files ?? 1))]));
}

/** يكمل إجاباتِ المرفقات من الدلو، أو `null` إن غاب ملفٌّ أو خالف (فتُرفض الإجابةُ كلُّها بـ«أعد إرفاقه»). */
async function withStoredFiles(sb: Service, surveyId: number, answers: Record<string, unknown>): Promise<Record<string, unknown> | null> {
  const fq = await fileQuestions(sb, surveyId);
  const out: Record<string, unknown> = { ...answers };
  for (const [qid, v] of Object.entries(answers)) {
    if (!fq.has(qid)) continue;
    if (!Array.isArray(v)) return null;
    const files: { path: string; name: string; size: number; type: string }[] = [];
    for (const f of v as FileIn[]) {
      if (typeof f?.path !== "string" || typeof f?.name !== "string" || !isSurveyFileKey(surveyId, f.path)) return null;
      const stored = await headSurveyFile(f.path);
      if (!stored || !SURVEY_FILE_EXT[stored.type] || stored.size > SURVEY_FILE_MAX) return null;
      files.push({ path: f.path, name: f.name.slice(0, 200) || "ملف", size: stored.size, type: stored.type });
    }
    out[qid] = files;
  }
  return out;
}

export type UploadTicket = { ok: true; url: string; path: string } | { ok: false; message: string };

/**
 * **رابطُ رفع مرفقٍ واحد** (محمد ٢٠٢٦-١٢-٠٢، «رفع ملف»): يُطلب ساعةَ يختار المجيبُ ملفَّه، فيرفعه جوّالُه إلى الدلو
 * مباشرةً، ثمّ يُرسَل مسارُه مع الإجابات. ولا يُصكّ رابطٌ إلّا لاستبيانٍ يستقبل الإجابات الآن، فيه سؤالُ «رفع ملف»
 * بهذا الرقم، وبنوعٍ وحجمٍ يقبلهما الدلو. ومع كلّ طلبٍ يُكنس ما رُفع في الاستبيان نفسِه ولم يُرسَل منذ أسبوع.
 */
export async function requestSurveyUpload(input: { surveyId: number; questionId: number; type: string; size: number }): Promise<UploadTicket> {
  const fail = (message: string): UploadTicket => ({ ok: false, message });
  if (!SURVEY_FILES_READY) return fail("رفع الملفات غير متاح الآن. أبلغ الإدارة.");
  if (!Number.isInteger(input.surveyId) || !Number.isInteger(input.questionId)) return fail("سؤال غير معروف.");
  if (!SURVEY_FILE_EXT[input.type]) return fail("الصيغةُ غير مدعومة، المدعوم PDF أو صورة");
  if (!(input.size > 0) || input.size > SURVEY_FILE_MAX) return fail("الملف أكبر من 10 ميغابايت.");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return fail("إعداد الخادم ناقص. أبلغ الإدارة.");
  const sb = createAdeebServiceClient(url, key);

  const { data: s } = await sb.from("surveys").select("status, archived_at, deleted_at, start_date, end_date").eq("id", input.surveyId).maybeSingle();
  const now = Date.now();
  const open = s && s.status === "active" && !s.archived_at && !s.deleted_at
    && (!s.start_date || Date.parse(s.start_date) <= now) && (!s.end_date || Date.parse(s.end_date) >= now);
  if (!open) return fail("هذا الاستبيان لا يستقبل الإجابات الآن.");
  const fq = await fileQuestions(sb, input.surveyId);
  if (!fq.has(String(input.questionId))) return fail("سؤال غير معروف.");

  // الكنسُ قبل الرفع: ما نُسب إلى إجابةٍ لا يُمسّ أبدًا
  const { data: kept } = await sb.from("survey_answers")
    .select("answer_json, survey_responses!inner(survey_id)")
    .eq("survey_responses.survey_id", input.surveyId)
    .in("question_id", [...fq.keys()].map(Number));
  const keep = new Set<string>();
  for (const row of (kept ?? []) as { answer_json: unknown }[]) {
    for (const f of Array.isArray(row.answer_json) ? (row.answer_json as FileIn[]) : []) if (typeof f?.path === "string") keep.add(f.path);
  }
  await sweepSurveyFiles(input.surveyId, keep).catch(() => {});

  const path = surveyFileKey(input.surveyId, input.type);
  const signed = await presignSurveyUpload(path, input.type);
  return signed ? { ok: true, url: signed, path } : fail("تعذّر تجهيز الرفع. حاول مجدّدًا.");
}
