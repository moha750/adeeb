"use client";

/**
 * **رفة: صفحةُ الاختيار** (أُعيد بناؤها على المخزون بقرار محمد ٢٠٢٦-١٢-٠٧). من يختار صورةَ الأسبوع يرى المخزونَ كلَّه — كلَّ صورةٍ لم
 * يسحبها صاحبُها ولم تُختر لأسبوع — في **شبكة الصور الطوليّة** (`.ad-shots`، قطعةُ «مشاركاتك» نفسُها)، الأحدثُ أوّلًا، وفي كلّ ورقةٍ اسمُ
 * صاحبها كما اختاره للناس (`displayNameOf`) ووصفُها ويومُ وصولها. يبحث بالاسم ويصفّي بأسبوع الوصول. والموضعُ الثاني «المختارة»:
 * صورُ الأسابيع الماضية الأحدثُ أوّلًا، ومنها منشورُ كلٍّ.
 *
 * **«عرض» يفتح الصورةَ كبيرةً** (عارضُ الصور `Lightbox`، يُتصفَّح المخزونُ فيه بالسهمين) **وفي قدمه «اخترها لهذا الأسبوع»**. والاختيارُ
 * يتبدّل حتى «نُشرت» ولا يُشعر أحدًا، فيمضي إلى المحرّر (`[week]/edit`) ثمّ المنشور (`[week]`). وتبديلُ صورةٍ مختارةٍ يُسأل عنه أوّلًا:
 * يضيع تعديلُها. وحالُ هذا الأسبوع تنبيهٌ بين اللوح والمواضع (`lead`) بفعله.
 *
 * على قالب «قائمة السجلّات» كروتًا وحدها: الحكمُ على صورةٍ لا يكون من سطرٍ في جدول. والغرفةُ لا تنسيقَ فيها.
 * **المعاينة** (`demo`): الحالاتُ الأربعُ أزرارٌ في تنبيهها، والاختيارُ لا يصل القاعدة: يمضي إلى المحرّر في معاينته بمعرّف الصورة.
 */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbox, matchesSearch, type LightboxShot } from "@adeeb/design-system";
import { CalendarDots, Camera, Clock, Crop, Flask, ImageSquare, ArrowsOut } from "@phosphor-icons/react";
import { CheckCircle, Star, X } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDate } from "@/lib/dates";
import { displayNameOf } from "@/lib/personName";
import type { RafaEntry, RafaPickData, RafaWeek } from "@/app/dashboard/rafa/data";
import { pickRafa } from "@/app/dashboard/rafa/actions";
import { rafaWeekName, rafaWeekOf } from "@/app/dashboard/rafa/vocab";
import { RAFA_PICK_CASES, type RafaPickCase } from "@/app/dashboard/rafa/demo";
import { AdBadge, AdButton, AdCard, AdConfirm, AdNote } from "../primitives";
import { CollectionRoom } from "../collection";
import { RAFA_PICK_ROOM } from "./rafa.meta";

/** سجلُّ الغرفة: صورةٌ في المخزون، أو صورةُ أسبوعٍ مضى بأسبوعها */
type Item = { e: RafaEntry; week?: RafaWeek };

const PICK = RAFA_PICK_ROOM.navPath;
/** روابطُ الرحلة، وفي المعاينة تحمل حالَها (`chosen` الصورةُ التي اختيرت في الذاكرة) */
export function rafaHrefs(demo?: boolean) {
  const d = (extra = "") => (demo ? `?demo=1${extra}` : "");
  return {
    pick: (kase?: RafaPickCase) => `${PICK}${demo ? `?demo=1${kase ? `&case=${kase}` : ""}` : ""}`,
    edit: (weekOf: string, chosen?: string) => `${PICK}/${weekOf}/edit${d(chosen ? `&chosen=${encodeURIComponent(chosen)}` : "")}`,
    post: (weekOf: string, chosen?: string, published?: boolean) =>
      `${PICK}/${weekOf}${d(`${chosen ? `&chosen=${encodeURIComponent(chosen)}` : ""}${published ? "&case=published" : ""}`)}`,
  };
}

