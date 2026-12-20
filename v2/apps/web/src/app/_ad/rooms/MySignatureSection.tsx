"use client";

/**
 * **توقيعي** في «حسابي» (محمد ٢٠٢٦-١٢-٠٥): خطابُ الإنذار يوقّعه من أصدره وقائدُ إدارة الموارد البشريّة (أو القائدُ وحده إن أصدره)،
 * وكلُّ موقِّعٍ يرفع توقيعَه بنفسه مرّةً واحدة من هنا. ولا يصدر إنذارٌ وأحدُ موقّعيه الحاضرين بلا توقيع (`ADSIG` في القاعدة)،
 * فهذا القسمُ بابُ ذلك كلِّه. **ولا يراه إلّا من يوقّع** (`_may_sign`: شاغلُ مقعدٍ موقِّع أو من يملك إصدارَ الإنذار)، ومن رفع
 * توقيعًا ثمّ غادر مقعدَه يراه ليزيله.
 *
 * من القطع المعتمدة كما هي: **القسمُ المختوم** يقول الحال (بلا توقيع: تحذير، وسطرُه الواحد أنّ الإنذارات تنتظره؛ وبتوقيع: نجاح،
 * وسطرُه يومُ رفعه)، و**منطقةُ الإفلات** (`AdUpload`) لطريق الصورة. والتوقيعُ القائمُ في **بئر الرفع بصفّه** («تغيير» و«إزالة») مبنيًّا
 * بأصنافه نفسِها لا بالقطعة: «تغيير» في القطعة يفتح اختيارَ ملفّ، وهنا يعرض الطريقين. والتوقيعُ تحت صفّه على بئرٍ عريضٍ بعرض القسم،
 * مرسومًا على ورقةٍ بيضاء (`usePaper` أدناه). كان بئرَ شعار الراعي المربّع فترك باقيَ القسم فراغًا («كرتٌ والباقي فراغٌ كبير»، المدير العاشر ١٢-٠٥).
 *
 * **طريقان متساويان جنبًا إلى جنب في جسم القسم** (محمد ١٢-٠٥، الجولة الثانية؛ `.ad-sig-ways`): كان «ارسمه هنا» زرًّا وحيدًا في قاعٍ
 * عريض فبدا فقيرًا، فصار الرسمُ **توأمَ منطقة الإفلات** بأصنافها وحدِّها المقطّع (`DashEdge`) وبحجمها: «صوّر توقيعك» و«ارسم توقيعك»
 * بعرضين وارتفاعين متساويين، وبعضُهما تحت بعضٍ في الجوّال. و«تغيير» يعرضهما كذلك، و«إلغاء» في رأس القسم يعيد التوقيعَ القائم.
 * - **الصورةُ تُحكم قبل أن تُقبل** (`judgePhoto` في `lib/signatures/clean.ts`): المرفوضةُ تقول سببَها وحلَّه في سطر منطقة الإفلات.
 * - **والمقبولةُ تصير رسمًا** (`lib/signatures/trace.ts`): حدودُ الحبر خطوطٌ تُملأ بلون قلم لوح الرسم نفسِه (`.ad-sig-ink`)، فلا ورقَ
 *   ولا ظلَّ ولا حبرَ يتفاوت، ويبدو كأنّه رُسم على الموقع.
 * **ولا يُحفظ شيءٌ قبل أن يُرى** (محمد ١٢-٠٥): الطريقان يفتحان **نافذةً واحدة «توقيعك»**: الرسمُ المستخرَج من الصورة على ورقته
 * البيضاء أو لوحُ الرسم، و«احفظ التوقيع» وحده يمضي في طريق الرفع القائم (`lib/signatures/actions.ts`)، وبجانبه الرجوعُ بلغة الطريق
 * («صوّر من جديد» أو «امسح وارسم») و«إلغاء».
 *
 * **وعلى الجوّال تصير الطريقةُ الأولى الكاميرا** (محمد ٢٠٢٦-١٢-٠٦؛ الأجهزةُ اللمسيّة، `pointer: coarse`): «صوّر توقيعك» يفتح في النافذة
 * نفسِها الكاميرا الخلفيّة مباشرةً وعليها إطارٌ عريض (`.ad-sig-cam`)، وما يُلتقط يُقصّ على الإطار وحده ثمّ يمرّ بالحكم والتحويل
 * نفسيهما ثمّ بالتأكيد. و«اختر صورة من جوالك» طريقٌ ثانٍ تحت الطريقين، و«ارسم توقيعك» كما هو. وإن رُفض إذنُ الكاميرا أو لم تكن
 * (صفحةٌ بلا HTTPS، أو جهازٌ بلا كاميرا) قيل ذلك في مكانه وفُتح الاختيار. والكاميرا تُطفأ كلّما أُغلقت النافذةُ أو تركت الكاميرا.
 * **ولماذا النافذةُ لا صفحةٌ بملء الشاشة:** هي النافذةُ التي تعرض التوقيعَ للتأكيد، فالتصويرُ والتأكيدُ و«صوّر من جديد» في مكانٍ واحد
 * لا ينقطع، وعلى الجوّال هي لوحٌ يصعد من القاع يكاد يملؤه؛ وقطعتُها المعتمدة تحمل فخَّ التركيز والخروجَ بـEsc وقفلَ التمرير، فلا
 * تُبنى قطعةٌ ثانيةٌ لها.
 *
 * **المعاينة** (`demo`، جهازُ التطوير وحده): التنظيفُ والرسمُ يجريان حقًّا فيُرى أثرُهما، ولا يُرفع شيءٌ ولا يصل للقاعدة. و`&touch=1`
 * (جهازُ التطوير وحده، موسومٌ في الصفحة) يفرض وضعَ الجوّال على الحاسوب، فتعمل فيه كاميرا الحاسوب على localhost.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@adeeb/design-system";
import { Camera, Flask, ImageSquare, PenNib, Signature } from "@phosphor-icons/react";
import { ArrowsClockwise, Trash, X } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDate } from "@/lib/dates";
import { PHOTO_ACCEPT, cleanSignaturePhoto } from "@/lib/signatures/clean";
import { PAD, addPoint, exportDrawing, padPoint, paintStrokes, type Stroke } from "@/lib/signatures/draw";
import { removeSignature, requestSignatureUpload, saveSignature } from "@/lib/signatures/actions";
import { AdSection } from "../account";
import { AdButton, AdConfirm, AdNote } from "../primitives";
import { DashEdge } from "../dash";
import { AdUpload } from "../upload";

export const SIGN_SECTION_ID = "acc-sign";

export type MySignatureState = {
  /** يوقّع الآن (`_may_sign`) */
  maySign: boolean;
  signature: { url: string | null; createdAt: string } | null;
  /** معاينةٌ على جهاز التطوير: لا رفعَ ولا قاعدة */
  demo?: boolean;
};

