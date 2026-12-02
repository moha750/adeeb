// منطقُ المجيب — نقيٌّ بلا رسم (الإجابةُ، وخطؤها، والمدّةُ، وألفاظُ العدد).
import type { PublicQuestion } from "./types";
import { EMAIL_HINT, EMAIL_RE, PHONE_HINT, PHONE_RE } from "@/lib/fieldFormats";

export type AnswerValue = string | number | boolean | string[];
export type Answers = Record<number, AnswerValue>;

/** مفاتيحُ الخيارات بترتيب الأبجد لا بالأرقام: الخيارُ ليس رتبةً، والحرفُ يُقرأ عربيًّا. */
export const ABJAD = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي", "ك", "ل", "م", "ن", "س", "ع"];


/** ما يُكتب كتابةً — خطؤه يُقال تحت البئر. */
export const TYPED = new Set(["short_text", "long_text", "number", "email", "phone", "url", "date", "time", "datetime"]);

export const isAnswered = (v: AnswerValue | undefined): boolean =>
  v !== undefined && v !== "" && !(Array.isArray(v) && !v.length);

export function questionError(q: PublicQuestion, v: AnswerValue | undefined): string | null {
  if (!isAnswered(v)) return q.required ? "هذا السؤال إلزاميّ." : null;
  if (typeof v !== "string") return null;
  if (q.type === "email" && !EMAIL_RE.test(v.trim())) return EMAIL_HINT;
  if (q.type === "phone" && !PHONE_RE.test(v.trim())) return PHONE_HINT;
  return null;
}

export function minutesFor(qs: PublicQuestion[]): number {
  const secs = qs.reduce((s, q) => s + (q.type === "long_text" ? 45 : TYPED.has(q.type) ? 15 : 8), 0);
  return Math.max(1, Math.round(secs / 60));
}

/** المدّةُ مجرورةً بعد «نحو»: نحو دقيقة، نحو دقيقتين، نحو 3 دقائق. */
export const minutesWord = (n: number) => (n === 1 ? "دقيقة" : n === 2 ? "دقيقتين" : n <= 10 ? `${n} دقائق` : `${n} دقيقة`);

export function setAnswer(a: Answers, id: number, v: AnswerValue | undefined): Answers {
  const next = { ...a };
  if (v === undefined || !isAnswered(v)) delete next[id];
  else next[id] = v;
  return next;
}

/* ══ من إجابات الصفحة إلى ما تحفظه القاعدة (٢٠٢٦-١٢-٠٢) ══════════════════════════════════════
 * الصفحةُ تحمل الأنواعَ الجديدة أعلامًا على أسئلتها (`rank`، `items`…) كما اعتُمدت معايناتٍ، والقاعدةُ تحفظها
 * أنواعًا مستقلّة (`ranking`، `rating_group`…؛ `toPublicQuestions` يترجم ذهابًا). وهذا يترجم الإجاباتِ إيابًا
 * عند الإرسال وحده، فلا يتغيّر في الصفحة ولا في عقلها شيء. */

/** مرفقٌ رُفع إلى دلو الاستبيانات — يُحمل في الإجابة نصًّا (JSON) فتبقى الإجابةُ من أنواعها ويحفظه المسودّة. */
export type FileRef = { path: string; name: string; size: number; type: string };
export const encodeFile = (f: FileRef): string => JSON.stringify(f);
export function decodeFile(v: unknown): FileRef | null {
  if (typeof v !== "string" || !v.startsWith("{")) return null;
  try {
    const f = JSON.parse(v) as Partial<FileRef>;
    return typeof f.path === "string" && typeof f.name === "string" ? { path: f.path, name: f.name, size: Number(f.size) || 0, type: String(f.type ?? "") } : null;
  } catch {
    return null;
  }
}

/** الإجاباتُ كما ترسلها الصفحةُ إلى `submit_survey_response` (الفواصلُ لا إجابةَ لها). */
export function toPayload(questions: PublicQuestion[], answers: Answers): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const q of questions) {
    const v = answers[q.id];
    if (q.divider || v === undefined || !isAnswered(v)) continue;
    if (q.items?.length && Array.isArray(v)) {
      // «رقمُ البند:درجتُه» ← {معرّفُ البند: درجتُه}
      const ids = q.itemIds ?? q.items.map((_, k) => String(k));
      const group: Record<string, number> = {};
      for (const pair of v) {
        const [k, n] = pair.split(":");
        const id = ids[Number(k)];
        if (id !== undefined && Number.isFinite(Number(n))) group[id] = Number(n);
      }
      if (Object.keys(group).length) out[q.id] = group;
    } else if (q.file) {
      const refs = (Array.isArray(v) ? v : [v]).map(decodeFile).filter((f): f is FileRef => !!f);
      if (refs.length) out[q.id] = refs.map((f) => ({ path: f.path, name: f.name }));
    } else {
      out[q.id] = v;
    }
  }
  return out;
}

/** والعكسُ: إجابةٌ محفوظةٌ في القاعدة كما تقرؤها الصفحة («إجاباتك» بعد «سبق أن شاركت»). */
export function fromStored(q: PublicQuestion | undefined, v: unknown): AnswerValue | null {
  if (v === null || v === undefined) return null;
  if (q?.items?.length && v && typeof v === "object" && !Array.isArray(v)) {
    const ids = q.itemIds ?? [];
    return Object.entries(v as Record<string, number>)
      .map(([id, n]) => [ids.indexOf(id), n] as const)
      .filter(([k]) => k >= 0)
      .sort((a, b) => a[0] - b[0])
      .map(([k, n]) => `${k}:${n}`);
  }
  if (q?.file && Array.isArray(v)) {
    const refs = (v as FileRef[]).filter((f) => f && typeof f.path === "string").map(encodeFile);
    return (q.maxFiles ?? 1) > 1 ? refs : refs[0] ?? null;
  }
  return v as AnswerValue;
}
