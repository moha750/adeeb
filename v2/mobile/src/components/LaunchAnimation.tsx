import { useEffect, useMemo } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import {
  Canvas,
  Group,
  Path,
  Picture,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  createPicture,
  type SkPath,
} from "@shopify/react-native-skia";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { LOGO_FILL, LOGO_SEGMENTS, LOGO_SHADE } from "@/lib/logoGeometry";
import { hideNativeSplash, onPortalReady } from "@/lib/splash";

/**
 * **حركةُ البدء: دوّامةُ الخطوط** (اختارها محمد 2026-12-07 من بين قراءتين لفكرته هو).
 *
 * حدودُ الشعار مقطّعةٌ ١٥٧ قطعة، وكلُّ قطعةٍ خطٌّ يأتي من حافّة الشاشة، يلتفّ حول المركز
 * ويستقرّ في موضعه من الشعار. فإذا اكتملت الحدودُ امتلأ الشعارُ أبيضَ كما هو، ويبقى حتّى تجهز
 * البوّابة، ثمّ يعود خطوطًا تتفرّق إلى حيث جاءت وتنكشف البوّابةُ تحتها.
 *
 * الرسمُ بـSkia على معالج الرسوم، والخطوطُ كلُّها صورةٌ واحدةٌ تُرسم في كلّ إطار (`Picture`)
 * لا ١٥٧ مكوّنًا، حتّى تبقى سلسةً على الأجهزة القديمة.
 *
 * الأرقامُ منقولةٌ من المعاينة التي رآها واختارها (ارتفاعُها 630 نقطة): نرسم في مساحةٍ ارتفاعُها
 * 630 ثمّ نكبّرها إلى الشاشة، فتبقى النسبُ والسرعاتُ كما رآها على أيّ جهاز.
 */

const NAVY = "#274060";
const VH = 630;
/** الشعارُ ٣٦٪ من ارتفاع الشاشة؛ وارتفاعُه في مساحته 814. */
const LOGO_S = (0.36 * VH) / 814;
const START_DELAY = 250;
const HOLD = 220;
const FILL_MS = 450;
const FILL_OUT_MS = 200;
const FLY_MS = 750;
const FADE_FROM = 350;
const FADE_MS = 500;

type Line = {
  path: SkPath;
  T: number;
  Ls: number;
  delay: number;
  dur: number;
  trail: number;
};

