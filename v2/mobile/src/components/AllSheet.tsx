import { useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, useAnimatedKeyboard, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { SvgXml } from "react-native-svg";
import { Layout, MagnifyingGlass, X } from "phosphor-react-native";
import { closeAll, currentDoor, goFromSheet, useAppTabs, type SheetGroup } from "@/lib/appTabs";
import { tabIcon } from "@/lib/tabIcons";
import { NAQSH_BODY, NAQSH_H, NAQSH_W } from "@/lib/naqsh";
import { FONT } from "@/components/AdeebBar";

/**
 * **ورقةُ «الكلّ» يرسمها التطبيق** (محمد 2026-12-08): كانت ورقةَ الموقع، وما يرسمه الموقعُ لا يعلو ما يرسمه
 * التطبيق، فكان الشريطُ ينزل ليفسح لها. والآن يبقى الشريطُ في مكانه، فيُعتم مع الصفحة، وتصعد الورقةُ فوقه.
 *
 * وهي `MobileSheet` الموقع نفسُها بقيمها (`.mnsh` و`.ash-*` في `components.css`): اللوحُ المذهّب (التدرّج،
 * والشبكةُ 44 بقناعها القطريّ، والنقشُ بعرض 1522، والحجابان)، والمقبضُ يُسحب، والبحثُ، والرؤوسُ بخيطها،
 * والبندُ النشط بحجابٍ فاتحٍ وحلقة. والخريطةُ يقولها الموقع (`groups` في `adeeb:tabs`) فلا تُكتب هنا.
 */

const INK = "#eef3f8"; // steel-50 — الأسطع: العنوان والبندُ النشط
const INK2 = "#dce5ef"; // steel-100 — المتن
const INK3 = "#bccfe0"; // steel-200 — الثانويّ
const veil = (a: number) => `rgba(238,243,248,${a})`; // steel-50 بشفافيّة
const EASE = Easing.bezier(0.2, 0.6, 0.2, 1); // --ease-standard
const RISE = Easing.bezier(0.32, 0.72, 0, 1); // صعودُ الورقة كما اعتُمد في المعاينة

/**
 * اللوحُ المذهّب طبقاتٍ كما في `.ash-canvas`: (١) التدرّجُ والشبكةُ 44 بقناعها القطريّ، (٢) النقش، (٣) الحجابان.
 * والنقشُ طبقةٌ وحدَها تتبع العرضَ لا الارتفاع (مثبَّتٌ أعلى الوسط بعرض 1522): فلا يُعاد تحليلُ مساره الطويل
 * كلّما طالت الورقةُ أو قصُرت مع البحث. والتدرّجُ في الداكن `--ad-fill` (steel-500 ⇐ navy-700) كما في الموقع.
 */
function baseXml(w: number, h: number, dark: boolean) {
  // ‏135° كما في CSS: الخطُّ يمرّ بالمركز وطولُه ما يبلغ الزاويتين.
  const half = (Math.SQRT1_2 * (w + h)) / 2;
  const d = Math.SQRT1_2;
  const line = `gradientUnits="userSpaceOnUse" x1="${w / 2 - d * half}" y1="${h / 2 - d * half}" x2="${w / 2 + d * half}" y2="${h / 2 + d * half}"`;
  const [a, b] = dark ? ["#45719a", "#274060"] : ["#5e88ab", "#1e3350"];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="bg" ${line}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse"><rect x="0" y="0" width="44" height="1" fill="${INK}" fill-opacity="0.15"/><rect x="0" y="0" width="1" height="44" fill="${INK}" fill-opacity="0.15"/></pattern>
<linearGradient id="mk" ${line}><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.38"/><stop offset="0.8" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="m"><rect width="${w}" height="${h}" fill="url(#mk)"/></mask>
</defs>
<rect width="${w}" height="${h}" fill="url(#bg)"/>
<rect width="${w}" height="${h}" fill="url(#grid)" mask="url(#m)"/>
</svg>`;
}
const NAQSH_SHOWN_W = 1522;
const NAQSH_SHOWN_H = (NAQSH_SHOWN_W * NAQSH_H) / NAQSH_W;
const NAQSH_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${NAQSH_W} ${NAQSH_H}"><g fill="#ffffff">${NAQSH_BODY}</g></svg>`;
function veilXml(w: number, h: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<linearGradient id="v1" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="210"><stop offset="0" stop-color="#0e1826" stop-opacity="0.22"/><stop offset="1" stop-color="#0e1826" stop-opacity="0"/></linearGradient>
<linearGradient id="v2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1826" stop-opacity="0"/><stop offset="0.4" stop-color="#0e1826" stop-opacity="0.25"/><stop offset="1" stop-color="#0e1826" stop-opacity="0.6"/></linearGradient>
</defs>
<rect width="${w}" height="${h}" fill="url(#v1)"/>
<rect width="${w}" height="${h}" fill="url(#v2)"/>
</svg>`;
}

/*
 * **البحثُ بحثُ الموقع حرفًا** (`foldSearch` و`matchesSearch` في `packages/design-system/src/lib/search.ts`،
 * و`searchNav` في `nav.ts`): التسويةُ نفسُها، والاستعلامُ كلماتٌ تُطلب في الاسم أو في رأس المجموعة.
 * أيُّ تغييرٍ هناك يُنقل إلى هنا.
 */
const MARKS = /[̀-ًͯ-ٰٟۖ-ۭـ]/g;
const INVISIBLE = /[​-‏؜⁦-⁩﻿]/g;
const DIGITS = /[٠-٩۰-۹]/g;
const LETTERS: Array<[RegExp, string]> = [
  [/ى/g, "ي"],
  [/ة/g, "ه"],
  [/ء/g, ""],
  [/[کڪ]/g, "ك"],
  [/[یې]/g, "ي"],
];
function foldSearch(text: string): string {
  let out = text.normalize("NFKD").toLowerCase().replace(MARKS, "").replace(INVISIBLE, "");
  for (const [re, to] of LETTERS) out = out.replace(re, to);
  return out.replace(DIGITS, (d) => String(d.charCodeAt(0) & 0xf)).replace(/\s+/g, "");
}
function matchesSearch(query: string, ...fields: Array<string | null | undefined>): boolean {
  const terms = query.split(/\s+/).map(foldSearch).filter(Boolean);
  if (terms.length === 0) return true;
  const hay = fields.filter(Boolean).map((f) => foldSearch(f as string));
  return terms.every((t) => hay.some((h) => h.includes(t)));
}
function search(groups: SheetGroup[], q: string): SheetGroup[] {
  if (!q.trim()) return groups;
  return groups.flatMap((g) => {
    const items = g.items.filter((i) => matchesSearch(q, i.label, g.head));
    return items.length ? [{ ...g, items }] : [];
  });
}

export function AllSheet() {
  const { allOpen, groups, paths, heres, dark } = useAppTabs();
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [q, setQ] = useState("");

  const p = useSharedValue(0); // 0 مغلقة ⇐ 1 مفتوحة
  const drag = useSharedValue(0);
  const hRef = useRef(screenH);
  const H = useSharedValue(screenH);
  const kb = useAnimatedKeyboard();

  // **الورقةُ مرسومةٌ دائمًا خارج الشاشة** (لا تُبنى عند الفتح): فتصعد من أوّل إطار، ولا يُحلَّل النقشُ مع كلّ فتح.
  // والبحثُ يُمسح بعد أن تنزل لا قبل (وإلّا طالت الورقةُ وهي تنزل)، ولوحةُ المفاتيح تُطوى مع الإغلاق.
  useEffect(() => {
    if (allOpen) {
      drag.value = 0;
      p.value = withTiming(1, { duration: 420, easing: RISE });
    } else {
      Keyboard.dismiss();
      p.value = withTiming(0, { duration: 250, easing: EASE }, (done) => {
        if (done) scheduleOnRN(setQ, "");
      });
    }
  }, [allOpen, drag, p]);

  // زرُّ الرجوع في أندرويد يغلق الورقة قبل أن يرجع في الصفحة
  useEffect(() => {
    if (!allOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeAll();
      return true;
    });
    return () => sub.remove();
  }, [allOpen]);

  // **المقبضُ يُسحب حقًّا** (كما في الموقع): يتبع الإصبعَ نزولًا، ويُفلَت فيُحسم — تجاوز خُمسَ ارتفاعها
  // أو 90 (أيّهما أصغر) ⇐ تُغلق، ودون ذلك ترتدّ.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 3,
        onPanResponderMove: (_, g) => {
          drag.value = Math.max(0, g.dy);
        },
        onPanResponderRelease: (_, g) => {
          if (g.dy > Math.min(90, hRef.current * 0.2)) closeAll();
          else drag.value = withTiming(0, { duration: 250, easing: EASE });
        },
        onPanResponderTerminate: () => {
          drag.value = withTiming(0, { duration: 250, easing: EASE });
        },
      }),
    [drag],
  );

  // لوحةُ المفاتيح ترفع الورقةَ فوقها وتقصّرها، فيبقى الحقلُ والنتائجُ مرئيّة.
  const sheetStyle = useAnimatedStyle(() => ({
    maxHeight: screenH * 0.82 - kb.height.value,
    transform: [{ translateY: (1 - p.value) * (H.value + kb.height.value) * 1.01 + drag.value - kb.height.value }],
  }));
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: p.value * Math.max(0, 1 - drag.value / H.value),
  }));

  const shown = useMemo(() => search(groups ?? [], q), [groups, q]);
  const base = useMemo(() => (size.w > 0 ? baseXml(size.w, size.h, dark) : null), [size, dark]);
  const veilX = useMemo(() => (size.w > 0 ? veilXml(size.w, size.h) : null), [size]);

  if (!groups) return null;
  const door = currentDoor();
  const here = door ? (heres[door] ?? paths[door] ?? door) : null;

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    hRef.current = height;
    H.value = height;
    if (width !== size.w || height !== size.h) setSize({ w: width, h: height });
  };
  const submit = () => {
    const first = shown[0]?.items[0];
    if (first) goFromSheet(first.href);
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.layer]}
      pointerEvents={allOpen ? "auto" : "none"}
      accessibilityElementsHidden={!allOpen}
      importantForAccessibility={allOpen ? "auto" : "no-hide-descendants"}
    >
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeAll} accessibilityLabel="إغلاق القائمة" />
      </Animated.View>

      <Animated.View
        style={[styles.sheet, { paddingBottom: insets.bottom }, sheetStyle]}
        onLayout={onLayout}
        accessibilityViewIsModal
      >
        <View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? "#36597d" : "#3f6488" }]} pointerEvents="none">
          {base ? <SvgXml xml={base} width={size.w} height={size.h} /> : null}
          {size.w > 0 ? (
            <View style={[styles.naqsh, { left: (size.w - NAQSH_SHOWN_W) / 2 }]}>
              <SvgXml xml={NAQSH_XML} width={NAQSH_SHOWN_W} height={NAQSH_SHOWN_H} />
            </View>
          ) : null}
          {veilX ? (
            <View style={StyleSheet.absoluteFill}>
              <SvgXml xml={veilX} width={size.w} height={size.h} />
            </View>
          ) : null}
        </View>

        <View {...pan.panHandlers}>
          <View style={styles.grab}>
            <View style={styles.grip} />
          </View>
          <View style={styles.brand}>
            <View style={styles.mark}>
              <Layout size={21} color={INK} weight="duotone" />
            </View>
            <Text style={styles.name} numberOfLines={1}>
              بوّابة أدِيب
            </Text>
            <Pressable
              onPress={closeAll}
              style={({ pressed }) => [styles.x, pressed && { backgroundColor: veil(0.09) }]}
              accessibilityRole="button"
              accessibilityLabel="إغلاق القائمة"
            >
              <X size={18} color={INK2} />
            </Pressable>
          </View>
        </View>

        <View style={styles.srch}>
          <MagnifyingGlass size={19} color={INK3} weight="duotone" />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={submit}
            placeholder="ابحث في التبويبات…"
            placeholderTextColor={INK3}
            returnKeyType="go"
            style={styles.srchIn}
            autoCorrect={false}
          />
          {q ? (
            <Pressable onPress={() => setQ("")} hitSlop={10} accessibilityLabel="مسح البحث">
              <X size={15} color={INK3} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.rule} />

        <ScrollView
          style={styles.nav}
          contentContainerStyle={styles.navIn}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {q && shown.length === 0 ? <Text style={styles.none}>لا تبويبَ بهذا الاسم</Text> : null}
          {shown.map((g, gi) => (
            <View key={g.head ?? `g${gi}`} style={styles.group}>
              {g.head ? (
                <View style={styles.head}>
                  <Text style={styles.headTx}>{g.head}</Text>
                  <View style={styles.headLine} />
                </View>
              ) : null}
              {g.items.map((it) => {
                const on = it.href === here;
                const Icon = tabIcon(it.icon);
                return (
                  <Pressable
                    key={it.href + it.label}
                    onPress={() => goFromSheet(it.href)}
                    style={({ pressed }) => [styles.item, on ? styles.itemOn : pressed && { backgroundColor: veil(0.09) }]}
                    accessibilityRole="link"
                    accessibilityState={{ selected: on }}
                  >
                    <Icon size={19} color={on ? INK : INK2} weight="duotone" />
                    <Text style={[styles.lbl, { color: on ? INK : INK2 }]} numberOfLines={1}>
                      {it.label}
                    </Text>
                    {it.badge ? <Text style={styles.badge}>{it.badge}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(14,24,38,0.55)" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
    shadowColor: "rgb(30,51,80)",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 24,
  },
  // فوق الشريط في أندرويد أيضًا: هناك يُرتَّب الإخوةُ بالارتفاع (elevation) لا بالترتيب.
  layer: { zIndex: 10, elevation: 30 },
  naqsh: { position: "absolute", top: 0, width: NAQSH_SHOWN_W, height: NAQSH_SHOWN_H, opacity: 0.15 },
  grab: { alignItems: "center", paddingTop: 9, paddingBottom: 7 },
  grip: { width: 42, height: 4, borderRadius: 2, backgroundColor: veil(0.16) },
  brand: { flexDirection: "row", alignItems: "center", gap: 11, paddingTop: 2, paddingHorizontal: 18 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: veil(0.16),
    borderWidth: 1,
    borderColor: veil(0.22),
  },
  name: { flex: 1, fontFamily: FONT.black, fontSize: 20, lineHeight: 26, color: INK },
  x: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  srch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    marginHorizontal: 12,
    paddingHorizontal: 14,
    height: 48, // ‏48 على الجوّال كما في الموقع (`.ash-srch` تحت 860px)
    borderRadius: 16,
    backgroundColor: veil(0.09),
    borderWidth: 1,
    borderColor: veil(0.16),
  },
  srchIn: { flex: 1, height: "100%", padding: 0, fontFamily: FONT.bold, fontSize: 14.5, color: INK, writingDirection: "rtl" },
  rule: { marginTop: 12, marginHorizontal: 18, marginBottom: 13, height: 1, backgroundColor: veil(0.22) },
  nav: { flexGrow: 0, flexShrink: 1 },
  navIn: { gap: 2, paddingBottom: 6 },
  group: { gap: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 9, paddingTop: 14, paddingHorizontal: 20, paddingBottom: 6 },
  headTx: { fontFamily: FONT.black, fontSize: 13.5, lineHeight: 20, color: INK2 },
  headLine: { flex: 1, height: 1, backgroundColor: veil(0.18) },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "transparent",
  },
  itemOn: { backgroundColor: veil(0.16), borderColor: veil(0.26) },
  lbl: { flex: 1, fontFamily: FONT.bold, fontSize: 14.5, lineHeight: 21 },
  badge: {
    overflow: "hidden",
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 99,
    backgroundColor: veil(0.16),
    color: INK,
  },
  none: { fontFamily: FONT.bold, fontSize: 13.5, color: INK3, paddingHorizontal: 20, paddingVertical: 10 },
});
