"use client";

/**
 * **الملفُّ الشخصيّ في البوّابة** (محمد ٢٠٢٦-١٢-٠٤، «أعد بناءه من جديد»: هدمٌ كامل للنافذة القديمة `ProfileBody`). صفحةٌ على قالب «السجلّ
 * المفرد» (`_ad/record.tsx`): رأسُها تذكرةُ الشخص مفتوحة، والأقسامُ تحتها بقطع «حسابي». يفتحها من يتابع الشخص لا الشخصُ نفسُه:
 * - **الموارد البشريّة**: أنشطٌ هو؟ أيصله الإشعار؟ أعليه إنذارات؟ كيف يسلّم مهامّه؟
 * - **قائدُ اللجنة**: يتواصل مع عضوه ويعرف ما سلّم.
 * - **الرئيسان**: الصورةُ كلُّها.
 *
 * **وترتيبُها من أسئلتهم:** الرأسُ يجيب أوّلَها بنظرة (مقعدُه، ومتى انضمّ، و**آخرُ نشاط**)، وأرقامُه ما يُسأل عنه أوّلًا (الحضور، والمهامّ،
 * والإنذارات؛ والشهاداتُ سطورٌ في «العمل» لا رقمٌ في الرأس، انظر `figures`)، و«التواصل» في رأس العمود الضيّق وأوّلَ الأقسام في الجوّال (الجوّالُ والبريد ووصولُ الإشعار). ثمّ العمودُ العريض
 * بترتيب الحاجة: «العمل» (ما يُحاسَب عليه)، ثمّ «المسيرة» (مقاعدُه الآن وقبلُ)، ثمّ الفعاليّات والتطوّع والترشّحات والأوسمة والنشاطُ في
 * الموقع، و«السجلّ» آخرًا لأنّه أطولُها ويكبر مع الأيّام. والضيّقُ لما لا يتغيّر إلّا نادرًا: الدراسةُ والحسابات — **وفي الجوّال تنزلان آخرَ
 * الغرفة** (`asideEnd`، المراجعة المستقلّة ٢٠٢٦-١٢-٠٤): «التواصل» أوّلًا ثمّ «العمل»، لا الكلّيّةُ والتخصّصُ قبل ما يُحاسَب عليه.
 *
 * وكلُّ قسمٍ لا يحقّ للقارئ لا يصل أصلًا (`_profile/data.ts`)، فيغيب بلا أثر؛ وما يحقّ له وهو فارغٌ لا يُملأ بأصفار — **ولا يصير
 * تنبيهًا وحده** (المدير السابع ٢٠٢٦-١٢-٠٤): كان العضوُ الجديد يُفتح على ثمانية تنبيهاتٍ متتالية، تنبيهٌ لكلّ قسمٍ فارغ («لم يحجز في
 * فعاليّة بعد»، «لم ينل وسامًا بعد»…)، وهو «جدارُ التنبيهات» و«الصفحةُ الباهتة» اللذان رفضهما محمد. **فالقاعدة:**
 * - القسمُ الفارغُ الذي فراغُه «لا شيء بعد» فقط **يغيب، ويُذكر اسمُه في تنبيهٍ واحدٍ آخرَ العمود العريض** («أقسامٌ لا شيء فيها بعد»:
 *   الفعاليّات، والتطوّع…) — فيُعرف أنّ القارئ يراها وأنّها فارغة، بسطرٍ واحدٍ لا بثمانية.
 * - والقسمُ الذي يقول فراغَه غيرُه **يغيب بلا ذكر**: «المسيرة» الفارغة يقولها سطرُ المقعد في الرأس («بلا مقعد»، «كان …»).
 * - وما **تعذّرت قراءتُه** ليس فراغًا: حقيقةٌ أخرى، فيبقى تنبيهَه («تعذّرت قراءة الأوسمة الآن»).
 * - و«العمل» لا يدخل القاعدة: هو ما يُحاسَب عليه، فسطورُه تقول فراغَها في مكانها («لم تُسند إليه مهامّ بعد»).
 */
import { useState, type ReactNode } from "react";
import {
  AddressBook, Armchair, BellRinging, BellSlash, Briefcase, Buildings, CalendarCheck, CalendarPlus, CalendarX, Certificate, ChartLineUp,
  ChatCenteredText, ChatCircle, ClockCounterClockwise, Copy, Envelope, GameController, Globe, GraduationCap, Handshake, Hash, Heart,
  IdentificationCard, ListChecks, Medal, Megaphone, Path, Phone, Pulse, ShareNetwork, ShieldWarning, SignIn, Ticket, Tray, UserCheck, UserCircle, UserMinus,
} from "@phosphor-icons/react";
import { ArrowCounterClockwise, ArrowRight, ArrowSquareOut, CaretDown, CheckCircle, XCircle } from "@/app/_components/glyphs";
import { DropdownMenu } from "@/app/dashboard/_components/DropdownMenu";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { SOCIAL_ICON } from "@/app/dashboard/_components/socialIcons";
import { useMemberDialogs } from "@/app/dashboard/members/MemberDialogs";
import type { MemberProfile, ProfileEvent } from "@/app/dashboard/members/_profile/data";
import { SOCIAL_KEYS, socialLabel, socialLabelOf, socialUrl } from "@/lib/membershipFields";
import { pushLine } from "@/lib/push/devices";
import { standingName } from "@/lib/standing";
import { copyText } from "@/lib/clipboard";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { RecordTicket } from "../record";
import { AdCols, AdLine, AdSection } from "../account";
import { AdLog, type AdLogEvent } from "../log";
import { AdActs, AdBadge, AdButton, AdConfirm, AdNote, AdRoom, PlateCrumb, cutOf, type AdFigure, type AdMeta, type AdOp, type AdTone } from "../primitives";
import { useRoomCrumb } from "../crumb";
import type { RoomMeta } from "./meta";
import { fmtDayFull, fmtNum, relTime } from "../format";
import { clubDayKey, daysBetweenKeys } from "@/lib/dates";
import { BADGE_FEMININE, BADGE_ICON, memberOps } from "./memberVocab";
import { CandidacyBanModal } from "./CandidacyBanModal";
import type { MemberRow } from "@/app/dashboard/members/data";

