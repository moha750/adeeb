import { useState } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import "@/lib/splash";
import { LaunchAnimation } from "@/components/LaunchAnimation";

/**
 * **الجذر**: البيتُ (`index`: الدخول، أو الغرفُ وشريطُ أدِيب) ومن فوقه **الورقة** (`sheet`) — صفحةٌ من
 * أدِيب خارج البوّابة يبلغها رابطٌ فيها تُفتح ورقةً تصعد فوقها وتُسحب لتُغلق (2026-12-07).
 * وحركةُ البدء فوق ذلك كلِّه حتّى تجهز البوّابة، ثمّ تُزال (انظر LaunchAnimation).
 */
export default function RootLayout() {
  const [launching, setLaunching] = useState(true);
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="sheet" options={{ presentation: "modal" }} />
      </Stack>
      {launching && <LaunchAnimation onDone={() => setLaunching(false)} />}
    </View>
  );
}
