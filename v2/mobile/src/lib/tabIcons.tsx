import type { ComponentType } from "react";
import {
  BookOpen, Buildings, Cake, CalendarBlank, Certificate, ChartBar, ChartLineUp, ChartPolar, Checks,
  ClipboardText, ClockCounterClockwise, EnvelopeSimpleOpen, Exam, FileText, GameController, Gear, Globe,
  HandHeart, HandWaving, Handshake, HourglassMedium, House, IdentificationBadge, ImagesSquare, Key,
  ListChecks, Megaphone, MicrophoneStage, MoonStars, Newspaper, PaperPlaneTilt, PenNib, Prohibit, QrCode,
  Question, Ranking, Robot, Scales, Scroll, SealCheck, ShieldWarning, SlidersHorizontal, SquaresFour,
  Stack, Ticket, TreeStructure, UserCheck, UserCircle, UserGear, UsersFour, UsersThree, type IconProps,
} from "phosphor-react-native";

/**
 * **أيقوناتُ اللوحة** — الموقعُ يرسل اسمَ الأيقونة كما هو في خريطته (`ICONS` في
 * `apps/web/src/app/dashboard/_shell/icons.tsx`)، وهنا مقابلُه **حرفًا** من Phosphor، العائلةِ نفسِها التي
 * يرسم بها الموقع (بوزن duotone كما في الموقع كلِّه): فأبوابُ الشريط وبنودُ ورقة «الكلّ» في التطبيق هي
 * رموزُ البوّابة نفسُها، لا رموزٌ قريبةٌ منها (2026-12-08). وما لم يُعرف يأخذ رمزَ البوّابة، فلا يظهر
 * بابٌ بلا أيقونة يومَ تُضاف غرفةٌ جديدة. أيُّ تغييرٍ في `icons.tsx` يُنقل إلى هنا.
 */
const MAP: Record<string, ComponentType<IconProps>> = {
  portal: SquaresFour, all: SquaresFour,
  me: IdentificationBadge, profile: UserCircle, settings: SlidersHorizontal, users: UsersThree,
  clip: ClipboardText, doc: FileText, cal: CalendarBlank, globe: Globe, gear: Gear, chart: ChartLineUp,
  vote: Scales, book: BookOpen, images: ImagesSquare, stats: ChartBar, handshake: Handshake, faq: Question,
  active: UserCheck, pending: HourglassMedium, suspended: Prohibit,
  cake: Cake, tree: TreeStructure, assign: UserGear, supervise: UsersFour, unit: Buildings, dept: SquaresFour, key: Key,
  tasks: ListChecks, mic: MicrophoneStage, news: Newspaper, warn: ShieldWarning, certificate: Certificate, qr: QrCode,
  inbox: EnvelopeSimpleOpen, deebo: Robot,
  candidacy: PenNib, myruns: ClockCounterClockwise, ballot: Checks,
  announce: Megaphone, friends: HandWaving,
  home: House, ticket: Ticket, regs: Scroll, irfan: HandHeart, games: GameController, statement: SealCheck,
  mail: PaperPlaneTilt, rate: Exam, verdict: ChartPolar, evaluation: Ranking, vision: MoonStars, visions: Stack,
};

export function tabIcon(key: string): ComponentType<IconProps> {
  return MAP[key] ?? SquaresFour;
}
