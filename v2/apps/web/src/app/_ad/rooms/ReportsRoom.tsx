"use client";

/**
 * **غرفةُ التقارير** على قالب «قائمة السجلّات» (٢٠٢٦-١٢-٠٤، قرار محمد): غرفةٌ واحدةٌ للطلب والتصميم والإرسال والحكم والأرشيف.
 * - **الرئيسةُ التنفيذيّة** تطلب التقرير من هنا (نوعُه وفترتُه، وممّن، وموعدُه)، وترى ما ينتظر حكمَها، وما لم يصل بعد، والأرشيف.
 * - **صاحبُ الوحدة** (قائدُ اللجنة والإدارة، ومنسّقُ القسم) يرى ما طُلب منه وما بدأه، فيفتحه ويصمّمه ويرسله، ويرى ما أرسله، ويبدأ
 *   تقريرًا لم يُطلب («تقرير جديد») يُصمَّم ويُؤرشف وحده.
 * - **والأرشيفُ تحت وحداته** (`group`) بترتيب الإرسال، فهو قائمةٌ وحدها فيه.
 * **ورؤيةُ محمد (٢٠٢٦-١٢-٠٧)**: التقريرُ للوحدة ويذهب إلى مقعد. فكلُّ كرتٍ يقول من أعدّه («بإعدادك» لما أعددتَه)، ويقول كاتبُه لمن ذهب
 * وهل قُرئ («قرأته الرئيسة التنفيذية، 8 ديسمبر»)؛ و«وصلتك» ما أُرسل إلى مقعدك بلا طلب؛ والحكمُ بيد من يصله التقرير (الرئيسةُ على ما
 * وصلها، ورئيسُ أدِيب على تقرير الإدارة التنفيذيّة)؛ و«سجلّ التسليم» لوحةٌ للرئيسين والضمان والجودة: الوحداتُ في شهورها.
 * والسجلُّ يُفتح في صفحته (`/dashboard/reports/[id]`): المحرّرُ لصاحبه ما لم يُرسَل، والتذكرةُ المفتوحةُ بصفحاته وحكمِه لمن سواه.
 */
import { useCallback, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Field, Modal, Select, Textarea, matchesSearch } from "@adeeb/design-system";
import { Archive, BellRinging, CalendarBlank, CalendarCheck, CalendarPlus, ChatText, Files, FileText, Flask, Gavel, HourglassMedium, LockSimple, NotePencil, PaperPlaneTilt, Scales, Tray, UserCircle, UsersThree } from "@phosphor-icons/react";
import { Checks, Eye, PencilSimple, Plus, Warning } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { fmtDateOnly } from "@/lib/dates";
import type { ReportLog, ReportRecipient, ReportRow, ReportsData } from "@/app/dashboard/reports/data";
import { remindReport, requestReport } from "@/app/dashboard/reports/actions";
import { ExtendModal, JudgeModal } from "./ReportRecordRoom";
import {
  AR_DAYS_LATE, KIND_COVER, KIND_LABEL, KIND_VALUES, LOG_TONE, REQUEST_NOTE_MAX, SELF_SEAT, VERDICT_TONE, dayMonth, periodLabel, riyadhDay,
  suggestTitle, verdictLabel, type LogState, type ReportKind,
} from "@/app/dashboard/reports/vocab";
import { REPORT_TITLE_MAX } from "@/lib/reports/doc";
import type { RoomView } from "../view";
import { AdActs, AdBadge, AdButton, AdCard, AdGroupHead, AdNote, AdRow, type AdMeta, type AdStub } from "../primitives";
import { AdDataGrid } from "../grid";
import { CollectionRoom, type FilterDef, type Position } from "../collection";
import { AdPeoplePicker } from "../people";
import { dayParts } from "../format";
import { REPORTS_ROOM } from "./reports.meta";

const AR_REPORT: ArForms = ["تقريرٌ واحد", "تقريران", "تقارير", "تقريرًا"];
const AR_PAGE: ArForms = ["صفحة واحدة", "صفحتان", "صفحات", "صفحةً"];

/** رابطُ السجلّ بمعاينته إن كانت */
export const reportHref = (id: string, q: string) => `/dashboard/reports/${id}${q}`;

