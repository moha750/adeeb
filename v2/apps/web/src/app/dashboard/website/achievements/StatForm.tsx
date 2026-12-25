"use client";

/**
 * نموذجُ الإحصائيّة على قالب «صفحة النموذج»، وبجانبه الطابعُ كما سيظهر. ما يحدّثه النظامُ لا حقلَ لرقمه، والمشاهداتُ تُكتب مجموعًا
 * واحدًا أو رقمًا لكلّ منصّةٍ فيجمعها أدِيب (محمد ٢٠٢٦-١٢-٢٥).
 */
import { useEffect, useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toLatinDigits } from "@adeeb/core";
import { Field } from "@adeeb/design-system";
import { FloppyDisk, Hash, Image as ImageIcon, InstagramLogo, LinkedinLogo, PlusCircle, SnapchatLogo, TextT, TiktokLogo, XLogo, YoutubeLogo } from "@phosphor-icons/react";
import { ArrowsClockwise, Eye, EyeSlash, PencilSimple, Plus } from "@/app/_components/glyphs";
import { MAX_STAMPS, type StampAt } from "@/app/_components/clubNumbers";
import { Stamp } from "@/app/_components/ClubStamps";
import { AdLine } from "@/app/_ad/account";
import { AdNote } from "@/app/_ad/primitives";
import { AdImageField, FormChoice, FormRoom, FormSection, FormToggle } from "@/app/_ad/form";
import { fmtNum } from "@/app/_ad/format";
import { ACHIEVEMENTS_ROOM } from "@/app/_ad/rooms/achievements.meta";
import { UPLOAD_RULES, attachHint, checkFile, shrinkImage } from "@/lib/upload";
import { useToast } from "../../_components/ToastProvider";
import { createStat, updateStat, uploadStatImage } from "./actions";
import { Keeper, shownText } from "./StatsRoom";
import { LABEL_MAX, NO_PARTS, SYSTEM_COUNTS, isSystem, numberOf, shownOf, sumParts, type PlatformKey, type Stat } from "./vocab";

const STATS_PATH = ACHIEVEMENTS_ROOM.navPath;
const IMAGE_RULE = UPLOAD_RULES.siteImage;
const PLATFORMS: { key: PlatformKey; label: string; icon: ReactNode }[] = [
  { key: "x", label: "إكس", icon: <XLogo /> },
  { key: "instagram", label: "إنستقرام", icon: <InstagramLogo /> },
  { key: "snapchat", label: "سناب شات", icon: <SnapchatLogo /> },
  { key: "youtube", label: "يوتيوب", icon: <YoutubeLogo /> },
  { key: "tiktok", label: "تيك توك", icon: <TiktokLogo /> },
  { key: "linkedin", label: "لينكدإن", icon: <LinkedinLogo /> },
];
const WAYS = [{ value: "one", label: "مجموع واحد" }, { value: "each", label: "رقم لكل منصة" }];
const BLANK: Stat = { id: "new", label: "", source: "typed", value: 0, parts: null, round: false, image: null, at: "top", on: true, updated: null };


/** حقلُ رقمٍ كبير: فواصلُ الآلاف تظهر وهو يُكتب فلا يلتبس صفرٌ زائد، والمؤشّرُ يبقى في مكانه */
function NumberField({ label, icon, value, onChange, required, className }: { label: string; icon: ReactNode; value: number; onChange: (n: number) => void; required?: boolean; className?: string }) {
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const after = toLatinDigits(el.value.slice(el.selectionStart ?? el.value.length)).replace(/\D/g, "").length;
    const n = Number(toLatinDigits(el.value).replace(/\D/g, "").slice(0, 10));
    onChange(n);
    requestAnimationFrame(() => {
      let at = el.value.length;
      for (let left = after; left > 0 && at > 0; at--) if (/\d/.test(el.value[at - 1])) left--;
      el.setSelectionRange(at, at);
    });
  };
  return <Field className={className} label={label} icon={icon} innerIcon={<Hash />} placeholder="0" dir="ltr" inputMode="numeric" value={value ? fmtNum(value) : ""} onChange={change} required={required} />;
}

const PLACES: { value: StampAt; label: string }[] = [{ value: "top", label: "أعلى الصورة" }, { value: "mid", label: "وسطها" }, { value: "low", label: "أسفلها" }];

