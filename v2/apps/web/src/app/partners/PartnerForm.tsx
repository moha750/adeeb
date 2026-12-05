"use client";

import { useState } from "react";
import { At, Buildings, ChatText, Envelope, Handshake, PaperPlaneTilt, User } from "@phosphor-icons/react";
import { Field, Textarea } from "@adeeb/design-system";
import { PencilSimple } from "@/app/_components/glyphs";
import { AdButton, AdNote } from "@/app/_ad/primitives";
import { FormHint, FormSection } from "@/app/_ad/form";
import { TurnstileWidget } from "@/app/_components/Turnstile";
import { sendContactMessage } from "@/app/_components/contact-actions";
import { emailError, isEmail } from "@/lib/fieldFormats";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/**
 * **نموذجُ الشراكة** (محمد ٢٠٢٦-١٢-٠٥: النموذجُ مكانَ زرَّي واتساب والبريد): بابُ «تواصل معنا» نفسُه (`sendContactMessage` بدرع Turnstile)،
 * فتصل الرسالةُ غرفةَ الرسائل وإشعارَها كأيّ رسالة، وموضوعُها «شراكة: الجهة» فتُعرف من بين الرسائل. وبقطع قالب النموذج في الهويّة لا بالنموذج القديم.
 */
export function PartnerForm() {
  const [f, setF] = useState({ name: "", org: "", email: "", message: "" });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [ts, setTs] = useState<string | null>(null);
  const [tsReset, setTsReset] = useState(0);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function send() {
    setTouched(true);
    if (!f.name.trim() || !f.org.trim() || !f.email.trim() || !f.message.trim()) return setErr("اكتب اسمك وجهتك وبريدك ورسالتك.");
    if (!isEmail(f.email)) return setErr("البريد غير صحيح.");
    if (TURNSTILE_SITE_KEY && !ts) return setErr("نتأكّد أنّك لست روبوتًا، انتظر لحظة ثمّ أرسل.");
    setBusy(true); setErr("");
    const r = await sendContactMessage({ name: f.name, email: f.email, subject: `شراكة: ${f.org.trim()}`, message: f.message, turnstileToken: ts ?? undefined });
    setBusy(false); setTs(null); setTsReset((n) => n + 1);
    if (!r.ok) return setErr(r.message);
    setDone(true);
  }

  if (done) {
    return (
      <AdNote tone="ok" live title="وصلتنا رسالتك" icon={<Handshake />}
        action={<AdButton onClick={() => { setDone(false); setF({ name: "", org: "", email: "", message: "" }); setTouched(false); }} icon={<PaperPlaneTilt />}>رسالة أخرى</AdButton>}>
        شكرًا لك، نعود إليك قريبًا.
      </AdNote>
    );
  }

  return (
    <>
      <FormSection icon={<Handshake />} title="لنصنع أثرًا معًا" sub="أخبرنا بجهتك وبما تريد، ونصمّم معك الشراكةَ التي تناسبك.">
        <div className="form-grid">
          <Field label="اسمك" icon={<User />} innerIcon={<PencilSimple />} placeholder="اكتب اسمك" value={f.name} onChange={set("name")} required />
          <Field label="الجهة" icon={<Buildings />} innerIcon={<PencilSimple />} placeholder="اسم الشركة أو الجهة" value={f.org} onChange={set("org")} required />
          <Field className="form-full" label="البريد الإلكترونيّ" icon={<Envelope />} innerIcon={<At />} placeholder="name@company.sa" type="email" charset="latin"
            value={f.email} onChange={set("email")} onBlur={() => setTouched(true)} error={emailError(f.email, touched)} required />
          <Textarea className="form-full" label="رسالتك" icon={<ChatText />} innerIcon={<PencilSimple />} placeholder="ما الذي تودّ أن نصنعه معًا؟" rows={5}
            value={f.message} onChange={set("message")} required />
          {err ? <FormHint tone="bad">{err}</FormHint> : null}
        </div>
      </FormSection>
      {TURNSTILE_SITE_KEY ? <TurnstileWidget siteKey={TURNSTILE_SITE_KEY} onToken={setTs} resetSignal={tsReset} /> : null}
      <AdButton variant="fill" size="lg" icon={<PaperPlaneTilt />} busy={busy} onClick={send}>أرسل رسالتك</AdButton>
    </>
  );
}
