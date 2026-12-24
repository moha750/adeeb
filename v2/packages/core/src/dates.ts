/**
 * تواريخُ أدِيب المعروضة : مصدرٌ واحد يقرأه الخادم والمتصفّح معًا.
 *
 * وساعةُ النادي **الرياض** لا ساعةُ الجهاز: خادم النشر يعمل بتوقيت UTC، فلو تُرك
 * التنسيق للبيئة لظهر الموعدُ ناقصًا ثلاثَ ساعات على الشبكة وصحيحًا على جهاز المطوّر.
 * ولأنّ المصدر واحدٌ والمنطقةَ مُثبَّتة، يتطابق ما يرسمه الخادم وما يرسمه المتصفّح
 * فلا اختلافَ عند الترطيب.
 */

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

export const CLUB_TZ = "Asia/Riyadh";

/**
 * **سنةُ النادي الجارية** — لسطر الحقوق في التذييل.
 *
 * و`Intl` لا `getFullYear()`: فيرسِل يعمل بالتوقيت العالميّ، فليلةَ رأس السنة
 * تكون الرياضُ في السنة الجديدة والخادمُ في القديمة ثلاثَ ساعات، فيُطبَع
 * تاريخٌ ماضٍ في القاع. وهو عطبُ `lib/date.ts` المُعدَم نفسُه.
 */
export function clubYear(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CLUB_TZ, year: "numeric" }).format(now);
}

/** أجزاء التاريخ بتوقيت النادي (أرقامٌ لاتينيّة، فالخطّ يعرّبها عند الحاجة). */
function parts(d: Date): { day: number; month: number; year: number; hour: string; minute: string } {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: CLUB_TZ, year: "numeric", month: "numeric", day: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  return { day: Number(get("day")), month: Number(get("month")), year: Number(get("year")), hour: get("hour"), minute: get("minute") };
}

/** تاريخٌ بلا ساعة — للوقائع الماضية (قُدّم · اعتُمد · أُنشئ). */
export const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = parts(d);
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
};

/** اسمُ اليوم بتوقيت النادي: «الاثنين». */
export const fmtWeekday = (iso: string): string =>
  new Intl.DateTimeFormat("ar-u-nu-latn", { weekday: "long", timeZone: CLUB_TZ }).format(new Date(iso));

/** التاريخُ بالهجريّ (أمّ القرى) وبتوقيت النادي: «12 رجب 1448 هـ». */
export const fmtHijri = (iso: string): string =>
  new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: CLUB_TZ }).format(new Date(iso));

/**
 * «١٦ يناير ٢٠٢٦» من عمود **`date`** (بلا وقت) — ولا يمرّ بـ`Date` عمدًا:
 * `new Date("2026-01-16")` يُفسَّر منتصفَ ليلٍ **بتوقيت غرينتش**، ثمّ تُقرأ أجزاؤه بمنطقةٍ
 * أخرى فينقص التاريخ يومًا. والشطرُ النصّيّ يُنجيه من ذلك: يومٌ بلا وقتٍ لا منطقةَ له أصلًا.
 * (نُقل من `lib/date.ts` يوم أُعدم في ٢٠٢٦-٠٨-١٦، وهو الوحيد فيه الذي كان سليمًا.)
 */
export const fmtDateOnly = (iso: string | null | undefined): string => {
  const [y, m, d] = (iso ?? "").split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : "";
};

const WEEKDAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

/**
 * **أجزاءُ يومٍ من عمود `date`** (بلا وقت): اليومُ رقمًا، والشهرُ والسنةُ، واسمُ يوم الأسبوع —
 * لورقة التقويم في كرت الفرصة ولعنوان اليوم في خطّها الزمنيّ (٢٠٢٦-٠٩-٣٠).
 * ولا يمرّ بساعة الجهاز ولا بمنطقةٍ زمنيّة لسبب `fmtDateOnly` نفسِه: يومٌ بلا وقتٍ لا منطقةَ له،
 * فيُحسَب يومُ الأسبوع من ظهيرته بغرينتش حسابًا تقويميًّا خالصًا.
 */
export const dateOnlyParts = (iso: string | null | undefined) => {
  const [y, m, d] = (iso ?? "").split("-").map(Number);
  if (!y || !m || !d) return null;
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay()];
  return { day: d, month: MONTHS[m - 1], year: y, weekday };
};

/** يومٌ وشهرٌ بلا سنة — لخانةٍ ضيّقةٍ في كرت، والسنةُ معلومةٌ من سياقها فلا تُزاحم. */
export const fmtDayMonth = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = parts(d);
  return `${p.day} ${MONTHS[p.month - 1]}`;
};

/** شهرٌ وسنةٌ بلا يوم — اسمُ الدورة الانتخابيّة («أغسطس 2026»)، فاليومُ لا يميّز دورةً عن دورة. */
export const fmtMonthYear = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = parts(d);
  return `${MONTHS[p.month - 1]} ${p.year}`;
};