/** عشوائيٌّ ثابتُ البذرة، فتجري الدوّامةُ كلَّ مرّةٍ كما جرت في المعاينة. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Pt = [number, number];

function bezier(a: Pt, b: Pt, c: Pt, d: Pt, n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
      u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
    ]);
  }
  return out;
}

function polyLength(pts: Pt[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) {
    L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return L;
}

function buildLines(VW: number): { lines: Line[]; gather: number } {
  const CX = VW / 2;
  const CY = VH / 2;
  const R = rng(13);
  const r = Math.max(VW, VH) * 0.75;
  let gather = 0;
  const n = LOGO_SEGMENTS.length;
  const lines = LOGO_SEGMENTS.map((flat, k) => {
    const seg: Pt[] = [];
    for (let i = 0; i < flat.length; i += 2) {
      seg.push([CX + (flat[i] - 540) * LOGO_S, CY + (flat[i + 1] - 540) * LOGO_S]);
    }
    const p0 = seg[0];
    const p1 = seg[Math.min(3, seg.length - 1)];
    let dx = p1[0] - p0[0];
    let dy = p1[1] - p0[1];
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl;
    dy /= dl;
    // يبدأ الخطُّ من حافّةٍ حول الشاشة، ونقطةُ انحنائه الأولى مُدارةٌ حول المركز فيلتفّ.
    const a = R() * Math.PI * 2;
    const O: Pt = [CX + Math.cos(a) * r, CY + Math.sin(a) * r * 0.9];
    const ta = a + Math.PI * 0.55;
    const c1: Pt = [CX + Math.cos(ta) * r * 0.55, CY + Math.sin(ta) * r * 0.55];
    // ونقطتُه الأخيرة على امتداد حدّ الشعار، فيدخل في موضعه بلا كسر.
    const k2 = 40 + R() * 60;
    const c2: Pt = [p0[0] - dx * k2, p0[1] - dy * k2];
    const approach: Pt[] = [O, ...bezier(O, c1, c2, p0, 28)];
    const A = polyLength(approach);
    const Ls = polyLength(seg);
    const all = approach.concat(seg.slice(1));
    const path = Skia.Path.Polygon(
      all.map(([x, y]) => Skia.Point(x, y)),
      false
    );
    const delay = (k / n) * 500 + R() * 250;
    const dur = 1050 + R() * 450;
    const trail = 30 + R() * 70;
    gather = Math.max(gather, delay + dur);
    return { path, T: A + Ls, Ls, delay, dur, trail };
  });
  return { lines, gather };
}

const clamp01 = (v: number) => {
  "worklet";
  return v < 0 ? 0 : v > 1 ? 1 : v;
};
const inOut3 = (t: number) => {
  "worklet";
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const out3 = (t: number) => {
  "worklet";
  return 1 - Math.pow(1 - t, 3);
};

export function LaunchAnimation({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const k = height / VH;
  const VW = width / k;
  const reduced = useReducedMotion();

  const { lines, gather } = useMemo(() => buildLines(VW), [VW]);
  const fills = useMemo(
    () => ({
      white: LOGO_FILL.map((d) => Skia.Path.MakeFromSVGString(d)).filter(
        (p): p is SkPath => p !== null
      ),
      shade: LOGO_SHADE.map((d) => Skia.Path.MakeFromSVGString(d)).filter(
        (p): p is SkPath => p !== null
      ),
    }),
    []
  );
  const flyTotal = useMemo(
    () => FILL_OUT_MS + Math.max(FADE_FROM + FADE_MS, ...lines.map((l) => l.delay * 0.35 + FLY_MS)),
    [lines]
  );

  /** ثلاثُ ساعات: تجمّعُ الخطوط، وامتلاءُ الشعار، والخروج. */
  const clock = useSharedValue(0);
  const fill = useSharedValue(0);
  const out = useSharedValue(0);

  useEffect(() => {
    const introMs = reduced ? 0 : START_DELAY + gather + HOLD + FILL_MS;
    if (reduced) {
      // من طلب تقليل الحركة يرى الشعارَ ثابتًا، ثمّ يتلاشى عن البوّابة.
      clock.value = gather;
      fill.value = 1;
    } else {
      clock.value = withDelay(
        START_DELAY,
        withTiming(gather, { duration: gather, easing: Easing.linear })
      );
      fill.value = withDelay(
        START_DELAY + gather + HOLD,
        withTiming(1, { duration: FILL_MS, easing: Easing.out(Easing.cubic) })
      );
    }
    let introDone = false;
    let ready = false;
    let leaving = false;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    const leave = () => {
      if (leaving || !introDone || !ready) return;
      leaving = true;
      out.value = withTiming(flyTotal, { duration: flyTotal, easing: Easing.linear });
      doneTimer = setTimeout(onDone, flyTotal + 30);
    };
    const introTimer = setTimeout(() => {
      introDone = true;
      leave();
    }, introMs);
    const off = onPortalReady(() => {
      ready = true;
      leave();
    });
    return () => {
      clearTimeout(introTimer);
      if (doneTimer) clearTimeout(doneTimer);
      off();
    };
    // تجري مرّةً واحدةً عند فتح التطبيق.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const picture = useDerivedValue(() =>
    createPicture((canvas) => {
      const o = out.value;
      const g = clock.value;
      const f = fill.value;
      // تبهت الخطوطُ تحت الشعار حين يمتلئ، وتعود كاملةً حين يرجع خطوطًا.
      const base = o > 0 ? 1 : 1 - out3(clamp01((f - 0.4) / 0.6));
      if (base <= 0) return;
      const paint = Skia.Paint();
      paint.setStyle(PaintStyle.Stroke);
      paint.setStrokeWidth(1.2);
      paint.setStrokeCap(StrokeCap.Round);
      paint.setStrokeJoin(StrokeJoin.Round);
      paint.setColor(Skia.Color("white"));
      for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        let e: number;
        if (o > 0) {
          if (o < FILL_OUT_MS) e = 1;
          else {
            const t = clamp01((o - FILL_OUT_MS - l.delay * 0.35) / FLY_MS);
            e = 1 - t * t * t;
          }
        } else {
          e = inOut3(clamp01((g - l.delay) / l.dur));
        }
        if (e <= 0) continue;
        // نافذةٌ تسير على طريق الخطّ: ذيلٌ يقصر حتّى لا يبقى إلّا قطعتُه من الشعار.
        const end = e * l.T;
        const vis = Math.min(end, l.Ls + l.trail * (1 - e));
        const start = end - vis;
        const p = Skia.Path.Trim(l.path, start / l.T, end / l.T, false);
        if (!p) continue;
        paint.setAlphaf(base * Math.min(1, e * 6));
        canvas.drawPath(p, paint);
      }
    })
  );

  const fillOpacity = useDerivedValue(() =>
    out.value > 0 ? 1 - clamp01(out.value / FILL_OUT_MS) : fill.value
  );
  const veil = useAnimatedStyle(() => ({
    opacity: 1 - inOut3(clamp01((out.value - FILL_OUT_MS - FADE_FROM) / FADE_MS)),
  }));

  const CX = VW / 2;
  const CY = VH / 2;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veil]} onLayout={hideNativeSplash}>
      <Canvas style={StyleSheet.absoluteFill}>
        <Group transform={[{ scale: k }]}>
          <Picture picture={picture} />
          <Group
            opacity={fillOpacity}
            transform={[
              { translateX: CX },
              { translateY: CY },
              { scale: LOGO_S },
              { translateX: -540 },
              { translateY: -540 },
            ]}
          >
            {fills.white.map((p, i) => (
              <Path key={`w${i}`} path={p} color="white" />
            ))}
            <Path path={fills.shade[0]} color={NAVY} opacity={0.1} />
            <Path path={fills.shade[1]} color={NAVY} opacity={0.05} />
          </Group>
        </Group>
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: NAVY },
});
