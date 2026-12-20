"use client";

/**
 * **عقلُ صفحة الاستبيان** — سلوكُ الصفحة المعتمَد (المالك ٢٠٢٦-١٠-١٩) حرفًا، مفصولًا عن شكله (`_ad/rooms/SurveyRoom.tsx`):
 * مسوّدةُ المتصفّح أسبوعًا، ودرعُ Turnstile، والإرسالُ الناقصُ يعيدك إلى
 * أوّل سؤالٍ بقي، ولا يُرسل استبيانٌ فارغ، والمعاينةُ تفرض التحقّقَ كالحقيقيّة ولا ترسل. والإجابةُ لا تحرّك الصفحة (١٢-٠٢).
 */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { requestSurveyUpload, submitSurveyResponse } from "./actions";
import { encodeFile, isAnswered, questionError, setAnswer, toPayload, type AnswerValue, type Answers } from "./logic";
import { UPLOAD_RULES, checkFile, shrinkImage } from "@/lib/upload";
import { formatBytesAr } from "@/lib/bytes";
import type { PublicQuestion, PublicSurvey } from "./types";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

const DRAFT_TTL = 7 * 24 * 60 * 60 * 1000;
const draftKey = (id: number) => `svy-draft-${id}`;
const readRawDraft = (id: number): string | null => {
  try { return localStorage.getItem(draftKey(id)); } catch { return null; }
};
function draftAnswers(raw: string | null): Answers | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as { answers?: Record<number, AnswerValue>; savedAt?: number };
    if (d.savedAt && Date.now() - d.savedAt < DRAFT_TTL && d.answers) return d.answers;
  } catch { /* مسوّدة معطوبة — تُتجاهل */ }
  return null;
}
const deviceType = (): string => {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua)) return "mobile";
  return "desktop";
};

/** مرساةُ السؤال في الصفحة (والمنضدةُ تنزل إليها بـ`focus`) */
export const qAnchor = (id: number) => `pq-${id}`;

/** **ألفاظُ الصفحة بلا تشكيلٍ زائد** (لغةُ الشاشة: التشكيلُ الإلزاميُّ وحده) */
export const questionsWordNew = (n: number) => (n === 1 ? "سؤال واحد" : n === 2 ? "سؤالان" : n <= 10 ? `${n} أسئلة` : `${n} سؤالًا`);
export const leftWordNew = (n: number) => (n === 1 ? "بقي سؤال إلزامي" : n === 2 ? "بقي سؤالان إلزاميان" : `بقيت ${n} أسئلة إلزامية`);
const REQUIRED_OLD = "هذا السؤال إلزاميّ.";
const REQUIRED_NEW = "هذا السؤال إلزامي.";
export const END_ANCHOR = "pq-end";

/**
 * **«أخرى»** (محمد ١٢-٠٢): الإجابةُ `__other:` ثمّ ما كُتب، في الخيار الواحد قيمةً وفي المتعدّد عنصرًا. **واختيارُها بلا كتابةٍ لا يُرسل**
 * (محمد: «إذا اخترت أخرى وأرسلت دون أن أكتب؟») — إجابةٌ تحتاج تصحيحًا، إلزاميًّا كان السؤالُ أو اختياريًّا.
 */
export const OTHER = "__other:";
const isOtherId = (x: unknown) => typeof x === "string" && x.startsWith(OTHER);
export const isOther = (v: AnswerValue | undefined) => (Array.isArray(v) ? v.some(isOtherId) : isOtherId(v));
const otherEmpty = (v: AnswerValue | undefined) =>
  (Array.isArray(v) ? v : [v]).some((x) => isOtherId(x) && !(x as string).slice(OTHER.length).trim());
const OTHER_EMPTY = "اكتب إجابتك في «أخرى» أو ألغِ اختيارها.";

/** ⚠️ «تقييم مجموعة» (معروضٌ ١٢-٠٢): الإلزاميُّ يُقيَّم كلُّه، والاختياريُّ يُقبل ناقصًا. ولا ينزل وحده إلى السؤال التالي: بنودُه أسفلَ أوّلها */
const groupShort = (q: PublicQuestion, v: AnswerValue | undefined) => !!q.items?.length && q.required && Array.isArray(v) && v.length > 0 && v.length < q.items.length;
const GROUP_SHORT = "قيّم كلّ البنود.";

