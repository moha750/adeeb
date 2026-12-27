"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { ChatsCircle, Clock, DoorOpen, HandWaving, User } from "@phosphor-icons/react";
import { Container, Field, LandingHeading } from "@adeeb/design-system";
import type { MeBrief } from "@/app/api/me/brief/route";
import { AdButton } from "@/app/_ad/primitives";
import { PencilSimple } from "@/app/_components/glyphs";
import { stretchName } from "@/lib/kashida";
import { setText } from "@/lib/setText";
import { arabicNameError, firstNameOf, normalizeName } from "@/lib/personName";
import { REDUCE_MOTION, useMediaFlag } from "@/lib/useMediaFlag";

/** البطاقةُ قبل أن يُكتب عليها */
const BLANK = "اسمك";
/** وحيث يُكتب على البطاقة نفسها يدعو الاسمُ إلى كتابته، فلا شارةَ تزاحمه */
const BLANK_WRITE = "اكتب اسمك";
/** أسفلُ رأس الموقع في الجوّال وفسحةٌ تحته */
const UNDER_HEAD = 92;
const COMPACT = "(max-width: 819px)";
/** أقصى مدٍّ للاسم، وما يكفي أن يملأه من عرض البطاقة، وأقصى تكبيرٍ لما لا وصلَ فيه («دارا») */
const MAX_KASHIDA = 5;
const FILL = 0.8;
const MAX_GROW = 1.5;

const FACTS = [
  { icon: <ChatsCircle />, text: "بلا مقابلة ولا ترشيح" },
  { icon: <Clock />, text: "تبدأ في دقيقة واحدة" },
  { icon: <DoorOpen />, text: "الباب مفتوح طول السنة" },
];

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * **دعوةُ الانضمام في الرئيسيّة: بطاقةٌ معلّقةٌ تنتظر اسمَ صاحبها** (٢٠٢٦-١٢-٢٥).
 *
 * البطاقةُ من واقع النادي: ما يعلّقه المتطوّعُ في الفعاليّة. يكتب الزائرُ اسمَه فيُرسم عليها بالمدّ الذي في صدر الصفحة، وتتأرجح كما تتأرجح
 * البطاقةُ في اليد، ويسحبها بإصبعه. والاسمُ في المتصفّح وحده، لا يُحفظ ولا يُرسَل. والزرُّ يعمل بلا اسم.
 *
 * وعليها «من عائلة أدِيب» لا «عضو»: العضويّةُ تُهدى، و`/join` يجعلك متطوّعًا. والنادي يقول «عائلة» لا «أهل» (محمد). وهي صيغةٌ تصحّ للرجل والمرأة
 * فلا نسأل عن الجنس. وحين يُكتب الاسمُ يطلع الضوءُ من خلفه.
 * **وفي الجوّال تُكتب على البطاقة نفسها** بلا حقلٍ منفصل، والزرُّ تحتها بعرضها (محمد).
 * **ومن هو من متطوّعي أدِيب أو أعضائه لا يُدعى إلى ما هو فيه:** يغيب عنه القسمُ كلُّه.
 */
