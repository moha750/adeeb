import { getStats } from "../data";
import { StatForm } from "../StatForm";
import { getWebsiteManager } from "@/lib/website/authz";
import { WebsiteDenied } from "../../_guard";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import { AdRoomError } from "@/app/_ad/states";

// عنوانُ التبويب اسمُ الغرفة (محمد ٢٠٢٦-١١-٠٣)، وكانت «بوّابة أدِيب» وحدها (٢٠٢٦-١١-٢٠)
export const metadata = { title: "إحصائية جديدة، بوّابة أدِيب" };

export default async function NewStatPage() {
  const denied = await denyUnless("/dashboard/website/achievements");
  if (denied) return denied;

  if (!(await getWebsiteManager("achievements"))) return <WebsiteDenied section="الإحصاءات" />;

  // القائمةُ كلُّها: منها يُعرف هل تتّسع الرئيسيّة، وأيُّ الطابعين يأخذ الرقم
  const { items, error } = await getStats();
  if (error) return <AdRoomError title="إحصائية جديدة" navPath="/dashboard/website/achievements" what="الإحصاءات" message={error} />;
  return <StatForm all={items} />;
}
