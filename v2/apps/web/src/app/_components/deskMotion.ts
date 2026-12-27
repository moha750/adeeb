/**
 * حركةُ ورقة السؤال على مكتب ديبو: الورقةُ ونصُّها شيءٌ واحد (محمد 2026-12-27).
 *
 * ورقةُ الرفّ نفسُها تكبر وتصعد إلى المكتب، وكلماتُ سؤالها تنزلق كلمةً كلمةً إلى موضعها فيه، والجوابُ مكتوبٌ عليها
 * وهي تكبر. لا انقلابَ يقطع القراءة، ولا نصَّ يتأخّر عن ورقته. والإغلاقُ هو نفسُه معكوسًا.
 * ولا شيءَ يُمطّ: الورقةُ بقياسها الأخير من أوّل لحظة، ونافذةُ القصّ وحدها تتّسع، فالزوايا والحروفُ لا تتشوّه.
 */
const OPEN = 600, CLOSE = 500;
/** كم تنتظر الراجعةُ حتى تغطّيها القادمة. وعلى الجوّال أطول، فوراءها ديبو كلُّه */
const LATER = 120, LATER_PHONE = 280;
const EASE = "cubic-bezier(.35, .2, .1, 1)";

const words = (el: Element) => [...el.querySelectorAll<HTMLElement>("[data-word]")];

/** اللقطتان: على الرفّ، وعلى المكتب. وما بينهما منحنًى واحدٌ لكلّ القطع فلا تسبق قطعةٌ أختَها */
function morph(card: HTMLElement, slot: HTMLElement) {
  const paper = card.querySelector<HTMLElement>(".ad-dsk-ans")!, li = slot.parentElement!;
  const b = paper.getBoundingClientRect(), a = slot.getBoundingClientRect();
  /* ذيلُ ورقة الرفّ خلف شفته لا يُرى، فتبدأ النافذةُ بما يُرى منها */
  const lip = parseFloat(getComputedStyle(li, "::after").height) || 0;
  const h = Math.min(a.height, li.getBoundingClientRect().bottom - lip - a.top);
  const dx = a.right - b.right, dy = a.top - b.top;
  const root = getComputedStyle(card), small = root.getPropertyValue("--ad-r-sm").trim(), big = root.getPropertyValue("--ad-r-ctl").trim();
  const from = words(slot);
  return {
    paper,
    rack: { transform: `translate(${dx}px, ${dy}px)`, clipPath: `inset(0px 0px ${b.height - h}px ${b.width - a.width}px round ${small} ${small} 0px 0px)` },
    desk: { transform: "translate(0px, 0px)", clipPath: `inset(0px 0px 0px 0px round ${big} ${big} ${big} ${big})` },
    words: words(paper).map((el, i) => {
      const w = from[i].getBoundingClientRect(), t = el.getBoundingClientRect();
      const x = w.left + w.width / 2 - t.left - t.width / 2 - dx, y = w.top + w.height / 2 - t.top - t.height / 2 - dy;
      return {
        el,
        side: [{ translate: `${x}px 0px` }, { translate: "0px 0px" }],
        rise: [{ color: getComputedStyle(slot).color, transform: `translateY(${y}px) scale(${w.height / t.height})` }, { color: getComputedStyle(el).color, transform: "translateY(0px) scale(1)" }],
      };
    }),
    rest: [...paper.querySelectorAll<HTMLElement>("strong, ol, p, .ad-dsk-stub > *")],
  };
}

export function openPaper(card: HTMLElement, slot: HTMLElement): void {
  const m = morph(card, slot), time = { duration: OPEN, easing: EASE };
  m.paper.animate([m.rack, m.desk], time);
  /* كلماتُ السطر الثاني تمضي جانبًا قبل أن تصعد، فلا تركب على كلمات السطر الأوّل */
  m.words.forEach((w) => { w.el.animate(w.side, { ...time, duration: OPEN * 0.55 }); w.el.animate(w.rise, time); });
  card.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { pseudoElement: "::before", duration: OPEN * 0.35, delay: OPEN * 0.5, easing: "ease-out", fill: "backwards" });
  /* الجوابُ يُكتب والورقةُ تكبر، ويتمّ قبل أن تسكن */
  m.rest.forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN * 0.45, delay: OPEN * 0.08, easing: "ease-out", fill: "backwards" }));
}

/** تنتظر لحظةً حتى تغطّيها أختُها القادمة، فلا يبقى المكتبُ خاليًا بينهما */
export function closePaper(card: HTMLElement, slot: HTMLElement, wait: "none" | "desk" | "phone", done: () => void): () => void {
  const m = morph(card, slot), time: KeyframeAnimationOptions = { duration: CLOSE, delay: { none: 0, desk: LATER, phone: LATER_PHONE }[wait], easing: EASE, fill: "both" };
  m.words.forEach((w) => {
    w.el.animate([...w.side].reverse(), { ...time, duration: CLOSE * 0.6, delay: +time.delay! + CLOSE * 0.12 });
    w.el.animate([...w.rise].reverse(), { ...time, duration: CLOSE * 0.8 });
  });
  card.animate([{ transform: "none" }, { transform: "scaleX(0)" }], { ...time, pseudoElement: "::before", duration: 90 });
  m.rest.forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { ...time, duration: CLOSE * 0.3, easing: "ease-out" }));
  const a = m.paper.animate([m.desk, m.rack], time);
  a.onfinish = done;
  return () => { a.onfinish = null; };
}

/** ورقةُ «اكتب سؤالك» لا أصلَ لها على الرفّ: تصعد من سطح المكتب بنصّها كلِّه */
export function risePaper(card: HTMLElement): void {
  card.animate([{ transform: "translateY(28px) scale(.96)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], { duration: OPEN, easing: EASE });
}
/** وتغيب من حيث جاءت. نسخةٌ تذهب وتُحذف، فالأصلُ رحل مع حالته */
export function sinkPaper(card: HTMLElement): void {
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  ghost.querySelectorAll("[id], [for]").forEach((x) => { x.removeAttribute("id"); x.removeAttribute("for"); });
  card.parentElement!.prepend(ghost);
  ghost.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(20px) scale(.97)", opacity: 0 }], { duration: 260, delay: LATER, easing: "ease-out", fill: "both" }).onfinish = () => ghost.remove();
}
