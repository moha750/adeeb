/**
 * **البالوناتُ المحتفية** (محمد ٢٠٢٦-١٢-١٠، صفحةُ «مبروك قبولك»): لوحةٌ (`canvas`) تصعد فيها بالوناتٌ من تحت الشاشة، كلٌّ بخيطه
 * يتمايل، ثمّ تخرج من أعلاها وتنطفئ اللوحة. أختُ القصاصات (`lib/confetti.ts`) في عقدها: **لا لونَ فيها**، تُعطى أسماءَ رموزٍ تُقرأ
 * من اللوحة نفسِها، ومن طلب تقليلَ الحركة لا تُستدعى له (ذلك على المستدعي). تُرجع دالّةَ إيقاف.
 */

type Balloon = { x: number; y: number; vy: number; r: number; amp: number; freq: number; ph: number; c: string; delay: number };

export function balloons(cv: HTMLCanvasElement, tokens: string[], { count = 16, pace = 1 }: {
  /** عددُها في الشاشة العريضة، ويقلّ في الضيّقة بقدر عرضها */
  count?: number;
  /** سرعةُ صعودها: دون الواحد أبطأ */
  pace?: number;
} = {}) {
  const ctx = cv.getContext("2d");
  const css = getComputedStyle(cv);
  const COLORS = tokens.map((t) => css.getPropertyValue(t).trim()).filter(Boolean);
  if (!ctx || COLORS.length === 0) return () => {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = 0, H = 0;
  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  window.addEventListener("resize", size);

  const n = Math.max(7, Math.round(count * Math.min(1, W / 1100)));
  const unit = Math.min(W, H);
  const list: Balloon[] = Array.from({ length: n }, (_, i) => {
    const r = unit * (0.045 + Math.random() * 0.03);
    return {
      // موزّعةٌ على العرض كلِّه بلا تكدّس: لكلٍّ شريحتُه وفيها موضعٌ عشوائيّ
      x: ((i + 0.15 + Math.random() * 0.7) / n) * W,
      y: H + r * 2 + Math.random() * H * 0.35,
      vy: (H / (5.5 + Math.random() * 2.5)) * pace,
      r,
      amp: r * (0.35 + Math.random() * 0.5),
      freq: 0.6 + Math.random() * 0.6,
      ph: Math.random() * Math.PI * 2,
      c: COLORS[i % COLORS.length],
      delay: Math.random() * 1.4,
    };
  });

  const draw = (b: Balloon, t: number) => {
    const sway = Math.sin(t * b.freq + b.ph);
    const cx = b.x + sway * b.amp;
    const cy = b.y;
    const rx = b.r * 0.86, ry = b.r;
    // الخيط: منحنًى يتمايل عكسَ البالون فيبدو مشدودًا إليه
    ctx.beginPath();
    ctx.moveTo(cx, cy + ry + b.r * 0.12);
    ctx.bezierCurveTo(cx - sway * b.r * 0.5, cy + ry + b.r * 0.9, cx + sway * b.r * 0.5, cy + ry + b.r * 1.6, cx - sway * b.r * 0.2, cy + ry + b.r * 2.4);
    ctx.strokeStyle = b.c;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1, b.r * 0.03);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // الجسم ثمّ العقدة
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, sway * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = b.c;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy + ry - b.r * 0.02);
    ctx.lineTo(cx - b.r * 0.1, cy + ry + b.r * 0.14);
    ctx.lineTo(cx + b.r * 0.1, cy + ry + b.r * 0.14);
    ctx.closePath();
    ctx.fill();
    // لمعةٌ بيضاء خفيفة في أعلى الجسم: تجعله منفوخًا لا قرصًا
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.35, cy - ry * 0.4, rx * 0.18, ry * 0.3, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.fill();
  };

  let raf = 0;
  let last = performance.now();
  let t = 0;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const b of list) {
      if (t < b.delay) { alive++; continue; }
      b.y -= b.vy * dt;
      if (b.y + b.r * 3.6 > 0) { alive++; draw(b, t); }
    }
    if (alive) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); ctx.clearRect(0, 0, W, H); };
}
