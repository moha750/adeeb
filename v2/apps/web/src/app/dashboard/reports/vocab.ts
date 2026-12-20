// قيمُ غرفة التقارير — كلُّ قيمةٍ هنا تقابل قيدًا في القاعدة (`20261204130000_reports_01_room.sql`)، فلا تُزاد قيمةٌ بلا ترحيلها.
// ملفٌّ بلا إطار: يقرؤه الخادمُ والمتصفّح.
import { dateOnlyParts, fmtMonthYear } from "@/lib/dates";
import { positionLine, rankFor } from "@/lib/positionLabel";

/** **نوعان لا ثالث لهما** (محمد ٢٠٢٦-١٢-٠٧): الشهريُّ و«آخر». حُذف «تقرير تفعيل اللجان» من هنا ومن قيدَي الترحيل */
export type ReportKind = "monthly" | "other";
export type ReportStatus = "requested" | "draft" | "sent";
/**
 * **الحكمُ ثلاثةٌ لا لبس فيها** (محمد ٢٠٢٦-١٢-٠٧): «سُلّمت»، «لم تُسلَّم»، «أُعفي». كان الثالثُ «معذور» (`excused`) فاحتمل «أُعطي وقتًا»
 * و«أُعفي من التقرير»؛ وإعطاءُ الوقت صار فعلًا لا حكمًا («مدّد الموعد»). و«أُعفي» نهائيٌّ: يُقفل التقرير ولا يُحسب على اللجنة.
 * وحين تُربط المهامّ يقابل `exempt` حالَ الإسناد `excused` (`task_assignments.state`)، والقيمتان الأخريان كما هما.
 */
export type ReportVerdict = "delivered" | "missed" | "exempt";

export const KIND_VALUES: ReportKind[] = ["monthly", "other"];
export const KIND_LABEL: Record<ReportKind, string> = {
  // «التقرير الشهري» لا «تقرير شهري» (محمد ٢٠٢٦-١٢-٠٧): اسمُه حيث ظهر، شارةً ومبدّلًا وتصفيةً، كما يُطبع على غلافه
  monthly: "التقرير الشهري",
  other: "آخر",
};

/**
 * **ما يُكتب فوق العنوان في الغلاف** (الصفحةُ الأولى، والمعاينة، والـPDF): الشهريُّ يقول نوعَه، و«آخر» لا يُطبع أبدًا (محمد ٢٠٢٦-١٢-٠٧) —
 * كان «تقرير آخر» يعلو العنوانَ فيقول للقارئ شيئًا لا يعنيه، فالعنوانُ وحده يقول ما التقرير.
 */
export const KIND_COVER: Record<ReportKind, string | null> = { monthly: "التقرير الشهري", other: null };

export const VERDICT_VALUES: ReportVerdict[] = ["delivered", "missed", "exempt"];
/** كلماتُ الحكم كما قالها محمد (٢٠٢٦-١٢-٠٤، و«أُعفي» ٢٠٢٦-١٢-٠٧) — «سُلّمت» و«لم تُسلَّم» للتقرير، و«أُعفي» لصاحبه */
export const VERDICT_LABEL: Record<ReportVerdict, string> = { delivered: "سُلّمت", missed: "لم تُسلَّم", exempt: "أُعفي" };
export const VERDICT_TONE: Record<ReportVerdict, "ok" | "bad" | "warn"> = { delivered: "ok", missed: "bad", exempt: "warn" };
/** الحكمُ بجنس صاحب التقرير: «أُعفيت» للمرأة، والآخران يقولان التقريرَ فلا يتبدّلان */
export const verdictLabel = (v: ReportVerdict, female: boolean) => (v === "exempt" && female ? "أُعفيت" : VERDICT_LABEL[v]);

/**
 * «2026-11» ← «نوفمبر 2026» — **الشهرُ جملةً عربيّةً حيث يُعرض** (القائمة، والتذكرة، والمصمّم، والـPDF)، بأرقامٍ لاتينيّة، من صائغ
 * الموقع الواحد (`fmtMonthYear` في `lib/dates.ts`) لا من قائمة شهورٍ ثانية. والظهرُ بتوقيت غرينتش يُبقي اليومَ في شهره بأيّ منطقة.
 */
export function periodLabel(period: string | null): string | null {
  if (!period || !/^\d{4}-\d{2}/.test(period)) return null;
  return fmtMonthYear(`${period.slice(0, 7)}-01T12:00:00Z`) || null;
}

/** العنوانُ المقترح من النوع والفترة («التقرير الشهري لنوفمبر 2026») — يُكتب في الحقل ويُعدَّل */
export function suggestTitle(kind: ReportKind, period: string | null): string {
  const p = periodLabel(period);
  if (kind === "monthly") return p ? `التقرير الشهري ل${p}` : "التقرير الشهري";
  return "";
}

/** يومُ الرياض اليوم (`yyyy-mm-dd`) — منه يُقاس «فات موعده» */
export const riyadhDay = (now: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now));

/** حدودُ الطلب */
export const REQUEST_NOTE_MAX = 500;
export const VERDICT_NOTE_MAX = 500;

