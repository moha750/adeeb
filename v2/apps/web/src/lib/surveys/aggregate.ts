// تجميع نتائج الاستبيان لشاشة النتائج في اللوحة (لا نتائجَ علنيّة للمشاركين — أُلغيت 2026-10-20).
// خادميّ حصرًا (مفتاح الخدمة)، ولا يحمل هويّات المجيبين — الهويّات تُجلب
// في طبقة اللوحة وحدها (dashboard/surveys/results-data.ts).
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { allRows, answersOf } from "@/lib/surveys/answers";
import type { QuestionType } from "@/app/dashboard/surveys/vocab";
import { hasChoices, isDataQuestion, type QuestionOptions } from "@/app/dashboard/surveys/vocab";

/** «أخرى» في العدّ: معرّفٌ واحدٌ لكلّ ما كُتب فيها */
const OTHER_ID = "__other";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

export type ChoiceCount = { id: string; label: string; retired: boolean; count: number };

export type QuestionAgg = {
  qid: number;
  text: string;
  type: QuestionType;
  required: boolean;
  answered: number;
  /** حقلُ بياناتٍ لا يُلخَّص في الخلاصة (`isDataQuestion`: قرارُ صاحب الاستبيان، وإلّا افتراضُ النوع) */
  data: boolean;
} & (
  | { kind: "choice"; items: ChoiceCount[] }
  | { kind: "boolean"; yes: number; no: number }
  | { kind: "number"; avg: number | null; min: number | null; max: number | null; dist: { value: number; count: number }[]; scale: { min: number; max: number } | null }
  | { kind: "text"; samples: string[] }
  // الأنواعُ الجديدة (٢٠٢٦-١٢-٠٢): الترتيبُ بمتوسّط الموضع (الأصغرُ أعلى)، والمجموعةُ بمتوسّط كلّ بند، والموافقةُ بمن وافق ومن لم يوافق،
  // والمرفقاتُ حقلُ بياناتٍ (تُقرأ وتُنزَّل في البيانات وفي المشاركة، ولا تُلخَّص)
  | { kind: "rank"; items: { label: string; avg: number }[]; size: number }
  | { kind: "group"; items: { label: string; avg: number | null; count: number }[]; scale: { min: number; max: number } }
  | { kind: "consent"; yes: number; no: number }
  | { kind: "files"; count: number }
);

export type SurveyAggregates = {
  id: number;
  title: string;
  description: string | null;
  status: string;
  totals: {
    responses: number;
    views: number;
    avgSeconds: number | null;
    lastAt: string | null; // ISO آخر مشاركة
  };
  questions: QuestionAgg[];
};

type AnswerRow = {
  response_id: number;
  question_id: number;
  answer_text: string | null;
  answer_number: number | null;
  answer_date: string | null;
  answer_time: string | null;
  answer_datetime: string | null;
  answer_boolean: boolean | null;
  answer_json: unknown;
};

