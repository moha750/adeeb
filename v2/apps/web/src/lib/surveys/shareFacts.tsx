"use client";

import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { IconContext } from "@phosphor-icons/react";
import { ICON_WEIGHT } from "@/lib/iconWeight";
import { facts } from "@/app/_ad/rooms/SurveyRoom";
import { fmtDayMonth } from "@/lib/dates";
import type { PublicQuestion, PublicSurvey } from "@/app/s/[code]/types";
import type { ShareFact } from "./shareCard";

/** رمزُ الحقيقة نصَّ SVG بوزن الموقع (`ICON_WEIGHT`) ولونِ حبر اللوح، ليُرسم في صورة الرابط */
function svgOf(icon: ReactNode): string {
  const ink = getComputedStyle(document.documentElement).getPropertyValue("--steel-50").trim();
  const svg = renderToStaticMarkup(<IconContext.Provider value={{ weight: ICON_WEIGHT, color: ink, size: 34, mirrored: false }}>{icon}</IconContext.Provider>);
  // صورةُ SVG لا تُحمَّل في <img> بلا فضاء أسمائها، وPhosphor لا يكتبه
  return svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
}

/**
 * **حقائقُ صورة الرابط حقائقُ الصفحة نفسُها** (`facts()`): عددُ الأسئلة، والمدّة، وموعدُ الإغلاق إن وُجد. وتسقط «إجابتك بلا اسم»:
 * تطمئن من بدأ يجيب، ولا تقول لمن يرى الرابطَ ما الاستبيان. وموعدُ الإغلاق يومُه وشهرُه وحدهما («يُغلق 20 ديسمبر»): ساعتُه وسنتُه
 * تطيلان السطرَ في بطاقةٍ صغيرة، ومن يفتح الرابطَ يراهما في الصفحة.
 */
export function shareFacts(survey: PublicSurvey, questions: PublicQuestion[]): ShareFact[] {
  return facts(survey, questions)
    .filter((f) => f.text !== "إجابتك بلا اسم")
    .map((f) => ({ icon: svgOf(f.icon), text: survey.endDate && f.text.startsWith("يُغلق") ? `يُغلق ${fmtDayMonth(survey.endDate)}` : f.text }));
}