/** الفهرسُ يعلّم القسمَ الناقص: موقِّعٌ بلا توقيع */
export const signatureDue = (s: MySignatureState) => (s.maySign && !s.signature ? "ينقصه توقيعك" : undefined);

/**
 * **التوقيعُ على ورقة شطرنجٍ عريضة** (المدير العاشر ١٢-٠٥، والشطرنجُ بكلمة محمد ١٢-٠٦ حتى لا يُظنّ البياضُ من التوقيع): التوقيعُ حبرٌ على شفّاف، وبئرُ الرفع العريض أرضُه مصبوغة فيضيع الحبرُ الداكن
 * عليها في الوضع الداكن. فيُرسم في المتصفّح على ورقةٍ بيضاء بنسبة البئر (16:9) والتوقيعُ في وسطها بهامشٍ حوله، فيملأ البئرَ بياضًا
 * في الوضعين كورقة الإنذار التي سيُوقَّع عليها. والمصدرُ صورةٌ مضمَّنة من الخادم أو ملفُّ المعاينة، فلا يُلوَّث اللوح.
 * ونافذةُ «توقيعك» تعرض الصورةَ المنظَّفة على الورقة نفسِها، فما يُرى قبل الحفظ هو ما سيظهر في القسم بعده.
 */
function usePaper(src: string | null) {
  const [paper, setPaper] = useState<string | null>(null);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    let made: string | null = null;
    const img = new Image();
    img.onload = () => {
      const W = 1600;
      const H = 900;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      // ورقةُ الشطرنج (محمد ٢٠٢٦-١٢-٠٦): ما حول الحبر شفّافٌ لا بياضٌ يُحسب من التوقيع، فيُرسم كما تُرسم الشفافيّةُ في كلّ
      // برنامج صور: مربّعاتٌ فاتحةٌ متبادلة. ولونا المربّعات من سلّم الهويّة الثابت (لا يتبدّل في الداكن) فيبقى الحبرُ مقروءًا
      const css = getComputedStyle(document.documentElement);
      const light = css.getPropertyValue("--neutral-50").trim() || "white";
      const dim = css.getPropertyValue("--neutral-200").trim() || "silver";
      const CELL = 36;
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = dim;
      for (let y = 0; y * CELL < H; y++) for (let x = (y % 2); x * CELL < W; x += 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
      const w = img.naturalWidth || W;
      const h = img.naturalHeight || H;
      const k = Math.min((W * 0.76) / w, (H * 0.7) / h);
      ctx.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
      c.toBlob((b) => {
        if (!b || !alive) return;
        made = URL.createObjectURL(b);
        setPaper(made);
      }, "image/png");
    };
    img.onerror = () => { if (alive) setPaper(src); };
    img.src = src;
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [src]);
  return src ? paper : null;
}

