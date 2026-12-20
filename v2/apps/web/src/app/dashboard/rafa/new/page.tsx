import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import { RafaFormRoom } from "@/app/_ad/rooms/RafaFormRoom";

/**
 * **شارك بصورتك** — نموذجُ رفة في صفحته (قرار محمد ٢٠٢٦-١٢-٠٦): الشروطُ أوّلًا ثمّ الصورةُ ثمّ الوصف، وبعد الإرسال يعود إلى الغرفة.
 * وإليه يأخذ تذكيرُ الخميس (`rafa.call`). قفلُه قفلُ الغرفة (`/dashboard/rafa`: كلُّ صاحب حساب).
 * والمعاينةُ على جهاز التطوير وحده: `?demo=1` (لا يُرفع شيء، والإرسالُ يعود إلى الغرفة في معاينتها)، و`&cap=1` صاحبُ حسابٍ بلغ حدَّ
 * اليوم (`RAFA_DAILY_MAX`): اختيارُ الصورة يقول رسالتَه كما يقولها `requestRafaUpload`.
 */
export const metadata = { title: "شارك بصورتك، رفة، بوّابة أدِيب" };

export default async function RafaNewPage({ searchParams }: { searchParams: Promise<{ demo?: string; cap?: string }> }) {
  const denied = await denyUnless("/dashboard/rafa");
  if (denied) return denied;
  const sp = await searchParams;
  const demo = process.env.NODE_ENV !== "production" && sp.demo === "1";
  const me = await getCurrentAdmin();
  return <RafaFormRoom name={me?.fullName ?? ""} demo={demo} demoCap={demo && sp.cap === "1"} />;
}
