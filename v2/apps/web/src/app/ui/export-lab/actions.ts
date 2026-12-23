"use server";
import { arCount, AR_VOLUNTEER } from "@/lib/arabicCount";
import { clubDayKey } from "@/lib/dates";
import type { ExportSpec } from "@/lib/volunteersExport";
import { buildVolunteersFile } from "@/lib/volunteersFile";
import type { ExportResult } from "@/app/dashboard/volunteering/volunteers/export";
import { eventExport } from "@/app/dashboard/events/exportTable";
import type { FileResult } from "@/lib/download";
import type { TableSpec } from "@/lib/tableExport";
import { buildTableFile } from "@/lib/tableFile";
import { COMMITTEES, ROWS } from "./data";
import { EVENT } from "./event";

/** الملفُّ نفسُه بطريقه نفسِه، من بياناتٍ خياليّة وحدها: لا قاعدةَ ولا تسجيل */
export async function labExport(spec: ExportSpec): Promise<ExportResult> {
  const f = buildVolunteersFile(ROWS, COMMITTEES, spec, clubDayKey(new Date().toISOString()), "محمد الخيالي");
  if (!f.ok) return f;
  return { ok: true, message: `جُهّز الملفّ: ${arCount(f.count, AR_VOLUNTEER)}.`, file: { name: f.name, type: f.type, data: f.bytes.toString("base64") } };
}

export async function labEvent(spec: TableSpec): Promise<FileResult> {
  const f = buildTableFile(eventExport(EVENT), EVENT.reservations, spec, "محمد الخيالي");
  return f.ok ? { ok: true, message: f.message, file: f.file } : f;
}