/** معاينةُ وضع الجوّال على الحاسوب (`&touch=1`)، على جهاز التطوير وحده */
const forcedTouch = () => process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).get("touch") === "1";
const COARSE = "(pointer: coarse)";
const onPointerKind = (cb: () => void) => {
  const mq = window.matchMedia(COARSE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
/** **هل الجهازُ لمسيّ؟** يتبع المؤشّرَ إن تبدّل (لوحيٌّ وُصلت به فأرة)، والخادمُ يرسم وضعَ الحاسوب ثمّ يُصحَّح في المتصفّح */
function useTouch(): { touch: boolean; forced: boolean } {
  const forced = useSyncExternalStore(() => () => {}, forcedTouch, () => false);
  const coarse = useSyncExternalStore(onPointerKind, () => window.matchMedia(COARSE).matches, () => false);
  return { touch: forced || coarse, forced };
}

/** الكاميرا: الخلفيّةُ إن كانت (`ideal` لا `exact`، فتعمل كاميرا الحاسوب في المعاينة)، وبدقّةٍ تكفي ليُقرأ الحبرُ في الإطار وحده */
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
};
const NO_CAMERA = "ما قدرنا نفتح الكاميرا، اختر صورة من جوالك";

/**
 * **ما في الإطار وحده** من إطار الفيديو: الفيديو يملأ مسرحَه بالقصّ (`object-fit: cover`)، فيُحسب مقياسُه وما قُصّ من طرفيه، ثمّ يُنقل
 * مستطيلُ الإطار المرسوم من الشاشة إلى نقاط الكاميرا. فما يُحكم ويُتتبَّع هو ما رآه صاحبُه داخل الإطار، لا ما حوله.
 */
function grabFrame(v: HTMLVideoElement, frame: HTMLElement): Promise<File | null> {
  const vw = v.videoWidth, vh = v.videoHeight;
  if (!vw || !vh) return Promise.resolve(null);
  const vr = v.getBoundingClientRect(), fr = frame.getBoundingClientRect();
  const s = Math.max(vr.width / vw, vr.height / vh);
  const ox = (vr.width - vw * s) / 2, oy = (vr.height - vh * s) / 2;
  const sx = Math.max(0, (fr.left - vr.left - ox) / s), sy = Math.max(0, (fr.top - vr.top - oy) / s);
  const sw = Math.min(vw - sx, fr.width / s), sh = Math.min(vh - sy, fr.height / s);
  if (sw < 2 || sh < 2) return Promise.resolve(null);
  const c = document.createElement("canvas");
  c.width = Math.round(sw);
  c.height = Math.round(sh);
  const ctx = c.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b ? new File([b], "signature.jpg", { type: "image/jpeg" }) : null), "image/jpeg", 0.92));
}

