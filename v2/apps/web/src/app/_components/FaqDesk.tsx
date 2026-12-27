"use client";

/**
 * «اسأل ديبو»: مكتبُ استقبالٍ يقف خلفه ديبو، وعلى رفّه بطاقاتُ الأسئلة.
 *
 * يسحب الزائرُ بطاقةً فتكبر وهي تصعد إلى سطح المكتب بسؤالها وجوابها، وتعود التي قبلها إلى مكانها.
 * والجوابُ مسجّلٌ كتبه النادي، لا يؤلّفه ديبو. والجرسُ لمن لم يجد سؤاله.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { playBell } from "@/lib/bellSound";
import { leaveQuestion } from "@/lib/deebo/handoff";
import { ArrowLeft } from "./glyphs";
import { closePaper, openPaper, risePaper, sinkPaper } from "./deskMotion";
import type { DeskQuestion } from "./deskQuestions";

type Shown = number | "ask" | null;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** حدُّ هيئة الجوّال، كحدّه في `ad.css` */
const PHONE = 608;

/** السؤالُ كلمةً كلمة، على الرفّ وعلى المكتب: كلُّ كلمةٍ تعرف مكانَ أختها فتنزلق إليه (deskMotion.ts) */
const Words = ({ q }: { q: string }) => q.split(" ").map((w, i) => <Fragment key={i}>{i ? " " : null}<span data-word="">{w}</span></Fragment>);

/** الجواب: كلمتُه بطلُ البطاقة، ثم شرحُها، ثم كعبٌ يقود إلى الخطوة التالية */
function Answer({ q }: { q: DeskQuestion }) {
  return (
    <>
      <div className="ad-dsk-say">
        <h3><Words q={q.question} /></h3>
        {q.steps ? <ol>{q.steps.map((x) => <li key={x}>{x}</li>)}</ol> : <strong>{q.lead}</strong>}
        <p>{q.text}</p>
      </div>
      <Link className="ad-dsk-stub" href={q.href}><span>{q.label}</span><ArrowLeft /></Link>
    </>
  );
}
/** البطاقةُ القائمة على السطح */
function Paper({ q, gone, ref }: { q: DeskQuestion; gone?: boolean; ref: React.Ref<HTMLElement> }) {
  return (
    <article ref={ref} className="ad-dsk-card" aria-hidden={gone || undefined} data-gone={gone || undefined}>
      <div className="ad-dsk-ans" data-steps={!!q.steps || undefined}><Answer q={q} /></div>
    </article>
  );
}

/** البطاقةُ وديبو وحدهما، لمعاينة التبويب في اللوحة */
export function DeskSolo({ q }: { q: DeskQuestion }) {
  return (
    <div className="ad-dsk is-solo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/deebo/hero/${q.face}.webp`} alt="" draggable={false} />
      <div className="ad-dsk-ans" data-steps={!!q.steps || undefined}><Answer q={q} /></div>
    </div>
  );
}

/** الجرسُ قطعتان: قبّةٌ ثابتة، ومقبضٌ يغوص فيها حين يُضغط، فيُرى أنّه جرسٌ يُرنّ لا صورة */
function ring(bell: HTMLElement | null) {
  if (!bell || still()) return;
  const [dome, knob] = bell.querySelectorAll("img");
  const waves = bell.querySelector("svg");
  knob.animate([{ transform: "none" }, { transform: "translateY(7.5%)", offset: 0.25 }, { transform: "translateY(-1%)", offset: 0.7 }, { transform: "none" }], { duration: 340, easing: "ease-out" });
  dome.animate([{ transform: "none" }, { transform: "rotate(-.9deg)" }, { transform: "rotate(.7deg)" }, { transform: "rotate(-.4deg)" }, { transform: "none" }], { duration: 420, delay: 90 });
  waves?.animate([{ opacity: 0, transform: "scale(.86)" }, { opacity: 1, transform: "none", offset: 0.16 }, { opacity: 1, transform: "scale(1.03)", offset: 0.5 }, { opacity: 0, transform: "scale(1.1)" }], { duration: 900, delay: 40, easing: "ease-out" });
}