/**
 * المقعدُ بجنس صاحبه: قائدُ اللجنة والإدارة، ومنسّقُ القسم — والوحدةُ باسمها كاملًا («لجنة التصوير»، «قسم الإنتاج الإعلامي»).
 * **والتأنيثُ من مصدره الواحد** (`positionLine` في `lib/positionLabel.ts`) لا بيدٍ هنا (محمد ٢٠٢٦-١٢-٠٧).
 * ورموزُ المقعد توأمُ `_report_units_of` (`reports_02_vision`): `L` قائدُ لجنة، و`A` قائدُ إدارة، و`D` نائبُ لجنة («نائبة لجنة الفعاليات»)،
 * و`H` منسّقُ قسم، و`E` الرئيسُ التنفيذيّ لتقرير الإدارة التنفيذيّة («بإعداد الرئيسة التنفيذية» لا «قائدة الإدارة التنفيذية»).
 */
export function seatTitle(seat: string | null, unitName: string, female: boolean): string {
  if (seat === "E") return rankFor("الرئيس التنفيذي", female ? "female" : "male");
  const rank = seat === "H" ? "منسّق" : seat === "D" ? "نائب" : "قائد";
  return positionLine(rank, unitName, female ? "female" : "male") ?? unitName;
}

/**
 * **سطرُ المُعِدّ** (محمد ٢٠٢٦-١٢-٠٧): «بإعداد قائد لجنة التصوير خالد عبدالله العمر» — المنصبُ ثمّ الاسمُ بلا فاصلة، في المحرّر وصفحة
 * التقرير وغلافه والـPDF. والمنصبُ من `seatTitle` فيُؤنَّث للمرأة.
 */
export const preparedBy = (seat: string, name: string) => `بإعداد ${[seat, name].filter((x) => x.trim()).join(" ")}`;

/** من أعدّ التقرير: اسمُه وجنسُه ورمزُ مقعده في وحدته */
export type Preparer = { name: string; female: boolean; seat: string };

/**
 * **«بإعداد» بالقائد ونائبه** (رؤيةُ محمد ٢٠٢٦-١٢-٠٧، البند ٤): التقريرُ واحدٌ للّجنة يكتبه قائدُها ونائبُها، فالسطرُ يسمّيهما —
 * «بإعداد قائدة لجنة الفعاليات شيماء أحمد الخالدي ونائبها ريان محمد العلي». الضميرُ بجنس القائد («نائبها» لقائدة)، والنائبُ بجنسه
 * («ونائبته» لنائبة). وإن خلا مقعدُ القائد فالنائبُ وحده بمقعده («بإعداد نائبة لجنة البرمجة لمى…»).
 */
export function preparedLine(preps: Preparer[], unitName: string): string {
  const lead = preps.find((p) => p.seat !== "D");
  const deputy = preps.find((p) => p.seat === "D");
  if (lead && deputy) {
    return `${preparedBy(seatTitle(lead.seat, unitName, lead.female), lead.name)} و${deputy.female ? "نائبت" : "نائب"}${lead.female ? "ها" : "ه"} ${deputy.name}`;
  }
  const one = lead ?? deputy;
  return one ? preparedBy(seatTitle(one.seat, unitName, one.female), one.name) : `بإعداد ${unitName}`;
}

/** «لي وحدي» (`to_seat = 'self'`): تقريرٌ لم يُطلب يحفظه كاتبُه لنفسه، لا يراه شريكُ وحدته ولا مستلم */
export const SELF_SEAT = "self";
export const SELF_LABEL = "لي وحدي";

/**
 * **حالُ الشهريّ في سجلّ التسليم** (البند ٨): «في موعده»، «متأخّر يومين»، «لم يُسلَّم»، «أُعفيت»، وما لم يحن موعدُه بعد «مفتوح».
 * والمتأخّرُ يُعدّ بأيّامه (`AR_DAYS_LATE`).
 */
export type LogState = "ontime" | "late" | "missed" | "exempt" | "open";
export const LOG_TONE: Record<LogState, "ok" | "warn" | "bad" | "neutral" | "info"> = {
  ontime: "ok", late: "warn", missed: "bad", exempt: "neutral", open: "info",
};

/** «6 ديسمبر»: يومٌ بلا سنة، من عمود `date` أو من لحظةٍ بيوم الرياض — يومُ الحكم والموعد في سطور الغرفة (محمد ٢٠٢٦-١٢-٠٧) */
export function dayMonth(at: string): string {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(at) ? at : riyadhDay(+new Date(at));
  const p = dateOnlyParts(day);
  return p ? `${p.day} ${p.month}` : day;
}

/** «تأخّر يومين»، «تأخّر 3 أيام»: المعدودُ منصوبٌ بعد «تأخّر» */
export const AR_DAYS_LATE = ["يومًا واحدًا", "يومين", "أيام", "يومًا"] as const;
/** «باقي يومان»، «باقي 3 أيام» */
export const AR_DAYS_LEFT = ["يوم واحد", "يومان", "أيام", "يومًا"] as const;
