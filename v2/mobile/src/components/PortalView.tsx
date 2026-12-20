import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, BackHandler, Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NetInfo from "@react-native-community/netinfo";
import * as WebBrowser from "expo-web-browser";
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from "react-native-webview";
import { useRouter } from "expo-router";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";
import { APP_UA_TAG, AUTH_CALLBACK, INTERNAL_HOSTS, SITE_URL } from "@/lib/site";
import { markPortalReady } from "@/lib/splash";
import { clearTabs, isDoor, onRetap, registerWebView, setActive, setHere, setPath, setSheet, setTabsFromWeb, setTheme } from "@/lib/appTabs";

/** صفحاتُ الدخول: من بلغها من بابٍ من أبواب البوّابة فلا جلسةَ له، فيعود الشريطُ إلى أبوابه الثلاثة. */
const SIGNED_OUT = /^\/(login|signup|logout|auth|reset-password|forgot-password)(\/|$)/;

// أنواعُ المكتبة تجعل الخصائصَ `WebViewProps & undefined` افتراضًا، وهي `never` في TypeScript 6؛
// فتُثبَّت هنا مرّةً بلا خصائصَ إضافيّة.
const AdeebWebView = WebView<object>;

/**
 * **نافذةُ البوّابة** — كلُّ بابٍ في الشريط السفليّ نافذةٌ مستقلّةٌ على البوّابة الحيّة.
 *
 * - **الجلسةُ واحدةٌ للأبواب كلّها:** النوافذُ تتقاسم مخزنَ الكوكيز الأصليّ، فمن دخل من بابٍ
 *   دخل في الجميع.
 * - **ما خرج عن أدِيب يخرج إلى المتصفّح:** رابطُ واتساب أو موقعٍ آخر لا يُفتح داخل التطبيق.
 *   ومنه صفحتا دخول قوقل وأبل: قوقل ترفض الدخول من داخل نافذةٍ مضمّنة، فالدخولُ بهما يُبنى
 *   أصليًّا في خطوةٍ لاحقة، والدخولُ بالبريد يعمل من الآن.
 * - **انقطاعُ الشبكة له شاشتُه** بدل صفحة الخطأ البيضاء.
 * - **والموقعُ يكلّم التطبيق** (`AppTabsBridge` في الموقع، 2026-12-07): يقول أبوابَ الشريط، ويطلب
 *   الانتقالَ إلى باب، أو فتحَ صفحةٍ ورقةً فوق البوّابة.
 *
 * `tab` البابُ الذي تحمله النافذة (يُكتب في الصفحة قبل تحميلها فيعرف الموقعُ أين هو)، و`portal` أنّها
 * من أبواب البوّابة (فبلوغُها صفحةَ الدخول يعني خروجَ صاحبها)، و`active` أنّها الظاهرةُ الآن (النوافذُ
 * المخفيّة تبقى حيّة)، و`inset` حجزُ شريط الحالة (لا تحتاجه الورقة)، و`island` حشوُ آخر الصفحة: النافذةُ
 * تنتهي تحت رأس القطعة السفليّة، فيُزاد آخرَ الصفحة ما يرفع آخرَ سطرٍ فوقها وفوق دائرة ديبو.
 */
