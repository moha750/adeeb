"use client";

import { useEffect, useState } from "react";
import { Flask } from "@phosphor-icons/react";
import { AdGroupTitle, AdNote } from "@/app/_ad/primitives";
import { renderReport } from "@/lib/reports/paper";
import type { ReportPaper } from "@/lib/reports/doc";

const BY = "بإعداد قائد لجنة التصوير خالد عبدالله العمر";
const BODY = [{ id: "b1", kind: "text" as const, text: "أقامت اللجنة ورشة إضاءة لأعضائها حضرها اثنا عشر عضوًا." }];

/** كلُّ حالةٍ يظهر فيها التاريخ: ما يُكتب على الغلاف، ويومُ الإرسال بجانب «بإعداد» */
const CASES: { name: string; note: string; doc: ReportPaper }[] = [
  { name: "الشهري", note: "يُفتح آليًّا يومَ 25، وعنوانُه فيه الشهر.",
    doc: { title: "التقرير الشهري لنوفمبر 2026", eyebrow: "التقرير الشهري", unit: "لجنة التصوير", period: "نوفمبر 2026", by: BY, date: "30 نوفمبر 2026", blocks: BODY } },
  { name: "الشهري بعنوانٍ غيّره كاتبه", note: "العنوانُ بلا شهر، فيبقى الشهرُ في سطر الوحدة.",
    doc: { title: "ما أنجزته لجنة التصوير", eyebrow: "التقرير الشهري", unit: "لجنة التصوير", period: "نوفمبر 2026", by: BY, date: "30 نوفمبر 2026", blocks: BODY } },
  { name: "آخر، واختار كاتبه شهرًا", note: "مطلوبًا كان أو بلا طلب.",
    doc: { title: "تقرير أنشطة اللجنة وحضورها", eyebrow: null, unit: "لجنة التصوير", period: "نوفمبر 2026", by: BY, date: "7 ديسمبر 2026", blocks: BODY } },
  { name: "آخر، بلا شهر", note: "مطلوبًا كان أو بلا طلب.",
    doc: { title: "تقرير ورشة الإضاءة", eyebrow: null, unit: "لجنة التصوير", period: null, by: BY, date: "5 ديسمبر 2026", blocks: BODY } },
  { name: "أحتفظ به لي", note: "يومُه يومُ حفظه في الأرشيف.",
    doc: { title: "ملاحظاتي على تغطية ليلة الشعر", eyebrow: null, unit: "لجنة التصوير", period: null, by: "بإعداد خالد عبدالله العمر", date: "3 ديسمبر 2026", blocks: BODY } },
  { name: "وأنت تكتب (المعاينة)", note: "يومُه اليوم، فهو يومُ إرساله إن أُرسل الآن.",
    doc: { title: "تقرير ورشة الإضاءة", eyebrow: null, unit: "لجنة التصوير", period: null, by: BY, date: "8 ديسمبر 2026", blocks: BODY } },
];

function Cover({ doc, old }: { doc: ReportPaper; old: boolean }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let url: string | null = null;
    let live = true;
    void renderReport(doc, { k: 0.4, oldCover: old }).then(([b]) => {
      if (!live || !b) return;
      url = URL.createObjectURL(b);
      setSrc(url);
    }).catch((e: unknown) => console.error("rlab", e));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [doc, old]);
  return (
    <figure className="ad-rlab-f">
      <figcaption className="ad-rlab-c">{old ? "الآن" : "المقترح"}</figcaption>
      {/* eslint-disable-next-line @next/next/no-img-element -- صفحةٌ مرسومةٌ في المتصفّح (blob) */}
      {src ? <img src={src} alt={old ? "الغلاف الآن" : "الغلاف المقترح"} className="ad-rlab-img" /> : <span className="ad-rlab-img" />}
    </figure>
  );
}

export function DatesLab() {
  return (
    <div className="ad-rlab">
      <AdNote tone="warn" icon={<Flask />} title="معاينة: التاريخ على غلاف كل تقرير">على جهاز التطوير وحده، تُحذف بعد القرار.</AdNote>
      {CASES.map((c) => (
        <section key={c.name} className="ad-rlab-case">
          <AdGroupTitle sub={c.note}>{c.name}</AdGroupTitle>
          <div className="ad-rlab-row">
            <Cover doc={c.doc} old />
            <Cover doc={c.doc} old={false} />
          </div>
        </section>
      ))}
    </div>
  );
}
