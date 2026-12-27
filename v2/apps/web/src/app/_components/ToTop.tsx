"use client";

import { ArrowUp } from "@/app/_components/glyphs";

/** «للأعلى»: يحترم من قلّل الحركة، فيصعد به بلا تمرير */
export const ToTop = () => (
  <button type="button" className="ad-ftr-top" onClick={() => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
    <ArrowUp size={14} />
    <span>للأعلى</span>
  </button>
);