/** الشهرُ الذي قبل هذا (`yyyy-mm`) — فترةُ التقرير الشهريّ المقترحة */
function lastMonth(now: number) {
  const [y, m] = riyadhDay(now).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 2, 1));
  return t.toISOString().slice(0, 7);
}

export function ReportsRoom({ data, now, view, demo }: {
  data: ReportsData;
  now: number;
  view?: RoomView;
  /** معاينةُ جهاز التطوير (`dashboard/reports/demo.ts`): مَن يُشاهَد بعينه، و`q` يلحق بكلّ رابط */
  demo?: { as: string; q: string } | null;
}) {
  const { viewer, reports, recipients, log } = data;
  /** من يصله ما طُلب فيحكم عليه: الرئيسةُ التنفيذيّة، ورئيسُ أدِيب لتقرير الإدارة التنفيذيّة */
  const judges = viewer.ceo || viewer.president;
  const received = reports.some((r) => r.toMe && !r.requestId && r.status === "sent");
  const q = demo?.q ?? "";
  const [asking, setAsking] = useState(false);
  // **«ذكّره» و«مدّد الموعد» على كرت «عند أصحابها»** (محمد ٢٠٢٦-١٢-٠٧): فعلا الرئيسة فيها، فلا تفتح تقريرًا لم يُكتب لتذكّر صاحبه
  const router = useRouter();
  const toast = useToast();
  const [reminding, setReminding] = useState<string | null>(null);
  const [extending, setExtending] = useState<ReportRow | null>(null);
  const [judging, setJudging] = useState<ReportRow | null>(null);
  const remind = async (r: ReportRow) => {
    setReminding(r.id);
    const out = await remindReport({ demo: !!demo, as: demo?.as, id: r.id });
    setReminding(null);
    if (!out.ok) { toast.error(out.message); return; }
    // الرسالةُ بجنس صاحب التقرير: الخادمُ لا يعرفه، والغرفةُ تعرفه
    toast.success(r.author.female ? "وصلها التذكير." : out.message);
    router.refresh();
  };

  /** المواضعُ بمكان القارئ: الرئيسةُ تحكم وتنتظر، وصاحبُ الوحدة يكتب ويرسل، والأرشيفُ للجميع */
  // **ما أُرسل بلا طلبٍ ينتظر القراءة في «أرسلتها»** (محمد ٢٠٢٦-١٢-٠٨، اختار البديلَ بعد أن رأى النسختين): لا حكمَ عليه، فقراءتُه
  // نهايتُه، ثمّ ينتقل إلى الأرشيف. فـ«أرسلتها» كلُّ ما ينتظر شيئًا من غيره: المطلوبُ الحكم، وغيرُ المطلوب القراءة
  const unread = useCallback((r: ReportRow) => r.toSeat !== SELF_SEAT && !r.readAt, []);
  const positions = useMemo<Position<ReportRow>[]>(() => {
    const list: Position<ReportRow>[] = [];
    if (judges) {
      list.push({ key: "judge", label: "تنتظر حكمك", match: (r) => r.canJudge && r.status === "sent" && !r.verdict, empty: "لا تقرير ينتظر حكمك." });
      // **«لم تصل» قائمةُ ما يحتاج فعلًا** (محمد ٢٠٢٦-١٢-٠٧): المطلوبُ الذي لم يُرسَل ولم يُحكم عليه. والمحكومُ عليه («لم تُسلَّم»،
      // «أُعفي») في الخانة نفسِها خلف تصفية «حكمتِ عليها» (`judged` أدناه)، والافتراضيُّ يُخفيه
      // اسمُها «عند أصحابها» (محمد ٢٠٢٦-١٢-٠٧): يقابل «تنتظر حكمك»، فتعرف الرئيسةُ من الاسم من عليه أن يتحرّك («لم تصل» تُفهم ضياعًا)
      // ما يصل مقعدَها وحده (`toMe`): تقريرُ وحدتها هي (الإدارة التنفيذيّة) عندها لا «عند أصحابها»
      list.push({ key: "waiting", label: "عند أصحابها", match: (r) => r.toMe && !!r.requestId && r.status !== "sent", empty: "لا تقرير ينتظر الحين." });
    }
    // **«وصلتك»** (البند ١): ما أُرسل إلى مقعدك بلا طلب — لا حكمَ عليه، وفتحُه يترك إيصالَ قراءةٍ عند كاتبه. يظهر لمن وصله شيء
    if (received) {
      list.push({ key: "inbox", label: "وصلتك", match: (r) => r.toMe && !r.requestId && r.status === "sent", empty: "لا تقرير وصلك بلا طلب." });
    }
    if (viewer.units.length) {
      list.push({ key: "todo", label: "عندك", match: (r) => r.mine && r.status !== "sent", empty: "لا تقرير عندك الحين.", canCreate: true });
      // **«أرسلتها» لما يحتاج نظرَ صاحبه** (محمد ٢٠٢٦-١٢-٠٧): ما ينتظر الحكم، وما حُكم عليه «لم تُسلَّم». و«سُلّمت» وما كتبه بلا
      // طلبٍ مكانُهما الأرشيف وحده، فلا يتكرّر تقريرٌ في موضعين
      list.push({ key: "mine", label: "أرسلتها", match: (r) => r.mine && r.status === "sent" && (r.requestId ? r.verdict !== "delivered" : unread(r)), empty: "لا تقرير لك ينتظر حكمًا أو قراءة.", rare: judges });
    }
    // الأرشيفُ لما اكتمل وحده (محمد ٢٠٢٦-١٢-٠٧: «لماذا يوجد حكمٌ في الأرشيف؟»): ما لم يُطلب يدخله بحفظه، والمطلوبُ بعد أن يُحكم عليه
    // «سُلّمت». وما ينتظر الحكمَ مكانُه «تنتظر حكمك» وحدها، فلا يتكرّر في موضعين ولا يظهر «احكم عليه» في الأرشيف
    // **أرشيفُ الوحدة** (البند ٧): ما أُرسل من وحداتك يبقى لمن يخلفك في مقعدها، وما وصلك
    list.push({ key: "archive", label: "الأرشيف", match: (r) => r.status === "sent" && (r.requestId ? r.verdict === "delivered" : !(r.mine && unread(r))), empty: "لا تقارير في الأرشيف بعد.", rare: (judges || received) && viewer.units.length > 0 });
    // **سجلُّ التسليم** (البند ٨): لوحةٌ لا قائمة — الوحداتُ في شهورها، كلُّ خانةٍ حالُ شهريّها
    if (log) list.push({ key: "log", label: "سجل التسليم", match: () => false, empty: "", board: true, count: log.units.length, rare: judges });
    return list;
  }, [judges, received, viewer.units.length, log, unread]);

  const filters = useMemo<FilterDef<ReportRow>[]>(() => {
    const units = [...new Map(reports.map((r) => [r.unitKey, r.unitName])).entries()].sort((a, b) => a[1].localeCompare(b[1], "ar"));
    const kinds = KIND_VALUES.filter((k) => reports.some((r) => r.kind === k));
    const judged = judges && reports.some((r) => r.toMe && !!r.requestId && r.status !== "sent" && !!r.verdict);
    // «بإعدادك» في الأرشيف (البند ٧): أرشيفُ الوحدة يجمع ما أعددتَه وما أعدّه من قبلك في مقعدك
    const sent = reports.filter((r) => r.status === "sent");
    const byMe = sent.some((r) => r.byMe) && sent.some((r) => !r.byMe);
    return [
      ...(judged ? [{
        key: "judged", label: "الحكم", in: ["waiting"],
        options: [{ value: "judged", label: viewer.female ? "حكمتِ عليها" : "حكمتَ عليها" }],
        match: (r: ReportRow) => !!r.verdict,
        unset: { label: "لم يُحكم عليها", match: (r: ReportRow) => !r.verdict },
      }] : []),
      ...(byMe ? [{
        key: "by", label: "الإعداد", in: ["archive"], options: [{ value: "me", label: "بإعدادك" }], match: (r: ReportRow) => r.byMe,
      }] : []),
      ...(units.length > 1 ? [{ key: "unit", label: "الوحدة", options: units.map(([value, label]) => ({ value, label })), match: (r: ReportRow, v: string) => r.unitKey === v }] : []),
      ...(kinds.length > 1 ? [{ key: "kind", label: "النوع", options: kinds.map((k) => ({ value: k, label: KIND_LABEL[k] })), match: (r: ReportRow, v: string) => r.kind === v }] : []),
    ];
  }, [reports, judges, viewer.female]);

  /* ── مصدرٌ واحدٌ للكرت والسطر ── */

  /** الكعب: يومُ إرساله لما أُرسل، وموعدُه لما ينتظر، ومسوّدةٌ بلا موعدٍ برمزها */
  const stubOf = (r: ReportRow): AdStub => {
    if (r.sentAt) { const d = dayParts(r.sentAt); return { big: d.day, small: d.month }; }
    if (r.dueOn) { const d = dayParts(`${r.dueOn}T12:00:00+03:00`); return { big: d.day, small: d.month }; }
    return { big: "", small: "مسوّدة", icon: <NotePencil /> };
  };

  const chips = (r: ReportRow) => (
    <>
      {/* «آخر» لا يُقال شارةً: لا يعني للقارئ شيئًا، والعنوانُ يقول ما التقرير (محمد ٢٠٢٦-١٢-٠٧) */}
      {KIND_COVER[r.kind] ? <AdBadge icon={<FileText />}>{KIND_LABEL[r.kind]}</AdBadge> : null}
      {r.verdict ? <AdBadge tone={VERDICT_TONE[r.verdict]} icon={<Scales />}>{verdictLabel(r.verdict, r.author.female)}</AdBadge>
        : r.overdue ? <AdBadge tone="bad" icon={<Warning />}>فات موعده</AdBadge>
        // المطلوبُ المرسَلُ بلا حكمٍ ينتظر الحكمَ عند الطرفين: «أُرسل» لصاحبه لا تقول له شيئًا، فكلُّ ما في «أرسلتها» أُرسل (محمد ٢٠٢٦-١٢-٠٧)
        : r.status === "sent" && r.requestId ? <AdBadge tone="info" icon={<HourglassMedium />}>ينتظر الحكم</AdBadge>
        : r.status === "requested" ? <AdBadge tone="info" icon={<NotePencil />}>لم يُبدأ</AdBadge>
        : r.status === "draft" ? <AdBadge icon={<NotePencil />}>مسوّدة</AdBadge> : null}
    </>
  );

  /** «حكمتِ» لمن حكم نفسِه، و«حكمت الرئيسة التنفيذية» و«حكم رئيس أدِيب» لمن سواه (المقعدُ المستلم بجنس شاغله) */
  const judgedBy = (r: ReportRow) => r.toMe
    ? (viewer.female ? "حكمتِ" : "حكمتَ")
    : `${r.toFemale ? "حكمت" : "حكم"} ${r.toLabel}`;

  /**
   * **ما لم يصل يقول ما حدث** (محمد ٢٠٢٦-١٢-٠٧): المحكومُ بحكمه ويومه («حكمتِ: أُعفي، 6 ديسمبر») وملاحظتِه، وما لم يُحكم بعدُ بكم
   * يومًا تأخّر عن موعده، أو موعدِه القادم («مُدّد إلى 15 ديسمبر» لما مُدّد).
   */
  const waiting = (r: ReportRow): AdMeta[] => {
    if (r.status === "sent") return [];
    if (r.verdict && r.verdictAt) {
      return [
        { icon: <Scales />, text: `${judgedBy(r)}: ${verdictLabel(r.verdict, r.author.female)}، ${dayMonth(r.verdictAt)}`, tone: VERDICT_TONE[r.verdict] },
        ...(r.verdictNote ? [{ icon: <ChatText />, text: `«${r.verdictNote}»`, clip: true }] : []),
      ];
    }
    if (r.lateDays > 0) return [{ icon: <HourglassMedium />, text: `تأخّر ${arCount(r.lateDays, AR_DAYS_LATE)} عن موعده`, tone: "bad" }];
    if (r.dueOn && r.extended) return [{ icon: <CalendarPlus />, text: `مُدّد إلى ${dayMonth(r.dueOn)}` }];
    return r.dueOn ? [{ icon: <HourglassMedium />, text: `موعده ${fmtDateOnly(r.dueOn)}` }] : [];
  };

  /**
   * **لمن ذهب، وهل قُرئ** (البندان ١ و٦) — يراه من أعدّه وحده: «قرأته الرئيسة التنفيذية، 8 ديسمبر» بعد أن يفتحه شاغلُ المقعد، و«إلى …»
   * قبلها، و«لي وحدي» لما حُفظ لصاحبه. وما طُلب سطرُه موعدُه وحكمُه (`waiting`)، فلا يُكرَّر مستلمُه.
   */
  const sentTo = (r: ReportRow): AdMeta[] => {
    if (r.toSeat === SELF_SEAT) return r.mine ? [{ icon: <LockSimple />, text: "لي وحدي" }] : [];
    if (r.requestId || !r.mine) return [];
    if (r.status !== "sent") return [{ icon: <PaperPlaneTilt />, text: `إلى ${r.toLabel}` }];
    return r.readLine ? [{ icon: <Checks />, text: r.readLine, tone: "ok" }] : [{ icon: <PaperPlaneTilt />, text: `أُرسل إلى ${r.toLabel}` }];
  };

  const info = (r: ReportRow, row?: boolean): AdMeta[] => [
    ...(row ? [] : [{ icon: <UsersThree />, text: r.unitName }]),
    // **كلُّ كرتٍ يقول من أعدّه** (البند ٧)، وما أعددتَه «بإعدادك»: في الأرشيف ما أعدّه من قبلك في مقعدك
    ...(row ? [] : [{ icon: <UserCircle />, text: r.byMe ? "بإعدادك" : r.prepared }]),
    ...sentTo(r),
    ...(r.period ? [{ icon: <CalendarBlank />, text: periodLabel(r.period) ?? "" }] : []),
    ...waiting(r),
    ...(r.late ? [{ icon: <Warning />, text: "أُرسل بعد الموعد", tone: "warn" as const }] : []),
  ];

  const acts = (r: ReportRow, inRow?: boolean) => {
    const href = reportHref(r.id, q);
    const primary = r.mine && r.status !== "sent"
      ? { label: r.status === "requested" ? "ابدأ التقرير" : "صمّم التقرير", icon: <PencilSimple />, href }
      : r.canJudge && !r.verdict && r.status === "sent"
        ? { label: "احكم عليه", icon: <Gavel />, href }
        : { label: "افتح التقرير", icon: <Eye />, href };
    if (r.canRemind || r.canExtend) {
      const she = r.author.female;
      const done = `ذكّرت${viewer.female ? "ِ" : "َ"}${she ? "ها" : "ه"} اليوم`;
      const remindAct = { label: r.remindedToday ? done : she ? "ذكّرها" : "ذكّره", icon: <BellRinging />, onClick: () => remind(r), busy: reminding === r.id, disabled: r.remindedToday };
      const extendOp = r.canExtend ? [{ key: "extend", label: "مدّد الموعد", icon: <CalendarPlus />, onClick: () => setExtending(r) }] : [];
      // **فات موعدُه ولم يصل: «احكم» أوّلًا** (محمد ٢٠٢٦-١٢-٠٧): هو الفعلُ الذي ينتظرها بعد الموعد، يفتح نافذةَ الحكم من الكرت
      // نفسِه، و«ذكّره» و«مدّد الموعد» بعده لأنّ التقرير قد يصل متأخّرًا
      if (r.canJudge && r.overdue && !r.verdict) {
        return (
          <AdActs inRow={inRow}
            primary={{ label: "احكم", icon: <Gavel />, onClick: () => setJudging(r) }}
            ops={[...(r.canRemind ? [{ key: "remind", ...remindAct }] : []), ...extendOp]} />
        );
      }
      return (
        <AdActs inRow={inRow} primary={r.canRemind ? remindAct : primary} ops={extendOp} />
      );
    }
    return <AdActs inRow={inRow} primary={primary} ops={[]} />;
  };

  const pagesOf = (r: ReportRow) => (r.pages ? arCount(r.pages, AR_PAGE) : "—");

  const group = {
    in: ["archive"],
    of: (r: ReportRow) => r.unitKey,
    order: (a: ReportRow[], b: ReportRow[]) => a[0].unitName.localeCompare(b[0].unitName, "ar"),
    inner: (a: ReportRow, b: ReportRow) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""),
    head: (items: ReportRow[]) => <AdGroupHead title={items[0].unitName} sub={[{ icon: <Archive />, text: arCount(items.length, AR_REPORT) }]} />,
  };

  const action = viewer.ceo
    ? { label: "اطلب تقريرًا", icon: <Plus />, onClick: () => setAsking(true) }
    : viewer.units.length ? { label: "تقرير جديد", icon: <Plus />, href: `/dashboard/reports/new${q}` } : undefined;
  const extra = viewer.ceo && viewer.units.length ? { label: "تقرير جديد", icon: <Plus />, href: `/dashboard/reports/new${q}` } : undefined;

  // **اللوحةُ تُرسم في موضعها وحده** (`board`): الموضعُ من الرابط (`?pos=`) كما يكتبه المبدّل، وبلا قيمةٍ أوّلُ المواضع
  const sp = useSearchParams();
  const atLog = !!log && (sp.get("pos") ?? positions[0]?.key) === "log";

  const notice = (
    <>
      {demo ? <ReportsDemoNote as={demo.as} /> : null}
      {data.pending ? <AdNote tone="info" title="الغرفة تنتظر تفعيلها">جداول التقارير لم تُرحَّل بعد، فلا طلب ولا تقرير الحين.</AdNote> : null}
    </>
  );

  return (
    <>
      <CollectionRoom<ReportRow>
        navPath={REPORTS_ROOM.navPath}
        title={REPORTS_ROOM.title}
        action={action}
        extra={extra}
        noun={AR_REPORT}
        items={reports}
        positions={positions}
        searchPlaceholder="ابحث بالعنوان أو الوحدة أو الكاتب…"
        matchSearch={(r, s) => matchesSearch(s, r.title, r.unitName, r.author.name)}
        filters={filters}
        viewKey={REPORTS_ROOM.viewKey}
        initialView={view}
        idOf={(r) => r.id}
        group={group}
        lead={demo || data.pending ? notice : undefined}
        notice={atLog && log ? <DeliveryLog log={log} /> : undefined}
        createAction={viewer.units.length ? <AdButton variant="fill" icon={<Plus />} href={`/dashboard/reports/new${q}`}>تقرير جديد</AdButton> : undefined}
        emptyAll={viewer.ceo
          ? { title: "لا تقارير بعد", desc: "التقرير الشهري يُفتح للوحدات كل شهر يوم 25، ولك أن تطلب تقريرًا بيدك." }
          : { title: "لا تقارير بعد", desc: "التقرير الشهري يُفتح لوحدتك كل شهر يوم 25، ولك أن تبدأ تقريرًا لم يُطلب." }}
        table={{
          head: "التقرير",
          stub: { key: "date", label: "التاريخ", icon: <CalendarBlank />, sortBy: (r) => r.sentAt ?? r.dueOn ?? "" },
          columns: [
            { key: "unit", label: "الوحدة", icon: <UsersThree />, text: true, sortBy: (r) => r.unitName },
            { key: "author", label: "أعدّه", icon: <UserCircle />, text: true, sortBy: (r) => r.preparers[0]?.name ?? "" },
            { key: "pages", label: "الصفحات", icon: <Files />, sortBy: (r) => r.pages ?? 0 },
          ],
        }}
        renderCard={(r) => (
          <AdCard key={r.id} seed={r.id} stub={stubOf(r)} chips={chips(r)} title={r.title} href={reportHref(r.id, q)} meta={info(r)}
            figures={r.pages ? [{ icon: <Files />, value: arCount(r.pages, AR_PAGE), label: "الصفحات" }] : undefined} foot={acts(r)} />
        )}
        renderRow={(r) => (
          <AdRow key={r.id} title={r.title} href={reportHref(r.id, q)} stub={{ ...stubOf(r), seed: r.id }} badge={chips(r)} sub={info(r, true)}
            cells={[
              { label: "الوحدة", value: r.unitName, text: true },
              // تحت «أعدّه» يُقال «أنت» لا «بإعدادك» (تُقرأ «أعدّه بإعدادك»)، و«بإعدادك» سطرُ الكرت وحده
              { label: "أعدّه", value: r.byMe ? "أنت" : r.preparers.map((p) => p.name).join("، ") || "—", text: true },
              { label: "الصفحات", value: pagesOf(r) },
            ]}
            acts={acts(r, true)} />
        )}
      />
      {judging ? <JudgeModal open onClose={() => setJudging(null)} r={judging} demo={demo} /> : null}
      {extending ? <ExtendModal open onClose={() => setExtending(null)} r={extending} today={riyadhDay(now)} demo={demo} /> : null}
      {viewer.ceo ? <RequestModal open={asking} onClose={() => setAsking(false)} recipients={recipients} now={now} demo={demo} /> : null}
    </>
  );
}

