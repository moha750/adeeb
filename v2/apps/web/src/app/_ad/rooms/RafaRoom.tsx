"use client";

/**
 * **رفة: غرفةُ المشارك** على قالب «الحساب» (المخزونُ المفتوح، قرار محمد ٢٠٢٦-١٢-٠٦). المشاركةُ مفتوحةٌ طولَ السنة بلا حدّ، فالغرفةُ
 * ليست نموذجًا يتبدّل بحال الأسبوع، بل ثلاثةُ أشياء بترتيبها:
 *
 * - **هذا الأسبوع**: صورتُه إن اختيرت (تذكرتُها في الجانب، وقسمُها مختومٌ أخضر إن كانت صورتَه)، أو تنبيهٌ أنّها لم تُختر بعد.
 *   (والطريقُ إلى «معرض رفة» مخفيٌّ حتى يُبنى المعرض، انظر `RAFA_GALLERY_HREF`.)
 * - **«شارك بصورتك»** فعلُ اللوح الأساسيّ، دائمًا: صفحةُ النموذج `/dashboard/rafa/new` (`RafaFormRoom`).
 * - **مشاركاتك**: صورُه كلُّها الأحدثُ أوّلًا، كلٌّ تذكرةُ ورقتها بحالها: «في المخزون» (تعديلُ الوصف والعرضُ والسحب) أو «اختيرت صورة
 *   الأسبوع» بأسبوعها. ولا تُقال «لم تُختر» أبدًا (محمد): الصورةُ في المخزون تنتظر دورَها، لا خاسرة.
 *   **شبكةُ صورٍ قائمة** (`.ad-shots`، المدير ٢٠٢٦-١٢-٠٦): أربعةُ أعمدةٍ في العريض ثمّ ثلاثةٌ ثمّ اثنان، وكلُّ ورقةٍ بنسبة 4:5 والصورةُ تملؤها
 *   (`.ad-rafa` في `ad.css`). **والأفعالُ كلُّها ظاهرةٌ بأسمائها في القاع** لا في «المزيد»: الهويّةُ ترفض القائمةَ التي تخفي الأفعال.
 *
 * **المعاينة** (`demo`): الأفعالُ تُمثَّل في الذاكرة، والحالاتُ أزرارٌ في تنبيهها.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Modal, Textarea } from "@adeeb/design-system";
import { Archive, CalendarDots, Camera, ChatTeardropText, Clock, Flask, ImageSquare } from "@phosphor-icons/react";
import { ArrowUpRight, PencilSimple, Plus, Star, Trash } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDate } from "@/lib/dates";
import type { RafaEntry, RafaMineData } from "@/app/dashboard/rafa/data";
import { editRafaCaption, withdrawRafa } from "@/app/dashboard/rafa/actions";
import { RAFA_CAPTION_MAX, rafaWeekName } from "@/app/dashboard/rafa/vocab";
import { RAFA_DEMO_CASES, type RafaDemoCase } from "@/app/dashboard/rafa/demo";
import { AdBadge, AdButton, AdCard, AdConfirm, AdEmpty, AdGroupTitle, AdNote, type AdMeta } from "../primitives";
import { AccountRoom, AdCols, AdLine, AdSection } from "../account";
import { RAFA_ROOM } from "./rafa.meta";

/**
 * «معرض رفة»: صفحةُ الموقع العامّ لصور الأسابيع (يبنيها بانٍ آخر). **رابطُه مخفيٌّ من رأس «هذا الأسبوع» حتى يُبنى المعرض** (المدير
 * ٢٠٢٦-١٢-٠٦: `/rafa` تجيب 404). حين يُبنى يعود إلى `AdGroupTitle` بـ`more={{ label: "معرض رفة", href: RAFA_GALLERY_HREF }}`.
 */
export const RAFA_GALLERY_HREF = "/rafa";
export const rafaNewHref = (demo?: boolean) => (demo ? "/dashboard/rafa/new?demo=1" : "/dashboard/rafa/new");