export function JoinBadge() {
  const [viewer, setViewer] = useState<MeBrief | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/me/brief", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { viewer: null }))
      .then((d: { viewer: MeBrief | null }) => { if (alive) setViewer(d.viewer); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (viewer && (viewer.isMember || viewer.hasPortal || viewer.standing === "volunteer")) return null;
  return <JoinInvite own={viewer?.name ? firstNameOf(viewer.name) : ""} />;
}

/** @param own اسمُ صديق أدِيب من حسابه، فلا يُسأل عنه */
export function JoinInvite({ own = "" }: { own?: string }) {
  const ask = !own;
  const [typed, setTyped] = useState("");
  const error = arabicNameError(typed);
  const name = (error ? "" : firstNameOf(normalizeName(typed))) || own;

  return (
    <section id="join" className="ad-jn">
      <Container>
        <div className="ad-jn-row">
          <div className="ad-jn-tx">
            <LandingHeading eyebrow="مكانك" title="انضمّ إلينا" deck={ask ? "بطاقتك جاهزة، ما ينقصها إلا اسمك." : "بطاقتك جاهزة، وعليها اسمك."} />
            <div className="ad-jn-do">
              {ask ? (
                <Field label="اسمك الأول" icon={<User />} innerIcon={<PencilSimple />} placeholder="اكتب اسمك" autoComplete="given-name" maxLength={24}
                  value={typed} onChange={(e) => setTyped(e.target.value)} error={error ?? undefined} />
              ) : null}
              <AdButton variant="fill" size="lg" href="/join" icon={<HandWaving />}>ابدأ الآن</AdButton>
            </div>
            <ul className="ad-jn-facts">
              {FACTS.map((f) => <li key={f.text}><span aria-hidden>{f.icon}</span>{f.text}</li>)}
            </ul>
          </div>
          <Badge name={name} write={ask ? { value: typed, onChange: setTyped, error } : undefined} />
        </div>
      </Container>
    </section>
  );
}

/**
 * بُعدُ منتصف **حبر** الاسم عن منتصف سطره: «ريم» ينزل ذيلُها و«محمد» يستوي، فمنتصفُ السطر ليس منتصفَ ما تراه العين.
 * يُزاح به الاسمُ ليقع في قلب دائرة النقش أيًّا كانت حروفُه.
 */
function inkShift(el: HTMLElement): number {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  const css = getComputedStyle(el);
  pen.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
  const m = pen.measureText(el.textContent ?? "");
  return Math.round((m.actualBoundingBoxAscent - m.actualBoundingBoxDescent - m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 2);
}

/** الكتابةُ على البطاقة نفسها في الجوّال، بدل حقلٍ منفصل */
type CardInput = { value: string; onChange: (v: string) => void; error: string | null };

/** البطاقةُ وشريطُها: بندولان، الشريطُ يدور على معلّقه والبطاقةُ على مشبكها تتأخّر عنه قليلًا. */
function Badge({ name, write }: { name: string; write?: CardInput }) {
  const pen = useRef<HTMLInputElement>(null);
  const writing = useRef(false);
  const [open, setOpen] = useState(false);
  const rig = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const push = useRef<(v: number) => void>(() => {});
  const hold = useRef<number | null>(null);
  const still = useMediaFlag(REDUCE_MOTION);
  const compact = useMediaFlag(COMPACT);
  const blank = write && compact ? BLANK_WRITE : BLANK;

  /* الاسمُ يملأ عرضَه: الطويلُ يصغر، والقصيرُ يُمدّ بالكشيدة. ويُقاس بعد وصول الخطّ وعند كلّ تبدّلِ عرض. */
  useIsoLayoutEffect(() => {
    const el = ink.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const text = name || blank;
    const fit = () => {
      el.style.removeProperty("--k");
      setText(el, text);
      const room = box.clientWidth;
      for (let n = 1; n <= MAX_KASHIDA && el.offsetWidth < room * FILL; n++) {
        const before = el.textContent;
        setText(el, stretchName(text, n));
        if (el.textContent === before) break;
        if (el.offsetWidth > room) { setText(el, before ?? ""); break; }
      }
      const k = el.offsetWidth ? Math.min(MAX_GROW, room / el.offsetWidth).toFixed(3) : "1";
      el.style.setProperty("--k", k);
      box.parentElement?.style.setProperty("--ink", `${inkShift(el)}px`);
    };
    fit();
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) fit(); });
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => { alive = false; ro.disconnect(); };
  }, [name, blank]);

  /* الحركةُ تُكتب رموزًا على العنصر في `rAF` بلا رسمٍ لريأكت، وتنام حين تسكن البطاقة. */
  useEffect(() => {
    const el = rig.current;
    if (!el || still) return;
    let a = 0, va = 0, b = 0, vb = 0, frame = 0, last = 0;
    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      const prev = va;
      if (hold.current === null) va += (-26 * a - 1.5 * va) * dt;
      else { const next = a + (hold.current - a) * Math.min(1, dt * 16); va = (next - a) / dt; a = next; }
      if (hold.current === null) a += va * dt;
      // من يكتب على البطاقة يمسكها: تسكن سريعًا
      if (writing.current) { va *= 1 - 7 * dt; vb *= 1 - 7 * dt; }
      vb += (-70 * b - 4.2 * vb - (va - prev) / dt * 0.35) * dt;
      b = Math.max(-16, Math.min(16, b + vb * dt));
      el.style.setProperty("--a", `${a.toFixed(3)}deg`);
      el.style.setProperty("--b", `${b.toFixed(3)}deg`);
      el.style.setProperty("--y", `${Math.max(-24, Math.min(24, va * 0.32)).toFixed(3)}deg`);
      const calm = hold.current === null && Math.abs(a) + Math.abs(b) < 0.03 && Math.abs(va) + Math.abs(vb) < 0.1;
      frame = calm ? 0 : requestAnimationFrame(tick);
    };
    push.current = (v) => {
      va += v;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    // يصل إليها الزائرُ فتتأرجح مرّةً كأنّها عُلّقت الآن
    const io = new IntersectionObserver((seen) => { if (seen.at(-1)?.isIntersecting) { push.current(42); io.disconnect(); } }, { threshold: 0.45 });
    io.observe(el);
    return () => { cancelAnimationFrame(frame); io.disconnect(); push.current = () => {}; };
  }, [still]);

  /* كلُّ حرفٍ يُكتب يهزّها هزّةً خفيفة: القلمُ على بطاقةٍ معلّقة */
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!writing.current) push.current(name.length % 2 ? 7 : -7);
  }, [name]);

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const box = rig.current?.parentElement?.getBoundingClientRect();
    if (!box) return;
    const deg = (Math.atan2(e.clientX - (box.left + box.width / 2), Math.max(120, e.clientY - box.top)) * -180) / Math.PI;
    hold.current = Math.max(-26, Math.min(26, deg));
    push.current(0);
  };
  /* لوحةُ المفاتيح تحجب نصفَ الشاشة: تُرفع البطاقةُ إلى ما تحت الرأس ليُرى الاسمُ وهو يُكتب */
  const lift = () => {
    writing.current = true;
    setOpen(true);
    setTimeout(() => {
      const top = pen.current?.parentElement?.getBoundingClientRect().top;
      if (writing.current && top !== undefined) window.scrollBy({ top: top - UNDER_HEAD, behavior: still ? "auto" : "smooth" });
    }, 320);
  };

  const drop = () => { hold.current = null; push.current(0); };

  return (
    <div className="ad-jn-hang">
      <div ref={rig} className="ad-jn-rig">
        <span className="ad-jn-strap" aria-hidden />
        <div
          className="ad-jn-card" data-on={name ? "" : undefined} data-open={open || undefined}
          onClick={() => { if (write && pen.current?.offsetParent) pen.current.focus({ preventScroll: true }); }}
          onPointerDown={(e) => { if (still) return; e.currentTarget.setPointerCapture(e.pointerId); follow(e); }}
          onPointerMove={(e) => { if (hold.current !== null) follow(e); }}
          onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}
        >
          <span className="ad-jn-clip" aria-hidden />
          <span className="ad-jn-light" aria-hidden><i /><i /><i /></span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ad-jn-logo" src="/brand/logo-horizontal-white.svg" alt="نادي أدِيب" draggable={false} />
          <p className={name ? "ad-jn-name" : "ad-jn-name is-blank"} aria-live="polite" aria-label={name || blank}>
            <span ref={ink}>{name || blank}</span>
          </p>
          <p className="ad-jn-role">من عائلة أدِيب</p>
          {write ? (
            <>
              <span className="ad-jn-line" data-bad={write.error ? "" : undefined} role={write.error ? "alert" : undefined}>{write.error ? "اكتبه بالحروف العربية" : null}</span>
              <input
                ref={pen} className="ad-jn-pen" type="text" aria-label="اسمك الأول" autoComplete="given-name" enterKeyHint="done" maxLength={24} spellCheck={false}
                aria-invalid={!!write.error} value={write.value} onChange={(e) => write.onChange(e.target.value)}
                onFocus={lift} onBlur={() => { writing.current = false; setOpen(false); }}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
              />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
