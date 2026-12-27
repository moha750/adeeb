"use client";

/**
 * «تواصل معنا»: يصل ظرفٌ مغلقٌ بختم أدِيب فينفتح، وتطلع منه ورقةٌ يكتب عليها الزائر. وحين يرسلها تنزل فيه وينطوي عليها ويُختم، ويُكتب الخبرُ عليه.
 *
 * والحركةُ تقول الحقيقة: ينغلق الظرفُ حين يُضغط الإرسال، **ولا يُختم حتى تصل الرسالةُ فعلًا**. فإن تعذّرت انفتح وعادت الورقةُ بما كُتب عليها، وعليها ختمٌ أحمر «ما وصلت رسالتك».
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { PaperPlaneTilt } from "@phosphor-icons/react";
import { AdButton } from "@/app/_ad/primitives";
import { ArrowCounterClockwise } from "@/app/_components/glyphs";
import { TurnstileWidget, useTurnstileWait } from "@/app/_components/Turnstile";
import { sendContactMessage, type ContactResult } from "@/app/_components/contact-actions";
import { EMAIL_HINT, isEmail } from "@/lib/fieldFormats";
import { firstNameOf } from "@/lib/personName";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
/** ما يكفي أن تنزل الورقةُ وينطبق الظرف، فلا يسبق الختمُ إغلاقَه مهما أسرع الخادم */
const SHUT = 1300;
const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
const BLANK = { name: "", email: "", subject: "", message: "" };
type Letter = typeof BLANK;
type Bad = Partial<Record<keyof Letter, string>>;

/** الحدودُ نفسُها في `contact-actions.ts`، تُقال هنا على السطر الذي ينقصه شيء */
function check(l: Letter): Bad {
  const bad: Bad = {};
  if (!l.message.trim()) bad.message = "اكتب رسالتك أولًا";
  else if (l.message.trim().length < 10) bad.message = "رسالتك قصيرة، زدنا شوي";
  if (l.name.trim().length < 2) bad.name = "اكتب اسمك";
  if (!l.email.trim()) bad.email = "اكتب بريدك عشان يوصلك الرد";
  else if (!isEmail(l.email.trim())) bad.email = EMAIL_HINT;
  return bad;
}

