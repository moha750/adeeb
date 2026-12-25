"use client";

import { useEffect, useRef } from "react";

/** شريطُ الخانة: من الصفر إلى رقمها، وقد تدور قبله دورةً كاملة */
const STRIP = [...Array(20).keys()].map((i) => i % 10);
/** كم تخطو الخانةُ `k` في الصعود: خطواتِها الحقيقيّةَ إن كانت قليلة (المليونُ يصعد 1 ثمّ 2)، وإلّا فدورةً ثمّ رقمَها، فلا تسرع حتى تصير وميضًا */
const steps = (n: number, k: number) => { const real = Math.floor(n / 10 ** k); return real < STRIP.length ? real : 10 + (real % 10); };

/**
 * **رقمٌ يصعد من الصفر إلى قيمته، وخاناتُه تدور كعدّادٍ حقيقيّ** (٢٠٢٦-١٢-٢٥). ويُعاد الصعودُ كلّما ابتعد الزائرُ ورجع.
 *
 * كلُّ خانةٍ تسير وحدها من الصفر إلى رقمها وتهدأ عليه، والآحادُ آخرُ من يقف. ولا تُحسب من القيمة لحظةً بلحظة: كان ذلك يوقف الخانات بين رقمين ثمّ
 * يقلبها كلَّها معًا في الآخر، من 2,499,999 إلى 2,500,000. ومكانُ الرقم محجوزٌ كاملًا من أوّله فلا يتزحزح، والخانةُ التي لم يبلغها بعدُ باهتة.
 *
 * والقيمةُ الأخيرةُ مكتوبةٌ في الصفحة أصلًا: من لا حركةَ عنده يراها كاملة.
 */
export function RisingNumber({ value }: { value: number }) {
  const root = useRef<HTMLSpanElement>(null);
  const n = Math.floor(value);
  const digits = String(n);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cols = [...el.querySelectorAll<HTMLElement>("[data-k]")].map((c) => {
      const k = Number(c.dataset.k);
      return { c, k, strip: c.querySelector<HTMLElement>(".ad-rn-strip"), to: steps(n, k), span: 1300 + (digits.length - 1 - k) * 140 };
    });
    let raf = 0;
    let done = false;
    const paint = (t: number) => {
      let rest = false;
      for (const { c, k, strip, to, span } of cols) {
        const p = Math.min(1, Math.max(0, t / span));
        const at = to * (1 - (1 - p) ** 2.6);
        if (p < 1) rest = true;
        if (strip) strip.style.transform = `translateY(${(-at / STRIP.length) * 100}%)`;
        c.toggleAttribute("data-dim", k > 0 && at < 0.5 && Math.floor(n / 10 ** k) > 0);
      }
      return rest;
    };
    const run = () => {
      if (raf || done) return;
      const t0 = performance.now();
      const step = (t: number) => {
        const more = paint(t - t0);
        raf = more ? requestAnimationFrame(step) : 0;
        done = !more;
      };
      raf = requestAnimationFrame(step);
    };
    const reset = () => { cancelAnimationFrame(raf); raf = 0; done = false; paint(0); };
    reset();
    // يصعد حين يظهر الرقمُ نفسُه، ويعود إلى الصفر بعد أن يبتعد عن الشاشة بربعها: فلا يرى أحدٌ رجوعَه، ولا يُعاد لمن يهتزّ تمريرُه عند الحافّة
    const near = new IntersectionObserver((e) => { if (e.at(-1)?.isIntersecting) run(); }, { threshold: 0.6 });
    const gone = new IntersectionObserver((e) => { if (!e.at(-1)?.isIntersecting) reset(); }, { rootMargin: "25% 0px" });
    near.observe(el);
    gone.observe(el);
    return () => { cancelAnimationFrame(raf); near.disconnect(); gone.disconnect(); };
  }, [n, digits.length]);

  return (
    <span className="ad-rn" data-n={digits.length} role="img" aria-label={n.toLocaleString("en-US")}>
      <span ref={root} className="ad-rn-in">
        {[...digits].map((d, i) => {
          const k = digits.length - 1 - i;
          return [
            // الرقمُ الخفيُّ يعطي الخانةَ عرضَ رقمها الطبيعيّ، فلا فراغَ حول الواحد
            <span key={k} className="ad-rn-d" data-k={k}><b>{d}</b><span className="ad-rn-strip" data-d={d}>{STRIP.map((v, x) => <i key={x}>{v}</i>)}</span></span>,
            k > 0 && k % 3 === 0 ? <span key={`c${k}`} className="ad-rn-c" data-k={k}>,</span> : null,
          ];
        })}
      </span>
    </span>
  );
}