/** مَن يُشاهَد بعينه في المعاينة: الخمسة الذين تفترق الغرفةُ بمقاعدهم */
const DEMO_AS: { as: string; label: string }[] = [
  { as: "ceo", label: "الرئيسة التنفيذية" },
  { as: "president", label: "رئيس أدِيب" },
  { as: "leader", label: "قائد لجنة التصوير" },
  { as: "deputy", label: "نائب لجنة الفعاليات" },
  { as: "qa", label: "قائدة إدارة الضمان والجودة" },
];

/**
 * **تنبيهُ المعاينة** (جهازُ التطوير وحده): من تشاهد بعينه، والتبديلُ إلى غيره بأفعال السجلّ نفسِها (الأوّلُ زرٌّ، والبقيّةُ «المزيد»)،
 * لا روابطُ مسطَّرة. يُعاد إلى الموضع الأوّل بتبديل القارئ: مواضعُ كلّ قارئٍ غيرُ مواضع الآخر.
 * (تعليقُ JSX لا يُكتب داخل خاصّيّة، فالسببُ هنا: الأفعالُ بهيئة السطر `inRow`، صندوقٌ هادئٌ لا مادّةٌ كحليّة بجانب كهرمان التنبيه.)
 */
export function ReportsDemoNote({ as }: { as: string }) {
  const me = DEMO_AS.find((d) => d.as === as) ?? DEMO_AS[0];
  const others = DEMO_AS.filter((d) => d.as !== me.as).map((d) => ({ key: d.as, label: `شاهدها ك${d.label}`, icon: <UserCircle />, href: `/dashboard/reports?demo=1&as=${d.as}` }));
  return (
    <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة"
      action={<AdActs inRow primary={others[0]} ops={others.slice(1)} />}>
      {`على جهاز التطوير وحده. تشاهدها الحين ك${me.label}، والأفعال تُحفظ في ذاكرة الخادم حتى يُعاد تشغيله.`}
    </AdNote>
  );
}

