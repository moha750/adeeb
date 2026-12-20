/**
 * **مستندُ التقرير** (غرفةُ التقارير، ٢٠٢٦-١٢-٠٤) — ما يُصمَّم ويُحفظ ويُرسَم: كتلٌ تنساب على صفحاتٍ بهويّة أدِيب، لا صفحاتٌ يرتّبها
 * الكاتبُ بيده. فالقائدُ يكتب عنوانًا ونصًّا وأرقامًا وصورًا، والرسّامُ (`paper.ts`) يوزّعها على الصفحات. ملفٌّ بلا إطار: يقرؤه
 * الخادمُ والمتصفّح.
 */

/** كتلةٌ في التقرير: عنوانُ قسم، أو فقرة، أو صفُّ أرقام (إلى أربعة)، أو صورةٌ بتعليقها، أو قائمةُ بنود، أو جدول. */
export type ReportBlock =
  | { id: string; kind: "heading"; text: string }
  | { id: string; kind: "text"; text: string }
  | { id: string; kind: "figures"; items: ReportFigure[] }
  | { id: string; kind: "image"; src: string | null; caption: string }
  | { id: string; kind: "list"; items: string[] }
  | { id: string; kind: "table"; cols: string[]; rows: string[][] };
// **القائمةُ والجدول** (محمد ٢٠٢٦-١٢-٠٨): ما يكتبه القائدُ بنودًا («ورشة الإضاءة»، «تغطية معرض القهوة») أو صفوفًا بأعمدةٍ يسمّيها
// (النشاط، التاريخ، عدد الحضور). البندُ نصٌّ والصفُّ خاناتٌ بعدد الأعمدة وترتيبها، فلا معرّفَ لهما يُحفظ: الموضعُ هو هويّتُهما.
// `src` في الصورة **مسارُها في الدلو** (`reports/<الكاتب>/<uuid>.jpg`) لا بايتاتُها ولا رابطُها: الدلوُ مغلق، والرابطُ يُصكّ لمن يرى
// التقريرَ ساعةَ يفتحه (`ImageUrls`). وفي معاينة جهاز التطوير وحدها عنوانُ بياناتٍ (`data:`) أو مسارٌ في الموقع (`/story/…`).

export type ReportFigure = { value: string; label: string };
export type ReportBlockKind = ReportBlock["kind"];

/** ما يُحفظ في `reports.doc` */
export type ReportDoc = { blocks: ReportBlock[] };

/** ما يُرسَم: المستندُ وما يُكتب على غلافه */
export type ReportPaper = {
  title: string;
  /** نوعُه فوق العنوان («التقرير الشهري»)، أو لا سطرَ فوقه («آخر» لا يُطبع على الغلاف، محمد ٢٠٢٦-١٢-٠٧) */
  eyebrow: string | null;
  unit: string;
  /** الفترة («نوفمبر 2026») أو لا شيء */
  period: string | null;
  /** «بإعداد قائد لجنة التصوير خالد عبدالله العمر»: المنصبُ ثمّ الاسمُ بلا فاصلة (`preparedBy` في `reports/vocab.ts`) */
  by: string;
  /** يومُ الإرسال («4 ديسمبر 2026»)، أو لا شيء للمسوّدة */
  date: string | null;
  blocks: ReportBlock[];
};

/** الحدود — العدّادُ في الواجهة لا يقطع الكتابة، والخادمُ يعيد الفحص (قاعدةُ العدّاد الواحدة) */
export const REPORT_TITLE_MAX = 120;
export const REPORT_HEADING_MAX = 80;
export const REPORT_TEXT_MAX = 3000;
export const REPORT_FIGURE_VALUE_MAX = 12;
export const REPORT_FIGURE_LABEL_MAX = 40;
export const REPORT_CAPTION_MAX = 160;
export const REPORT_BLOCKS_MAX = 40;
export const REPORT_FIGURES_MAX = 4;
export const REPORT_IMAGES_MAX = 12;
/** القائمة: إلى عشرين بندًا، والبندُ إلى مئتي حرف (محمد ٢٠٢٦-١٢-٠٨) */
export const REPORT_LIST_MAX = 20;
export const REPORT_LIST_ITEM_MAX = 200;
/** الجدول: من عمودين إلى خمسة، وإلى خمسة عشر صفًّا، والخانةُ (واسمُ العمود) إلى ثمانين حرفًا */
export const REPORT_TABLE_COLS_MIN = 2;
export const REPORT_TABLE_COLS_MAX = 5;
export const REPORT_TABLE_ROWS_MAX = 15;
export const REPORT_TABLE_CELL_MAX = 80;

