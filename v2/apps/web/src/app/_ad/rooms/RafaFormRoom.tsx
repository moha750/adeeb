"use client";

/**
 * **رفة: «شارك بصورتك»** — نموذجُ المشاركة في صفحته على قالب «النموذج» (`FormRoom`، قرار محمد ٢٠٢٦-١٢-٠٦؛ كان يتبدّل مع الغرفة
 * بحال الأسبوع). كما اعتُمد ٢٠٢٦-١٢-٠٥: **الشروطُ أوّلًا** (أربعةٌ وسطرُ الموافقة، و«أرسل صورتك» ممسوكٌ حتى الموافقة والصورة)، ثمّ
 * «صورتك»، ثمّ «وصف قصير»، و«كما ستظهر» في العمودين وحدهما (`previewWide`). وبعد الإرسال يعود إلى الغرفة برسالة نجاح.
 * والمشاركةُ مفتوحةٌ دائمًا بلا حدّ، فلا حالَ للأسبوع هنا: كلُّ إرسالٍ صورةٌ جديدةٌ في المخزون.
 *
 * **المعاينة** (`demo`): الصورةُ تُعرض من الجهاز ولا تُرفع، والإرسالُ يعود إلى الغرفة في معاينتها.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Textarea } from "@adeeb/design-system";
import { Camera, ChatTeardropText, DeviceMobile, ImageSquare, ListChecks, PaperPlaneTilt, TextAa } from "@phosphor-icons/react";
import { Check, PencilSimple, UploadSimple } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { attachHint, checkFile, shrinkImage } from "@/lib/upload";
import { formatBytesAr } from "@/lib/bytes";
import { requestRafaUpload, submitRafa } from "@/app/dashboard/rafa/actions";
import { RAFA_CAPTION_MAX, RAFA_DAILY_CAP_MSG, RAFA_PHOTO, RAFA_PHOTO_MIN_W, RAFA_PHOTO_STORED_MAX } from "@/app/dashboard/rafa/vocab";
import { AdCard } from "../primitives";
import { FormRoom, FormSection } from "../form";
import { AdLine } from "../account";
import { AdUpload } from "../upload";
import { RafaDemoNote } from "./RafaRoom";
import { RAFA_ROOM } from "./rafa.meta";

type Photo = { url: string; name: string; path: string | null };

/** **شروطُ رفة** (محمد ٢٠٢٦-١٢-٠٥): يقرؤها المشاركُ ويوافق عليها قبل الإرسال؛ كلُّ شرطٍ يقول المطلوبَ وما يُفهم به */
const RAFA_RULES = [
  { icon: <ImageSquare />, title: "صورة وحدة بس", why: "لا تجمع أكثر من صورة في صورة وحدة" },
  { icon: <DeviceMobile />, title: "صورة طولية", why: "لأن رفة تُنشر بالطول" },
  { icon: <Camera />, title: "من تصويرك أنت", why: "لا من الإنترنت ولا من تصوير غيرك" },
  { icon: <TextAa />, title: "الصورة كما هي", why: "بدون كتابة أو إطار أو شعار أو ملصقات عليها" },
];