const AR_BOOKING: ArForms = ["حجزٌ واحد", "حجزان", "حجوزات", "حجزًا"];
const AR_EVENT: ArForms = ["فعاليّةٌ واحدة", "فعاليّتان", "فعاليّات", "فعاليّةً"];
const AR_WARNING: ArForms = ["إنذارٌ واحد", "إنذاران", "إنذارات", "إنذارًا"];
const AR_TAKE: ArForms = ["مشاركةٌ واحدة", "مشاركتان", "مشاركات", "مشاركةً"];
const AR_ROUND: ArForms = ["جولةٌ واحدة", "جولتان", "جولات", "جولةً"];
const AR_LIKE: ArForms = ["إعجابٌ واحد", "إعجابان", "إعجابات", "إعجابًا"];
const AR_COMMENT: ArForms = ["تعليقٌ واحد", "تعليقان", "تعليقات", "تعليقًا"];
const AR_HAPPENED: ArForms = ["حدثٌ واحد", "حدثان", "أحداث", "حدثًا"];
/** المهمّةُ في موضعها من الجملة: مفعولًا («سلّم مهمّتين»)، ومجرورًا («معذور في مهمّتين»، «موعد مهمّتين») */
const AR_TASK_OBJ: ArForms = ["مهمّةً واحدة", "مهمّتين", "مهامّ", "مهمّةً"];
const AR_TASK_GEN: ArForms = ["مهمّةٍ واحدة", "مهمّتين", "مهامّ", "مهمّةً"];

/** المعدودُ برقمه مفصولَ الآلاف كأرقام الصفحة (`fmtNum`): «1,250 حجزًا» لا «1250 حجزًا» */
const cnt = (n: number, f: ArForms) => arCount(n, f).replace(String(n), fmtNum(n));

/** ما يبقى من الأفعال حين يكون الحسابُ في طور الحذف: التواصلُ معه، وسببُ إنهاء عضويّته لمن خرج — وما سواهما يعمل على حسابٍ يزول */
const LEAVING_OPS = new Set(["wa", "reason"]);

const WEEK = 7 * 86_400_000;

/**
 * **لونٌ مشبعٌ واحدٌ في السطح الواحد** (DESIGN §١ب؛ المدير السابع ٢٠٢٦-١٢-٠٤): كان قسمُ «العمل» يجمع في سطحٍ واحدٍ الأخضرَ («لا إنذارات
 * عليه») والكهرمانيَّ (مهامُّ فاتته) والأحمرَ (شهادةٌ مسحوبة، أو إنذارٌ قبل الحدّ)، ورأسُ العضو السابق الأحمرَ («انتهت عضويّته») بجانب
 * الكهرمانيّ («لم يدخل حسابه بعد»). فالسطحُ (القسمُ، أو سطورُ الرأس) **يلبس أشدَّ ما فيه وحدَه** — الخطرُ ثمّ التحذيرُ ثمّ النجاح — وما دونه
 * يُقال بحبر الورقة: الكلمةُ تحمل معناها («لم يسلّم مهمّتين»، «لا إنذارات عليه») ولا يحتاج كلُّ سطرٍ لونًا. والخافتُ ليس لونًا فيبقى.
 */
type Sat = "ok" | "warn" | "bad";
const leadOf = (tones: (string | undefined)[]): Sat | undefined =>
  tones.includes("bad") ? "bad" : tones.includes("warn") ? "warn" : tones.includes("ok") ? "ok" : undefined;
const keep = <T extends string>(t: T | undefined, lead: Sat | undefined): T | undefined => (t === "muted" || t === lead ? t : undefined);
/** «الفعاليّات، والتطوّع، والترشّحات»: العطفُ بالواو بعد الفاصلة العربيّة */
const andList = (xs: string[]) => xs.map((x, i) => (i ? `و${x}` : x)).join("، ");

/** رمزُ الواقعة ونغمتُها بنوعها: الهدمُ `bad`، وما يغيّر حالَه `warn`، والعودةُ والإلغاءُ `ok` */
const EVENT_LOOK: Record<ProfileEvent["kind"], { icon: ReactNode; tone?: AdTone }> = {
  seat: { icon: <Armchair /> },
  acting: { icon: <Armchair /> },
  seat_end: { icon: <Armchair />, tone: "neutral" },
  join: { icon: <CalendarPlus />, tone: "ok" },
  back: { icon: <ArrowCounterClockwise />, tone: "ok" },
  leave: { icon: <CalendarX />, tone: "bad" },
  warn: { icon: <ShieldWarning />, tone: "warn" },
  unwarn: { icon: <CheckCircle />, tone: "ok" },
  cert: { icon: <Certificate /> },
  uncert: { icon: <XCircle />, tone: "bad" },
  record: { icon: <IdentificationCard /> },
  volunteer: { icon: <Handshake /> },
};

