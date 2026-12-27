import { notFound } from "next/navigation";
import { getFaqs } from "../../data";
import { FaqForm } from "../../FaqForm";
import { getWebsiteManager } from "@/lib/website/authz";
import { WebsiteDenied } from "../../../_guard";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import { AdRoomError } from "@/app/_ad/states";

// عنوانُ التبويب اسمُ الغرفة (محمد ٢٠٢٦-١١-٠٣)، وكانت «بوّابة أدِيب» وحدها (٢٠٢٦-١١-٢٠)
export const metadata = { title: "تحرير السؤال، بوّابة أدِيب" };

export default async function EditFaqPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ desk?: string }> }) {
  const denied = await denyUnless("/dashboard/website/faq");
  if (denied) return denied;

  if (!(await getWebsiteManager("faq"))) return <WebsiteDenied section="الأسئلة الشائعة" />;

  const { id } = await params;
  const { faqs, error } = await getFaqs();
  const faq = faqs.find((f) => f.id === id);

  // **بالقطعة لا بالتنبيه القديم** (٢٠٢٦-١١-١٧): لوحُ الغرفة، ورمزُ السحابة المنقطعة، و«إعادة المحاولة» و«أبلغ الدعم الفني»
  if (error) return <AdRoomError title="تحرير السؤال" navPath="/dashboard/website/faq" what="السؤال" message={error} />;
  if (!faq) notFound();

  return <FaqForm faq={faq} others={faqs.filter((f) => f.onDesk && f.id !== id).length} desk={(await searchParams).desk === "1"} />;
}
