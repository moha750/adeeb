import { Footer, Container, LandingHeading, Reveal, Ambient } from "@adeeb/design-system";
import { StoryOpening } from "./_story/StoryOpening";
import { WorksGallery } from "./_components/WorksGallery";
import { BoardMembers } from "./_components/BoardMembers";
import { LatestActivities } from "./_components/LatestActivities";
import { LatestNews } from "./_components/LatestNews";
import { SonicIdentity } from "./_components/SonicIdentity";
import { FaqSection } from "./_components/FaqSection";
import { ContactForm } from "./_components/ContactForm";
import { JoinBadge } from "./_components/JoinBadge";
import { ClubStamps } from "./_components/ClubStamps";
import { PartnersBook } from "./_components/PartnersBook";
import { getClubStats } from "./_components/clubStats";
import { getPartners } from "./_components/partners";
import { SiteHeader } from "./_components/SiteHeader";
import "@adeeb/design-system/ad.css";
import { Hero } from "./_components/Hero";
import { getHeroSlides } from "./_components/heroSlides";
import { getHeroTicker } from "./_components/heroTicker";
import { STRUCTURE_PATH } from "@/lib/structurePage";
import { AdButton } from "@/app/_ad/primitives";
import { ICON_WEIGHT } from "@/lib/iconWeight";
import { CalendarDots, TreeStructure } from "@phosphor-icons/react/dist/ssr";

// يُعاد توليد الصفحة كل 60 ثانية بأحدث البيانات من Supabase (ISR)
export const revalidate = 60;

export default async function Home() {
  // نداءاتٌ لا يعتمد بعضُها على بعض، فتجري معًا ولا تصطفّ.
  const [slides, ticker, stats, partners] = await Promise.all([getHeroSlides(), getHeroTicker(), getClubStats(), getPartners()]);

  return (
    <>
      {/* قصة أدِيب الافتتاحية — طبقة تسبق الموقع وتسلّم إليه، مرّةً واحدة لكل دخولٍ
          للموقع (تخطٍّ: ?story=skip · فرض إعادتها: ?story=force) */}
      <StoryOpening />
      <SiteHeader />
      {/* الخلفيّة تُعلَّق على المحتوى لا على المستند: القصّة تشغل آلاف البكسلات حين تعمل
          وتُخفى عند التخطّي، فتعليقُها على `body` يجعل تركيبتها تتبدّل بين الحالين. */}
      <main className="amb-host">
        <Ambient />
        {/* (1) الصدر — تخطيطُ المالك: صورةٌ يسارًا وحكايةٌ يمينًا وريشةٌ تعبر
            الحروف. شرائحُه أخبارٌ حقيقيّةٌ تُجلَب في الخادم، وخطابُه يتبدّل
            بمنزلة الزائر في المتصفّح (الصفحةُ ساكنةٌ للجميع). وكلماتُ شريطه من
            «اللوحة الإعلانية» في اللوحة (٢٠٢٦-٠٩-١٨). */}
        <Hero slides={slides} ticker={ticker} />

        {/* (2) معرض الأعمال — حيّ (carousel) */}
        <section id="works" className="py-20 md:py-28">
          <Container>
            <Reveal>
              <LandingHeading eyebrow="معرض" title="أعمال وإبداعات" deck="ورش ومعارض وأفلام ومبادرات من صنع أهل أدِيب." />
              <WorksGallery />
            </Reveal>
          </Container>
        </section>

        {/* (2ب) الهويّة الموسيقيّة — لحنُ أدِيب يُسمَع ويُرى (٢٠٢٦-١٠-٠٨): أسطوانةٌ تدور
            وأخدودُها اللحنُ نفسُه. بعد معرض الأعمال لأنّه منها: صنعةٌ أخرى من صنائع النادي. */}
        <SonicIdentity />

        {/* (3) أهل الدفّة — المجلس (بيانات حيّة عبر RPC آمن) */}
        <section id="board" className="py-20 md:py-28">
          <Container>
            <Reveal>
              <LandingHeading eyebrow="فريق" title="أهل الدفّة" deck="المجلس اللي يقود النادي ويهتم بمسيرته." align="center" />
              <BoardMembers />
              {/* بابُ الهيكلة كاملةً (المالك ٢٠٢٦-١٠-١٨): المجلسُ هنا، والشجرةُ كلُّها هناك */}
              <div className="mt-10 flex justify-center">
                <AdButton size="lg" href={STRUCTURE_PATH} icon={<TreeStructure weight={ICON_WEIGHT} />}>الهيكلة كاملة</AdButton>
              </div>
            </Reveal>
          </Container>
        </section>

        {/* (6) برامجنا وأنشطتنا — حيّ */}
        <section id="activities" className="py-20 md:py-28">
          <Container>
            <Reveal>
              <LatestActivities />
              {/* الشريطُ لا يُري الكلَّ، وصفحةُ الفعاليّات تُريه */}
              <div className="ad-tkt-all">
                <AdButton size="lg" href="/activities" icon={<CalendarDots weight={ICON_WEIGHT} />}>كل الفعاليات</AdButton>
              </div>
            </Reveal>
          </Container>
        </section>

        {/* (7) آخر الأخبار — حيّ */}
        <section id="news" className="py-20 md:py-28">
          <Container>
            {/* بلا عنوان قسمٍ ولا `Reveal`: الجريدةُ اسمُها في ترويستها، وحركتُها فتحُ طيّتها */}
            <LatestNews />
          </Container>
        </section>

        {/* أدِيب بالأرقام: طوابعُ تصعد أرقامُها، وتُدار من تبويبها في اللوحة */}
        <ClubStamps items={stats} />

        {/* شركاء أدِيب: كتابُ الإهداء، ويُدار من تبويبه في اللوحة. ولا يظهر القسمُ قبل أوّل شريك */}
        <PartnersBook items={partners} />

        {/* (8) الأسئلة الشائعة */}
        <section id="faq" className="py-20 md:py-28">
          <Container className="max-w-3xl">
            <Reveal>
              <LandingHeading eyebrow="أسئلة" title="الأسئلة الشائعة" deck="إجاباتٌ عن أكثر ما يُسأل عن العضويّة والمشاركة." align="center" />
              <FaqSection />
            </Reveal>
          </Container>
        </section>

        {/* (9) تواصل معنا — نموذج حيّ */}
        <section id="contact" className="py-20 md:py-28">
          <Container className="max-w-2xl">
            <Reveal>
              <LandingHeading eyebrow="راسلنا" title="تواصل معنا" deck="نحن هنا للإجابة عن سؤالك واستقبال اقتراحك." align="center" />
              <ContactForm />
            </Reveal>
          </Container>
        </section>

        {/* دعوةُ الانضمام: بطاقةٌ معلّقةٌ تنتظر اسمَ صاحبها */}
        <JoinBadge />
      </main>
      <Footer />
    </>
  );
}