export function PortalView({
  path,
  tab,
  portal = false,
  active = true,
  inset = true,
  island = 0,
}: {
  path: string;
  tab?: string;
  portal?: boolean;
  active?: boolean;
  inset?: boolean;
  island?: number;
}) {
  const ref = useRef<WebView<object>>(null);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [canGoBack, setCanGoBack] = useState(false);
  const [offline, setOffline] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => NetInfo.addEventListener((s) => setOffline(s.isConnected === false)), []);

  // زرُّ الرجوع في أندرويد يرجع داخل البوّابة قبل أن يغلق التطبيق
  useEffect(() => {
    if (Platform.OS !== "android" || !active) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!canGoBack) return false;
      ref.current?.goBack();
      return true;
    });
    return () => sub.remove();
  }, [canGoBack, active]);

  const onShouldStart = useCallback((req: ShouldStartLoadRequest) => {
    // الإطاراتُ المضمَّنة داخل الصفحة (درعُ Cloudflare Turnstile في الدخول، ومشغّلاتُ الفيديو)
    // ليست تنقّلًا للمستخدم: تُحمَّل في مكانها ولا تُخرَج إلى المتصفّح. إخراجُها كان يرمي من فتح
    // «البوّابة» أو «حسابي» إلى سفاري على رابط Turnstile (2026-12-07).
    if (req.isTopFrame === false) return true;
    let host = "";
    try {
      host = new URL(req.url).host;
    } catch {
      return true; // about:blank وأشباهُها
    }
    if (!req.url.startsWith("http") || INTERNAL_HOSTS.has(host)) return true;

    // **الدخولُ بقوقل وأبل** يجري في نافذة المصادقة الآمنة للنظام (قوقل ترفض النافذةَ المضمّنة).
    // يبدأ الموقعُ الرحلةَ كما يبدؤها في المتصفّح، فإذا اتّجه إلى بابِ Supabase للتفويض أخذناه
    // إلى تلك النافذة. وبابُ العودة في الموقع يردّ الرمزَ إلى `adeeb://auth/callback` (لأنّ الرحلةَ
    // معلَّمةٌ بـ`app=1`)، فنفتح بابَ العودة نفسَه هنا حيث كوكي التحقّق، فتُكتب الجلسةُ في التطبيق.
    if (new URL(req.url).pathname.endsWith("/auth/v1/authorize")) {
      WebBrowser.openAuthSessionAsync(req.url, AUTH_CALLBACK)
        .then((r) => {
          if (r.type !== "success") return;
          const query = r.url.split("?")[1] ?? "";
          const target = `${SITE_URL}/auth/callback?${query}`;
          ref.current?.injectJavaScript(`window.location.assign(${JSON.stringify(target)}); true;`);
        })
        .catch(() => {});
      return false;
    }
    Linking.openURL(req.url).catch(() => {});
    return false;
  }, []);

  // **اللمسةُ على البابِ المفتوح** (يرسلها الشريطُ حين يُلمس بابٌ ظاهرٌ أصلًا): تعيد النافذةَ إلى غرفتها،
  // أو إلى أعلاها إن كانت فيها. و`here` آخرُ عنوانٍ بلغته النافذة.
  const here = useRef(path);
  useEffect(() => {
    if (!tab) return;
    const offRetap = onRetap(tab, () => {
      const js =
        here.current === tab
          ? "window.scrollTo({ top: 0, behavior: 'smooth' }); true;"
          : `window.location.assign(${JSON.stringify(tab)}); true;`;
      ref.current?.injectJavaScript(js);
    });
    // ويُكتب فيها من خارجها: «الكلّ» يرفع ورقةَ الخريطة فيها (`openAll`).
    const offInject = registerWebView(tab, (js) => ref.current?.injectJavaScript(js));
    return () => {
      offRetap();
      offInject();
    };
  }, [tab]);

  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      let msg: { type?: unknown; tabs?: unknown; more?: unknown; groups?: unknown; href?: unknown; dark?: unknown; ground?: unknown; open?: unknown };
      try {
        msg = JSON.parse(e.nativeEvent.data);
      } catch {
        return;
      }
      if (msg.type === "adeeb:tabs") setTabsFromWeb(msg.tabs, msg.more, msg.groups);
      if (msg.type === "adeeb:here" && tab) setHere(tab, msg.href);
      if (msg.type === "adeeb:signed-out") clearTabs();
      if (msg.type === "adeeb:theme") setTheme(msg.dark, msg.ground);
      if (msg.type === "adeeb:sheet" && active) setSheet(msg.open);
      if (typeof msg.href !== "string" || !msg.href.startsWith("/") || msg.href.startsWith("//")) return;
      if (msg.type === "adeeb:tab") {
        if (isDoor(msg.href)) setActive(msg.href);
      } else if (msg.type === "adeeb:open") {
        // الأنواعُ المولَّدة للمسارات تتأخّر عن الملفّات (`typedRoutes`).
        router.push({ pathname: "/sheet", params: { path: msg.href } } as never);
      }
    },
    [router, active, tab],
  );

  const onNavigation = useCallback(
    (s: WebViewNavigation) => {
      setCanGoBack(s.canGoBack);
      try {
        const p = new URL(s.url).pathname;
        here.current = p;
        if (tab) setPath(tab, p);
        if (portal && SIGNED_OUT.test(p)) clearTabs();
      } catch {
        /* عنوانٌ لا يُقرأ */
      }
    },
    [portal, tab],
  );

  const retry = () => {
    setFailed(false);
    ref.current?.reload();
  };

  if (offline || failed) {
    markPortalReady();
    return (
      <View style={[styles.center, { paddingTop: inset ? insets.top : 0 }]}>
        <Text style={styles.title}>لا اتّصال بالإنترنت</Text>
        <Text style={styles.body}>تأكّد من اتّصالك، ثمّ أعد المحاولة.</Text>
        <Pressable style={styles.button} onPress={retry} accessibilityRole="button">
          <Text style={styles.buttonText}>أعد المحاولة</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.fill, { paddingTop: inset ? insets.top : 0 }]}>
      <AdeebWebView
        ref={ref}
        source={{ uri: SITE_URL + path }}
        applicationNameForUserAgent={APP_UA_TAG}
        sharedCookiesEnabled
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures
        startInLoadingState
        renderLoading={() => (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        )}
        onShouldStartLoadWithRequest={onShouldStart}
        onNavigationStateChange={onNavigation}
        onMessage={onMessage}
        injectedJavaScriptBeforeContentLoaded={beforeLoad(tab, island)}
        onLoadEnd={markPortalReady}
        onError={() => setFailed(true)}
        style={styles.fill}
      />
    </View>
  );
}

