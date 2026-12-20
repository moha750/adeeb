"use client";

/**
 * **التقريرُ مفتوحًا** على قالب «التذكرة المفتوحة» (`_ad/record.tsx`): رأسُه تذكرتُه في الغرفة (يومُ إرساله في الكعب، ونوعُه وحكمُه
 * شارتين، و«نزّل PDF» فعلُه)، ثمّ صفحاتُه مرسومةً كما تُنزَّل، وفي العمود الضيّق **حكمُ الرئيسة التنفيذيّة**: «سُلّمت» لما وصل وحده،
 * و«لم تُسلَّم» و«أُعفي» لما وصل أو لم يصل، وملاحظتُها. ولصاحب التقرير حكمُه يقرؤه ولا يمسّه.
 * **والإرسالُ وحده لا يُحسب** (محمد ٢٠٢٦-١٢-٠٤): تقريرٌ فارغٌ يُرسَل ليُعَدّ، فالحكمُ يُرى ويُعطى هنا بعد قراءة الصفحات.
 * **وما لم يصل** (محمد ٢٠٢٦-١٢-٠٧) لا قسمَ فارغًا مكانَ صفحاته: قسمُ «الطلب» يقول من طلبه وموعدَه وكم تأخّر وحالَه عند صاحبه، والحكمَ
 * إن صدر بيومه وملاحظته، وفي قاعه «ذكّره» للرئيسة التنفيذيّة (إشعارٌ في جرس صاحبه، مرّةً في اليوم) و«مدّد الموعد» (فعلٌ لا حكم).
 * **ورؤيةُ محمد (٢٠٢٦-١٢-٠٧)**: «بإعداد» بالقائد ونائبه، ولمن ذهب («إلى») وهل قُرئ، والحكمُ والتذكيرُ والتمديدُ لشاغل المقعد الذي يصله
 * التقرير (الرئيسةُ التنفيذيّة، أو رئيسُ أدِيب لتقرير الإدارة التنفيذيّة) لا للرئيسة وحدها.
 */
import { Fragment, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Modal, Textarea } from "@adeeb/design-system";
import { BellRinging, CalendarBlank, CalendarPlus, ChatText, Files, FileText, Flask, Gavel, HourglassMedium, LockSimple, NotePencil, PaperPlaneTilt, Scales, UserCircle, UsersThree } from "@phosphor-icons/react";
import { Checks, DownloadSimple, PencilSimple, Warning } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDateOnly, fmtStamp } from "@/lib/dates";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { renderReport, downloadReport } from "@/lib/reports/paper";
import { shownBlocks, type ReportPaper } from "@/lib/reports/doc";
import type { ReportRow, ReportFull, ReportsViewer } from "@/app/dashboard/reports/data";
import { extendReport, judgeReport, remindReport } from "@/app/dashboard/reports/actions";
import {
  AR_DAYS_LATE, AR_DAYS_LEFT, KIND_COVER, KIND_LABEL, SELF_SEAT, VERDICT_NOTE_MAX, VERDICT_TONE, VERDICT_VALUES, dayMonth, periodLabel,
  riyadhDay, verdictLabel, type ReportVerdict,
} from "@/app/dashboard/reports/vocab";
import { RecordTicket } from "../record";
import { AdBadge, AdButton, AdEmpty, AdNote, AdRoom, type AdMeta } from "../primitives";
import { AdCols, AdLine, AdSection } from "../account";
import { FormChoice, FormHint, FormSection } from "../form";
import { dayParts, fmtDayFull } from "../format";

const AR_PAGE: ArForms = ["صفحة واحدة", "صفحتان", "صفحات", "صفحةً"];
const PREVIEW_K = 0.42;