const LOG_ICON: Record<LogState, ReactNode> = {
  ontime: <CalendarCheck />, late: <HourglassMedium />, missed: <Warning />, exempt: <Scales />, open: <Tray />,
};
/** كلمةُ الخانة: «في موعده»، «متأخّر يومين»، «لم يُسلَّم»، «أُعفيت»، «مفتوح» */
const logWord = (state: LogState, days: number) =>
  state === "ontime" ? "في موعده" : state === "late" ? `متأخّر ${arCount(days, AR_DAYS_LATE)}`
    : state === "missed" ? "لم يُسلَّم" : state === "exempt" ? "أُعفيت" : "مفتوح";

/**
 * **سجلُّ التسليم** (رؤيةُ محمد ٢٠٢٦-١٢-٠٧، البند ٨، نصفُه الأوّل): الوحداتُ سطورٌ والشهورُ أعمدة، وكلُّ خانةٍ حالُ الشهريّ شارةً بلونها
 * ورمزها. **من قطع الهويّة كما هي**: جدولُ البيانات (`AdDataGrid`، عمودُه الأوّل ثابتٌ ويُمرَّر أفقيًّا وقاعُه يلحقك) والشارةُ (`AdBadge`)،
 * فلا تنسيقَ جديد. والوحدةُ التي لم يُفتح لها شهريٌّ في شهرٍ (خلت مقاعدُها) «—».
 */
