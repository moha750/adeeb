"use client";

/**
 * **رفة: صفحةُ المنشور** (أُعيد بناؤها بقرار محمد ٢٠٢٦-١٢-٠٧) — آخرُ الرحلة بعد الاختيار والتجهيز، ثلاثُ خطواتٍ بترتيبها:
 * **نزّل القصّة**، و**انسخ نصّ التغريدة** (`rafaTweet`)، ثمّ **«نُشرت»** — وبها وحدها يقفل الأسبوعُ ويوصل المصوّرَ إشعارُه (`publishRafa`).
 * وقبلها يرجع من يختار إلى التجهيز أو إلى المخزون فيبدّل الصورةَ بلا إشعار.
 *
 * على قالب «السجلّ المفرد»: رأسُها تذكرةُ الصورة مفتوحةً وزرُّ العودة على كعبها و«نُشرت» فعلُها الأساسيّ، ثمّ القصّةُ كما ستُنشر في
 * الجانب (`.ad-shot`، قطعةُ «صورةٌ تُعاين قبل تنزيلها») وسطورُ الخطوات في قسمٍ واحد. وبعد «نُشرت» تبقى للتنزيل والنسخ، وتغيب أفعالُ التبديل.
 *
 * **المعاينة** (`demo`): «نُشرت» تُقلب في الذاكرة، والتجهيزُ المحفوظُ في المعاينة يُقرأ من ذاكرة اللسان (`rafaDemoKey`).
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Clock, Copy, Crop, Flask, ImageSquare, XLogo } from "@phosphor-icons/react";
import { ArrowRight, CheckCircle, DownloadSimple, Star, Warning } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDate } from "@/lib/dates";
import { copyText } from "@/lib/clipboard";
import { shareOrDownloadBlob } from "@/lib/download";
import { displayNameOf } from "@/lib/personName";
import { rafaTweet, renderRafaPost } from "@/lib/rafa/post";
import { asRafaEdit, isRafaEditPlain, type RafaEdit } from "@/lib/rafa/edit";
import type { RafaEntry, RafaWeek } from "@/app/dashboard/rafa/data";
import { publishRafa } from "@/app/dashboard/rafa/actions";
import { rafaWeekName } from "@/app/dashboard/rafa/vocab";
import { AdBadge, AdButton, AdConfirm, AdNote, AdRoom } from "../primitives";
import { AdCols, AdLine, AdSection } from "../account";
import { RecordTicket } from "../record";
import { dayParts } from "../format";
import { RAFA_PICK_ROOM } from "./rafa.meta";
import { rafaHrefs } from "./RafaPickRoom";
import { rafaDemoKey } from "./RafaEditRoom";

/** القصّةُ مرسومةً: رابطُها للمعاينة وملفُّها للتنزيل */
function usePost(entry: RafaEntry, caption: string | null, edit: RafaEdit) {
  const [shot, setShot] = useState<{ src: string; blob: Blob } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!entry.photo) return;
    renderRafaPost({
      photo: entry.photo, name: entry.person.name, nameStyle: entry.person.nameStyle, female: entry.person.gender === "female", caption, edit,
    }).then((blob) => {
      if (!alive) return;
      setFailed(false);
      setShot((old) => { if (old) URL.revokeObjectURL(old.src); return { src: URL.createObjectURL(blob), blob }; });
    }, () => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [entry.photo, entry.person.name, entry.person.nameStyle, entry.person.gender, caption, edit]);
  return { shot, failed: failed || !entry.photo };
}

