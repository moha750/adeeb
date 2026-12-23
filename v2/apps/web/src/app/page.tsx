import Link from "next/link";
import { Footer, Container, LandingHeading, Reveal, Ambient } from "@adeeb/design-system";
import { StoryOpening } from "./_story/StoryOpening";
import { WorksGallery } from "./_components/WorksGallery";
import { BoardMembers } from "./_components/BoardMembers";
import { LatestActivities } from "./_components/LatestActivities";
import { LatestNews } from "./_components/LatestNews";
import { SonicIdentity } from "./_components/SonicIdentity";
import { FaqSection } from "./_components/FaqSection";
import { ContactForm } from "./_components/ContactForm";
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
  // نداءان لا يعتمد أحدهما على الآخر، فيجريان معًا ولا يصطفّان.
  const [slides, ticker] = await Promise.all([getHeroSlides(), getHeroTicker()]);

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
            <Reveal>
              <LandingHeading eyebrow="أخبار" title="آخر الأخبار" deck="مستجدّاتُ النادي أوّلًا بأوّل من منصّته الإعلاميّة." />
              <LatestNews />
            </Reveal>
          </Container>
        </section>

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

        {/* دعوة الانضمام + الباترن */}
        <section id="join" className="relative overflow-hidden bg-brand text-white" data-head-skin="inverse">
          <Container className="py-20 md:py-28 text-center">
            <Reveal>
              <h2 className="font-display text-3xl font-bold">كُن جزءًا من مجتمع أَدِيب</h2>
              <p className="mx-auto mt-3 max-w-lg text-navy-100">
                انضمّ إلى نادٍ يحتفي بالكلمة ويصنع المبدعين.
              </p>
              <div className="mt-6 flex justify-center">
                {/* بابُ العضويّة الواحد `/join` — يعرف صاحبَه فيسوقه إلى منزلته */}
                <Link href="/join" className="abtn abtn-inverse abtn-lg">سجّل عضويتك</Link>
              </div>
            </Reveal>
          </Container>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-repeat-x opacity-80"
            style={{
              backgroundImage: "url(/brand/pattern-white.svg)",
              backgroundSize: "auto 64px",
              backgroundPosition: "center bottom",
            }}
          />
        </section>
      </main>
      <Footer />
    </>
  );
}
