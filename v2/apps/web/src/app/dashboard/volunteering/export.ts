"use server";

import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import type { FileResult } from "@/lib/download";
import type { TableSpec } from "@/lib/tableExport";
import { issueTableFile } from "@/lib/tableFile";
import { getOpportunity } from "./data";
import { opportunityExport } from "./exportTable";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** **تصديرُ طلبات الفرصة** (محمد ٢٠٢٦-١٢-٢٣): حارسُ صفحتها ثمّ قراءتُها نفسُها، ولا يُؤخذ من المتصفّح إلّا الاختيار، ويُسجَّل من صدّر أوّلًا */
export async function exportOpportunity(id: string, spec: TableSpec): Promise<FileResult> {
  if (await denyUnless("/dashboard/volunteering")) return { ok: false, message: "حسابك لا يملك صلاحية تنزيل الطلبات." };
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, message: "انتهت جلستك، فادخل من جديد." };
  const data = UUID_RE.test(id) ? await getOpportunity(id) : null;
  if (!data) return { ok: false, message: "الفرصة غير موجودة." };
  return issueTableFile({ kind: opportunityExport(data.opp), rows: data.rows, spec, admin, action: "export_opportunity", targetType: "volunteer_opportunity", targetId: data.opp.id });
}
