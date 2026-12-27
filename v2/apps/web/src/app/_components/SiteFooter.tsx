import Link from "next/link";
import { Container } from "@adeeb/design-system";
import { CLUB_ACCOUNTS } from "@/lib/clubContact";
import { STRUCTURE_PATH } from "@/lib/structurePage";
import { VISION_PATH } from "@/lib/vision/vocab";
import { clubYear } from "@/lib/dates";
import { AdeebSign } from "./AdeebSign";
import { InkMark } from "./PartnersInk";
import { ToTop } from "./ToTop";

/** ما ليس في رأس الموقع: الرأسُ ثابتٌ أمام الزائر، فإعادةُ روابطه هنا تكرار */
const LINKS = [
  { label: "هيكلة أدِيب", href: STRUCTURE_PATH },
  { label: "رؤية أدِيب", href: VISION_PATH },
  { label: "أنظمة أدِيب", href: "/regulations" },
  { label: "شركاء أدِيب", href: "/partners" },
  { label: "ألعاب أدِيبية", href: "/games" },
  { label: "أدِيب على جوالك", href: "/app" },
  { label: "توثيق شهادة", href: "/verify" },
];

const Accounts = () => (
  <ul className="ad-ftr-acc" aria-label="حسابات أدِيب">
    {CLUB_ACCOUNTS.map(({ place, label, href }) => (
      <li key={place}><a href={href} target="_blank" rel="noopener noreferrer"><InkMark of={place} /><span>{label}</span></a></li>
    ))}
  </ul>
);

/**
 * **تذييلُ أدِيب.** في الصفحات العامّة لوحٌ واحدٌ قصير: الشعارُ والحساباتُ، ثم ما لا يجده الزائرُ في رأس الموقع. ومع `signed` (الرئيسيةُ وحدها،
 * لأنها قصّة) تنتهي الصفحةُ كما تنتهي الرسالة: توقيعُ أدِيب وحساباتُه حبرٌ على الصفحة نفسِها، واللوحُ تحتها.
 */
export function SiteFooter({ signed }: { signed?: boolean }) {
  return (
    <footer className="ad-ftr">
      <Container>
        {signed && (
          <div className="ad-ftr-end">
            <div className="ad-ftr-sign">
              <p className="ad-ftr-bye">إلى لقاء قريب،</p>
              <AdeebSign />
            </div>
            <p className="ad-ftr-who">نادي أدِيب، جامعة الملك فيصل</p>
            <Accounts />
          </div>
        )}
        {/* سطحٌ كحليّ: يلبس الرأسُ فوقه جلدَه المعكوس */}
        <div className="ad-plate ad-ftr-base" data-head-skin="inverse">
          {!signed && (
            <div className="ad-ftr-head">
              <Link href="/" className="ad-ftr-logo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/logo-horizontal-white.svg" alt="نادي أدِيب" />
              </Link>
              <Accounts />
            </div>
          )}
          <nav aria-label="روابط أدِيب">
            <ul>{LINKS.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul>
          </nav>
          <div className="ad-ftr-low">
            <p>جميع الحقوق محفوظة لنادي أدِيب {clubYear()} ©</p>
            <ToTop />
          </div>
        </div>
      </Container>
    </footer>
  );
}
