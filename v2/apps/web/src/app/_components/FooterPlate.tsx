"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChatCircleDots, Copyright, EnvelopeSimple, SealCheck } from "@phosphor-icons/react";
import { CLUB_ACCOUNTS } from "@/lib/clubContact";
import { clubYear } from "@/lib/dates";
import { ArrowLeft } from "./glyphs";
import { InkMark } from "./PartnersInk";
import { ToTop } from "./ToTop";

const SERVICES = [
  { title: "تواصل معنا", say: "ونرد على بريدك", href: "/#contact", Icon: EnvelopeSimple },
  { title: "اسأل ديبو", say: "يجاوبك في أي وقت", href: "/deebo", Icon: ChatCircleDots },
  { title: "وثّق شهادتك", say: "برمزها أو رقمها", href: "/verify", Icon: SealCheck },
];
/** جزيرةُ التذييل: لوحٌ صافٍ والنقشُ حاشيتُه وحدها، ساكنٌ لا يتحرّك (محمد ٢٠٢٦-١٢-٢٨)، والحساباتُ تطلع حين يصل الزائر. و`solo` للرئيسية: حساباتُها تحت التوقيع */
export function FooterPlate({ solo, links }: { solo?: boolean; links: string[][] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"wait" | "go">();
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return setState("wait");
      setState("go");
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className="ad-ftr-isl" ref={ref} data-state={state} data-head-skin="inverse">
      {!solo && (
        <div className="ad-ftr-us">
          <div className="ad-ftr-id">
            <Link href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-horizontal-white.svg" alt="نادي أدِيب" />
            </Link>
            <p>نادٍ ثقافي إبداعي بجامعة الملك فيصل</p>
          </div>
          <section className="ad-ftr-fol" aria-label="حسابات أدِيب">
            <h2>تابعنا</h2>
            <ul>
              {CLUB_ACCOUNTS.map(({ place, label, href }) => (
                <li key={place}><a href={href} target="_blank" rel="noopener noreferrer"><InkMark of={place} /><span>{label}</span></a></li>
              ))}
            </ul>
          </section>
        </div>
      )}
      <ul className="ad-ftr-do">
        {SERVICES.map(({ title, say, href, Icon }) => (
          <li key={href}><Link href={href}><i><Icon /></i><span><strong>{title}</strong><span>{say}</span></span><ArrowLeft size={20} /></Link></li>
        ))}
      </ul>
      <div className="ad-ftr-low">
        <nav aria-label="روابط أدِيب"><ul>{links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></nav>
        <ToTop />
        <p><Copyright />جميع الحقوق محفوظة لنادي أدِيب {clubYear()}</p>
      </div>
    </div>
  );
}
