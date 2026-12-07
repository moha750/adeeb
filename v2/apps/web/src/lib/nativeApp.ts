/**
 * **تطبيقُ أدِيب للجوّال** — هيكلٌ أصليٌّ يعرض البوّابة الحيّة في نافذةٍ مضمّنة (`v2/mobile`،
 * قرار 2026-12-06). يُلحق بوكيل المستخدم توقيعَ `AdeebApp/<نسخة>`، وبه يعرف الموقعُ أنّه داخله.
 *
 * وما يختلف داخل التطبيق يُقرأ من هنا وحدَه، لا من فحصٍ مكرّرٍ في كلّ مكون.
 */
export const NATIVE_APP_UA = /\bAdeebApp\/\d/;

/** هل تُفتح الصفحةُ داخل تطبيق أدِيب؟ (للمتصفّح فقط؛ على الخادم يُقرأ الرأسُ نفسُه.) */
export function isNativeApp(): boolean {
  return typeof navigator !== "undefined" && NATIVE_APP_UA.test(navigator.userAgent);
}

/**
 * **أيحمل التطبيقُ شريطَ البوّابة الأصليّ؟** (نسخة 1.2 فما بعد، قرار محمد 2026-12-07 «ب»): شريطُ آيفون
 * نفسُه يصير شريطَ البوّابة — غرفُ صاحب الحساب الأربع و«الكلّ» — فتغيب جزيرةُ البوّابة داخل التطبيق.
 * والنسخُ الأقدم (1.0، 1.1) لا تحمله، فتبقى لها الجزيرةُ وإلّا ضاع عليها التنقّلُ بين الغرف.
 */
const TABS_FROM = { major: 1, minor: 2 };

function hasNativeTabs(ua: string): boolean {
  const m = ua.match(/\bAdeebApp\/(\d+)\.(\d+)/);
  if (!m) return false;
  const major = Number(m[1]);
  return major > TABS_FROM.major || (major === TABS_FROM.major && Number(m[2]) >= TABS_FROM.minor);
}

/** هل يقود شريطُ التطبيق الأصليّ غرفَ البوّابة؟ (للمتصفّح فقط.) */
export function isNativeTabsApp(): boolean {
  return typeof navigator !== "undefined" && hasNativeTabs(navigator.userAgent);
}

/**
 * **وسمُ التطبيق على الجذر قبل أوّل رسم** (2026-12-07): `<html data-app="native">`، فيُخفي CSS ما لا
 * مكانَ له داخل التطبيق (ترويسةُ الموقع وقائمتُها، وشاشةُ بدء الموقع، وزرُّ «العودة إلى الموقع») بلا
 * ومضة؛ و`data-app-tabs="native"` حين يحمل التطبيقُ شريطَ البوّابة (فتغيب الجزيرةُ ويظهر في الرأس بابا
 * الأخبار وديبو). ويُقرأ من وكيل المستخدم في المتصفّح لا في الخادم، لأنّ الصفحاتِ العامّة ساكنةٌ (نسخةٌ
 * واحدةٌ للجميع). يُلحق بسكربت `app/layout.tsx` كما يُلحق `THEME_SCRIPT`، والشرطُ نفسُه شرطُ `hasNativeTabs`.
 */
export const NATIVE_APP_SCRIPT =
  "try{var u=navigator.userAgent.match(/\\bAdeebApp\\/(\\d+)\\.(\\d+)/);if(u){var r=document.documentElement;" +
  "r.setAttribute('data-app','native');" +
  `if(+u[1]>${TABS_FROM.major}||(+u[1]===${TABS_FROM.major}&&+u[2]>=${TABS_FROM.minor}))r.setAttribute('data-app-tabs','native');}}catch(e){}`;

/**
 * **مخطّطُ العودة إلى التطبيق.** الدخولُ بقوقل وأبل يجري في نافذة المصادقة الآمنة للنظام لا في
 * النافذة المضمّنة (قوقل ترفضها)، فبابُ العودة يردّ الرمزَ إلى التطبيق بهذا المخطّط، والتطبيقُ
 * يعيد فتح بابِ العودة في نافذته حيث كوكي التحقّق (PKCE) فيُبدَّل الرمزُ بجلسةٍ هناك.
 */
export const NATIVE_APP_CALLBACK = "adeeb://auth/callback";