/**
 * **صورُ التقرير في دلو المرفقات المغلق** (٢٠٢٦-١٢-٠٥): الصورةُ تُصغَّر في الجهاز (`image.ts`) ثمّ تُرفع برابطٍ موقَّع، والمستندُ يحفظ
 * مسارَها. والمجلّدُ مجلّدُ **كاتبه** لا تقريرِه: التقريرُ الجديدُ لا معرّفَ له قبل أوّل حفظ، وصورتُه تُرفع قبله. والكاتبُ لا يتبدّل
 * (`reports.author_id`)، فمجلّدُه يجمع صورَ تقاريره كلِّها، ومنه يُكنس ما لم يدخل مستندًا (`files.ts`).
 */
export const REPORT_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/** النوعُ يقرّر الامتداد، لا اسمُ الملفّ */
export const REPORT_IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

/** هل المسارُ من صنعنا لصورةٍ في تقارير هذا الكاتب؟ (الصيغةُ نفسُها في `save_report`) */
export function isReportImageKey(authorId: string, key: string): boolean {
  return new RegExp(`^${UUID}$`).test(authorId) && new RegExp(`^reports/${authorId}/${UUID}\\.(jpg|png|webp)$`).test(key);
}

/** صورةٌ محفوظةٌ في الدلو (لا معاينةٌ في الجهاز) */
export const isStoredImage = (src: string | null): src is string => !!src && src.startsWith("reports/");

/** مساراتُ الصور المحفوظة في مستند */
export function imageKeys(doc: ReportDoc): string[] {
  return doc.blocks.flatMap((b) => (b.kind === "image" && isStoredImage(b.src) ? [b.src] : []));
}

/** روابطُ قراءةٍ موقَّعةٌ قصيرةُ العمر لصور تقرير: المسارُ ← رابطُه (أو معاينةُ الجهاز لصورةٍ رُفعت لتوّها) */
export type ImageUrls = Record<string, string>;

/** ما يُرى من صورة: رابطُ مسارها، أو هي نفسُها في المعاينة؛ ولا شيءَ لمسارٍ بلا رابط */
export function imageShown(src: string | null, urls: ImageUrls): string | null {
  if (!src) return null;
  return isStoredImage(src) ? urls[src] ?? null : src;
}

/** الكتلُ كما تُرسَم: كلُّ صورةٍ برابطها */
export function shownBlocks(blocks: ReportBlock[], urls: ImageUrls): ReportBlock[] {
  return blocks.map((b) => (b.kind === "image" ? { ...b, src: imageShown(b.src, urls) } : b));
}

/** أسماءُ الكتل كما تُقرأ في المحرّر */
export const BLOCK_LABEL: Record<ReportBlockKind, string> = {
  heading: "عنوان",
  text: "نص",
  figures: "أرقام",
  image: "صورة",
  list: "قائمة",
  table: "جدول",
};

/** معرّفٌ قصيرٌ للكتلة (لا يُحفظ معناه، يربط المحرّرَ بكتلته) */
export const blockId = () => Math.random().toString(36).slice(2, 10);

export function newBlock(kind: ReportBlockKind): ReportBlock {
  const id = blockId();
  if (kind === "figures") return { id, kind, items: [{ value: "", label: "" }, { value: "", label: "" }, { value: "", label: "" }] };
  if (kind === "image") return { id, kind, src: null, caption: "" };
  if (kind === "list") return { id, kind, items: ["", "", ""] };
  // ثلاثةُ أعمدةٍ وصفّان: مثالُ الكاتب نفسُه (النشاط، التاريخ، عدد الحضور)، ويزيد أو ينقص بيده
  if (kind === "table") return { id, kind, cols: ["", "", ""], rows: [["", "", ""], ["", "", ""]] };
  return { id, kind, text: "" };
}