export function useRespond(survey: PublicSurvey, questions: PublicQuestion[], preview: boolean, labDone?: boolean) {
  const [answers, setAnswers] = useState<Answers>({});
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<string | null>(() => (labDone ? new Date().toISOString() : null));
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);
  const [tsToken, setTsToken] = useState<string | null>(null);
  const [tsReset, setTsReset] = useState(0);
  const shieldOn = !preview && !!TURNSTILE_SITE_KEY;

  // المسوّدة: تُقرأ بـ`useSyncExternalStore` وتُبذَر مرّةً بعد الترطيب (سابقةُ `lib/useDraft`)، والمعاينةُ لا تقرؤها ولا تكتبها
  const rawDraft = useSyncExternalStore(() => () => {}, () => (preview ? null : readRawDraft(survey.id)), () => null);
  const [seeded, setSeeded] = useState(false);
  if (!seeded && rawDraft) {
    setSeeded(true);
    const restored = draftAnswers(rawDraft);
    if (restored) setAnswers(restored);
  }
  useEffect(() => {
    if (preview || !rawDraft || draftAnswers(rawDraft)) return;
    try { localStorage.removeItem(draftKey(survey.id)); } catch { /* لا شيء */ }
  }, [rawDraft, preview, survey.id]);
  useEffect(() => {
    if (preview || done || !Object.keys(answers).length) return;
    const t = window.setTimeout(() => {
      try { localStorage.setItem(draftKey(survey.id), JSON.stringify({ answers, savedAt: Date.now() })); } catch { /* تخزين ممتلئ */ }
    }, 800);
    return () => window.clearTimeout(t);
  }, [answers, done, survey.id, preview]);

  const total = questions.length;
  // المجموعةُ الإلزاميّةُ الناقصةُ لم تُجب بعد (لا يقول التقدّمُ «أجبت» عن سؤالٍ نصفُه فارغ)
  const answered = questions.filter((q) => isAnswered(answers[q.id]) && !groupShort(q, answers[q.id])).length;
  const errors = useMemo(() => {
    const out: Record<number, string> = {};
    for (const q of questions) {
      const e = questionError(q, answers[q.id]) ?? (otherEmpty(answers[q.id]) ? OTHER_EMPTY : null) ?? (groupShort(q, answers[q.id]) ? GROUP_SHORT : null);
      if (e) out[q.id] = e === REQUIRED_OLD ? REQUIRED_NEW : e;
    }
    return out;
  }, [questions, answers]);
  const missing = questions.filter((q) => q.required && !isAnswered(answers[q.id]));
  /** إجاباتٌ بصيغةٍ خاطئة (بريدٌ، جوّال): لا تقول الصفحةُ «جاهزة» وفيها ما يُصحَّح */
  const wrong = questions.filter((q) => isAnswered(answers[q.id]) && errors[q.id]).length;
  // جاهزٌ حين لا يبقى إلزاميّ ولا خطأُ صيغة، وفيه إجابةٌ واحدةٌ على الأقلّ: استبيانٌ اختياريٌّ كلُّه لا يُرسَل فارغًا
  const ready = !missing.length && !wrong && answered > 0;

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const goTo = (id: string, block: ScrollLogicalPosition = "start") =>
    document.getElementById(id)?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block });

  const finish = () => { setDone(new Date().toISOString()); window.scrollTo({ top: 0 }); };

  /**
   * `reveal`: الإرسالُ من القطعة الطافية — رسالةُ ما منعه في قسم الإرسال، فيُساق إليه كي لا يفشل بصمت
   * (السؤالُ الناقصُ يُساق إليه في الحالين).
   */
  const submit = (reveal?: boolean) => {
    const say = (m: string) => {
      setFormError(m);
      if (reveal) requestAnimationFrame(() => goTo(END_ANCHOR, "center"));
    };
    setTried(true);
    const first = questions.find((q) => errors[q.id]);
    if (first) {
      setFormError(null);
      goTo(qAnchor(first.id), "center");
      // التركيزُ يتبع الصفحةَ إلى أوّل ناقص (كان يبقى على الزرّ فلا يسمع قارئُ الشاشة أين نزل): أوّلُ ما يُلمس فيه
      requestAnimationFrame(() => {
        const sec = document.getElementById(qAnchor(first.id));
        sec?.querySelector<HTMLElement>('input, textarea, [role="radio"][tabindex="0"], [role="radio"], [role="checkbox"]')?.focus({ preventScroll: true });
      });
      return;
    }
    if (!answered) {
      say("أجب عن سؤال واحد على الأقل قبل الإرسال.");
      return;
    }
    setFormError(null);
    if (preview) { finish(); return; }
    if (shieldOn && !tsToken) {
      say("جارٍ التأكّد أنّك لست روبوتًا، انتظر لحظة ثم أعد الإرسال.");
      return;
    }
    startSubmit(async () => {
      const r = await submitSurveyResponse({
        surveyId: survey.id,
        answers: toPayload(questions, answers),
        seconds: Math.round((Date.now() - startedAt.current) / 1000),
        device: deviceType(),
        turnstileToken: tsToken ?? undefined,
      });
      if (r.ok) {
        try { localStorage.removeItem(draftKey(survey.id)); } catch { /* لا شيء */ }
        finish();
      } else {
        say(r.message);
        setTsToken(null);
        setTsReset((n) => n + 1);
      }
    });
  };

  const again = () => {
    setAnswers({}); setTried(false); setDone(null); setFormError(null);
    startedAt.current = Date.now();
    window.scrollTo({ top: 0 });
  };

  /**
   * **الإجابةُ لا تحرّك الصفحة** (محمد ٢٠٢٦-١٢-٠٢: «مزعجة»): كانت اللمسةُ الواحدةُ تنزل بعد 380ms إلى السؤال التالي إن كان فارغًا. وهو سلوكُ
   * الاستبيانات التي تعرض سؤالًا في كلّ شاشة؛ وفي صفحتنا الأسئلةُ كلُّها تحت بعضها والمجيبُ يمرّر بيده، فتتحرّك الأسئلةُ من تحت عينه،
   * ومن ضغط خطأً يجد نفسه في سؤالٍ آخر. وشريطُ التقدّم يقول أين وصل. (`i` باقٍ في التوقيع لئلّا تتغيّر قطعُ الصفحة.)
   */
  const answer = (q: PublicQuestion, _i: number, v: AnswerValue | undefined) => {
    setAnswers((a) => setAnswer(a, q.id, v));
  };

  /**
   * **رفعُ مرفقٍ ساعةَ يُختار** (٢٠٢٦-١٢-٠٢): يُفحص (الصيغةُ والحجم)، وتُصغَّر الصورةُ في الجوّال، ثمّ يُطلب رابطٌ موقَّعٌ
   * ويُرفع إلى دلو الاستبيانات مباشرةً. يُرجع مرجعَ الملفّ (يُحمل في الإجابة نصًّا) أو جملةَ الخطأ.
   * والمعاينةُ لا ترفع شيئًا: مرجعٌ في الذاكرة يكفي لترى الصفحةُ الملفَّ مختارًا.
   */
  const upload = async (q: PublicQuestion, picked: File): Promise<{ ok: true; value: string } | { ok: false; message: string }> => {
    const why = checkFile(picked, UPLOAD_RULES.surveyFile);
    if (why) return { ok: false, message: why };
    const file = await shrinkImage(picked, UPLOAD_RULES.surveyFile);
    const stored = UPLOAD_RULES.surveyFileStored.maxBytes;
    if (file.size > stored) return { ok: false, message: `الحجمُ ${formatBytesAr(file.size)} والحدُّ ${formatBytesAr(stored)} : اختر أصغر منه` };
    const ref = { name: picked.name, size: file.size, type: file.type };
    if (preview) return { ok: true, value: encodeFile({ path: `preview/${picked.name}`, ...ref }) };
    const t = await requestSurveyUpload({ surveyId: survey.id, questionId: q.id, type: file.type, size: file.size });
    if (!t.ok) return t;
    try {
      const res = await fetch(t.url, { method: "PUT", body: file, headers: { "content-type": file.type } });
      if (!res.ok) return { ok: false, message: "تعذّر رفع الملف. حاول مجدّدًا." };
    } catch {
      return { ok: false, message: "انقطع الاتصال أثناء الرفع. حاول مجدّدًا." };
    }
    return { ok: true, value: encodeFile({ path: t.path, ...ref }) };
  };

  return {
    upload,
    answers, answer, tried, errors, missing, wrong, ready, total, answered, done, again, submit, submitting, formError,
    shield: shieldOn ? { siteKey: TURNSTILE_SITE_KEY!, onToken: setTsToken, reset: tsReset } : null,
    goTo,
  };
}
