"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { REDUCE_MOTION, useMediaFlag } from "@/lib/useMediaFlag";
import { SIGN } from "./PartnersInk";

/** سرعةُ اليد: أزمنةُ `SIGN` لخطٍّ متأنٍّ، ومضروبةً فيها ثانيتان ونصف */
const TEMPO = 0.82;
/** دخولُ الريشة قبل أوّل حرف، وخروجُها بعد آخره إلى موضع راحتها */
const ENTER = 650, LEAVE = 1100;
const WRITE = Math.max(...SIGN.map(([, , , at, ms]) => at + ms)) * TEMPO;
const TOTAL = ENTER + WRITE + LEAVE;

/** وقفةُ الريشة: موضعُ سنّها في إحداثيّات التوقيع (عرضُه ٣٠٤) وميلُها. وموضعُ الراحة هو نفسُه في `.ad-sgn-quill` */
type Pose = { x: number; y: number; turn: number };
const FROM: Pose = { x: 330, y: -50, turn: 4 };
const REST: Pose = { x: -14, y: 196, turn: -84 };

const glide = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const between = (a: Pose, b: Pose, t: number): Pose => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, turn: a.turn + (b.turn - a.turn) * t });

/**
 * **توقيعُ أدِيب تكتبه ريشتُه** حين يبلغه الزائر، مرّةً، ثمّ ترتاح بجانبه. والساعةُ واحدةٌ للحبر وللريشة: سنُّها على آخر نقطةٍ كُتبت
 * دائمًا. وبلا جافاسكربت، أو لمن قلّل الحركة، التوقيعُ مكتوبٌ والريشةُ مرتاحة.
 */
export function AdeebSign() {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const quill = useRef<HTMLImageElement>(null);
  const still = useMediaFlag(REDUCE_MOTION);
  const [pen, setPen] = useState<"wait" | "draw" | "done">("done");

  useEffect(() => {
    const el = box.current;
    if (!el || still || el.getBoundingClientRect().top < innerHeight * 0.8) return;
    const shut = requestAnimationFrame(() => setPen("wait"));
    const io = new IntersectionObserver((e) => { if (e.at(-1)?.isIntersecting) { io.disconnect(); setPen("draw"); } }, { threshold: 0.8 });
    io.observe(el);
    return () => { cancelAnimationFrame(shut); io.disconnect(); };
  }, [still]);

  useLayoutEffect(() => {
    const q = quill.current, el = box.current;
    if (pen !== "draw" || !q || !el) return;
    const paths = [...el.querySelectorAll<SVGPathElement>("mask > path")];
    const spans = SIGN.map(([, , , at, ms], i) => ({ path: paths[i], long: paths[i].getTotalLength(), from: at * TEMPO, ms: ms * TEMPO }));
    // الميلُ يتبع اليد: يستقيم في أوّل السطر ويميل في آخره
    const on = (i: number, t: number): Pose => { const p = spans[i].path.getPointAtLength(spans[i].long * t); return { x: p.x, y: p.y, turn: -30 + p.x / 24 }; };
    const pose = (now: number): Pose => {
      if (now < 0) return between(FROM, on(0, 0), glide(clamp(1 + now / ENTER)));
      if (now >= WRITE) return between(on(spans.length - 1, 1), REST, glide(clamp((now - WRITE) / LEAVE)));
      const i = spans.findLastIndex((s) => now >= s.from), s = spans[i];
      if (now <= s.from + s.ms) return on(i, glide2((now - s.from) / s.ms));
      const next = spans[i + 1], gap = next.from - s.from - s.ms, t = clamp((now - s.from - s.ms) / gap);
      const p = between(on(i, 1), on(i + 1, 0), glide(t));
      return { ...p, y: p.y - Math.sin(t * Math.PI) * 7 };
    };
    let frame = 0, start = 0;
    const step = (t: number) => {
      start ||= t;
      const now = t - start - ENTER, p = pose(now);
      for (const s of spans) s.path.style.strokeDashoffset = `${1 - glide2(clamp((now - s.from) / s.ms))}`;
      q.style.translate = `${p.x / 3.04}cqi ${p.y / 3.04}cqi`;
      q.style.rotate = `${p.turn}deg`;
      q.style.opacity = `${clamp((now + ENTER) / 260)}`;
      if (t - start < TOTAL) { frame = requestAnimationFrame(step); return; }
      // وصلت موضعَ الراحة نفسَه المكتوبَ في `.ad-sgn-quill`، فلا يُمسّ شيءٌ عليها: أيُّ تبديلٍ هنا يُرى ومضةً على الجوّال
      setPen("done");
    };
    step(performance.now()); // أوّلُ وضعٍ في الإطار نفسِه، فلا تُرى الريشةُ في موضع راحتها قبل أن تدخل
    return () => cancelAnimationFrame(frame);
  }, [pen]);

  return (
    <div ref={box} className="ad-sgn" data-pen={pen}>
      <svg className="ad-ink" viewBox="0 0 304 227" aria-hidden="true">
        {SIGN.map(([shape, path, width], i) => pen === "done" ? <path key={i} fill="currentColor" d={shape} /> : (
          <g key={i}>
            <mask id={`${id}-${i}`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="324" height="250">
              <path d={path} pathLength={1} fill="none" stroke="white" strokeWidth={width} strokeLinejoin="round" strokeDasharray="1 2" strokeDashoffset={1} />
            </mask>
            <path fill="currentColor" d={shape} mask={`url(#${id}-${i})`} />
          </g>
        ))}
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={quill} className="ad-sgn-quill" src="/brand/quill.webp" width={569} height={738} alt="" draggable={false} loading="lazy" />
    </div>
  );
}

/** سرعةُ القلم داخل الجرّة: يخفّ في وسطها ويتأنّى في طرفيها، بأخفّ من انتقاله بين الحروف */
function glide2(t: number) { return t * 0.45 + 0.55 * t * t * (3 - 2 * t); }
