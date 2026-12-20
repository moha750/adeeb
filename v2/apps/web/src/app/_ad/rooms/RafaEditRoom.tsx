"use client";

/**
 * **رفة: تجهيزُ الصورة** — المحرّرُ صفحةً كاملةً على قالب «مساحة العمل» (`WorkRoom`، محمد ٢٠٢٦-١٢-٠٧)، مكانَ نافذة «تعديل الصورة»
 * (`RafaEditWindow`) التي رُفضت. **الصورةُ تُضبط داخل قالب رفة نفسِه**: المنضدةُ هي القصّةُ كما ستُنشر (1080×1920، `paintRafaPost`)،
 * تُسحب فيها الصورةُ بالإصبع أو الفأرة فتتحرّك داخل القالب، وتُقرَّب بإصبعين أو بعجلة الفأرة، وبالأسهم و«+» و«−» من لوحة المفاتيح.
 * فلا إطارَ فوق صورةٍ كاملةٍ ثمّ نتيجةٌ بجانبه: ما تحت اليد هو ما يُنشر.
 *
 * وعمودُ التحرير أقسامُ النموذج بحقولها المعتمدة: الحجمُ والميلُ رقمان (`Field`)، والاتّجاهُ قائمة (`Select`)، والعكسُ مفتاحٌ في بئر
 * (`FormToggle`)، و«إعادة الضبط» في رأس القسم؛ ثمّ «الوصف كما يُنشر». والحسابُ كلُّه في `lib/rafa/edit.ts` (نقيٌّ مُختبَر، يقرؤه الرسّامُ
 * والخادم)، والأصلُ في الدلو لا يُمسّ: يُحفظ التعديلُ وحده (`saveRafaEdit`) والوصفُ (`saveRafaCaption`)، ثمّ يمضي إلى صفحة المنشور.
 *
 * **المعاينة** (`demo`): لا يُحفظ شيءٌ في القاعدة؛ يُحمل التعديلُ والوصفُ إلى صفحة المنشور في ذاكرة اللسان (`sessionStorage`) لتُرى الرحلة.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useRouter } from "next/navigation";
import { Field, Select, Textarea } from "@adeeb/design-system";
import { Angle, ArrowsOutCardinal, ChatTeardropText, Crop, Flask, FlipHorizontal, MagnifyingGlassPlus } from "@phosphor-icons/react";
import { ArrowClockwise, ArrowCounterClockwise, ArrowLeft, PencilSimple, Warning } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { displayNameOf } from "@/lib/personName";
import {
  RAFA_ANGLE_MAX, RAFA_EDIT_PLAIN, flipRafaEdit, maxHalfWidth, moveRafaFrame, orientedSize, rafaCropOf, rafaFrameOf, sameRafaEdit,
  tidyRafaEdit, tiltRafaFrame, zoomRafaFrame, type RafaEdit, type RafaFrame, type RafaTurn,
} from "@/lib/rafa/edit";
import { loadRafaPostAssets, paintRafaPost, type RafaPostAssets, type RafaPostInput } from "@/lib/rafa/post";
import type { RafaEntry, RafaWeek } from "@/app/dashboard/rafa/data";
import { saveRafaCaption, saveRafaEdit } from "@/app/dashboard/rafa/actions";
import { RAFA_CAPTION_MAX, rafaWeekName } from "@/app/dashboard/rafa/vocab";
import { AdButton, AdNote } from "../primitives";
import { FormSection, FormToggle } from "../form";
import { WorkRoom, useLeaveGuard } from "../workspace";
import { rafaHrefs } from "./RafaPickRoom";
import { RAFA_PICK_ROOM } from "./rafa.meta";

/** أقصى التقريب: أصغرُ إطارٍ خُمسُ أكبره (`MIN_SHARE` في `edit.ts`)، فالحجمُ من 100% إلى 500% */
const ZOOM_MAX = 500;
/** خطوةُ الأسهم نسبةً من عرض القصّة على الشاشة، وخطوةُ «+» و«−» وعجلةِ الفأرة؛ وبـShift خمسةُ أضعاف */
const KEY_STEP = 0.02;
const KEY_ZOOM = 0.05;
const WHEEL_ZOOM = 0.0015;

/** الاتّجاهُ كما يُرى (ربعُ دورةٍ مع الساعة لكلّ خطوة)، والمعكوسةُ تُدار في الأصل عكسَها (`turnRafaEdit`) */
const TURNS = [
  { value: "0", label: "كما أُرسلت" }, { value: "1", label: "مدوّرة لليمين" },
  { value: "2", label: "مقلوبة رأسها لتحت" }, { value: "3", label: "مدوّرة لليسار" },
];
const seenTurn = (e: RafaEdit) => (e.flip ? (4 - e.turn) % 4 : e.turn);
const rawTurn = (seen: number, flip: boolean) => ((flip ? (4 - seen) % 4 : seen) as RafaTurn);

