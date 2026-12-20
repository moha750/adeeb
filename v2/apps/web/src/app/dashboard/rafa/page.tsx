import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import { getRafaMine } from "./data";
import { asDemoCase, demoRafaMine } from "./demo";
import { RafaRoom } from "@/app/_ad/rooms/RafaRoom";
import { AdRoomError } from "@/app/_ad/states";
import { RAFA_ROOM } from "@/app/_ad/rooms/rafa.meta";
import { requestNow } from "@/app/_ad/now";
import { roomMetadata } from "@/app/_ad/metadata";

/**
 * **رفة** — غرفةُ المشارك (المخزونُ المفتوح، قرار محمد ٢٠٢٦-١٢-٠٦): صورةُ هذا الأسبوع إن اختيرت، و«شارك بصورتك» دائمًا (صفحةُ
 * النموذج `/dashboard/rafa/new`)، ومشاركاتُه كلُّها بحالها، والطريقُ إلى «معرض رفة» (`/rafa`).
 *
 * قفلُ الباب `use_portal` (كلُّ صاحب حساب) في `lib/capabilities.ts`، و«من يشارك» حكمُه في القاعدة (`rafa_may_submit`).
 * والمعاينةُ على جهاز التطوير وحده (`demo.ts`)، موسومةً في الصفحة: `?demo=1` و`&case=empty|pool|chosen`.
 */
export const metadata = roomMetadata(RAFA_ROOM);

export default async function RafaPage({ searchParams }: { searchParams: Promise<{ demo?: string; case?: string }> }) {
  const denied = await denyUnless("/dashboard/rafa");
  if (denied) return denied;

  const now = await requestNow();
  const sp = await searchParams;
  const demo = process.env.NODE_ENV !== "production" && sp.demo === "1";
  // في المعاينة: اسمُ صاحب الجلسة وحده على صوره، ولا قراءةَ غيرُه
  const me = demo ? await getCurrentAdmin() : null;
  const kase = asDemoCase(sp.case);
  const data = demo
    ? demoRafaMine(now, { id: me?.id ?? "me", name: me?.fullName ?? "صاحب الحساب", nameStyle: null, avatar: null, gender: me?.gender ?? null }, kase)
    : await getRafaMine(now);
  if (data.error) return <AdRoomError {...RAFA_ROOM} message={data.error} />;

  return <RafaRoom key={demo ? `demo-${kase}` : "live"} data={data} demo={demo ? kase : undefined} />;
}
