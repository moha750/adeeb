import "@adeeb/design-system/ad.css";
import { notFound } from "next/navigation";
import { MailFrame } from "@/app/dashboard/system/email/MailFrame";
import { AdNote } from "@/app/_ad/primitives";
import { renderNoteEmail } from "@/lib/notifications/render";
import { kindOf } from "@/lib/notifications/catalog";
import { emailKindOf } from "@/lib/email/kinds";
import { asSeenIn, renderLayout } from "@/lib/email/layout";

/** مختبر (لا يُرفع، ٢٠٢٦-١٢-١٣): بريدُ «مبروك قبولك» مرسومًا بقالبه كما يصل، لها وله. لا يُرسَل شيء. */
export const metadata = { title: "معاينة: بريد مبروك قبولك" };

export default function GiftMailLab() {
  if (process.env.NODE_ENV === "production") notFound();
  const sample = kindOf("membership.gifted")?.sample;
  const mails = ([["female", "ريم عبدالله الخالدي"], ["male", "عبدالرحمن صالح العمر"]] as const).map(([g, name]) => {
    const d = renderNoteEmail("membership.gifted", "member", sample, g, name);
    const c = emailKindOf("notify.note")!.render(d);
    return { g, subject: c.subject, html: asSeenIn(renderLayout(c).html, "phone") };
  });
  return (
    <main className="ad-rlab">
      <AdNote tone="warn" label="معاينة" title="بريد «مبروك قبولك» كما يصل، ولا يُرسَل شيء" />
      <div className="ad-rlab-row">
        {mails.map((m) => (
          <section key={m.g} className="ad-rlab-case">
            <p className="ad-rlab-c">{m.g === "female" ? "لها" : "له"}، الموضوع: {m.subject}</p>
            <MailFrame html={m.html} title={m.subject} />
          </section>
        ))}
      </div>
    </main>
  );
}
