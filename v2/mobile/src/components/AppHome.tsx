import { useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PortalView } from "@/components/PortalView";
import { AllSheet } from "@/components/AllSheet";
import { AdeebBar, PAGE_PAD, dockSpace } from "@/components/AdeebBar";
import {
  DEEBO_HREF,
  PORTAL_HREF,
  barItems,
  emitRetap,
  openAll,
  setActive,
  useAppTabs,
  type BarItem,
} from "@/lib/appTabs";

/**
 * **بيتُ التطبيق**: من لم يدخل يرى صفحةَ الدخول وحدها بلا شريط («ادخل» و«أنشئ حسابًا»، ومستقبلًا
 * خياراتُ أدِيب الأخرى). ومن دخل يرى غرفَه وشريطَ أدِيب (`AdeebBar`).
 *
 * لكلّ بابٍ نافذتُه، تُبنى أوّلَ ما يُفتح وتبقى بعده مخفيّةً لا مهدومة — فيعود صاحبُها إلى غرفته كما
 * تركها (ومحادثتُه مع ديبو كما هي). والمفتاحُ جيلُ الغرف (`gen`): إن دخل حسابٌ آخر بُنيت كلُّها من جديد.
 */
export function AppHome() {
  const { loaded, rooms, more, gen, active, sheet, dark, ground } = useAppTabs();
  const insets = useSafeAreaInsets();
  const mounted = useRef<{ gen: number; set: Set<string> }>({ gen: -1, set: new Set() });

  // تحت حركة البدء: الغرفُ المحفوظةُ تُقرأ في أجزاءٍ من الثانية، ولا يُرسم شيءٌ ثمّ يتبدّل.
  if (!loaded) return null;
  if (!rooms) return <PortalView key={`out:${gen}`} path={PORTAL_HREF} tab={PORTAL_HREF} portal />;

  const items = barItems(rooms, more);
  const doors = items.filter((i) => i.kind !== "all");
  const current = active && doors.some((d) => d.href === active) ? active : rooms[0].href;

  if (mounted.current.gen !== gen) mounted.current = { gen, set: new Set() };
  mounted.current.set.add(current);

  const press = (item: BarItem) => {
    if (item.kind === "all") return openAll();
    if (item.href === current) return emitRetap(current);
    setActive(item.href);
  };

  return (
    <View style={[styles.fill, { backgroundColor: ground }]}>
      {/* النوافذُ تنتهي داخل القطعة تحت زاويتَي رأسها، فلا يُرى شيءٌ تحتها (محمد 2026-12-08: الجزيرةُ الطافية
          بدت فاصلًا يُرى ما تحته)، وآخرُ الصفحة محشوٌّ حتّى يقف فوقها. وحين تُفتح ورقةُ «الكلّ» تنزل القطعةُ
          وتمتدّ النافذةُ إلى القاع فتأخذ الورقةُ مكانها — سطحٌ واحدٌ لا ورقةٌ فوق شريط. */}
      <View style={[styles.fill, { marginBottom: sheet ? 0 : dockSpace(insets.bottom) }]}>
        {doors.map((d) =>
          mounted.current.set.has(d.href) ? (
            <View
              key={`${gen}:${d.href}`}
              style={[
                StyleSheet.absoluteFill,
                d.href !== current && styles.hidden,
              ]}
            >
              <PortalView
                path={d.href}
                tab={d.href}
                portal={d.href !== DEEBO_HREF}
                active={d.href === current}
                island={PAGE_PAD}
              />
            </View>
          ) : null,
        )}
      </View>
      <AdeebBar items={items} current={current} onPress={press} dark={dark} hidden={sheet} />
      {/* ورقةُ «الكلّ» فوق الشريط والصفحة معًا: يُعتمان تحتها ولا ينزل الشريط (محمد 2026-12-08). */}
      <AllSheet />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { display: "none" },
});