export function ReportRecordRoom({ report: r, viewer, now, demo }: {
  report: ReportFull;
  viewer: ReportsViewer;
  /** ساعةُ الطلب (`requestNow`): منها «باقي كذا يومًا» على ما لم يفت موعدُه */
  now: number;
  demo?: { as: string; q: string; foot?: "now" | "empty" } | null;
}) {
  const toast = useToast();
  const q = demo?.q ?? "";
  const sent = r.status === "sent";

  const paper: ReportPaper = useMemo(() => ({
    title: r.title, eyebrow: KIND_COVER[r.kind], unit: r.unitName, period: periodLabel(r.period),
    by: r.prepared, date: r.sentAt ? fmtDayFull(r.sentAt) : null, blocks: shownBlocks(r.doc.blocks, r.images),
  }), [r]);

  /* ── الصفحاتُ مرسومةً كما تُنزَّل ── */
  const [pages, setPages] = useState<string[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(() => {
    if (!sent) return;
    let alive = true;
    renderReport(paper, { k: PREVIEW_K }).then((blobs) => {
      if (!alive) return;
      urls.current.forEach((u) => URL.revokeObjectURL(u));
      urls.current = blobs.map((b) => URL.createObjectURL(b));
      setPages(urls.current);
    }, (e) => console.error("[reports] pages", e));
    return () => { alive = false; };
  }, [paper, sent]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const [saving, setSaving] = useState(false);
  const download = async () => {
    setSaving(true);
    try { await downloadReport(paper); } catch { toast.error("تعذّر رسم التقرير."); }
    setSaving(false);
  };

  const stub = r.sentAt ? (() => { const d = dayParts(r.sentAt); return { big: d.day, small: d.month }; })() : undefined;
  const chips = (
    <>
      {KIND_COVER[r.kind] ? <AdBadge icon={<FileText />}>{KIND_LABEL[r.kind]}</AdBadge> : null}
      {r.verdict ? <AdBadge tone={VERDICT_TONE[r.verdict]} icon={<Scales />}>{verdictLabel(r.verdict, r.author.female)}</AdBadge>
        : r.overdue ? <AdBadge tone="bad" icon={<Warning />}>فات موعده</AdBadge>
        : sent && r.requestId ? <AdBadge tone="info" icon={<HourglassMedium />}>ينتظر الحكم</AdBadge> : null}
    </>
  );
  const info: AdMeta[] = [
    { icon: <UsersThree />, text: r.unitName },
    { icon: <UserCircle />, text: r.prepared },
    // لمن ذهب ما لم يُطلب، وإيصالُ قراءته لمن أعدّه (البندان ١ و٦)؛ وما طُلب يقول طالبَه سطرُ «بطلب» تحته
    ...(r.toSeat === SELF_SEAT ? [{ icon: <LockSimple />, text: "لي وحدي" }]
      : r.requestId ? []
      : r.mine && r.readLine ? [{ icon: <Checks />, text: r.readLine, tone: "ok" as const }]
      : [{ icon: <PaperPlaneTilt />, text: `إلى ${r.toLabel}` }]),
    ...(r.period ? [{ icon: <CalendarBlank />, text: periodLabel(r.period) ?? "" }] : []),
    ...(r.sentAt ? [{ icon: <PaperPlaneTilt />, text: `أُرسل ${fmtStamp(r.sentAt)}`, tone: r.late ? ("warn" as const) : undefined }] : []),
    // ما لم يصل يقول طلبَه في قسم «الطلب» تحته، فلا يُكرَّر هنا
    ...(r.requestedBy && sent ? [{ icon: <HourglassMedium />, text: r.dueOn ? `${r.requestedBy}، موعده ${fmtDateOnly(r.dueOn)}` : r.requestedBy }] : []),
    ...(r.pages ? [{ icon: <Files />, text: arCount(r.pages, AR_PAGE) }] : []),
  ];
  const acts = sent ? (
    <AdButton variant="fill" size="sm" icon={<DownloadSimple />} busy={saving} onClick={() => void download()}>نزّل PDF</AdButton>
  ) : r.mine ? (
    <AdButton variant="fill" size="sm" icon={<PencilSimple />} href={`/dashboard/reports/${r.id}${q}`}>صمّم التقرير</AdButton>
  ) : null;

  const body = sent ? (
    <AdSection icon={<Files />} title="الصفحات" sub="كما تُنزَّل PDF"
      media={pages.length ? (
        <div className="ad-stm-pages">
          {pages.map((src, i) => (
            <Fragment key={src}>
              {i ? <div className="ad-stm-break" aria-hidden /> : null}
              {/* eslint-disable-next-line @next/next/no-img-element -- صفحةٌ مرسومةٌ في المتصفّح (blob) */}
              <img src={src} alt={`الصفحة ${i + 1}`} className="ad-stm-page" />
            </Fragment>
          ))}
        </div>
      ) : <AdEmpty icon={<Files />} title="تُرسم الصفحات" />} />
  ) : <RequestSection r={r} now={now} demo={demo} female={viewer.female} />;

  // حكمُ ما لم يصل يقوله قسمُ «الطلب» نفسُه، فلا يُكرَّر في الجانب لمن يقرؤه ولا يحكم
  // الحكمُ بعد الموعد وحده (محمد ٢٠٢٦-١٢-٠٧: «هل هناك داعٍ لـ"لم تُسلّم" والعملُ داخل الموعد؟»): قبله «ذكّره» و«مدّد الموعد» فقط
  const judgeable = r.canJudge && (sent || r.overdue || !!r.verdict);
  const aside = judgeable ? <JudgeSection r={r} demo={demo} female={viewer.female} /> : r.verdict && sent ? (
    <AdSection icon={<Scales />} title="الحكم" stamp={VERDICT_TONE[r.verdict]}>
      <AdLine icon={<Scales />} k={`حكم ${r.toLabel}`} v={verdictLabel(r.verdict, r.author.female)} />
      {r.verdictNote ? <AdLine icon={<ChatText />} k={r.toFemale ? "ملاحظتها" : "ملاحظته"} v={`«${r.verdictNote}»`} /> : null}
      {r.verdictAt ? <AdLine icon={<CalendarBlank />} k={r.toFemale ? "حكمت" : "حكم"} v={fmtStamp(r.verdictAt)} /> : null}
    </AdSection>
  ) : null;

  return (
    <AdRoom label={r.title}>
      <div className="ad-room-head">
        {demo ? <AdNote tone="warn" icon={<Flask />} title={demo.foot ? `معاينة: التذييل، ${demo.foot === "empty" ? "يسارُه فارغ في الصفحة الواحدة" : "الحالي"}` : "معاينة: بياناتٌ تجريبيّة"}>على جهاز التطوير وحده، والحكم يُحفظ في ذاكرة الخادم.</AdNote> : null}
        <RecordTicket path="/dashboard/reports" title={r.title} seed={r.id} stub={stub} chips={chips} acts={acts} info={info}
          back={{ label: "العودة إلى التقارير", href: `/dashboard/reports${q}` }} />
      </div>
      {aside ? <AdCols aside={aside} top>{body}</AdCols> : body}
    </AdRoom>
  );
}

/** **حكمُ التسليم** (للرئيسة التنفيذيّة على ما طلبته): الاختيارُ في رأس القسم، والملاحظةُ، ثمّ الحفظ. و«سُلّمت» لما وصل وحده. */
function JudgeSection({ r, demo, female }: { r: ReportFull; demo?: { as: string } | null; female: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const sent = r.status === "sent";
  const options = VERDICT_VALUES.filter((v) => sent || v !== "delivered");
  const [verdict, setVerdict] = useState<ReportVerdict>(r.verdict ?? (sent ? "delivered" : "missed"));
  const [note, setNote] = useState(r.verdictNote ?? "");
  const changed = verdict !== r.verdict || (note.trim() || null) !== (r.verdictNote ?? null);

  const run = (v: ReportVerdict | null) => start(async () => {
    const out = await judgeReport({ demo: !!demo, as: demo?.as, id: r.id, verdict: v, note });
    if (!out.ok) { toast.error(out.message); return; }
    toast.success(out.message);
    if (!v) setNote("");
    router.refresh();
  });

  return (
    <FormSection icon={<Gavel />} title="حكم التسليم" sub={sent ? `الإرسال وحده لا يُحسب، ${female ? "احكمي" : "احكم"} على ما وصلك.` : "لم يصل بعد."}
      foot={(
        // الأفعالُ في ذيل القسم بعرضٍ واحد (محمد ٢٠٢٦-١٢-٠٧: «هل احفظ الحكم المفروض يكون في فوتر؟»)
        <div className="ad-rpt-acts">
          <AdButton variant="fill" icon={<Gavel />} busy={busy} held={!changed} onClick={() => run(verdict)}>{r.verdict ? "احفظ الحكم الجديد" : "احفظ الحكم"}</AdButton>
          {r.verdict ? <AdButton variant="line" icon={<Scales />} onClick={() => run(null)}>ارفع الحكم</AdButton> : null}
        </div>
      )}>
      {/* **المبدّلُ والملاحظةُ والأفعالُ صفوفُ حقولٍ في شبكةٍ واحدة** (محمد ٢٠٢٦-١٢-٠٧): كانت قطعًا متلاصقةً بلا فراغ، فصار بينها فراغُ
          صفوف الحقول نفسُه (`.form-grid`) لا رقمٌ يُكتب لها */}
      <div className="form-grid">
        <div className="form-full">
          <FormChoice label="الحكم" items={options.map((v) => ({ value: v, label: verdictLabel(v, r.author.female) }))} value={verdict}
            onChange={(v) => setVerdict(v as ReportVerdict)} disabled={busy} />
        </div>
        <Textarea className="form-full" label="ملاحظة" icon={<ChatText />} innerIcon={<PencilSimple />} rows={3}
          placeholder={verdict === "exempt" ? "سبب الإعفاء" : "تصل صاحب التقرير مع الحكم"} value={note}
          onChange={(e) => setNote(e.target.value)} count={{ max: VERDICT_NOTE_MAX }} optional />
        {r.verdictAt ? <FormHint>{`${female ? "حكمتِ" : "حكمتَ"} ${fmtStamp(r.verdictAt)}`}</FormHint> : null}
      </div>
    </FormSection>
  );
}

/**
 * **الطلبُ** مكانَ صفحات ما لم يصل (محمد ٢٠٢٦-١٢-٠٧): من طلبه، وموعدُه وكم تأخّر عنه (أو كم بقي)، وحالُه عند صاحبه، والحكمُ إن صدر
 * بيومه وملاحظته. وفي قاعه **«ذكّره»** للرئيسة التنفيذيّة على مطلوبٍ لم يُرسَل ولم يُحكم عليه: إشعارٌ في جرس صاحبه، مرّةً في اليوم
 * (`remind_report` تفرضها)، وبعدها الزرُّ معطَّلٌ بـ«ذكّرتِه اليوم».
 */
function RequestSection({ r, now, demo, female }: { r: ReportFull; now: number; demo?: { as: string } | null; female: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const she = r.author.female;
  const today = riyadhDay(now);
  const left = r.dueOn && r.dueOn > today
    ? Math.round((Date.parse(`${r.dueOn}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000) : 0;
  const timing = r.lateDays > 0 ? { text: `تأخّر ${arCount(r.lateDays, AR_DAYS_LATE)}`, tone: "bad" as const }
    : left > 0 ? { text: `باقي ${arCount(left, AR_DAYS_LEFT)}`, tone: undefined }
    : r.dueOn ? { text: "موعده اليوم", tone: "warn" as const } : null;

  const remind = () => start(async () => {
    const out = await remindReport({ demo: !!demo, as: demo?.as, id: r.id });
    if (!out.ok) { toast.error(out.message); return; }
    // الرسالةُ بجنس صاحب التقرير: الخادمُ لا يعرفه، والغرفةُ تعرفه
    toast.success(she ? "وصلها التذكير." : out.message);
    router.refresh();
  });
  const done = `ذكّرت${female ? "ِ" : "َ"}${she ? "ها" : "ه"} اليوم`;
  const [extending, setExtending] = useState(false);

  return (
    <AdSection icon={<HourglassMedium />} title="الطلب" sub="لم يصل التقرير بعد"
      foot={r.canRemind || r.canExtend ? (
        // زرّان بارتفاعٍ وعرضٍ واحد، الأساسيُّ أوّلًا (محمد ٢٠٢٦-١٢-٠٧: «مدّد الموعد ليس متساويًا مع ذكّره»)
        <div className="ad-rpt-acts">
          {r.canRemind ? (
            <AdButton variant="fill" icon={<BellRinging />} busy={busy} held={r.remindedToday} onClick={remind}>
              {r.remindedToday ? done : she ? "ذكّرها" : "ذكّره"}
            </AdButton>
          ) : null}
          {r.canExtend ? <AdButton variant="line" icon={<CalendarPlus />} onClick={() => setExtending(true)}>مدّد الموعد</AdButton> : null}
          {r.canExtend ? <ExtendModal open={extending} onClose={() => setExtending(false)} r={r} today={today} demo={demo} /> : null}
        </div>
      ) : undefined}>
      {/* الشهريُّ الآليُّ لم يطلبه أحد: يُفتح يوم 25 ويوصل إلى مقعده (البند ٢) */}
      {r.asker ? <AdLine icon={<UserCircle />} k={r.auto ? "يوصل إلى" : "طلبه"} v={r.asker} /> : null}
      <AdLine icon={r.extended ? <CalendarPlus /> : <CalendarBlank />} k={r.extended ? "موعده بعد التمديد" : "موعده"} v={r.dueOn ? fmtDateOnly(r.dueOn) : "بلا موعد"}
        sub={timing?.text} tone={timing?.tone} toneAt="sub" />
      <AdLine icon={<NotePencil />} k={she ? "حاله عندها" : "حاله عنده"}
        v={r.status === "requested" ? (she ? "لم تفتحه بعد" : "لم يفتحه بعد") : (she ? "بدأت تكتبه ولم ترسله" : "بدأ يكتبه ولم يرسله")} />
      {r.verdict && r.verdictAt ? (
        <AdLine icon={<Scales />} k="الحكم" v={verdictLabel(r.verdict, r.author.female)} sub={dayMonth(r.verdictAt)} tone={VERDICT_TONE[r.verdict]} />
      ) : null}
      {r.verdict && r.verdictNote ? <AdLine icon={<ChatText />} k="الملاحظة" v={`«${r.verdictNote}»`} read /> : null}
    </AdSection>
  );
}

/**
 * **«مدّد الموعد»** (محمد ٢٠٢٦-١٢-٠٧): فعلٌ لا حكم — موعدٌ جديدٌ لهذا التقرير وحده (`extend_report`)، فيبقى في «لم تصل» به ويصل صاحبَه
 * إشعار. والحقلُ لا يقبل ماضيًا ولا ما قبل موعده القائم (يومٌ بعده على الأقلّ)، والقاعدةُ تعيد الفحص.
 */
/**
 * **الحكمُ من الكرت** على ما فات موعدُه ولم يصل (محمد ٢٠٢٦-١٢-٠٧: «كيف ستعرف الرئيسة أنّ الضغط على الكرت يدخلها على الحكم؟»):
 * لا صفحاتِ تُقرأ، فالحكمُ اختيارٌ وملاحظة، وهذا حجمُ نافذةٍ لا صفحة. وما وصل يبقى حكمُه داخل التقرير، لأنّه يُعطى بعد القراءة.
 */
export function JudgeModal({ open, onClose, r, demo }: { open: boolean; onClose: () => void; r: ReportRow; demo?: { as: string } | null }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const options = VERDICT_VALUES.filter((v) => v !== "delivered");
  const [verdict, setVerdict] = useState<ReportVerdict>("missed");
  const [note, setNote] = useState("");
  const she = r.author.female;

  const save = () => start(async () => {
    const out = await judgeReport({ demo: !!demo, as: demo?.as, id: r.id, verdict, note });
    if (!out.ok) { toast.error(out.message); return; }
    toast.success(out.message);
    setNote("");
    onClose();
    router.refresh();
  });

  return (
    <Modal open={open} onClose={onClose} busy={busy} size="sm" title="حكم التسليم" description={r.author.name}
      footer={<>
        <AdButton variant="fill" icon={<Gavel />} busy={busy} onClick={save}>احفظ الحكم</AdButton>
        <AdButton variant="line" plain onClick={onClose}>إلغاء</AdButton>
      </>}>
      <FormHint>فات موعده ولم يصل.</FormHint>
      <FormChoice label="الحكم" items={options.map((v) => ({ value: v, label: verdictLabel(v, she) }))} value={verdict}
        onChange={(v) => setVerdict(v as ReportVerdict)} disabled={busy} />
      <Textarea label="ملاحظة" icon={<ChatText />} innerIcon={<PencilSimple />} rows={3}
        placeholder={verdict === "exempt" ? "سبب الإعفاء" : "تصل صاحب التقرير مع الحكم"} value={note}
        onChange={(e) => setNote(e.target.value)} count={{ max: VERDICT_NOTE_MAX }} optional />
    </Modal>
  );
}

/** يُفتح من صفحة التقرير ومن كرته في «عند أصحابها» (محمد ٢٠٢٦-١٢-٠٧)، فلا يحتاج إلّا سطرَ القائمة */
export function ExtendModal({ open, onClose, r, today, demo }: { open: boolean; onClose: () => void; r: ReportRow; today: string; demo?: { as: string } | null }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const [due, setDue] = useState("");
  // اليومُ الذي بعد موعده (بالظهر غرينتش فلا يميل بمنطقة)، أو اليومُ إن فات موعدُه أو لا موعد
  const after = r.dueOn ? new Date(Date.parse(`${r.dueOn}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10) : today;
  const min = after > today ? after : today;
  const ready = !!due && due >= min;

  const save = () => start(async () => {
    const out = await extendReport({ demo: !!demo, as: demo?.as, id: r.id, dueOn: due });
    if (!out.ok) { toast.error(out.message); return; }
    toast.success(out.message);
    setDue("");
    onClose();
    router.refresh();
  });

  return (
    <Modal open={open} onClose={onClose} busy={busy} size="sm" title="مدّد الموعد" description={r.author.name}
      footer={<>
        <AdButton variant="fill" icon={<CalendarPlus />} busy={busy} held={!ready} onClick={save}>مدّد الموعد</AdButton>
        <AdButton variant="line" plain onClick={onClose}>إلغاء</AdButton>
      </>}>
      <FormHint>{`موعد هذا التقرير وحده، ${r.dueOn ? `وموعده الحالي ${fmtDateOnly(r.dueOn)}` : "وليس له موعد"}. ${r.author.female ? "يصلها" : "يصله"} إشعار بالموعد الجديد.`}</FormHint>
      <Field label="الموعد الجديد" type="date" icon={<HourglassMedium />} innerIcon={<CalendarBlank />} placeholder="اختر التاريخ" value={due}
        onChange={(e) => setDue(e.target.value)} min={min} required />
    </Modal>
  );
}