/** يرسم الخطوطَ على اللوح بلون حبره (`color` في `.ad-sig-pad`، فقرارُ اللون في الهويّة) */
function paintPad(c: HTMLCanvasElement | null, strokes: Stroke[]) {
  const ctx = c?.getContext("2d");
  if (!c || !ctx) return;
  paintStrokes(ctx, strokes, getComputedStyle(c).color);
}

/**
 * **لوحُ الرسم** (`.ad-sig-pad`، قطعةٌ جديدةٌ تنتظر اعتماد محمد): أبيضُ في الوضعين، يُرسم عليه بأحداث المؤشّر (الإصبعُ والقلمُ والفأرة
 * واحد) فلا تتمرّر الصفحةُ تحت الإصبع. الخطوطُ المنتهية عند الأب (`strokes`)، والخطُّ الجاري هنا يُرسم مع كلّ إطارٍ للشاشة.
 */
function SignaturePad({ strokes, onStroke, disabled }: { strokes: Stroke[]; onStroke: (s: Stroke) => void; disabled?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ id: number; stroke: Stroke } | null>(null);
  const frame = useRef(0);

  useEffect(() => { paintPad(ref.current, strokes); }, [strokes]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const repaint = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const cur = live.current;
      paintPad(ref.current, cur ? [...strokes, cur.stroke] : strokes);
    });
  };

  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (disabled || live.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = { id: e.pointerId, stroke: [padPoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())] };
    repaint();
  };
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const cur = live.current;
    if (!cur || cur.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // الأحداثُ المجمّعة بين إطارين (القلمُ يرسل أكثرَ ممّا تُرسم الشاشة): بها يبقى المنحنى ناعمًا في الحركة السريعة
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    let added = false;
    for (const p of evs.length ? evs : [e.nativeEvent]) added = addPoint(cur.stroke, padPoint(p.clientX, p.clientY, rect)) || added;
    if (added) repaint();
  };
  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const cur = live.current;
    if (!cur || cur.id !== e.pointerId) return;
    live.current = null;
    onStroke(cur.stroke);
  };

  return (
    <canvas ref={ref} className="ad-sig-pad" width={PAD.width} height={PAD.height} role="img" aria-label="مساحة رسم توقيعك"
      data-off={disabled || undefined}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
  );
}

