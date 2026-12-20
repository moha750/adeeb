"use client";

/**
 * **نافذةُ «تعديل الصورة»** في منشور رفة (٢٠٢٦-١٢-٠٥، المحرّرُ الذي اعتمده محمد بعد أن رفض «ضبط الصورة» كلَّه: «أريد محرّرَ صورٍ حقيقيًّا»).
 * قطعةٌ جديدةٌ تنتظر عينَه (`.ad-crop` في `ad.css`).
 *
 * - **السطح:** الصورةُ كاملةً، وفوقها إطارُ القصّة بنسبتها (9:16) وما خارجه معتم. يُسحب الإطارُ من داخله، ويكبر ويصغر من مقابضه
 *   الأربعة أو بالقرص بإصبعين، ولا يخرج من الصورة. وبالأسهم يتحرّك، وبـ«+» و«−» يكبر ويصغر، حين يكون في التركيز.
 * - **الميل:** شريطٌ من −45° إلى 45° بدرجةٍ درجة (والأسهمُ عليه كذلك)، والإطارُ يصغر إن لزم فلا يظهر في المنشور ركنٌ فارغ.
 *   و«تدوير» ربعُ دورةٍ مع عقارب الساعة للصورة الملتقطة جانبيًّا، و«قلب» يعكسها أفقيًّا، و«إعادة الضبط» يعيدها كما أُرسلت.
 * - **النتيجة:** المنشورُ كما سيُنشر (القالبُ والاسمُ والوصف) بالرسّام نفسِه (`paintRafaPost`) — بجانب السطح في الحاسوب، وتحته أصغرَ في الجوّال.
 *
 * والحسابُ كلُّه في `lib/rafa/edit.ts` (نقيٌّ مُختبَر)؛ وهنا المؤشّرُ واللوحان. وموضعُ الإطار متغيّراتٌ في الأوراق يكتبها أثرٌ على
 * عنصر السطح (`--crop-x/-y/-w/-h` و`--crop-ratio`)، لا تنسيقٌ مضمَّن. والأصلُ لا يُمسّ: يُحفظ التعديلُ وحده (`saveRafaEdit`).
 */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal } from "@adeeb/design-system";
import { FlipHorizontal } from "@phosphor-icons/react";
import { ArrowClockwise, ArrowCounterClockwise } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { saveRafaEdit } from "@/app/dashboard/rafa/actions";
import {
  RAFA_ANGLE_MAX, RAFA_EDIT_PLAIN, flipRafaEdit, moveRafaFrame, orientedSize, rafaCropOf, rafaFrameBox, rafaFrameOf, rafaStageMatrix,
  rafaStagePoint, rafaStageZoom, resizeRafaFrame, sameRafaEdit, tidyRafaEdit, tiltRafaFrame, turnRafaEdit, zoomRafaFrame,
  type RafaEdit, type RafaFrame,
} from "@/lib/rafa/edit";
import { loadRafaPostAssets, paintRafaPost, type RafaPostAssets, type RafaPostInput } from "@/lib/rafa/post";
import { AdButton } from "../primitives";

/** المقابضُ الأربعة وجهاتُها على الشاشة (+1 يمينٌ وأسفل) */
const CORNERS = [
  { id: "tl", sx: -1, sy: -1 },
  { id: "tr", sx: 1, sy: -1 },
  { id: "bl", sx: -1, sy: 1 },
  { id: "br", sx: 1, sy: 1 },
] as const;
/** خطوةُ الأسهم نسبةً من عرض الصورة، وخطوةُ «+» و«−» نسبةً من الإطار؛ وبـShift خمسةُ أضعاف الخطوة */
const KEY_STEP = 0.01;
const KEY_ZOOM = 0.05;

type Gesture =
  | { kind: "move"; id: number; x: number; y: number; f: RafaFrame }
  | { kind: "size"; id: number; sx: 1 | -1; sy: 1 | -1; f: RafaFrame }
  | { kind: "pinch"; d0: number; f: RafaFrame };