/** بنودُ القائمة كما تُرسم وتُحفظ: بلا فراغٍ في طرفيها، والفارغُ يسقط */
export function listItems(items: string[]): string[] {
  return items.map((t) => t.trim()).filter(Boolean);
}

/**
 * **الجدولُ كما يُرسم ويُحفظ**: العمودُ المستعمَل ما له اسمٌ أو خانةٌ مكتوبة (الفارغُ كلُّه يسقط، كعمودٍ أُضيف ولم يُكتب فيه)،
 * والصفُّ الذي خلت خاناتُه يسقط. مصدرٌ واحدٌ للحفظ (`cleanDoc`) والفحص (`blockProblem`) والرسم (`paper.ts`).
 */
export function tableShape(b: { cols: string[]; rows: string[][] }): { cols: string[]; rows: string[][] } {
  const cell = (r: string[], i: number) => (r[i] ?? "").trim();
  const used = b.cols.map((_, i) => i).filter((i) => b.cols[i].trim() || b.rows.some((r) => cell(r, i)));
  return {
    cols: used.map((i) => b.cols[i].trim()),
    rows: b.rows.map((r) => used.map((i) => cell(r, i))).filter((r) => r.some(Boolean)),
  };
}

/** هل في الكتلة ما يُرسَم؟ (الفارغةُ تُترك في المحرّر ولا تخرج في الورقة) */
export function blockFilled(b: ReportBlock): boolean {
  if (b.kind === "figures") return b.items.some((f) => f.value.trim() || f.label.trim());
  if (b.kind === "image") return !!b.src;
  // القائمةُ بلا بندٍ مكتوب، والجدولُ بلا صفٍّ مكتوب (أسماءُ الأعمدة وحدها لا تُرسم)، فارغان كالنصّ الفارغ
  if (b.kind === "list") return listItems(b.items).length > 0;
  if (b.kind === "table") return tableShape(b).rows.length > 0;
  return b.text.trim().length > 0;
}

/** ما يمنع الإرسال في كتلة، جملةً تُقال في سطرها، أو لا شيء */
export function blockProblem(b: ReportBlock): string | null {
  if (b.kind === "heading" && b.text.length > REPORT_HEADING_MAX) return `العنوان أطول من ${REPORT_HEADING_MAX} حرفًا`;
  if (b.kind === "text" && b.text.length > REPORT_TEXT_MAX) return `النص أطول من ${REPORT_TEXT_MAX} حرف`;
  if (b.kind === "figures") {
    if (b.items.some((f) => f.value.trim() && !f.label.trim())) return "رقمٌ بلا اسم";
    if (b.items.some((f) => f.value.length > REPORT_FIGURE_VALUE_MAX || f.label.length > REPORT_FIGURE_LABEL_MAX)) return "رقمٌ أو اسمٌ أطول من حدّه";
  }
  if (b.kind === "image" && b.caption.length > REPORT_CAPTION_MAX) return `التعليق أطول من ${REPORT_CAPTION_MAX} حرفًا`;
  if (b.kind === "list") {
    if (b.items.length > REPORT_LIST_MAX) return `القائمة أكثر من ${REPORT_LIST_MAX} بندًا`;
    if (b.items.some((t) => t.length > REPORT_LIST_ITEM_MAX)) return `بندٌ أطول من ${REPORT_LIST_ITEM_MAX} حرف`;
  }
  if (b.kind === "table") {
    if (b.cols.length > REPORT_TABLE_COLS_MAX) return `الجدول أكثر من ${REPORT_TABLE_COLS_MAX} أعمدة`;
    if (b.rows.length > REPORT_TABLE_ROWS_MAX) return `الجدول أكثر من ${REPORT_TABLE_ROWS_MAX} صفًّا`;
    if ([b.cols, ...b.rows].some((r) => r.some((c) => c.length > REPORT_TABLE_CELL_MAX))) return `خانةٌ أطول من ${REPORT_TABLE_CELL_MAX} حرفًا`;
    if (blockFilled(b)) {
      const t = tableShape(b);
      if (t.cols.length < REPORT_TABLE_COLS_MIN) return "الجدول يحتاج عمودين على الأقل";
      if (t.cols.some((c) => !c)) return "عمودٌ بلا اسم";
    }
  }
  return null;
}