/** `kase`: حالاتُ الغرفة أزرارًا؛ و`cap` (نموذجُ المشاركة): العاديُّ وبلوغُ حدّ اليوم (`RAFA_DAILY_MAX`) */
export function RafaDemoNote({ kase, cap }: { kase?: RafaDemoCase; cap?: boolean }) {
  const form = `${RAFA_ROOM.navPath}/new?demo=1`;
  return (
    <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة"
      action={kase ? (
        <>
          {RAFA_DEMO_CASES.map((c) => (
            <AdButton key={c.key} size="sm" icon={<Flask />} variant={c.key === kase ? "fill" : "soft"} href={`${RAFA_ROOM.navPath}?demo=1&case=${c.key}`}>{c.label}</AdButton>
          ))}
        </>
      ) : cap !== undefined ? (
        <>
          <AdButton size="sm" icon={<Flask />} variant={cap ? "soft" : "fill"} href={form}>قبل الحد</AdButton>
          <AdButton size="sm" icon={<Flask />} variant={cap ? "fill" : "soft"} href={`${form}&cap=1`}>وصل حد اليوم</AdButton>
        </>
      ) : undefined}>
      على جهاز التطوير وحده، ولا يصل شيءٌ للقاعدة ولا تُرفع صورة.
    </AdNote>
  );
}

const openPhoto = (url: string | null) => { if (url) window.open(url, "_blank", "noopener,noreferrer"); };

