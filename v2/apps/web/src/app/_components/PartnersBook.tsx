"use client";

import { useEffect, useRef, useState } from "react";
import { Container, LandingHeading } from "@adeeb/design-system";
import { readMapLink, readPartnerLink } from "@/lib/partnerLink";
import { REDUCE_MOTION, useMediaFlag } from "@/lib/useMediaFlag";
import { InkArrow, InkLine, InkMark, InkName, InkPhrase, InkRing } from "./PartnersInk";

/** حقولُ `sponsors` كما هي: الاسمُ والشعارُ لازمان، وما عداهما قد يغيب */
export type Partner = { id: string; name: string; logo: string; badge?: string | null; description?: string | null; href?: string | null; map?: string | null; since?: number | null; photo?: string | null };

/** كم تبقى الصفحةُ مفتوحةً وحدها، وكم يسبق القلمُ الورقةَ (في التقليب الذاتيّ، ثم حين يضغط الزائر) */
const REST = 7000, LEAD = 1300, LEAD_TAP = 620;
/** مدّةُ رسم الدائرة في الحالين: تكتمل قبل أن تتحرّك الورقة */
const RING = 1100, RING_TAP = 520;

/** الورقةُ التي تدور: من إهداءٍ إلى إهداء. `from` فارغٌ أوّلَ مرّة: صفحةُ أدِيب البيضاء قبل الإهداء */
type Leaf = { from: number | null; to: number; back: boolean };

/**
 * **شركاءُ أدِيب: صفحةُ الإهداء** (اعتمدها محمد ٢٠٢٦-١٢-٢٦). الكاتبُ يشكر في أوّل كتابه من وقف معه، وهكذا نفعل: كتابٌ مفتوح (صورةٌ من مجسّم،
 * `brand/book.webp`)، في يمينه إهداءٌ لشريكٍ واحدٍ هو البطل، يختمه اسمُنا، وفي يساره شعاراتُ الشركاء كلِّهم. **والكتابُ يُتصفّح
 * وحده**: القلمُ يحيط شعارَ الشريك التالي ثم تنقلب الورقةُ إلى إهدائه، فيفهم الزائرُ أنّ الشعارات تُضغط. ويقف ما دام المؤشّرُ عليه، ويكفّ
 * نهائيًّا إذا مُسّ بإصبعٍ أو اختير منه شريك. وفي الجوّال صفحةٌ واحدة: الإهداءُ وتحته الشعارات.
 */
