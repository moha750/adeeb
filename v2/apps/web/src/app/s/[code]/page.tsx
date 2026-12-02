import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdeebServiceClient } from "@adeeb/core";
import { createClient } from "@/lib/supabase/server";
import "@adeeb/design-system/ad.css";
import { SurveyRoom, SurveyStateRoom } from "@/app/_ad/rooms/SurveyRoom";
import { fmtStamp } from "@/lib/dates";
import { toPublicSurvey, toPublicQuestions } from "./public";
import type { PublicQuestion, StateKind } from "./types";
import { fromStored, type AnswerValue } from "./logic";
import { isSurveyCode, surveyPath } from "@/lib/surveys/code";
import { isAdeebMember } from "@/lib/memberRecord";
import { ViewSubject } from "@/app/_components/ViewSubject";
import { shareOg } from "@/lib/share";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const sb = service();
  if (!sb || !isSurveyCode(code)) return { title: "نظام استبيانات أدِيب" };
  // **العنوانُ والوصفُ في معاينة الرابط لكلّ استبيانٍ منشور** (قرار المالك ٢٠٢٦-١٠-١٩): كان
  // يُحجب عن استبيان الأعضاء فيخرج رابطُه في القروب «نظام استبيانات أدِيب» بوصف النادي العامّ،
  // ورابطٌ لا يقول ما وراءه لا يُضغط. وعناوينُها ليست أسرارًا، والدخولُ نفسُه باقٍ بحارسه أدناه.
  // والمحجوبُ ما لم يُنشر بعد أو أُخفي: المسودّةُ والمؤرشفُ والمحذوف.
  const { data } = await sb
    .from("surveys")
    .select("title, description, share_image")
    .eq("code", code)
    .neq("status", "draft")
    .is("archived_at", null)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return { title: "نظام استبيانات أدِيب" };
  const description = data.description?.trim() || "شارك برأيك في استبيان نادي أدِيب.";
  // **صورةُ الرابط صورةُ الاستبيان نفسِه** (محمد ٢٠٢٦-١٢-٠٣، يرسمها المحرّرُ عند الحفظ)، ومن لم تُرسم له بعد ينال صورةَ أدِيب (`shareOg`)
  const image = typeof data.share_image === "string" && data.share_image ? [{ url: data.share_image, width: 1200, height: 630, alt: data.title }] : undefined;
  return {
    title: data.title,
    description,
    openGraph: shareOg({ type: "website", title: data.title, description, images: image }),
  };
}

/** نصوصُ شاشات الحال — مصدرٌ واحدٌ للحقيقيّة ولمعاينتها في جهاز التطوير */
const SAY: Record<StateKind, { title: string; text: string }> = {
  closed: { title: "هذا الاستبيان غير متاح", text: "توقّف استقبال الإجابات على هذا الاستبيان." },
  soon: { title: "لم يبدأ بعد", text: "" },
  ended: { title: "انتهت مدّة الاستبيان", text: "انتهى استقبال الإجابات على هذا الاستبيان." },
  members: { title: "هذا الاستبيان لأعضاء أدِيب", text: "ادخل من بوّابة أدِيب، وتعود إلى الاستبيان بعدها." },
  inactive: { title: "لأعضاء أدِيب", text: "هذا الاستبيان متاح لأعضاء أدِيب فقط." },
  answered: { title: "سبق أن شاركت", text: "وصلتنا إجابتك على هذا الاستبيان، شكرًا لك." },
  empty: { title: "هذا الاستبيان غير مكتمل", text: "لا أسئلة فيه بعد. عد لاحقًا." },
  error: { title: "تعذّر التحميل", text: "حدث خطأ أثناء جلب الاستبيان. حاول مجدّدًا." },
};
const soonText = (iso: string) => `يبدأ استقبال الإجابات في ${fmtStamp(iso)}.`;

type Mine = { questions: PublicQuestion[]; answers: Record<number, AnswerValue> };

/**
 * **صفحةُ الاستبيان بهيئة «الدمج»** (اعتمدها محمد ٢٠٢٦-١٢-٠٢، `claude/survey-rebuild-2026-12-02.md`): مهمّةٌ واحدة بلا رأس الموقع
 * وتذييله، اللوحُ في جهة البدء والأسئلةُ عمودًا، وشاشاتُ الحال بالهيئة نفسِها.
 */
