/**
 * مفرداتُ «أدِيب بالأرقام»: مصادرُ الرقم، والمنصّات، وكيف يُكتب على الطابع. بلا إطارٍ، فيقرؤها الخادمُ والمتصفّح.
 * `StatSource` و`StampAt` مرآةُ قيود الجدول `achievements`، و`SystemSource` ما تعيده `club_numbers()`.
 * وإحصائيّةٌ جديدةٌ يحدّثها النظام تُضاف هنا وفي الهجرة معًا، لا من الواجهة (محمد ٢٠٢٦-١٢-٢٥).
 */
import { roundDown, type ClubNumber, type StampAt } from "@/app/_components/clubNumbers";

export const PLATFORM_KEYS = ["x", "instagram", "snapchat", "youtube", "tiktok", "linkedin"] as const;
export type PlatformKey = (typeof PLATFORM_KEYS)[number];
export type PlatformParts = Record<PlatformKey, number>;

/** ما يعدّه النظامُ في كلّ مصدر */
export const SYSTEM_COUNTS = {
  community: "كل من له حساب في أدِيب",
  members: "الأعضاء الحاليون والمتطوعون",
  attendance: "مرات الحضور المسجلة في الفعاليات",
} as const;
export type SystemSource = keyof typeof SYSTEM_COUNTS;
export type StatSource = "typed" | "platforms" | SystemSource;
export const isSystem = (s: StatSource): s is SystemSource => s in SYSTEM_COUNTS;

export const LABEL_MAX = 28;
/** سعةُ العمود `count_number` */
export const VALUE_MAX = 2_147_483_647;

export type Stat = {
  id: string;
  label: string;
  source: StatSource;
  value: number;
  /** مشاهداتُ كلّ منصّة، و`null` حين يُكتب المجموعُ رقمًا واحدًا */
  parts: PlatformParts | null;
  round: boolean;
  image: string | null;
  at: StampAt;
  on: boolean;
  /** متى كُتب الرقمُ آخرَ مرّة، ولا وقتَ لما يحسبه النظام */
  updated: string | null;
};

export const NO_PARTS: PlatformParts = { x: 0, instagram: 0, snapchat: 0, youtube: 0, tiktok: 0, linkedin: 0 };
export const sumParts = (p: PlatformParts) => PLATFORM_KEYS.reduce((n, k) => n + p[k], 0);

export const STAT_COLUMNS = "id, label, source, count_number, plus_flag, parts, image_url, image_at, is_visible, counted_at, created_at";
export type StatRecord = {
  id: string; label: string; source: StatSource; count_number: number; plus_flag: boolean | null; parts: Partial<PlatformParts> | null;
  image_url: string | null; image_at: StampAt; is_visible: boolean; counted_at: string | null; created_at: string | null;
};
export type SystemNumber = { source: SystemSource; n: number };

/** صفُّ القاعدة إحصائيّةً: ما يحسبه النظامُ قيمتُه من `club_numbers()` لا من العمود */
export function toStat(r: StatRecord, system: SystemNumber[]): Stat {
  const auto = isSystem(r.source);
  return {
    id: r.id,
    label: r.label,
    source: r.source,
    value: auto ? (system.find((x) => x.source === r.source)?.n ?? 0) : r.count_number,
    parts: r.parts ? { ...NO_PARTS, ...r.parts } : null,
    round: !auto && !!r.plus_flag,
    image: r.image_url,
    at: r.image_at,
    on: r.is_visible,
    updated: auto ? null : (r.counted_at ?? r.created_at),
  };
}

/** ما يُكتب على الطابع: المقرَّبُ معه «أكثر من» */
export const shownOf = (s: Pick<Stat, "value" | "round">) => ({ value: s.round ? roundDown(s.value) : s.value, over: s.round });
export const numberOf = (s: Stat): ClubNumber => ({ id: s.id, label: s.label, image: s.image, at: s.at, ...shownOf(s) });