// كحليُّ ٧٠٠ من رموز الهويّة (packages/design-system/tokens.ts)
const NAVY = "#274060";

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  title: { fontSize: 20, fontWeight: "700", color: NAVY },
  body: { fontSize: 15, color: "#545c6d", textAlign: "center" },
  button: { marginTop: 8, backgroundColor: NAVY, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});

/**
 * ما يُكتب في الصفحة قبل تحميلها: البابُ الذي تحمله، وحشوُ القطعة. الحشوُ قاعدةُ CSS يضعها التطبيق لأنّه
 * وحده يعرف ارتفاعَ القطعة: آخرُ اللوحة (`.ash-content`) وآخرُ بوّابة الصديق (`.agw`) يُمرَّران
 * فوقها بمتنفَّس، ومِرقمُ ديبو (`.dchs-dock`) يقف فوق دائرته.
 */
function beforeLoad(tab: string | undefined, island: number) {
  const js: string[] = [];
  if (tab) js.push(`window.__adeebTab=${JSON.stringify(tab)};`);
  if (island > 0) {
    const css =
      `html[data-app-tabs="native"] .ash-content{padding-bottom:${island}px!important}` +
      `html[data-app-tabs="native"] .agw{padding-bottom:${island}px!important}` +
      `html[data-app-tabs="native"] .dchs-dock>.dchs-col{padding-bottom:${island - 12}px!important}`;
    js.push(
      `(function(){var s=document.createElement("style");s.id="adeeb-island";s.textContent=${JSON.stringify(css)};` +
        `(document.head||document.documentElement).appendChild(s);})();`,
    );
  }
  return js.length ? js.join("") + "true;" : undefined;
}