export function MySignatureSection({ state }: { state: MySignatureState }) {
  const router = useRouter();
  const toast = useToast();
  const { touch, forced } = useTouch();
  const [local, setLocal] = useState(state.signature);
  const sig = state.demo ? local : state.signature;
  const paper = usePaper(sig?.url ?? null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [removing, setRemoving] = useState(false);
  /** «تغيير»: الطريقان معروضان والتوقيعُ القائمُ باقٍ حتى يُحفظ غيرُه */
  const [choosing, setChoosing] = useState(false);
  const shown = sig ? paper ?? sig.url : null;
  const ways = !shown || choosing;
  const media = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  // التركيزُ لا يسقط إلى أوّل الصفحة: الزرُّ الذي نُقر يغيب مع تبدّل الحال («تغيير» ← الطريقان، «إلغاء» ← الصفّ)، فيُنقل إلى بديله
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    media.current?.querySelector<HTMLElement>(ways ? ".ad-drop" : ".ad-up-acts .ad-btn")?.focus();
  }, [ways]);
  const choose = (on: boolean) => { refocus.current = true; setErr(null); setChoosing(on); };
  /** **لونُ القلم** من الهويّة (`.ad-sig-ink`، اللونُ نفسُه في لوح الرسم): به يُرسم التوقيعُ المستخرَج من الصورة والمرسومُ معًا */
  const ink = useRef<HTMLSpanElement>(null);
  const inkColour = () => (ink.current ? getComputedStyle(ink.current).color : "black");

  // **نافذةُ «توقيعك»**: الطريقُ الذي فتحها، والصورةُ المنظَّفة (طريقُ الصورة) أو الخطوط (طريقُ الرسم). يبقى ما فيها حتى يُستبدل،
  // فلا تفرغ النافذةُ وهي تُغلق
  const [open, setOpen] = useState(false);
  const [way, setWay] = useState<"photo" | "draw" | "camera">("photo");
  /** من أين جاءت الصورة: «صوّر من جديد» يعود إلى الكاميرا إن جاءت منها، وإلى الاختيار إن جاءت منه */
  const [from, setFrom] = useState<"camera" | "file">("file");
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [saving, setSaving] = useState(false);
  const shotPaper = usePaper(shot?.url ?? null);
  const retake = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);
  /** اختيارُ صورةٍ من الجوّال (الطريقُ الثاني في وضع الجوّال، وبديلُ الكاميرا حين لا تُفتح) */
  const pick = useRef<HTMLInputElement>(null);

  // **الكاميرا**: البثُّ في مرجعٍ لا في الحال (لا يُرسم)، و`cam` ما يُرى: تُجهَّز، أو حيّة
  const stream = useRef<MediaStream | null>(null);
  const wanted = useRef(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [cam, setCam] = useState<"wait" | "live">("wait");
  const bindVideo = (el: HTMLVideoElement | null) => {
    video.current = el;
    if (el && stream.current && el.srcObject !== stream.current) {
      el.muted = true;
      el.srcObject = stream.current;
      void el.play().catch(() => {});
    }
  };
  const stopCamera = () => {
    wanted.current = false;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  };
  // الكاميرا لا تبقى بعد الغرفة
  useEffect(() => {
    const live = stream;
    return () => live.current?.getTracks().forEach((t) => t.stop());
  }, []);

  // الخطأُ يُقال في منطقة الإفلات حين تكون ظاهرة، وفي رسالةٍ حين تكون النافذةُ مفتوحة («صوّر من جديد»)
  const fail = (message: string) => { if (open || !ways) toast.error(message); else setErr(message); };

  /** الصورةُ تُحكم ثمّ تُستخرج رسمًا وتُعرض في النافذة، ولا تُحفظ إلّا بـ«احفظ التوقيع». والمرفوضةُ من الكاميرا تُقال والكاميرا باقية */
  const take = async (file: File, source: "camera" | "file" = "file") => {
    if (busy) return;
    setErr(null);
    setBusy(true);
    try {
      const clean = await cleanSignaturePhoto(file, inkColour());
      if (!clean.ok) { fail(clean.message); return; }
      if (source === "camera") stopCamera();
      setShot({ blob: clean.blob, url: URL.createObjectURL(clean.blob) });
      setFrom(source);
      setWay("photo");
      setOpen(true);
    } finally {
      setBusy(false);
    }
  };

  /** الكاميرا لم تُفتح (رُفض الإذن، أو لا كاميرا، أو صفحةٌ بلا HTTPS): يُقال ذلك في مكانه ويُفتح اختيارُ صورة */
  const noCamera = () => {
    stopCamera();
    setOpen(false);
    setErr(NO_CAMERA);
    pick.current?.click();
  };

  /** **صوّر توقيعك**: النافذةُ بالكاميرا الخلفيّة مباشرةً */
  const openCamera = async () => {
    if (busy) return;
    setErr(null);
    if (!navigator.mediaDevices?.getUserMedia) { noCamera(); return; }
    stopCamera();
    wanted.current = true;
    setCam("wait");
    setWay("camera");
    setOpen(true);
    let s: MediaStream;
    try {
      s = await navigator.mediaDevices.getUserMedia(CAMERA);
    } catch {
      if (wanted.current) noCamera();
      return;
    }
    // أُغلقت النافذةُ قبل أن يصل الإذن: لا تبقى الكاميرا تعمل في الخلفيّة
    if (!wanted.current) { s.getTracks().forEach((t) => t.stop()); return; }
    stream.current = s;
    bindVideo(video.current);
  };

  /** **التقاط**: ما في الإطار وحده، ثمّ الحكمُ والتحويلُ نفساهما */
  const capture = async () => {
    if (busy || !video.current || !frame.current) return;
    const file = await grabFrame(video.current, frame.current);
    if (!file) { toast.error("ما قدرنا نلتقط الصورة، حاول مرة ثانية."); return; }
    await take(file, "camera");
  };

  const draw = () => {
    setStrokes([]);
    setWay("draw");
    setOpen(true);
  };

  const close = () => { if (saving) return; stopCamera(); setOpen(false); };

  /** طريقُ الرفع القائم كما هو: إذنٌ موقَّع ← الدلو ← `saveSignature` (والمعاينةُ تحفظه في الذاكرة) */
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let blob = shot?.blob ?? null;
      if (way === "draw") {
        const made = await exportDrawing(strokes, inkColour());
        if (!made.ok) { toast.error(made.message); return; }
        blob = made.blob;
      }
      if (!blob) return;
      if (state.demo) {
        if (local?.url?.startsWith("blob:")) URL.revokeObjectURL(local.url);
        setLocal({ url: URL.createObjectURL(blob), createdAt: new Date().toISOString() });
        setOpen(false);
        setChoosing(false);
        toast.success("حُفظ توقيعك (معاينة).");
        return;
      }
      const t = await requestSignatureUpload({ type: blob.type, size: blob.size });
      if (!t.ok || !t.url || !t.key) { toast.error(t.message || "تعذّر تجهيز الرفع، حاول مرة ثانية."); return; }
      const res = await fetch(t.url, { method: "PUT", body: blob, headers: { "content-type": blob.type } }).catch(() => null);
      if (!res?.ok) { toast.error("تعذّر رفع التوقيع، حاول مرة ثانية."); return; }
      const r = await saveSignature({ key: t.key });
      if (!r.ok) { toast.error(r.message); return; }
      setOpen(false);
      setChoosing(false);
      toast.success(r.message);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      if (state.demo) {
        if (local?.url?.startsWith("blob:")) URL.revokeObjectURL(local.url);
        setLocal(null);
        setAsking(false);
        toast.success("أُزيل توقيعك (معاينة).");
        return;
      }
      // ما يردّه الخادمُ يُقال كما هو
      const r = await removeSignature();
      if (!r.ok) { toast.error(r.message); return; }
      setAsking(false);
      toast.success(r.message);
      router.refresh();
    } finally {
      setRemoving(false);
    }
  };

  const ready = way === "photo" ? !!shot && !busy : strokes.length > 0;
  /** في وضع الجوّال «اختر صورة» يترك الكاميرا ويفتح اختيارَ الجوّال */
  const fromPhone = () => { stopCamera(); setOpen(false); pick.current?.click(); };

  /** **توأمُ منطقة الإفلات** (أصنافُها وحدُّها المقطّع ورمزٌ مكانَ رمز الرفع): الرسمُ في كلّ جهاز، والكاميرا في وضع الجوّال */
  const drawTwin = (
    <div className="ad-up form-full" data-look="a" data-shape="wide">
      <button type="button" className="ad-drop" onClick={draw} disabled={busy}>
        <DashEdge />
        <span className="ad-drop-ic" aria-hidden><PenNib /></span>
        <span className="ad-drop-t">ارسم توقيعك</span>
        <span className="ad-drop-s">{touch ? "بإصبعك على الشاشة" : "بإصبعك أو بالفأرة"}</span>
      </button>
    </div>
  );

  return (
    <>
      {state.demo ? (
        <AdNote tone="warn" icon={<Flask />} title="معاينة: توقيعي">على جهاز التطوير وحده، والتوقيع يُجهَّز هنا ولا يُرفع.</AdNote>
      ) : null}
      {forced ? (
        <AdNote tone="warn" icon={<Flask />} title="معاينة: وضع الجوال">على جهاز التطوير وحده: القسم كما يظهر على الجوال، والكاميرا كاميرا جهازك.</AdNote>
      ) : null}
      <AdSection id={SIGN_SECTION_ID} icon={<Signature />} title="توقيعي" stamp={sig ? "ok" : "warn"}
        sub={sig ? `رفعته في ${fmtDate(sig.createdAt)}` : "ما يصدر إنذار يحمل اسمك قبل ما ترفع توقيعك"}
        act={shown && choosing ? <AdButton variant="line" size="sm" icon={<X />} onClick={() => choose(false)} disabled={busy}>إلغاء</AdButton> : undefined}
        media={
          <div ref={media}>
            {ways && touch ? (
              // **وضعُ الجوّال**: الكاميرا أوّلًا (والرفضُ وسببُه سطرُها الثالث بلون الخطأ، كمنطقة الإفلات)، والرسمُ بجانبها، والاختيارُ طريقٌ ثانٍ تحتهما
              <>
                <div className="ad-sig-ways">
                  <div className="ad-up form-full" data-look="a" data-shape="wide" data-busy={(busy && !open) || undefined} data-err={err ? "" : undefined}>
                    <button type="button" className="ad-drop" onClick={() => void openCamera()} disabled={busy} aria-describedby={err ? "sig-cam-err" : undefined}>
                      <DashEdge />
                      <span className="ad-drop-ic" aria-hidden><Camera /></span>
                      <span className="ad-drop-t">{busy && !open ? "نجهّز توقيعك" : "صوّر توقيعك"}</span>
                      <span className="ad-drop-s">بكاميرا جوالك على ورقة فاتحة</span>
                      {err ? <span className="ad-drop-h" id="sig-cam-err" role="alert">{err}</span> : null}
                    </button>
                  </div>
                  {drawTwin}
                </div>
                <p className="ad-alt">
                  <span>أو</span>
                  <AdButton size="sm" icon={<ImageSquare />} onClick={() => pick.current?.click()} disabled={busy}>اختر صورة من جوالك</AdButton>
                </p>
              </>
            ) : ways ? (
              <div className="ad-sig-ways">
                <AdUpload label="صورة توقيعك" icon={<Signature />} unlabeled value={null} alt="توقيعك" accept={PHOTO_ACCEPT}
                  help="صوّر توقيعك على ورقة فاتحة، JPG أو PNG" error={err ?? undefined} busy={busy && !open} onFile={take} />
                {drawTwin}
              </div>
            ) : (
              // **بئرُ التوقيع القائم** بأصناف قطعة الرفع: صفُّه («تغيير» يعرض الطريقين، و«إزالة» تسأل أوّلًا) والتوقيعُ تحته على ورقته
              <div className="ad-up form-full" data-look="a" data-shape="wide" data-full="" data-whole="">
                <div className="ad-up-well">
                  <div className="ad-up-row">
                    <span className="ad-up-ic" aria-hidden><Signature /></span>
                    <span className="ad-up-t">
                      <span className="ad-up-k">توقيعك</span>
                      <span className="ad-up-v" data-full="">التوقيع الحالي</span>
                    </span>
                    <span className="ad-up-acts">
                      <AdButton variant="line" size="sm" icon={<ArrowsClockwise />} onClick={() => choose(true)}><span className="ad-up-act-t">تغيير</span></AdButton>
                      <AdButton variant="danger" size="sm" icon={<Trash />} onClick={() => setAsking(true)}><span className="ad-up-act-t">إزالة</span></AdButton>
                    </span>
                  </div>
                  <figure className="ad-up-view">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shown ?? undefined} alt="توقيعك" referrerPolicy="no-referrer" />
                  </figure>
                </div>
              </div>
            )}
            <span ref={ink} className="ad-sig-ink" hidden />
            <input ref={pick} type="file" accept={PHOTO_ACCEPT} hidden tabIndex={-1}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void take(f); }} />
          </div>
        } />
      <Modal open={open} onClose={close} busy={saving} title={way === "camera" ? "صوّر توقيعك" : "توقيعك"} size="md"
        description={way === "camera" ? "على ورقة فاتحة وفي ضوء واضح" : way === "photo" ? "تأكّد إنه واضح قبل ما تحفظه" : touch ? "وقّع بإصبعك" : "وقّع بإصبعك أو بالفأرة"}
        footer={way === "camera" ? (
          <>
            <Button variant="primary" size="md" loading={busy} disabled={cam !== "live"} onClick={() => void capture()}>التقط</Button>
            <Button variant="ghost" size="md" onClick={close}>إلغاء</Button>
          </>
        ) : (
          <>
            <Button variant="primary" size="md" loading={saving} disabled={!ready} onClick={() => void save()}>احفظ التوقيع</Button>
            {way === "photo" ? (
              <Button variant="ghost" size="md" loading={busy} disabled={saving}
                onClick={() => (from === "camera" ? void openCamera() : retake.current?.click())}>صوّر من جديد</Button>
            ) : (
              <Button variant="ghost" size="md" disabled={saving || !strokes.length} onClick={() => setStrokes([])}>امسح وارسم</Button>
            )}
            <Button variant="ghost" size="md" onClick={close} disabled={saving}>إلغاء</Button>
          </>
        )}
      >
        {way === "camera" ? (
          // **الكاميرا وإطارُها** (`.ad-sig-cam`): الفيديو يملأ المسرح، وما حول الإطار معتم، والجملةُ تحت الإطار. و«اختر صورة من جوالك»
          // طريقُ القسم الثاني نفسُه (`.ad-alt`) تحت المسرح لا ثالثًا في الذيل: ثلاثةُ أزرارٍ في ذيلٍ بعرض 360 قصّت اسمَه
          <>
            <div className="ad-sig-cam" data-live={cam === "live" || undefined}>
              <video ref={bindVideo} className="ad-sig-cam-video" playsInline muted autoPlay aria-label="الكاميرا"
                onLoadedMetadata={(e) => void e.currentTarget.play().catch(() => {})} onPlaying={() => setCam("live")} />
              <div className="ad-sig-cam-aim">
                <div ref={frame} className="ad-sig-cam-frame" />
                <p className="ad-sig-cam-say" role="status">{cam === "live" ? "حطّ توقيعك داخل الإطار" : "نفتح الكاميرا"}</p>
              </div>
            </div>
            <p className="ad-alt">
              <span>أو</span>
              <AdButton size="sm" icon={<ImageSquare />} onClick={fromPhone} disabled={busy}>اختر صورة من جوالك</AdButton>
            </p>
          </>
        ) : way === "photo" ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {shot ? <img className="ad-sig-paper" src={shotPaper ?? shot.url} alt="توقيعك" /> : null}
            <input ref={retake} type="file" accept={PHOTO_ACCEPT} hidden tabIndex={-1}
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void take(f); }} />
          </>
        ) : (
          <SignaturePad strokes={strokes} onStroke={(s) => setStrokes((l) => [...l, s])} disabled={saving} />
        )}
      </Modal>
      <AdConfirm open={asking} onClose={() => { if (!removing) setAsking(false); }} tone="danger" icon={<Trash />} title="إزالة توقيعك؟"
        text="ما يصدر إنذار يحمل اسمك بدون توقيع، واللي صدر قبل يبقى بتوقيعه."
        confirmLabel="أزِل التوقيع" loading={removing} onConfirm={remove} />
    </>
  );
}
