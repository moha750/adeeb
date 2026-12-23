"use server";

import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import type { FileResult } from "@/lib/download";
import { getEventsManager } from "@/lib/events/authz";
import type { TableSpec } from "@/lib/tableExport";
import { issueTableFile } from "@/lib/tableFile";
import { getEventDetail } from "./data";
import { eventExport } from "./exportTable";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * **تصديرُ حجوزات الفعاليّة** (محمد ٢٠٢٦-١٢-٢٣): حارسا صفحتها نفسُهما ثمّ قراءتُها نفسُها، ولا يُؤخذ من المتصفّح إلّا الاختيار
 * (المعرّفاتُ تختار ممّا قرأه الخادمُ ولا تضيف إليه). ويُسجَّل من صدّر قبل أن يخرج الملفّ (`issueTableFile`).
 */
export async function exportEvent(eventId: string, spec: TableSpec): Promise<FileResult> {
  if ((await denyUnless("/dashboard/events")) || !(await getEventsManager())) return { ok: false, message: "حسابك لا يملك صلاحية تنزيل الحجوزات." };
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, message: "انتهت جلستك، فادخل من جديد." };
  if (!UUID_RE.test(eventId)) return { ok: false, message: "الفعاليّة غير موجودة." };
  const { detail, error } = await getEventDetail(eventId);
  if (error || !detail) return { ok: false, message: error ?? "الفعاليّة غير موجودة." };
  return issueTableFile({ kind: eventExport(detail), rows: detail.reservations, spec, admin, action: "export_event_reservations", targetType: "activity", targetId: detail.id });
}