/**
 * موعدٌ بساعته — حيث الدقيقة تفرق (بابٌ يُغلق عندها).
 *
 * والساعةُ **اثنتا عشرةَ بصباحٍ ومساء** (قرار المالك): «11:59 م» لا «23:59» — هكذا يقرأ
 * الناسُ الوقتَ عندنا. والحسابُ هنا لا بـ`hour12` من `Intl`، إذ يُخرج «PM» أو «م» بحسب
 * اللغة المطلوبة، والصيغةُ يجب أن تكون واحدةً لا تتبدّل بلغة التنسيق.
 *
 * **وهي الطابعُ الوحيد** منذ ٢٠٢٦-٠٨-٢٥: كانت بجانبها `fmtDateAndTime` بأربعٍ وعشرين
 * («٢١ أغسطس ٢٠٢٦، ٠٢:٠٦») بحجّة أنّ السطر الإداريَّ أضيق، فصار للحظةِ الواحدة صيغتان
 * تختلفان بحسب الشاشة التي وقعت فيها. أمر المالك بصيغةٍ واحدةٍ بصباحٍ ومساء، فأُعدمت
 * الأخرى وورثت هذه مواضعَها الأربعة.
 */
export const fmtStamp = (iso: string | null | undefined): string => {
  const day = fmtDate(iso);
  if (!day) return "";
  const p = parts(new Date(iso as string));
  const h24 = Number(p.hour);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  // «صباحًا» و«مساءً» كاملتين لا «ص» و«م» (المالك ٢٠٢٦-١١-١٥: صيغةٌ واحدةٌ في الموقع كلّه، والمختصرُ لمحاور الرسوم وحدها)
  return `${day} الساعة ${h12}:${p.minute} ${h24 < 12 ? "صباحًا" : "مساءً"}`;
};

/* ══ حقلُ `datetime-local` : ما يكتبه المشرف ساعةُ النادي لا ساعةُ جهازه ═════════ */

/** إزاحةُ المنطقة عن UTC عند لحظةٍ بعينها (بالمللي ثانية). */
function offsetMs(at: Date): number {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: CLUB_TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(at);
  const g = (t: string) => Number(f.find((p) => p.type === t)?.value ?? 0);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second")) - at.getTime();
}

