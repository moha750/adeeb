"use server";

import { clubDayKey } from "@/lib/dates";
import { arCount, AR_VOLUNTEER } from "@/lib/arabicCount";
import type { ExportSpec } from "@/lib/volunteersExport";
import { buildVolunteersFile } from "@/lib/volunteersFile";
import type { ExportResult } from "@/app/dashboard/volunteering/volunteers/export";
import { LAB_COMMITTEES, LAB_ROWS } from "./fixtures";

/**
 * مختبرُ التصدير (لا يُرفع): **الطريقُ نفسُه إلى الملفّ** (`buildVolunteersFile`) من المتطوّعين الوهميّين، بلا جلسةٍ ولا قراءةٍ ولا
 * تسجيل. ويُردّ في الإنتاج.
 */
export async function exportLab(spec: ExportSpec): Promise<ExportResult> {
  if (process.env.NODE_ENV === "production") return { ok: false, message: "المختبرُ لا يعمل في الإنتاج." };
  const file = buildVolunteersFile(LAB_ROWS, LAB_COMMITTEES, spec, clubDayKey(new Date().toISOString()));
  if (!file.ok) return file;
  return { ok: true, message: `جُهّز الملفّ (معاينة): ${arCount(file.count, AR_VOLUNTEER)}.`, file: { name: file.name, type: file.type, data: file.bytes.toString("base64") } };
}
