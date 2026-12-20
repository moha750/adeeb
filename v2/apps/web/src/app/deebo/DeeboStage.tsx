"use client";

/**
 * **غرفةُ ديبو — البناءُ الثالث** (١١-٢٤، بعد أن قال محمد في الثاني: «ضعيفٌ بصريًّا، جدًّا جدًّا»؛ تشخيصُه في
 * `claude/deebo-page-handoff.md`: ورقةٌ بيضاءُ بخطٍّ صغيرٍ وفراغٍ كبير، وكلُّ شيءٍ بوزنٍ واحد، وعالمُ ديبو غائب).
 *
 * **الصورةُ قبل القطع**، ومادّتا الهويّة كلٌّ في موضعه:
 * 1. **اللوحُ** («كالشريط»، ما أعجبه): عمودُ البوّابة الجانبيُّ بتدرّجه ونقشه وشبكته، فيه **ديبو حيًّا** على خيطٍ يتّكئ عليه وفوق رأسه
 *    فقاعتُه الصغيرة بحاله، ثمّ اسمُه، ثمّ «محادثة جديدة»، ثمّ محادثاتُك سطورًا كبنود الشريط.
 * 2. **الورقةُ** على الأرض (لا ورقةٌ حول المحادثة: «صفحةٌ داخل صفحة» مردودة). **وكلامُ ديبو «الورقةُ المضاءة»** (مادّةُ `AdNote` المعتمدة):
 *    ورقةٌ بيضاءُ بحافّةٍ مضيئة، ووهجٌ كحليٌّ ينبعث من ركنها الذي في جهة ديبو. وكلامُك ورقةٌ مصبوغةٌ في الجهة الأخرى.
 *    (رُدّت فقاعةُ اللوح المصمت: هي فقاعاتُ «المجلس» المردود.)
 *
 * **ديبو الحيُّ واحدٌ في الشاشة** («ولا وجهٌ مرّتين»): على الحاسوب في اللوح وحده، والكلامُ بلا وجهٍ يتكرّر فوقه. وعلى الجوّال (لا لوحَ
 * جانبيًّا) **قطعةٌ من اللوح في رأس المحادثة** فيها ديبو حيًّا وتحيّتُه، بمقاسٍ ثابت، تتمرّر مع الحوار أوّلَ ما فيه — لا رأسٌ ثابتٌ بوجهٍ
 * واسمٍ وحال («المجلس»)، ولا ديبو يكبر ثمّ يصغر («الوجه أوّلًا»)، ولا غرفةٌ كلُّها لوح («المسرح»). واللوحُ الكاملُ يصعد من القاع للجميع.
 *
 * وهو عرضٌ محضٌ لا يعرف الشبكة: الوصلُ في `new/DeeboRoom.tsx` (وبعد الاعتماد في `DeeboChat`)، والمعاينةُ بحوارٍ مكتوب.
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarBlank, ChatCircleText, ChatsCircle, Copy, House, IdentificationCard, PaperPlaneRight, SignIn, Stop, UserPlus } from "@phosphor-icons/react";
import { FieldCount, overBy, overMessage } from "@adeeb/design-system";
import { ArrowDown, Check, Plus, Question, Trash, X } from "@/app/_components/glyphs";
import { clubDayKey, daysBetweenKeys } from "@/lib/dates";
import { AdButton, AdConfirm, AdNote } from "@/app/_ad/primitives";
import type { Greeting } from "@/lib/deebo/greeting";
import { moodFor } from "@/lib/deebo/mood";
import type { ConversationRow } from "./actions";
import type { ShownTurn } from "./cards";
import { DeeboCards } from "./DeeboCards";
import { DeeboText, plainText } from "./DeeboText";

export type DeeboStageProps = {
  turns: ShownTurn[];
  greeting: Greeting;
  busy: boolean;
  /** سؤالٌ ينتظر رمزَ الدرع (الزائرُ بلا حساب في أوّل لحظة) */
  waiting?: boolean;
  error: string | null;
  draft: string;
  onDraft: (v: string) => void;
  onSend: (text: string) => void;
  onStop: () => void;
  onReset: () => void;
  shield?: ReactNode;
  conversations?: ConversationRow[] | null;
  openId?: string | null;
  onOpenConversation?: (id: string) => void;
  onDeleteConversation?: (id: string) => Promise<{ ok: boolean; message: string }>;
  onOpenDrawer?: () => void;
  questions?: readonly string[];
  unknownAnswer?: string;
  /** ⚠️ وسمُ المعاينة أعلى المحادثة (جهازُ التطوير وحده) */
  label?: string | null;
  /** ⚠️ الاتّجاهان للعرض على محمد: `full` بملء الشاشة، و`site` تحت رأس الموقع */
  shell?: "full" | "site";
  /** مسارُ الغرفة: إليه يعود «ادخل» بعد الدخول */
  here?: string;
};

