/**
 * **تصديرُ قائمةٍ من قوائم البوّابة** (محمد ٢٠٢٦-١٢-٢٣: زرُّ التصدير حيث يُحتاج): ما يدخل الملفّ ومن يدخله وكيف يُقسَم — حسابٌ واحدٌ
 * لكلّ قائمةٍ (حجوزاتُ الفعاليّة أوّلًا) تصفها `TableKind`: أعمدتُها ومرشّحاتُها وتقسيمُها. يقرؤه المتصفّحُ (النافذةُ تعدّ وتُري) والخادمُ
 * (يعيد الاختيارَ كلَّه على ما قرأه هو). ولسجلّ المتطوّعين حسابُه الأوسع (`volunteersExport.ts`: الرغباتُ ورتبُها والمدّة).
 *
 * **والأصلُ ما تراه أمامك** (قرارُ محمد): الموضعُ والبحثُ والترتيبُ كما في الصفحة. ومرشّحاتُ النافذة لـ«الكلّ» وحده: فوق ما صُفّي في
 * الصفحة أصلًا تُخرج فراغًا لا يُفهم سببُه.
 */
import type { XCell, XSheet } from "./xlsx";
import { arCount, type ArForms } from "./arabicCount";

export type TableScope = "room" | "picked" | "all";
export type TableSpec = {
  scope: TableScope;
  /** معرّفاتُ ما في الصفحة أو المحدَّد بترتيبه؛ و«الكلّ» لا يحملها */
  ids: string[];
  /** مفتاحُ المرشّح ← قيمُه المختارة، والفارغُ الكلّ */
  filters: Record<string, string[]>;
  columns: string[];
  split: string;
};
export type TableColumn<T> = {
  key: string;
  label: string;
  /** مختارٌ سلفًا */
  base?: boolean;
  /** لا يُلغى (الاسم) */
  fixed?: boolean;
  /** لا يُكتب ولا يُعرض خيارًا إلّا إن قالت القائمةُ إنّ له معنى (عمودُ السابقين بلا سابقين) */
  when?: (list: T[]) => boolean;
  cell: (item: T) => XCell;
};
export type TableFilter<T> = { key: string; label: string; options: { value: string; label: string }[]; of: (item: T) => string };
export type TableKind<T> = {
  idOf: (item: T) => string;
  noun: ArForms;
  /** عنوانُ لوح الملفّ */
  title: string;
  /** حقيقةٌ في سطره قبل العدد (يومُ الفعاليّة) */
  note?: string;
  /** لسانُ الجدول الواحد */
  sheet: string;
  columns: TableColumn<T>[];
  filters: TableFilter<T>[];
  /** التقسيمُ بمرشّحٍ من `filters`: جدولٌ لكلّ خيارٍ فيه أحد */
  splits: { by: string; label: string }[];
};

export const baseColumns = <T,>(k: TableKind<T>) => k.columns.filter((c) => c.base || c.fixed).map((c) => c.key);

/** أعمدةُ هذا الملفّ بترتيب `columns` لا بترتيب الاختيار، والاسمُ فيها دائمًا */
export const columnsOf = <T,>(k: TableKind<T>, list: T[], keys: string[]) => k.columns.filter((c) => (c.fixed || keys.includes(c.key)) && (c.when?.(list) ?? true));

/** **من يخرج**: معرّفٌ لا يقابله صفٌّ مقروءٌ يسقط — المعرّفاتُ تختار من المقروء ولا تضيف إليه */
export function selectRows<T>(kind: TableKind<T>, rows: T[], spec: TableSpec): T[] {
  if (spec.scope !== "all") {
    const by = new Map(rows.map((r) => [kind.idOf(r), r]));
    return [...new Set(spec.ids)].flatMap((id) => by.get(id) ?? []);
  }
  return rows.filter((r) => kind.filters.every((f) => !spec.filters[f.key]?.length || spec.filters[f.key].includes(f.of(r))));
}

export function tableSheets<T>(kind: TableKind<T>, list: T[], spec: TableSpec): XSheet[] {
  if (list.length === 0) return [];
  const cols = columnsOf(kind, list, spec.columns);
  const sheet = (name: string, title: string, part: T[]): XSheet => ({
    name, title,
    note: [kind.note, arCount(part.length, kind.noun)].filter(Boolean).join("، "),
    columns: cols.map((c) => ({ title: c.label })),
    rows: part.map((r) => cols.map((c) => c.cell(r))),
  });
  const by = kind.splits.some((s) => s.by === spec.split) ? kind.filters.find((f) => f.key === spec.split) : undefined;
  if (!by) return [sheet(kind.sheet, kind.title, list)];
  return by.options
    .map((o) => ({ o, part: list.filter((r) => by.of(r) === o.value) }))
    .filter((x) => x.part.length)
    .map(({ o, part }) => sheet(o.label, `${kind.title}، ${o.label}`, part));
}

/**
 * «في جدول واحد، في جدولين، في 3 جداول، في 12 جدولًا» — بعد «في»، والتشكيلُ الإلزاميُّ وحده. وكانت «ورقة»: مصطلحُ Excel لم يفهمه
 * محمد إلّا بعد أن نزّل الملفّ وفتحه (٢٠٢٦-١٢-٢٢)، و«الجدول» يفهمه من لم يفتحه.
 */
const AR_IN_TABLES: ArForms = ["جدول واحد", "جدولين", "جداول", "جدولًا"];

/** سطرُ النافذة تحت عنوانها: «سيخرج 42 متطوّعًا في 9 جداول» — أو `none` */
export function exportLine(count: number, sheets: number, noun: ArForms, none = "لا أحد يطابق اختيارك"): string {
  return count === 0 ? none : `سيخرج ${arCount(count, noun)} في ${arCount(sheets, AR_IN_TABLES)}`;
}

/**
 * **كلمةُ الزرّ في كلّ صفحة** (٢٠٢٦-١٢-٢٣: شكّ محمد أن تُفهم «تصدير» تنزيلَ ملفٍّ). و«Excel» وحدها تكفي: الناسُ يعاملون Google Sheets
 * برنامجَ Excel في المتصفّح، فلا يُشرح لهم فرقٌ لا يهمّهم.
 */
export const DOWNLOAD_EXCEL = "تنزيل Excel";

/** اسمُ الخيار الأوّل في «من في الملف؟»: يقول ما تراه باسم موضعه، أو أنّه نتيجةُ بحثك */
export const seenLabel = (label: string, filtering: boolean, n: number) => `ما تراه الآن: ${filtering ? "نتائج بحثك" : label} (${n})`;

/** «حجوزات أمسية الشعر، 2026-12-23.xlsx»: ما فيه ثمّ يومُه بأرقامٍ لاتينيّة يُفرز في مجلّد التنزيلات */
export const tableFileName = (title: string, today: string) => `${`${title}، ${today}`.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ")}.xlsx`;
