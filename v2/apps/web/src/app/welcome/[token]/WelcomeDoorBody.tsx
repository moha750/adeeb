"use client";

/**
 * **«مبروك قبولك» بابًا** (محمد ٢٠٢٦-١٢-١٣، اعتمده بدل صفحة «القراءة» العامّة بالرأس والتذييل) — الصفحةُ لا يزورها إلّا صاحبُها، فهي من أبواب الحساب
 * (`DoorShell`، قاعدةُ «كلُّ صفحةٍ تخصّ حسابَ زائرها وحدَه بابٌ لا صفحة»): اللوحُ بديبو يحتفل وقولِه باسمه، والورقةُ بجانبه فيها
 * البوستُ باسمه، و«ادخل بوّابتك» الزرُّ الكبير (ومن لم يكمل سجلَّه يأخذه إلى «أكمل سجلّك» وحده)، و«احفظ البوست». والبالوناتُ كما هي.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Buildings, CalendarBlank, IdentificationBadge, SignIn, Sparkle } from "@phosphor-icons/react";
import { DownloadSimple } from "@/app/_components/glyphs";
import { renderWelcomeCard, saveWelcomeCard, type WelcomeData } from "@/lib/welcome/card";
import { AdBalloons } from "@/app/_ad/balloons";
import { AdNote } from "@/app/_ad/primitives";
import { AdLine } from "@/app/_ad/account";
import { Btn, Head } from "@/app/_door/parts";

const OCCASION: Record<NonNullable<WelcomeData["occasion"]>, string> = {
  join: "قبولك في نادي أدِيب", seat: "منصبك الجديد", acting: "تكليفك", win: "فوزك بالمقعد",
};

export function WelcomeDoorBody({ w }: { w: WelcomeData }) {
  const [src, setSrc] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    renderWelcomeCard(w).then((b) => {
      url = URL.createObjectURL(b);
      if (alive) setSrc(url);
    }, () => {});
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [w]);

  const save = async () => {
    if (busy) return;
    setBusy(true); setErr(null);
    try { await saveWelcomeCard(w); } catch (e) { setErr(e instanceof Error ? e.message : "تعذّر حفظ البوست."); } finally { setBusy(false); }
  };

  return (
    <>
      <AdBalloons on />
      {/* **البوستُ بطلُ الورقة** (محمد ٢٠٢٦-١٢-٢٠: «الصورة تظهر صغيرة مقارنة بالمحتوى»): في العريض يقف بطول الورقة، والرأسُ والزرّان
          عمودٌ بجانبه في وسط ارتفاعه؛ وفي الضيّق الرأسُ ثمّ البوستُ ثمّ الزرّان. والزرّان بمقاسٍ واحد */}
      <div className="door-welcome">
        <Head kicker={`من ${w.from}`} sub={w.seat ? `${w.date}، ${w.seat}` : w.date /* القبولُ في أدِيب لا في لجنة (محمد ٢٠٢٦-١٢-١٩): لجنتُه سطرٌ في «مسيرتي» بعده */}>تهنئتك باسمك</Head>
        {/* eslint-disable-next-line @next/next/no-img-element -- صورةٌ يرسمها المتصفّح (رابطُ blob) */}
        {src ? <img className="ad-irfan-paper door-welcome-post" src={src} alt={`تهنئة ${w.name}`} /> : <span className="ad-irfan-paper door-welcome-post" aria-hidden />}
        {/* **سطورُ التهنئة** في العريض (محمد ٢٠٢٦-١٢-٢٠: «المساحاتُ الفارغة الكبيرة هي المزعجة»): العمودُ بجانب البوست يمتدّ بطوله، فيملأ
            وسطَه ما تقوله التهنئةُ سطورًا (المناسبة، والمنصب، والتاريخ، ومن)، بدل فراغٍ بين العنوان والزرّين. وفي الضيّق يقولها سطرُ الرأس */}
        <div className="door-pick door-welcome-facts">
          <ul className="ad-lines">
            <AdLine icon={<Sparkle />} k="المناسبة" v={OCCASION[w.occasion ?? "join"]} />
            <AdLine icon={<IdentificationBadge />} k={w.occasion === "acting" ? "التكليف" : "المنصب"} v={w.seat ?? "عضو أدِيب"} />
            <AdLine icon={<CalendarBlank />} k="التاريخ" v={w.date} />
            <AdLine icon={<Buildings />} k="من" v={w.from} />
          </ul>
        </div>
        {/* **الزرّان كلٌّ تحت عموده** (محمد ٢٠٢٦-١٢-٢٢: «كلُّ شيءٍ متوازٍ بصريًّا»): «احفظ البوست» تحت البوست الذي يحفظه، و«ادخل بوّابتك» تحت
            السطور على خطّه، فيبدأ العمودان من خطٍّ وينتهيان عند خطّ. وفي الضيّق يعودان واحدًا تحت الآخر كما اعتُمد */}
        <div className="door-welcome-acts">
          <Link href="/dashboard" className="ad-btn ad-btn-fill ad-btn-lg"><SignIn aria-hidden />ادخل بوّابتك</Link>
        </div>
        <div className="door-welcome-save">
          <Btn variant="ghost" size="lg" loading={busy} onClick={save} icon={<DownloadSimple />}>احفظ البوست</Btn>
        </div>
        {err ? <div className="door-welcome-note"><AdNote tone="bad" title={err} onClose={() => setErr(null)} /></div> : null}
      </div>
    </>
  );
}