const NOTE = "ديبو شخصية ذكية، تم تطويرها وتدريبها بالكامل في نادي أدِيب.";
/** بكسلٌ فارغ: مصدرُ الشعار على الحاسوب حيث لا يُرسم شريطُ الجوّال */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const MAX = 600;
const AT_END = 96;

/* ── وجهُ ديبو ──
   كبيرًا (اللوح، ورأسُ المحادثة في الجوّال) من مجموعة البطل (1024px): ووجوهٌ ليست فيها (`explaining`، ووجوهُ التحيّة) تُعرض بأقرب وجهٍ
   منها معنًى، لأنّ 384px تبهت بعرض 290 على الشاشة المضاعفة، وخامُ الرسوم ليس في المستودع ليُولَّد منه (`scripts/deebo-art.mjs`).
   **ولا يُرسم إلّا الوجهُ الظاهر**: الوجوهُ المحتملةُ تُطلب حين يقترب الزائرُ من السؤال (يضع مؤشّره في المُنشئ)، لا مع أوّل الصفحة. */
const HERO = new Set([
  "waving", "good-morning", "listening-carefully", "meditating", "thinking", "waiting", "sorry",
  "unsure", "celebrating", "welcome", "writing", "congratulations", "idea", "thumbs-up",
]);
/**
 * أقربُ وجهٍ من مجموعة البطل لما ليس فيها، **وأحيدُه حيث لا مقابل**: الشارحُ (وجهُ كلّ جوابٍ عاديّ) بكفّيه المبسوطتين في «الترحيب»
 * (لا «الفكرة»: مصباحٌ ملازمٌ يُقرأ «عندي فكرة»)، والمبتهجُ بإبهامه، والناعسُ والمتعبُ ومساءُ الخير بالتلويح (لا بالتأمّل: إغماضٌ بمعنًى آخر).
 */
const NEAREST: Record<string, string> = {
  explaining: "welcome", happy: "thumbs-up", surprised: "good-morning", grateful: "welcome",
  sleepy: "waving", tired: "waving", "good-night": "waving", chatting: "waving",
};
const heroSrc = (face: string) => `/deebo/hero/${HERO.has(face) ? face : NEAREST[face] ?? "waving"}.webp`;
const NEXT_FACES = ["listening-carefully", "thinking", "writing", "welcome"];
let warmed = false;
function warmFaces() {
  if (warmed || typeof window === "undefined") return;
  warmed = true;
  for (const f of NEXT_FACES) { const i = new Image(); i.src = heroSrc(f); }
}

/** حالُ ديبو تُقرأ من الغرفة لا قرعة: وجهُه، وما يقوله فوق رأسه في اللوح (أو لا شيء) */
type Live = { face: string; say: string | null };
function liveOf(turns: ShownTurn[], greeting: Greeting, typing: boolean, busy: boolean, waiting: boolean, error: string | null, unknownAnswer?: string): Live {
  const last = turns[turns.length - 1];
  if (error) return { face: "sorry", say: "تعثّرت، جرّب مرة ثانية" };
  if (waiting) return { face: "waiting", say: "لحظة…" };
  if (busy && last?.role === "assistant" && !last.content) return { face: "thinking", say: "يفكّر…" };
  if (busy) return { face: "writing", say: "يكتب لك…" };
  if (typing) return { face: "listening-carefully", say: "يسمعك…" };
  if (last?.role === "assistant") {
    const m = moodFor(last.content, false, unknownAnswer);
    return { face: m, say: m === "sorry" ? "ما لقيت جواب" : null };
  }
  return { face: greeting.mood, say: null };
}