export function RafaRoom({ data, demo }: { data: RafaMineData; demo?: RafaDemoCase }) {
  const router = useRouter();
  const toast = useToast();
  // المعاينةُ تحمل مشاركاتِها في الذاكرة: التعديلُ والسحبُ يبدّلانها هنا لا في القاعدة
  const [demoMine, setDemoMine] = useState<RafaEntry[]>(data.mine);
  const mine = demo ? demoMine : data.mine;
  const [editing, setEditing] = useState<RafaEntry | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [kill, setKill] = useState<RafaEntry | null>(null);
  const [killing, setKilling] = useState(false);

  const { week, weekPhoto, me } = data;
  const newHref = rafaNewHref(!!demo);
  const mineChosen = !!weekPhoto && weekPhoto.person.id === me.id;

  const saveCaption = async () => {
    if (!editing || saving) return;
    const text = draft.trim();
    setSaving(true);
    try {
      if (demo) {
        setDemoMine((l) => l.map((e) => (e.id === editing.id ? { ...e, caption: text || null } : e)));
        toast.success("حُفظ الوصف (معاينة).");
      } else {
        const r = await editRafaCaption(editing.id, text);
        if (!r.ok) { toast.error(r.message); return; }
        toast.success(r.message);
        router.refresh();
      }
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const withdraw = async () => {
    if (!kill) return;
    setKilling(true);
    try {
      if (demo) {
        setDemoMine((l) => l.filter((e) => e.id !== kill.id));
        toast.success("سحبت صورتك من رفة (معاينة).");
      } else {
        const r = await withdrawRafa(kill.id);
        if (!r.ok) { toast.error(r.message); return; }
        toast.success(r.message);
        router.refresh();
      }
      setKill(null);
    } finally {
      setKilling(false);
    }
  };

  /** تذكرةُ الصورة: قائمةً بنسبة المنشور، والوصفُ عنوانُها، وحالُها شارتُها */
  const ticket = (e: RafaEntry, own: boolean) => {
    const meta: AdMeta[] = [
      ...(own ? [] : [{ icon: <Camera />, text: `عدسة ${e.person.name}` }]),
      ...(e.chosenWeek ? [{ icon: <CalendarDots />, text: rafaWeekName(e.chosenWeek) }] : []),
      { icon: <Clock />, text: `${own ? "أرسلتها" : "أُرسلت"} ${fmtDate(e.submittedAt)}` },
    ];
    // **الأفعالُ ظاهرةٌ بأسمائها** (المدير ٢٠٢٦-١٢-٠٦): كانت «عرض الصورة» و«سحب» في «المزيد». والكلماتُ قصيرةٌ لعرض الورقة الضيّق،
    // وتصفّها `.ad-rafa` صفًّا أو صفّين أو ثلاثة بعرض الورقة؛ والسحبُ صندوقُ الخطر الهادئ لا كلمةٌ حمراءُ في قائمة
    const view = (
      <AdButton size="sm" variant={e.chosenWeek ? "fill" : "soft"} icon={<ArrowUpRight />} onClick={() => openPhoto(e.photo)} disabled={!e.photo}>عرض</AdButton>
    );
    return (
      <AdCard key={e.id} seed={e.id} paper="portrait" cover={e.photo} title={e.caption || "بلا وصف"}
        chips={e.chosenWeek
          ? <AdBadge tone="ok" icon={<Star />}><span><span className="ad-rafa-wide">اختيرت </span>صورة الأسبوع</span></AdBadge>
          : <AdBadge icon={<Archive />}>في المخزون</AdBadge>}
        meta={meta}
        foot={!own ? undefined : e.chosenWeek ? view : (
          <>
            <AdButton size="sm" variant="fill" icon={<PencilSimple />} onClick={() => { setDraft(e.caption ?? ""); setEditing(e); }}>
              {/* «الوصف» يسقط في الورقة الأضيق (الجوّال، `.ad-rafa-wide`): «تعديل الوصف» أعرضُ منها. والكلمتان قطعةٌ واحدة لا يفرّقهما فراغُ الزرّ */}
              <span>تعديل<span className="ad-rafa-wide"> الوصف</span></span>
            </AdButton>
            {view}
            <AdButton size="sm" variant="danger" icon={<Trash />} onClick={() => setKill(e)}>سحب</AdButton>
          </>
        )}
      />
    );
  };

  return (
    <AccountRoom navPath={RAFA_ROOM.navPath} title={RAFA_ROOM.title} action={{ label: "شارك بصورتك", icon: <Plus />, href: newHref }}>
      {demo ? <RafaDemoNote kase={demo} /> : null}

      <section className="ad-acc-group ad-rafa">
        {/* «معرض رفة» مخفيٌّ حتى يُبنى (`RAFA_GALLERY_HREF`) */}
        <AdGroupTitle icon={<Star />}>هذا الأسبوع</AdGroupTitle>
        {weekPhoto ? (
          <AdCols aside={ticket(weekPhoto, false)} top>
            <AdSection icon={<Star />} stamp={mineChosen ? "ok" : undefined} title={mineChosen ? "صورتك صورة الأسبوع" : "صورة الأسبوع"}
              sub={rafaWeekName(week.weekOf)}>
              <AdLine icon={<Camera />} k="العدسة" v={mineChosen ? "عدستك" : weekPhoto.person.name} tone={mineChosen ? "ok" : undefined} />
              <AdLine icon={<ChatTeardropText />} k="الوصف كما يُنشر" v={week.caption || weekPhoto.caption || "بلا وصف"} tone={week.caption || weekPhoto.caption ? undefined : "muted"} />
              {weekPhoto.photo ? (
                <AdLine icon={<ImageSquare />} k="الصورة" v="الصورة كاملة" href={weekPhoto.photo} external
                  act={{ icon: <ArrowUpRight />, text: "عرض", label: "عرض صورة الأسبوع" }} />
              ) : null}
            </AdSection>
          </AdCols>
        ) : week.chosenAt ? (
          <AdNote tone="info" icon={<Star />} title={`اختيرت صورة ${rafaWeekName(week.weekOf)}`} />
        ) : (
          <AdNote tone="info" icon={<Star />} title={`صورة ${rafaWeekName(week.weekOf)} ما اختيرت بعد`}>
            كل صورة في المخزون تدخل الاختيار، والفريق يختار وحدة كل أسبوع.
          </AdNote>
        )}
      </section>

      <section className="ad-acc-group ad-rafa">
        <AdGroupTitle icon={<ImageSquare />}>مشاركاتك</AdGroupTitle>
        {mine.length ? (
          <div className="ad-grid ad-shots">{mine.map((e) => ticket(e, true))}</div>
        ) : (
          <AdEmpty icon={<Camera />} title="ما شاركت بصورة بعد" desc="كل صورة ترسلها تدخل اختيار صورة الأسبوع، وتبقى حتى تسحبها."
            action={<AdButton variant="fill" icon={<Plus />} href={newHref}>شارك بصورتك</AdButton>} />
        )}
      </section>

      <Modal open={!!editing} onClose={() => { if (!saving) setEditing(null); }} busy={saving} title="تعديل الوصف" size="sm"
        footer={<><Button variant="primary" loading={saving} onClick={() => void saveCaption()}>حفظ</Button><Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>إلغاء</Button></>}>
        <Textarea label="الوصف" icon={<ChatTeardropText />} innerIcon={<PencilSimple />} rows={3}
          placeholder="جملة تعبّر عن اللقطة" count={{ max: RAFA_CAPTION_MAX }} value={draft} onChange={(e) => setDraft(e.target.value)} />
      </Modal>
      <AdConfirm
        open={!!kill}
        onClose={() => setKill(null)}
        tone="danger"
        icon={<Trash />}
        title="تسحب صورتك من رفة؟"
        text="تنحذف من المخزون وما تدخل اختيار صورة الأسبوع، وتقدر ترسلها من جديد متى ما بغيت."
        confirmLabel="سحب"
        loading={killing}
        onConfirm={() => void withdraw()}
      />
    </AccountRoom>
  );
}