/** مفتاحُ ما تحمله المعاينةُ إلى صفحة المنشور (ذاكرةُ اللسان) */
export const rafaDemoKey = (weekOf: string, id: string) => `rafa-demo-post:${weekOf}:${id}`;

/**
 * **رقمٌ في حقل** يتبع ما يتغيّر من خارجه (السحبُ والقرص): يُكتب فيه بحرّيّة، ويُطبَّق ما دام في حدّه، ويُقصّ على حدّه حين يُترك.
 * فلا يقفز الرقمُ تحت اليد وهي تكتب «150» فتمرّ بـ«1».
 */
function useNumberField(value: number, apply: (n: number) => void, min: number, max: number) {
  const [text, setText] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return {
    value: text ?? String(value),
    onFocus: () => setText(String(value)),
    onChange: (e: { target: { value: string } }) => {
      setText(e.target.value);
      const n = Number(e.target.value);
      if (e.target.value.trim() !== "" && Number.isFinite(n) && n >= min && n <= max) apply(n);
    },
    onBlur: () => {
      const n = Number(text);
      if (text !== null && text.trim() !== "" && Number.isFinite(n)) apply(clamp(n));
      setText(null);
    },
  };
}

type Gesture = { kind: "move"; id: number; x: number; y: number; f: RafaFrame; k: number } | { kind: "pinch"; d0: number; f: RafaFrame };