function DeliveryLog({ log }: { log: ReportLog }) {
  if (!log.months.length) {
    return <AdNote tone="info" icon={<CalendarBlank />} title="لا تقارير شهرية بعد">يُفتح التقرير الشهري يوم 25 من كل شهر، ويظهر هنا حاله لكل وحدة.</AdNote>;
  }
  return (
    <AdDataGrid label="سجل التسليم" head="الوحدة"
      columns={log.months.map((m) => ({ key: m, label: periodLabel(m) ?? m }))}
      rows={log.units.map((u) => ({
        id: u.key,
        head: u.name,
        cells: log.months.map((m) => {
          const c = u.cells[m];
          return c ? <AdBadge key={m} tone={LOG_TONE[c.state]} icon={LOG_ICON[c.state]}>{logWord(c.state, c.lateDays)}</AdBadge> : null;
        }),
      }))} />
  );
}

/**
 * **طلبُ التقرير** (نافذةُ النموذج): ماذا (النوعُ والفترةُ والعنوان)، ثمّ ممّن، ثمّ متى، ثمّ ملاحظةٌ إن كانت. والعنوانُ يُقترح من
 * النوع والفترة ما لم يُكتب بيد. والطلبُ يصل كلَّ من اختير: إشعارًا ومهمّةً في «مهامّي» (بعد ربط المهامّ).
 */