export function PartnersBook({ items }: { items: Partner[] }) {
  // الصفحةُ اليمنى لا الكتابُ كلُّه: نصفُه خارج شاشة الجوّال
  const page = useRef<HTMLDivElement>(null);
  const still = useMediaFlag(REDUCE_MOTION);
  const [at, setAt] = useState<number | null>(0);
  const [next, setNext] = useState<{ to: number; auto: boolean } | null>(null);
  const [leaf, setLeaf] = useState<Leaf | null>(null);
  const [seen, setSeen] = useState(false);
  const [held, setHeld] = useState(false);
  const [mine, setMine] = useState(false);
  // كلُّ إهداءٍ يصل بلا توقيع، ونوقّعه أمام الزائر ساعةَ تستقرّ ورقتُه (محمد ٢٠٢٦-١٢-٢٦)
  const [pen, setPen] = useState<"wait" | "draw">();

  // أوّلُ وصولٍ يفتح الورقةَ على الإهداء الأوّل، مرّةً واحدة. وما دام القسمُ خارج النظر لا يتحرّك فيه شيء
  useEffect(() => {
    const el = page.current;
    if (!el || still) return;
    let first = el.getBoundingClientRect().top > innerHeight * 0.6;
    const shut = first ? requestAnimationFrame(() => setAt(null)) : 0;
    const io = new IntersectionObserver((e) => {
      const on = !!e.at(-1)?.isIntersecting;
      setSeen(on);
      if (on && first) { first = false; setLeaf({ from: null, to: 0, back: false }); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => { cancelAnimationFrame(shut); io.disconnect(); };
  }, [still]);

  const now = leaf ? leaf.to : at;
  const open = (to: number) => {
    setMine(true);
    if (to === now || !items[to]) return;
    setAt(now);
    setLeaf(null);
    if (still) setAt(to); else setNext({ to, auto: false });
  };
  const done = () => { if (leaf) { setPen("wait"); setAt(leaf.to); setLeaf(null); } };

  // ولا يوقّع القلمُ إلا وموضعُ التوقيع ظاهرٌ كلُّه: في الشاشة القصيرة ذيلُ الصفحة تحت النظر، فيُنتظر حتى يبلغه الزائر
  const unsigned = pen === "wait" && !leaf;
  useEffect(() => {
    const el = page.current?.querySelector(".is-sign");
    if (!unsigned || !el) return;
    const io = new IntersectionObserver((e) => { if (e.at(-1)?.isIntersecting) setPen("draw"); }, { threshold: 0.95 });
    io.observe(el);
    return () => io.disconnect();
  }, [unsigned]);

  // القلمُ يحيط الشعارَ أوّلًا، ثم تنقلب الورقة
  useEffect(() => {
    if (!next) return;
    const t = setTimeout(() => {
      setLeaf({ from: at, to: next.to, back: !next.auto && at !== null && next.to < at });
      setNext(null);
    }, next.auto ? LEAD : LEAD_TAP);
    return () => clearTimeout(t);
  }, [next, at]);

  // التصفّحُ الذاتيّ: خطوةٌ كلَّ مرّةٍ يهدأ فيها الكتاب، ويُحسب الانتظارُ من بدء التوقيع فيبقى بعده وقتُ القراءة
  const roll = seen && !held && !mine && !still && !next && !leaf && at !== null && items.length > 1;
  useEffect(() => {
    if (!roll) return;
    const t = setInterval(() => { if (!document.hidden) setNext({ to: ((at ?? 0) + 1) % items.length, auto: true }); }, REST);
    return () => clearInterval(t);
  }, [roll, at, items.length, pen]);

  // السحبُ يقلب الورقةَ كما في كتابٍ عربيّ: من اليسار إلى اليمين تتقدّم
  const drag = useRef<{ x: number; y: number } | null>(null);
  const down = (e: React.PointerEvent) => { if (e.pointerType === "mouse") return; drag.current = { x: e.clientX, y: e.clientY }; setMine(true); };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || now === null) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(e.clientY - d.y) * 1.4) open(dx > 0 ? now + 1 : now - 1);
  };
  const hold = (e: React.PointerEvent) => { if (e.pointerType === "mouse") setHeld(e.type === "pointerenter"); };

  if (!items.length) return null;
  // ما تحت الورقة الدائرة: إلى الأمام يبقى الإهداءُ القديمُ حتى يُغطّى، وإلى الوراء ينكشف الجديد
  const under = leaf ? (leaf.back ? leaf.to : leaf.from) : at;
  const over = leaf ? (leaf.back ? leaf.from : leaf.to) : null;
  // شريكٌ واحدٌ لا يحتاج فهرسًا: جملةٌ بخطّ التوقيع تقابل إهداءه
  const index = (rings: (number | null)[], live?: boolean) => items.length < 2 ? <Phrase /> : <Index items={items} rings={rings} now={now} draw={live && next ? { i: next.to, ms: next.auto ? RING : RING_TAP } : undefined} onOpen={live ? open : undefined} />;
  // الحبرُ لا يُمحى: الصفحةُ التي رُسمت عليها الدائرتان تنقلب بهما، وتحتها صفحةٌ عليها دائرةُ شريكها وحده
  const both = leaf ? [leaf.from, leaf.to] : [];
  // والصورةُ مع صفحتها حتى تذهب: إلى الأمام تنزل الورقةُ فوقها، وإلى الوراء تنقلب مشبوكةً بورقتها
  const photo = at !== null && !leaf?.back ? items[at].photo : null;
  const rides = leaf?.back && leaf.from !== null ? items[leaf.from].photo : null;
  const left = pen === "wait" ? pen : undefined;
  return (
    <section id="partners" className="ad-hms ad-ddc">
      <Container>
        <LandingHeading eyebrow="معًا" title="شركاء أدِيب" deck="في أول كل كتاب إهداء لمن وقف مع صاحبه، وهذا إهداؤنا." />
      </Container>
      <Container className="ad-ddc-wide">
        <div className="ad-ddc-box">
          <div className="ad-ddc-stage" onPointerDown={down} onPointerUp={up} onPointerEnter={hold} onPointerLeave={hold} onFocus={(e) => { if (e.target.matches(":focus-visible")) setMine(true); }}>
            <div className="ad-plate ad-ddc-plate" aria-hidden="true" />
            <div className="ad-ddc-book" data-turning={leaf ? (leaf.back ? "back" : "on") : undefined}>
              <span className="ad-ddc-cover" aria-hidden="true" />
              <div ref={page} className="ad-ddc-page is-right" aria-live={mine ? "polite" : "off"}>{under === null ? <Flyleaf /> : <Dedication p={items[under]} pen={leaf?.back ? "wait" : pen} />}</div>
              <div className="ad-ddc-page is-left">{index(leaf ? (leaf.back ? both : [leaf.to]) : [at, next?.to ?? null], true)}</div>
              {photo && <Clipped key={photo + at} src={photo} />}
              {leaf && (
                <div key={`${leaf.from}-${leaf.to}`} className="ad-ddc-leaf" aria-hidden="true" inert onAnimationEnd={(e) => { if ((e.target as HTMLElement).dataset.k === "0") done(); }}>
                  <Strip k={0} pin={rides && <Clipped src={rides} />} front={index(leaf.back ? [leaf.to] : both)} back={<>{over === null ? <Flyleaf /> : <Dedication p={items[over]} pen={leaf.back ? left : "wait"} />}<div className="ad-ddc-again">{index(leaf.back ? both : [leaf.to])}</div></>} />
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** صورةٌ مما صنعناه معًا، مشبوكةٌ في زاوية الصفحة */
const Clipped = ({ src }: { src: string }) => (
  <span className="ad-ddc-photo">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="" draggable={false} />
    <svg viewBox="0 0 20 52" aria-hidden="true"><path d="M5 16v24a5 5 0 0 0 10 0V9a4 4 0 0 0-8 0v28a1.6 1.6 0 0 0 4 0V16" /></svg>
  </span>
);

/** **صفحةُ شريكٍ واحدٍ ساكنةً** كما تظهر في الجوّال: «كما ستظهر» في نموذجه بالبوّابة. القطعُ قطعُ الكتاب نفسُها فلا تختلف المعاينةُ عن الرئيسية */
export function PartnerPage({ items, at }: { items: Partner[]; at: number }) {
  const p = items[at];
  return (
    <div className="ad-ddc-box is-one">
      <div className="ad-ddc-stage">
        <div className="ad-ddc-book">
          <span className="ad-ddc-cover" aria-hidden="true" />
          <div className="ad-ddc-page is-right"><Dedication p={p} /></div>
          <div className="ad-ddc-page is-left">{items.length > 1 ? <Index items={items} rings={[at]} now={at} /> : <Phrase />}</div>
          {p.photo && <Clipped src={p.photo} />}
        </div>
      </div>
    </div>
  );
}

/** الورقةُ ثماني شرائحَ كلٌّ معلّقةٌ بحافّة التي قبلها، فتنثني وهي تدور كالورق لا كلوح */
const STRIPS = 8;
function Strip({ k, front, back, pin }: { k: number; front: React.ReactNode; back: React.ReactNode; pin?: React.ReactNode }) {
  return (
    <div className="ad-ddc-strip" data-k={k}>
      <div className="ad-ddc-face is-front"><div className="ad-ddc-sheet">{front}</div></div>
      <div className="ad-ddc-face is-back"><div className="ad-ddc-sheet">{back}</div></div>
      {k === 6 && pin && <div className="ad-ddc-pin">{pin}</div>}
      {k + 1 < STRIPS && <Strip k={k + 1} front={front} back={back} pin={pin} />}
    </div>
  );
}

function Dedication({ p, pen }: { p: Partner; pen?: "wait" | "draw" }) {
  const facts = [p.badge, p.since && `معنا منذ ${p.since}`].filter(Boolean).join("، ");
  const link = readPartnerLink(p.href), map = readMapLink(p.map);
  return (
    <article className="ad-ddc-ded">
      <p className="ad-ddc-to"><InkLine /></p>
      <span className="ad-ddc-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.logo ? <img src={p.logo} alt="" draggable={false} /> : null}
      </span>
      <h3>{p.name}</h3>
      {facts && <p className="ad-ddc-badge">{facts}</p>}
      {p.description && <p className="ad-ddc-text">{p.description}</p>}
      <footer>
        {(link || map) && (
          <div className="ad-ddc-links">
            {link && <a href={link.href} target="_blank" rel="noopener noreferrer"><span>{link.label}</span><InkArrow /><InkMark of={link.place} /></a>}
            {map && <a className="is-map" href={map} target="_blank" rel="noopener noreferrer"><span>مكانهم على الخريطة</span><InkArrow /><InkMark of="map" /></a>}
          </div>
        )}
        <InkName pen={pen} />
      </footer>
    </article>
  );
}

/** الصفحةُ البيضاء قبل الإهداء: شعارُ أدِيب وحده */
const Flyleaf = () => (
  <div className="ad-ddc-fly">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/brand/logo-vertical.svg" alt="" draggable={false} />
  </div>
);

const Phrase = () => <div className="ad-ddc-phrase"><InkPhrase /></div>;

function Index({ items, rings, now, draw, onOpen }: { items: Partner[]; rings: (number | null)[]; now: number | null; draw?: { i: number; ms: number }; onOpen?: (i: number) => void }) {
  return (
    <ul className="ad-ddc-idx" data-many={items.length > 8 || undefined} data-few={items.length < 4 || undefined}>
      {items.map((p, i) => (
        <li key={p.id}>
          <button type="button" className="ad-ddc-mark" aria-pressed={i === now} aria-label={p.name} onClick={onOpen && (() => onOpen(i))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.logo ? <img src={p.logo} alt="" draggable={false} /> : null}
            {p.logo && rings.includes(i) && <InkRing i={i} draw={i === draw?.i ? draw.ms : undefined} />}
          </button>
        </li>
      ))}
    </ul>
  );
}