export function RafaEditRoom({ week, entry, demo }: { week: RafaWeek; entry: RafaEntry; demo?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const href = rafaHrefs(demo);
  const weekName = rafaWeekName(week.weekOf);
  const startCaption = week.caption ?? entry.caption ?? "";
  const [edit, setEdit] = useState<RafaEdit>(week.edit);
  const [caption, setCaption] = useState(startCaption);
  const [assets, setAssets] = useState<RafaPostAssets | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  /** الإطارُ قبل أن يبدأ الميل (`undefined`: لم يبدأ؛ `null`: أكبرُ إطارٍ في الوسط) — فيرجع بمقاسه إن رجع الميل (نمطُ المحرّر الأوّل) */
  const tiltBase = useRef<RafaFrame | null | undefined>(undefined);
  const female = entry.person.gender === "female";

  const input = useMemo<RafaPostInput | null>(
    () => (entry.photo ? { photo: entry.photo, name: entry.person.name, nameStyle: entry.person.nameStyle, female, caption: caption.trim() || null } : null),
    [entry.photo, entry.person.name, entry.person.nameStyle, female, caption],
  );

  // الأصولُ تُحمَّل مرّةً (الصورةُ وطبقةُ القالب والخطّ)، ثمّ يُرسم منها كلُّ تحريكٍ بلا انتظار
  const photo = entry.photo;
  useEffect(() => {
    if (!input) return;
    let alive = true;
    loadRafaPostAssets(input).then((a) => { if (alive) setAssets(a); }, () => { if (alive) setFailed(true); });
    return () => { alive = false; };
    // تُحمَّل للصورة وحدها: الوصفُ والتعديلُ يُرسمان من الأصول نفسِها
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo]);

  // القصّةُ كما ستُنشر، بالرسّام نفسِه، مرّةً في كلّ إطار عرض. والوصفُ الجديدُ تُحمَّل حروفُه أوّلًا (أرقامُه من Eras في الخطّ نفسِه)
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    const t = caption.trim();
    if (!t) return;
    let alive = true;
    void document.fonts.load(`300 38px "Lyon Arabic"`, t).then(() => { if (alive) setFontTick((n) => n + 1); });
    return () => { alive = false; };
  }, [caption]);
  useEffect(() => {
    if (!assets || !input || !canvas.current) return;
    const id = requestAnimationFrame(() => { if (canvas.current) paintRafaPost(canvas.current, assets, { ...input, edit }); });
    return () => cancelAnimationFrame(id);
  }, [assets, input, edit, fontTick]);

  const nat = assets ? { w: assets.img.naturalWidth, h: assets.img.naturalHeight } : null;
  const o = nat ? orientedSize(nat, edit.turn) : null;
  const frame = o ? rafaFrameOf(o, edit.angle, edit.crop) : null;
  const max = o ? maxHalfWidth(o, edit.angle) : 0;
  const zoom = frame && max ? Math.round((100 * max) / frame.hw) : 100;

  /** إطارٌ جديدٌ يُكتب في التعديل (وأيُّ حركةٍ غيرِ الميل تُنهي «ما قبل الميل») */
  const put = (f: RafaFrame) => {
    if (!o) return;
    tiltBase.current = undefined;
    setEdit((d) => ({ ...d, crop: rafaCropOf(o, f) }));
  };
  const change = (fn: (e: RafaEdit) => RafaEdit) => { tiltBase.current = undefined; setEdit(fn); };
  const setZoom = (pct: number) => { if (o && frame) put(zoomRafaFrame(o, edit.angle, frame, (max * 100) / pct)); };
  const tilt = (deg: number) => {
    if (!o || !frame) return;
    // أوّلُ ميلٍ بعد غيره يحفظ الإطارَ قبله، والإطارُ الفارغُ يبقى فارغًا (أكبرُ ما في الوسط عند كلّ ميل)
    if (tiltBase.current === undefined) tiltBase.current = edit.crop ? frame : null;
    const base = tiltBase.current;
    setEdit((d) => ({ ...d, angle: deg, crop: base ? rafaCropOf(o, tiltRafaFrame(o, deg, base)) : null }));
  };
  const zoomField = useNumberField(zoom, setZoom, 100, ZOOM_MAX);
  const tiltField = useNumberField(edit.angle, (n) => tilt(Math.round(n)), -RAFA_ANGLE_MAX, RAFA_ANGLE_MAX);

  /** نقاطُ الصورة في كلّ نقطةٍ من القصّة كما تظهر: الإطارُ (عرضُه `2·hw`) يملأ عرضَها */
  const perPx = (f: RafaFrame) => { const w = canvas.current?.clientWidth ?? 0; return w ? (2 * f.hw) / w : 0; };
  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  // السحبُ يحرّك الصورةَ مع اليد، فالإطارُ يتحرّك عكسَها
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!frame || saving) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) gesture.current = { kind: "pinch", d0: spread() || 1, f: frame };
    else if (pointers.current.size === 1) gesture.current = { kind: "move", id: e.pointerId, x: e.clientX, y: e.clientY, f: frame, k: perPx(frame) };
    e.preventDefault();
  };
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g || !o) return;
    if (g.kind === "pinch") put(zoomRafaFrame(o, edit.angle, g.f, (g.f.hw * g.d0) / (spread() || g.d0)));
    else if (g.id === e.pointerId) put(moveRafaFrame(o, edit.angle, g.f, -(e.clientX - g.x) * g.k, -(e.clientY - g.y) * g.k));
  };
  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    // بعد القرص لا يُكمل الإصبعُ الباقي سحبًا من موضعٍ قديم
    if (pointers.current.size === 0 || gesture.current?.kind === "pinch") gesture.current = null;
  };
  const onKey = (e: KeyboardEvent<HTMLCanvasElement>) => {
    if (!o || !frame || saving) return;
    const n = e.shiftKey ? 5 : 1;
    const step = (canvas.current?.clientWidth ?? 0) * KEY_STEP * n * perPx(frame);
    const dir: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const v = dir[e.key];
    if (v) put(moveRafaFrame(o, edit.angle, frame, v[0], v[1]));
    else if (e.key === "+" || e.key === "=") put(zoomRafaFrame(o, edit.angle, frame, frame.hw / (1 + KEY_ZOOM * n)));
    else if (e.key === "-" || e.key === "_") put(zoomRafaFrame(o, edit.angle, frame, frame.hw * (1 + KEY_ZOOM * n)));
    else return;
    e.preventDefault();
  };
  // عجلةُ الفأرة تقرّب وتبعد ولا تمرّر الصفحة: تُسمَع بغير `passive` لتُمنع، فلا تُربط من خاصّيّة React
  // والمستمعُ يقرأ آخرَ إطارٍ من مرجعٍ يُكتب بعد كلّ رسم (لا أثناءه)، فلا يُعاد ربطُه مع كلّ حركة
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheel.current = (e: WheelEvent) => {
      if (!o || !frame || saving) return;
      e.preventDefault();
      put(zoomRafaFrame(o, edit.angle, frame, frame.hw * Math.exp(e.deltaY * WHEEL_ZOOM)));
    };
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const on = (e: WheelEvent) => wheel.current(e);
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, [assets]);

  const plainCaption = caption.trim();
  const dirty = !sameRafaEdit(edit, week.edit) || plainCaption !== startCaption.trim();
  const leave = useLeaveGuard(dirty && !saving);

  const go = async () => {
    if (!o) return;
    if (plainCaption.length > RAFA_CAPTION_MAX) { toast.error("الوصف أطول من المسموح، اختصره."); return; }
    const e = tidyRafaEdit(o, edit);
    setSaving(true);
    try {
      if (demo) {
        sessionStorage.setItem(rafaDemoKey(week.weekOf, entry.id), JSON.stringify({ edit: e, caption: plainCaption || null }));
      } else if (dirty) {
        if (!sameRafaEdit(e, week.edit)) {
          const r = await saveRafaEdit(week.weekOf, e);
          if (!r.ok) { toast.error(r.message); return; }
        }
        if (plainCaption !== startCaption.trim()) {
          const r = await saveRafaCaption(week.weekOf, plainCaption);
          if (!r.ok) { toast.error(r.message); return; }
        }
        toast.success("حُفظت الصورة كما تُنشر.");
      }
      router.push(href.post(week.weekOf, demo ? entry.id : undefined));
    } finally {
      setSaving(false);
    }
  };

  const ready = !!assets && !!frame;
  const lead = (
    <>
      {demo ? <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة">على جهاز التطوير وحده، ولا يُحفظ شيءٌ في القاعدة.</AdNote> : null}
      {failed || !entry.photo ? <AdNote tone="bad" icon={<Warning />} title="تعذّر تحميل الصورة">حدّث الصفحة، وإن تكرّر فأبلغ الدعم الفني.</AdNote> : null}
    </>
  );

  const stage = (
    <div className="ad-shot">
      {ready ? (
        <canvas ref={canvas} tabIndex={0} role="img" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}
          aria-label={`صورة ${weekName} كما ستُنشر: اسحبها لتحرّكها في القالب، وقرّبها بإصبعين أو بعجلة الفأرة أو بزرّي + و−`} />
      ) : <i className="ad-skel" aria-label="تُجهَّز الصورة…" />}
    </div>
  );

  return (
    <>
      <WorkRoom
        look="b"
        path={RAFA_PICK_ROOM.navPath}
        title={`صورة ${weekName}`}
        stage={stage}
        stageTitle="كما ستُنشر"
        lead={lead}
        commit={{
          primary: { label: dirty ? "حفظ ومتابعة" : "متابعة", icon: <ArrowLeft />, onClick: () => void go(), busy: saving, held: !ready },
          cancelHref: href.pick(),
          dirty,
        }}
      >
        <FormSection icon={<Crop />} title="الصورة في القالب" sub={`عدسة ${displayNameOf(entry.person.name, entry.person.nameStyle)}`}
          act={(
            <AdButton variant="line" size="sm" icon={<ArrowCounterClockwise />} onClick={() => change(() => RAFA_EDIT_PLAIN)}
              disabled={!ready || saving || sameRafaEdit(edit, RAFA_EDIT_PLAIN)}>إعادة الضبط</AdButton>
          )}>
          <div className="form-grid">
            <Field label="الحجم" icon={<MagnifyingGlassPlus />} innerIcon={<ArrowsOutCardinal />} placeholder="100" type="number" dir="ltr"
              inputMode="numeric" min={100} max={ZOOM_MAX} step={10} disabled={!ready || saving} helper="بالمئة، من 100 إلى 500" {...zoomField} />
            <Field label="الميل" icon={<Angle />} innerIcon={<ArrowClockwise />} placeholder="0" type="number" dir="ltr"
              min={-RAFA_ANGLE_MAX} max={RAFA_ANGLE_MAX} step={1} disabled={!ready || saving} helper="بالدرجات، من −45 إلى 45" {...tiltField} />
            <Select label="الاتّجاه" icon={<ArrowClockwise />} options={TURNS} value={String(seenTurn(edit))} disabled={!ready || saving}
              onValueChange={(v) => change((d) => ({ ...d, turn: rawTurn(Number(v), d.flip), crop: null }))} />
            <FormToggle icon={<FlipHorizontal />} label="معكوسة" description="يمينها يسارها" checked={edit.flip}
              onChange={() => change(flipRafaEdit)} />
          </div>
        </FormSection>
        <FormSection icon={<ChatTeardropText />} title="الوصف كما يُنشر" mark="optional">
          <Textarea label="الوصف" icon={<ChatTeardropText />} innerIcon={<PencilSimple />} rows={2} placeholder="جملة تعبّر عن اللقطة"
            count={{ max: RAFA_CAPTION_MAX }} value={caption} onChange={(e) => setCaption(e.target.value)} disabled={saving} />
        </FormSection>
      </WorkRoom>
      {leave}
    </>
  );
}