export function ContactLetter() {
  const [at, setAt] = useState<"closed" | "open" | "shut" | "sealed">("closed");
  const [letter, setLetter] = useState(BLANK);
  const [bad, setBad] = useState<Bad>({});
  const [failed, setFailed] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const waitToken = useTurnstileWait(token, !!SITE_KEY);
  const root = useRef<HTMLDivElement>(null), face = useRef<HTMLDivElement>(null), form = useRef<HTMLFormElement>(null), said = useRef<HTMLParagraphElement>(null), foot = useRef<HTMLDivElement>(null);
  const id = useId();

  /* يصل الظرفُ مغلقًا بختمه، ولا ينفتح حتى يظهر أكثرُه ويراه الزائر لحظة. مرّةً واحدة */
  const unseal = () => setAt((s) => (s === "closed" ? "open" : s));
  useEffect(() => {
    let t = 0;
    const io = new IntersectionObserver((e) => {
      window.clearTimeout(t);
      if (e.at(-1)?.isIntersecting) t = window.setTimeout(() => { io.disconnect(); unseal(); }, 900);
    }, { threshold: 0.85 });
    if (face.current) io.observe(face.current);
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, []);

  const write = (k: keyof Letter) => ({
    id: `${id}-${k}`,
    name: k,
    value: letter[k],
    "aria-invalid": !!bad[k] || undefined,
    "aria-describedby": bad[k] ? `${id}-${k}-bad` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setLetter((l) => ({ ...l, [k]: e.target.value }));
      if (bad[k]) setBad((b) => ({ ...b, [k]: undefined }));
    },
  });
  const wrong = (k: keyof Letter) => (bad[k] ? <em id={`${id}-${k}-bad`} role="alert">{bad[k]}</em> : null);

  async function post(e: FormEvent) {
    e.preventDefault();
    if (at !== "open") return;
    const now = check(letter);
    setBad(now);
    setFailed("");
    const first = (["message", "name", "email"] as const).find((k) => now[k]);
    if (first) {
      const line = form.current?.querySelector<HTMLElement>(`[name="${first}"]`);
      line?.focus({ preventScroll: true });
      line?.scrollIntoView({ block: "center", behavior: smooth() });
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur();
    setAt("shut");
    if ((root.current?.getBoundingClientRect().top ?? 0) < 0) root.current?.scrollIntoView({ behavior: smooth() });
    const shut = new Promise((r) => setTimeout(r, SHUT));
    let r: ContactResult;
    try {
      const turnstileToken = await waitToken();
      r = SITE_KEY && !turnstileToken ? { ok: false, message: "ما قدرنا نتأكد من الاتصال. كلامك محفوظ هنا، جرّب مرة ثانية." } : await sendContactMessage({ ...letter, turnstileToken });
    } catch {
      r = { ok: false, message: "كلامك محفوظ هنا. تأكد من اتصالك وجرّب مرة ثانية." };
    }
    await shut;
    if (SITE_KEY) { setToken(null); setReset((n) => n + 1); }
    if (!r.ok) { setFailed(r.message); setAt("open"); setTimeout(() => foot.current?.scrollIntoView({ block: "nearest", behavior: smooth() }), SHUT); return; }
    const all = root.current, more = all?.lastElementChild;
    if (all && more instanceof HTMLElement) all.style.setProperty("--ltr-cut", `${Math.max(0, all.offsetHeight - more.offsetTop - more.offsetHeight)}px`);
    setAt("sealed");
    setTimeout(() => { said.current?.focus({ preventScroll: true }); face.current?.scrollIntoView({ block: "nearest", behavior: smooth() }); }, 500);
  }
  const again = () => { setLetter((l) => ({ ...l, subject: "", message: "" })); setAt("open"); };

  const away = at === "shut" || at === "sealed";
  return (
    <div className="ad-ltr" data-at={at} ref={root}>
      <div className="ad-ltr-rig" onFocusCapture={unseal}>
        <i className="ad-ltr-in" aria-hidden="true" />
        <div className="ad-ltr-flap" aria-hidden="true">
          <i className="ad-ltr-lining" /><i className="ad-ltr-edge" /><i className="ad-ltr-out" />
          {/* eslint-disable @next/next/no-img-element */}
          <span className="ad-ltr-seal"><img src="/brand/seal-wax.webp" alt="" width={420} height={420} draggable={false} /><img src="/brand/seal.webp" alt="" width={420} height={420} draggable={false} /></span>
        </div>
        <form className="ad-ltr-mail" ref={form} onSubmit={post} noValidate inert={away}>
          <div className="ad-ltr-sheet">
            <p className="ad-ltr-to">إلى نادي أدِيب</p>
            <label className="ad-ltr-ln" data-bad={!!bad.subject || undefined}><span>الموضوع</span><input type="text" maxLength={120} placeholder="اختياري" {...write("subject")} /></label>
            <div className="ad-ltr-body" data-bad={!!bad.message || undefined}>
              <textarea aria-label="رسالتك" rows={3} maxLength={4000} placeholder="اكتب رسالتك هنا" required {...write("message")} />{wrong("message")}
            </div>
            <label className="ad-ltr-ln" data-bad={!!bad.name || undefined}><span>من</span><input type="text" autoComplete="name" maxLength={80} placeholder="اسمك" required {...write("name")} />{wrong("name")}</label>
            <label className="ad-ltr-ln" data-bad={!!bad.email || undefined}><span>نرد عليك على</span><input type="email" inputMode="email" autoComplete="email" maxLength={160} placeholder="بريدك الإلكتروني" dir={letter.email ? "ltr" : undefined} required {...write("email")} />{wrong("email")}</label>
            <div className="ad-ltr-send" ref={foot}>
              {failed ? <p role="alert"><strong>ما وصلت رسالتك</strong>{" "}<span>{failed}</span></p> : null}
              {SITE_KEY ? <TurnstileWidget siteKey={SITE_KEY} onToken={setToken} resetSignal={reset} /> : null}
              <AdButton variant="fill" size="lg" icon={failed ? <ArrowCounterClockwise /> : <PaperPlaneTilt />} onClick={() => form.current?.requestSubmit()}>{failed ? "أعد الإرسال" : "أرسل رسالتك"}</AdButton>
            </div>
          </div>
          <button type="submit" hidden />
        </form>
        <div className="ad-ltr-front" ref={face}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <linearGradient id="ad-ltr-g1" x2="0" y2="1"><stop /><stop offset="1" /></linearGradient>
            <linearGradient id="ad-ltr-g2" x2="0" y2="1"><stop /><stop offset="1" /></linearGradient>
            <path fill="url(#ad-ltr-g1)" d="M0 0 L2.5 0.946 L5 1.89 L7.5 2.84 L10 3.78 L12.5 4.72 L15 5.67 L17.5 6.61 L20 7.55 L22.5 8.49 L25 9.43 L27.5 10.4 L30 11.3 L32.5 12.2 L35 13.2 L37.5 14.1 L40 15 L42.5 15.8 L45 16.7 L47.5 17.3 L50 17.6 L52.5 17.3 L55 16.7 L57.5 15.8 L60 15 L62.5 14.1 L65 13.2 L67.5 12.2 L70 11.3 L72.5 10.4 L75 9.43 L77.5 8.49 L80 7.55 L82.5 6.61 L85 5.67 L87.5 4.72 L90 3.78 L92.5 2.84 L95 1.89 L97.5 0.946 L100 0 V100 H0 Z" />
            <path fill="url(#ad-ltr-g2)" d="M0 100 L49 23.2 Q50 21.6 51 23.2 L100 100" />
          </svg>
        </div>
        <div className="ad-ltr-done">
          <p ref={said} tabIndex={-1} aria-live="polite">{at === "sealed" ? `وصلتنا رسالتك يا ${firstNameOf(letter.name.trim()) || letter.name.trim()}` : ""}</p>
          {at === "sealed" ? <span>نرد عليك على <bdi>{letter.email.trim()}</bdi></span> : null}
        </div>
      </div>
      <div className="ad-ltr-more" inert={at !== "sealed"}><AdButton icon={<ArrowCounterClockwise />} onClick={again}>اكتب رسالة ثانية</AdButton></div>
    </div>
  );
}
