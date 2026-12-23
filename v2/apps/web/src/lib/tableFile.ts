import "server-only";
import { z } from "zod";
import type { CurrentAdmin } from "./auth";
import { arCount } from "./arabicCount";
import { clubDayKey } from "./dates";
import type { FileResult } from "./download";
import { issuerOf, logExport, NOT_LOGGED } from "./exportLog";
import { selectRows, tableFileName, tableSheets, type TableKind, type TableSpec } from "./tableExport";
import { sheetName, xlsx, XLSX_MIME } from "./xlsx";

const keys = z.array(z.string().max(40)).max(40);
/** ما يأتي من المتصفّح يُفحص شكلُه وحدُّه هنا، وقيمُه في الحساب: عمودٌ أو مرشّحٌ لا تعرفه القائمةُ لا أثرَ له */
const specSchema = z.object({
  scope: z.enum(["room", "picked", "all"]),
  ids: z.array(z.string().max(64)).max(5000),
  filters: z.record(z.string().max(40), keys),
  columns: keys,
  split: z.string().max(40),
});

/** الملفُّ من صفوفٍ مقروءة — طريقٌ واحدٌ للإجراء الحقيقيّ وللمعاينة ببياناتها الخياليّة. والإذنُ والقراءةُ والتسجيلُ على من يناديه */
export function buildTableFile<T>(kind: TableKind<T>, rows: T[], raw: unknown, by: string | null) {
  const parsed = specSchema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, message: "اختيارُ التصدير غير مفهوم، فأعد فتح النافذة." };
  const spec: TableSpec = parsed.data;
  const list = selectRows(kind, rows, spec);
  if (!list.length) return { ok: false as const, message: "لا شيء يطابق اختيارك، فلا ملفّ." };
  const day = clubDayKey(new Date().toISOString());
  const taken = new Set<string>();
  const sheets = tableSheets(kind, list, spec).map((s) => ({ ...s, name: sheetName(s.name, taken) }));
  return {
    ok: true as const,
    message: `جُهّز الملفّ: ${arCount(list.length, kind.noun)}.`,
    file: { name: tableFileName(kind.title, day), type: XLSX_MIME, data: xlsx(sheets, { day, by }).toString("base64") },
    // المعرّفاتُ لا تُكتب كلُّها: عددُها يكفي. والأعمدةُ ما في الملفّ لا ما طُلب
    log: {
      count: list.length, sheets: sheets.map((s) => s.name), columns: kind.columns.filter((c) => c.fixed || spec.columns.includes(c.key)).map((c) => c.key),
      scope: spec.scope, filters: spec.scope === "all" ? spec.filters : null, split: spec.split,
    },
  };
}

/** **الملفُّ يُسجَّل ثمّ يخرج** — بعد أن يفحص المنادي الإذنَ ويقرأ الصفوفَ قراءةَ صفحتها */
export async function issueTableFile<T>(
  { kind, rows, spec, admin, action, targetType, targetId }: {
    kind: TableKind<T>; rows: T[]; spec: unknown; admin: Pick<CurrentAdmin, "id" | "fullName" | "viewAs">;
    action: `export_${string}`; targetType: string; targetId: string;
  },
): Promise<FileResult> {
  const f = buildTableFile(kind, rows, spec, issuerOf(admin));
  if (!f.ok) return f;
  if (!(await logExport(admin, { action, targetType, targetId, details: { ...f.log, file: f.file.name } }))) return { ok: false, message: NOT_LOGGED };
  return { ok: true, message: f.message, file: f.file };
}