/** رمزُ سؤال البداية من كلماته — والأسئلةُ من اللوحة (`deebo_persona`)، فما لا يُعرف يأخذ فقاعةَ الكلام */
function askIcon(q: string): ReactNode {
  if (/فعالي|برنامج|ورش|أمسي/.test(q)) return <CalendarBlank />;
  if (/عضوي/.test(q)) return <IdentificationCard />;
  if (/أنضم|انضم|تطو/.test(q)) return <UserPlus />;
  if (/^\s*(ما|وش|ايش|إيش|من)\s/.test(q)) return <Question />;
  return <ChatCircleText />;
}

const ORDER = ["اليوم", "أمس", "آخر سبعة أيّام", "هذا الشهر", "أقدم"];
function groupByDay(rows: ConversationRow[], todayKey: string): Array<[string, ConversationRow[]]> {
  const buckets = new Map<string, ConversationRow[]>();
  for (const r of rows) {
    const days = todayKey ? daysBetweenKeys(clubDayKey(r.lastAt), todayKey) : 99;
    const label = days <= 0 ? "اليوم" : days === 1 ? "أمس" : days <= 7 ? "آخر سبعة أيّام" : days <= 31 ? "هذا الشهر" : "أقدم";
    buckets.set(label, [...(buckets.get(label) ?? []), r]);
  }
  return ORDER.filter((l) => buckets.has(l)).map((l) => [l, buckets.get(l)!]);
}

/** **ديبو** — الوجهُ الظاهرُ وحده من مجموعة البطل، يأتي بحركته حين يتبدّل */
function Figure({ live }: { live: Live }) {
  return (
    <>
      <span className="ad-dbo-say-slot" aria-live="polite">
        {live.say ? <span key={live.say} className="ad-dbo-say">{live.say}</span> : null}
      </span>
      <span className="ad-dbo-fig">
        {/* eslint-disable-next-line @next/next/no-img-element -- رسمٌ شفّافٌ يتبدّل بالحال */}
        <img key={live.face} className="ad-dbo-fig-img" src={heroSrc(live.face)} alt="" aria-hidden />
      </span>
    </>
  );
}