export function RafaPostRoom({ week, entry, demo }: { week: RafaWeek; entry: RafaEntry; demo?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const href = rafaHrefs(demo);
  const weekName = rafaWeekName(week.weekOf);
  const her = entry.person.gender === "female";
  const name = displayNameOf(entry.person.name, entry.person.nameStyle);
  // المعاينة: ما جُهّز في محرّر المعاينة محمولٌ في ذاكرة اللسان، يُقرأ بعد الرسم الأوّل (لا يعرفه الخادم)
  const [carried, setCarried] = useState<{ edit: RafaEdit; caption: string | null } | null>(null);
  useEffect(() => {
    if (!demo) return;
    try {
      const raw = JSON.parse(sessionStorage.getItem(rafaDemoKey(week.weekOf, entry.id)) ?? "null") as { edit?: unknown; caption?: unknown } | null;
      const e = raw ? asRafaEdit(raw.edit) : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- ذاكرةُ اللسان لا تُقرأ في الخادم، فتُقرأ بعد الرسم الأوّل
      if (raw && e) setCarried({ edit: e, caption: typeof raw.caption === "string" ? raw.caption : null });
    } catch { /* ذاكرةٌ تالفة: يبقى ما جاء من الخادم */ }
  }, [demo, week.weekOf, entry.id]);
  const edit = carried?.edit ?? week.edit;
  const caption = carried ? carried.caption : week.caption ?? entry.caption;
  const { shot, failed } = usePost(entry, caption, edit);
  const [downloading, setDownloading] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | null>(week.publishedAt);
  const [asking, setAsking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const published = !!publishedAt;
  const day = dayParts(`${week.weekOf}T12:00:00+03:00`);
  // نصُّ التغريدة باسم صاحب الصورة كما يُكتب في المنشور (الشكلُ الذي اختاره لاسمه)؛ يُنسخ بأسطره، ويُعرض في السطر متّصلًا
  const tweet = rafaTweet(entry.person.name, entry.person.nameStyle);

  const download = async () => {
    if (!shot) return;
    setDownloading(true);
    try { await shareOrDownloadBlob(shot.blob, `رفة ${weekName}.jpg`, "رفة.jpg"); } finally { setDownloading(false); }
  };
  const copyTweet = async () => {
    try { await copyText(tweet); toast.success("نُسخ نص التغريدة"); } catch { toast.error("تعذّر النسخ"); }
  };
  const publish = async () => {
    setPublishing(true);
    try {
      if (demo) {
        setPublishedAt(new Date().toISOString());
        toast.success("نُشرت صورة الأسبوع (معاينة).");
      } else {
        const r = await publishRafa(week.weekOf);
        if (!r.ok) { toast.error(r.message); return; }
        toast.success(r.message);
        setPublishedAt(new Date().toISOString());
        router.refresh();
      }
      setAsking(false);
    } finally {
      setPublishing(false);
    }
  };

  // المنشورُ قصّةٌ بمقاس قالب رفة (1080×1920): يُعاين بقطعة «صورةٌ تُعاين قبل تنزيلها» (`.ad-shot`) بنسبته كاملةً، ونبضُ الانتظار بمقاسه
  const post = (
    <div className="ad-shot">
      {/* eslint-disable-next-line @next/next/no-img-element -- صورةٌ مرسومةٌ في المتصفّح (blob) */}
      {shot ? <img src={shot.src} alt={`منشور رفة ${weekName}`} /> : <i className="ad-skel" aria-label="يُرسم المنشور…" />}
    </div>
  );

  return (
    <AdRoom label={`صورة ${weekName}`}>
      <div className="ad-room-head">
        <RecordTicket
          path={RAFA_PICK_ROOM.navPath}
          back={{ label: "العودة إلى إدارة رفة", href: href.pick() }}
          title={`صورة ${weekName}`}
          seed={entry.id}
          cover={entry.photo}
          stub={{ big: day.day, small: day.month }}
          chips={published ? <AdBadge tone="ok" icon={<CheckCircle />}>نُشرت</AdBadge> : <AdBadge icon={<Clock />}>ما نُشرت بعد</AdBadge>}
          acts={published ? undefined : (
            <AdButton variant="fill" size="sm" icon={<CheckCircle />} onClick={() => setAsking(true)} disabled={!shot}>نُشرت</AdButton>
          )}
          info={[
            { icon: <Camera />, text: `عدسة ${name}` },
            { icon: <Clock />, text: `وصلت ${fmtDate(entry.submittedAt)}` },
            ...(week.chosenBy ? [{ icon: <Star />, text: `باختيار ${week.chosenBy}` }] : []),
            ...(publishedAt ? [{ icon: <CheckCircle />, text: `نُشرت ${fmtDate(publishedAt)}` }] : []),
          ]}
        />
      </div>
      {demo ? (
        <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة"
          action={<AdButton size="sm" icon={<Flask />} variant="soft" href={href.post(week.weekOf, entry.id, !published)}>{published ? "قبل «نُشرت»" : "بعد «نُشرت»"}</AdButton>}>
          على جهاز التطوير وحده، ولا يصل شيءٌ للقاعدة ولا يُرسل إشعار.
        </AdNote>
      ) : null}
      {failed ? <AdNote tone="bad" icon={<Warning />} title="تعذّر رسم المنشور">ما قدرنا نقرأ الصورة. حدّث الصفحة، وإن تكرّر فأبلغ الدعم الفني.</AdNote> : null}
      <AdCols aside={post} top>
        <AdSection icon={<ImageSquare />} title="المنشور">
          <AdLine icon={<DownloadSimple />} k="القصّة" v={`رفة ${weekName}`} disabled={!shot || downloading} onClick={() => void download()}
            act={{ icon: <DownloadSimple />, text: "تنزيل", label: "تنزيل القصّة" }} />
          <AdLine icon={<XLogo />} k="نصّ التغريدة" v={tweet.replace(/\s*\n+\s*/g, " ")} onClick={() => void copyTweet()}
            act={{ icon: <Copy />, text: "نسخ", label: "نسخ نص التغريدة" }} />
          {published ? null : (
            <>
              <AdLine icon={<Crop />} k="الصورة في القالب" v={isRafaEditPlain(edit) ? "كما أُرسلت" : "مجهّزة"} href={href.edit(week.weekOf, entry.id)}
                act={{ icon: <Crop />, text: "تجهيز", label: "تجهيز الصورة" }} />
              <AdLine icon={<ArrowRight />} k="صورة ثانية" v="اختر غيرها من المخزون" href={href.pick()}
                act={{ icon: <Star />, text: "تبديل", label: "تبديل الصورة" }} />
            </>
          )}
          <AdLine icon={<Camera />} k="المصوّر" v={name}
            sub={published ? `وصل${her ? "ها" : "ه"} إشعار باختيار صورت${her ? "ها" : "ه"}` : `يوصل${her ? "ها" : "ه"} إشعار لمّا تضغط «نُشرت»`}
            tone={published ? "ok" : undefined} toneAt="sub" />
        </AdSection>
      </AdCols>
      <AdConfirm
        open={asking}
        onClose={() => setAsking(false)}
        tone="success"
        icon={<CheckCircle />}
        title="نُشرت صورة الأسبوع؟"
        text={`يوصل ${name} إشعار إنّ صورت${her ? "ها" : "ه"} صورة ${weekName}، وبعدها ما تتبدّل الصورة ولا يتغيّر تجهيزها.`}
        confirmLabel="نُشرت"
        loading={publishing}
        onConfirm={() => void publish()}
      />
    </AdRoom>
  );
}
