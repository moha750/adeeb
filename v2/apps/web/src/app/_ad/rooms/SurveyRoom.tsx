"use client";

/**
 * **صفحةُ الاستبيان** (أُعيد بناؤها، محمد ٢٠٢٦-١١-٣٠ إلى ١٢-٠٢؛ `claude/survey-rebuild-2026-12-02.md`).
 *
 * زائرُ الاستبيان جاء من رابطٍ في قروبٍ أو باركود ليجيب ويمضي: **مهمّةٌ واحدة**، فلا رأسَ للموقع ولا تذييل يدعوانه إلى الخروج قبل
 * أن يُرسل (كأبواب الحساب). الشعارُ وحده يقول إنّه في أدِيب. **«الدمج»**: على الحاسوب اللوحُ عمودٌ ثابتٌ في جهة البدء (الاستبيانُ
 * وحقائقُه وتقدّمُك)، والأسئلةُ عمودٌ بجانبه؛ وعلى الجوّال يعلو اللوحُ الصفحة والتقدّمُ شريطٌ ملتصقٌ بأعلاها. وكلُّ سؤالٍ قسمُ النموذج
 * برأسه، وما لا حقلَ فيه يقول نوعَه بشارة. ثمّ قسمُ الإرسال المختوم. وشاشاتُ الحال (`SurveyStateRoom`) بالهيئة نفسِها.
 *
 * السلوكُ كلُّه من `s/[code]/useRespond` (سلوكُ ١٠-١٩). ولا تنسيقَ هنا: القطعُ في `ad.css` (كتلةُ «صفحة الاستبيان»).
 * وتستعملها الصفحةُ (`s/[code]/page.tsx`) والمعاينتان (`s/[code]/Respond.tsx`).
 */
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { Field, FieldMark, Select, Textarea } from "@adeeb/design-system";
import {
  At, CalendarBlank, CalendarCheck, CalendarPlus, CalendarX, CheckSquare, Clock, Detective, FileImage, FilePdf, Handshake, Hash, Hourglass, IdentificationCard,
  LinkSimple, ListBullets, ListChecks, ListDashes, ListNumbers, LockSimple, NotePencil, PaperPlaneTilt, Paperclip, Phone, RadioButton, Ranking, SealCheck,
  SignIn, SlidersHorizontal, StarHalf, TextAa, Timer, ToggleLeft,
} from "@phosphor-icons/react";
import { ArrowClockwise, ArrowCounterClockwise, ArrowLeft, Check, DuotoneZone, Star, WarningCircle } from "@/app/_components/glyphs";
import { TurnstileWidget } from "@/app/_components/Turnstile";
import { fmtDateOnly, fmtStamp, fmtWallClock } from "@/lib/dates";
import { PHONE_LEN } from "@/lib/fieldFormats";
import type { PubFact } from "../public";
import { AdBadge, AdButton, AdNote, AdStepsBar } from "../primitives";
import { AdLine, AdSection } from "../account";
import { AdUpload } from "../upload";
import { UPLOAD_RULES } from "@/lib/upload";
import { SortArea, SortGrip, SortItem, useSortItem, useSortNode } from "../reorder";
import { arrayMove } from "@dnd-kit/sortable";
import type { PublicQuestion, PublicSurvey, StateKind } from "@/app/s/[code]/types";
import { decodeFile, minutesFor, minutesWord, type AnswerValue, type FileRef } from "@/app/s/[code]/logic";
import { END_ANCHOR, OTHER, isOther, leftWordNew, qAnchor, questionsWordNew, useRespond } from "@/app/s/[code]/useRespond";

/* ─── الحقائقُ في اللوح ─── */

export function facts(survey: PublicSurvey, questions: PublicQuestion[]): PubFact[] {
  questions = questions.filter((q) => !q.divider);
  const out: PubFact[] = [
    { icon: <ListNumbers />, text: questionsWordNew(questions.length) },
    { icon: <Timer />, text: `نحو ${minutesWord(minutesFor(questions))}` },
  ];
  if (survey.endDate) out.push({ icon: <CalendarBlank />, text: `يُغلق ${fmtStamp(survey.endDate)}` });
  if (survey.anonymous) out.push({ icon: <Detective />, text: "إجابتك بلا اسم" });
  return out;
}

/* ─── الإجابةُ بنوعها ─── */

type Typed = { type: string; label: string; icon: ReactNode; placeholder: string; charset?: "latin" | "digits"; mode?: "email" | "tel" | "url" | "numeric"; ltr?: boolean };
// **تسميةُ الحقل نوعُ إجابته** (محمد ١٢-٠٢) لا «إجابتك» العامّة: «البريد الإلكتروني»، «رقم الجوّال»… — تقول ما يُكتب، والسؤالُ يقول عمّ
const TYPED: Record<string, Typed> = {
  short_text: { type: "text", label: "إجابة قصيرة", icon: <TextAa />, placeholder: "اكتب إجابتك هنا" },
  number: { type: "number", label: "رقم", icon: <Hash />, placeholder: "0", mode: "numeric", ltr: true },
  email: { type: "email", label: "البريد الإلكتروني", icon: <At />, placeholder: "name@example.com", charset: "latin", mode: "email" },
  phone: { type: "tel", label: "رقم الجوّال", icon: <Phone />, placeholder: "05xxxxxxxx", charset: "digits", mode: "tel" },
  url: { type: "url", label: "رابط", icon: <LinkSimple />, placeholder: "https://", charset: "latin", mode: "url" },
  // التاريخُ والوقت: `placeholder=""` يترك للهويّة عبارتَها («اختر اليوم»)، وتقويمُها يُفتح من البئر كلِّه
  date: { type: "date", label: "التاريخ", icon: <CalendarBlank />, placeholder: "" },
  time: { type: "time", label: "الوقت", icon: <Clock />, placeholder: "" },
  datetime: { type: "datetime-local", label: "التاريخ والوقت", icon: <CalendarCheck />, placeholder: "" },
};

/** **مفاتيحُ الاختيار بترتيب الأبجد كلِّه** (ثمانيةٌ وعشرون حرفًا، ١١-٢٤)، ثمّ الأرقامُ بعدها */
const ABJAD_ALL = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي", "ك", "ل", "م", "ن", "س", "ع", "ف", "ص", "ق", "ر", "ش", "ت", "ث", "خ", "ذ", "ض", "ظ", "غ"];


export const ONE_LINE = new Set(["single_choice", "multiple_choice", "dropdown"]);
export const SCALES = new Set(["rating_stars", "linear_scale"]);

/**
 * **مجموعةُ الاختيار وقفةٌ واحدةٌ لمفتاح Tab** (المراجع ١١-٢٤: كان المقياسُ ٠–١٠ إحدى عشرة وقفة): المختارُ أو الأوّلُ وحده في ترتيب Tab،
 * والأسهمُ تنقل التركيزَ بين الأجزاء (اليسارُ تالٍ في العربيّة) وHome وEnd طرفاها، والمسافةُ أو Enter تختار — فلا تختطف الأسهمُ
 * النزولَ التلقائيّ إلى السؤال التالي، والنقرُ كما هو.
 */
const stopOf = (picked: number) => (i: number) => (i === Math.max(0, picked) ? 0 : -1);
function rove(e: KeyboardEvent<HTMLElement>) {
  const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
  const step: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 };
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'));
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  const to = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : e.key in step ? (at + step[e.key] + items.length) % items.length : -1;
  if (to < 0) return;
  e.preventDefault();
  items[to].focus();
}

/** ما يُقرأ مع المجموعة: أنّها إلزاميّة، ووصفُ السؤال إن كان */
export type GroupAria = { labelledBy: string; describedBy?: string; required: boolean; bad: boolean };

