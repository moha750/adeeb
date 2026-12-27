import { Container } from "@adeeb/design-system";
import { CLUB_ACCOUNTS } from "@/lib/clubContact";
import { STRUCTURE_PATH } from "@/lib/structurePage";
import { VISION_PATH } from "@/lib/vision/vocab";
import { AdeebSign } from "./AdeebSign";
import { FooterPlate } from "./FooterPlate";
import { InkMark } from "./PartnersInk";

/** ما ليس في رأس الموقع ولا في الجزيرة نفسِها */
const LINKS = [["الهيكلة", STRUCTURE_PATH], ["الألعاب", "/games"], ["الأنظمة", "/regulations"], ["الرؤية", VISION_PATH], ["الشركاء", "/partners"], ["التطبيق", "/app"]];

/**
 * **تذييلُ أدِيب: جزيرةٌ** تُقرأ من أوّل نظرة: «تابعنا» وحساباتُه الستّة، ثم ثلاثُ خدمات، ثم سطرٌ صغيرٌ لما بقي. ومع `signed` (الرئيسيةُ
 * وحدها، لأنها قصّة) يسبقها توقيعُ أدِيب وحساباتُه حبرًا على الصفحة، فلا تتكرّر الحساباتُ في الجزيرة.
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
            <ul className="ad-ftr-acc" aria-label="حسابات أدِيب">
              {CLUB_ACCOUNTS.map(({ place, label, href }) => (
                <li key={place}><a href={href} target="_blank" rel="noopener noreferrer"><InkMark of={place} /><span>{label}</span></a></li>
              ))}
            </ul>
          </div>
        )}
        <FooterPlate solo={signed} links={LINKS} />
      </Container>
    </footer>
  );
}
