import * as SplashScreen from "expo-splash-screen";

/**
 * **بدايةُ التطبيق** (محمد 2026-12-07): الشاشةُ الثابتة كحليّةٌ فارغة، ثمّ تتولّى الحركةُ
 * (`LaunchAnimation`) الكحليَّ نفسه، فلا يقفز شيءٌ بين الثابت والمتحرّك. وتبقى الحركةُ حتّى
 * تجهز البوّابة، فلا تظهر لحظةٌ بيضاءُ قبلها (وهي التي أزعجته أوّلًا).
 *
 * فهنا أمران: إخفاءُ الشاشة الثابتة حين ترتسم الحركةُ فوقها، وإشارةُ «جهزت البوّابة» التي
 * تنتظرها الحركةُ لتتفرّق خطوطُها. وللإشارة سقفُ ثماني ثوانٍ حتّى لا يعلق أحدٌ على الكحليّ
 * إن بطؤت الشبكة.
 *
 * يُستدعى `preventAutoHideAsync` في المجال العامّ لا داخل مكوّن (كما توصي Expo).
 */
SplashScreen.preventAutoHideAsync().catch(() => {});
// الكحليُّ يغيب تحت كحليٍّ مثله، فلا حاجة إلى تلاشٍ.
SplashScreen.setOptions({ duration: 0, fade: false });

let splashHidden = false;

/** تُخفي الشاشةَ الثابتة — تُستدعى حين ترتسم الحركةُ فوقها أوّلَ مرّة. */
export function hideNativeSplash() {
  if (splashHidden) return;
  splashHidden = true;
  SplashScreen.hide();
}

let portalReady = false;
const listeners = new Set<() => void>();

/** تُستدعى حين تنتهي أوّلُ صفحةٍ من التحميل (أو حين تظهر شاشةُ «لا اتّصال»). */
export function markPortalReady() {
  if (portalReady) return;
  portalReady = true;
  listeners.forEach((fn) => fn());
  listeners.clear();
}

/** تنتظر جاهزيّةَ البوّابة؛ وإن كانت جاهزةً نادت فورًا. تُرجع ما يلغي الانتظار. */
export function onPortalReady(fn: () => void): () => void {
  if (portalReady) {
    fn();
    return () => {};
  }
  listeners.add(fn);
  return () => listeners.delete(fn);
}

setTimeout(markPortalReady, 8000);