export function RafaEditWindow({ open, input, edit, demo, weekOf, onClose, onSaved }: {
  open: boolean; input: RafaPostInput | null; edit: RafaEdit; demo?: boolean; weekOf: string;
  onClose: () => void; onSaved: (e: RafaEdit) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLCanvasElement | null>(null);
  const postRef = useRef<HTMLCanvasElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  /** الإطارُ كما كان قبل أن يبدأ الميل (`undefined`: لم يبدأ؛ `null`: أكبرُ إطارٍ في الوسط) — فيرجع بمقاسه إن رجع الشريط */
  const tiltBase = useRef<RafaFrame | null | undefined>(undefined);
  const [assets, setAssets] = useState<RafaPostAssets | null>(null);
  const [draft, setDraft] = useState<RafaEdit>(edit);
  const [saving, setSaving] = useState(false);
  // كلُّ فتحٍ يبدأ من التعديل المحفوظ (يُضبط أثناء الرسم لا في أثر، نمطُ React لحالةٍ تتبع خاصّيّة)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(edit);
  }

  // الأصولُ تُحمَّل مرّةً حين تُفتح النافذة، ثمّ يُرسم منها كلُّ تحريكٍ بلا انتظار
  const photo = input?.photo;
  useEffect(() => {
    if (!open || !input) return;
    let alive = true;
    loadRafaPostAssets(input).then((a) => { if (alive) setAssets(a); }, () => {
      if (!alive) return;
      toast.error("ما قدرنا نقرأ الصورة. حدّث الصفحة وجرّب مرّة ثانية.");
      onClose();
    });
    return () => { alive = false; };
    // تُحمَّل لفتح النافذة ولصورتها وحدهما: الوصفُ والتعديلُ يُرسمان من الأصول نفسِها
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, photo]);

  const nat = assets ? { w: assets.img.naturalWidth, h: assets.img.naturalHeight } : null;
  const o = nat ? orientedSize(nat, draft.turn) : null;
  const frame = o ? rafaFrameOf(o, draft.angle, draft.crop) : null;
  const { turn, flip, angle } = draft;

  // السطح: نسبتُه نسبةُ الصورة القائمة، والإطارُ فوقه نسبٌ منه — متغيّراتٌ في الأوراق لا تنسيقٌ مضمَّن
  const box = o && frame ? rafaFrameBox(o, angle, frame) : null;
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || !o || !box) return;
    el.style.setProperty("--crop-ratio", String(o.w / o.h));
    el.style.setProperty("--crop-x", String(box.x));
    el.style.setProperty("--crop-y", String(box.y));
    el.style.setProperty("--crop-w", String(box.w));
    el.style.setProperty("--crop-h", String(box.h));
  });

  // الصورةُ كاملةً مائلةً على لوح السطح بدقّة الشاشة، ويُعاد رسمُها إن تغيّر مقاسُه
  useEffect(() => {
    const stage = stageRef.current;
    const cv = photoRef.current;
    if (!open || !assets || !stage || !cv) return;
    const paint = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(stage.clientWidth * dpr);
      const h = Math.round(stage.clientHeight * dpr);
      const ctx = cv.getContext("2d");
      if (!w || !h || !ctx) return;
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(...rafaStageMatrix({ w: assets.img.naturalWidth, h: assets.img.naturalHeight }, { turn, flip, angle }, { w, h }));
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(assets.img, 0, 0);
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [open, assets, turn, flip, angle]);

  // النتيجة: المنشورُ كما سيُنشر، بالرسّام نفسِه، مرّةً في كلّ إطار عرض
  useEffect(() => {
    if (!open || !assets || !input || !postRef.current) return;
    const id = requestAnimationFrame(() => { if (postRef.current) paintRafaPost(postRef.current, assets, { ...input, edit: draft }); });
    return () => cancelAnimationFrame(id);
  }, [open, assets, input, draft]);

  /** إطارٌ جديدٌ يُكتب في المسوّدة (وأيُّ حركةٍ غيرِ الميل تُنهي «ما قبل الميل») */
  const put = (f: RafaFrame) => {
    if (!o) return;
    tiltBase.current = undefined;
    setDraft((d) => ({ ...d, crop: rafaCropOf(o, f) }));
  };
  /** المؤشّرُ على الشاشة من وسط الصورة بنقاطها */
  const at = (x: number, y: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r || !o || !r.width || !r.height) return { x: 0, y: 0 };
    return rafaStagePoint(o, angle, (x - r.left) / r.width, (y - r.top) / r.height);
  };
  /** نقاطُ الصورة في كلّ نقطةٍ من السطح كما يظهر */
  const perPx = () => {
    const w = stageRef.current?.clientWidth ?? 0;
    return o && w ? o.w / (w * rafaStageZoom(o, angle)) : 0;
  };
  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!frame || saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      gesture.current = { kind: "pinch", d0: spread() || 1, f: frame };
      return;
    }
    if (pointers.current.size > 2) return;
    const el = e.target as HTMLElement;
    const corner = CORNERS.find((c) => c.id === el.closest<HTMLElement>("[data-corner]")?.dataset.corner);
    if (corner) gesture.current = { kind: "size", id: e.pointerId, sx: corner.sx, sy: corner.sy, f: frame };
    else if (el.closest(".ad-crop-frame")) gesture.current = { kind: "move", id: e.pointerId, x: e.clientX, y: e.clientY, f: frame };
    else gesture.current = null;
    if (gesture.current) e.preventDefault();
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g || !o) return;
    if (g.kind === "pinch") put(zoomRafaFrame(o, angle, g.f, (g.f.hw * spread()) / g.d0));
    else if (g.id !== e.pointerId) return;
    else if (g.kind === "move") {
      const k = perPx();
      put(moveRafaFrame(o, angle, g.f, (e.clientX - g.x) * k, (e.clientY - g.y) * k));
    } else {
      const p = at(e.clientX, e.clientY);
      put(resizeRafaFrame(o, angle, g.f, g.sx, g.sy, p.x, p.y));
    }
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    // بعد القرص لا يُكمل الإصبعُ الباقي سحبًا من موضعٍ قديم
    if (pointers.current.size === 0 || gesture.current?.kind === "pinch") gesture.current = null;
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!o || !frame || saving) return;
    const n = e.shiftKey ? 5 : 1;
    const step = o.w * KEY_STEP * n;
    const dir: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const v = dir[e.key];
    if (v) put(moveRafaFrame(o, angle, frame, v[0], v[1]));
    else if (e.key === "+" || e.key === "=") put(zoomRafaFrame(o, angle, frame, frame.hw * (1 + KEY_ZOOM * n)));
    else if (e.key === "-" || e.key === "_") put(zoomRafaFrame(o, angle, frame, frame.hw / (1 + KEY_ZOOM * n)));
    else return;
    e.preventDefault();
  };

  const tilt = (deg: number) => {
    if (!o || !frame) return;
    // أوّلُ ميلٍ بعد غيره يحفظ الإطارَ قبله، والإطارُ الفارغُ يبقى فارغًا (أكبرُ ما في الوسط عند كلّ ميل)
    if (tiltBase.current === undefined) tiltBase.current = draft.crop ? frame : null;
    const base = tiltBase.current;
    setDraft((d) => ({ ...d, angle: deg, crop: base ? rafaCropOf(o, tiltRafaFrame(o, deg, base)) : null }));
  };
  const change = (fn: (e: RafaEdit) => RafaEdit) => { tiltBase.current = undefined; setDraft(fn); };

  const changed = !sameRafaEdit(draft, edit);
  const save = async () => {
    if (!o) return;
    const e = tidyRafaEdit(o, draft);
    setSaving(true);
    try {
      if (!demo) {
        const r = await saveRafaEdit(weekOf, e);
        if (!r.ok) { toast.error(r.message); return; }
        toast.success(r.message);
        router.refresh();
      }
      onSaved(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={saving}
      title="تعديل الصورة"
      description="كما ستُنشر"
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose} disabled={saving}>إلغاء</Button>
          <Button variant="primary" size="md" loading={saving} disabled={!assets || !changed} onClick={() => void save()}>حفظ</Button>
        </>
      }
    >
      <div className="ad-crop">
        {assets && box ? (
          <div
            ref={stageRef}
            className="ad-crop-stage"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <div className="ad-crop-clip" aria-hidden>
              <canvas ref={photoRef} className="ad-crop-photo" />
              <i className="ad-crop-shade" />
            </div>
            <div
              className="ad-crop-frame"
              tabIndex={0}
              role="group"
              aria-label="إطار المنشور: اسحبه أو حرّكه بالأسهم، وكبّره وصغّره من زواياه"
              onKeyDown={onKey}
            >
              {CORNERS.map((c) => <span key={c.id} className="ad-crop-grip" data-corner={c.id} aria-hidden />)}
            </div>
          </div>
        ) : <i className="ad-skel ad-crop-wait" aria-label="تُجهَّز الصورة…" />}
        <div className="ad-crop-tools">
          <label className="ad-crop-tilt">
            <span>الميل</span>
            <input
              type="range"
              className="ad-crop-range"
              dir="ltr"
              min={-RAFA_ANGLE_MAX}
              max={RAFA_ANGLE_MAX}
              step={1}
              value={angle}
              disabled={!assets || saving}
              aria-valuetext={`${angle}°`}
              onChange={(e) => tilt(Number(e.target.value))}
            />
            <output className="ad-crop-deg" dir="ltr">{`${angle}°`}</output>
          </label>
          <div className="ad-crop-acts">
            <AdButton variant="line" size="sm" icon={<ArrowClockwise />} onClick={() => change(turnRafaEdit)} disabled={!assets || saving}>تدوير</AdButton>
            <AdButton variant="line" size="sm" icon={<FlipHorizontal />} onClick={() => change(flipRafaEdit)} disabled={!assets || saving}>قلب</AdButton>
            <AdButton variant="line" size="sm" icon={<ArrowCounterClockwise />} onClick={() => change(() => RAFA_EDIT_PLAIN)}
              disabled={!assets || saving || sameRafaEdit(draft, RAFA_EDIT_PLAIN)}>إعادة الضبط</AdButton>
          </div>
        </div>
        {assets ? <canvas ref={postRef} className="ad-crop-post" role="img" aria-label="المنشور كما سيُنشر" /> : null}
      </div>
    </Modal>
  );
}