export default async function PublicSurveyPage({ params, searchParams }: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ state?: string; demo?: string }>;
}) {
  const { code } = await params;
  if (!isSurveyCode(code)) notFound();

  /**
   * ⚠️ **معايناتُ جهاز التطوير وحده**، موسومةٌ في الصفحة: `?state=` حالٌ في الذاكرة (و`open` يفتح استبيانًا مغلقًا، و`done` «وصلت
   * إجابتك»)، و`?demo=all` أنواعُ الأسئلة كلُّها. والإرسالُ في التطوير **لا يُكتب** (القاعدةُ الحيّة هي الموقعُ الحيّ)، ولا تُعدّ مشاهدة.
   * الشرطُ مكتوبٌ في موضعه لا في متغيّر: فيطويه المجمِّعُ في الإنتاج ويُسقط الاستيرادَ من الحزمة.
   */
  const sp = await searchParams;
  const L = process.env.NODE_ENV !== "production" ? await import("./lab") : null;
  const dev = !!L;
  const labState = L && sp.state && (L.LAB_STATES as string[]).concat("open", "done").includes(sp.state) ? (sp.state as StateKind | "open" | "done") : null;
  const demo = !!L && sp.demo === "all";
  /** وسمُ المعاينة: ما الذي يُرى، و`send` حين في الصفحة إرسالٌ لا يُكتب */
  const tag = (what?: string, send = false) => {
    if (!dev) return undefined;
    const bits = [what, demo ? "كلّ أنواع الأسئلة في الذاكرة" : null].filter(Boolean);
    return `معاينة على جهاز التطوير${bits.length ? `: ${bits.join("، ")}` : ""}${send ? " (الإرسال لا يُكتب)" : ""}`;
  };
  const labTag = (k: StateKind | "open" | "done") => tag(`حال «${L!.LAB_STATE_NAME[k]}»${k === "open" || k === "done" ? "" : "، مصطنعة للمعاينة"}`, k === "open");

  type Head = { title: string; description: string | null } | null;
  const state = (kind: StateKind, head: Head, o: { text?: string; title?: string; action?: { href: string; label: string }; t?: string; remindAt?: string; mine?: Mine } = {}) => (
    <SurveyStateRoom kind={kind} title={o.title ?? SAY[kind].title} text={o.text ?? SAY[kind].text} action={o.action} survey={head}
      remindAt={o.remindAt} mine={o.mine} tag={o.t ?? tag()} />
  );

  const sb = service();
  if (!sb) return state("error", null, { text: "تعذّر تجهيز الصفحة. حاول لاحقًا.", title: "الخدمة غير مهيّأة" });

  const [sRes, session] = await Promise.all([
    sb.from("surveys").select("*").eq("code", code).maybeSingle(),
    createClient(),
  ]);
  if (sRes.error) return state("error", null);
  const survey = sRes.data;
  if (!survey) notFound();
  const surveyId: number = survey.id;
  const head: Head = { title: survey.title, description: survey.description ?? null };

  const qRes = await sb.from("survey_questions").select("id, question_text, question_description, question_type, question_order, is_required, options").eq("survey_id", surveyId).order("question_order", { ascending: true });
  if (qRes.error) return state("error", head);

  // eslint-disable-next-line react-hooks/purity -- مكوّنٌ خادميٌّ يجري مرّةً لكلّ طلب؛ والساعةُ لنافذة الاستبيان الزمنيّة
  const now = Date.now();
  const inThreeDays = new Date(now + 3 * 864e5).toISOString();
  const base = toPublicSurvey(survey);
  // ⚠️ المعاينة: «مفتوح» لا يقول «يُغلق» في يومٍ مضى — يومٌ آتٍ مكانه
  const publicSurvey = labState === "open" && base.endDate && new Date(base.endDate).getTime() < now ? { ...base, endDate: inThreeDays } : base;
  const questions = L && demo ? L.LAB_QUESTIONS : toPublicQuestions(qRes.data ?? []);
  const loginAction = { href: `/login?next=${surveyPath(code)}`, label: "بوّابة أدِيب" };

  // ⚠️ المعاينة: الحالُ المطلوبة في الذاكرة، أو «وصلت إجابتك»
  if (L && labState && labState !== "open") {
    const t = labTag(labState);
    if (labState === "done") return <SurveyRoom preview survey={publicSurvey} questions={questions} done tag={t} />;
    // «لم يبدأ بعد» بيومٍ آتٍ: يومُ البدء الحقيقيّ إن لم يمضِ، وإلّا بعد ثلاثة أيّام
    const soonAt = survey.start_date && new Date(survey.start_date).getTime() > now ? survey.start_date : inThreeDays;
    const text = labState === "soon" ? soonText(soonAt) : labState === "closed" || labState === "ended" ? survey.closed_message ?? undefined : undefined;
    return state(labState, labState === "error" ? null : head, {
      text, t, action: labState === "members" ? loginAction : undefined, remindAt: labState === "soon" ? soonAt : undefined,
      mine: labState === "answered" ? { questions, answers: L.labSample(questions) } : undefined,
    });
  }

  const { data: { user } } = await session.auth.getUser();
  const closedMsg = survey.closed_message ?? undefined;

  if (labState !== "open") {
    // ١) الحالة: النشط وحده يستقبل — والأرشفة/الحذف عَلَمان يُبقيان الحالة فيُفحصان صراحةً (وسواه يقوله)
    if (survey.status !== "active" || survey.archived_at || survey.deleted_at) return state("closed", head, { text: closedMsg });
    // ٢) النافذة الزمنيّة — بساعة النادي لا ساعة الخادم: `getHours` على Vercel كانت تقول الموعدَ بغرينتش
    if (survey.start_date && new Date(survey.start_date).getTime() > now) return state("soon", head, { text: soonText(survey.start_date), remindAt: survey.start_date });
    if (survey.end_date && new Date(survey.end_date).getTime() < now) return state("ended", head, { text: closedMsg });
    // ٣) وصول الأعضاء — الدخول ثمّ العضويّة
    if (survey.access_type === "members_only") {
      if (!user) return state("members", head, { action: loginAction });
      // **عضوُ أدِيب هنا هو عضوُ أدِيب في الموقع كلّه** (قرار المالك ٢٠٢٦-١٠-٢٠): انضمّ ولم يُوقَف، من
      // مصدره الواحد (`isAdeebMember` ← نظيرُ `is_adeeb_member` الذي تقيس به دالّةُ الإرسال).
      if (!(await isAdeebMember(user.id))) return state("inactive", head);
    }
    // ٤) استجابة واحدة للمسجَّل — تُفحص هنا لعرض شاشة صادقة قبل عناء الإجابة
    //    (الاستبيان المجهول لا يسجّل هويّةً فلا فحص له، والدالّة تعيد الفحص عند الإرسال)
    if (!survey.allow_multiple_responses && !survey.allow_anonymous && user) {
      const { data: prior } = await sb
        .from("survey_responses")
        .select("id")
        .eq("survey_id", surveyId)
        .eq("user_id", user.id)
        .eq("status", "completed")
        .limit(1)
        .maybeSingle();
      if (prior) {
        // **«إجاباتك»** (محمد ١٢-٠٢): إجاباتُه المحفوظة يقرؤها هو وحده — المعرّفُ من الجلسة لا من الطلب
        const { data: rows } = await sb.from("survey_answers")
          .select("question_id, answer_text, answer_number, answer_date, answer_time, answer_datetime, answer_boolean, answer_json").eq("response_id", prior.id);
        const answers: Record<number, AnswerValue> = {};
        for (const a of rows ?? []) {
          const v = a.answer_boolean ?? a.answer_number ?? a.answer_text ?? a.answer_datetime ?? a.answer_date ?? a.answer_time ?? a.answer_json;
          const read = fromStored(questions.find((q) => q.id === a.question_id), v);
          if (read != null) answers[a.question_id] = read;
        }
        return state("answered", head, { mine: { questions, answers } });
      }
    }
  }

  if (!questions.length) return state("empty", head);

  // المشاهدةُ تُعدّ من إعلان الصفحة (٢٠٢٦-١١-١٧) حين تُعرض الأسئلةُ فعلًا، لا من تصيير الخادم: ذاك كان
  // يعدّ معاينةَ واتساب وكلَّ تحديثٍ وكلَّ روبوت. وشاشاتُ «للأعضاء» و«سبق أن شاركت» لا تُعدّ، كما كانت.
  // (وجهازُ التطوير لا يعدّ: كلُّ زيارةٍ فيه كانت تُكتب مشاهدةً في القاعدة الحيّة.)
  return (
    <>
      {dev ? null : <ViewSubject kind="survey" id={surveyId} />}
      <SurveyRoom preview={dev} survey={publicSurvey} questions={questions}
        tag={labState === "open" ? labTag("open") : tag(undefined, true)} />
    </>
  );
}
