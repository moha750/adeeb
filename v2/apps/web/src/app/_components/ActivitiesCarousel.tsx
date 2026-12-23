"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Press } from "react";
import Link from "next/link";
import { CarouselNav, useInView, useNearView } from "@adeeb/design-system";
import { Armchair, CalendarDots, ClockCounterClockwise, HourglassMedium, MapPin, Ticket } from "@phosphor-icons/react";
import { Eye, Prohibit } from "@/app/_components/glyphs";
import { AdBadge, AdButton, cutOf } from "@/app/_ad/primitives";
import { REDUCE_MOTION, useMediaFlag } from "@/lib/useMediaFlag";
import type { ActivityTicket } from "@/lib/activityTicket";

const STATE_ICON = { seat: Armchair, closed: HourglassMedium, off: Prohibit, past: ClockCounterClockwise };

/** الحالُ على الكعب: رمزُها في مربّع اللوح الكبير (`.ad-invite-ic`)، بلا لونٍ على اللوح، ورقمُ المقاعد الباقية أبرزُ ما فيها */
const StubState = ({ a }: { a: ActivityTicket }) => {
  const I = STATE_ICON[a.state.icon];
  return <p className="ad-tkt-state"><span className="ad-invite-ic" aria-hidden><I /></span><span>{a.state.text.split(/(\d+)/).map((t, i) => i % 2 ? <b key={i} className="ad-num">{t}</b> : t)}</span></p>;
};

/** فوقهما يصغر العنوانُ درجةً كي لا يطول النصُّ عن ملصقه */
const isLong = (a: ActivityTicket) => a.name.length > 60 || (a.name.length > 30 && (a.place?.length ?? 0) > 22);

/** بُعدُ التذكرة الدائريُّ عن الوسط: صحيحٌ عند الاستقرار، كسريٌّ أثناء السحب */
const relOf = (i: number, cur: number, n: number) => {
  const r = (((i - cur) % n) + n) % n;
  return r > n / 2 ? r - n : r;
};
/** `--d` موضعُها من الوسط، و`--c` حضورُها فيه (1 في الوسط، 0 عند جارتيها)، و`--o` ظهورُها */
const spot = (d: number): Record<string, number> => {
  const a = Math.abs(d);
  return { "--d": d, "--c": Math.max(0, 1 - a), "--o": Math.max(0, Math.min(1, 2 - a)) };
};

/**
 * برامجنا وأنشطتنا — شريطُ تذاكر: التذكرةُ كاملةٌ في الوسط وطرفا جارتيها ظاهران، وتدور بلا قفزة.
 * كعبُها سليمٌ ما دامت تنتظرك، وينفصل على ثقوبه إذا انتهت الفعاليّة. والحركةُ حركةُ «أهل الدفّة» (سحبٌ حيٌّ
 * وتقدّمٌ وحده) لكنّها صفٌّ مستوٍ لا بطاقاتٌ متراكبة.
 */
