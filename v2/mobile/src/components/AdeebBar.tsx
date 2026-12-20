import { useEffect, useState } from "react";
import { I18nManager, Image, Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Canvas, Circle, LinearGradient, Rect, RoundedRect, vec } from "@shopify/react-native-skia";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import type { BarItem } from "@/lib/appTabs";
import { tabIcon } from "@/lib/tabIcons";

/**
 * **قطعةٌ ملتصقةٌ بالقاع** (محمد 2026-12-08، البديل «أ»): رأى الجزيرةَ الطافية على جوّاله فاصلًا معلّقًا يُرى
 * المحتوى من تحته وحوله، فصار الشريطُ قطعةً واحدةً تمتدّ إلى حافّة الشاشة ولا يُرى شيءٌ تحتها. وبقي داخلُها
 * ما اعتمده من الجزيرة كما هو: الحبّةُ المنزلقة، والخيط، وحلقةُ ديبو.
 *
 * **شريطُ أدِيب = جزيرةُ البوّابة** (اعتمده محمد 2026-12-07، بعد أن رأى الكحليَّ المسطّحَ ضعيفًا والمذهّبَ
 * مبالغًا فيه). وهو قرارُه نفسُه في 2026-08-20 للبوّابة على الجوّال: «الكرومُ يحسن به أن ينسحب، والذهبُ يبقى
 * حدثًا يرتفع مع الورقة». فالقيمُ هنا قيمُ `.mnav` في `packages/design-system/components.css` حرفًا:
 * سطحٌ فاتحٌ بحدٍّ رفيعٍ وزاويةِ الأساس، وحبّةٌ فاتحةٌ تنزلق إلى الباب المفتوح، وخيطٌ بتدرّج الهويّة يُخَطّ
 * على رأسها من وسطه، والأيقوناتُ duotone لا تتبدّل (يتبدّل حبرُها ومقاسُها). والإضافةُ الوحيدة ديبو في الوسط
 * بحلقةٍ من تدرّج الهويّة نفسِه، يستعمله الأعضاء.
 *
 * ويتبع وضعَ الموقع (فاتح أو داكن) كما يقوله الموقع للتطبيق، لا وضعَ الجهاز: الموقعُ فاتحٌ ما لم يُختر غيره.
 */

const PAD = 6;
const ITEM_H = 46;
const STROKE = 1.75;
export const ISLAND_H = ITEM_H + PAD * 2 + STROKE * 2;
/** ما ترتفع به دائرةُ ديبو فوق صفّ الأبواب. */
const BUMP_RAW = 22;
export const BUMP = BUMP_RAW;
/** حافّةُ القطعة يمينًا ويسارًا، وزاويتا رأسها. */
const SIDE = 18;
const CAP = 22;
/** ما تبرزه دائرةُ ديبو فوق رأس القطعة. */
const RING_OVER = BUMP_RAW - PAD - STROKE;

const DUR = 250;
const EASE = Easing.bezier(0.2, 0.6, 0.2, 1);

const FACE = require("../../assets/deebo-face.png");

/** ارتفاعُ القطعة كلُّها: رأسُها وصفُّ الأبواب وحافّةُ الجهاز تحته. */
export function dockHeight(insetBottom: number) {
  return STROKE + PAD + ITEM_H + PAD + insetBottom;
}

/**
 * أين تنتهي نافذةُ الصفحة: تحت رأس القطعة بقدر زاويتها، فلا يُرى فراغٌ في الزاويتين، والباقي مستورٌ بجسم القطعة.
 */
export function dockSpace(insetBottom: number) {
  return dockHeight(insetBottom) - CAP;
}

/** حشوُ آخر الصفحة حتى يقف آخرُ سطرٍ فوق القطعة ودائرةِ ديبو بمتنفَّس 24. */
export const PAGE_PAD = CAP + RING_OVER + 24;

const LIGHT = {
  surface: "#ffffff",
  stroke: "#bccfe0", // steel-200
  muted: "#5c6678", // color-text-muted
  primary: "#274060", // navy-700
  pill: "#e7ebf0", // aurora-brand
  thread: ["#5e88ab", "#1e3350"], // grad-primary: steel-400 ⇐ navy-800
  shadow: "rgb(69,113,154)",
};
const DARK = {
  surface: "#16263a", // navy-900
  stroke: "rgba(238,243,248,0.12)", // steel-50 12%
  muted: "#bccfe0", // steel-200
  primary: "#dce5ef", // steel-100
  pill: "#1e3249", // steel-500 16% في navy-900
  thread: ["#45719a", "#274060"], // ad-fill الداكن: steel-500 ⇐ navy-700
  shadow: "#000",
};

export const FONT = {
  bold: Platform.select({ ios: "LyonArabicDisplay-Bold", default: "lyon-arabic-bold" }),
  black: Platform.select({ ios: "LyonArabicDisplay-Black", default: "lyon-arabic-black" }),
};

