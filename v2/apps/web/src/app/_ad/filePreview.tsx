"use client";

/**
 * **معاينةُ الملفّ قبل تنزيله** (`AdFilePreview`، قطعةٌ جديدة، ٢٠٢٦-١٢-٢٢): نافذةُ التصدير كانت تعدّ ما سيخرج ولا تُريه، فلم يُفهم
 * «الأوراق» إلّا بعد فتح الملفّ (محمد). فهذه أوّلُ صفوفه كما ستنزل: لوحُه، ورأسُ أعمدته، وألسنةُ جداوله أسفلَه تُنقر فتُقلَّب — من
 * `XSheet` نفسِها التي يكتبها كاتبُ الملفّ (`lib/xlsx.ts`)، فلا تفترق المعاينةُ عمّا ينزل.
 * **وتبقى فاتحةً في الوضع الداكن**: الملفُّ ورقةٌ بيضاء في Excel أيًّا كان وضعُ الموقع، والمعاينةُ تصدُق.
 */
import { useState } from "react";
import { issueLine, type FileIssue } from "@/lib/fileIssue";
import type { XCell, XSheet } from "@/lib/xlsx";

const ROWS = 6;
const latin = (v: string) => !/[\u0600-\u06FF]/.test(v);
const text = (v: XCell | undefined): string =>
  v === null || v === undefined ? "" : typeof v === "object" ? ("day" in v ? v.day : v.stamp.replace("T", " ")) : String(v);

export function AdFilePreview({ sheets, issued, empty }: { sheets: XSheet[]; issued: FileIssue; empty: string }) {
  const [name, setName] = useState("");
  // بالاسم لا بالرقم: تغييرُ الاختيار يُسقط جداولَ ويزيد، فالمفتوحُ يبقى ما بقي اسمُه، وإلّا فالأوّل
  const at = sheets.find((s) => s.name === name) ?? sheets[0];
  if (!at) return <p className="ad-fp-empty">{empty}</p>;
  const rest = at.rows.length - ROWS;
  return (
    <div className="ad-fp">
      <div className="ad-fp-plate">
        {/* eslint-disable-next-line @next/next/no-img-element -- شعارٌ ثابتٌ صغير، كما هو في الملفّ */}
        <img src="/brand/logo-horizontal-white.svg" alt="" />
        <span>
          <b>{at.title}</b>
          {/* سطران هنا وسطرٌ في الملفّ: اللوحُ في النافذة ضيّقٌ فينكسر الاسمُ في وسطه */}
          {at.note ? <small>{at.note}</small> : null}
          <small>{issueLine(undefined, issued)}</small>
        </span>
      </div>
      <div className="ad-fp-scroll" tabIndex={0} role="region" aria-label={`معاينة ${at.title}`}>
        <table>
          <thead><tr>{at.columns.map((c, i) => <th key={i} scope="col">{c.title}</th>)}</tr></thead>
          <tbody>
            {at.rows.slice(0, ROWS).map((r, i) => (
              <tr key={i}>
                {at.columns.map((_, j) => {
                  const t = text(r[j]);
                  return <td key={j} data-num={typeof r[j] === "number" || undefined}>{t && latin(t) ? <bdi dir="ltr">{t}</bdi> : t}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rest > 0 ? <p className="ad-fp-rest">أوّل {ROWS} صفوف من {at.rows.length}</p> : null}
      {sheets.length > 1 ? (
        <div className="ad-fp-tabs" role="group" aria-label="جداول الملف">
          {sheets.map((s) => <button key={s.name} type="button" aria-pressed={s === at} onClick={() => setName(s.name)}>{s.name}</button>)}
        </div>
      ) : null}
    </div>
  );
}