export function FaqDesk({ items }: { items: DeskQuestion[] }) {
  const [now, setNow] = useState<Shown>(null);
  const [back, setBack] = useState<number | null>(null);
  const [mine, setMine] = useState("");
  const router = useRouter();
  /** السؤالُ يسبق صاحبَه إلى صفحة ديبو، فيجده مكتوبًا ويُجاب هناك */
  const ask = () => {
    if (!mine.trim()) { field.current?.focus(); return; }
    leaveQuestion(mine.trim());
    router.push("/deebo");
  };
  const root = useRef<HTMLDivElement>(null), card = useRef<HTMLElement>(null), leaving = useRef<HTMLElement>(null), field = useRef<HTMLInputElement>(null);
  const slots = useRef<(HTMLLIElement | null)[]>([]);
  const touched = useRef(false), bell = useRef<HTMLSpanElement>(null);

  /** كلُّ ضغطةٍ رنّةٌ بصوتها وموجتيها، ولو كانت ورقةُ السؤال مفتوحة. والورقةُ تنتظرها قليلًا فتُرى، وعلى الجوّال أكثر لأنّ الصفحةَ تصعد عنها */
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ding = () => {
    touched.current = true;
    router.prefetch("/deebo");
    playBell();
    ring(bell.current);
    clearTimeout(answer.current);
    if (now === "ask") return;
    answer.current = setTimeout(() => pick("ask"), still() ? 0 : root.current!.clientWidth < PHONE ? 620 : 300);
  };
  useEffect(() => () => clearTimeout(answer.current), []);

  const pick = (to: Shown) => {
    if (to === now) return;
    if (!still() && now === "ask" && card.current) sinkPaper(card.current);
    setBack(typeof now === "number" && !still() ? now : null);
    setNow(to);
  };
  /* أوّلُ وصول: يلوّح ديبو ثم يسحب السؤالَ الأوّل بنفسه، فيُرى ما تفعله البطاقاتُ بلا شرح */
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver((e) => {
      if (!e.at(-1)?.isIntersecting) return;
      io.disconnect();
      t = setTimeout(() => {
        if (touched.current) return;
        setNow(0);
        /* ثم يرنّ الجرسُ مرّةً وحده بعد أن يستقرّ الجواب: دعوةٌ تُرى ولا تتكرّر */
        t = setTimeout(() => { if (!touched.current) ring(bell.current); }, 2600);
      }, 1100);
    }, { threshold: 0.55 });
    if (root.current) io.observe(root.current);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);

  useLayoutEffect(() => {
    const el = card.current;
    if (!el || now === null) return;
    /* رفُّ الجوّال أسفلُ من الجواب: يُصعد بالزائر إليه، وديبو كلُّه فوق ورقته */
    if (touched.current) el.scrollIntoView({ block: root.current!.clientWidth < PHONE ? "start" : "nearest", behavior: still() ? "auto" : "smooth" });
    if (still()) return;
    if (now === "ask") risePaper(el);
    else openPaper(el, slots.current[now]!.querySelector("button")!);
  }, [now]);
  useLayoutEffect(() => {
    const el = leaving.current;
    if (!el || back === null) return;
    const wait = now === null ? "none" : root.current!.clientWidth < PHONE ? "phone" : "desk";
    return closePaper(el, slots.current[back]!.querySelector("button")!, wait, () => setBack(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `now` لحظةَ الإغلاق وحدها
  }, [back]);

  const face = now === "ask" ? "listening-carefully" : now === null ? "waving" : items[now].face;
  const faces = [...new Set(["waving", ...items.map((q) => q.face), "listening-carefully"])];
  return (
    <div className="ad-dsk" data-up={now !== null || undefined} ref={root}>
      <div className="ad-dsk-scene">
        <div className="ad-dsk-deebo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {faces.map((f) => <img key={f} src={`/deebo/hero/${f}.webp`} alt={f === face ? "ديبو" : ""} data-on={f === face || undefined} loading="lazy" draggable={false} />)}
        </div>
        <div className="ad-dsk-top" />
        <div className="ad-dsk-stand" aria-live="polite">
          {back !== null ? <Paper key={`${items[back].id}-gone`} ref={leaving} q={items[back]} gone /> : null}
          {typeof now === "number" ? <Paper key={items[now].id} ref={card} q={items[now]} /> : null}
          {now === "ask" ? (
            <article ref={card} className="ad-dsk-card">
              <form className="ad-dsk-ans" onSubmit={(e) => { e.preventDefault(); ask(); }}>
                <div className="ad-dsk-say">
                  <h3><label htmlFor="dsk-mine">اكتب سؤالك لديبو</label></h3>
                  <input ref={field} id="dsk-mine" type="text" value={mine} onChange={(e) => setMine(e.target.value)} maxLength={200} autoComplete="off" enterKeyHint="send" placeholder="مثال: متى الفعالية القادمة؟" />
                  <p>تنتقل إلى صفحة ديبو، ويجيبك هناك مباشرة.</p>
                </div>
                <button type="submit" className="ad-dsk-stub"><span>اسأل ديبو</span><ArrowLeft /></button>
              </form>
            </article>
          ) : null}
        </div>
      </div>
      <div className="ad-dsk-front ad-plate">
        <ul>
          {items.map((q, i) => (
            <li key={q.id} ref={(el) => { slots.current[i] = el; }} data-out={i === now || i === back || undefined}>
              <button type="button" aria-pressed={i === now} onClick={() => { touched.current = true; clearTimeout(answer.current); pick(i); }}><span><Words q={q.question} /></span></button>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className="ad-dsk-bell" aria-pressed={now === "ask"} onClick={ding}>
        <span>في بالك سؤال ثاني؟<em>رنّ الجرس، ديبو يسمعك</em></span>
        <span className="ad-dsk-ding" ref={bell} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/desk-bell-dome.webp" alt="" draggable={false} /><i><img src="/brand/desk-bell-knob.webp" alt="" draggable={false} /></i>
          <svg viewBox="0 0 150 60"><path d="M22 34Q24 20 34 11M8 32Q11 13 24 2M128 34Q126 20 116 11M142 32Q139 13 126 2" /></svg>
        </span>
      </button>
    </div>
  );
}
