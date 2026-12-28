"use client";

import { setText } from "@/lib/setText";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Newspaper } from "@phosphor-icons/react";
import { AdButton } from "@/app/_ad/primitives";
import { CaretDown, CaretUp } from "@/app/_components/glyphs";

export type FrontNews = { id: string; title: string; summary: string | null; cover: string | null; date: string; by: string | null; href: string };
/** ترويسةُ الجريدة: يومُ أحدث خبرٍ (لا تاريخُ اليوم، فلا تبدو جريدةً يوميّةً بأخبارٍ قديمة)، وعددُ الأخبار المنشورة منذ أوّلها. */
export type Issue = { day: string; date: string; hijri: string; count: string; since: string };

// eslint-disable-next-line @next/next/no-img-element -- أغلفةٌ من مخازن شتّى، وزينةٌ: العنوانُ مكتوبٌ بجانبها
const Photo = ({ src }: { src: string | null }) => <span className="ad-nwj-pic">{src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Newspaper aria-hidden />}</span>;

/** الشرحُ سطران: يُقصّ عند آخر كلمةٍ كاملة (قصُّ المتصفّح يقطع الكلمةَ من نصفها)، وقبل أن يعمل يكفيه قصُّ `ad.css`. وهامشُ القياس لذيول الحروف: تنزل عن سطرها ولا تعدّ سطرًا ثالثًا. */
const clip = (p: HTMLElement) => {
  const text = (p.dataset.full ??= p.textContent ?? "");
  const words = text.split(" ");
  setText(p, text);
  while (p.scrollHeight > p.clientHeight * 1.3 && words.pop()) setText(p, `${words.join(" ").replace(/[^\p{L}\p{N}»)]+$/u, "")}…`);
};

/**
 * **جريدةُ أدِيب: «آخر الأخبار» في الرئيسية** — جريدةٌ مطويّة: على نصفها الأعلى اسمُها والخبرُ الأحدث، وفي الأسفل بقيّةُ الأخبار.
 * في المكتب واللوحيّ تنفتح طيّتُها مرّةً واحدةً عند الوصول إليها ثمّ تسكن، وفي الجوّال تُفتح بضغطة (نصفُها الأسفل مائلٌ تحت الطيّة
 * يقول إنّ تحته أخبارًا). وعلى جانبي الاسم «أذنا الجريدة»: يومُ أحدث خبرٍ وجملةُ «نشرنا كذا خبرًا منذ كذا» (لا «العدد»: هو في الصحف رقمُ الإصدار)، وفي الجوّال سطرٌ واحدٌ بين خطّي الترويسة. وما لم تعمل الحركةُ فهي مفتوحة: لا خبرَ يختفي خلفها.
 */
export function NewsPaper({ items, issue }: { items: FrontNews[]; issue: Issue }) {
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const low = useRef<HTMLUListElement>(null);
  // المكتب: `rest` مفتوحةٌ بلا حركة، و`shut` مطويّةٌ تنتظر الوصول، و`open` انفتحت. والجوّال: `tap` وحده يحكم
  const [stage, setStage] = useState<"rest" | "shut" | "open">("rest");
  const [tap, setTap] = useState(false);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const clipAll = () => low.current?.querySelectorAll<HTMLElement>("li > p").forEach(clip);
    const size = new ResizeObserver(() => {
      clipAll();
      setNarrow(el.offsetWidth < 640);
      // موضعُ الطيّة وطولُ النصف الأسفل: عليهما تُفتح الورقةُ وظلُّها معًا
      el.style.setProperty("--fold", `${top.current?.offsetHeight ?? 0}px`);
      if (low.current) el.style.setProperty("--low", `${low.current.offsetHeight}px`);
    });
    size.observe(el);
    document.fonts?.ready.then(clipAll);
    let io: IntersectionObserver | undefined;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // تُطوى إن كانت تحت الشاشة وحدها، فلا يرى أحدٌ جريدةً مفتوحةً تنطوي أمامه
    if (!still && fold.current && el.getBoundingClientRect().top > innerHeight) {
      setStage("shut");
      io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStage("open"); io?.disconnect(); } }, { rootMargin: "0px 0px -18% 0px" });
      io.observe(fold.current); // تنفتح حين يصل خطُّ الطيّ نفسُه إلى العين، لا رأسُ الجريدة
    }
    return () => { size.disconnect(); io?.disconnect(); };
  }, []);

  const [lead, ...others] = items.slice(0, 5);
  if (!lead) return null;
  const all = (at: string) => <div className={`ad-nwj-all is-${at}`}><AdButton size={at === "foot" ? "lg" : undefined} href="/news" icon={<Newspaper />}>كل الأخبار</AdButton></div>;
  return (
    <div className="ad-nwj-room">
      <div ref={root} className="ad-nwj" data-stage={stage} data-tap={tap || undefined}>
        <span className="ad-nwj-under" aria-hidden />
        <div ref={top} className="ad-nwj-top">
          <header className="ad-nwj-mast">
            <h2 className="ad-nwj-name" aria-label="أخبار أدِيب"><span aria-hidden>أخبار أدِيب</span></h2>
            <p className="ad-nwj-ear is-day"><span>{issue.day}</span> <b>{issue.date}</b> <span>{issue.hijri}</span></p>
            <p className="ad-nwj-ear is-no"><span>نشرنا</span> <b>{issue.count}</b> <span>{issue.since}</span></p>
            {all("mast")}
          </header>
          <article className="ad-nwj-lead">
            <Photo src={lead.cover} />
            <div>
              <h3><Link href={lead.href}><span>{lead.title}</span></Link></h3>
              {lead.summary ? <p>{lead.summary}</p> : null}
              <small>{lead.by ? `${lead.date}، ${lead.by}` : lead.date}</small>
            </div>
          </article>
        </div>
        {others.length ? (
          <>
            <div className="ad-nwj-tab">
              <AdButton icon={tap ? <CaretUp /> : <CaretDown />} onClick={() => setTap(!tap)}>{tap ? "اطوِ الجريدة" : "افتح بقية الأخبار"}</AdButton>
            </div>
            <div ref={fold} className="ad-nwj-fold">
              <ul ref={low} className="ad-nwj-low" data-count={others.length} inert={narrow && !tap}>
                {others.map((n) => (
                  <li key={n.id}>
                    <Photo src={n.cover} />
                    <h3><Link href={n.href}><span>{n.title}</span></Link></h3>
                    {n.summary ? <p>{n.summary}</p> : null}
                    <small>{n.date}</small>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : null}
      </div>
      {all("foot")}
    </div>
  );
}
