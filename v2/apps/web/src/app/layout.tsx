import type { Metadata } from "next";
import { shareOg } from "@/lib/share";
// خطوط ورموز علامة أدِيب (المصدر الوحيد) ثم أنماط التطبيق ثمّ مكتبة المكوّنات المشتركة.
// components.css يُحمَّل أخيرًا ليكون هو المصدر الفائز لأصناف المكوّنات (يظلّل نسخ globals القديمة).
// ويُحمَّل بحصّته العامّة (`components.base.css`): الأصلُ نفسُه في التطوير، وفي الإنتاج ما قد يُرسَم
// في صفحةٍ عامّة وحده، وحصصُ الأقسام في تخطيطاتها (`loaders/css-sections.cjs`، ٢٠٢٦-١٠-٢٧).
import "@adeeb/design-system/fonts.css";
import "@adeeb/design-system/tokens.css";
import "./globals.css";
import "@adeeb/design-system/components.base.css";
import { BootSplash } from "./_components/BootSplash";
import { IconDefaults } from "./_components/IconDefaults";
import { PresencePing } from "./_components/PresencePing";
import { VisitTracker } from "./_components/VisitTracker";
import { SiteCursor } from "./_components/SiteCursor";
import { SmoothScroll } from "./_components/SmoothScroll";
import { PwaRegister } from "./_pwa/PwaRegister";
import { STORY_GATE_SCRIPT } from "./_story/config";
import { THEME_SCRIPT } from "@/lib/theme";
import { NATIVE_APP_SCRIPT } from "@/lib/nativeApp";

// `metadataBase` أصلُ كلّ رابطٍ نسبيّ في الوسوم (OG وcanonical وrobots) — بدونه تُبنى
// روابط OG نسبيّةً فلا تُقرأ خارج الموقع. والنطاق من البيئة ليبقى صحيحًا في المعاينات.
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://adeeb.club";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // بلا `template`: الصفحات تكتب لاحقتها بنفسها («… — أدِيب») فلا تتكرّر اللاحقة مرّتين.
  title: "نادي أَدِيب",
  description: "نادٍ ثقافيّ إبداعيّ بجامعة الملك فيصل: أنشطةٌ وورشٌ وإصداراتٌ ومجتمعٌ من المبدعين.",
  // صورةُ الرابط من مصدرها الواحد `lib/share` — انظر تعليلَها هناك.
  openGraph: shareOg({ type: "website" }),
  // بلا `images` هنا: تويتر يرث صورةَ OG حين لا يُعلن صورتَه، فيبقى المصدر واحدًا.
  twitter: { card: "summary_large_image" },
  // **أَدِيب تطبيقًا على الشاشة الرئيسيّة** (٢٠٢٦-١٠-٠٣): البيانُ في `app/manifest.ts`، وهذه
  // وسومُ سفاري التي لا يقرؤها من البيان (اسمُ الأيقونة تحتها، وشريطُ الحالة فاتحٌ كالموقع).
  applicationName: "أَدِيب",
  appleWebApp: { capable: true, title: "أَدِيب", statusBarStyle: "default" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body>
        {/* suppressHydrationWarning على <html> أعلاه: هذا السكربت يضيف class="js" قبل ترطيب React
            (لتفعيل حركات .js [data-reveal])، فتختلف سمة <html> بين الخادم والعميل. الخاصّية تُسكِت
            تحذير سمات <html> وحدها لا شجرتها — فلا تُخفى تعارضاتٌ حقيقيّة أخرى. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.classList.add('js');" +
              // وضعُ الموقع (فاتح · داكن) قبل أوّل رسم، على الجذر فيتبعه كلُّ شيء — انظر `lib/theme.ts`
              THEME_SCRIPT +
              // داخل تطبيق أدِيب للجوّال؟ يُوسَم الجذرُ قبل أوّل رسم — انظر `lib/nativeApp.ts`
              NATIVE_APP_SCRIPT +
              // فحصُ أعلام الدول: أنظمةٌ لا تحمل رسومَها (ويندوز) ترسم زوج المؤشّر الإقليميّ حرفين،
              // فيصير عرضُ العَلَم ضِعفَ عرض المحرف الواحد. عندئذٍ وحدَه يُسنَد خطُّ الأعلام المستضاف
              // (‎[data-flags="off"]‎)، ويبقى نظامُ الجهاز صاحبَ الرسم حيث يُحسنه (أبل · أندرويد).
              "try{var p=document.createElement('span');" +
              "p.style.cssText='position:absolute;left:-9999px;top:0;font-size:32px;line-height:1;white-space:nowrap';" +
              "p.textContent='\uD83C\uDDF8\uD83C\uDDE6';document.body.appendChild(p);" +
              "var w2=p.getBoundingClientRect().width;p.textContent='\uD83C\uDDF8';" +
              "var w1=p.getBoundingClientRect().width;p.remove();" +
              "if(w1>0&&w2>=w1*1.8)document.documentElement.setAttribute('data-flags','off');}catch(e){}" +
              // عرضُ التثبيت (كروم · إيدج) يُطلَق مرّةً عند التحميل وقد يسبق ترطيبَ React، فيُلتقط
              // ههنا أوّلًا ويقرؤه `app/_pwa/installPrompt.ts` بعدُ.
              "window.addEventListener('beforeinstallprompt',function(e){window.__adeebInstall=e});" +
              "window.addEventListener('appinstalled',function(){window.__adeebInstall=null});" +
              // بوابةُ القصّة الافتتاحيّة: تُقرَّر هنا قبل شاشة البدء (انظر `_story/config.ts`)
              STORY_GATE_SCRIPT,
          }}
        />
        {/* شاشةُ البدء **قبل** المحتوى: تُرسَم خادميًّا فتظهر مع أوّل بايت، وتنزاح حين
            يجهز الموقع. وهي غير `loading.tsx` — تلك للتنقّل داخل الموقع لا للدخول إليه.
            وموضعُها بعد سكربت `js` مباشرةً: الصنفُ شرطُ ظهورها (حارسُ «بلا جافاسكربت»). */}
        <BootSplash />
        {/* وزنُ الأيقونات يُعلَن مرّةً للموقع كلّه — انظر `IconDefaults` */}
        <IconDefaults>{children}</IconDefaults>
        {/* مؤشّرُ أدِيب — طبقةٌ واحدةٌ للموقع كلِّه، **بعد** المحتوى فتعلوه بلا `z-index`
            يُنازَع عليه. وهي `pointer-events: none` فلا تحجب نقرةً ولا تمنع تحديدًا. */}
        {/* تتبّعُ الزيارات — بعد المحتوى، ولا يرسم شيئًا. يتخطّى غرفَ اللوحة والتطوير. */}
        <VisitTracker />
        {/* نبضةُ «متصل الآن» للداخل وحده، والصفحةُ ظاهرة. لا ترسم شيئًا. */}
        <PresencePing />
        {/* عاملُ الخدمة للإشعارات، وربطُ اشتراك الجهاز بصاحب الجلسة. لا يرسم شيئًا. */}
        <PwaRegister />
        <SiteCursor />
        <SmoothScroll />
      </body>
    </html>
  );
}