export function MemberProfileRoom({ profile: p, room, viewerId, canBan, serverNow }: {
  profile: MemberProfile;
  /** الغرفةُ التي فُتح منها: إليها يعود زرُّ العودة */
  room: { navPath: string; title: string };
  viewerId: string;
  canBan: boolean;
  serverNow: number;
}) {
  const toast = useToast();
  const m = p.row;
  const female = m.gender === "female";
  const g = (male: string, fem: string) => (female ? fem : male);
  const former = m.status === "suspended";
  const { openEdit, openEnd, openMove, openReason, openRestore, openWarning, openCertify, dialogs } =
    useMemberDialogs({ moveTargets: p.moveTargets, warningLimit: p.warningLimit, confirm: AdConfirm });
  const [banFor, setBanFor] = useState<MemberRow | null>(null);

  const copy = (text: string, done: string) => async () => {
    try { await copyText(text); toast.success(done); } catch { toast.error("تعذّر النسخ"); }
  };
  /*
   * **يومُ النشاط لا ساعتُه** (٢٠٢٦-١٢-٢٢): الجلسةُ تُجدَّد كلَّ ساعةٍ تقريبًا فلا تُصدَّق دقيقتُها («منذ 50 دقيقة» لمن هو في الموقع الآن)،
   * والسؤالُ «أنشطٌ هو؟» يجيبه اليوم: «نشط اليوم»، «نشط أمس»، ثمّ «آخر نشاط قبل 5 أيّام»، ثمّ تاريخُه كاملًا.
   */
  const activeLine = (iso: string) => {
    const days = daysBetweenKeys(clubDayKey(iso), clubDayKey(new Date(serverNow).toISOString()));
    if (days <= 0) return g("نشط اليوم", "نشطت اليوم");
    if (days === 1) return g("نشط أمس", "نشطت أمس");
    return `آخر نشاط ${serverNow - +new Date(iso) < WEEK ? relTime(iso, serverNow) : `في ${fmtDayFull(iso)}`}`;
  };

  /* ── الأفعال: «التواصل» ثمّ «تعديل البيانات» ظاهران، والبقيّةُ «المزيد» بشروط الكشف نفسِها (`memberOps`) ── */
  const all = memberOps(m, {
    open: { openEdit, openEnd, openMove, openReason, openRestore, openWarning, openCertify },
    contact: !former, moveTargets: p.moveTargets, canBan, viewerId, onBan: setBanFor,
  });
  const ops = p.leaving ? all.filter((o) => LEAVING_OPS.has(o.key)) : all;
  const lead = [ops.find((o) => o.key === "wa"), ops.find((o) => o.key === "edit")].filter((o): o is AdOp => !!o);
  const list = [...lead, ...ops.filter((o) => o.key !== "wa" && o.key !== "edit")];
  /*
   * **الخطِرُ لا يكون فعلًا ظاهرًا** (قاعدةُ أفعال السجلّ: الأساسيُّ ظاهر، والبقيّةُ «المزيد»، والخطِرُ آخرُها بالأحمر). كان من لا فعلَ آمنًا
   * ثانيًا له (عضوٌ بلا جوّال، والقارئُ يُنهي ولا يعدّل) يرى «نقل إلى المتطوّعين» و«إنهاء العضوية» زرّين أحمرين متجاورين. فالأساسيُّ أوّلُ
   * آمن، والثاني الآمنُ الذي يليه صندوقًا، وما بقي «المزيد»؛ وإن لم يبقَ إلّا الخطِر فـ«المزيد» وحده. والخطِرُ الوحيدُ يظهر باسمه صندوقًا
   * أحمر كما في كلّ سجلّ (`AdActs`: «قائمةٌ ببندٍ واحدٍ لا تُفتح»، محمد ٢٠٢٦-١١-٠١).
   */
  const safe = list.filter((o) => !o.danger);
  const danger = list.filter((o) => o.danger);
  const [first, second, ...restSafe] = safe;
  const rest = [...restSafe, ...danger];
  const menu = (items: AdOp[]) =>
    items.length === 1 ? (
      <AdButton variant={items[0].danger ? "danger" : "soft"} size="sm" icon={items[0].icon} onClick={items[0].onClick!}>{items[0].label}</AdButton>
    ) : items.length > 1 ? (
      <DropdownMenu ariaLabel="أفعالٌ أخرى" triggerClassName="ad-btn ad-btn-soft ad-btn-sm ad-more" trigger={<><CaretDown aria-hidden />المزيد</>}
        groups={[
          ...(items.some((o) => !o.danger) ? [{ items: items.filter((o) => !o.danger).map((o) => ({ label: o.label, icon: o.icon, onSelect: o.onClick! })) }] : []),
          ...(items.some((o) => o.danger) ? [{ danger: true, items: items.filter((o) => o.danger).map((o) => ({ label: o.label, icon: o.icon, danger: true, onSelect: o.onClick! })) }] : []),
        ]} />
    ) : null;
  const acts = first ? (
    <>
      <AdButton variant="fill" size="sm" icon={first.icon} onClick={first.onClick!}>{first.label}</AdButton>
      {second ? <AdActs inRow primary={{ label: second.label, icon: second.icon, onClick: second.onClick! }} ops={rest} /> : menu(rest)}
    </>
  ) : danger.length ? menu(danger) : undefined;

  /* ── الرأس: تذكرةُ الشخص ── */
  const seatsNow = p.seats.filter((s) => s.now);
  const rawInfo: AdMeta[] = [
    ...(seatsNow.length
      ? seatsNow.map((s) => ({ icon: <Armchair />, text: s.frozen ? `${s.line}، ${g("موقوف", "موقوفة")} أثناء التكليف` : s.line }))
      : [{ icon: <Armchair />, text: former && m.lastPosition ? `${g("كان", "كانت")} ${m.lastPosition}` : "بلا مقعد", tone: "muted" as const }]),
    ...(m.joined ? [{ icon: <CalendarPlus />, text: `${g("انضمّ", "انضمّت")} في ${m.joined}` }] : []),
    ...(former ? [{ icon: <CalendarX />, text: m.endDate ? `انتهت ${g("عضويّته", "عضويّتها")} في ${m.endDate}` : `${g("عضويّته", "عضويّتها")} منتهية`, tone: "bad" as const }] : []),
    // الحسابُ في طور الحذف: سطرٌ من سطور التذكرة بنغمة التحذير، فيُفهم لماذا غابت الأفعال
    ...(p.leaving ? [{
      icon: <UserMinus />, tone: "warn" as const,
      text: p.leaving.deletedAt
        ? `حُذف ${g("حسابه", "حسابها")} في ${fmtDayFull(p.leaving.deletedAt)}`
        : `${g("طلب", "طلبت")} حذف ${g("حسابه", "حسابها")}${p.leaving.requestedAt ? ` في ${fmtDayFull(p.leaving.requestedAt)}` : ""}`,
    }] : []),
    // ما لم يُقرأ لا يُقال: فشلُ القراءة يُغيّب السطر، لا يدّعي «لم يدخل». والنشاطُ لا تسجيلُ الدخول: من بقي داخلًا أسبوعين كان يُقال عنه
    // «آخر دخول قبل أسبوعين» وهو يتصفّح الآن
    ...(!p.lastActive ? [] : p.lastActive.at
      ? [{ icon: <Pulse />, text: activeLine(p.lastActive.at) }]
      : [{ icon: <SignIn />, text: g("لم يدخل حسابه بعد", "لم تدخل حسابها بعد"), tone: "warn" as const }]),
  ];
  // سطورُ الرأس سطحٌ واحد: «انتهت عضويّته» حمراءُ وحدها، و«لم يدخل حسابه» بجانبها بحبر الورقة (مساعدُ النغمة الواحدة أعلاه)
  const headLead = leadOf(rawInfo.map((i) => i.tone));
  const info: AdMeta[] = rawInfo.map((i) => ({ ...i, tone: keep(i.tone, headLead) }));
  /*
   * **صفُّ الأرقام كلُّه بشرائطه** (المدير السابع ٢٠٢٦-١٢-٠٤): كانت «الشهادات» رقمًا عاريًا بجانب «الإنذارات» بشريطها، فاختلف الصفُّ على
   * نفسه. والشريطُ لا يُخترع لها: لا مقامَ للشهادات (ليست «من» شيء)، وشريطٌ ممتلئٌ دائمًا كذبٌ بصريّ. فالرأسُ لما له مقام — الحضورُ من
   * فعاليّاتٍ مضت، والمهامُّ من مهامَّ حلّ موعدُها، والإنذاراتُ من حدّها — والشهاداتُ سطورُها في «العمل» بأسمائها وتواريخها، وهي أنفعُ من عددها.
   * **وما لا مقامَ له بعد يغيب** (٢٠٢٦-١٢-٢٢): كان «0 / 0» بشريطٍ فارغٍ يأخذ مكانَ رقمٍ ولا يقول شيئًا، والقسمُ تحته يقول الفراغ بكلمته.
   */
  const figures: AdFigure[] = [
    // الحضورُ من فعاليّاتٍ مضت، والمهامُّ من مهامَّ حلّ موعدُها: ما لم يحن بعد ليس غيابًا ولا تقصيرًا
    ...(p.events?.past ? [{ icon: <UserCheck />, label: "الحضور", value: `${fmtNum(p.events.attended)} / ${fmtNum(p.events.past)}`, of: { now: p.events.attended, max: p.events.past } }] : []),
    ...(p.tasks?.due ? [{ icon: <ListChecks />, label: "المهامّ", value: `${fmtNum(p.tasks.delivered)} / ${fmtNum(p.tasks.due)}`, of: { now: p.tasks.delivered, max: p.tasks.due } }] : []),
    ...(p.warnings ? [{ icon: <ShieldWarning />, label: "الإنذارات", value: `${fmtNum(p.warnings.activeCount)} / ${fmtNum(p.warnings.limit)}`, of: { now: p.warnings.activeCount, max: p.warnings.limit } }] : []),
  ];
  const back = { label: `العودة إلى ${room.title}`, href: former && room.navPath === "/dashboard/members/active" ? `${room.navPath}?tab=former` : room.navPath };

  /* ── التواصل ── */
  const contactLead = leadOf([m.phone ? undefined : "warn", p.push ? (p.push.length ? "ok" : "warn") : undefined]);
  const contactSec = (
    <AdSection icon={<AddressBook />} title="التواصل">
      {m.phone
        ? <AdLine icon={<Phone />} k="الجوّال" v={m.phone} ltr act={{ icon: <Copy />, text: "نسخ", label: "نسخ الجوّال" }} onClick={copy(m.phone, "نُسخ الجوّال.")} />
        : <AdLine icon={<Phone />} k="الجوّال" v="لم يُضف بعد" tone={keep("warn", contactLead)} />}
      <AdLine icon={<Envelope />} k="البريد" v={m.email} ltr act={{ icon: <Copy />, text: "نسخ", label: "نسخ البريد" }} onClick={copy(m.email, "نُسخ البريد.")} />
      {p.push ? (
        <AdLine icon={p.push.length ? <BellRinging /> : <BellSlash />} k="الإشعارات" v={pushLine(p.push)} tone={keep(p.push.length ? "ok" : "warn", contactLead)} />
      ) : null}
    </AdSection>
  );

  /* ── الدراسة ── */
  const study = [
    m.degree ? <AdLine key="d" icon={<GraduationCap />} k="الدرجة" v={m.degree} /> : null,
    m.college ? <AdLine key="c" icon={<Buildings />} k="الكلّيّة" v={m.college} /> : null,
    m.major ? <AdLine key="m" icon={<GraduationCap />} k="التخصّص" v={m.major} /> : null,
    m.recordNo ? <AdLine key="r" icon={<Hash />} k="الرقم الأكاديميّ" v={m.recordNo} ltr act={{ icon: <Copy />, text: "نسخ", label: "نسخ الرقم الأكاديميّ" }} onClick={copy(m.recordNo, "نُسخ الرقم الأكاديميّ.")} /> : null,
  ].filter(Boolean);
  const studySec = study.length ? <AdSection icon={<GraduationCap />} title="الدراسة">{study}</AdSection> : null;

  /* ── الحسابات: كلٌّ يفتح منصّته ── */
  const socials = SOCIAL_KEYS.flatMap((k) => {
    const h = m[k];
    return h ? [<AdLine key={k} icon={SOCIAL_ICON[k]} k={socialLabelOf(k)} v={socialLabel(k, h)} ltr href={socialUrl(k, h)} external
      act={{ icon: <ArrowSquareOut />, text: "فتح", label: `فتح ${socialLabelOf(k)}` }} />] : [];
  });
  const socialSec = socials.length ? <AdSection icon={<ShareNetwork />} title="الحسابات">{socials}</AdSection> : null;

  /* ── العمل: المهامّ والإنذاراتُ والشهاداتُ والتقييم، كلٌّ لمن يحقّ له ── */
  // نغمةُ كلّ سطرٍ قبل رسمه، ثمّ يلبس القسمُ أشدَّها وحدَها: إنذارٌ قبل الحدّ أحمرُ و«لم يسلّم» بجانبه بحبر الورقة
  const taskTone = p.tasks && p.tasks.total && (p.tasks.missed || p.tasks.overdue || p.tasks.late) ? "warn" as const : undefined;
  const warnTone = !p.warnings ? undefined : !p.warnings.activeCount ? "ok" as const : p.warnings.activeCount >= p.warnings.limit - 1 ? "bad" as const : "warn" as const;
  const evalTone = p.evaluation && p.evaluation !== "none" ? p.evaluation.tone : undefined;
  const workLead = leadOf([taskTone, warnTone, evalTone, p.certificates?.some((c) => c.revoked) ? "bad" : undefined]);
  const work = [
    p.tasks ? (() => {
      const t = p.tasks;
      if (!t.total) return <AdLine key="t" icon={<ListChecks />} k="المهامّ" v={g("لم تُسند إليه مهامّ بعد", "لم تُسند إليها مهامّ بعد")} tone="muted" />;
      // كلُّ حالٍ جملتُها: ما فاته، وما تأخّر الآن (ما زال ينتظره)، وما سلّمه بعد موعده (انتهى)، وعذرُه، وما لم يحلّ موعدُه
      const sub = [
        t.missed ? `لم ${g("يسلّم", "تسلّم")} ${cnt(t.missed, AR_TASK_OBJ)}` : "",
        t.overdue ? `${g("متأخّر", "متأخّرة")} الآن في ${cnt(t.overdue, AR_TASK_GEN)}` : "",
        t.late ? `${g("سلّم", "سلّمت")} ${cnt(t.late, AR_TASK_OBJ)} بعد الموعد` : "",
        t.excused ? `${g("معذور", "معذورة")} في ${cnt(t.excused, AR_TASK_GEN)}` : "",
        t.upcoming ? `لم يحلّ موعد ${cnt(t.upcoming, AR_TASK_GEN)}` : "",
      ].filter(Boolean).join("، ");
      return (
        <AdLine key="t" icon={<ListChecks />} k="المهامّ"
          v={t.due ? `${g("سلّم", "سلّمت")} ${fmtNum(t.delivered)} من ${fmtNum(t.due)}` : g("لم يحلّ موعد مهامّه بعد", "لم يحلّ موعد مهامّها بعد")}
          sub={sub || undefined} tone={keep(taskTone, workLead)} toneAt="sub" />
      );
    })() : null,
    p.warnings ? (
      <AdLine key="w" icon={<ShieldWarning />} k="الإنذارات"
        v={p.warnings.activeCount ? `${cnt(p.warnings.activeCount, AR_WARNING)} من ${fmtNum(p.warnings.limit)}` : g("لا إنذارات عليه", "لا إنذارات عليها")}
        tone={keep(warnTone, workLead)} />
    ) : null,
    ...(p.warnings?.active ?? []).map((w) => (
      <AdLine key={w.id} icon={<ShieldWarning />} k={`${fmtDayFull(w.at)}، ${w.category}`} v={w.reason} read sub={w.by ? `بقرار ${w.by}` : undefined} />
    )),
    ...(p.certificates
      ? p.certificates.length
        ? p.certificates.map((c) => (
            <AdLine key={c.id} icon={<Certificate />} k={`${c.kind === "exp" ? "شهادة خبرة" : "شهادة مشاركة"}، ${fmtDayFull(c.at)}`} v={c.title}
              sub={c.revoked ? "مسحوبة" : undefined} tone={keep(c.revoked ? "bad" : undefined, workLead)} toneAt="sub" />
          ))
        : [<AdLine key="nc" icon={<Certificate />} k="الشهادات" v={g("لم تصدر له شهادة بعد", "لم تصدر لها شهادة بعد")} tone="muted" />]
      : []),
    p.evaluation === "none" ? (
      <AdLine key="e" icon={<ChartLineUp />} k="التقييم الشهري" v={g("لم يُقيَّم بعد", "لم تُقيَّم بعد")} tone="muted" />
    ) : p.evaluation ? (
      <AdLine key="e" icon={<ChartLineUp />} k={`تقييم ${p.evaluation.month}`} v={p.evaluation.pct ?? "بلا نتيجة"}
        sub={p.evaluation.verdict ?? (p.evaluation.acting ? "للتطوير، بلا حكم" : undefined)}
        tone={keep(evalTone, workLead)} toneAt="sub" />
    ) : null,
  ].filter(Boolean);

  /* ── المسيرة: مقاعدُه الآن ثمّ ما قبلها ── */
  const journey = p.seats.map((s) => (
    <AdLine key={s.key} icon={<Armchair />} v={s.line}
      k={s.now ? (s.since ? `منذ ${fmtDayFull(s.since)}` : "الآن") : s.since && s.until ? `من ${fmtDayFull(s.since)} إلى ${fmtDayFull(s.until)}` : s.until ? `حتى ${fmtDayFull(s.until)}` : "سابقًا"}
      sub={s.frozen ? `${g("موقوف", "موقوفة")} أثناء التكليف` : undefined} tone={s.now ? undefined : "muted"} />
  ));

  /* ── الفعاليّات ── */
  const attendedText = (n: number) => n === 1 ? `${g("حضر", "حضرت")} فعاليّةً واحدة` : n === 2 ? `${g("حضر", "حضرت")} فعاليّتين` : `${g("حضر", "حضرت")} ${cnt(n, AR_EVENT)}`;
  // الحضورُ من فعاليّاتٍ مضت لا من كلّ حجز، وما لم يُقم بعد سطرُه وحده
  const eventsSec = !p.events ? null : p.events.booked ? (
    <AdSection icon={<Ticket />} title="الفعاليّات">
      <AdLine icon={<Ticket />} k="الحجوزات" v={cnt(p.events.booked, AR_BOOKING)} />
      {p.events.past ? (
        <AdLine icon={<UserCheck />} k="الحضور" v={p.events.attended ? `${attendedText(p.events.attended)} من ${fmtNum(p.events.past)}` : g("لم يحضر بعد", "لم تحضر بعد")}
          tone={p.events.attended ? undefined : "muted"} />
      ) : null}
      {p.events.upcoming ? <AdLine icon={<CalendarPlus />} k="لم تُقم بعد" v={cnt(p.events.upcoming, AR_EVENT)} /> : null}
      {p.events.lastAt ? <AdLine icon={<CalendarCheck />} k="آخر حضور" v={p.events.lastName ?? "فعاليّة"} sub={fmtDayFull(p.events.lastAt)} /> : null}
    </AdSection>
  ) : null;

  /* ── التطوّع: الفرصُ التي قُبل فيها ── */
  const ATT: Record<string, { text: string; tone?: "ok" | "warn" }> = {
    attended: { text: g("حضر", "حضرت"), tone: "ok" },
    absent: { text: g("غاب", "غابت"), tone: "warn" },
  };
  const range = (a: string | null, b: string | null) => (a && b && a !== b ? `من ${fmtDayFull(a)} إلى ${fmtDayFull(b)}` : a ? fmtDayFull(a) : "فرصة مرنة");
  const volLead = leadOf((p.volunteering ?? []).map((v) => ATT[v.attendance ?? ""]?.tone));
  const volSec = !p.volunteering?.length ? null : (
    <AdSection icon={<Handshake />} title="التطوّع">
      {p.volunteering.map((v) => (
        <AdLine key={v.id} icon={<Handshake />} k={range(v.from, v.to)} v={v.title}
          sub={ATT[v.attendance ?? ""]?.text ?? g("قُبل فيها", "قُبلت فيها")} tone={keep(ATT[v.attendance ?? ""]?.tone, volLead)} toneAt="sub" />
      ))}
    </AdSection>
  );

  /* ── الترشّحات ونتائجُها ── */
  const candLead = leadOf((p.candidacies ?? []).map((c) => c.tone));
  const candSec = !p.candidacies?.length ? null : (
    <AdSection icon={<Megaphone />} title="الترشّحات">
      {p.candidacies.map((c) => (
        <AdLine key={c.id} icon={<Megaphone />} k={c.at ? `${g("ترشّح", "ترشّحت")} في ${fmtDayFull(c.at)}` : undefined} v={c.position} sub={c.result} tone={keep(c.tone, candLead)} toneAt="sub" />
      ))}
    </AdSection>
  );

  /* ── الأوسمة والصفحة العلنيّة ── */
  // الأوسمةُ التي لم تُقرأ (`null`) تقول ذلك، ولا تُقال «لم ينل وسامًا» على ما لم يُقرأ
  const badgeLines = (p.badges ?? []).map((b) => (
    <AdLine key={b.key} icon={BADGE_ICON[b.icon] ?? <Medal />} k={`منذ ${fmtDayFull(b.at)}`} v={female ? BADGE_FEMININE[b.key] ?? b.name : b.name} />
  ));
  const badgesTitle = "الأوسمة والصفحة العلنيّة";
  const badgesSec = badgeLines.length || p.publicPage ? (
    <AdSection icon={<Medal />} title={badgesTitle}>
      {p.publicPage ? (
        <AdLine icon={<Globe />} k={g("صفحته العلنيّة", "صفحتها العلنيّة")} v={p.publicPage.label} ltr href={p.publicPage.href} external
          act={{ icon: <ArrowSquareOut />, text: "فتح", label: "فتح الصفحة العلنيّة" }} />
      ) : null}
      {badgeLines}
      {p.badges ? null : <AdLine icon={<Medal />} k="الأوسمة" v="تعذّرت قراءتها الآن" tone="muted" />}
    </AdSection>
  ) : p.badges ? null : <AdNote tone="info" icon={<Medal />} label={badgesTitle} title="تعذّرت قراءة الأوسمة الآن" />;

  /* ── النشاط في الموقع (لا الصفحاتُ التي زارها) ── */
  const s = p.site;
  const siteSec = !s ? null : s.surveys + s.osool + s.darb + s.likes + s.comments ? (
    <AdSection icon={<ChartLineUp />} title="النشاط في الموقع">
      <AdLine icon={<ListChecks />} k="الاستبيانات" v={s.surveys ? cnt(s.surveys, AR_TAKE) : "لا مشاركات"} tone={s.surveys ? undefined : "muted"} />
      {s.osool ? <AdLine icon={<GameController />} k="مدارس الأصول" v={cnt(s.osool, AR_ROUND)} /> : null}
      {s.darb ? <AdLine icon={<GameController />} k="دربك خضر" v={cnt(s.darb, AR_ROUND)} /> : null}
      {!s.osool && !s.darb ? <AdLine icon={<GameController />} k="الألعاب" v={g("لم يلعب بعد", "لم تلعب بعد")} tone="muted" /> : null}
      <AdLine icon={<Heart />} k="الإعجابات" v={s.likes ? cnt(s.likes, AR_LIKE) : "لا إعجابات"} tone={s.likes ? undefined : "muted"} />
      <AdLine icon={<ChatCircle />} k="التعليقات" v={s.comments ? cnt(s.comments, AR_COMMENT) : "لا تعليقات"} tone={s.comments ? undefined : "muted"} />
    </AdSection>
  ) : null;

  /* ── ما لا شيء فيه بعد: تنبيهٌ واحد (قاعدةُ الفراغ في رأس الملفّ) — بترتيب ظهور الأقسام، والجانبُ آخرًا ── */
  const quiet = [
    p.events && !p.events.booked ? "الفعاليّات" : "",
    p.volunteering && !p.volunteering.length ? "التطوّع" : "",
    p.candidacies && !p.candidacies.length ? "الترشّحات" : "",
    p.badges && !p.badges.length && !p.publicPage ? "الأوسمة" : "",
    s && !(s.surveys + s.osool + s.darb + s.likes + s.comments) ? "النشاط في الموقع" : "",
    p.log.length ? "" : "السجلّ",
    study.length ? "" : "الدراسة",
    socials.length ? "" : "الحسابات",
  ].filter(Boolean);
  const quietNote = quiet.length
    ? <AdNote tone="info" icon={<Tray />} label={quiet.length === 1 ? "قسمٌ لا شيء فيه بعد" : "أقسامٌ لا شيء فيها بعد"} title={andList(quiet)} />
    : null;

  /* ── السجلّ ── */
  const event = (e: ProfileEvent): AdLogEvent => ({
    ...EVENT_LOOK[e.kind],
    title: e.text,
    meta: [
      // الفاعلُ المجهول «غير مسجّل» لا «النظام»: لا واقعةَ آليّةً في هذا السجلّ إلّا انتهاءُ المقعد (بلا فاعلٍ أصلًا)، وما سواها فعلُ إنسانٍ
      // لم يُحفظ اسمُه (مقاعدُ زمن V1، أو حسابٌ حُذف)
      ...(e.self || e.kind === "seat_end" ? [] : [e.by ? { icon: <UserCircle />, text: `بيد ${e.by}` } : { icon: <UserCircle />, text: "الفاعل غير مسجّل", tone: "muted" as const }]),
      ...(e.note ? [{ icon: <ChatCenteredText />, text: e.note }] : []),
    ],
  });

  return (
    <AdRoom label={m.name}>
      <div className="ad-room-head">
        <RecordTicket
          title={m.name}
          seed={m.id}
          face={{ name: m.name, src: m.avatar, gender: m.gender }}
          back={back}
          chips={<>
            <AdBadge icon={<UserCircle />}>{standingName(p.standing, m.gender)}</AdBadge>
            {m.id === viewerId ? <AdBadge>أنت</AdBadge> : null}
          </>}
          acts={acts}
          info={info}
          figures={figures}
        />
      </div>
      {/* **العمودان يتقاربان طولًا، والسجلُّ تحتهما بعرض الغرفة** (٢٠٢٦-١٢-٢٢): كان السجلُّ في العمود العريض وهو أطولُ ما في الصفحة ويكبر
          مع الأيّام، فيبقى تحت العمود الضيّق فراغٌ بطوله. والنشاطُ في الموقع سطورٌ قصيرةٌ من جنس «الحسابات» فمكانُه الضيّق */}
      <AdCols top aside={contactSec} asideEnd={studySec || socialSec || siteSec ? <>{studySec}{socialSec}{siteSec}</> : undefined}>
        {work.length ? <AdSection icon={<Briefcase />} title="العمل">{work}</AdSection> : null}
        {journey.length ? <AdSection icon={<Path />} title="المسيرة في أدِيب">{journey}</AdSection> : null}
        {eventsSec}
        {volSec}
        {candSec}
        {badgesSec}
        {quietNote}
      </AdCols>
      {p.log.length
        ? <AdLog title="السجلّ" icon={<ClockCounterClockwise />} items={p.log} at={(e) => e.at} idOf={(e) => e.id} event={event} noun={AR_HAPPENED} now={serverNow} />
        : null}
      {dialogs}
      {banFor ? <CandidacyBanModal key={banFor.id} member={banFor} onClose={() => setBanFor(null)} /> : null}
    </AdRoom>
  );
}

