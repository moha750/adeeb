"use client";

/**
 * **نافذةُ «أُهديت العضويّة»** (محمد ٢٠٢٦-١٢-١٠، طلبُ الموارد البشريّة): بعد «إهداء» لا تُغلق النافذةُ بنخبٍ صغير، بل تقول ما حدث
 * ولمن، وفيها البوستُ الذي سيراه، وفعلان: **«تواصل»** يفتح محادثةَ واتساب برقمه المسجّل وفيها رسالةٌ جاهزةٌ ورابطُ صفحته (طريقُ
 * «عِرفان» المعتمد)، و**«نسخ الرابط»** لمن أراد أن يرسله من مكانٍ آخر. والصفحةُ `/welcome/<رمز>`.
 *
 * و«تواصل» زرٌّ يفتح المحادثةَ بضغطته نفسِها لا بعد انتظار: المتصفّحُ لا يفتح تطبيقًا آخر إلّا بضغطةٍ مباشرة.
 */
import { useEffect, useState } from "react";
import { Button, Modal } from "@adeeb/design-system";
import { CopySimple, WhatsappLogo } from "@phosphor-icons/react";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { renderWelcomeCard } from "@/lib/welcome/card";
import { waNumber } from "@/lib/irfan/whatsapp";

export type Gifted = { name: string; female: boolean; phone: string; committee: string; token: string };

export const welcomeUrl = (token: string) =>
  `${typeof window !== "undefined" ? window.location.origin : "https://adeeb.club"}/welcome/${token}`;

/** نصُّ المحادثة: تهنئةٌ قصيرةٌ بخطابه، ثمّ الرابط — والبوستُ نفسُه في الصفحة */
function waText(g: Gifted, url: string) {
  const first = g.name.trim().split(" ")[0];
  return `مبروك يا ${first}، قبولك في نادي أدِيب صار رسمي. هذي تهنئة الموارد البشرية ${g.female ? "لكِ" : "لك"}:\n${url}`;
}

export function GiftWelcomeWindow({ g, onClose }: { g: Gifted | null; onClose: () => void }) {
  const toast = useToast();
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!g) return;
    let alive = true;
    let url: string | null = null;
    renderWelcomeCard({ name: g.name, committee: g.committee, from: "إدارة الموارد البشرية", female: g.female }).then((b) => {
      url = URL.createObjectURL(b);
      if (alive) setSrc(url);
    }, () => {});
    return () => { alive = false; if (url) URL.revokeObjectURL(url); setSrc(null); };
  }, [g]);

  const url = g ? welcomeUrl(g.token) : "";
  const wa = g ? waNumber(g.phone) : null;
  const first = g?.name.trim().split(" ")[0] ?? "";

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success("نُسخ الرابط."); }
    catch { toast.error("تعذّر النسخ، انسخه يدويًّا: " + url); }
  };
  const talk = () => {
    if (!g || !wa) return;
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(waText(g, url))}`, "_blank", "noopener");
  };

  return (
    <Modal
      open={g !== null}
      onClose={onClose}
      size="sm"
      className="mdl-tone-success"
      title={g ? `${g.female ? "صارت" : "صار"} ${first} عضو أدِيب` : ""}
      description={g ? `${g.name} في ${g.committee}` : undefined}
      footer={
        <>
          <Button variant="success" size="md" onClick={talk} disabled={!wa}><WhatsappLogo aria-hidden />تواصل</Button>
          <Button variant="ghost-success" size="md" onClick={copy}><CopySimple aria-hidden />نسخ الرابط</Button>
        </>
      }
    >
      <div className="ad-gift-post">
        {/* eslint-disable-next-line @next/next/no-img-element -- صورةٌ يرسمها المتصفّح (رابطُ blob) */}
        {src ? <img src={src} alt={`مبروك قبولك، ${g?.name ?? ""}`} /> : <span aria-hidden />}
        {/* ما الذي يصله وحده؟ (٢٠٢٦-١٢-٢٢) الإهداءُ يُطلق `membership.gifted` فيصله إشعارٌ وبريد، وكانت الجملةُ «ما يوصله شي تلقائيًا» من قبل
            أن يُبنى ذلك. فالجملةُ تقول ما يصله، والرابطُ زيادةٌ لمن أراد أن يهنّئه بنفسه */}
        <p>{wa
          ? `${g?.female ? "يوصلها" : "يوصله"} إشعار وبريد بالتهنئة. وتقدر ترسل ${g?.female ? "لها" : "له"} الرابط بنفسك من «تواصل» أو تنسخه.`
          : `${g?.female ? "يوصلها" : "يوصله"} إشعار وبريد بالتهنئة. ورقم ${g?.female ? "جوالها" : "جواله"} ما يصلح لواتساب، فانسخ الرابط إذا تبي ترسله ${g?.female ? "لها" : "له"} بنفسك.`}</p>
      </div>
    </Modal>
  );
}
