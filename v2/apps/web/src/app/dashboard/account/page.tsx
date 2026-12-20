import { IdentificationCard } from "@phosphor-icons/react/dist/ssr";
import { ICON_WEIGHT } from "@/lib/iconWeight";
import { denyUnless } from "../_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import { standingName } from "@/lib/standing";
import { fmtMonthYear } from "@/lib/dates";
import { getMyAccount } from "@/app/me/data";
import { MyData } from "@/app/me/MyData";
import { getMySettings } from "../settings/data";
import { getMyProfile } from "../profile/data";
import { getMyExit } from "@/lib/membershipExit";
import { MyAccountRoom } from "@/app/_ad/rooms/MyAccountRoom";
import { AccountRoom, AdSection } from "@/app/_ad/account";
import { AdNote } from "@/app/_ad/primitives";
import { mySignature } from "@/lib/signatures/actions";
import type { MySignatureState } from "@/app/_ad/rooms/MySignatureSection";
import type { MyNameState } from "@/app/_ad/rooms/MyNameLine";
import { getMyNameStyle } from "./data";

/**
 * **حسابي** — بابُ صاحب الحساب وما يمرّ منه: بياناتُه، ودخولُه، وأجهزتُه، وإشعاراتُه، وحذفُه.
 * لكلّ صاحب حساب. **وللعضو فيه ما كان «الملف الشخصي» و«الإعدادات»** (قرار المالك ٢٠٢٦-١٠-١٣):
 * هويّتُه وبياناتُه وحساباتُه، وبابُ خروجه. وصدرُ بوّابته يبقى «عضويتي» لا «الرئيسية».
 * على قالب «الحساب» (اعتمده محمد ٢٠٢٦-١١-٠٥): أقسامٌ بفهرسٍ يلازم الشاشة، وكرتُك بجانبها، وفي الجوّال كرتُك رأسُ الغرفة — والجلبُ
 * كما كان حرفًا، والغرفةُ القديمة (`_portal/AccountRoom`) باقيةٌ بلا استعمال حتى يقرّر المالكُ حذفها. ولوحُ الغرفة في الإطارين.
 */
export const metadata = { title: "حسابي، بوّابة أدِيب" };

/**
 * **توقيعي** لمن يوقّع خطاباتِ الإنذار (`_may_sign`)، أو لمن رفع توقيعًا ثمّ غادر مقعدَه فيزيله. **ولا يُعار في المعاينة** («معاينة كعضو»):
 * التوقيعُ خطُّ يد صاحبه، وأفعالُه بجلسته الحقيقيّة (`lib/signatures/actions.ts`)، فلا يُعرض قسمُ غيره باسمه.
 * والمعاينةُ على جهاز التطوير وحده، موسومةً في الصفحة: `?demo=sig` (بلا توقيع) و`&state=set` (بتوقيع).
 */
async function signatureState(viewing: boolean, demo: string | undefined, state: string | undefined): Promise<MySignatureState | undefined> {
  if (process.env.NODE_ENV !== "production" && demo === "sig") {
    return {
      maySign: true,
      demo: true,
      signature: state === "set" ? { url: "/_lab/sig-sample-1.svg", createdAt: new Date().toISOString() } : null,
    };
  }
  if (viewing) return undefined;
  const r = await mySignature();
  // قبل تطبيق قاعدة التواقيع تفشل القراءةُ فيغيب القسم
  if (!r.ok || (!r.maySign && !r.signature)) return undefined;
  return { maySign: r.maySign, signature: r.signature ? { url: r.signature.url, createdAt: r.signature.createdAt } : null };
}

/**
 * **اسمُك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): الاسمُ الكاملُ واختيارُ صاحبه لشكله (`MyNameLine`). ويغيب السطرُ لمن لا اسمَ له بعد.
 * والمعاينةُ على جهاز التطوير وحده، موسومةً في الصفحة: `?demo=name` باسمك الحقيقيّ، و`&case=glue` باسمٍ رباعيٍّ فيه «عبد» و«بن» و«آل».
 */
async function nameState(userId: string, full: string, demo: string | undefined, kase: string | undefined): Promise<MyNameState | undefined> {
  if (process.env.NODE_ENV !== "production" && demo === "name") {
    return { full: kase === "glue" ? "عبد الله بن سالم عبد العزيز آل ناصر" : full || "محمد إسماعيل المطر", style: null, demo: true };
  }
  if (!full.trim()) return undefined;
  return { full, style: await getMyNameStyle(userId) };
}

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ demo?: string; state?: string; case?: string }> }) {
  const denied = await denyUnless("/dashboard/account");
  if (denied) return denied;
  const me = (await getCurrentAdmin())!;
  const isMember = me.caps.includes("view_own_membership");
  const sp = await searchParams;

  const [account, { settings, error }, profileRes, exit, signature] = await Promise.all([
    getMyAccount(me.id),
    getMySettings(),
    isMember ? getMyProfile() : Promise.resolve(null),
    isMember ? getMyExit() : Promise.resolve(null),
    signatureState(!!me.viewAs, sp.demo, sp.state),
  ]);

  if (!account || !settings) {
    return (
      <AccountRoom navPath="/dashboard/account" title="حسابي">
        <AdNote tone="bad" title="تعذّر تحميل حسابك.">{error ?? "إعدادُ الخادم ناقص. أبلغ الإدارة."}</AdNote>
      </AccountRoom>
    );
  }
  // من دخل بالرمز ولم يُكمل بياناته قطُّ لا صفَّ له: يُنشئه أوّلًا بالنموذج القائم (حقولُه من قالب النموذج حين يُبنى)
  if (!account.hasProfile && !isMember) {
    return (
      <AccountRoom navPath="/dashboard/account" title="حسابي">
        <AdSection icon={<IdentificationCard weight={ICON_WEIGHT} />} title="أكمِل بياناتك" sub="بها نحجز مقعدك ونتواصل معك"
          media={<MyData me={account} />} />
      </AccountRoom>
    );
  }

  const volunteer = me.caps.includes("view_own_volunteering");
  const profile = profileRes?.profile ?? null;
  if (isMember && !profile) {
    return (
      <AccountRoom navPath="/dashboard/account" title="حسابي">
        <AdNote tone="bad" title="تعذّر جلب ملفّك.">{profileRes?.error ?? "إعدادُ الخادم ناقص. أبلغ الإدارة."}</AdNote>
      </AccountRoom>
    );
  }
  // العضوُ منذ انضمامه، وغيرُه منذ فتح حسابه
  const name = await nameState(me.id, (isMember ? profile?.name : account.fullName) ?? "", sp.demo, sp.case);
  const since = isMember
    ? (profile?.joined ? ` منذ ${profile.joined}` : "")
    : account.since ? ` منذ ${fmtMonthYear(account.since)}` : "";
  return (
    <MyAccountRoom account={account} avatar={me.avatarUrl ?? null} settings={settings}
      standing={`${standingName(isMember ? "member" : volunteer ? "volunteer" : "account", me.gender)}${since}`}
      member={isMember && profile && exit ? { profile, exit } : undefined} signature={signature} name={name} />
  );
}
