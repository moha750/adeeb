import "@adeeb/design-system/ad.css";
import { notFound } from "next/navigation";
import { SiteHeader } from "../../_components/SiteHeader";
import { clubHour } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { loadDeeboFirstName } from "@/lib/deebo/viewer";
import { loadDeeboVoice } from "@/lib/deebo/knowledgeSource";
import { DeeboChat } from "../DeeboChat";
import { listMyConversations, openMyConversation } from "../actions";
import { demoTalk } from "../demo";
import { DeeboRoom } from "./DeeboRoom";

export const metadata = { title: "ديبو (معاينة)", robots: { index: false, follow: false } };

/**
 * ⚠️ **غرفةُ ديبو الجديدة قيدَ العرض — على جهاز التطوير وحده** (١١-٢٤، وثيقةُ المسار `track-deebo-page.md`).
 *
 * **مسارٌ مستقلٌّ لا خيارٌ في `/deebo`** (المراجعةُ المستقلّة ١١-٢٤): كانت المعاينةُ بابًا في صفحة `/deebo` نفسِها، فصارت الصفحةُ الحيّةُ
 * تحمّل `ad.css` كلَّه (وقاعدةُ `body .toast-stack` فيه تنقل رسائلها) وتضمّ الغرفةَ الجديدة إلى حزمتها وإن لم تُرسَم. فعادت `/deebo`
 * كما في الالتزام الأخير حرفًا بحرف، وهذا المسارُ وحده يحمل الجديد، ويعيد ٤٠٤ في الإنتاج.
 *
 * - الأصلُ: المقترح أ بملء الشاشة. و`?look=site`: المقترح ب تحت رأس الموقع.
 * - `?preview=1`: حوارٌ مكتوبٌ بيدنا ببطاقاتٍ من بياناتٍ حقيقيّة (`demo.ts`)، و«محادثة جديدة» تُخليه.
 * - `?v=old`: الغرفةُ الحاليّة نفسُها (`DeeboChat`) بوسمها للمقارنة — وهي هنا مع `ad.css`، فلا يختلف فيها إلّا موضعُ الرسائل المنبثقة.
 * - `?theme=dark`: داكنٌ للعرض فقط، بلا لمسٍ لتخزين المتصفّح.
 * وكلُّ صفحةٍ منها موسومةٌ في أعلاها بما هي. يُحذف المسارُ كلُّه بعد الاعتماد.
 */
export default async function DeeboPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; v?: string; preview?: string; look?: string; theme?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const rawKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;

  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  const signedIn = !!data.user;
  const conversations = signedIn ? await listMyConversations() : null;
  const wanted = sp.c;
  const talk = signedIn && wanted ? await openMyConversation(wanted) : null;
  // eslint-disable-next-line react-hooks/purity -- قرعةُ التحيّة في الخادم مرّةً لكلّ طلب، كالصفحة الحيّة
  const greetingSeed = Math.floor(Math.random() * 1_000_000);
  const viewerName = data.user ? await loadDeeboFirstName(data.user.id) : null;
  const voice = await loadDeeboVoice(sb);

  const old = sp.v === "old";
  const shell = sp.look === "site" ? "site" : "full";
  const dark = sp.theme === "dark";
  const tag = (old ? "الحالية: كما على الموقع الحي" : shell === "site" ? "المقترح ب: تحت رأس الموقع" : "المقترح أ: بملء الشاشة") + (dark ? "، داكن" : "");
  const darkScript = dark ? <script dangerouslySetInnerHTML={{ __html: "document.documentElement.setAttribute('data-theme','dark')" }} /> : null;

  if (old) {
    return (
      <div className="dchs-shell">
        {darkScript}
        <SiteHeader activeHref="/deebo" />
        <p className="ad-dbo-tag" data-fixed>{tag}</p>
        <DeeboChat
          questions={voice.questions}
          unknownAnswer={voice.unknownAnswer}
          siteKey={signedIn ? null : rawKey}
          signedIn={signedIn}
          initialConversations={conversations}
          initialTalk={talk && wanted ? { id: wanted, turns: talk } : null}
          greetingSeed={greetingSeed}
          greetingHour={clubHour()}
          viewerName={viewerName}
        />
      </div>
    );
  }

  return (
    <div className="ad-dbo" data-shell={shell}>
      {darkScript}
      {shell === "site" ? <SiteHeader activeHref="/deebo" /> : null}
      <DeeboRoom
        questions={voice.questions}
        unknownAnswer={voice.unknownAnswer}
        siteKey={signedIn ? null : rawKey}
        signedIn={signedIn}
        initialConversations={conversations}
        initialTalk={talk && wanted ? { id: wanted, turns: talk } : null}
        greetingSeed={greetingSeed}
        greetingHour={clubHour()}
        viewerName={viewerName}
        demo={sp.preview === "1" ? await demoTalk(viewerName) : null}
        shell={shell}
        tag={tag}
        here={shell === "site" ? "/deebo/new?look=site" : "/deebo/new"}
      />
    </div>
  );
}