export function ActivitiesCarousel({ items }: { items: ActivityTicket[] }) {
  const loop = items.length > 1;
  // دون خمسٍ تعبر التذكرةُ المختفيةُ وسطَ الشريط وهي تلتفّ إلى الطرف الآخر، فتُكرَّر القائمة
  const list = Array.from({ length: loop ? Math.ceil(5 / items.length) : 1 }, () => items).flat();
  const n = list.length;
  const [current, setCurrent] = useState(0);
  const [hold, setHold] = useState(false);
  const [cool, setCool] = useState(0);
  const still = useMediaFlag(REDUCE_MOTION);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; at: number; step: number; moved: boolean } | null>(null);
  const swiped = useRef(false);
  const inView = useInView(stage);
  const near = useNearView(stage);

  // كلُّ توقّفٍ يُعيد المؤقّتَ من أوّله، وبعد لمسةٍ من الزائر تُمهَل التذكرةُ ضعفَ مدّتها
  useEffect(() => {
    if (!inView || hold || still || !loop) return;
    const id = setTimeout(() => { setCool(0); stage.current?.removeAttribute("data-flick"); setCurrent((c) => (c + 1) % n); }, cool ? 9000 : 4500);
    return () => clearTimeout(id);
  }, [inView, hold, still, loop, n, cool, current]);

  const to = (i: number, flick = false) => { stage.current?.toggleAttribute("data-flick", flick); setCurrent(((i % n) + n) % n); setCool((k) => k + 1); };

  const slides = () => [...stage.current!.children] as HTMLElement[];
  /** أثناء السحب تُرسم المواضعُ مباشرةً بلا رسمة React، فتتبع الإصبع */
  const paint = (at: number) => slides().forEach((el, i) => Object.entries(spot(relOf(i, at, n))).forEach(([k, v]) => el.style.setProperty(k, String(v))));
  const down = (e: Press) => {
    swiped.current = false;
    if (!loop || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { x: e.clientX, at: current, step: slides()[0].offsetWidth, moved: false };
    setHold(true);
  };
  const move = (e: Press) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved && Math.abs(dx) > 6) {
      g.moved = true;
      stage.current!.setPointerCapture(e.pointerId);
      stage.current!.dataset.drag = "";
    }
    // الصفحةُ عربيّة والتاليةُ إلى اليسار: السحبُ يمينًا يتقدّم
    if (g.moved) paint(g.at + dx / g.step);
  };
  const up = (e: Press) => {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    delete stage.current!.dataset.drag;
    if (e.pointerType !== "mouse") setHold(false);
    if (!g.moved) return;
    swiped.current = true;
    const dx = e.type === "pointercancel" ? 0 : (e.clientX - g.x) / g.step;
    // خمسُ العرض يكفي للانتقال، ودونه تعود إلى مكانها
    const next = g.at + (Math.abs(dx) < 0.2 ? 0 : Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx))));
    to(next, true);
    paint(next);
  };

  return (
    <div className="ad-tkt-rail" onFocus={(e) => { if (e.target.matches(":focus-visible")) setHold(true); }} onBlur={() => setHold(false)}>
      <div
        ref={stage}
        className="ad-tkt-stage"
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHold(true); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse" && !drag.current) setHold(false); }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={(e) => { if (swiped.current) { e.preventDefault(); e.stopPropagation(); swiped.current = false; } }}
      >
        {list.map((a, i) => {
          const d = relOf(i, current, n);
          return (
            <div key={`${a.id}-${i}`} className="ad-tkt-slide" style={spot(d) as CSSProperties} aria-hidden={d !== 0} data-off={Math.abs(d) > 1 || undefined} onClick={d ? () => to(i) : undefined}>
              <article className="ad-tkt" data-torn={a.state.icon === "past" || undefined} inert={d !== 0}>
                <div className="ad-tkt-stub ad-ticket-stub" data-cut={cutOf(a.id)}>
                  <div className="ad-tkt-date"><b className="ad-ticket-day ad-num">{a.day}</b><span className="ad-ticket-month">{a.month}</span></div>
                  <StubState a={a} />
                  {/* قناعُ الورقة يحصر رابطَ العنوان فيها، فللكعب رابطُه: التذكرةُ كلُّها تُضغط */}
                  <Link className="ad-tkt-hit" href={a.href} draggable={false} tabIndex={-1} aria-hidden />
                </div>
                <div className="ad-tkt-body">
                  <div className="ad-tkt-tx">
                    <AdBadge>{a.kind}</AdBadge>
                    <h3 className="ad-tkt-name" data-long={isLong(a) || undefined}><Link href={a.href} draggable={false}>{a.name}</Link></h3>
                    {/* خاناتُ التذكرة المعتمدةُ نفسُها (`AdTicket`): رمزٌ على مربّعه، وتسمية، وقيمة */}
                    <dl className="ad-ticket-cells ad-tkt-cells">
                      {[{ label: "الموعد", icon: <CalendarDots />, value: a.line }, { label: "المكان", icon: <MapPin />, value: a.place }].map((f) => f.value ? (
                        <div key={f.label} className="ad-tkt-cell"><dt><span className="ad-line-ic" aria-hidden>{f.icon}</span><span>{f.label}</span></dt><dd>{f.value}</dd></div>
                      ) : null)}
                    </dl>
                    <div className="ad-tkt-act"><AdButton echo variant={a.open ? "fill" : "line"} href={a.href} icon={a.open ? <Ticket /> : <Eye />}>{a.open ? "سجّل الآن" : a.state.icon === "past" ? "شاهد الفعالية" : "التفاصيل"}</AdButton></div>
                  </div>
                  {/* لا يُطلب الملصقُ حتى يقترب القسم */}
                  <div className="ad-tkt-post">
                    {/* eslint-disable-next-line @next/next/no-img-element -- ملصقاتٌ من مخزن Supabase */}
                    {a.cover ? (near ? <img src={a.cover} alt="" draggable={false} /> : null) : <Ticket aria-hidden />}
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>
      {loop ? <CarouselNav className="ad-tkt-nav" onPrev={() => to(current - 1)} onNext={() => to(current + 1)} /> : null}
    </div>
  );
}
