"use server";
import { arCount, AR_VOLUNTEER } from "@/lib/arabicCount";
import { clubDayKey } from "@/lib/dates";
import type { ExportSpec } from "@/lib/volunteersExport";
import { buildVolunteersFile } from "@/lib/volunteersFile";
import type { ExportResult } from "@/app/dashboard/volunteering/volunteers/export";
import { COMMITTEES, ROWS } from "./data";

/** الملفُّ نفسُه بطريقه نفسِه، من بياناتٍ خياليّة وحدها: لا قاعدةَ ولا تسجيل */
export async function labExport(spec: ExportSpec): Promise<ExportResult> {
  const f = buildVolunteersFile(ROWS, COMMITTEES, spec, clubDayKey(new Date().toISOString()));
  if (!f.ok) return f;
  return { ok: true, message: `جُهّز الملفّ: ${arCount(f.count, AR_VOLUNTEER)}.`, file: { name: f.name, type: f.type, data: f.bytes.toString("base64") } };
}
