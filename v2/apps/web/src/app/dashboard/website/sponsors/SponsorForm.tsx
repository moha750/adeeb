"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toLatinDigits } from "@adeeb/core";
import { Field, Textarea } from "@adeeb/design-system";
import { Buildings, CalendarBlank, ChatText, FloppyDisk, Handshake, Image as ImageIcon, LinkSimple, MapPin, SealCheck, TextT } from "@phosphor-icons/react";
import { PencilSimple, Plus } from "@/app/_components/glyphs";
import { PartnerPage, type Partner } from "@/app/_components/PartnersBook";
import { useToast } from "../../_components/ToastProvider";
import type { SponsorEditData } from "./data";
import { createSponsor, updateSponsor, uploadSponsorImage, type SponsorInput } from "./actions";
import { DESC_MAX, LINK_BAD, LINK_IS_MAP, MAP_BAD, isSinceYear } from "./vocab";
import { AdNote } from "@/app/_ad/primitives";
import { AdImageField, FormChoice, FormRoom, FormSection, FormWith } from "@/app/_ad/form";
import { UPLOAD_RULES, attachHint, checkFile, limitText, shrinkImage } from "@/lib/upload";
import { readMapLink, readPartnerLink } from "@/lib/partnerLink";
import { readLogo, type LogoRead } from "@/lib/logoClean";

const SPONSORS_PATH = "/dashboard/website/sponsors";
// وصفةُ الصورة من قانون المرفقات (`lib/upload`). والشعارُ يقبل SVG أيضًا: يُرسم صورةً في المتصفّح ولا يُرفع نصُّه (`readLogo`)
const IMAGE_RULE = UPLOAD_RULES.siteImage;
const LOGO_RULE = { ...IMAGE_RULE, mimes: [...IMAGE_RULE.mimes, "image/svg+xml"], accept: `${IMAGE_RULE.accept},image/svg+xml`, formats: "SVG أو PNG أو JPG أو WEBP" };

type LogoWay = "clean" | "original";
const WAYS = (pale: boolean): { value: LogoWay; label: string }[] => [{ value: "clean", label: "بلا خلفية" }, { value: "original", label: pale ? "بخلفيته" : "كما هو" }];

/** ملفٌّ اختير ولم يُرفع: يُرى فورًا، ويُرفع مع الحفظ فلا يبقى في المخزن ما لم يُعتمد */
type Picked = { file: File; url: string };
const pickedOf = (file: File): Picked => ({ file, url: URL.createObjectURL(file) });
const drop = (...all: (Picked | null | undefined)[]) => all.forEach((p) => p && URL.revokeObjectURL(p.url));

/**
 * **نموذجُ الشريك**، وبجانبه صفحتُه من كتاب الرئيسية كما ستظهر (٢٠٢٦-١٢-٢٦). المطلوبُ اسمُه وشعارُه، وما سواهما يزيد الإهداءَ ولا يعطّله.
 * والشعارُ يُنزع مربّعُه ويُقصّ فراغُه عند اختياره، ويُرى الناتجُ على الورقة قبل الحفظ، ومبدّلٌ يعيد الأصل.
 */
