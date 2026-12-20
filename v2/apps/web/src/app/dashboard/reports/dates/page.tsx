import { redirect } from "next/navigation";

/** مختبرٌ مؤقّت (٢٠٢٦-١٢-٠٨): يُعرض داخل صفحة التقرير بـ`lab=dates`، ويُحذف مجلّدُه بعد قرار محمد */
export default function ReportDatesLabPage() {
  redirect("/dashboard/reports/dr-u1?demo=1&as=ceo&lab=dates");
}