/**
 * **تحميلُ الملفّ: هيكلُ السجلّ المفرد لا هيكلُ القائمة** (المدير السابع ٢٠٢٦-١٢-٠٤). كان `loading.tsx` في الغرف الأربع يرسم
 * `AdRoomLoading`: لوحَ الغرفة ثمّ أدواتٍ وكروتًا تنبض، فيُفتح الملفُّ على شكل قائمةٍ تُحمَّل ثمّ يقفز إلى تذكرة. وقاعدةُ التحميل «هيكلُ
 * الغرفة نفسُها ينبض» (DESIGN §٢)، والغرفةُ هنا تذكرةُ شخص. فالهيكلُ هو التذكرةُ نفسُها بقطعها القائمة لا بقطعةٍ جديدة: الكعبُ بقماشه
 * وزرُّ العودة عليه حقيقيٌّ من أوّل لحظة (يُضغط قبل أن يصل الملفّ)، والوجهُ مربّعُه بتدرّجه، والورقةُ شاراتٌ واسمٌ وسطورٌ وأرقامٌ تنبض
 * (`ad-skel` كهيكل الكروت)، وتحتها «التواصل» — القسمُ الذي يحضر لكلّ قارئ — بسطوره الثلاثة. ولا مبدّلَ ولا أدوات: ليست في الصفحة.
 */