/** ISO → قيمةُ الحقل بساعة النادي (لتعبئة موعدٍ قائم). */
export const toClubInput = (iso: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = parts(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${p.hour}:${p.minute}`;
};

/**
 * قيمةُ الحقل → ISO، والمكتوبُ **ساعةُ الرياض** مهما كانت ساعةُ الجهاز: يُحسب أوّلًا
 * كأنّه UTC ثمّ تُطرح إزاحةُ المنطقة، وتُعاد الكرّة مرّةً لأنّ الإزاحة قد تختلف عند
 * الحدّ (الرياض بلا توقيتٍ صيفيّ، والحسابُ يبقى صحيحًا لو تغيّرت المنطقة يومًا).
 */
export const fromClubInput = (local: string): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local || "");
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as unknown as number[];
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const first = offsetMs(new Date(guess));
  let ts = guess - first;
  const second = offsetMs(new Date(ts));
  if (second !== first) ts = guess - second;
  return new Date(ts).toISOString();
};

/* ══ «منذ متى» : زمنٌ نسبيٌّ لقارئٍ يريد الفارق لا التاريخ ══════════════════════ */

/**
 * «الآن» · «منذ ٤ دقائق» · «منذ ساعتين» · «منذ ٣ أيّام» — ثمّ يستسلم للتاريخ الكامل بعد أسبوع.
 *
 * **ويُحسَب على الخادم مرّةً ويُمرَّر نصًّا** (كسائر ما في `data.ts`): لو حُسب في المتصفّح
 * لاختلف عمّا رسمه الخادمُ لحظةَ الترطيب، والفرقُ ثانيةٌ واحدةٌ تكفي ليصير «الآن» «منذ دقيقة».
 * فهو صادقٌ عند الرسم، ويشيخ إلى أن تُحدَّث الصفحة — وذلك مقبولٌ في سطرٍ يقول «آخر نشاط».
 *
 * والصيغةُ عربيّةٌ بمثنّاها وجمعِ قلّتها: «دقيقتان» لا «٢ دقائق»، و«٣ أيّام» لا «٣ يوم».
 */
const UNITS: [seconds: number, one: string, two: string, few: string, many: string][] = [
  [60, "دقيقة", "دقيقتين", "دقائق", "دقيقة"],
  [3600, "ساعة", "ساعتين", "ساعات", "ساعة"],
  [86400, "يوم", "يومين", "أيّام", "يومًا"],
];

/**
 * مفتاحُ اليوم بتوقيت النادي (`YYYY-MM-DD`) — للتجميع لا للعرض.
 *
 * ولا يُشتقّ من `getDate()` ولا من `toISOString()`: الأوّل يقرأ ساعةَ الجهاز، والثاني يقرأ
 * غرينتش — فمحادثةٌ جرت الحاديةَ عشرة ليلًا بالرياض تُحسَب «أمس» على خادمٍ يعمل بـUTC.
 */
export const clubDayKey = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = parts(d);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
};

/**
 * كم يومًا بين مفتاحَي يومٍ (بتوقيت النادي). يُحسَب بالظهيرة لا بمنتصف الليل، فلا يُزحزحه
 * تبديلُ التوقيت الصيفيّ في مناطقَ أخرى إن قُرئ مفتاحٌ قادمٌ منها.
 */
export const daysBetweenKeys = (a: string, b: string): number => {
  const at = Date.parse(`${a}T12:00:00Z`);
  const bt = Date.parse(`${b}T12:00:00Z`);
  if (Number.isNaN(at) || Number.isNaN(bt)) return 0;
  return Math.round((bt - at) / 86400000);
};

export const fmtSince = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";

  const secs = Math.floor((Date.now() - then.getTime()) / 1000);
  if (secs < 0 || secs < 60) return "الآن";
  // ما جاوز الأسبوعَ لا يُقاس بالأيّام: «منذ ٤١ يومًا» أثقلُ على القارئ من «١٦ يناير ٢٠٢٦»
  if (secs >= 604800) return fmtDate(iso);

  // أكبرُ وحدةٍ تُعطي عددًا ≥ ١ — تُقرأ من الأعلى فتقع على «يوم» قبل «ساعة» قبل «دقيقة»
  for (let i = UNITS.length - 1; i >= 0; i--) {
    const [size, one, two, few, many] = UNITS[i];
    const n = Math.floor(secs / size);
    if (n < 1) continue;
    if (n === 1) return `منذ ${one}`;
    if (n === 2) return `منذ ${two}`;
    return n <= 10 ? `منذ ${n} ${few}` : `منذ ${n} ${many}`;
  }
  return "الآن";
};

/**
 * ساعةُ النادي الآن (٠..٢٣) بتوقيت الرياض : **للاختيار لا للعرض**.
 *
 * وُضعت ٢٠٢٦-٠٨-٢٠ لتحيّة ديبو (صباحٌ أم مساء)، وهي من هذا الملفّ لا من `getHours()`
 * للسبب نفسِه الذي أعدم `lib/date.ts`: خادمُ النشر يعمل بغرينتش، فتحيّةُ العاشرة مساءً
 * بالرياض تُقال «صباح الخير» لأنّ الساعةَ هناك السابعة.
 *
 * **وكونُها من مصدرٍ واحدٍ يجعلها آمنةً عند الترطيب**: الخادمُ والمتصفّح يقرآن المنطقةَ
 * نفسَها، فلا يختلف رسمُهما.
 */
/**
 * **يومُ الأسبوع بتوقيت النادي** — ٠ للأحد إلى ٦ للسبت.
 *
 * ولمَ لا يُقرأ من `getDay()`: تلك ساعةُ الجهاز، ومسحةٌ وقعت الأحدَ الثانيةَ عشرةَ ونصفًا
 * ليلًا بالرياض تُقرأ سبتًا في غرينتش (درسُ `lib/date.ts` المُعدَم). فيُقرأ من المفتاح
 * اليوميّ نفسِه الذي تُبنى منه الأيّام، وهو محسوبٌ بمنطقة النادي.
 */
/**
 * **ساعةٌ باثنتي عشرةَ بصباحٍ ومساء** (قرارُ المالك، وهو حكمُ `fmtStamp` نفسُه): «11 ص»
 * و«7 م» لا «11:00» و«19:00». تأخذ رقمَ الساعة ٠..٢٣ لا طابعًا، فتُستعمل في محاور الرسوم.
 * و`pad` للمحاور الضيّقة: «11ص» بلا مسافةٍ حين يزدحم أربعةٌ وعشرون عمودًا.
 */
export const hour12 = (h: number, pad = true): string => {
  const n = ((h % 24) + 24) % 24;
  const twelve = n % 12 === 0 ? 12 : n % 12;
  return `${twelve}${pad ? " " : ""}${n < 12 ? "ص" : "م"}`;
};

/**
 * **الساعةُ بكلمتها كاملةً**: «٩ مساءً» لا «٩ م» (المالك ٢٠٢٦-٠٩-٠٥).
 *
 * والفرقُ موضعيٌّ لا ذوقيّ: المختصرُ لمحورٍ فيه أربعةٌ وعشرون عمودًا لا يسع كلمة، والكاملُ
 * لكرتٍ يقف الرقمُ فيه وحدَه فيُقرأ كما يُنطَق.
 */
export const hour12Long = (h: number): string => {
  const n = ((h % 24) + 24) % 24;
  const twelve = n % 12 === 0 ? 12 : n % 12;
  return `${twelve} ${n < 12 ? "صباحًا" : "مساءً"}`;
};

/**
 * **ساعةُ الجدار الواحدة** («10 ص»، «4:30 م») من عمود `time` أو حقل الوقت — طرفا `fmtTimeRange` نفسُهما، وخرجت منه ٢٠٢٦-١١-١٥ لموعدٍ
 * بلا نهاية («الساعة 7 م» في صفحة الفعاليّة) فلا يُعاد كتابتُها في كلّ شاشة. والفاسدُ فارغ.
 */
/** الساعةُ والدقيقةُ بلا كلمتها («10»، «4:30») ونصفُ اليوم وحده — قطعتا `fmtWallClock` و`fmtTimeRange` */
const wallParts = (t: string | null | undefined): { n: string; am: boolean } | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? "");
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  const h = Number(m[1]);
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return { n: m[2] === "00" ? `${twelve}` : `${twelve}:${m[2]}`, am: h < 12 };
};
const half = (am: boolean) => (am ? "صباحًا" : "مساءً");

/** «7 مساءً»، «9:05 صباحًا» — بالكلمة كاملةً (المالك ٢٠٢٦-١١-١٥: «صباحًا ومساءً بدل ص وم»، صيغةٌ واحدةٌ في الموقع كلّه) */
export const fmtWallClock = (t: string | null | undefined): string => {
  const p = wallParts(t);
  return p ? `${p.n} ${half(p.am)}` : "";
};

/**
 * **مدى الساعة اليوميّ**: «من 4 م إلى 8 م» من عمودَي `time` («16:00:00») أو من قيمتَي حقل الوقت
 * («16:00»). وُضع ٢٠٢٦-٠٩-٣٠ حين صارت مدّةُ الفرصة التطوّعيّة ساعةً تُختار من كذا إلى كذا بعد أن
 * كانت نصًّا حرًّا («أربع ساعاتٍ يوميًّا») يكتبه كلُّ مشرفٍ بصيغته.
 *
 * والساعةُ بحكم `hour12` نفسِه (اثنتا عشرةَ بصباحٍ ومساء): الساعةُ وحدها حين تكون الدقيقةُ صفرًا
 * («4 م» لا «4:00 م»)، والدقيقةُ بخانتين حين تفرق («4:30 م»). ولا يمرّ بـ`Date` لسبب
 * `fmtDateOnly` نفسِه: ساعةُ الجدار بلا يومٍ لا منطقةَ لها، فتُشطَر نصًّا ولا تُزاح ثلاثَ ساعات.
 * ونصفُ المدى فارغٌ كلُّه: قيدُ القاعدة يمنع طرفًا بلا طرف، فلا يُرسَم «من 4 م» معلّقًا.
 */
export const fmtTimeRange = (from: string | null | undefined, to: string | null | undefined): string => {
  const a = wallParts(from);
  const b = wallParts(to);
  if (!a || !b) return "";
  // نصفُ اليوم الواحد يُقال مرّةً: «من 10 إلى 11 صباحًا» لا «من 10 صباحًا إلى 11 صباحًا»
  return a.am === b.am ? `من ${a.n} إلى ${b.n} ${half(b.am)}` : `من ${a.n} ${half(a.am)} إلى ${b.n} ${half(b.am)}`;
};

export const clubWeekday = (iso?: string | null): number => {
  const key = clubDayKey(iso ?? new Date().toISOString());
  const t = Date.parse(`${key}T12:00:00Z`);
  return Number.isNaN(t) ? 0 : new Date(t).getUTCDay();
};

export const clubHour = (iso?: string | null): number => {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return 12;
  // «٢٤» تخرج من بعض إصدارات ICU عند منتصف الليل (hourCycle h24)، فتُردّ إلى صفرها.
  return Number(parts(d).hour) % 24;
};

/**
 * **موعدُ اليوم الواحد**: «من 10 ص إلى 11 ص»، أو «الساعة 7 م» لموعدٍ بلا نهاية، أو فارغٌ إن فسد البدء. مصدرٌ واحدٌ لوقت الفعاليّة
 * (٢٠٢٦-١١-١٥): كان «10:00–11:00» بأربعٍ وعشرين ساعة في صفحتها العامّة وفي غرفة الفعاليّات، خلافَ قرار المالك (اثنتا عشرةَ بصباحٍ ومساء).
 */
export const fmtClockSpan = (from: string | null | undefined, to: string | null | undefined): string => {
  if (to) return fmtTimeRange(from, to);
  const c = fmtWallClock(from);
  return c ? `الساعة ${c}` : "";
};