export function StatForm({ item, all }: { item?: Stat; all: Stat[] }) {
  const toast = useToast();
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [origin] = useState<Stat>(item ?? BLANK);
  const [s, setS] = useState(origin);
  /** ما كُتب بالطريقة الأخرى، فلا يضيع إن بُدّلت ثم أُعيدت */
  const [aside, setAside] = useState({ total: origin.value, parts: origin.parts ?? NO_PARTS });
  // الجديدةُ تظهر مباشرةً ما اتّسعت الرئيسيّة، والخادمُ يعيد الحسابَ عند الحفظ
  const on = item ? item.on : all.filter((x) => x.on).length < MAX_STAMPS;
  const busy = uploading || saving;
  const put = (p: Partial<Stat>) => setS((x) => ({ ...x, ...p }));
  const dirty = JSON.stringify(s) !== JSON.stringify(origin);

  // الطابعُ ينتظر حتى تهدأ الكتابة: لو صعد مع كلّ رقمٍ يُكتب ما استقرّ
  const [seen, setSeen] = useState(s);
  useEffect(() => { const t = setTimeout(() => setSeen(s), 450); return () => clearTimeout(t); }, [s]);
  const big = !all.some((x) => x.on && x.id !== s.id && shownOf(x).value > shownOf(seen).value);

  const onFile = async (file: File) => {
    const why = checkFile(file, IMAGE_RULE);
    if (why) { toast.error(why); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", await shrinkImage(file, IMAGE_RULE));
      const r = await uploadStatImage(fd);
      if (r.ok && r.url) put({ image: r.url, at: "top" });
      else toast.error(r.message ?? "تعذّر رفع الصورة.");
    } catch { toast.error("تعذّر رفع الصورة. جرّب مرة أخرى."); } finally { setUploading(false); }
  };
  const save = () => startSave(async () => {
    const input = { label: s.label, value: s.value, parts: s.parts, round: s.round, image: s.image, at: s.at };
    const r = item ? await updateStat(item.id, input) : await createStat(input);
    if (r.ok) { toast.success(r.message); router.push(STATS_PATH); router.refresh(); } else toast.error(r.message);
  });
  const setPart = (k: PlatformKey, n: number) => { const parts = { ...s.parts!, [k]: n }; put({ parts, value: sumParts(parts) }); };
  const way = (w: string) => {
    if ((w === "each") === !!s.parts) return;
    if (s.parts) { setAside({ ...aside, parts: s.parts }); put({ parts: null, value: aside.total }); }
    else { setAside({ ...aside, total: s.value }); put({ parts: aside.parts, value: sumParts(aside.parts) }); }
  };

  return (
    <FormRoom
      path={STATS_PATH}
      title={item ? item.label : "إحصائية جديدة"}
      previewLabel={{ label: !on ? "مخفية عن الرئيسية" : big ? "كما ستظهر: الطابع الكبير" : "كما ستظهر: طابع صغير", icon: on ? <Eye /> : <EyeSlash /> }}
      preview={<div className="ad-stm is-solo"><Stamp key={`${big}`} x={{ ...numberOf(seen), label: seen.label.trim() || "ما الذي يعدّه الرقم" }} i={big ? 0 : 1} /></div>}
      commit={{ primary: { label: item ? "حفظ التغييرات" : "إضافة الإحصائية", icon: item ? <FloppyDisk /> : <Plus />, onClick: save, busy: saving, held: busy || (!!item && !dirty) }, cancelHref: STATS_PATH, dirty }}
    >
      {!item && !on ? <AdNote tone="info" title="الرئيسية ممتلئة بخمس إحصائيات">تُحفظ الجديدة في «مخفية»، وتظهر حين تخفي واحدة وتُظهرها مكانها.</AdNote> : null}
      <FormSection id="number" icon={<Hash />} title={s.source === "platforms" ? "المشاهدات" : "الرقم"} act={<Keeper s={s} />}>
        {isSystem(s.source) ? (
          <ul className="ad-lines"><AdLine icon={<ArrowsClockwise />} k={SYSTEM_COUNTS[s.source]} v={fmtNum(s.value)} /></ul>
        ) : (
          <div className="form-grid">
            {s.source === "platforms" ? <div className="form-full"><FormChoice label="كيف تُكتب المشاهدات" items={WAYS} value={s.parts ? "each" : "one"} onChange={way} /></div> : null}
            {s.parts ? PLATFORMS.map((p) => <NumberField key={p.key} label={p.label} icon={p.icon} value={s.parts![p.key]} onChange={(n) => setPart(p.key, n)} />)
              : <NumberField className="form-full" label={s.source === "platforms" ? "مجموع المشاهدات" : "الرقم"} icon={<Hash />} value={s.value} onChange={(value) => put({ value })} required />}
            {s.parts ? <ul className="ad-lines form-full"><AdLine icon={<PlusCircle />} k="المجموع" v={fmtNum(s.value)} /></ul> : null}
            {s.parts && s.value > 0 && s.value < origin.value ? (
              <div className="form-full"><AdNote tone="info" title={`المجموع أقل من الرقم الحالي، وهو ${fmtNum(origin.value)}`}>أكمل بقية المنصات قبل الحفظ، حتى لا ينقص الرقم في الرئيسية.</AdNote></div>
            ) : null}
            <FormToggle className="form-full" icon={<Hash />} label="قرّب الرقم واكتب «أكثر من»" description={s.value ? `يظهر: ${shownText({ ...s, round: true })}` : undefined} checked={s.round} onChange={(round) => put({ round })} />
          </div>
        )}
      </FormSection>

      <FormSection id="words" icon={<TextT />} title="الاسم">
        <div className="form-grid">
          <Field className="form-full" label="ما الذي يعدّه الرقم" icon={<TextT />} innerIcon={<PencilSimple />} placeholder="اكتبها كما تُقرأ بعد الرقم" value={s.label} onChange={(e) => put({ label: e.target.value })} count={{ max: LABEL_MAX }} required />
        </div>
      </FormSection>

      <FormSection id="image" icon={<ImageIcon />} title="صورة الطابع" mark="optional"
        foot={s.image ? <FormChoice label="ما يظهر من الصورة" items={PLACES} value={s.at} onChange={(v) => put({ at: v as StampAt })} /> : undefined}>
        <AdImageField bare label="صورة الطابع" icon={<ImageIcon />} value={s.image} onFile={onFile} onClear={() => put({ image: null })} busy={busy} accept={IMAGE_RULE.accept}
          help={`${attachHint(IMAGE_RULE)}. بلا صورة يأخذ الطابع نقش أدِيب.`} alt="صورة الطابع" />
      </FormSection>
    </FormRoom>
  );
}
