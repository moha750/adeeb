import { useLocalSearchParams } from "expo-router";
import { PortalView } from "@/components/PortalView";

/**
 * **الورقة** — صفحةٌ من أدِيب خارجَ البوّابة (الأخبار، ديبو، المكتبة…) تصعد فوق الغرفة وتُسحب لتُغلق.
 * يطلبها الموقعُ بـ`adeeb:open` (انظر `AppTabsBridge`)، والمسارُ داخليٌّ دائمًا.
 */
export default function Sheet() {
  const { path } = useLocalSearchParams<{ path?: string }>();
  const safe = typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/news";
  return <PortalView path={safe} inset={false} />;
}