/** خطٌّ ينبض بعرضه (قطعةُ `AdRoomLoading` نفسُها، `ad-skel`) */
const Skel = ({ w }: { w?: "s" | "m" | "l" | "xl" }) => <i className="ad-skel" data-w={w} />;
export function MemberProfileLoading({ room }: { room: RoomMeta }) {
  const crumb = useRoomCrumb(room.navPath, room.title);
  // سطرٌ ينبض بهيئة `AdLine` نفسِها (مربّعُ الرمز ثمّ التسميةُ فوق القيمة)، فلا يتبدّل ارتفاعُ القسم حين تصل سطورُه
  const line = (icon: ReactNode, i: number) => (
    <li key={i} className="ad-line" aria-hidden><div className="ad-line-hit"><span className="ad-line-ic">{icon}</span><span className="ad-line-kv"><Skel w="s" /><Skel w="l" /></span></div></li>
  );
  return (
    <AdRoom label="الملفّ الشخصيّ">
      <div className="ad-room-head">
        <section className="ad-card-wrap ad-rtk" data-face-at="edge" aria-label="الملفّ الشخصيّ">
          <article className="ad-card">
            <div className="ad-card-stub" data-cut={cutOf(room.navPath)}>
              <div className="ad-rtk-stub">
                <div className="ad-rtk-nav">
                  <span className="ad-rtk-back"><AdButton variant="inverse-quiet" size="sm" icon={<ArrowRight />} href={room.navPath}>{`العودة إلى ${room.title}`}</AdButton></span>
                  <PlateCrumb crumb={crumb} />
                </div>
              </div>
            </div>
            <span className="ad-rtk-face" aria-hidden><span className="av av-xl" /></span>
            <div className="ad-card-main">
              <div className="ad-card-body ad-rtk-body ad-skel-body" aria-hidden>
                <div className="ad-rtk-top"><Skel w="s" /><Skel w="m" /></div>
                <div className="ad-rtk-title"><Skel w="l" /></div>
                <div className="ad-meta"><Skel w="m" /><Skel w="m" /><Skel w="s" /></div>
                <span className="ad-skel-figs"><Skel w="s" /><Skel w="s" /><Skel w="s" /></span>
              </div>
            </div>
          </article>
        </section>
      </div>
      <p className="ad-sr" role="status">جارٍ تحميل الملفّ الشخصيّ…</p>
      <AdCols top aside={<AdSection icon={<AddressBook />} title="التواصل">{[<Phone key="p" />, <Envelope key="e" />, <BellRinging key="b" />].map(line)}</AdSection>}>
        {/* القسمُ الأوّل في العمود العريض يختلف بالقارئ («العمل» لمن يحقّ له، وإلّا «المسيرة»)، فرأسُه ينبض بلا اسمٍ قد يتبدّل */}
        <section className="ad-sec" aria-hidden>
          <header className="ad-sec-head"><span className="ad-sec-ic" /><Skel w="m" /></header>
          <ul className="ad-lines">{[<ListChecks key="t" />, <ShieldWarning key="w" />, <Certificate key="c" />].map(line)}</ul>
        </section>
      </AdCols>
    </AdRoom>
  );
}