export function RafaFormRoom({ name, demo, demoCap }: { name: string; demo?: boolean; demoCap?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [caption, setCaption] = useState("");
  // **الموافقةُ على شروط رفة** (محمد ٢٠٢٦-١٢-٠٥): مكانَ كشفٍ آليٍّ للصور المجمّعة قد يظلم صورةً صحيحة، يوافق المشاركُ عليها قبل الإرسال
  const [agreed, setAgreed] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [upError, setUpError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const roomHref = demo ? `${RAFA_ROOM.navPath}?demo=1&case=pool` : RAFA_ROOM.navPath;

  /** الصورةُ تُفحص وتُصغَّر ساعةَ تُختار، ثمّ تُرفع إلى الدلو مباشرةً (والمعاينةُ تعرضها من الجهاز ولا ترفعها) */
  const pick = async (picked: File) => {
    setUpError(null);
    const why = checkFile(picked, RAFA_PHOTO);
    if (why) { setUpError(why); return; }
    setUploading(true);
    try {
      const file = await shrinkImage(picked, RAFA_PHOTO, 0.9);
      // طوليّةٌ وواضحة (`RAFA_PHOTO_MIN_W`): تُقاس بعد التصغير، وهو يرسمها باتّجاهها الصحيح
      const dims = await createImageBitmap(file).then((b) => { const d = { w: b.width, h: b.height }; b.close(); return d; }).catch(() => null);
      if (dims && dims.h <= dims.w) { setUpError("رفة تُنشر بالطول، ارفع صورة طولية."); return; }
      if (dims && dims.w < RAFA_PHOTO_MIN_W) { setUpError("الصورة صغيرة وتطلع مشوّشة في المنشور، ارفع صورة أوضح."); return; }
      if (file.size > RAFA_PHOTO_STORED_MAX) { setUpError(`الحجم ${formatBytesAr(file.size)} والحد ${formatBytesAr(RAFA_PHOTO_STORED_MAX)}: اختر أصغر منه`); return; }
      const url = URL.createObjectURL(file);
      // المعاينةُ ببلوغ حدّ اليوم (`&cap=1`): الرسالةُ نفسُها التي يردّ بها `requestRafaUpload`
      if (demo && demoCap) { URL.revokeObjectURL(url); setUpError(RAFA_DAILY_CAP_MSG); return; }
      if (demo) { setPhoto({ url, name: picked.name, path: null }); return; }
      const t = await requestRafaUpload({ type: file.type, size: file.size });
      if (!t.ok) { URL.revokeObjectURL(url); setUpError(t.message); return; }
      const res = await fetch(t.url, { method: "PUT", body: file, headers: { "content-type": file.type } }).catch(() => null);
      if (!res?.ok) { URL.revokeObjectURL(url); setUpError("تعذّر رفع الصورة. حاول مرّة ثانية."); return; }
      setPhoto({ url, name: picked.name, path: t.path });
    } finally {
      setUploading(false);
    }
  };

  const send = async () => {
    if (!photo || saving || uploading || !agreed) return;
    setSaving(true);
    try {
      if (demo) {
        toast.success("وصلت صورتك، وصارت في مخزون رفة (معاينة).");
      } else {
        if (!photo.path) return;
        const r = await submitRafa({ path: photo.path, name: photo.name, caption });
        if (!r.ok) { toast.error(r.message); return; }
        toast.success(r.message);
      }
      router.push(roomHref);
    } finally {
      setSaving(false);
    }
  };

  /** تذكرةُ الصورة كما ستظهر في «مشاركاتك»: قائمةً بنسبة المنشور، والوصفُ عنوانُها */
  const preview = (
    <AdCard seed="rafa-new" paper="portrait" cover={photo?.url ?? null} title={caption.trim() || "صورتك"}
      meta={[{ icon: <Camera />, text: `عدسة ${name || "صاحب الصورة"}` }]} />
  );

  return (
    <FormRoom
      path={`${RAFA_ROOM.navPath}/new`}
      title="شارك بصورتك"
      preview={preview}
      previewWide
      commit={{
        primary: { label: "أرسل صورتك", icon: <PaperPlaneTilt />, onClick: () => void send(), busy: saving, held: !photo || uploading || !agreed },
        cancelHref: roomHref,
        dirty: !!photo || !!caption.trim(),
      }}
    >
      {demo ? <RafaDemoNote cap={!!demoCap} /> : null}
      {/* الشروطُ أوّلًا (محمد ٢٠٢٦-١٢-٠٥): تُقرأ قبل اختيار الصورة لأنّها تقول أيّ صورةٍ تُختار */}
      <FormSection icon={<ListChecks />} title="شروط رفة" mark="required">
        {RAFA_RULES.map((r) => <AdLine key={r.title} icon={r.icon} v={r.title} sub={r.why} />)}
        {/* سطرُ الموافقة: قطعةُ «الموافقة» في الاستبيانات كما هي (مربّعٌ فارغٌ يصير علامة، ضغطةٌ توافق وأخرى ترفع) */}
        <ul className="ad-lines ad-sv-opts ad-sv-consent">
          <li className="ad-line" role="none">
            <button type="button" className="ad-line-hit" role="checkbox" aria-checked={agreed} aria-required onClick={() => setAgreed((v) => !v)}>
              <span className="ad-line-ic" aria-hidden>{agreed ? <Check /> : null}</span>
              <span className="ad-line-kv"><span className="ad-line-v">قرأت الشروط وصورتي تلتزم فيها</span></span>
            </button>
          </li>
        </ul>
      </FormSection>
      <FormSection icon={<Camera />} title="صورتك" mark="required" sub="من تصويرك، وتبقى في رفة حتى تسحبها">
        <AdUpload bare label="صورتك" icon={<UploadSimple />} value={photo?.url ?? null} accept={RAFA_PHOTO.accept} alt="صورتك لرفة"
          onFile={(f) => void pick(f)} onClear={() => setPhoto(null)} busy={uploading} help={`صورة طولية، ${attachHint(RAFA_PHOTO)}`} error={upError ?? undefined} whole />
      </FormSection>
      <FormSection icon={<ChatTeardropText />} title="وصف قصير" mark="optional">
        <div className="form-grid">
          <Textarea className="form-full" label="الوصف" icon={<ChatTeardropText />} innerIcon={<PencilSimple />} rows={3}
            placeholder="جملة تعبّر عن اللقطة" count={{ max: RAFA_CAPTION_MAX }} value={caption} onChange={(e) => setCaption(e.target.value)} />
        </div>
      </FormSection>
    </FormRoom>
  );
}