/** يجمع نتائج استبيان — المشاركات المكتملة وحدها (الصفوف التاريخيّة غير المكتملة تُستثنى). */
export async function getSurveyAggregates(surveyId: number): Promise<{ agg: SurveyAggregates | null; error: string | null }> {
  const sb = service();
  if (!sb) return { agg: null, error: "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم." };

  const [sRes, qRes, rRes] = await Promise.all([
    sb.from("surveys").select("id, title, description, status, total_views").eq("id", surveyId).maybeSingle(),
    sb.from("survey_questions").select("id, question_text, question_type, question_order, is_required, options").eq("survey_id", surveyId).order("question_order", { ascending: true }),
    allRows<{ id: number; completed_at: string | null; time_spent_seconds: number | null }>((from, to) =>
      sb.from("survey_responses").select("id, completed_at, time_spent_seconds").eq("survey_id", surveyId).eq("status", "completed").order("id").range(from, to)),
  ]);
  const firstErr = sRes.error || qRes.error || rRes.error;
  if (firstErr) return { agg: null, error: firstErr.message };
  if (!sRes.data) return { agg: null, error: null };

  const responses = rRes.data ?? [];
  const responseIds = new Set(responses.map((r) => r.id));

  let answers: AnswerRow[] = [];
  if (responseIds.size) {
    const aRes = await answersOf<AnswerRow>(sb, [...responseIds], "response_id, question_id, answer_text, answer_number, answer_date, answer_time, answer_datetime, answer_boolean, answer_json");
    if (aRes.error) return { agg: null, error: aRes.error.message };
    answers = aRes.data;
  }

  const byQuestion = new Map<number, AnswerRow[]>();
  for (const a of answers) {
    const list = byQuestion.get(a.question_id) ?? [];
    list.push(a);
    byQuestion.set(a.question_id, list);
  }

  // فاصلُ الأقسام ليس سؤالًا: لا إجابةَ له ولا قسمَ في النتائج
  const questions: QuestionAgg[] = (qRes.data ?? []).filter((q) => q.question_type !== "section").map((q) => {
    const rows = byQuestion.get(q.id) ?? [];
    const base = {
      qid: q.id as number,
      text: q.question_text as string,
      type: q.question_type as QuestionType,
      required: !!q.is_required,
      answered: rows.length,
      data: isDataQuestion(q.question_type, (q.options ?? null) as QuestionOptions),
    };
    const options = (q.options ?? null) as QuestionOptions;

    if (q.question_type === "ranking") {
      // متوسّطُ موضع كلّ خيار عند من رتّب (1 الأوّل)، والأصغرُ أوّلًا
      const sum = new Map<string, number>(), n = new Map<string, number>();
      for (const a of rows) {
        if (!Array.isArray(a.answer_json)) continue;
        (a.answer_json as unknown[]).forEach((id, k) => {
          if (typeof id !== "string") return;
          sum.set(id, (sum.get(id) ?? 0) + k + 1);
          n.set(id, (n.get(id) ?? 0) + 1);
        });
      }
      const live = (options?.choices ?? []).filter((c) => !c.retired);
      const items = live
        .map((c) => ({ label: c.label, avg: n.get(c.id) ? Math.round(((sum.get(c.id) ?? 0) / n.get(c.id)!) * 10) / 10 : live.length }))
        .sort((x, y) => x.avg - y.avg);
      return { ...base, kind: "rank", items, size: live.length };
    }

    if (q.question_type === "rating_group") {
      const scale = options?.scale ?? { min: 1, max: 5 };
      const items = (options?.items ?? []).filter((i) => !i.retired).map((i) => {
        const nums = rows
          .map((a) => (a.answer_json && typeof a.answer_json === "object" && !Array.isArray(a.answer_json) ? (a.answer_json as Record<string, unknown>)[i.id] : undefined))
          .filter((v): v is number => typeof v === "number");
        return { label: i.label, count: nums.length, avg: nums.length ? Math.round((nums.reduce((s, x) => s + x, 0) / nums.length) * 10) / 10 : null };
      });
      return { ...base, kind: "group", items, scale };
    }

    if (q.question_type === "consent") {
      // عدمُ الموافقة غيابُ الإجابة: من شارك ولم يوافق
      const yes = rows.filter((a) => a.answer_boolean === true).length;
      return { ...base, kind: "consent", yes, no: Math.max(0, responses.length - yes) };
    }

    if (q.question_type === "file_upload") {
      const count = rows.reduce((s, a) => s + (Array.isArray(a.answer_json) ? a.answer_json.length : 0), 0);
      return { ...base, data: true, kind: "files", count };
    }

    if (hasChoices(q.question_type)) {
      // العدّ بهُويّة الخيار. المقام = الإجاباتُ **المعدودة فعلًا** (لا الصفوف الخام الفارغة/التالفة)،
      // فتبلغ النِّسَب ١٠٠٪ للاختيار الواحد. المتعدّد يتجاوزها بطبعه (كلّ مجيبٍ عدّة اختيارات).
      const counts = new Map<string, number>();
      let answered = 0;
      for (const a of rows) {
        const v = a.answer_json;
        // «أخرى» بنصوصها المختلفة خيارٌ واحدٌ في العدّ (`__other:`)، ونصوصُها تُقرأ في البيانات
        const idOf = (c: string) => (c.startsWith("__other:") ? OTHER_ID : c);
        if (typeof v === "string") { counts.set(idOf(v), (counts.get(idOf(v)) ?? 0) + 1); answered++; }
        else if (Array.isArray(v) && v.length) {
          for (const c of v) if (typeof c === "string") counts.set(idOf(c), (counts.get(idOf(c)) ?? 0) + 1);
          answered++;
        }
      }
      const known = new Set((options?.choices ?? []).map((c) => c.id));
      const items: ChoiceCount[] = (options?.choices ?? []).map((c) => ({
        id: c.id,
        label: c.label,
        retired: !!c.retired,
        count: counts.get(c.id) ?? 0,
      }));
      if (options?.other || counts.has(OTHER_ID)) items.push({ id: OTHER_ID, label: "أخرى", retired: false, count: counts.get(OTHER_ID) ?? 0 });
      // خيارات أُزيلت من النموذج **نهائيًّا** (لا مجرّد متقاعدة) ولها إجابات تاريخيّة — تُعرَض بعدّها لا تُسقَط
      for (const [cid, cnt] of counts) if (!known.has(cid) && cid !== OTHER_ID) items.push({ id: cid, label: "(خيار محذوف)", retired: false, count: cnt });
      return { ...base, answered, kind: "choice", items };
    }

    if (q.question_type === "yes_no") {
      let yes = 0, no = 0;
      for (const a of rows) {
        if (a.answer_boolean === true) yes++;
        else if (a.answer_boolean === false) no++;
      }
      return { ...base, kind: "boolean", yes, no };
    }

    if (q.question_type === "number" || q.question_type === "rating_stars" || q.question_type === "linear_scale") {
      const nums = rows.map((a) => Number(a.answer_number)).filter((n) => Number.isFinite(n));
      const dist = new Map<number, number>();
      for (const n of nums) dist.set(n, (dist.get(n) ?? 0) + 1);
      return {
        ...base,
        kind: "number",
        avg: nums.length ? Math.round((nums.reduce((s, n) => s + n, 0) / nums.length) * 100) / 100 : null,
        min: nums.length ? Math.min(...nums) : null,
        max: nums.length ? Math.max(...nums) : null,
        dist: [...dist.entries()].sort((a, b) => a[0] - b[0]).map(([value, count]) => ({ value, count })),
        scale: options?.scale ?? null,
      };
    }

    // النصوص والقيم (بريد/جوّال/رابط/تاريخ/وقت) — اللوحةُ وحدها تقرأ هذا التجميع
    const samples = rows
      .map((a) => a.answer_text ?? a.answer_date ?? a.answer_time ?? (a.answer_datetime ? String(a.answer_datetime) : null))
      .filter((v): v is string => v != null && v !== "");
    return { ...base, kind: "text", samples };
  });

  const seconds = responses.map((r) => r.time_spent_seconds).filter((n): n is number => typeof n === "number" && n > 0);
  const lastAt = responses.reduce<string | null>((acc, r) => (r.completed_at && (!acc || r.completed_at > acc) ? r.completed_at : acc), null);

  return {
    agg: {
      id: sRes.data.id,
      title: sRes.data.title,
      description: sRes.data.description ?? null,
      status: sRes.data.status,
      totals: {
        responses: responses.length,
        views: sRes.data.total_views ?? 0,
        avgSeconds: seconds.length ? Math.round(seconds.reduce((s, n) => s + n, 0) / seconds.length) : null,
        lastAt,
      },
      questions,
    },
    error: null,
  };
}