export function SponsorForm({ sponsor, others }: { sponsor?: SponsorEditData | null; others: Pick<SponsorEditData, "id" | "name" | "logoUrl">[] }) {
  const toast = useToast();
  const router = useRouter();
  const [saving, startSave] = useTransition();

  const [name, setName] = useState(sponsor?.name ?? "");
  const [badge, setBadge] = useState(sponsor?.badge ?? "");
  const [linkUrl, setLinkUrl] = useState(sponsor?.linkUrl ?? "");
  const [mapUrl, setMapUrl] = useState(sponsor?.mapUrl ?? "");
  const [description, setDescription] = useState(sponsor?.description ?? "");
  const [since, setSince] = useState(sponsor?.sinceYear ? String(sponsor.sinceYear) : "");
  const [logo, setLogo] = useState<string | null>(sponsor?.logoUrl || null);
  const [photo, setPhoto] = useState<string | null>(sponsor?.photoUrl ?? null);
  const [shot, setShot] = useState<Picked | null>(null);
  const [read, setRead] = useState<{ of: LogoRead; clean: Picked | null; original: Picked } | null>(null);
  const [way, setWay] = useState<LogoWay>("clean");
  const [reading, setReading] = useState(false);

  const editing = sponsor != null;
  const chosen = read ? (way === "clean" && read.clean ? read.clean : read.original) : null;
  const logoShown = chosen?.url ?? logo;
  const photoShown = shot?.url ?? photo;

  const onLogo = async (file: File) => {
    const why = checkFile(file, LOGO_RULE);
    if (why) { toast.error(why); return; }
    setReading(true);
    const r = await readLogo(file);
    setReading(false);
    if (!r || r.kind === "empty") { toast.error(r ? "الصورة فارغة، لا شعار فيها." : "تعذّر فتح الصورة. جرّب ملفًا آخر."); return; }
    drop(read?.clean, read?.original);
    setRead({ of: r, clean: r.clean && pickedOf(r.clean), original: pickedOf(r.original) });
    // الفاتحُ يغيب على الورقة البيضاء إن نُزعت خلفيّتُه الداكنة: يُبدأ بأصله
    setWay(r.pale ? "original" : "clean");
  };
  const clearLogo = () => { drop(read?.clean, read?.original); setRead(null); setLogo(null); };
  const onPhoto = (file: File) => {
    const why = checkFile(file, IMAGE_RULE);
    if (why) { toast.error(why); return; }
    drop(shot);
    setShot(pickedOf(file));
  };
  const clearPhoto = () => { drop(shot); setShot(null); setPhoto(null); };

  const year = since ? Number(since) : null;
  const yearBad = since.length === 4 && !isSinceYear(year!);
  // رابطُ الخريطة في خانة الموقع يُقال فورًا، وما لم يكتمل بعدُ لا يُعاب حتى تُترك الخانة
  const link = readPartnerLink(linkUrl), map = readMapLink(mapUrl);
  const linkErr = !linkUrl.trim() ? null : readMapLink(linkUrl) ? LINK_IS_MAP : link ? null : LINK_BAD;
  const mapErr = mapUrl.trim() && !map ? MAP_BAD : null;
  const [left, setLeft] = useState<{ link?: boolean; map?: boolean }>({});
  const bad = yearBad || !!linkErr || !!mapErr;
  const toInput = (): SponsorInput => ({ name, badge: badge || null, logoUrl: logo ?? "", linkUrl: link?.href ?? null, mapUrl: map, description: description || null, photoUrl: photo, sinceYear: year });
  const snapshot = JSON.stringify([toInput(), chosen?.url, shot?.url]);
  const [origin] = useState(snapshot);
  const dirty = snapshot !== origin;

  const save = () => startSave(async () => {
    const input = toInput();
    const put = async (file: File): Promise<string | null> => {
      const fd = new FormData();
      fd.append("file", file);
      const r = await uploadSponsorImage(fd);
      if (!r.ok || !r.url) toast.error(r.message ?? "تعذّر الرفع. جرّب مرة أخرى.");
      return r.ok ? r.url ?? null : null;
    };
    try {
      // الناقصُ يُقال قبل الرفع، فلا تبقى في المخزن صورةُ شريكٍ لم يُضف
      if (!name.trim() || !logoShown) { toast.error(name.trim() ? "شعار الشريك مطلوب. ارفعه أولًا." : "اسم الشريك مطلوب."); return; }
      if (chosen) { const url = await put(chosen.file); if (!url) return; input.logoUrl = url; }
      if (shot) { const url = await put(await shrinkImage(shot.file, IMAGE_RULE)); if (!url) return; input.photoUrl = url; }
      const r = editing ? await updateSponsor(sponsor.id, input) : await createSponsor(input);
      if (r.ok) { toast.success(r.message); router.push(SPONSORS_PATH); router.refresh(); } else toast.error(r.message);
    } catch { toast.error("تعذّر الحفظ. جرّب مرة أخرى."); }
  });

  // الصفحةُ كما ستظهر، وتحتها شعاراتُ بقيّة الشركاء وهذا بينها في مكانه
  const id = sponsor?.id ?? "new";
  const me: Partner = { id, name: name.trim() || "اسم الشريك", logo: logoShown ?? "", badge: badge.trim(), description: description.trim(), href: linkErr ? null : link?.href, map, since: yearBad || since.length < 4 ? null : year, photo: photoShown };
  const rest: Partner[] = others.map((o) => (o.id === id ? me : { id: o.id, name: o.name, logo: o.logoUrl }));
  const items = editing ? rest : [...rest, me];

  return (
    <FormRoom
      path={SPONSORS_PATH}
      title={editing ? sponsor.name : "شريك جديد"}
      preview={<PartnerPage items={items} at={items.findIndex((p) => p.id === id)} />}
      commit={{
        primary: editing
          ? { label: "حفظ التغييرات", icon: <FloppyDisk />, onClick: save, busy: saving, held: !dirty || reading || bad }
          : { label: "إضافة الشريك", icon: <Plus />, onClick: save, busy: saving, held: reading || bad },
        cancelHref: SPONSORS_PATH,
        dirty,
      }}
    >
      <FormSection id="details" icon={<Handshake />} title="الشريك">
        <div className="ad-fwith-stack">
        <FormWith aside={
          <div className="ad-fwith-stack">
            <AdImageField label="الشعار" icon={<ImageIcon />} required shape="square" value={logoShown} onFile={onLogo} onClear={clearLogo} busy={reading || saving}
              accept={LOGO_RULE.accept} help={`SVG أو PNG أو JPG، ${limitText(LOGO_RULE)}`} alt="شعار الشريك" />
            {read?.of.kind === "cut" && read.clean ? <FormChoice label="خلفية الشعار" items={WAYS(read.of.pale)} value={way} onChange={(v) => setWay(v as LogoWay)} disabled={saving} /> : null}
          </div>
        }>
          <div className="form-grid">
            <Field className="form-full" label="اسم الشريك" icon={<Buildings />} innerIcon={<PencilSimple />} placeholder="كما يحب أن يُكتب" value={name} onChange={(e) => setName(e.target.value)} required />
            <Field label="نوع الشراكة" icon={<SealCheck />} innerIcon={<PencilSimple />} placeholder="مثال: شريك الضيافة" value={badge} onChange={(e) => setBadge(e.target.value)} optional />
            <Field label="شريكنا منذ" icon={<CalendarBlank />} innerIcon={<CalendarBlank />} placeholder="2024" dir="ltr" inputMode="numeric" value={since} error={yearBad ? "السنة غير صحيحة" : undefined}
              onChange={(e) => setSince(toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, 4))} optional />
            <Field className="form-full" label="موقعه الإلكتروني أو حسابه" icon={<LinkSimple />} innerIcon={<LinkSimple />} placeholder="instagram.com/adeeb" charset="latin" value={linkUrl} onChange={(e) => { setLinkUrl(e.target.value); setLeft((l) => ({ ...l, link: false })); }} onBlur={() => setLeft((l) => ({ ...l, link: true }))}
              error={linkErr && (left.link || linkErr === LINK_IS_MAP) ? linkErr : undefined} helper={link ? `سيُكتب في صفحته: ${link.label}` : "الصق الرابط، ويُعرف نوعه وحده"} optional />
            <Field className="form-full" label="مكانه على الخريطة" icon={<MapPin />} innerIcon={<MapPin />} placeholder="maps.app.goo.gl/..." charset="latin" value={mapUrl} onChange={(e) => { setMapUrl(e.target.value); setLeft((l) => ({ ...l, map: false })); }} onBlur={() => setLeft((l) => ({ ...l, map: true }))}
              error={mapErr && left.map ? mapErr : undefined} helper={map ? "سيُكتب في صفحته: مكانهم على الخريطة" : "لمن له مكان يُزار، من خرائط قوقل أو أبل"} optional />
          </div>
        </FormWith>
        {read?.of.kind === "busy" ? <AdNote tone="info" title="بقي الشعار كما هو">خلفيته صورة أو نقش، فلا تُزال. اطلب من الشريك نسخة بلا خلفية.</AdNote> : null}
        {read?.of.pale ? <AdNote title="الشعار فاتح ولا يظهر على الورق الأبيض">اطلب من الشريك نسخته الداكنة، أو أبقِ خلفيته كما هي.</AdNote> : null}
        {read?.of.small && read.of.kind !== "busy" ? <AdNote tone="info" title="الشعار صغير وقد يظهر باهتًا">اطلب من الشريك نسخة أكبر.</AdNote> : null}
        </div>
      </FormSection>

      <FormSection id="words" icon={<TextT />} title="كلمة الإهداء" mark="optional">
        <div className="form-grid">
          <Textarea className="form-full" label="ماذا قدّم لنا، وماذا صار بسببه" icon={<TextT />} innerIcon={<ChatText />} placeholder="مثال: فتح لنا قاعته كل شهر، فصار لأمسياتنا بيت." rows={3}
            value={description} onChange={(e) => setDescription(e.target.value)} count={{ max: DESC_MAX }} optional />
        </div>
      </FormSection>

      <FormSection id="photo" icon={<ImageIcon />} title="صورة تجمعنا بالشريك" mark="optional">
        <AdImageField bare label="صورة تجمعنا بالشريك" icon={<ImageIcon />} value={photoShown} onFile={onPhoto} onClear={clearPhoto} busy={saving} accept={IMAGE_RULE.accept}
          help={`مثل يوم توقيع الاتفاقية، أو فعالية أقمناها معه. تظهر مشبوكة في صفحته. ${attachHint(IMAGE_RULE)}`} alt="صورة تجمعنا بالشريك" />
      </FormSection>
    </FormRoom>
  );
}