/** الاختيارُ سطورُ «حسابي»: مفتاحُ الأبجد في مربّعه، والمختارُ مربّعُه قطعةٌ من اللوح بعلامته (والقائمةُ المنسدلةُ مثلُه: تُرى دفعةً) */
export function Choices({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const multi = q.type === "multiple_choice";
  const sel = Array.isArray(value) ? value : [];
  const choices = q.other ? [...q.choices, { id: OTHER, label: "أخرى" }] : q.choices;
  // «أخرى» قيمتُها `__other:` وما كُتب: تُطابَق ببادئتها لا بنصّها
  const otherVal = (multi ? sel.find((x) => x.startsWith(OTHER)) : typeof value === "string" && value.startsWith(OTHER) ? value : undefined) ?? null;
  const isOn = (id: string) => (id === OTHER ? otherVal !== null : multi ? sel.includes(id) : value === id);
  const stop = stopOf(choices.findIndex((c) => isOn(c.id)));
  const setOther = (text: string) => onChange(multi ? sel.map((x) => (x.startsWith(OTHER) ? OTHER + text : x)) : OTHER + text);
  return (
    <>
    <ul className="ad-lines ad-sv-opts" role={multi ? "group" : "radiogroup"} aria-labelledby={a.labelledBy} aria-describedby={a.describedBy}
      aria-required={!multi && a.required ? true : undefined} aria-invalid={a.bad || undefined} onKeyDown={multi ? undefined : rove}>
      {choices.map((c, i) => {
        const on = isOn(c.id);
        return (
          // `role="none"`: السطرُ وعاءُ الزرّ لا بندُ قائمة — القائمةُ هنا مجموعةُ اختيار (`radiogroup`)
          <li key={c.id} className="ad-line" role="none">
            <button type="button" className="ad-line-hit" role={multi ? "checkbox" : "radio"} aria-checked={on} tabIndex={multi ? undefined : stop(i)}
              onClick={() => (multi ? onChange(on ? sel.filter((x) => (c.id === OTHER ? !x.startsWith(OTHER) : x !== c.id)) : [...sel, c.id]) : onChange(on ? undefined : c.id))}>
              <span className="ad-line-ic" aria-hidden>{on ? <Check /> : ABJAD_ALL[i] ?? <span className="lat">{i + 1}</span>}</span>
              <span className="ad-line-kv"><span className="ad-line-v">{c.label}</span></span>
            </button>
          </li>
        );
      })}
    </ul>
    {otherVal !== null ? <OtherField text={otherVal.slice(OTHER.length)} onText={setOther} bad={a.bad} /> : null}
    </>
  );
}

/**
 * ⚠️ **«أخرى»** (معروضٌ على محمد ١٢-٠٢؛ معاينةُ جهاز التطوير وحدها، `other` في `lab.ts`): خيارٌ أخيرٌ بمفتاحه كإخوته، فإن اختير ظهر تحت
 * الخيارات حقلُ الهويّة «إجابة قصيرة» يكتب فيه المجيبُ ما لم تذكره الخيارات. والنصُّ هنا في الذاكرة: حفظُه يحتاج تغييرَ دالّة الإرسال بإذنه.
 */
/** `bad`: السؤالُ في خطأ بعد محاولة الإرسال — والحقلُ الفارغُ هو سببُه فيلبس الخطأ (والمملوءُ لا) */
function OtherField({ text, onText, bad }: { text: string; onText: (t: string) => void; bad?: boolean }) {
  const err = !!bad && !text.trim();
  return (
    <div className="ad-sv-other">
      <Field label="إجابة قصيرة" icon={<TextAa />} innerIcon={<TextAa />} placeholder="اكتب ما لم تذكره الخيارات" value={text} autoFocus
        className={err ? "err" : undefined} aria-invalid={err || undefined} onChange={(e) => onText(e.target.value)} />
    </div>
  );
}

/**
 * **الطولُ يحكم الشكل** (اعتمده محمد ٢٠٢٦-١٢-٠٢): الخيارُ الواحدُ إلى ستّة خياراتٍ سطورٌ ظاهرة، ومن سبعةٍ فما فوق **قائمةٌ منسدلة** — ستّةُ
 * سطورٍ (نحو 57 نقطةً لكلٍّ) ورأسُ السؤال أكبرُ ما يظهر كاملًا في شاشة أصغر جوّالٍ شائع، والثمانيةُ «كثير». فصاحبُ الاستبيان يقول «يُختار واحد»
 * والصفحةُ تختار الشكل؛ ونوعُ «قائمة منسدلة» في القاعدة يتبع القاعدةَ نفسَها (كان يُرسم سطورًا كالخيار الواحد فلا فرقَ بينهما).
 * والمتعدّدُ يبقى مربّعاتٍ ظاهرة (رُفض الاختيارُ المتعدّدُ خلف قائمةٍ منسدلة، `DESIGN.md`).
 */
export const LIST_AFTER = 6;
const asList = (q: PublicQuestion) => (q.type === "single_choice" || q.type === "dropdown") && q.choices.length > LIST_AFTER && !q.images?.length;

/**
 * **القائمةُ المنسدلة** حقلُ القائمة في الهويّة (`Select`، «سطرٌ في بئر» بسهمه): البئرُ يقول «اختر من القائمة» ثمّ المختار، والبئرُ كلُّه يفتحها،
 * وفيها بحثٌ حين تطول (أكثرُ من ثمانية، قاعدةُ المرشّح). وهي حقلٌ يقول نوعَه بتسميته فلا شارةَ فوقها.
 */
function Pick({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const options = [...q.choices.map((c) => ({ value: c.id, label: c.label })), ...(q.other ? [{ value: OTHER, label: "أخرى" }] : [])];
  return (
    <>
      <Select label="اختر من القائمة" icon={<ListBullets />} placeholder="اختر" searchable={q.choices.length > 8}
        options={options} value={isOther(value) ? OTHER : typeof value === "string" ? value : ""}
        onValueChange={(v) => onChange(v === OTHER && isOther(value) ? value : v || undefined)} />
      {isOther(value) ? <OtherField text={String(value).slice(OTHER.length)} onText={(t) => onChange(OTHER + t)} bad={a.bad} /> : null}
    </>
  );
}

/** «نعم / لا»: المبدّلُ نفسُه بجزأين */
export function YesNo({ value, onChange, a }: { value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const stop = stopOf(value === true ? 0 : value === false ? 1 : -1);
  return (
    <div className="ad-switch ad-sv-yn" role="radiogroup" aria-labelledby={a.labelledBy} aria-describedby={a.describedBy} aria-required={a.required || undefined}
      aria-invalid={a.bad || undefined} onKeyDown={rove}>
      {([[true, "نعم"], [false, "لا"]] as const).map(([v, l], i) => (
        <button key={l} type="button" role="radio" aria-checked={value === v} tabIndex={stop(i)} className={"ad-switch-seg" + (value === v ? " is-on" : "")} onClick={() => onChange(value === v ? undefined : v)}>
          <span className="ad-switch-l">{l}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * **المقياسُ يمتلئ** (النجومُ والمقياسُ الخطّيّ): أجزاءُ المبدّل تمتلئ حتى المختار — لغةُ «الدرجات» (`AdStepsBar`) حين تُختار لا حين تُقرأ:
 * ما قبله مصبوغٌ بنغمة الهويّة، **والمختارُ وحده قطعةٌ من اللوح** فيُعرف بنظرة (المراجع ١١-٢٤: كان المملوءُ كلُّه قطعًا فلا يتميّز المختار)،
 * والمؤشّرُ يُري ما سيمتلئ قبل النقر. والنجمةُ رمزُ الجزء، والرقمُ في المقياس الخطّيّ؛ والكثيرُ (٠–١٠) صفّان في الضيّق لا أجزاءٌ لا تُلمس.
 */
/**
 * **الضغطُ على المختار يلغيه** (محمد ١٢-٠٢: «ضغطتُ بالخطأ… ما يروح؟»): في الخيار الواحد و«نعم / لا» والنجوم والمقياس والصور، كالمتعدّد —
 * فمن اختار بالخطأ في سؤالٍ اختياريٍّ يرجع إلى «لم أُجب» ولا يُحبس في إجابةٍ لا يريدها.
 */
export function Scale({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const stars = q.type === "rating_stars";
  const min = stars ? 1 : q.scale?.min ?? 1;
  const max = q.scale?.max ?? (stars ? 5 : 10);
  const v = typeof value === "number" ? value : null;
  const [hover, setHover] = useState<number | null>(null);
  const steps = Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i);
  const stop = stopOf(v === null ? -1 : steps.indexOf(v));
  return (
    <div className="ad-switch ad-sv-scale" data-stars={stars || undefined} data-n={steps.length > 7 ? "many" : undefined}
      role="radiogroup" aria-labelledby={a.labelledBy} aria-describedby={a.describedBy} aria-required={a.required || undefined}
      aria-invalid={a.bad || undefined} onKeyDown={rove} onMouseLeave={() => setHover(null)}>
      {steps.map((k, i) => (
        <button key={k} type="button" role="radio" aria-checked={v === k} tabIndex={stop(i)} aria-label={stars ? `${k} من ${max}` : undefined}
          className={"ad-switch-seg" + (v === k ? " is-on" : "")} data-fill={v !== null && k < v ? "" : undefined} data-hint={hover !== null && k <= hover ? "" : undefined}
          onMouseEnter={() => setHover(k)} onClick={() => onChange(v === k ? undefined : k)}>
          {/* نجمةُ الهويّة بطبقتيها (محمد ١٢-٠١: كانت بوزن الاستثناء خطًّا عريضًا وحده، والصبغةُ على مربّعٍ خلفها فتُقرأ صناديق) */}
          {stars ? <DuotoneZone><Star aria-hidden /></DuotoneZone> : <b className="lat">{k}</b>}
        </button>
      ))}
    </div>
  );
}

/**
 * **رفع ملف** (اعتمده محمد ١٢-٠٢): حقلُ الرفع المعتمد في الهويّة نفسُه (`AdUpload`، ١١-١٣) — منطقةُ إفلاتٍ متقطّعةُ الحدّ وهو فارغ،
 * والملفُّ المختارُ صفٌّ باسمه وحجمه و«تغيير» و«إزالة». ورأسُ السؤال يسمّيه فلا اسمَ فوق المنطقة.
 * **والملفُّ يُرفع ساعةَ يُختار** (`r.upload`: يُفحص، وتُصغَّر الصورة، ويُرفع إلى دلو الاستبيانات المغلق)، والإجابةُ مرجعُه لا الملفّ،
 * فيبقى في المسودّة ويُرسَل مسارُه مع الإجابات. ودوّارةُ الرفع في المنطقة نفسِها، وخطؤه تحتها.
 */
const fileRow = (f: FileRef) => ({ name: f.name, meta: `${Math.max(1, Math.round(f.size / 1024))} ك.ب`, icon: f.type.startsWith("image/") ? <FileImage /> : <FilePdf /> });
type Upload = R["upload"];

function FileAnswer({ q, value, onChange, upload }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; upload: Upload }) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState<number>(0);
  const max = q.maxFiles ?? 1;
  const list = (Array.isArray(value) ? value : value === undefined ? [] : [String(value)]).filter((x) => decodeFile(x));
  /** يرفع الملفّاتِ واحدًا واحدًا، ويُبقي ما نجح ويقول أوّلَ ما تعثّر */
  const send = async (files: File[]): Promise<string[]> => {
    setError(null);
    setBusy(files.length);
    const done: string[] = [];
    let first: string | null = null;
    for (const f of files) {
      const r = await upload(q, f);
      if (r.ok) done.push(r.value);
      else first ??= r.message;
      setBusy((n) => Math.max(0, n - 1));
    }
    setBusy(0);
    setError(first);
    return done;
  };
  /**
   * **أكثرُ من ملف** (اعتمده محمد ١٢-٠٢): كلُّ ملفٍّ صفُّه باسمه و«تغيير» و«إزالة»، وتحتها منطقةُ «أضف» بالحدّ المتقطّع (منطقةُ إضافة المعرض
   * نفسُها) تغيب حين يبلغ العددُ أقصاه، ووصفُها يقول الحدّ.
   */
  if (max > 1) {
    const put = (next: string[]) => { setOver(0); onChange(next.length ? next : undefined); };
    // **ما زاد على الحدّ لا يسقط بصمت** (محمد ١٢-٠٢: «لو أرفقت أكثر من 5؟»): يُضاف ما يتّسع له الحدّ، ويُقال تحت الملفّات كم لم يُضف ولماذا
    const add = async (files: File[]) => {
      const room = max - list.length;
      const sent = await send(files.slice(0, room));
      put([...list, ...sent]);
      setOver(Math.max(0, files.length - room));
    };
    const filesWord = (n: number) => (n === 1 ? "ملف واحد" : n === 2 ? "ملفّان" : n <= 10 ? `${n} ملفات` : `${n} ملفًّا`);
    return (
      <div className="ad-sv-files">
        {list.map((x, i) => {
          const f = decodeFile(x)!;
          return (
            <AdUpload key={f.path} label="ملف" icon={<Paperclip />} unlabeled noun="file" value={null} accept={UPLOAD_RULES.surveyFile.accept} alt="" file={fileRow(f)}
              onFile={async (nf) => { const [v] = await send([nf]); if (v) put(list.map((y, k) => (k === i ? v : y))); }} onClear={() => put(list.filter((_, k) => k !== i))} />
          );
        })}
        {list.length < max ? (
          <AdUpload label="ملفات" icon={<Paperclip />} add multiple noun="file" value={null} accept={UPLOAD_RULES.surveyFile.accept} alt="" busy={busy || undefined}
            help={list.length ? `بقي ${max - list.length} من ${max}` : `PDF أو صور، حتى ${max} ملفات`} error={error ?? undefined}
            onFiles={add} />
        ) : null}
        {over ? <p className="ad-sv-files-over" role="alert">لم يُضف {filesWord(over)}: الحدّ {filesWord(max)}.</p> : null}
        {error && list.length >= max ? <p className="ad-sv-files-over" role="alert">{error}</p> : null}
      </div>
    );
  }
  const one = list[0] ? decodeFile(list[0]) : null;
  return (
    <AdUpload label="ملف" icon={<Paperclip />} unlabeled noun="file" required={q.required} value={null} accept={UPLOAD_RULES.surveyFile.accept} alt=""
      help="PDF أو صورة، حتى 10 ميغابايت" busy={busy || undefined} error={error ?? undefined} file={one ? fileRow(one) : null}
      onFile={async (f) => { const [v] = await send([f]); if (v) onChange(v); }}
      onClear={() => { setError(null); onChange(undefined); }} />
  );
}

/**
 * ⚠️ **اختيار صورة** (معروضٌ على محمد ١٢-٠٢؛ معاينةُ جهاز التطوير وحدها، `images` في `lab.ts`): الخياراتُ صورٌ — شبكةُ أوراقٍ (ثلاثٌ في العريض
 * واثنتان في الجوّال)، الصورةُ تملأ أعلاها وتحتها مفتاحُ الأبجد واسمُ الخيار كسطر الخيارات، والورقةُ كلُّها تُضغط. والمختارةُ حدُّها بلون المختار
 * ومفتاحُها قطعةُ اللوح بعلامته. واحدٌ أو أكثر بنوع السؤال.
 */
function ImagePick({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const multi = q.type === "multiple_choice";
  const sel = Array.isArray(value) ? value : [];
  const stop = stopOf(q.choices.findIndex((c) => c.id === value));
  return (
    // عددُ الأعمدة من عدد الصور لا من عرض الشاشة وحده: ثلاثٌ فأكثر ثلاثةُ أعمدة، وما دونها عمودان — فالصورةُ الواحدةُ نصفُ العرض لا تملؤه
    <ul className="ad-sv-img" data-n={Math.min(q.choices.length, 3)} role={multi ? "group" : "radiogroup"} aria-labelledby={a.labelledBy} aria-describedby={a.describedBy}
      aria-required={!multi && a.required ? true : undefined} aria-invalid={a.bad || undefined} onKeyDown={multi ? undefined : rove}>
      {q.choices.map((c, i) => {
        const on = multi ? sel.includes(c.id) : value === c.id;
        return (
          <li key={c.id} role="none">
            <button type="button" className="ad-sv-img-b" role={multi ? "checkbox" : "radio"} aria-checked={on} tabIndex={multi ? undefined : stop(i)}
              onClick={() => (multi ? onChange(on ? sel.filter((x) => x !== c.id) : [...sel, c.id]) : onChange(on ? undefined : c.id))}>
              {/* eslint-disable-next-line @next/next/no-img-element -- صورُ الخيارات يرفعها صاحبُ الاستبيان بأيّ مقاس */}
              <img src={q.images?.[i]} alt="" loading="lazy" />
              <span className="ad-sv-img-l">
                <span className="ad-line-ic" aria-hidden>{on ? <Check /> : ABJAD_ALL[i] ?? <span className="lat">{i + 1}</span>}</span>
                <span>{c.label}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * ⚠️ **تقييم مجموعة** (معروضٌ على محمد ١٢-٠٢؛ معاينةُ جهاز التطوير وحدها، `items` في `lab.ts`): بنودٌ كثيرة تحت سؤالٍ واحد، كلُّ بندٍ سطرٌ من
 * سطور الخيارات (من حافّة القسم إلى حافّته) اسمُه في جهة البدء ونجومُه في جهة النهاية، وفي الجوّال النجومُ تحت اسمه بعرض السطر. والنجومُ
 * قطعةُ السؤال الواحد نفسُها (`Scale`) بقامة السطر. يُغني عن أسئلة نجومٍ متتالية («جودة التنظيم»، «جودة المحتوى»…) فيقصر الاستبيان.
 */
function RateGroup({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const got = new Map((Array.isArray(value) ? value : []).map((x) => { const [i, v] = x.split(":"); return [Number(i), Number(v)] as const; }));
  const set = (i: number, k: number | undefined) => {
    const next = new Map(got);
    if (k === undefined) next.delete(i); else next.set(i, k);
    onChange([...next].sort((x, y) => x[0] - y[0]).map(([n, v]) => `${n}:${v}`));
  };
  const one = { ...q, items: undefined };
  return (
    <ul className="ad-lines ad-sv-rg">
      {(q.items ?? []).map((it, i) => (
        <li key={i} className="ad-line ad-sv-rg-row" data-done={got.has(i) || undefined}>
          <span id={`${a.labelledBy}-${i}`} className="ad-sv-rg-l">{it}</span>
          <Scale q={one} value={got.get(i)} onChange={(k) => set(i, k === undefined ? undefined : Number(k))} a={{ ...a, labelledBy: `${a.labelledBy} ${a.labelledBy}-${i}` }} />
        </li>
      ))}
    </ul>
  );
}

/**
 * ⚠️ **الترتيب** (معروضٌ على محمد ١٢-٠٢؛ معاينةُ جهاز التطوير وحدها، `rank` في `lab.ts`): المجيبُ يرتّب الخياراتِ من الأهمّ عنده. وهو
 * محرّكُ الترتيب المعتمد نفسُه (`_ad/reorder.tsx`): ▲ ⠿ ▼ آخرَ السطر حيث الفراغ (محمد ١٢-٠٢: في البوّابة أوّلَه لأنّ آخرَه للأفعال)، والسحبُ، ولوحةُ المفاتيح، والرقمُ يتبع اليد، والنقلُ بالسهم
 * سفرٌ لا قفزة. ومفتاحُ السطر رقمُ موضعه بهيئة مفتاح الخيار: مصبوغٌ ما لم يحرّك المجيبُ شيئًا (المعروضُ ترتيبُ الكاتب لا جوابُه)،
 * وبلون الاختيار بعد أوّل نقل. والإجابةُ معرّفاتُ الخيارات بترتيبها.
 */
function Rank({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const done = Array.isArray(value) && value.length === q.choices.length;
  const ids = done ? (value as string[]) : q.choices.map((c) => c.id);
  const name = (id: string) => q.choices.find((c) => c.id === id)?.label ?? "";
  const box = useRef<HTMLOListElement>(null);
  const flip = useRef<Map<string, DOMRect> | null>(null);
  const snap = () => {
    if (!box.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    flip.current = new Map([...box.current.querySelectorAll<HTMLElement>("[data-sort-id]")].map((el) => [el.dataset.sortId!, el.getBoundingClientRect()]));
  };
  const order = ids.join(",");
  useLayoutEffect(() => {
    const before = flip.current;
    if (!before || !box.current) return;
    flip.current = null;
    const css = getComputedStyle(box.current);
    const dur = css.getPropertyValue("--ad-dur-lift").trim();
    const duration = (parseFloat(dur) || 0) * (dur.endsWith("ms") ? 1 : 1000);
    const easing = css.getPropertyValue("--ad-ease-io").trim() || "ease";
    for (const el of box.current.querySelectorAll<HTMLElement>("[data-sort-id]")) {
      const was = before.get(el.dataset.sortId!);
      if (!was) continue;
      const dy = was.top - el.getBoundingClientRect().top;
      if (Math.abs(dy) >= 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration, easing });
    }
  }, [order]);
  const move = (from: string, to: string) => onChange(arrayMove(ids, ids.indexOf(from), ids.indexOf(to)));
  return (
    <SortArea list ids={ids} total={ids.length} nameOf={name} placeOf={(id) => ids.indexOf(id) + 1} onMove={move}>
      <ol ref={box} className="ad-lines ad-sv-opts ad-sv-rank" aria-labelledby={a.labelledBy} aria-describedby={a.describedBy} data-done={done || undefined}>
        {ids.map((id, i) => (
          <SortItem key={id} id={id} label={name(id)} n={i + 1} on prev={i > 0} next={i < ids.length - 1}
            onStep={(dir) => { const to = ids[i + dir]; if (to) { snap(); move(id, to); } }}>
            <RankRow id={id} label={name(id)} />
          </SortItem>
        ))}
      </ol>
    </SortArea>
  );
}
function RankRow({ id, label }: { id: string; label: string }) {
  const sort = useSortItem();
  const node = useSortNode(sort);
  return (
    <li className="ad-line">
      <div ref={node} className="ad-line-hit ad-sv-rank-row" data-sort-id={id} data-dragging={sort?.isDragging || undefined}>
        <span className="ad-line-ic" aria-hidden><span className="lat">{sort?.n}</span></span>
        <span className="ad-line-kv"><span className="ad-line-v">{label}</span></span>
        {/* بوزن البوّابة نفسِه (منطقةُ duotone): السهمان مثلّثان مصبوغان والمقبضُ كذلك — هي قطعتُها كما هي (محمد ١٢-٠٢) */}
        <DuotoneZone><SortGrip sort={sort} axis="y" /></DuotoneZone>
      </div>
    </li>
  );
}

/**
 * ⚠️ **الموافقة** (معروضٌ على محمد ١٢-٠٢؛ معاينةُ جهاز التطوير وحدها، `consent` في `lab.ts`): سطرٌ واحدٌ من سطور الخيارات نصُّه ما يوافق
 * عليه المجيب، ومفتاحُه مربّعٌ فارغٌ يصير علامةً بلون المختار. ضغطةٌ توافق وأخرى ترفع. والإلزاميُّ لا يُرسَل بلا موافقة.
 */
function Consent({ q, value, onChange, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; a: GroupAria }) {
  const on = value === true;
  const lid = `${a.labelledBy}-c`;
  return (
    <ul className="ad-lines ad-sv-opts ad-sv-consent">
      <li className="ad-line" role="none">
        <button type="button" className="ad-line-hit" role="checkbox" aria-checked={on} aria-labelledby={`${a.labelledBy} ${lid}`} aria-describedby={a.describedBy}
          aria-required={a.required || undefined} aria-invalid={a.bad || undefined} onClick={() => onChange(on ? undefined : true)}>
          <span className="ad-line-ic" aria-hidden>{on ? <Check /> : null}</span>
          <span className="ad-line-kv"><span id={lid} className="ad-line-v">{q.choices[0]?.label ?? "أوافق"}</span></span>
        </button>
      </li>
    </ul>
  );
}

/**
 * الكتابةُ: حقلُ الهويّة، واسمُه المنطوقُ السؤالُ نفسُه (`aria-labelledby`) لا «إجابتك». والنصُّ الطويلُ يكبر بما يُكتب فيه في كلّ متصفّح
 * (`field-sizing` في كروم وحده): يُقاس ارتفاعُه بعد كلّ تغيّر، ومنه ما عاد من المسوّدة.
 */
export function Typed({ q, value, onChange, error, a }: { q: PublicQuestion; value: AnswerValue | undefined; onChange: (v: AnswerValue | undefined) => void; error: string | null; a: GroupAria }) {
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const grow = useRef<HTMLDivElement>(null);
  const long = q.type === "long_text";
  useLayoutEffect(() => {
    const el = long ? grow.current?.querySelector("textarea") : null;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [text, long]);
  if (long) {
    return (
      <div ref={grow} className="ad-sv-grow">
        <Textarea label="إجابة مفصّلة" icon={<NotePencil />} innerIcon={<NotePencil />} placeholder="اكتب ما تريد قوله" rows={3} aria-labelledby={a.labelledBy} aria-describedby={a.describedBy} aria-required={a.required || undefined}
          className={error ? "err" : undefined} aria-invalid={error ? true : undefined} value={text} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }
  const t = TYPED[q.type] ?? TYPED.short_text;
  return (
    <Field label={t.label} icon={t.icon} innerIcon={t.icon} placeholder={t.placeholder} type={t.type} inputMode={t.mode} charset={t.charset} aria-labelledby={a.labelledBy} aria-describedby={a.describedBy} aria-required={a.required || undefined}
      dir={t.ltr ? "ltr" : undefined} maxLength={q.type === "phone" ? PHONE_LEN : undefined} value={text}
      // الخطأُ يُقال تحت الحقل بجملة القسم المربوطة به (`pqe-`)، لا في وصف الحقل الذي لا معرِّفَ له فلا يسمعه قارئُ الشاشة؛
      // والحقلُ يلبس حالَه بصنفه ويُعلن أنّه غيرُ صالح
      className={error ? "err" : undefined} aria-invalid={error ? true : undefined}
      onChange={(e) => onChange(q.type === "number" ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value)} />
  );
}

export const STATE: Record<StateKind, { icon: ReactNode; stamp?: "ok" | "warn" | "bad" }> = {
  closed: { icon: <LockSimple />, stamp: "warn" },
  soon: { icon: <Hourglass /> },
  ended: { icon: <CalendarX />, stamp: "warn" },
  members: { icon: <IdentificationCard /> },
  inactive: { icon: <IdentificationCard />, stamp: "warn" },
  answered: { icon: <SealCheck />, stamp: "ok" },
  empty: { icon: <ListDashes />, stamp: "warn" },
  // بلا ختمٍ كهرمانيّ: فعلُها «إعادة المحاولة» زرٌّ كحليٌّ مصمت، ولونان مشبعان في سطحٍ واحد مرفوضان (كخطأ الغرف `AdRoomError`: القطعةُ محايدة)
  error: { icon: <WarningCircle /> },
};


/* ─── الصفحة ─── */

type R = ReturnType<typeof useRespond>;

/** الشعارُ وحده في اللوح: يقول إنّه في أدِيب ويوصل إلى الموقع (لا رأسَ للموقع ولا تذييل) */
function Logo() {
  return (
    <Link href="/" className="ad-svr-logo" aria-label="نادي أدِيب، الرئيسية">
      {/* eslint-disable-next-line @next/next/no-img-element -- شعارٌ متّجه */}
      <img src="/brand/logo-horizontal-white.svg" alt="" />
    </Link>
  );
}

/**
 * **تقدّمُك** (أُعيد بناؤه، محمد ١٢-٠١: «مؤمنٌ بالفكرة والتنفيذُ سيّئ»): لا شريطَ نسبةٍ يقول عددًا وحده، بل **سطرُ الأسئلة نفسُها** بلغة المقياس
 * المتّصل: جزءٌ لكلّ سؤال، يمتلئ بقطعة اللوح حين يُجاب، فيُرى أيُّ سؤالٍ بقي لا كم بقي فقط؛ وبعد محاولة الإرسال الإلزاميُّ الناقصُ بالأحمر.
 * وكلُّ جزءٍ زرٌّ ينقل إلى سؤاله، وقبله العدد. **وموضعُه** (١٢-٠١): على الحاسوب أسفلَ اللوح نفسِه يملأ فراغه، وعلى الجوّال سطرٌ رفيعٌ يلازم أعلى الشاشة.
 */
function Progress({ r, questions }: { r: R; questions: PublicQuestion[] }) {
  const missing = new Set(r.missing.map((q) => q.id));
  return (
    <div className="ad-svr-prog">
      <p className="ad-svr-prog-head">
        {/* العددُ وحده: جملةُ الحال («بقي…»، «جاهزة…») في قسم الإرسال لا هنا، فلا تُقال مرّتين (١٢-٠١) */}
        <span>أجبت <b className="lat">{r.answered}</b> من <span className="lat">{r.total}</span></span>
      </p>
      <div className="ad-svr-trackbox">
      {/* عددُ الأسئلة وموضعُ كلّ مربّع متغيّران للتدرّج الواحد (`ad.css`) — يُكتبان على العنصر لا بخاصّة `style` */}
      <ol ref={(el) => { el?.style.setProperty("--n", String(questions.length)); }} className="ad-svr-track" aria-label="الأسئلة">
        {questions.map((q, i) => {
          const done = r.answers[q.id] !== undefined && !r.errors[q.id];
          const state = done ? "done" : r.tried && missing.has(q.id) ? "bad" : undefined;
          return (
            <li key={q.id}>
              <button ref={(el) => { el?.style.setProperty("--i", String(i)); }} type="button" data-state={state} aria-label={`السؤال ${i + 1}${done ? "، أجبت عنه" : q.required ? "، إلزاميّ" : ""}`}
                onClick={() => r.goTo(qAnchor(q.id), "center")} />
            </li>
          );
        })}
      </ol>
      </div>
    </div>
  );
}

/** الاستبيانُ نفسُه: العنوانُ ووصفُه وحقائقُه وترحيبُه */
function Intro({ survey, questions, done }: { survey: PublicSurvey; questions: PublicQuestion[]; done?: boolean }) {
  return (
    <>
      <h1 className="ad-svr-title">{survey.title}</h1>
      {survey.description ? <p className="ad-svr-say">{survey.description}</p> : null}
      {/* بعد الإرسال لا حقائق: «نحو 5 دقائق» وعددُ الأسئلة لمن لم يبدأ.
          (ورسالةُ الترحيب أُلغيت ٢٠٢٦-١٢-٠٢: كانت سطرًا ثانيًا تحت الوصف بشكله نفسه، فيُقرأ وصفًا مكرّرًا لا رسالة — محمد) */}
      {done ? null : (
        <>
          <ul className="ad-svr-facts">
            {/* رمزُ الحقيقة في زجاج اللوح (`.ad-pi-fic`) كحقائق لوح الفهرس — كان عاريًا على اللوح (لاحظه محمد ١٢-٠٢) */}
            {facts(survey, questions).map((f) => <li key={f.text}><span className="ad-pi-fic" aria-hidden>{f.icon}</span><span>{f.text}</span></li>)}
          </ul>
        </>
      )}
    </>
  );
}

/**
 * **كلُّ سؤالٍ يقول نوعَ إجابته** (محمد ٢٠٢٦-١٢-٠٢): حقلُ الكتابة يقوله بتسميته داخل البئر («إجابة قصيرة»، «التاريخ»)، وما لا حقلَ فيه
 * يقوله **بشارة الهويّة** المحايدة برمزها تحت السؤال ووصفه: الخيارُ الواحدُ والقائمةُ «اختر واحدًا»، والمتعدّدُ «اختر واحدًا أو أكثر»، و«نعم أو لا»،
 * والنجومُ والمقياسُ بمداهما. (محمد مجيبًا: «سؤال 2 ما أدري هل هو اختيار واحد أو أكثر… كلُّ سؤالٍ ليس فيه حقل».) وحدُّ الشارة يفصلها عن الوصف.
 * رُدّ: مربّعُ الرمز والفعلُ فوق الخيارات («مبالغٌ فيه»)، والنصُّ الخافتُ فوقها، والسطرُ في الرأس بلا رمزٍ وبرمز (يذوب في الوصف)، وتسميةُ حقل
 * الكتابة شارةً (البئرُ مربّعٌ بلا اسم)، والشارةُ على المتعدّد وحده ثمّ على الخيارات وحدها (لم يكفِ: كلُّ ما لا حقلَ فيه يُسأل عنه).
 */
function pickOf(q: PublicQuestion): { icon: ReactNode; label: string } | null {
  const max = q.scale?.max ?? (q.type === "rating_stars" ? 5 : 10);
  const min = q.type === "rating_stars" ? 1 : q.scale?.min ?? 1;
  if (q.rank) return { icon: <Ranking aria-hidden />, label: "رتّب من الأهمّ عندك" };
  if (q.consent) return { icon: <Handshake aria-hidden />, label: "اضغط للموافقة" };
  switch (q.type) {
    // الخيارُ الواحدُ الطويلُ قائمةٌ منسدلة (`asList`): حقلٌ يقول نوعَه بتسميته فلا شارة
    // الصورُ تُعدّ بالصورة لا بالخيار: «اختر صورة» و«اختر صورة أو أكثر» (محمد ٢٠٢٦-١٢-٠٢)
    case "single_choice": case "dropdown": return asList(q) ? null : { icon: <RadioButton aria-hidden />, label: q.images?.length ? "اختر صورة" : "اختر واحدًا" };
    case "multiple_choice": return { icon: <CheckSquare aria-hidden />, label: q.images?.length ? "اختر صورة أو أكثر" : "اختر واحدًا أو أكثر" };
    case "yes_no": return { icon: <ToggleLeft aria-hidden />, label: "نعم أو لا" };
    case "rating_stars": return { icon: <StarHalf aria-hidden />, label: q.items?.length ? `قيّم كلّ بند من ${min} إلى ${max}` : `قيّم من ${min} إلى ${max}` };
    case "linear_scale": return { icon: <SlidersHorizontal aria-hidden />, label: `اختر رقمًا من ${min} إلى ${max}` };
    default: return null;
  }
}

function Question({ q, i, r }: { q: PublicQuestion; i: number; r: R }) {
  const pick = pickOf(q);
  const err = r.tried ? r.errors[q.id] ?? null : null;
  const state = err ? "err" : r.answers[q.id] !== undefined && !r.errors[q.id] ? "done" : undefined;
  const hid = `pqh-${q.id}`;
  const value = r.answers[q.id];
  const set = (v: Parameters<R["answer"]>[2]) => r.answer(q, i, v);
  const reqNote = q.required && q.type === "multiple_choice" && !q.rank;
  const describedBy = [q.description ? `pqd-${q.id}` : null, pick ? `pqm-${q.id}` : null, reqNote ? `pqr-${q.id}` : null, err ? `pqe-${q.id}` : null].filter(Boolean).join(" ") || undefined;
  const a: GroupAria = { labelledBy: hid, describedBy, required: q.required, bad: !!err };
  return (
    <section id={qAnchor(q.id)} className="ad-sec ad-fsec ad-sv-q" data-stamp={err ? "bad" : undefined} data-state={state}>
      <header className="ad-sec-head">
        {/* **رقمُ السؤال ثابت** (محمد ٢٠٢٦-١٢-٠٢): كانت علامةُ ✓ تحلّ محلَّه حين يُجاب، فيضيع ترقيمُ الأسئلة («السؤال السابع») وما يربطه بشريط
            التقدّم، والشريطُ نفسُه يقول ما أُجيب */}
        <span className="ad-sec-ic ad-sv-n" aria-hidden><span className="lat">{i + 1}</span></span>
        <span className="ad-sec-t">
          <h2 id={hid}>{q.text}<FieldMark required={q.required} optional={!q.required} /></h2>
          {q.description ? <p id={`pqd-${q.id}`}>{q.description}</p> : null}
          {pick ? <span id={`pqm-${q.id}`} className="ad-sv-multi"><AdBadge icon={pick.icon}>{pick.label}</AdBadge></span> : null}
        </span>
      </header>
      <div className="ad-fsec-body">
        {q.rank ? <Rank q={q} value={value} onChange={set} a={a} />
          : q.consent ? <Consent q={q} value={value} onChange={set} a={a} />
          : q.images?.length ? <ImagePick q={q} value={value} onChange={set} a={a} />
          : asList(q) ? <Pick q={q} value={value} onChange={set} a={a} />
          : ONE_LINE.has(q.type) ? <Choices q={q} value={value} onChange={set} a={a} />
          : q.type === "yes_no" ? <YesNo value={value} onChange={set} a={a} />
          : q.items?.length ? <RateGroup q={q} value={value} onChange={set} a={a} />
          : SCALES.has(q.type) ? <Scale q={q} value={value} onChange={set} a={a} />
          : q.file ? <FileAnswer q={q} value={value} onChange={set} upload={r.upload} />
          : <Typed q={q} value={value} onChange={set} error={err} a={a} />}
      </div>
      {reqNote ? <span id={`pqr-${q.id}`} className="ad-sr">إلزامي</span> : null}
      {err ? <p id={`pqe-${q.id}`} className="ad-sv-err" role="alert">{err}</p> : null}
    </section>
  );
}

/**
 * **فاصل الأقسام** (اعتمده محمد ١٢-٠٢ من شكلين مبنيّين؛ معاينةُ جهاز التطوير وحدها حتى يُحفظ، `divider` في `lab.ts`): ليس سؤالًا، عنوانُ
 * قسمٍ يفتتح ما بعده («عنك»، «عن الفعاليّة») ووصفُه، وفوقه موضعُه («القسم 1 من 2»)، **لوحًا صغيرًا** من مادّة اللوح: اللوحُ مادّةُ ما يبدأ،
 * فيُقرأ أوّلَ قسمٍ جديد من النظرة. لا رقمَ له ولا يُعدّ في «أجبت». (رُفض: العنوانُ على أرض الصفحة بين الأقسام، يمرّ عليه النازلُ بسرعة.)
 */
function Part({ q, n, of }: { q: PublicQuestion; n: number; of: number }) {
  return (
    <header className="ad-plate ad-sv-part">
      <span className="ad-sv-part-k">القسم <span className="lat">{n}</span> من <span className="lat">{of}</span></span>
      <h2 className="ad-sv-part-t">{q.text}</h2>
      {q.description ? <p className="ad-sv-part-d">{q.description}</p> : null}
    </header>
  );
}

/**
 * **قسمُ الإرسال** (أُعيد بناؤه، محمد ١٢-٠١: «بقيت 5 أسئلة» و«جاهزة للإرسال» سطرٌ نصّيٌّ ضعيف فوق زرّ) — **القسمُ المختوم** من الهويّة
 * يقول حكمَ الإجابات: جاهزةٌ (أخضر)، أو بقي إلزاميّ (كهرمانيّ، وأحمر بعد محاولة الإرسال)، أو إجابةٌ بصيغةٍ خاطئة. **وكلُّ سؤالٍ بقي سطرٌ
 * باسمه** يُنقر فينقل إليه — فيُعرف ما بقي لا عددُه فقط. والزرُّ الكبيرُ تحت القسم لا فيه، ورسالةُ ما منع الإرسالَ فوقه.
 */
function Send({ r, questions }: { r: R; questions: PublicQuestion[] }) {
  const bad = r.tried && (r.missing.length > 0 || r.wrong > 0);
  const wrongQs = questions.filter((q) => r.errors[q.id] && r.answers[q.id] !== undefined);
  const head = r.ready
    ? { stamp: "ok" as const, icon: <SealCheck />, title: "إجاباتك جاهزة للإرسال" }
    : r.missing.length ? { stamp: bad ? "bad" as const : "warn" as const, icon: <WarningCircle />, title: leftWordNew(r.missing.length) }
    : r.wrong ? { stamp: bad ? "bad" as const : "warn" as const, icon: <WarningCircle />, title: r.wrong === 1 ? "إجابة تحتاج تصحيح" : `${r.wrong} إجابات تحتاج تصحيح` }
    : { stamp: undefined, icon: <ListChecks />, title: "الأسئلة كلها اختيارية" };
  const left = [...r.missing, ...wrongQs];
  return (
    <div id={END_ANCHOR} className="ad-svr-send">
      <AdSection stamp={head.stamp} icon={head.icon} title={head.title} sub={`أجبت ${r.answered} من ${r.total}`}>
        {left.map((q) => {
          const n = questions.indexOf(q) + 1;
          return (
            <AdLine key={q.id} icon={<span className="lat">{n}</span>} v={q.text} onClick={() => r.goTo(qAnchor(q.id), "center")}
              act={{ icon: <ArrowLeft />, text: "أجب", label: `انتقل إلى السؤال ${n}`, end: true }} />
          );
        })}
      </AdSection>
      {/* الزرُّ خارج القسم المختوم: كحليُّه بجانب ختمٍ كهرمانيّ أو أخضر لونان مشبعان في سطحٍ واحد (قاعدةُ الهويّة) */}
      {r.formError ? <AdNote tone="bad" title="لم تُرسل الإجابات">{r.formError}</AdNote> : null}
      <AdButton variant="fill" size="lg" icon={<PaperPlaneTilt />} busy={r.submitting} onClick={() => r.submit()}>أرسل إجاباتك</AdButton>
      {/* درعُ Turnstile تحت الزرّ: خفيٌّ ما لم يطلب تحقّقًا، والإرسالُ ينتظر رمزَه (المعاينةُ وجهازُ التطوير بلا درع: لا يُرسلان) */}
      {r.shield ? <div className="ad-sv-shield"><TurnstileWidget siteKey={r.shield.siteKey} onToken={r.shield.onToken} resetSignal={r.shield.reset} /></div> : null}
    </div>
  );
}

/** الإجابةُ نصًّا كما يقرؤها صاحبُها: الخياراتُ بتسمياتها، و«نعم / لا»، والتاريخُ والوقتُ بصيغة الموقع */
function answerText(q: PublicQuestion, v: AnswerValue | undefined): string | null {
  if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return null;
  if (q.items?.length && Array.isArray(v)) {
    const max = q.scale?.max ?? 5;
    return v.map((x) => { const [i, n] = x.split(":"); return `${q.items![Number(i)] ?? ""} ${n} من ${max}`; }).join("، ");
  }
  if (q.consent) return v === true ? q.choices[0]?.label ?? "أوافق" : null;
  // المرفقاتُ بأسمائها كما رفعها صاحبُها
  if (q.file) return (Array.isArray(v) ? v : [v]).map((x) => decodeFile(x)?.name ?? String(x)).join("، ");
  if (q.rank && Array.isArray(v)) return v.map((id, k) => `${k + 1}. ${q.choices.find((c) => c.id === id)?.label ?? ""}`).join("، ");
  const label = (id: string) => (id.startsWith(OTHER) ? `أخرى: ${id.slice(OTHER.length)}` : q.choices.find((c) => c.id === id)?.label ?? "");
  if (q.type === "yes_no") return v ? "نعم" : "لا";
  if (Array.isArray(v)) return v.map(label).filter(Boolean).join("، ");
  if (q.type === "single_choice" || q.type === "dropdown") return label(String(v)) || null;
  if (q.type === "date") return fmtDateOnly(String(v));
  if (q.type === "time") return fmtWallClock(String(v));
  if (q.type === "datetime") {
    const x = String(v);
    // المحفوظُ في القاعدة لحظةٌ بمنطقتها فيُقرأ بتوقيت الرياض، وما في الصفحة قبل الإرسال يومٌ وساعةٌ كما اختيرا
    if (/(Z|[+-]\d\d:?\d\d)$/.test(x)) return fmtStamp(x);
    const [d, t] = x.split("T");
    return `${fmtDateOnly(d)}، ${fmtWallClock(t)}`;
  }
  return String(v);
}

/** البنودُ نفسُها في النافذة والقسم: رقمُ السؤال على المربّع المصبوغ، والسؤالُ عنوانُه، والإجابةُ تحته، والنجومُ «الدرجات» */
function AnswersList({ questions, answers }: { questions: PublicQuestion[]; answers: Record<number, AnswerValue> }) {
  return (
    <ol className="ad-rate-vs">
      {questions.filter((q) => !q.divider).map((q, i) => {
        const v = answers[q.id];
        if (q.type === "rating_stars" && typeof v === "number") {
          const max = q.scale?.max ?? 5;
          return (
            <li key={q.id} className="ad-rate-v">
              <span className="ad-rate-say-ic" aria-hidden><span className="lat">{i + 1}</span></span>
              <span className="ad-rate-qt"><b>{q.text}</b></span>
              <AdStepsBar steps={{ now: v, max, label: `${v} من ${max}` }} />
            </li>
          );
        }
        const said = answerText(q, v);
        return (
          <li key={q.id} className="ad-rate-v ad-rate-say" data-empty={said ? undefined : ""}>
            <span className="ad-rate-say-ic" aria-hidden><span className="lat">{i + 1}</span></span>
            <span className="ad-rate-qt"><b>{q.text}</b><span className="ad-rate-say-a">{said ?? "لم تُجب"}</span></span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * **«إجاباتك»** (محمد ١٢-٠٢): ما أرسلتَه **يُقرأ لا يُلمس**، قسمًا في الصفحة تحت قسم الحال لا خلف زرّ — الصفحةُ ليس فيها غيرُ قسمٍ واحد،
 * فالنافذةُ (قطعةُ «عرض ما أرسلتَه» في تقييم القيادات، حيث الغرفةُ فيها أوراقٌ كثيرة) نقرةٌ زائدة وفراغٌ يبقى فراغًا. ورُدّت هنا.
 * يظهر بعد الإرسال، وفي «سبق أن شاركت» لصاحب حسابٍ في استبيانٍ غير مجهول.
 */
function MyAnswersSection({ questions, answers }: { questions: PublicQuestion[]; answers: Record<number, AnswerValue> }) {
  return (
    <AdSection icon={<ListChecks />} title="إجاباتك" sub="كما أرسلتَها">
      <div className="ad-svr-mine"><AnswersList questions={questions} answers={answers} /></div>
    </AdSection>
  );
}


/**
 * **«وصلت إجابتك»** (١٢-٠٢): بلا «موقع أدِيب» (سطرٌ وحده يُقرأ طردًا، والشعارُ في اللوح يوصل إلى الموقع). فعلُها الوحيد «إجابةٌ أخرى» حين
 * يسمح الاستبيان؛ وإلّا فهي تنبيهٌ لا قسم (قاعدةُ الهويّة: ما لا فعلَ فيه تنبيه).
 */
function Done({ survey, r, questions }: { survey: PublicSurvey; r: R; questions: PublicQuestion[] }) {
  const thanks = survey.thankYou ?? "شكرًا لمشاركتك.";
  const sent = r.answered > 0;
  return (
    <div id="sv-done" tabIndex={-1} className="ad-svr-end">
      {survey.allowMultiple ? (
        <AdSection stamp="ok" icon={<SealCheck />} title="وصلت إجابتك" sub={thanks}>
          {survey.allowMultiple ? (
            <AdLine icon={<ArrowCounterClockwise />} v="إجابة أخرى" sub="يبدأ الاستبيان لك من جديد" onClick={r.again}
              act={{ icon: <ArrowCounterClockwise />, text: "ابدأ", label: "ابدأ إجابة أخرى" }} />
          ) : null}
        </AdSection>
      ) : <AdNote tone="ok" title="وصلت إجابتك">{thanks}</AdNote>}
      {sent ? <MyAnswersSection questions={questions} answers={r.answers} /> : null}
    </div>
  );
}

/**
 * **الدمج** (محمد ١٢-٠١): قطعٌ واحدةٌ بترتيبين. على الحاسوب اللوحُ عمودٌ ثابتٌ في جهة البدء وتقدّمُك أسفلَه، وعلى الجوّال يعلو الصفحةَ،
 * والتقدّمُ شريطٌ ملتصقٌ بأعلى الشاشة (`ad.css`).
 */
export function SurveyRoom({ survey, questions: all, tag, done, preview = false }: {
  survey: PublicSurvey; questions: PublicQuestion[];
  /** وسمُ المعاينة في جهاز التطوير وحده (يقول ما هذه الصفحة) */
  tag?: string;
  /** «وصلت إجابتك» مباشرةً (معاينةُ جهاز التطوير وحده) */
  done?: boolean;
  /** المعاينةُ (محرّرُ الاستبيان ومنضدتُه، وجهازُ التطوير) تفرض التحقّقَ كالحقيقيّة ولا ترسل ولا تحفظ مسوّدة */
  preview?: boolean;
}) {
  // الفواصلُ ليست أسئلة: الأسئلةُ وحدها تُرقَّم وتُعدّ وتُرسل
  const questions = all.filter((q) => !q.divider);
  const at = new Map(questions.map((q, i) => [q.id, i]));
  const parts = all.filter((q) => q.divider);
  const r = useRespond(survey, questions, preview, done);
  const onKey = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter" || e.defaultPrevented || e.nativeEvent.isComposing) return;
    if (!(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    r.submit();
  };
  const tagEl = tag ? <p className="ad-sv-tag" role="note">{tag}</p> : null;
  const form = (children: ReactNode) => (
    <form className="ad-svr-form" noValidate onKeyDown={onKey} onSubmit={(e) => { e.preventDefault(); r.submit(); }}>{children}</form>
  );
  return (
      <div className="ad-svr ad-svr-m" data-end={r.done ? "" : undefined}>
        {tagEl}
        <aside className="ad-svr-side">
          <div className="ad-plate ad-svr-plate">
            <Logo />
            <Intro survey={survey} questions={questions} done={!!r.done} />
            {/* تقدّمُك على الحاسوب في أسفل اللوح (وعلى الجوّال شريطٌ ملتصقٌ أعلى الشاشة: `ad-svr-stick`) */}
            {r.done || !survey.showProgress ? null : <div className="ad-svr-onplate"><Progress r={r} questions={questions} /></div>}
          </div>
        </aside>
        <main className="ad-svr-main">
          {/* **شريطُ التقدّم الملتصق** (الجوّال، قطعةٌ للاستبيانات، محمد ١٢-٠١): أعلى الشاشة لا أسفلها — معلومةٌ تطمئن لا فعل؛ الأسفلُ
              مكانُ الإجابة القادمة، وزرُّ «أرسل» الطافي قد يُضغط ظنًّا أنّه «التالي». والإرسالُ في قسمه وحده */}
          {/* وإعدادُ الاستبيان «إظهار شريط التقدّم» يُحترم هنا وفي اللوح: من أطفأه لا يرى التقدّمَ في أيّ موضع */}
          {r.done || !survey.showProgress ? null : <div className="ad-svr-stick"><Progress r={r} questions={questions} /></div>}
          {r.done ? <Done survey={survey} r={r} questions={questions} /> : form(<>{all.map((q) => (q.divider
            ? <Part key={q.id} q={q} n={parts.indexOf(q) + 1} of={parts.length} />
            : <Question key={q.id} q={q} i={at.get(q.id) ?? 0} r={r} />))}<Send r={r} questions={questions} /></>)}
        </main>
      </div>
  );
}

/**
 * `preview`: المعاينةُ (محرّرُ الاستبيان ومنضدتُه، وجهازُ التطوير) تفرض التحقّقَ كالحقيقيّة ولا ترسل ولا تحفظ مسوّدة.
 * `done`: «وصلت إجابتك» مباشرةً (معاينةُ جهاز التطوير وحده).
 */

/** **«أضفه إلى تقويمك»** (١٢-٠٢): ملفُّ تقويمٍ بموعد البدء ورابطِ الاستبيان وتنبيهٍ عنده — يفتحه الجوّالُ في تقويمه؛ لا حسابَ ولا إشعارَ ولا يُحفظ عنه شيء */
function addToCalendar(at: string, title: string) {
  const d = new Date(at);
  const f = (x: Date) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (x: string) => x.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const url = window.location.origin + window.location.pathname;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Adeeb Club//Survey//AR", "BEGIN:VEVENT",
    `UID:${f(d)}-${Math.random().toString(36).slice(2)}@adeeb.club`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(d)}`, `DTEND:${f(new Date(d.getTime() + 15 * 60000))}`,
    `SUMMARY:${esc(`استبيان أدِيب: ${title}`)}`, `DESCRIPTION:${esc(`بدأ استقبال الإجابات: ${url}`)}`, `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", `DESCRIPTION:${esc(title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = "adeeb-survey.ics";
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/**
 * **شاشاتُ الحال في هيئة «الدمج»** (١٢-٠٢): اللوحُ نفسُه (الشعارُ وعنوانُ الاستبيان ووصفُه، أو «استبيانات أدِيب» إن لم يُقرأ). والحالُ:
 * **قسمٌ مختومٌ بزرّه الكبير** حين يكون لها فعل (الدخول، إعادة المحاولة، «أضفه إلى تقويمك»)، **وتنبيهٌ بلون معناه** حين لا فعلَ لها.
 * سقط «موقع أدِيب» من كلّها (الشعارُ يوصل إليه)، و«انضمّ إلى أدِيب» من «لست عضوًا» (من ينضمّ متطوّعٌ، والعضويّةُ تُهدى، فلن يُفتح له).
 */
export function SurveyStateRoom({ kind, title, text, action, survey, tag, remindAt, mine }: {
  kind: StateKind; title: string; text: string; action?: { href: string; label: string };
  survey?: { title: string; description: string | null } | null; tag?: string; remindAt?: string;
  /** «سبق أن شاركت» لصاحب حسابٍ في استبيانٍ غير مجهول: إجاباتُه المحفوظة، يقرؤها هو وحده (`page.tsx`) */
  mine?: { questions: PublicQuestion[]; answers: Record<number, AnswerValue> };
}) {
  const st = STATE[kind];
  const act = action ? <AdButton variant="fill" size="lg" icon={<SignIn />} href={action.href}>ادخل من {action.label}</AdButton>
    : kind === "error" ? <AdButton variant="fill" size="lg" icon={<ArrowClockwise />} onClick={() => window.location.reload()}>إعادة المحاولة</AdButton>
    : kind === "soon" && remindAt ? <AdButton variant="fill" size="lg" icon={<CalendarPlus />} onClick={() => addToCalendar(remindAt, survey?.title ?? "استبيان")}>أضفه إلى تقويمك</AdButton>
    : null;
  return (
    <div className="ad-svr ad-svr-m" data-end="">
      {tag ? <p className="ad-sv-tag" role="note">{tag}</p> : null}
      <aside className="ad-svr-side">
        <div className="ad-plate ad-svr-plate">
          <Logo />
          <h1 className="ad-svr-title">{survey?.title ?? "استبيانات أدِيب"}</h1>
          {survey?.description ? <p className="ad-svr-say">{survey.description}</p> : null}
        </div>
      </aside>
      <main className="ad-svr-main">
        {act ? (
          <AdSection stamp={st.stamp} icon={st.icon} title={title} sub={text || undefined} media={<div className="ad-sv-send">{act}</div>} />
        ) : <AdNote tone={st.stamp ?? "info"} title={title}>{text}</AdNote>}
        {mine ? <MyAnswersSection questions={mine.questions} answers={mine.answers} /> : null}
      </main>
    </div>
  );
}
