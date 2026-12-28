"use client";

import { useRef, useState, type CSSProperties } from "react";
import { useInView } from "@adeeb/design-system";
import { toLatinDigits } from "@adeeb/core/digits";
import { useMediaFlag } from "@/lib/useMediaFlag";
import { WorkLightbox, type Work } from "./WorkLightbox";

const COLS = 3;
const DURATIONS = ["36s", "46s", "32s"]; // سرعات متفاوتة لحيوية أعلى

/** معرض «إبداعاتنا»: جدار حيّ بأعمدة متعاكسة الاتجاه. البطاقة كلّها رابط،
 *  ومن لا رابط له يُفتح في عارض (lightbox). يتوقّف العمود عند مرور الماوس.
 *
 *  ويدور ما دام طرفٌ منه في الشاشة، ويقف حين يغيب كلُّه: كان يدور منذ التحميل إلى آخر
 *  الزيارة فيُثقل الجوّال (٢٠٢٦-١٢-٢٧). */
export function WorksWall({ works }: { works: Work[] }) {
  const [box, setBox] = useState<Work | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  const seen = useInView(wall, { start: 0.01 });

  // توزيع دائري على الأعمدة. وعلى الجوّال عمودان تتوزّع عليهما الأعمالُ كلُّها:
  // إخفاءُ العمود الثالث وحده كان يُخفي ثلثَها معه.
  const narrow = useMediaFlag("(max-width: 767.98px)");
  const cols = narrow ? 2 : COLS;
  const columns: Work[][] = Array.from({ length: cols }, () => []);
  works.forEach((w, i) => columns[i % cols].push(w));

  return (
    <>
      <div ref={wall} className={seen ? undefined : "is-away"}>
      <div className="works-wall-mask grid h-[560px] grid-cols-2 gap-4 md:grid-cols-3">
        {columns.map((col, ci) => (
          <div
            key={ci}
            className={"works-col overflow-hidden" + (ci === 2 ? " hidden md:block" : "")}
          >
            <div
              className="works-track flex flex-col"
              style={
                {
                  "--dur": DURATIONS[ci],
                  animationDirection: ci % 2 === 1 ? "reverse" : "normal",
                } as CSSProperties
              }
            >
              {/* مضاعفة العناصر مرّتين لحلقة تمرير سلسة */}
              {[...col, ...col].map((w, k) => (
                <WorkTile key={`${w.id}-${k}`} w={w} onOpen={() => setBox(w)} />
              ))}
            </div>
          </div>
        ))}
      </div>
      </div>

      <WorkLightbox work={box} onClose={() => setBox(null)} />
    </>
  );
}

function WorkTile({ w, onOpen }: { w: Work; onOpen: () => void }) {
  const inner = (
    <>
      {w.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={w.image_url}
          alt={w.title}
          loading="lazy"
          // صورُ «قوقل درايف» (`lh3.googleusercontent.com/d/…`) تُردّ إن حملت رابطَ صفحتنا مرجعًا — فثلاثٌ من الأعمال كانت
          // خاناتٍ فارغةً في الصفحة الرئيسيّة (٢٠٢٦-١١-٠٢). بلا مرجعٍ تُحمَّل
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
      ) : (
        <div className="h-full w-full bg-navy-100" />
      )}
      {/* الصورةُ كلُّها تُضغط، فلا سهمَ فوقها. والاسمُ وأرضُه في `ad.css` */}
      <div aria-hidden className="ad-wk-shade" />
      <div className="ad-wk-cap">
        {w.category ? <span>{toLatinDigits(w.category)}</span> : null}
        <h3 className="font-display text-base font-bold leading-snug">{toLatinDigits(w.title)}</h3>
      </div>
    </>
  );

  // hamish سفليّ ثابت (بدل gap) ليتطابق النصفان المكرّران ويصير التمرير سلسًا بلا قفزة
  const base =
    "group relative block h-52 shrink-0 overflow-hidden rounded shadow-lg ring-1 ring-navy-950/5 mb-4";

  return w.link_url ? (
    <a
      href={w.link_url}
      target="_blank"
      rel="noopener noreferrer"
      className={base}
      title={w.title}
    >
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onOpen} className={`${base} w-full`} title={w.title}>
      {inner}
    </button>
  );
}