function RequestModal({ open, onClose, recipients, now, demo }: {
  open: boolean; onClose: () => void; recipients: ReportRecipient[]; now: number; demo?: { as: string } | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const [kind, setKind] = useState<ReportKind>("monthly");
  const [period, setPeriod] = useState(() => lastMonth(now));
  const [title, setTitle] = useState<string | null>(null);
  const [due, setDue] = useState("");
  const [to, setTo] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const shown = title ?? suggestTitle(kind, kind === "other" ? null : period);
  const today = riyadhDay(now);
  const ready = shown.trim().length >= 2 && shown.length <= REPORT_TITLE_MAX && to.length > 0 && (!due || due >= today) && note.length <= REQUEST_NOTE_MAX;

  const reset = () => { setKind("monthly"); setPeriod(lastMonth(now)); setTitle(null); setDue(""); setTo([]); setNote(""); };
  const send = () => start(async () => {
    const r = await requestReport({ demo: !!demo, as: demo?.as, kind, title: shown, period: kind === "other" && !period ? null : period || null, dueOn: due || null, note, to });
    if (!r.ok) { toast.error(r.message); return; }
    toast.success(`${r.message} ${arCount(to.length, ["طلبٌ واحد", "طلبان", "طلبات", "طلبًا"])} في الطريق.`);
    reset();
    onClose();
    router.refresh();
  });

  return (
    <Modal open={open} onClose={onClose} busy={busy} size="md" title="اطلب تقريرًا"
      footer={<>
        <AdButton variant="fill" icon={<PaperPlaneTilt />} busy={busy} held={!ready} onClick={send}>أرسل الطلب</AdButton>
        <AdButton variant="line" plain onClick={onClose}>إلغاء</AdButton>
      </>}>
      <div className="form-grid">
        <Select label="نوع التقرير" icon={<FileText />} options={KIND_VALUES.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
          value={kind} onValueChange={(v) => setKind(v as ReportKind)} required />
        <Field label="الشهر" type="month" icon={<CalendarBlank />} innerIcon={<CalendarBlank />} placeholder="" value={period}
          onChange={(e) => setPeriod(e.target.value)} optional={kind === "other"} required={kind !== "other"} />
        <Field className="form-full" label="العنوان" icon={<FileText />} innerIcon={<PencilSimple />} placeholder="تقرير ركن اليوم العالمي للغة العربية"
          value={shown} onChange={(e) => setTitle(e.target.value)} count={{ max: REPORT_TITLE_MAX }} required />
        <div className="form-full">
          <AdPeoplePicker label="ممّن" icon={<UsersThree />} roleIcon={<UserCircle />} placeholder="ابحث باسم القائد أو المنسّق"
            people={recipients.map((p) => ({ id: p.id, name: p.name, hint: p.seat, group: p.group }))} value={to} onChange={setTo} required />
        </div>
        <span className="form-full">
          <AdButton variant="line" size="sm" icon={<UsersThree />} onClick={() => setTo(recipients.map((p) => p.id))}>{`اختر الكل (${recipients.length})`}</AdButton>
        </span>
        <Field label="الموعد" type="date" icon={<HourglassMedium />} innerIcon={<CalendarBlank />} placeholder="" value={due}
          onChange={(e) => setDue(e.target.value)} optional min={today} />
        <Textarea className="form-full" label="ملاحظة" icon={<NotePencil />} innerIcon={<PencilSimple />} placeholder="ما تحبّ أن يركّز عليه التقرير"
          rows={2} value={note} onChange={(e) => setNote(e.target.value)} count={{ max: REQUEST_NOTE_MAX }} optional />
      </div>
    </Modal>
  );
}
