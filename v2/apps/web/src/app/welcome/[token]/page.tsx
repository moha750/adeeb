import "@adeeb/design-system/ad.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { WelcomeData } from "@/lib/welcome/card";
import { getWelcome } from "./data";
import { DoorShell } from "@/app/_door/DoorShell";
import { WelcomeDoorBody } from "./WelcomeDoorBody";

/**
 * **«مبروك قبولك» برمزها** (`/welcome/<رمز>`، محمد ٢٠٢٦-١٢-١٠) — الرابطُ الذي ينسخه مشرفُ الموارد البشريّة بعد إهداء العضويّة أو يرسله
 * في واتساب. لا تُفهرَس.
 *
 * **بابٌ لا صفحة** (محمد ٢٠٢٦-١٢-١٣): لا يزورها إلّا صاحبُها، فهي من أبواب الحساب (`DoorShell`) بلا رأسٍ ولا تذييل.
 *
 * والرمزُ من `membership_welcomes` (يصنعه `grant_membership_to_volunteer`). **ومعاينتا التطوير** `demo` (لها) و`demo-m` (له)
 * ببياناتٍ وهميّة، ولا تعملان في الإنتاج.
 */
export const dynamic = "force-dynamic";

/** معايناتُ التطوير: القبولُ لها وله، ثمّ مناسباتُ «مسيرتي» كلُّها (محمد ٢٠٢٦-١٢-١٣) — تُبنى بجنس صاحبها */
const g = (f: boolean, m: string, w: string) => (f ? w : m);
const DEMO: Record<string, (f: boolean) => Omit<WelcomeData, "name" | "female">> = {
  demo: () => ({ committee: "لجنة التصوير", from: "إدارة الموارد البشرية", occasion: "join" as const, date: "10 ديسمبر 2026" }),
  "demo-m": () => ({ committee: "لجنة الإنتاج المرئي والمسموع", from: "إدارة الموارد البشرية", occasion: "join" as const, date: "10 ديسمبر 2026" }),
  "demo-deputy": (f) => ({
    committee: "لجنة الإنتاج", from: "إدارة الموارد البشرية", occasion: "seat" as const, date: "2 فبراير 2026",
    lead: "منصبك الجديد في أدِيب", seat: g(f, "نائب لجنة الإنتاج", "نائبة لجنة الإنتاج"),
    say: `${g(f, "صرت", "صرتِ")} ${g(f, "نائب", "نائبة")} لجنة الإنتاج.`,
  }),
  "demo-deputy-a": (f) => ({
    committee: "لجنة التأليف", from: "إدارة الموارد البشرية", occasion: "seat" as const, date: "1 سبتمبر 2026",
    lead: "منصبك الجديد في أدِيب", seat: g(f, "نائب لجنة التأليف", "نائبة لجنة التأليف"),
    say: `${g(f, "صرت", "صرتِ")} ${g(f, "نائب", "نائبة")} لجنة التأليف.`,
  }),
  "demo-acting": (f) => ({
    committee: "لجنة الإنتاج", from: "إدارة الموارد البشرية", occasion: "acting" as const, date: "15 أبريل 2026",
    lead: "تكليفك في نادي أدِيب", seat: g(f, "بمهامّ قائد لجنة الإنتاج", "بمهامّ قائدة لجنة الإنتاج"),
    say: `${g(f, "كُلّفت", "كُلّفتِ")} بمهامّ ${g(f, "قائد", "قائدة")} لجنة الإنتاج.`,
  }),
  "demo-win": (f) => ({
    committee: "لجنة التأليف", from: "إدارة الموارد البشرية", occasion: "win" as const, date: "1 يونيو 2026",
    lead: "فوزك بمقعدٍ في أدِيب", seat: g(f, "قائد لجنة التأليف", "قائدة لجنة التأليف"),
    say: `${g(f, "فزت", "فزتِ")} بمقعد ${g(f, "قائد", "قائدة")} لجنة التأليف.`,
  }),
  "demo-sup": (f) => ({
    committee: "الموارد البشريّة", from: "إدارة الموارد البشرية", occasion: "seat" as const, date: "20 سبتمبر 2026",
    lead: "منصبك الجديد في أدِيب", seat: g(f, "مشرف الموارد البشرية", "مشرفة الموارد البشرية"),
    say: `${g(f, "صرت", "صرتِ")} ${g(f, "مشرف", "مشرفة")} الموارد البشرية.`,
  }),
  "demo-coord": (f) => ({
    committee: "قسم الإعلام", from: "إدارة الموارد البشرية", occasion: "seat" as const, date: "1 نوفمبر 2026",
    lead: "منصبك الجديد في أدِيب", seat: g(f, "منسّق قسم الإعلام", "منسّقة قسم الإعلام"),
    say: `${g(f, "صرت", "صرتِ")} ${g(f, "منسّق", "منسّقة")} قسم الإعلام.`,
  }),
};
const DEMO_NAME: Record<string, [string, boolean]> = { "demo-m": ["عبدالرحمن صالح العمر", false] };

type SP = Promise<{ n?: string; c?: string; g?: string }>;

/** المعاينةُ تقبل الاسمَ واللجنةَ والجنسَ في الرابط (`?n=&c=&g=f`)، فتعرض نافذةُ الإهداء في مختبرها صفحةَ من أُهدي فعلًا */
async function find(token: string, q: { n?: string; c?: string; g?: string }): Promise<WelcomeData | null> {
  if (process.env.NODE_ENV === "production" || !DEMO[token]) return getWelcome(token);
  const [name, female] = q.n ? [q.n, q.g === "f"] : DEMO_NAME[token] ?? ["ريم عبدالله الخالدي", true];
  const base = DEMO[token](female);
  return { ...base, name, female, committee: q.c || base.committee };
}

export async function generateMetadata({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: SP }): Promise<Metadata> {
  const [{ token }, q] = await Promise.all([params, searchParams]);
  const w = await find(token, q);
  const title = w ? `${w.lead ? "مبروك" : "مبروك قبولك"} يا ${w.name.split(" ")[0]}` : "مبروك، نادي أدِيب";
  return { title: `${title}، نادي أدِيب`, robots: { index: false, follow: false } };
}

export default async function WelcomePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: SP }) {
  const [{ token }, q] = await Promise.all([params, searchParams]);
  const w = await find(token, q);
  if (!w) notFound();
  const first = w.name.trim().split(" ")[0];
  return (
    <DoorShell door="welcome" out={false} say={{ big: `مبروك يا ${first}`, small: w.say ?? `${w.female ? "صرتِ" : "صرت"} عضو أدِيب.` }}>
      <WelcomeDoorBody w={w} />
    </DoorShell>
  );
}
