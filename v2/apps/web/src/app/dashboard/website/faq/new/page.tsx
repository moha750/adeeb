import { getFaqs } from "../data";
import { FaqForm } from "../FaqForm";
import { getWebsiteManager } from "@/lib/website/authz";
import { WebsiteDenied } from "../../_guard";
import { denyUnless } from "@/app/dashboard/_shell/guard";

// عنوانُ التبويب اسمُ الغرفة (محمد ٢٠٢٦-١١-٠٣)، وكانت «بوّابة أدِيب» وحدها (٢٠٢٦-١١-٢٠)
export const metadata = { title: "سؤال جديد، بوّابة أدِيب" };

export default async function NewFaqPage({ searchParams }: { searchParams: Promise<{ desk?: string }> }) {
  const denied = await denyUnless("/dashboard/website/faq");
  if (denied) return denied;

  if (!(await getWebsiteManager("faq"))) return <WebsiteDenied section="الأسئلة الشائعة" />;
  const { faqs } = await getFaqs();
  return <FaqForm others={faqs.filter((f) => f.onDesk).length} desk={(await searchParams).desk === "1"} />;
}