/** «انسخ» تحت الجواب — زرٌّ صغيرٌ باسمه، ينسخ الكلامَ بلا رموز التنسيق، ويقول «نُسخ» لحظةً */
function CopyAnswer({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="ad-dbo-act" data-done={done || undefined}
      onClick={() => navigator.clipboard?.writeText(plainText(text)).then(() => { setDone(true); window.setTimeout(() => setDone(false), 1800); }, () => {})}>
      {done ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span>{done ? "نُسخ" : "انسخ"}</span>
    </button>
  );
}

type PlateProps = {
  live: Live;
  /** بدأت محادثة؟ فـ«محادثة جديدة» لا تظهر في غرفةٍ فارغة */
  started: boolean;
  stage: boolean;
  full: boolean;
  signedIn: boolean;
  here: string;
  groups: Array<[string, ConversationRow[]]>;
  openId: string | null;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete?: (row: ConversationRow) => void;
  onClose?: () => void;
};

/** **ما في اللوح** — يُرسم في العمود الجانبيّ، وفي اللوح الصاعد على الجوّال (بلا مسرح: ديبو الحيُّ في رأس المحادثة) */
function PlateBody({ live, started, stage, full, signedIn, here, groups, openId, onNew, onOpen, onDelete, onClose }: PlateProps) {
  return (
    <>
      {full && stage ? (
        <Link href="/" className="ad-dbo-logo" aria-label="نادي أدِيب، الرئيسية">
          {/* eslint-disable-next-line @next/next/no-img-element -- شعارٌ متّجه */}
          <img src="/brand/logo-horizontal-white.svg" alt="" />
        </Link>
      ) : null}
      {stage ? (
        <>
          <div className="ad-dbo-stage"><Figure live={live} /></div>
          <div className="ad-dbo-id">
            <b>ديبو</b>
            <span>مساعد نادي أدِيب</span>
          </div>
        </>
      ) : (
        <h2 className="ad-dbo-sheet-t">محادثاتي</h2>
      )}
      {started ? (
        <div className="ad-dbo-new">
          <AdButton variant="inverse" icon={<Plus />} onClick={() => { onNew(); onClose?.(); }}>محادثة جديدة</AdButton>
        </div>
      ) : null}
      {signedIn ? (
        groups.length ? (
          <nav className="ad-dbo-lines" aria-label="محادثاتي">
            {groups.map(([when, list]) => (
              <div key={when} className="ad-dbo-group">
                <p className="ad-dbo-when">{when}</p>
                <ul>
                  {list.map((c) => {
                    const title = c.title || "محادثة";
                    const on = c.id === openId;
                    return (
                      <li key={c.id} className="ad-dbo-line" data-on={on || undefined}>
                        <button type="button" className="ad-dbo-line-open" aria-current={on || undefined}
                          onClick={() => { onOpen(c.id); onClose?.(); }}>
                          <ChatCircleText aria-hidden /><span>{title}</span>
                        </button>
                        {/* الحذفُ فعلٌ باسمه على المحادثة المفتوحة (لا رمزٌ وحده يظهر بالمرور): تفتحها فتراها، ثمّ تحذفها */}
                        {on && onDelete ? (
                          <button type="button" className="ad-dbo-line-x" onClick={() => onDelete(c)}>
                            <Trash aria-hidden /><span>احذف</span>
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        ) : null
      ) : (
        <div className="ad-dbo-in">
          <AdButton variant="inverse-quiet" icon={<SignIn />} href={`/login?next=${encodeURIComponent(here)}`}>ادخل وتنحفظ محادثاتك</AdButton>
        </div>
      )}
      {full ? (
        <Link href="/" className="ad-dbo-foot">
          <span className="ad-dbo-foot-ic" aria-hidden><House /></span>
          <span>العودة إلى الموقع</span>
        </Link>
      ) : null}
    </>
  );
}

export function DeeboStage({
  turns, greeting, busy, waiting = false, error, draft, onDraft, onSend, onStop, onReset, shield,
  conversations = null, openId = null, onOpenConversation, onDeleteConversation, onOpenDrawer, questions = [], unknownAnswer, label = null,
  shell = "full", here = "/deebo",
}: DeeboStageProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [typing, setTyping] = useState(false);
  /* اليومُ بتوقيت الرياض من أوّل رسم (`clubDayKey`)، فلا تظهر المحادثاتُ كلُّها لحظةً تحت «أقدم» ثمّ تُرتَّب */
  const [todayKey] = useState(() => clubDayKey(new Date().toISOString()));
  const headRef = useRef<HTMLDivElement>(null);
  /** رأسُ المحادثة (الجوّال) في الشاشة؟ فلا يُرسم ختمُ ديبو على آخر جواب، ولا يُرى وجهان معًا */
  const [headSeen, setHeadSeen] = useState(true);
  const [doomed, setDoomed] = useState<ConversationRow | null>(null);
  const [dropped, setDropped] = useState<string | null>(null);
  /** التحيّةُ تبقى رأسَ المحادثة التي بدأت منها في هذه الجلسة، ولا تُلصق فوق محادثةٍ محفوظةٍ تُفتح */
  const [greeted, setGreeted] = useState(false);
  /* **ما يظهر بحركته هو الجديدُ وحده**: محادثةٌ محفوظةٌ تُفتح (أو المعاينة) تأتي كاملةً بلا ظهورٍ متتابعٍ لكلّ أدوارها. فيُحفظ عددُ
     الأدوار لحظةَ تُفتح محادثة، وما زاد عليه يدخل بحركته. (حالةٌ مشتقّةٌ في الرسم، لا أثرٌ يضبطها بعده.) */
  const [seen, setSeen] = useState({ id: openId, base: turns.length });
  if (seen.id !== openId || turns.length < seen.base) setSeen({ id: openId, base: turns.length });
  const started = turns.length > 0;
  const signedIn = conversations !== null;
  const full = shell === "full";
  const live = liveOf(turns, greeting, typing && !!draft.trim(), busy, waiting, error, unknownAnswer);
  const over = overBy(draft, MAX);
  const showHello = !started || greeted;
  let lastDeebo = -1;
  for (let i = turns.length - 1; i >= 0; i--) if (turns[i].role === "assistant") { lastDeebo = i; break; }

  useEffect(() => {
    const head = headRef.current, root = scrollRef.current;
    if (!head || !root || typeof IntersectionObserver === "undefined") return;
    // يغيب الختمُ حتى يخرج الرأسُ كلُّه (`threshold: 0`): لو ظهر وفي الشاشة بقيّةٌ من ديبو الرأس لرُئي وجهان معًا
    const io = new IntersectionObserver(([e]) => setHeadSeen(e.isIntersecting), { root, threshold: 0 });
    io.observe(head);
    return () => io.disconnect();
  }, []);

  const toEnd = useCallback((behavior: ScrollBehavior) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);
  /* **المتابعةُ قفزٌ لا انزلاق** (المراجعة ١١-٢٤): كلُّ حزمةٍ من البثّ كانت تبدأ انزلاقًا، والبطاقاتُ تضيف طولًا دفعةً واحدة، فيُقاس
     «في الآخر» والانزلاقُ لم يبلغه فتقف المتابعةُ في منتصف الجواب. فالقفزُ للبثّ وللفتح، والانزلاقُ لزرّ «آخر الكلام» وحده. */
  useEffect(() => {
    if (atEnd) toEnd("auto");
  }, [turns, atEnd, toEnd]);
  const onScroll = () => {
    const el = scrollRef.current;
    if (el) setAtEnd(el.scrollHeight - el.scrollTop - el.clientHeight < AT_END);
  };
  const ask = (q: string) => {
    if (!q || busy || over) return;
    if (!started) setGreeted(true);
    setDropped(null);
    onSend(q);
    setAtEnd(true);
  };
  const submit = () => {
    const q = draft.trim();
    if (!q || busy || over) return;
    ask(q);
    onDraft("");
    taRef.current?.focus();
  };
  const fresh = () => { onReset(); onDraft(""); setGreeted(false); setDropped(null); setAtEnd(true); };
  const openSheet = () => { onOpenDrawer?.(); sheetRef.current?.showModal(); };
  const closeSheet = () => sheetRef.current?.close();
  const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const groups = signedIn && conversations?.length ? groupByDay(conversations, todayKey) : [];
  const plate: Omit<PlateProps, "stage" | "onClose"> = {
    live, started, full, signedIn, here, groups, openId, onNew: fresh,
    onOpen: (id) => { setGreeted(false); setDropped(null); setAtEnd(true); onOpenConversation?.(id); },
    onDelete: onDeleteConversation ? (row) => { closeSheet(); setDropped(null); setDoomed(row); } : undefined,
  };

  return (
    <div className="ad-dbo-room" data-shell={shell} data-started={started || undefined}>
      {/* ── اللوح: ديبو حيًّا، ثمّ «محادثة جديدة»، ثمّ محادثاتُك ── */}
      <aside className="ad-plate ad-dbo-plate" aria-label="ديبو">
        <PlateBody {...plate} stage />
      </aside>

      <main className="ad-dbo-talk">
        <h1 className="ad-sr">ديبو، مساعد نادي أدِيب</h1>
        {/* الجوّال: شريطُ أدواتٍ على الأرض — لا رأسَ محادثةٍ بوجهٍ واسمٍ وحال */}
        <div className="ad-dbo-tools">
          {full ? (
            <Link href="/" className="ad-dbo-tools-logo" aria-label="نادي أدِيب، الرئيسية">
              {/* الشعارُ بلونه في الفاتح وأبيضَ في الداكن. و`<picture>` يعطي الحاسوبَ (حيث لا يُرسم الشريط) بكسلًا فارغًا فلا يُطلب الملفّ */}
              <picture data-on="light">
                <source media="(min-width: 48rem)" srcSet={BLANK} />
                <img src="/brand/logo-horizontal.svg" alt="" loading="lazy" />
              </picture>
              <picture data-on="dark">
                <source media="(min-width: 48rem)" srcSet={BLANK} />
                <img src="/brand/logo-horizontal-white.svg" alt="" loading="lazy" />
              </picture>
            </Link>
          ) : null}
          <span className="ad-dbo-tools-acts">
            {started ? <AdButton variant="line" size="sm" icon={<Plus />} onClick={fresh}>محادثة جديدة</AdButton> : null}
            {/* صاحبُ الحساب يفتح لوحَه بمحادثاته، ومن لا حسابَ له يدخل مباشرةً — لا «قائمةٌ» ثانيةٌ تشبه قائمةَ الموقع */}
            {signedIn
              ? <AdButton variant="line" size="sm" icon={<ChatsCircle />} onClick={openSheet}>محادثاتي</AdButton>
              : <AdButton variant="line" size="sm" icon={<SignIn />} href={`/login?next=${encodeURIComponent(here)}`}>{full ? "ادخل" : "ادخل وتنحفظ محادثاتك"}</AdButton>}
          </span>
        </div>

        <div className="ad-dbo-scroll" ref={scrollRef} onScroll={onScroll}>
          <div className="ad-dbo-col">
            {label ? <p className="ad-dbo-tag">{label}</p> : null}
            {/* الجوّال: قطعةٌ من اللوح في رأس المحادثة — ديبو حيًّا وتحيّتُه بمقاسٍ ثابت، تتمرّر مع الحوار ولا تلتصق ولا تصغر.
                وهي والتحيّةُ خارج قائمة الأدوار: قارئُ الشاشة لا يعدّهما رسالتين */}
            <div className="ad-plate ad-dbo-head" ref={headRef}>
              <span className="ad-dbo-head-fig"><Figure live={live} /></span>
              <p className="ad-dbo-hi">{greeting.text}</p>
            </div>
            {/* الحاسوب: التحيّةُ أوّلُ كلامه، وديبو الذي يقولها في اللوح بجانبها */}
            {showHello ? (
              <div className="ad-dbo-a" data-hello>
                <div className="ad-dbo-bub"><p className="ad-dbo-hi">{greeting.text}</p></div>
              </div>
            ) : null}
            <ol className="ad-dbo-thread">
              {turns.map((t, i) => t.role === "user" ? (
                <li key={i} className="ad-dbo-q" data-in={i >= seen.base || undefined}><p>{t.content}</p></li>
              ) : (
                <li key={i} className="ad-dbo-a" data-in={i >= seen.base || undefined}>
                  {/* الجوّال: آخرُ جوابٍ يحمل وجهَ ديبو الحيَّ ختمًا صغيرًا ما دام رأسُ المحادثة خارج الشاشة — ينتقل مع آخر جواب ولا يبقى على ما قبله */}
                  {i === lastDeebo ? (
                    <span className="ad-dbo-stamp" data-off={headSeen || undefined} aria-hidden>
                      {/* eslint-disable-next-line @next/next/no-img-element -- الوجهُ الحيّ */}
                      <img key={live.face} src={heroSrc(live.face)} alt="" />
                    </span>
                  ) : null}
                  <div className="ad-dbo-bub">
                    {t.content ? <DeeboText text={t.content} /> : t.streaming ? (
                      <span className="ad-dbo-dots" role="status" aria-label="ديبو يكتب"><i /><i /><i /></span>
                    ) : null}
                  </div>
                  {!t.streaming && t.cards?.length ? <DeeboCards cards={t.cards} /> : null}
                  {!t.streaming && t.content ? <div className="ad-dbo-acts"><CopyAnswer text={t.content} /></div> : null}
                </li>
              ))}
            </ol>
            {!started && questions.length ? (
              <ul className="ad-dbo-asks" aria-label="أسئلة تبدأ بها">
                {questions.map((q) => (
                  <li key={q}>
                    <button type="button" className="ad-dbo-ask" onClick={() => ask(q)}>
                      <span className="ad-sec-ic" aria-hidden>{askIcon(q)}</span>
                      <span>{q}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>

        <div className="ad-dbo-dock">
          <div className="ad-dbo-col">
            {/* ما تعثّر يُقال فوق المُنشئ حيث العين، لا أعلى المحادثة */}
            {error ? <AdNote tone="bad" title="تعذّر الجواب">{error}</AdNote> : null}
            {dropped ? <AdNote tone="bad" title="ما انحذفت المحادثة">{dropped}</AdNote> : null}
            <div className="ad-dbo-comp" data-val={draft + "\n"} data-over={over > 0 || undefined}>
              <textarea ref={taRef} className="ad-dbo-ta" rows={1} value={draft}
                aria-label="اسأل ديبو" placeholder="اسأل ديبو عن أدِيب" aria-invalid={over > 0 || undefined}
                onFocus={() => { setTyping(true); warmFaces(); }} onBlur={() => setTyping(false)}
                onChange={(e) => onDraft(e.currentTarget.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }} />
              {busy ? (
                <button type="button" className="ad-dbo-send" onClick={onStop} aria-label="أوقف الجواب"><Stop aria-hidden /></button>
              ) : (
                <button type="button" className="ad-dbo-send" onClick={submit} disabled={!draft.trim() || over > 0} aria-label="أرسل"><PaperPlaneRight aria-hidden /></button>
              )}
            </div>
            {shield}
            <div className="ad-dbo-under">
              <p className="ad-dbo-note" data-over={over > 0 || undefined} role="status">
                {over > 0 ? overMessage(over) : waiting ? "لحظة، نتحقّق أنّك لست روبوتًا." : NOTE}
              </p>
              {/* «آخر الكلام» زرٌّ صغيرٌ باسمه في شريط المُنشئ (لا رمزٌ يطفو فوق القراءة)، وانزلاقُه للنقر وحده */}
              {started && !atEnd ? (
                <button type="button" className="ad-dbo-down" onClick={() => toEnd(calm() ? "auto" : "smooth")}>
                  <ArrowDown aria-hidden /><span>آخر الكلام</span>
                </button>
              ) : null}
              <FieldCount rule={{ max: MAX }} text={draft} />
            </div>
          </div>
        </div>
      </main>

      {/* اللوحُ صاعدًا من القاع (الجوّال) لصاحب الحساب — `<dialog>` الأصليّ: يحبس التركيزَ ويُغلق بـEscape وبالنقر خارجه */}
      {signedIn ? (
        <dialog ref={sheetRef} className="ad-dbo-sheet" aria-label="محادثاتي"
          onClick={(e) => { if (e.target === e.currentTarget) closeSheet(); }}>
          <div className="ad-plate ad-dbo-sheet-plate">
            <span className="ad-dbo-grip" aria-hidden />
            <button type="button" className="ad-dbo-sheet-x" onClick={closeSheet} aria-label="إغلاق"><X aria-hidden /></button>
            <PlateBody {...plate} stage={false} onClose={closeSheet} />
          </div>
        </dialog>
      ) : null}

      <AdConfirm open={!!doomed} onClose={() => setDoomed(null)} tone="danger" icon={<Trash />}
        title="تحذف المحادثة؟" text={doomed ? `«${doomed.title || "محادثة"}» تنحذف من محادثاتك في كل أجهزتك.` : undefined} confirmLabel="احذف"
        onConfirm={() => {
          const row = doomed;
          setDoomed(null);
          if (!row || !onDeleteConversation) return;
          void onDeleteConversation(row.id).then((res) => { if (!res.ok) setDropped(res.message || "جرّب مرة ثانية."); }, () => setDropped("جرّب مرة ثانية."));
        }} />
    </div>
  );
}