/** الاسمُ كما اختاره صاحبُه للناس («اسمك في أدِيب»): به يُكتب في المنشور، فبه يُعرف في الاختيار */
const nameOf = (e: RafaEntry) => displayNameOf(e.person.name, e.person.nameStyle);

export function RafaPickRoom({ data, demo }: { data: RafaPickData; demo?: RafaPickCase }) {
  const router = useRouter();
  const toast = useToast();
  const href = rafaHrefs(!!demo);
  const { week, current, pool, past } = data;
  const weekName = rafaWeekName(week.weekOf);
  const published = !!week.publishedAt;
  const [shown, setShown] = useState<number | null>(null);
  const [replace, setReplace] = useState<RafaEntry | null>(null);
  const [busy, setBusy] = useState(false);

  // العارضُ يتصفّح ما له صورةٌ في المخزون (رابطٌ لم يُصكّ لا يُعرض)
  const viewable = useMemo(() => pool.filter((e) => !!e.photo), [pool]);
  const shots: LightboxShot[] = viewable.map((e) => ({ src: e.photo!, alt: e.caption || "صورة بلا وصف", by: nameOf(e) }));
  const open = (e: RafaEntry) => { const i = viewable.findIndex((x) => x.id === e.id); if (i >= 0) setShown(i); };

  const items = useMemo<Item[]>(() => [...pool.map((e) => ({ e })), ...past.map((p) => ({ e: p.entry, week: p.week }))], [pool, past]);
  // أسابيعُ الوصول في المخزون، الأحدثُ أوّلًا: مرشّحُ «وصلت في»
  const arrivals = useMemo(() => [...new Set(pool.map((e) => rafaWeekOf(Date.parse(e.submittedAt))))].sort().reverse(), [pool]);

  const choose = async (e: RafaEntry) => {
    setBusy(true);
    try {
      // المعاينة: لا قاعدةَ ولا إشعار، والمحرّرُ يعرف المختارةَ من رابطه
      if (demo) { router.push(href.edit(week.weekOf, e.id)); return; }
      const r = await pickRafa(e.id);
      if (!r.ok) { toast.error(r.message); return; }
      toast.success(r.message);
      router.push(href.edit(r.week ?? week.weekOf));
    } finally {
      setBusy(false);
    }
  };
  /** من العارض: إن كانت لهذا الأسبوع صورةٌ يُسأل قبل تبديلها (يضيع تعديلُها)، وإلّا تُختار */
  const ask = (e: RafaEntry) => {
    setShown(null);
    if (current && current.id !== e.id) setReplace(e);
    else void choose(e);
  };

  /** حالُ هذا الأسبوع وفعلُه: ما اختيرت، واختيرت ولم تُنشر (تُبدَّل)، ونُشرت */
  const state = current ? (
    published ? (
      <AdNote tone="ok" icon={<CheckCircle />} title={`نُشرت صورة ${weekName}`}
        action={<AdButton variant="soft" size="sm" icon={<ImageSquare />} href={href.post(week.weekOf, current.id, true)}>المنشور</AdButton>}>
        {`بعدسة ${nameOf(current)}، ووصل${current.person.gender === "female" ? "ها" : "ه"} إشعار.`}
      </AdNote>
    ) : (
      <AdNote tone="info" icon={<Star />} title={`اخترت صورة ${nameOf(current)} لـ${weekName}`}
        action={(
          <>
            <AdButton variant="fill" size="sm" icon={<ImageSquare />} href={href.post(week.weekOf, current.id)}>المنشور</AdButton>
            <AdButton variant="soft" size="sm" icon={<Crop />} href={href.edit(week.weekOf, current.id)}>تجهيز الصورة</AdButton>
          </>
        )}>
        ما نُشرت بعد، وتقدر تبدّلها بصورة ثانية من المخزون.
      </AdNote>
    )
  ) : (
    <AdNote tone="info" icon={<Star />} title={`صورة ${weekName} ما اختيرت بعد`} />
  );

  const card = ({ e, week: w }: Item) => {
    if (w) {
      return (
        <AdCard key={e.id} seed={e.id} paper="portrait" cover={e.photo} title={w.caption || e.caption || "بلا وصف"}
          chips={w.publishedAt ? <AdBadge tone="ok" icon={<CheckCircle />}>نُشرت</AdBadge> : <AdBadge tone="warn" icon={<Clock />}>ما نُشرت</AdBadge>}
          meta={[{ icon: <CalendarDots />, text: rafaWeekName(w.weekOf) }, { icon: <Camera />, text: nameOf(e) }]}
          foot={<AdButton size="sm" variant="fill" icon={<ImageSquare />} href={href.post(w.weekOf, e.id, !!w.publishedAt)}>المنشور</AdButton>} />
      );
    }
    return (
      <AdCard key={e.id} seed={e.id} paper="portrait" cover={e.photo} title={e.caption || "بلا وصف"} onOpen={e.photo ? () => open(e) : undefined}
        meta={[{ icon: <Camera />, text: nameOf(e) }, { icon: <Clock />, text: `وصلت ${fmtDate(e.submittedAt)}` }]}
        foot={<AdButton size="sm" variant="fill" icon={<ArrowsOut />} onClick={() => open(e)} disabled={!e.photo}>عرض</AdButton>} />
    );
  };

  return (
    // `.ad-rafa`: قواعدُ ورقة رفة في `ad.css` (الصورةُ تملأ ورقتها، والأفعالُ تلتفّ ولا تُقصّ) — كما في غرفة المشارك
    <div className="ad-rafa">
      <CollectionRoom<Item>
        navPath={PICK}
        title={RAFA_PICK_ROOM.title}
        shots
        lead={(
          <>
            {demo ? (
              <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة"
                action={<>{RAFA_PICK_CASES.map((c) => (
                  <AdButton key={c.key} size="sm" icon={<Flask />} variant={c.key === demo ? "fill" : "soft"} href={href.pick(c.key)}>{c.label}</AdButton>
                ))}</>}>
                على جهاز التطوير وحده، والاختيارُ هنا لا يصل القاعدة ولا يرسل إشعارًا.
              </AdNote>
            ) : null}
            {state}
          </>
        )}
        noun={["صورةٌ واحدة", "صورتان", "صور", "صورةً"]}
        items={items}
        positions={[
          { key: "pool", label: "المخزون", match: (it) => !it.week, empty: "ما في المخزون صور الحين." },
          { key: "chosen", label: "المختارة", match: (it) => !!it.week, empty: "ما اختيرت صورة لأسبوع مضى بعد." },
        ]}
        filters={[{
          key: "arrived", label: "وصلت في", in: ["pool"],
          options: arrivals.map((w) => ({ value: w, label: rafaWeekName(w) })),
          match: (it, v) => rafaWeekOf(Date.parse(it.e.submittedAt)) === v,
        }]}
        searchPlaceholder="ابحث باسم المصوّر"
        matchSearch={(it, s) => matchesSearch(s, it.e.person.name, nameOf(it.e))}
        idOf={(it) => it.e.id}
        emptyAll={{ title: "المخزون فارغ", desc: "أوّل صورة يرسلها أحد توصل هنا." }}
        renderCard={card}
      />
      <Lightbox
        shots={shots}
        index={shown}
        onClose={() => setShown(null)}
        onIndex={setShown}
        byIcon={<Camera aria-hidden />}
        closeIcon={<X aria-hidden />}
        action={published ? undefined : (i) => {
          const e = viewable[i];
          if (!e) return null;
          return current?.id === e.id
            ? <AdButton variant="soft" size="sm" icon={<Star />} href={href.edit(week.weekOf, e.id)}>مختارة لهذا الأسبوع</AdButton>
            : <AdButton variant="fill" size="sm" icon={<Star />} busy={busy} onClick={() => ask(e)}>اخترها لهذا الأسبوع</AdButton>;
        }}
      />
      <AdConfirm
        open={replace !== null}
        onClose={() => setReplace(null)}
        tone="warning"
        icon={<Star />}
        title="تبدّل صورة هذا الأسبوع؟"
        text={replace && current ? `تحلّ صورة ${nameOf(replace)} محلّ صورة ${nameOf(current)}، ويضيع تجهيزها. وما يوصل أحد إشعار.` : undefined}
        confirmLabel="تبديل"
        loading={busy}
        onConfirm={() => { const e = replace; setReplace(null); if (e) void choose(e); }}
      />
    </div>
  );
}
