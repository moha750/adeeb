"use client";

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { cn } from "../lib/cn";
import { DiscSound } from "../lib/discSound";

/**
 * **جهازُ الأسطوانة** — قسمُ «الهوية الموسيقية» في الرئيسية (اعتمده محمد 2026-12-22 مكان `SoundStage`).
 *
 * مقياسُه المنطق: جهازٌ يُرى من فوق، ولكلّ جزءٍ فيه عمل، وضوءٌ واحدٌ من أعلى اليسار يقع عليه كلِّه.
 *  - **الأسطوانة** تُمسَك وتُلفّ باليد، ولها ثقل: تبدأ وتقف بالتدريج واللحنُ ينزل معها سرعةً وطبقة.
 *  - **الذراع** موضعُ اللحن: تتقدّم معه، وتُحمَل فتوضع حيث يُراد السماع، وتُعاد إلى مسندها فيسكت.
 *  - **الزرّ** وحده يشغّل ويوقف، فلا تفعله نقرةٌ شاردةٌ على الأسطوانة. وهو في ركن القاعدة لا في ثقب الأسطوانة: الثقبُ للمحور الذي تدور حوله.
 *  - **الوقت** رقمٌ على القاعدة: الجاري يمينًا والمدّةُ بعده. وتحته المِزلاقُ الأصليّ لا يُرى إلا حين تبلغه لوحةُ المفاتيح.
 *
 * والأخدودُ من غلاف الطاقة المقيس (`peaks`) بعدد لفّاته الحقيقيّ. وما سُمع منه أثرٌ هادئٌ ثابت لا يتوهّج مع اللحن:
 * الأسطوانةُ لا تضيء، والأثرُ عملُه أن يقول كم مضى (محمد ٢٠٢٦-١٢-٢٢).
 * الألوانُ من رموز `.snd` (`--snd-*`) لا تُكتب هنا.
 */

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

/** دورةٌ كاملةٌ = هذه الثواني من اللحن، سواءٌ دارت وحدها أو باليد. */
const SPIN_SECONDS = 6;
const DEG_PER_SEC = 360 / SPIN_SECONDS;
/** درجاتُ دورة الظهور. */
const INTRO = 110;
/** دون هذه السرعة لا يُسمَع شيء. */
const V_MIN = 0.12;
const TAU = Math.PI * 2;

