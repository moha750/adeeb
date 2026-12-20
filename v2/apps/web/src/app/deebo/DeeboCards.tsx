"use client";

/**
 * **بطاقاتُ الجواب** — قطعةٌ من عائلة ديبو (اعتمد محمد ١١-٢٤ أن تكون لديبو قطعُه: «المكوّناتُ التي لدينا لا تناسبه كصفحة محادثة»).
 *
 * تتدلّى من فقاعته على الأرض: ورقاتٌ بيضاء، اثنتان في الصفّ وواحدةٌ في الضيّق، بارتفاعٍ واحدٍ في الصفّ. وكلُّها شكلٌ واحد — صدرٌ، ثمّ
 * ما هي واسمُها وسطرُها، ثمّ طرفٌ يقول ما تفعله بها — **وصدرُ كلِّ نوعٍ من لغة الهويّة**: الفعاليّةُ **كعبُ يومها** قطعةً من اللوح (بصمةُ
 * التاريخ نفسُها في التذاكر)، والخبرُ صورتُه، والكتابُ غلافُه قائمًا، والشخصُ وجهُه المربّعُ المدوّر، والصفحةُ ختمُ القسم بنقشه.
 * **ولا تُقصّ معلومةٌ فيها** («الإيجازُ في الشكل لا في المعلومة»): يلتفّ السطرُ ولا ينتهي بنقاط. والشخصُ بلا صفحةٍ لا سهمَ له.
 * والبطاقةُ كلُّها رابطٌ إلى الشيء نفسِه في الموقع، فالفعلُ في طرفها («احجز مقعدك»، «صفحته») وسمٌ لا زرٌّ ثانٍ. ثلاثٌ على الأكثر (الاتّفاق).
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { BookOpen, Compass, MapPin, Newspaper } from "@phosphor-icons/react";
import { Avatar } from "@/app/dashboard/_components/Avatar";
import { dayParts } from "@/app/_ad/format";
import type { DeeboCard } from "./cards";

/** ما في طرف البطاقة: فعلٌ يُقصد، أو حالٌ تُقال، أو سهمُ الذهاب */
type End = { kind: "act"; text: string } | { kind: "state"; text: string } | { kind: "go" } | { kind: "none" };

function Shell({ href, kind, media, label, title, sub, end }: {
  href?: string; kind: DeeboCard["kind"]; media: ReactNode; label?: string; title: string; sub?: ReactNode; end: End;
}) {
  const body = (
    <>
      <span className="ad-dbo-card-media">{media}</span>
      <span className="ad-dbo-card-t">
        {label ? <small>{label}</small> : null}
        <b>{title}</b>
        {sub ? <span className="ad-dbo-card-sub">{sub}</span> : null}
      </span>
      {/* شكلٌ واحدٌ في كلّ عرض: الطرفُ تحت النصّ، ولا سهمَ للذهاب — البطاقةُ كلُّها رابطٌ ترتفع بالمرور */}
      {end.kind === "act" || end.kind === "state" ? <span className="ad-dbo-card-end" data-kind={end.kind}>{end.text}</span> : null}
    </>
  );
  return href
    ? <Link href={href} className="ad-dbo-card" data-kind={kind}>{body}</Link>
    : <div className="ad-dbo-card" data-kind={kind}>{body}</div>;
}

const img = (src: string | undefined, fallback: ReactNode) =>
  // eslint-disable-next-line @next/next/no-img-element -- صورٌ من مخازن شتّى، زينةٌ بجانب اسمها
  src ? <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="ad-dbo-card-ph" aria-hidden>{fallback}</span>;

/** كعبُ اليوم: الرقمُ كبيرًا وتحته الشهرُ بسنته — قطعةٌ من اللوح */
function Stub({ iso }: { iso: string }) {
  const { day, month } = dayParts(iso);
  return (
    <span className="ad-dbo-stub" aria-hidden>
      <b>{day}</b>
      <small>{month}</small>
    </span>
  );
}

function Card({ card }: { card: DeeboCard }) {
  switch (card.kind) {
    case "event":
      return (
        <Shell href={card.href} kind="event" media={<Stub iso={card.startsAt} />}
          label={[card.tag ?? "فعاليّة", card.timeLabel].filter(Boolean).join("، ")} title={card.title}
          sub={card.place ? <><MapPin aria-hidden /><span>{card.place}</span></> : undefined}
          end={card.past ? { kind: "state", text: "انتهت" } : card.full ? { kind: "state", text: "مكتملة" } : card.action ? { kind: "act", text: card.action.label } : { kind: "go" }} />
      );
    case "news":
      return (
        <Shell href={card.href} kind="news" media={img(card.image, <Newspaper />)}
          label={[card.tag ?? "خبر", card.dateLabel].filter(Boolean).join("، ")} title={card.title} end={{ kind: "go" }} />
      );
    case "book":
      return (
        <Shell href={card.href} kind="book" media={img(card.cover, <BookOpen />)}
          label={[card.tag ?? "من المكتبة", card.year].filter(Boolean).join("، ")} title={card.title} sub={card.author} end={{ kind: "go" }} />
      );
    case "person":
      return (
        <Shell href={card.href} kind="person" media={<Avatar name={card.name} src={card.avatar} gender={card.gender} size="lg" />}
          label={card.seat} title={card.name}
          end={card.href ? { kind: "act", text: card.gender === "female" ? "صفحتها" : "صفحته" } : { kind: "none" }} />
      );
    case "page":
      return (
        <Shell href={card.href} kind="page" media={<span className="ad-sec-ic" aria-hidden><Compass /></span>}
          label="صفحة في الموقع" title={card.title} sub={card.description} end={{ kind: "go" }} />
      );
  }
}

export function DeeboCards({ cards }: { cards: DeeboCard[] }) {
  if (!cards.length) return null;
  return (
    <div className="ad-dbo-cards" role="list">
      {cards.slice(0, 3).map((c, i) => (
        <div role="listitem" key={`${c.kind}-${"id" in c ? c.id : c.href}-${i}`}><Card card={c} /></div>
      ))}
    </div>
  );
}
