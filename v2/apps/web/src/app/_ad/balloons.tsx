"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { balloons } from "@/lib/balloons";

/** ألوانُ البالونات رموزٌ من الهويّة (`.ad-balloons` في `ad.css`)، فلا يُكتب لونٌ هنا */
const TOKENS = ["--bl-1", "--bl-2", "--bl-3", "--bl-4"];
const noop = () => () => {};

/**
 * **بالوناتُ الفرح** (محمد ٢٠٢٦-١٢-١٠، صفحةُ «مبروك قبولك»): لوحةٌ تغطّي الشاشة ولا تُنقَر، تصعد فيها البالوناتُ مرّةً حين `on` ثمّ
 * تخرج من أعلاها. أختُ `AdConfetti` في كلّ شيء: بوّابةٌ إلى `body` بعد الترطيب، ومن طلب في جهازه تقليلَ الحركة لا يراها.
 */
export function AdBalloons({ on }: { on: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const client = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!on || !client || !cv.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return balloons(cv.current, TOKENS, { count: 16, pace: 0.85 });
  }, [on, client]);
  if (!on || !client) return null;
  return createPortal(<canvas ref={cv} className="ad-balloons" aria-hidden="true" />, document.body);
}