export function AdeebBar({
  items,
  current,
  onPress,
  dark,
  hidden,
}: {
  items: BarItem[];
  current: string;
  onPress: (item: BarItem) => void;
  dark: boolean;
  hidden: boolean;
}) {
  const insets = useSafeAreaInsets();
  const c = dark ? DARK : LIGHT;
  const [w, setW] = useState(0);
  const slot = w > 0 ? (w - PAD * 2) / items.length : 0;
  const at = Math.max(0, items.findIndex((i) => i.href === current));
  const dir = I18nManager.isRTL ? -1 : 1;

  // الحبّةُ تنزلق، والخيطُ يُخَطّ من وسطه مع كلّ باب (350ms، ease-in-out كما في `.mnav-thr`).
  const x = useSharedValue(0);
  const thread = useSharedValue(1);
  const away = useSharedValue(0);
  useEffect(() => {
    x.value = withTiming(at * slot * dir, { duration: DUR, easing: EASE });
    thread.value = 0;
    thread.value = withTiming(1, { duration: 350, easing: Easing.inOut(Easing.ease) });
  }, [at, slot, dir, x, thread]);
  // ورقةُ «الكلّ» تأخذ مكانَ القطعة: تنزل القطعةُ وتعود حين تُغلق الورقة.
  useEffect(() => {
    away.value = withTiming(hidden ? 1 : 0, { duration: DUR, easing: EASE });
  }, [hidden, away]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const threadStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: thread.value }] }));
  // يُحسب خارج الـworklet: دالّةٌ عاديّةٌ لا تُنادى من خيط الواجهة.
  const dh = dockHeight(insets.bottom);
  const islandStyle = useAnimatedStyle(() => ({
    opacity: 1 - away.value,
    transform: [{ translateY: away.value * (dh + BUMP) }],
  }));

  return (
    <Animated.View
      pointerEvents={hidden ? "none" : "auto"}
      style={[
        styles.island,
        { height: dh, paddingBottom: PAD + insets.bottom, backgroundColor: c.surface, borderColor: c.stroke, shadowColor: c.shadow },
        islandStyle,
      ]}
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width - (SIDE - PAD) * 2)}
    >
      {slot > 0 ? (
        <Animated.View style={[styles.pill, { width: slot }, pillStyle]} pointerEvents="none">
          <Canvas style={StyleSheet.absoluteFill}>
            <RoundedRect x={0} y={0} width={slot} height={ITEM_H} r={16 - PAD}>
              <LinearGradient start={vec(slot * 0.33, 0)} end={vec(slot * 0.67, ITEM_H)} colors={[c.pill, `${c.pill}00`]} positions={[0, 0.72]} />
            </RoundedRect>
          </Canvas>
          <Animated.View style={[styles.thread, threadStyle]}>
            <Canvas style={StyleSheet.absoluteFill}>
              <Rect x={0} y={0} width={slot * 0.48} height={3}>
                <LinearGradient start={vec(0, 0)} end={vec(slot * 0.48, 3)} colors={c.thread} />
              </Rect>
            </Canvas>
          </Animated.View>
        </Animated.View>
      ) : null}

      {items.map((item) => (
        <Door key={item.href} item={item} on={item.href === current} c={c} onPress={onPress} />
      ))}
    </Animated.View>
  );
}

function Door({
  item,
  on,
  c,
  onPress,
}: {
  item: BarItem;
  on: boolean;
  c: typeof LIGHT;
  onPress: (item: BarItem) => void;
}) {
  // الرسمُ يكبر قليلًا ويرتفع حين تصل الحبّةُ تحته — حركةٌ لا وزنٌ يتبدّل.
  const lift = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    lift.value = withTiming(on ? 1 : 0, { duration: DUR, easing: EASE });
  }, [on, lift]);
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -lift.value }, { scale: 1 + 0.08 * lift.value }],
  }));
  const ink = on ? c.primary : c.muted;
  const Icon = tabIcon(item.icon);

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.door, pressed && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={item.label}
    >
      {item.kind === "deebo" ? (
        <>
          <View style={styles.face} pointerEvents="none">
            <Canvas style={StyleSheet.absoluteFill}>
              <Circle cx={26} cy={26} r={26}>
                <LinearGradient start={vec(0, 0)} end={vec(52, 52)} colors={c.thread} />
              </Circle>
            </Canvas>
            <Image source={FACE} style={styles.faceImg} />
          </View>
          <View style={styles.iconSpace} />
        </>
      ) : (
        <Animated.View style={iconStyle}>
          <Icon size={21} color={ink} weight="duotone" />
        </Animated.View>
      )}
      <Text style={[styles.label, { color: ink, fontFamily: on ? FONT.black : FONT.bold }]} numberOfLines={1}>
        {item.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  island: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: PAD,
    paddingHorizontal: SIDE,
    borderTopWidth: STROKE,
    borderTopLeftRadius: CAP,
    borderTopRightRadius: CAP,
    shadowOpacity: 0.22,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: -6 },
    elevation: 8,
  },
  pill: { position: "absolute", top: PAD, start: SIDE, height: ITEM_H },
  thread: { position: "absolute", top: 0, left: "26%", right: "26%", height: 3, borderRadius: 3, overflow: "hidden" },
  door: { flex: 1, height: ITEM_H, alignItems: "center", justifyContent: "center", gap: 2, paddingTop: 10, paddingBottom: 5 },
  pressed: { transform: [{ scale: 0.94 }] },
  label: { fontSize: 10.5, lineHeight: 15, textAlign: "center" },
  iconSpace: { width: 21, height: 21 },
  face: {
    position: "absolute",
    top: -BUMP,
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "rgb(69,113,154)",
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
  },
  faceImg: { width: 46, height: 46, borderRadius: 23, backgroundColor: "#fff" },
});