/** المقاييسُ كلُّها نسبةً من قطر الصحن. والقاعدةُ ١٫٣٦ × ١٫١٢ منه (يطابقها `aspect-ratio` في `.ad-deck`). */
const G = {
  W: 1.36,
  C: { x: 0.56, y: 0.56 },
  platter: 0.505,
  disc: 0.474,
  first: 0.452,
  last: 0.196,
  label: 0.168,
  /** لفّاتُ دقيقتين وأربع ثوانٍ على سرعة ٣٣⅓ في الدقيقة: عددُها على أسطوانةٍ حقيقيّة. */
  turns: 69,
  P: { x: 1.205, y: 0.2 },
  arm: 0.7,
  rest: 1.555,
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - (1 - v) ** 3;
const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const radiusAt = (prog: number) => G.first - (G.first - G.last) * prog;

/** زاويةُ الذراع التي تضع إبرتَها على بُعد `r` من المركز: تقاطعُ دائرتين، والأدنى منهما. */
function armAngle(r: number): number {
  const dx = G.C.x - G.P.x;
  const dy = G.C.y - G.P.y;
  const d = Math.hypot(dx, dy);
  const cos = (G.arm ** 2 + d ** 2 - r ** 2) / (2 * G.arm * d);
  return Math.atan2(dy, dx) - Math.acos(Math.max(-1, Math.min(1, cos)));
}

export type TurntableProps = {
  src: string;
  name: string;
  /** غلافُ الطاقة، من ٠ إلى ١٠٠. */
  peaks: number[];
  /** المدّة بالثواني، تُعرَض قبل أن يُجلَب الملفّ. */
  duration: number;
  /** نقشُ أدِيب الأبيض: وحدةٌ واحدةٌ كبيرة تملأ وسطَ الأسطوانة. */
  seal: string;
  className?: string;
};

type Palette = Record<"ink" | "track" | "played" | "glow" | "base" | "deep" | "labelA" | "labelB", string>;
type Graph = { ctx: AudioContext; gain: GainNode };

function alpha(color: string, a: number): string {
  const c = color.trim();
  if (!c.startsWith("#")) return c.replace(/rgba?\(([^)]+)\)/, (_, v: string) => `rgba(${v.split(/[\s,/]+/).slice(0, 3).join(", ")}, ${a})`);
  const h = c.length === 4 ? [...c.slice(1)].map((x) => x + x).join("") : c.slice(1);
  const n = parseInt(h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
}

/** طبقةٌ تُرسَم مرّةً وتُدار كلَّ إطار، فلا يُعاد رسمُ ألفَي قطعةٍ ستّين مرّةً في الثانية. */
function layer(D: number, dpr: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  // ضِعفُ الدقّة على الأقلّ: الأخاديدُ أدقُّ من نقطة الشاشة العاديّة، فتتموّج حين تدور
  const k = Math.max(2, dpr);
  cv.width = cv.height = Math.ceil(D * 1.04 * k);
  const g = cv.getContext("2d");
  if (g) {
    g.scale(k, k);
    g.translate(D * 0.52, D * 0.52);
    paint(g);
  }
  return cv;
}

/**
 * الأخاديد: لولبٌ واحدٌ متّصل بعدد لفّاته الحقيقيّ. ولا فواصلَ عريضةً فيه لأنّه لحنٌ واحد.
 * والأسطوانةُ الحقيقيّةُ يُقرأ لحنُها من لمعانها: حيث يشتدّ يتّسع الأخدودُ فيلمع، وحيث يهدأ يعتم. فكذلك هنا من `peaks`.
 */
function paintGrooves(g: CanvasRenderingContext2D, D: number, peaks: number[], color: string, lo: number, hi: number) {
  const LEVELS = 9;
  const paths = Array.from({ length: LEVELS }, () => new Path2D());
  const per = 120;
  const segs = Math.round(G.turns * per);
  // متوسّطُ لفّةٍ تقريبًا: يُرى الهدوءُ والشدّةُ حلقاتٍ لا نقاطًا
  const loud = peaks.map((_, i) => {
    const near = peaks.slice(Math.max(0, i - 2), i + 3);
    return near.reduce((a, b) => a + b, 0) / near.length / 100;
  });
  let px = D * G.first;
  let py = 0;
  for (let k = 1; k <= segs; k++) {
    const u = k / segs;
    const a = (-k / per) * TAU;
    const r = D * radiusAt(u);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    const e = loud[Math.min(loud.length - 1, Math.floor(u * loud.length))];
    const p = paths[Math.min(LEVELS - 1, Math.floor(e * e * LEVELS))];
    p.moveTo(px, py);
    p.lineTo(x, y);
    px = x;
    py = y;
  }
  // على الشاشة العاديّة ما بين لفّتين أقلُّ من نقطتين: يُعرَّض الخطُّ فتصير لمعةً متّصلةً بدل تموّجٍ كاذب
  const gap = ((G.first - G.last) / G.turns) * D;
  g.lineWidth = gap * (gap * (window.devicePixelRatio || 1) < 2 ? 0.88 : 0.5);
  paths.forEach((p, i) => {
    g.strokeStyle = alpha(color, lo + ((hi - lo) * i) / (LEVELS - 1));
    g.stroke(p);
  });
}

/** أخدودا الدخول والخروج: لفّةٌ واسعةٌ تقود الإبرةَ من الحافّة، وأخرى تنتهي بها في حلقةٍ مغلقة قرب الورقة. */
function paintLeads(g: CanvasRenderingContext2D, D: number, color: string) {
  g.strokeStyle = color;
  g.lineWidth = D * 0.0014;
  for (const [from, to] of [[G.disc - 0.004, G.first], [G.last, G.label + 0.011]]) {
    g.beginPath();
    for (let k = 0; k <= 180; k++) {
      const a = (-k / 180) * TAU;
      const r = D * (from + ((to - from) * k) / 180);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
  }
  circle(g, 0, 0, D * (G.label + 0.011));
  g.stroke();
}

const PLAY_EVENT = "adeeb:sound-play";

export function Turntable({ src, name, peaks, duration, seal, className }: TurntableProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const cvsRef = useRef<HTMLCanvasElement>(null);
  const seekRef = useRef<HTMLInputElement>(null);
  const nowRef = useRef<HTMLSpanElement>(null);
  const audioRef = useRef<DiscSound | null>(null);
  const graphRef = useRef<Graph | null>(null);
  const wakeRef = useRef<() => void>(() => {});
  /** تُفلَت اليدُ من غير رفعها: نافذةٌ غابت أو تبويبٌ تبدّل. */
  const letGoRef = useRef<() => void>(() => {});
  const [on, setOn] = useState(false);
  /** ضُغط الزرُّ ولم يصل الصوتُ بعد: الأسطوانةُ ساكنةٌ والزرُّ يقول إنّه يجهّز. */
  const [waiting, setWaiting] = useState(false);

  /** حالُ الجهاز في مرجعٍ لا في حالة React: يتبدّل ستّين مرّةً في الثانية. */
  const st = useRef({
    t: 0,
    dur: duration,
    pendingSeek: null as number | null,
    /** الإبرةُ سبقت الصوتَ أو تأخّرت عنه وهو صامت، فيُلحَق بها حين يُسمَع. */
    adrift: false,
    /** المحرّكُ يريد، والسرعةُ `v` تلحق به (١ = الطبيعيّة). */
    motor: false,
    v: 0,
    /** الصوتُ جارٍ فعلًا، يُعرف من تقدّم وقته لا من حدثٍ يعلنه: سفاري يقول «يعمل» وهو ينتظر الشبكة. */
    live: false,
    seenAt: 0,
    seenT: 0,
    waiting: false,
    /** جهازُ لمس: صوتُه من اللحن المفكوك (`DiscSound`)، وما دام على العنصر فلا تتبدّل سرعتُه: سفاري يقطعه مع كلّ تبديل. */
    touch: false,
    askedAt: 0,
    /** تبدأ متأخّرةً بقدر دورة الظهور، فتستقرّ والنقشُ معتدل. */
    spin: -INTRO,
    /** يدٌ على الأسطوانة. */
    held: false,
    handV: 0,
    /** يدٌ على الذراع: بُعدُ إبرتها عن المركز، أو `null` حين لا تُحمَل. */
    armTo: null as number | null,
    arm: G.rest,
    lift: 1,
    armMoving: false,
    introStart: -1,
    intro: 0,
    inView: false,
    reduced: false,
    lastSec: -1,
    last: 0,
  });

  const seek = useCallback((sec: number) => {
    const s = st.current;
    s.t = Math.max(0, Math.min(s.dur, sec));
    s.lastSec = -1;
    const a = audioRef.current;
    if (a && a.readyState >= 1) a.currentTime = s.t;
    else s.pendingSeek = s.t;
    wakeRef.current();
  }, []);

  const start = useCallback(() => {
    const a = audioRef.current;
    const s = st.current;
    if (!a) return;
    if (a.el.error) a.el.load(); // انقطع من قبل، فيُطلب من جديد
    /* السياقُ الصوتيّ لا يفتحه المتصفّحُ إلا داخل نقرة، فيُبنى هنا مرّة. وإن تعذّر سُمع اللحنُ بعلوّ العنصر نفسِه. */
    if (s.touch) {
      a.engage();
      if (a.engaged && s.pendingSeek !== null) {
        a.currentTime = s.pendingSeek;
        s.pendingSeek = null;
      }
    } else if (!graphRef.current) {
      try {
        const Ctx = window.AudioContext ?? window.webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          const gain = ctx.createGain();
          ctx.createMediaElementSource(a.el).connect(gain);
          gain.connect(ctx.destination);
          graphRef.current = { ctx, gain };
        }
      } catch {
        graphRef.current = null;
      }
    }
    void graphRef.current?.ctx.resume();
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
    s.motor = true;
    s.live = false;
    s.seenT = a.currentTime;
    s.askedAt = performance.now();
    setOn(true);
    // يبدأ بسرعته التامّة: تبطيئُه قبل أن يصل يُربك المتصفّحَ في تقدير ما يكفيه من الشبكة. والتدرّجُ بعد أن يُسمَع
    a.el.preservesPitch = s.touch; // السرعةُ والطبقةُ معًا، كما في الأسطوانة الحقيقيّة
    a.playbackRate = 1;
    a.play().catch((e: unknown) => {
      if (e instanceof DOMException && e.name === "AbortError") return; // أُوقف قبل أن يبدأ، أو تلته ضغطةٌ أخرى
      s.motor = false;
      setOn(false);
    });
    wakeRef.current();
  }, [id]);

  /** يُرفع المحرّك وحده: الأسطوانةُ تقف بثقلها، والصوتُ ينزل معها. */
  const stop = useCallback(() => {
    const s = st.current;
    s.motor = false;
    setOn(false);
    const a = audioRef.current;
    if (s.touch) a?.engage(); // ليقف بثقله لا فجأة
    if (!s.live || (s.touch && !a?.engaged)) a?.pause();
    wakeRef.current();
  }, []);

  const toggle = useCallback(() => (st.current.motor ? stop() : start()), [start, stop]);

  useEffect(() => {
    const root = rootRef.current;
    const cvs = cvsRef.current;
    const g = cvs?.getContext("2d");
    if (!root || !cvs || !g) return;
    const s = st.current;

    const a = new DiscSound();
    a.el.preload = "none";
    a.el.src = src;
    audioRef.current = a;
    s.touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

    /* **اللحنُ يُجلَب كاملًا حين يصل الزائرُ إلى القسم**، فيبدأ مع الضغطة. و`preload` لا يكفي: سفاري الجوّال لا يطيعه.
       ومن ضغط قبل أن يكتمل سمعه من الشبكة مباشرةً وأُلغي الجلب. ومن طلب توفيرَ البيانات لا يُجلَب له. */
    let blobUrl = "";
    let fetching: AbortController | null = null;
    let again = 0;
    const bring = () => {
      if (fetching || blobUrl || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
      const ask = (fetching = new AbortController());
      fetch(src, { signal: ask.signal, priority: "low" } as RequestInit)
        .then((res) => (res.ok ? res.blob() : null))
        .then((file) => {
          if (!file || ask.signal.aborted) return;
          blobUrl = URL.createObjectURL(file);
          if (s.touch) void a.decode(file);
          if (!a.paused || s.motor) return; // يُسمَع الآن من الشبكة، فلا يُبدَّل تحته
          if (s.t > 0) s.pendingSeek = s.t;
          a.el.src = blobUrl;
        })
        .catch(() => {}); // يبقى الرابطُ الأصليّ
    };
    const onPlay = () => {
      if (blobUrl) return;
      fetching?.abort();
      window.clearTimeout(again);
      if (!s.touch) return;
      // ثمّ يُجلَب بعد أن يستقرّ السماع، فتقف الأسطوانةُ بثقلها حين يوقفها
      again = window.setTimeout(() => {
        fetching = null;
        bring();
      }, 5000);
    };

    let D = 0;
    let dpr = 1;
    let raf = 0;
    let pal = {} as Palette;
    let disc: HTMLCanvasElement | null = null;
    let played: HTMLCanvasElement | null = null;
    let base: HTMLCanvasElement | null = null;
    let light: HTMLCanvasElement | null = null;
    let arm: HTMLCanvasElement | null = null;
    let armAt = NaN;
    let armUp = NaN;
    const stamp = new Image();

    const paintBase = (g: CanvasRenderingContext2D) => {
      const R = D * G.disc;
      const x = D * G.P.x;
      const y = D * G.P.y;
      const L = D * G.arm;
      g.save();
      g.translate(D * G.C.x, D * G.C.y);
      // الصحن: غائرٌ في القاعدة قليلًا، وحافّتُه معدن
      const rim = g.createLinearGradient(-R, -R, R, R);
      rim.addColorStop(0, pal.track);
      rim.addColorStop(0.5, pal.glow);
      rim.addColorStop(1, pal.base);
      g.save();
      g.shadowColor = alpha(pal.deep, 0.75);
      g.shadowBlur = D * 0.05;
      g.shadowOffsetX = D * 0.012 * dpr;
      g.shadowOffsetY = D * 0.018 * dpr;
      circle(g, 0, 0, D * G.platter);
      g.fillStyle = rim;
      g.fill();
      g.restore();
      circle(g, 0, 0, D * (G.platter - 0.006));
      g.fillStyle = pal.base;
      g.fill();
      g.restore();
      // قاعدةُ المحور مثبّتةٌ في الجهاز
      const seat = g.createLinearGradient(x - D * 0.09, y - D * 0.09, x + D * 0.09, y + D * 0.09);
      seat.addColorStop(0, pal.glow);
      seat.addColorStop(1, pal.base);
      g.save();
      g.shadowColor = alpha(pal.deep, 0.7);
      g.shadowBlur = D * 0.03 * dpr;
      g.shadowOffsetX = D * 0.008 * dpr;
      g.shadowOffsetY = D * 0.012 * dpr;
      circle(g, x, y, D * 0.092);
      g.fillStyle = seat;
      g.fill();
      g.restore();
      circle(g, x, y, D * 0.074);
      g.fillStyle = pal.base;
      g.fill();
      // مسندُها حين تستريح
      const rx = x + Math.cos(G.rest) * L * 0.62;
      const ry = y + Math.sin(G.rest) * L * 0.62;
      g.fillStyle = pal.glow;
      g.beginPath();
      g.roundRect(rx - D * 0.026, ry - D * 0.011, D * 0.052, D * 0.022, D * 0.008);
      g.fill();
    };

    const paintLight = (g: CanvasRenderingContext2D) => {
      const R = D * G.disc;
      g.translate(D * G.C.x, D * G.C.y);
      // الضوءُ واقعٌ عليها لا يدور معها
      if (typeof g.createConicGradient === "function") {
        const sheen = g.createConicGradient(-Math.PI * 0.86, 0, 0);
        const stops: [number, number][] = [[0, 0], [0.06, 0.2], [0.13, 0], [0.5, 0], [0.56, 0.11], [0.63, 0], [1, 0]];
        for (const [at, k] of stops) sheen.addColorStop(at, alpha(pal.ink, k));
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.arc(0, 0, D * G.label, 0, TAU, true);
        g.fillStyle = sheen;
        g.fill();
      }
      // المحور
      const pin = g.createRadialGradient(-D * 0.005, -D * 0.005, 0, 0, 0, D * 0.015);
      pin.addColorStop(0, pal.ink);
      pin.addColorStop(1, pal.track);
      g.shadowColor = alpha(pal.deep, 0.8);
      g.shadowBlur = D * 0.012 * dpr;
      g.shadowOffsetX = g.shadowOffsetY = D * 0.006 * dpr;
      circle(g, 0, 0, D * 0.014);
      g.fillStyle = pin;
      g.fill();
    };

    /** ورقةُ الوسط بنقشها: تُرسَم وحدَها فوق الأسطوانة حين يصل النقش، فلا تُعاد الأخاديدُ من أجله. */
    const paintLabel = (c: CanvasRenderingContext2D) => {
      const L = D * G.label;
      const lab = c.createLinearGradient(-L, -L, L, L);
      lab.addColorStop(0, pal.labelA);
      lab.addColorStop(1, pal.labelB);
      circle(c, 0, 0, L);
      c.fillStyle = lab;
      c.fill();
      if (!stamp.complete || !stamp.naturalWidth) return;
      // وحدةٌ واحدةٌ كبيرة تغطّي الرقعة شفيفةً: تُقرأ من أوّل نظرة، وبها يُرى الدوران (محمد ٢٠٢٦-١٢-٢٢)
      c.save();
      c.clip();
      c.globalAlpha = 0.38;
      const w = L * 10.4;
      const h = (w * stamp.naturalHeight) / stamp.naturalWidth;
      c.drawImage(stamp, -w / 2, -h / 2, w, h);
      c.restore();
    };

    const build = () => {
      if (!D) return;
      const R = D * G.disc;
      disc = layer(D, dpr, (c) => {
        // نقاطُ حافّة الصحن: بها يُرى الدورانُ وتُعرف السرعة، كما في الأجهزة الحقيقيّة
        c.fillStyle = alpha(pal.played, 0.55);
        const n = 96;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * TAU;
          circle(c, Math.cos(t) * D * 0.491, Math.sin(t) * D * 0.491, D * 0.0031);
          c.fill();
        }
        circle(c, 0, 0, R);
        c.fillStyle = pal.deep;
        c.fill();
        paintGrooves(c, D, peaks, pal.track, 0.1, 0.52);
        paintLeads(c, D, alpha(pal.track, 0.4));
        paintLabel(c);
      });
      played = layer(D, dpr, (c) => paintGrooves(c, D, peaks, pal.played, 0.08, 0.36));
      base = still(paintBase);
      light = still(paintLight);
      arm = still(() => {});
      armAt = NaN;
    };

    const fit = () => {
      const w = cvs.clientWidth;
      const h = cvs.clientHeight;
      D = w / G.W;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cvs.width = Math.round(w * dpr);
      cvs.height = Math.round(h * dpr);
      const cs = getComputedStyle(root);
      const v = (n: string) => cs.getPropertyValue(n).trim();
      pal = {
        ink: v("--snd-ink"), track: v("--snd-track"), played: v("--snd-played"), glow: v("--snd-glow"),
        base: v("--snd-base"), deep: v("--snd-deep"), labelA: v("--snd-label-a"), labelB: v("--snd-label-b"),
      };
      build();
    };

    /** الثابتُ بحجم الجهاز كلِّه: يُرسَم مرّةً ويُنسَخ. */
    const still = (paint: (g: CanvasRenderingContext2D) => void) => {
      const cv = document.createElement("canvas");
      cv.width = cvs.width;
      cv.height = cvs.height;
      const c = cv.getContext("2d");
      if (c) {
        c.scale(dpr, dpr);
        paint(c);
      }
      return cv;
    };
    const lay = (img: HTMLCanvasElement | null) => {
      if (img?.width) g.drawImage(img, 0, 0, img.width / dpr, img.height / dpr);
    };

    const spun = (img: HTMLCanvasElement) => {
      g.rotate((s.spin * Math.PI) / 180);
      g.drawImage(img, -D * 0.52, -D * 0.52, D * 1.04, D * 1.04);
      g.rotate((-s.spin * Math.PI) / 180);
    };

    const drawDisc = (prog: number) => {
      const R = D * G.disc;
      g.save();
      g.translate(D * G.C.x, D * G.C.y);
      if (disc) spun(disc);
      // ما سُمع يبقى مضيئًا: من الحافّة إلى الإبرة
      const r = D * radiusAt(prog);
      if (played && prog > 0) {
        g.save();
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.arc(0, 0, r, 0, TAU, true);
        g.clip();
        spun(played);
        g.restore();
      }
      g.restore();
      lay(light);
    };

    const paintArm = (g: CanvasRenderingContext2D) => {
      const x = D * G.P.x;
      const y = D * G.P.y;
      const L = D * G.arm;
      const metal = (half: number) => {
        const m = g.createLinearGradient(0, -half, 0, half);
        m.addColorStop(0, pal.track);
        m.addColorStop(0.55, pal.ink);
        m.addColorStop(1, pal.glow);
        return m;
      };
      g.save();
      g.translate(x, y);
      g.rotate(s.arm);
      // الظلُّ يبعد حين تُرفع ويلتصق حين تنزل
      const up = 0.35 + 0.65 * s.lift;
      g.shadowColor = alpha(pal.deep, 0.85 - 0.3 * s.lift);
      g.shadowBlur = D * (0.012 + 0.022 * s.lift) * dpr;
      g.shadowOffsetX = D * 0.016 * up * dpr;
      g.shadowOffsetY = D * 0.028 * up * dpr;
      // الثقلُ الموازن خلف المحور
      g.fillStyle = metal(D * 0.034);
      g.beginPath();
      g.roundRect(-D * 0.15, -D * 0.034, D * 0.075, D * 0.068, D * 0.01);
      g.fill();
      // العمود
      g.fillStyle = metal(D * 0.0085);
      g.beginPath();
      g.roundRect(-D * 0.09, -D * 0.0085, L + D * 0.05, D * 0.017, D * 0.0085);
      g.fill();
      // رأسُ الإبرة مائلٌ ليوازي الأخدود
      g.translate(L, 0);
      g.rotate(0.38);
      g.fillStyle = metal(D * 0.024);
      g.beginPath();
      g.roundRect(-D * 0.052, -D * 0.021, D * 0.08, D * 0.042, D * 0.008);
      g.fill();
      g.shadowColor = "transparent";
      g.fillStyle = pal.base;
      g.beginPath();
      g.roundRect(-D * 0.012, -D * 0.013, D * 0.03, D * 0.026, D * 0.005);
      g.fill();
      // لسانُ الرفع: منه تُحمَل
      g.strokeStyle = pal.played;
      g.lineWidth = D * 0.007;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-D * 0.02, -D * 0.02);
      g.quadraticCurveTo(-D * 0.022, -D * 0.045, -D * 0.002, -D * 0.052);
      g.stroke();
      g.restore();

      // رأسُ المحور فوق العمود
      const cap = g.createRadialGradient(x - D * 0.014, y - D * 0.014, 0, x, y, D * 0.042);
      cap.addColorStop(0, pal.ink);
      cap.addColorStop(1, pal.glow);
      circle(g, x, y, D * 0.036);
      g.fillStyle = cap;
      g.fill();
    };

    /** الذراعُ بظلّها تُرسَم حين تتحرّك فعلًا: وهي تتبع اللحنَ لا تقطع ربعَ نقطةٍ إلّا في ثانية، والظلُّ أثقلُ ما في الإطار. */
    const drawArm = () => {
      if (Math.abs(s.arm - armAt) < 0.0012 && Math.abs(s.lift - armUp) < 0.01) return lay(arm);
      armAt = s.arm;
      armUp = s.lift;
      const c = arm?.getContext("2d");
      if (arm && c) {
        c.clearRect(0, 0, arm.width / dpr, arm.height / dpr);
        paintArm(c);
      }
      lay(arm);
    };

    const clock = () => {
      const sec = Math.floor(s.t);
      if (sec === s.lastSec) return;
      s.lastSec = sec;
      // العقدةُ نفسُها يتبدّل نصُّها: `textContent` يعيد حسابَ الصفحة كلِّها في كلّ ثانية
      const digits = nowRef.current?.firstChild;
      if (digits instanceof Text) digits.data = fmt(s.t);
      const inp = seekRef.current;
      if (inp) {
        inp.max = String(Math.round(s.dur));
        inp.value = String(sec);
        inp.setAttribute("aria-valuetext", `${fmt(s.t)} من ${fmt(s.dur)}`);
      }
    };

    /** السرعةُ تلحق بالمحرّك أو باليد، والصوتُ يلحق بها سرعةً وطبقةً وعلوًّا. */
    const turn = (dt: number, now: number) => {
      const sec = dt / 1000;
      if (a.paused) s.live = false;
      else if (a.currentTime !== s.seenT && !a.seeking && a.readyState > 2) {
        s.seenT = a.currentTime;
        s.seenAt = now;
        s.live = true;
      } else if (now - s.seenAt > 450) s.live = false;
      if (a.engaged && s.motor && !s.live && now - Math.max(s.askedAt, s.seenAt) > 1500) {
        a.giveUp(); // لم يُسمَع اللحنُ المفكوك، فيعود العنصر
        a.play().catch(onFail);
      }
      if (s.waiting !== (s.motor && !s.live)) {
        s.waiting = !s.waiting;
        setWaiting(s.waiting);
      }
      if (s.held) {
        s.v = s.handV;
        s.handV *= Math.exp(-dt / 60); // يدٌ ثابتةٌ عليها توقفها
      } else {
        const want = s.motor && s.live ? 1 : 0; // لا تدور قبل أن يُسمَع اللحن (محمد ٢٠٢٦-١٢-٢٧)
        s.v = s.reduced ? want : s.v + (want - s.v) * (1 - Math.exp(-dt / (want ? 320 : 430)));
        if (Math.abs(s.v - want) < (want ? 0.01 : 0.004)) s.v = want;
        if (!s.reduced) s.spin = (s.spin + s.v * sec * DEG_PER_SEC) % 360;
      }
      const heard = s.live && s.v > V_MIN;
      /* ما دام يُسمَع فالصوتُ هو الساعة، لا عدُّ الإطارات: التبويبُ المخفيّ يوقف الرسمَ والصوتُ ماضٍ، ومن عدَّ إطاراتِه
         ردّ اللحنَ ثوانيَ حين يعود (محمد ٢٠٢٦-١٢-٢٢). وحين لا يُسمَع تمضي الأسطوانةُ بسرعتها ويُلحَق الصوتُ بها. */
      if (!s.held && s.armTo === null) {
        if (heard && !a.seeking && s.pendingSeek === null) {
          if (s.adrift && Math.abs(a.currentTime - s.t) > 0.35) a.currentTime = s.t;
          else s.t = Math.min(s.dur, a.currentTime);
          s.adrift = false;
        } else if (!heard && s.v !== 0) {
          s.t = Math.max(0, Math.min(s.dur, s.t + s.v * sec));
          s.adrift = true;
        }
      }
      if (a.paused) return;
      if (s.touch && !a.engaged) {
        a.el.muted = s.held || s.armTo !== null; // واليدُ عليها لا صوت
        return;
      }
      if (heard) {
        const rate = Math.min(2.5, s.v);
        if (Math.abs(a.playbackRate - rate) > 0.01) a.playbackRate = rate;
      }
      const vol = heard && s.armTo === null ? Math.min(1, (s.v - V_MIN) / 0.35) : 0; // والإبرةُ مرفوعةً لا صوت
      if (graphRef.current) graphRef.current.gain.gain.value = vol;
      else a.volume = vol;
      if (s.motor && !s.live && a.playbackRate !== 1) a.playbackRate = 1; // ينتظر الشبكة: لا يُبطَّأ وهو ينتظر
      if (!s.motor && !s.held && !heard) a.pause();
    };

    /** لن يُرسَم بعد الآن (تبويبٌ مخفيّ أو قسمٌ غاب): ما كان في طريقه يتمّ الآن، فلا يعلق بين سرعتين. */
    const settle = () => {
      letGoRef.current();
      s.v = s.motor && s.live ? 1 : 0;
      a.el.muted = false;
      if (a.paused) return;
      if (!s.motor) return a.pause();
      if (s.adrift) a.currentTime = s.t;
      s.adrift = false;
      a.playbackRate = 1;
      if (graphRef.current) graphRef.current.gain.gain.value = 1;
      else a.volume = 1;
    };
    /* إصبعٌ أمسكت بها تلفّها في كلّ اتّجاه: `pan-y` وحدها تعطي الصفحةَ كلَّ حركةٍ إلى فوق وتحت، فتفلت في نصف الدورة. وسحبةُ التمرير
       السريعة تبقى للصفحة، لأنّ الإمساكَ يبدأ بعد لحظة. */
    const keep = (e: TouchEvent) => {
      if (e.cancelable && (s.held || grip.current?.on === "arm")) e.preventDefault();
    };
    cvs.addEventListener("touchmove", keep, { passive: false });
    const onHide = () => {
      if (document.hidden) settle();
      else wake();
    };

    const busy = () =>
      s.inView && (s.motor || s.held || s.armTo !== null || s.armMoving || s.v !== 0 || s.intro < 1);

    const frame = (now: number) => {
      raf = 0;
      const dt = s.last ? Math.min(now - s.last, 100) : 16;
      s.last = now;
      turn(dt, now);

      // تستقرّ أوّلَ ما تُرى من ربع دورة: يُفهم أنّها تدور
      if (s.introStart >= 0 && s.intro < 1) {
        const was = easeOut(s.intro);
        if (s.reduced) s.spin = 0;
        s.intro = s.reduced ? 1 : Math.min(1, (now - s.introStart) / 1800);
        if (!s.reduced) s.spin += INTRO * (easeOut(s.intro) - was);
      }

      const prog = s.dur > 0 ? s.t / s.dur : 0;
      const resting = s.armTo === null && !s.motor && s.t === 0;
      const want = s.armTo !== null ? (s.armTo > G.disc + 0.02 ? Math.max(G.rest, armAngle(Math.min(0.72, s.armTo))) : armAngle(s.armTo)) : resting ? G.rest : armAngle(radiusAt(prog));
      const high = s.armTo !== null || resting ? 1 : 0;
      const k = s.reduced ? 1 : 1 - Math.exp(-dt / (s.armTo !== null ? 45 : 240));
      s.arm += (want - s.arm) * k;
      s.lift += (high - s.lift) * k;
      s.armMoving = Math.abs(want - s.arm) > 0.0006 || Math.abs(high - s.lift) > 0.01;

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, cvs.width, cvs.height);
      lay(base);
      drawDisc(prog);
      drawArm();
      clock();
      if (busy()) raf = requestAnimationFrame(frame);
    };

    const letGo = () => letGoRef.current();
    const wake = () => {
      if (raf) return;
      s.last = 0;
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const onPause = () => {
      if (a.engaged && !a.paused) return; // انتقل الصوتُ إلى اللحن المفكوك، ولم يقف
      if (s.motor) {
        s.motor = false; // أوقفه غيرُنا (سمّاعةٌ نُزعت، أو لحنٌ آخر بدأ)
        setOn(false);
      }
      wake();
    };
    const onFail = () => {
      if (!s.motor) return;
      s.motor = false;
      setOn(false);
      wake();
    };
    const onEnded = () => {
      s.motor = false;
      s.t = 0;
      s.lastSec = -1;
      a.currentTime = 0;
      setOn(false);
      wake();
    };
    const onMeta = () => {
      if (Number.isFinite(a.el.duration) && a.el.duration > 0) s.dur = a.el.duration;
      if (s.pendingSeek != null) a.currentTime = s.pendingSeek;
      s.pendingSeek = null;
      s.lastSec = -1;
      wake();
    };
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id || a.paused) return;
      a.pause();
      if (a.engaged) onPause(); // العنصرُ يخبر بحدثه، وهذا لا حدثَ له
    };
    a.el.addEventListener("play", onPlay);
    a.el.addEventListener("error", onFail);
    a.el.addEventListener("pause", onPause);
    a.el.addEventListener("ended", onEnded);
    a.el.addEventListener("loadedmetadata", onMeta);
    a.onEnd = onEnded;
    a.onCut = () => {
      a.pause();
      onPause();
    };
    window.addEventListener(PLAY_EVENT, onOther);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", letGo);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => {
      s.reduced = mq.matches;
      wake();
    };
    onMq();
    mq.addEventListener("change", onMq);

    stamp.onload = () => {
      const c = disc?.getContext("2d");
      if (c) paintLabel(c); // المقاسُ والمركزُ محفوظان في الطبقة منذ رُسمت
      wake();
    };

    /* الأسطوانةُ تُبنى حين يقترب القسم لا مع الصفحة: أخاديدُها أثقلُ ما يُرسَم فيها، وتُبنى مرّةً لكلّ مقاس. */
    let size = "";
    const ro = new ResizeObserver(() => {
      const next = `${cvs.clientWidth}x${cvs.clientHeight}`;
      if (next === size) return;
      size = next;
      fit();
      wake();
    });
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        stamp.src = seal;
        ro.observe(cvs);
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(cvs);
    const io = new IntersectionObserver(
      ([e]) => {
        s.inView = e.isIntersecting;
        if (s.inView && s.introStart < 0) s.introStart = performance.now();
        if (s.inView) {
          bring();
          wake();
        } else settle();
      },
      { threshold: 0.2 },
    );
    io.observe(cvs);

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = () => {};
      stamp.onload = null;
      io.disconnect();
      near.disconnect();
      cvs.removeEventListener("touchmove", keep);
      ro.disconnect();
      mq.removeEventListener("change", onMq);
      window.removeEventListener(PLAY_EVENT, onOther);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", letGo);
      letGo();
      fetching?.abort();
      window.clearTimeout(again);
      a.el.removeEventListener("play", onPlay);
      a.el.removeEventListener("error", onFail);
      a.el.removeEventListener("pause", onPause);
      a.el.removeEventListener("ended", onEnded);
      a.el.removeEventListener("loadedmetadata", onMeta);
      a.close();
      a.el.pause();
      a.el.removeAttribute("src");
      a.el.load();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      audioRef.current = null;
      void graphRef.current?.ctx.close();
      graphRef.current = null;
    };
  }, [id, src, peaks, seal]);

  /* ── اليد: على الأسطوانة تلفّها، وعلى الذراع تحملها. واللمسُ العموديّ يبقى للصفحة (`pan-y`).
     تُمسَك من اللوحة، وتُتبَع في الصفحة كلِّها حتى تُرفع: من أمسك شيئًا لا يفلته لأنّ يده خرجت من مربّعه. ── */
  const grip = useRef<{ on: "disc" | "arm"; id: number; x: number; y: number; ang: number; at: number; timer: number; moved: boolean; drop: () => void } | null>(null);
  const read = (e: { clientX: number; clientY: number; pointerType: string }) => {
    const b = cvsRef.current!.getBoundingClientRect();
    const D = b.width / G.W;
    const x = (e.clientX - b.left) / D;
    const y = (e.clientY - b.top) / D;
    const dx = x - G.C.x;
    const dy = y - G.C.y;
    const r = Math.hypot(dx, dy);
    // أقربُ نقطةٍ من نصف الذراع الذي فيه الرأس
    const { arm } = st.current;
    const ux = Math.cos(arm);
    const uy = Math.sin(arm);
    const along = Math.max(G.arm * 0.45, Math.min(G.arm + 0.03, (x - G.P.x) * ux + (y - G.P.y) * uy));
    const near = Math.hypot(x - G.P.x - ux * along, y - G.P.y - uy * along);
    const reach = Math.max(0.045, (e.pointerType === "mouse" ? 14 : 24) / D);
    return { r, ang: (Math.atan2(dy, dx) * 180) / Math.PI, on: near < reach ? ("arm" as const) : r <= G.disc ? ("disc" as const) : null };
  };
  const hold = () => {
    const s = st.current;
    s.held = true;
    s.handV = 0;
    rootRef.current?.classList.add("is-held");
    wakeRef.current();
  };
  const drag = (e: globalThis.PointerEvent) => {
    const k = grip.current;
    const s = st.current;
    if (!k || e.pointerId !== k.id) return;
    if (e.pointerType === "mouse" && !(e.buttons & 1)) return release(false); // رُفعت حيث لا نراها
    if (!k.moved && Math.hypot(e.clientX - k.x, e.clientY - k.y) < 6) return;
    // سحبةٌ إلى فوق أو تحت قبل أن تُمسَك: تمريرٌ للصفحة لا لفّ
    if (e.pointerType === "touch" && k.on === "disc" && !s.held && Math.abs(e.clientY - k.y) > Math.abs(e.clientX - k.x)) return window.clearTimeout(k.timer);
    k.moved = true;
    const p = read(e);
    if (k.on === "arm") {
      s.armTo = Math.max(G.last, p.r);
      if (p.r <= G.disc + 0.02) {
        s.t = s.dur * clamp01((G.first - s.armTo) / (G.first - G.last));
        s.lastSec = -1;
      }
      rootRef.current?.classList.add("is-held");
      wakeRef.current();
      return;
    }
    if (s.reduced) return;
    if (!s.held) hold();
    // خارجَ الأسطوانة تتبع مسافةَ اليد لا زاويتَها، وإلّا ثقلت كلّما ابتعدت. وقربَ المركز لا تقفز
    const d = (((p.ang - k.ang + 540) % 360) - 180) * (p.r / Math.max(0.1, Math.min(G.disc, p.r)));
    const dt = Math.max(4, e.timeStamp - k.at);
    k.ang = p.ang;
    k.at = e.timeStamp;
    s.spin += d;
    s.t = Math.max(0, Math.min(s.dur, s.t + d / DEG_PER_SEC));
    s.handV += (d / DEG_PER_SEC / (dt / 1000) - s.handV) * 0.5;
    wakeRef.current();
  };
  /** `lifted`: رُفعت اليدُ حقًّا، لا أن قاطعها المتصفّح. */
  const release = (lifted: boolean) => {
    const k = grip.current;
    if (!k) return;
    k.drop();
    window.clearTimeout(k.timer);
    grip.current = null;
    const s = st.current;
    rootRef.current?.classList.remove("is-held", "can-grab");
    if (k.on === "arm") {
      const to = s.armTo;
      s.armTo = null;
      if (to === null) return; // لمسةٌ بلا سحب
      if (to > G.disc + 0.02) {
        stop(); // أُعيدت إلى مسندها
        seek(0);
      } else {
        seek(Math.min(s.t, s.dur - 1));
        if (!s.motor && lifted) start(); // نزلت الإبرةُ على الأسطوانة فتُسمَع
      }
      wakeRef.current();
      return;
    }
    if (!s.held) return; // النقرةُ لا تشغّل ولا توقف: ذلك للزرّ وحده (محمد ٢٠٢٦-١٢-٢٢)
    s.held = false;
    s.v = Math.max(-4, Math.min(4, s.handV)); // تُفلَت بسرعتها ثمّ يعود المحرّكُ بها
    seek(s.t);
  };
  useEffect(() => {
    letGoRef.current = () => release(false);
  });
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const p = read(e);
    if (!p.on || e.button !== 0 || grip.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const timer = p.on === "disc" && !st.current.reduced ? window.setTimeout(hold, 150) : 0;
    const onUp = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId === grip.current?.id) release(ev.type === "pointerup");
    };
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    const drop = () => {
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    grip.current = { on: p.on, id: e.pointerId, x: e.clientX, y: e.clientY, ang: p.ang, at: e.timeStamp, timer, moved: false, drop };
  };
  const hover = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!grip.current) rootRef.current?.classList.toggle("can-grab", read(e).on === "arm" || (!st.current.reduced && read(e).on !== null));
  };

  return (
    <div ref={rootRef} className={cn("snd ad-deck", on && "is-on", waiting && "is-wait", className)}>
      <canvas
        ref={cvsRef}
        aria-hidden
        onPointerDown={down}
        onPointerMove={hover}
        onMouseDown={(e) => e.preventDefault()} // نصٌّ مظلَّلٌ حولها كان المتصفّحُ يسحبه هو فتفلت اليد
        onPointerLeave={() => rootRef.current?.classList.remove("can-grab")}
      />
      <button type="button" className="ad-deck-go" onClick={toggle} aria-busy={waiting} aria-label={on ? `إيقاف ${name} مؤقّتًا` : `تشغيل ${name}`}>
        <svg viewBox="0 0 24 24" aria-hidden>
          {on ? (
            <path d="M7.4 5h1.4A1.4 1.4 0 0 1 10.2 6.4v11.2A1.4 1.4 0 0 1 8.8 19H7.4A1.4 1.4 0 0 1 6 17.6V6.4A1.4 1.4 0 0 1 7.4 5Zm7.8 0h1.4A1.4 1.4 0 0 1 18 6.4v11.2a1.4 1.4 0 0 1-1.4 1.4h-1.4a1.4 1.4 0 0 1-1.4-1.4V6.4A1.4 1.4 0 0 1 15.2 5Z" />
          ) : (
            <path d="M8 5.6v12.8a1.1 1.1 0 0 0 1.68.93l10.1-6.4a1.1 1.1 0 0 0 0-1.86L9.68 4.67A1.1 1.1 0 0 0 8 5.6Z" />
          )}
        </svg>
      </button>
      <div className="ad-deck-time">
        {/* يُقرأ من اليمين: الجاري أوّلًا ثمّ المدّة */}
        <span ref={nowRef} dir="ltr">0:00</span>
        <span aria-hidden>/</span>
        <span dir="ltr">{fmt(duration)}</span>
        <input
          ref={seekRef}
          type="range"
          min={0}
          max={Math.round(duration)}
          step={1}
          defaultValue={0}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label={`موضع الاستماع في ${name}`}
          aria-valuetext={`0:00 من ${fmt(duration)}`}
        />
      </div>
    </div>
  );
}