/** الأرقامُ والرموزُ بالإنجليزيّة وحدها (قاعدةُ الأوراق في `lib/statements/paper.ts`) */
export function latinize(s: string): string {
  return s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٪/g, "%").replace(/٫/g, ".").replace(/٬/g, ",");
}

/** يقرأ ما في القاعدة بحذر: كتلةٌ لا يُعرف شكلُها تُسقط ولا تكسر الصفحة */
export function readDoc(raw: unknown): ReportDoc {
  const blocks = (raw as { blocks?: unknown } | null)?.blocks;
  if (!Array.isArray(blocks)) return { blocks: [] };
  const out: ReportBlock[] = [];
  for (const b of blocks as Record<string, unknown>[]) {
    const id = typeof b?.id === "string" ? b.id : blockId();
    if (b?.kind === "heading" || b?.kind === "text") out.push({ id, kind: b.kind, text: String(b.text ?? "") });
    else if (b?.kind === "figures" && Array.isArray(b.items)) {
      out.push({ id, kind: "figures", items: (b.items as Record<string, unknown>[]).slice(0, REPORT_FIGURES_MAX).map((f) => ({ value: String(f?.value ?? ""), label: String(f?.label ?? "") })) });
    } else if (b?.kind === "image") out.push({ id, kind: "image", src: typeof b.src === "string" ? b.src : null, caption: String(b.caption ?? "") });
    else if (b?.kind === "list" && Array.isArray(b.items)) {
      out.push({ id, kind: "list", items: (b.items as unknown[]).slice(0, REPORT_LIST_MAX).map((t) => String(t ?? "")) });
    } else if (b?.kind === "table" && Array.isArray(b.cols) && Array.isArray(b.rows)) {
      // كلُّ صفٍّ بعدد الأعمدة: ما نقص خاناتٌ فارغة، وما زاد يسقط
      const cols = (b.cols as unknown[]).slice(0, REPORT_TABLE_COLS_MAX).map((c) => String(c ?? ""));
      const rows = (b.rows as unknown[]).slice(0, REPORT_TABLE_ROWS_MAX).map((r) => cols.map((_, i) => String((Array.isArray(r) ? r[i] : "") ?? "")));
      out.push({ id, kind: "table", cols, rows });
    }
  }
  return { blocks: out };
}

/** المستندُ كما يُحفظ: الفارغُ يسقط، والنصُّ بلا فراغٍ زائدٍ في طرفيه، والأرقامُ لاتينيّة */
export function cleanDoc(doc: ReportDoc): ReportDoc {
  return {
    // **الجدولُ بأسماء أعمدته وحدها يبقى** (المدير ٢٠٢٦-١٢-٠٨): من كتب الأعمدةَ ثمّ حفظ المسوّدةَ لا يفقدها، ولا يُرسم حتى يُكتب صفّ
    blocks: doc.blocks.filter((b) => blockFilled(b) || (b.kind === "table" && b.cols.some((c) => c.trim()))).map((b) => {
      if (b.kind === "figures") return { ...b, items: b.items.filter((f) => f.value.trim() || f.label.trim()).map((f) => ({ value: latinize(f.value.trim()), label: latinize(f.label.trim()) })) };
      if (b.kind === "image") return { ...b, caption: latinize(b.caption.trim()) };
      if (b.kind === "list") return { ...b, items: listItems(b.items).map(latinize) };
      if (b.kind === "table") {
        const t = tableShape(b);
        return { ...b, cols: t.cols.map(latinize), rows: t.rows.map((r) => r.map(latinize)) };
      }
      return { ...b, text: latinize(b.text.trim()) };
    }),
  };
}
