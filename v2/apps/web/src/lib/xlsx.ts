import "server-only";
import { issueLine, type FileIssue } from "./fileIssue";
import { XLSX_LOGO } from "./xlsxLogo";
import { zip, type ZipEntry } from "./zip";

/**
 * **كاتبُ Excel أدنى بلا حزمة** (مسارُ «التصدير»، اعتمده محمد ٢٠٢٦-١١-٢٤): ملفُّ `.xlsx` أرشيفُ ZIP فيه XML (OOXML)، فيُكتب
 * بما في المستودع — كاتبُ ZIP (`lib/zip.ts`) وهذا الملفّ — لا بحزمةٍ تُدخل تبعياتٍ تمرّ عليها بياناتُ أشخاص. قورن بـ`exceljs`
 * (ثقيلةٌ بطيئةُ الصيانة) و`xlsx` (نسختُها على npm قديمةٌ بثغراتٍ معروفة)، فرُجّح الكاتبُ الصغير.
 *
 * **وهو قالبُ ملفّات أدِيب كلِّها** (محمد ٢٠٢٦-١٢-٢٢: تصميمٌ جميلٌ موحّدٌ لكلّ ملفٍّ ينزل): لوحٌ كحليٌّ فوق الجدول فيه الشعارُ وعنوانُ
 * الورقة وسطرُ خبرها (كم فيها ومتى صدرت)، ثمّ رأسُ الأعمدة، ثمّ الصفوفُ على ورقةٍ بيضاء بخيوطٍ خفيفة. فمن يصدّر يعطي العنوانَ والخبرَ
 * والأعمدةَ ولا يختار لونًا. وثلاثةٌ لا يمسّها الشكل: لا خلايا مدموجة (تكسر الفرز)، ولا صفوفٌ متناوبةُ اللون (تختلط بعد الفرز، فالخيطُ
 * بدلها)، واللوحُ ورأسُ الأعمدة مثبّتان فلا يدخلان في الفرز لا في Excel ولا في Google Sheets.
 *
 * وما يكتبه أقلُّ ما يجعل الكشفَ ورقةَ عملٍ حقيقيّة: أوراقٌ **من اليمين إلى اليسار**، ورأسٌ عريضٌ **مثبّتٌ** أعلاها وعليه **مرشّحُ
 * Excel**، وعرضُ كلّ عمودٍ بقدر ما فيه. والقيمُ بأنواعها: النصُّ نصٌّ (الجوّال «05…» نصٌّ فلا يسقط صفرُه)، والعددُ عدد، والتاريخُ
 * تاريخُ Excel حقيقيّ (يُفرز ويُصفّى) بصيغةٍ لاتينيّة `yyyy-mm-dd` — واليومُ نفسُه يُحسب بتوقيت الرياض قبل أن يصل هنا (`lib/dates`).
 *
 * والنصوصُ مضمّنةٌ في خلاياها (`inlineStr`) لا جدولًا مشتركًا: أبسطُ، وExcel يقرؤها كما يقرأ ذاك. وما لا يحمله XML من محارف التحكّم
 * يُنزع، وإلّا رفض Excel الملفَّ كلَّه بـ«رسالة إصلاح».
 */

/** يومٌ بتوقيت النادي (`YYYY-MM-DD`)، أو يومٌ وساعتُه (`YYYY-MM-DDTHH:mm`) — كما يُخرجهما `clubDayKey` و`toClubInput`. */
export type XDate = { day: string } | { stamp: string };
export type XCell = string | number | XDate | null;
export type XColumn = { title: string };
/** `title` عنوانُ لوحها («متطوّعو أدِيب»)، و`note` خبرُها تحته («42 متطوّعًا») ويلحقه الكاتبُ بيوم الإصدار */
export type XSheet = { name: string; title: string; note?: string; columns: XColumn[]; rows: XCell[][] };

const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const NS_PKG = "http://schemas.openxmlformats.org/package/2006/relationships";

/** اسمُ الورقة في Excel: واحدٌ وثلاثون حرفًا حدًّا، وبلا `[]:*?/\`، ولا يبدأ ولا ينتهي بفاصلةٍ عليا، ولا يتكرّر (بلا اعتبار الحالة). */
export function sheetName(raw: string, taken: Set<string>): string {
  const clean = raw.replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim().replace(/^'+|'+$/g, "") || "ورقة";
  const base = [...clean].slice(0, 31).join("").trim();
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n += 1) {
    const tail = ` ${n}`;
    name = [...base].slice(0, 31 - tail.length).join("").trim() + tail;
  }
  taken.add(name.toLowerCase());
  return name;
}

/** حرفُ العمود: 0 → A، 25 → Z، 26 → AA */
export function colName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** محارفُ لا يقبلها XML 1.0 (التحكّمُ عدا الجدولة والسطر، والبدائلُ المنفردة) تُنزع، ثمّ يُهرَّب ما يُهرَّب. */
function esc(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** رقمُ اليوم في Excel (الأيّامُ منذ 1899-12-30) — حسابٌ على التقويم وحده، لا يمرّ بمنطقةٍ زمنيّة: اليومُ وصل هنا يومَ الرياض. */
function serial(d: XDate): number | null {
  const v = "day" in d ? d.day : d.stamp;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const days = (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000;
  return m[4] ? days + (+m[4] * 60 + +m[5]) / 1440 : days;
}

/** أنماطُ الخلايا بترتيب `cellXfs`. والساعةُ بأربعٍ وعشرين: «ص/م» يترجمها Excel بلغة جهازه. */
const S = { plain: 0, head: 1, day: 2, stamp: 3, text: 4, first: 5, num: 6, headNum: 7, ltr: 8, title: 9, note: 10 } as const;

/** صفوفُ اللوح قبل رأس الأعمدة: العنوانُ ثمّ الخبر. فرأسُ الأعمدة ثالثُ الصفوف، والبياناتُ من الرابع */
const HEAD_ROW = 3;

const inline = (ref: string, v: string, style: number) => {
  const t = esc(v);
  const keep = /^\s|\s$|\n/.test(t) ? ' xml:space="preserve"' : "";
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t${keep}>${t}</t></is></c>`;
};

/** جوّالٌ أو بريدٌ أو رابط: لا حرفَ عربيًّا فيه، فيُقرأ من اليسار ولا ينقلب «+966» */
const latin = (v: string) => !/[\u0600-\u06FF]/.test(v);

/** والفارغةُ تُكتب بنمطها: خيطُ الصفّ لا ينقطع عندها */
function cellXml(ref: string, v: XCell, first: boolean): string {
  const blank = `<c r="${ref}" s="${S.text}"/>`;
  if (v === null || v === "") return blank;
  if (typeof v === "number") return Number.isFinite(v) ? `<c r="${ref}" s="${S.num}"><v>${v}</v></c>` : blank;
  if (typeof v === "object") {
    const n = serial(v);
    return n === null ? blank : `<c r="${ref}" s="${"day" in v ? S.day : S.stamp}"><v>${n}</v></c>`;
  }
  return inline(ref, v, first ? S.first : latin(v) ? S.ltr : S.text);
}

/** طولُ ما يظهر في الخليّة بالحروف — لعرض العمود */
function shown(v: XCell): number {
  if (v === null) return 0;
  if (typeof v === "number") return String(v).length;
  if (typeof v === "object") return "day" in v ? 10 : 16;
  return Math.max(...v.split("\n").map((l) => [...l].length));
}

/** الشعارُ على اللوح بالبكسل، والصورةُ نفسُها بضعفه */
const LOGO = { w: 75, h: 44, top: 9, start: 14 };
/** حدُّ ما يوسّع به الرأسُ عمودَه بالحروف: سؤالٌ طويلٌ يلتفّ سطرين ولا يمدّ العمود */
const HEAD_MAX = 30;
/** وحدةُ الرسم في الملفّ: 9525 لكلّ بكسل */
const EMU = 9525;

function sheetXml(s: XSheet, first: boolean, issued: FileIssue): string {
  const cols = s.columns.length;
  const last = colName(Math.max(cols, 1) - 1);
  const height = s.rows.length + HEAD_ROW;
  const logo = cols > 1;
  // العرضُ بقدر أطول ما في العمود، بين حدّين: لا عمودٌ يُبتر فيه الرأس، ولا عمودٌ يمتدّ بجملةٍ طويلة (سببُ الانتهاء) خارجَ الشاشة.
  // والأوّلُ لا يضيق عن الشعار فوقه
  const widths = s.columns.map((c, i) => {
    const longest = Math.max(Math.min([...c.title].length + 4, HEAD_MAX), ...s.rows.map((r) => shown(r[i] ?? null)));
    return Math.min(60, Math.max(i === 0 ? 24 : 12, Math.ceil(longest * 1.15) + 2));
  });
  // **اللوحُ يسع سطرَه**: ملفٌّ بعمودين يفيض سطرُه خارجَ الكحليّ فيضيع آخرُه («صدّره») على البياض — فيتّسع العمودُ الأخيرُ بما نقص
  const note = issueLine(s.note, issued);
  const short = Math.max([...note].length, [...s.title].length * 1.5) - widths.slice(logo ? 1 : 0).reduce((a, b) => a + b, 0);
  if (short > 0 && widths.length) widths[widths.length - 1] += Math.ceil(short);
  // **الطويلُ يلتفّ في خليّته**: سؤالُ الاستبيان رأسًا وجوابُه المكتوب. وارتفاعُ الصفّ يُحسب هنا: Excel لا يقيسه لملفٍّ لم يفتحه بعد
  const lines = (v: XCell, i: number) => (typeof v === "string" ? v.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(([...l].length * 1.15) / (widths[i] - 2))), 0) : 1);
  const tall = (cells: XCell[], min: number) => Math.min(400, Math.max(min, Math.max(1, ...cells.map(lines)) * 15 + 7));
  const headTall = tall(s.columns.map((c) => `${c.title}   `), 26);
  // العمودُ عددٌ حين يكون كلُّ ما فيه عددًا: رأسُه وقيمُه في الوسط
  const numeric = s.columns.map((_, i) => {
    const vals = s.rows.map((r) => r[i] ?? null).filter((v) => v !== null);
    return vals.length > 0 && vals.every((v) => typeof v === "number");
  });
  // **العنوانُ في العمود الثاني والشعارُ فوق الأوّل**، ويفيض على جيرانه الفارغين بلا دمج. وورقةُ العمود الواحد بلا شعار: لا موضعَ له
  const band = (row: number, text: string, style: number, ht: number) => {
    const at = logo ? 1 : 0;
    const cells = Array.from({ length: Math.max(cols, 1) }, (_, i) => (i === at && text ? inline(`${colName(i)}${row}`, text, style) : `<c r="${colName(i)}${row}" s="${style}"/>`));
    return `<row r="${row}" ht="${ht}" customHeight="1">${cells.join("")}</row>`;
  };
  const head = `<row r="${HEAD_ROW}" ht="${headTall}" customHeight="1">${s.columns.map((c, i) => inline(`${colName(i)}${HEAD_ROW}`, c.title, numeric[i] ? S.headNum : S.head)).join("")}</row>`;
  const body = s.rows
    .map((r, ri) => {
      const n = ri + HEAD_ROW + 1;
      const ht = tall(r, 22);
      return `<row r="${n}"${ht > 22 ? ` ht="${ht}" customHeight="1"` : ""}>${s.columns.map((_, i) => cellXml(`${colName(i)}${n}`, r[i] ?? null, i === 0)).join("")}</row>`;
    })
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<worksheet xmlns="${NS}" xmlns:r="${NS_R}">` +
    `<sheetPr><tabColor rgb="${INK.steel}"/><pageSetUpPr fitToPage="1"/></sheetPr>` +
    `<dimension ref="A1:${last}${height}"/>` +
    `<sheetViews><sheetView showGridLines="0" rightToLeft="1"${first ? ' tabSelected="1"' : ""} workbookViewId="0">` +
    `<pane ySplit="${HEAD_ROW}" topLeftCell="A${HEAD_ROW + 1}" activePane="bottomLeft" state="frozen"/>` +
    `<selection pane="bottomLeft" activeCell="A${HEAD_ROW + 1}" sqref="A${HEAD_ROW + 1}"/></sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="22" customHeight="1"/>` +
    // و`<cols>` لا يُكتب فارغًا: Excel يعدّه تالفًا (ورقةٌ بلا أعمدة)
    (widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "") +
    `<sheetData>${band(1, s.title, S.title, 28)}${band(2, note, S.note, 20)}${head}${body}</sheetData>` +
    `<autoFilter ref="A${HEAD_ROW}:${last}${height}"/>` +
    `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>` +
    // والمطبوعُ عرضيٌّ بعرض صفحةٍ واحدة، ورأسُه يتكرّر (`Print_Titles`)، ورقمُ الصفحة في ذيله
    `<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>` +
    `<headerFooter><oddFooter>&amp;C&amp;P / &amp;N</oddFooter></headerFooter>` +
    (logo ? `<drawing r:id="rId1"/>` : "") +
    `</worksheet>`
  );
}

/** الشعارُ في بداية اللوح (يمينُه: الورقةُ من اليمين، والمرساةُ من بدايتها) */
const DRAWING =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
  `<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${LOGO.start * EMU}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${LOGO.top * EMU}</xdr:rowOff></xdr:from>` +
  `<xdr:ext cx="${LOGO.w * EMU}" cy="${LOGO.h * EMU}"/>` +
  `<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="شعار أدِيب" descr="شعار نادي أدِيب"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr>` +
  `<xdr:blipFill><a:blip xmlns:r="${NS_R}" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>` +
  `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${LOGO.w * EMU}" cy="${LOGO.h * EMU}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic>` +
  `<xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;

/**
 * ألوانُ القالب من سلّمَي الهويّة (`tokens.css`: الكحليّ والفولاذيّ) مكتوبةً قيمًا: الملفُّ لا يقرأ رموز الموقع. واللوحُ لونٌ مصمتٌ لا
 * تدرّج: Google Sheets يُسقط التدرّج فيبقى العنوانُ الأبيضُ على بياض. والخطُّ Arial: فيه الحرفُ العربيّ على كلّ جهاز، وخطُّ أدِيب
 * لا يُحمل في الملفّ فيستبدله الجهازُ بما اتّفق.
 */
const INK = { plate: "FF1E3350", white: "FFFFFFFF", note: "FFBCCFE0", head: "FFDCE5EF", ink: "FF1E3350", ink2: "FF33527A", edge: "FF92AAC3", hair: "FFDDE3ED", steel: "FF45719A" };
const font = (size: number, color: string, bold = false) => `<font>${bold ? "<b/>" : ""}<sz val="${size}"/><color rgb="${color}"/><name val="Arial"/><family val="2"/></font>`;
const solid = (color: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${color}"/><bgColor indexed="64"/></patternFill></fill>`;
const under = (style: string, color: string) => `<border><left/><right/><top/><bottom style="${style}"><color rgb="${color}"/></bottom><diagonal/></border>`;
/** `order`: 2 من اليمين، 1 من اليسار (الجوّال والبريد) — والمحاذاةُ يمينٌ في الحالين */
const xf = (o: { num?: number; font: number; fill?: number; border?: number; align?: "right" | "center"; order?: 1 | 2; wrap?: boolean }) =>
  `<xf numFmtId="${o.num ?? 0}" fontId="${o.font}" fillId="${o.fill ?? 0}" borderId="${o.border ?? 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">` +
  `<alignment horizontal="${o.align ?? "right"}" vertical="center" readingOrder="${o.order ?? 2}"${o.wrap ? ' wrapText="1"' : ""}/></xf>`;
const XFS = [
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>`,
  xf({ font: 1, fill: 3, border: 2, wrap: true }), // head
  xf({ font: 0, border: 1, num: 164, order: 1 }), // day
  xf({ font: 0, border: 1, num: 165, order: 1 }), // stamp
  xf({ font: 0, border: 1, wrap: true }), // text
  xf({ font: 2, border: 1 }), // first
  xf({ font: 0, border: 1, align: "center" }), // num
  xf({ font: 1, fill: 3, border: 2, align: "center", wrap: true }), // headNum
  xf({ font: 0, border: 1, order: 1, wrap: true }), // ltr
  xf({ font: 3, fill: 2 }), // title
  xf({ font: 4, fill: 2 }), // note
];
const STYLES =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<styleSheet xmlns="${NS}">` +
  `<numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/><numFmt numFmtId="165" formatCode="yyyy-mm-dd hh:mm"/></numFmts>` +
  `<fonts count="5">${font(11, INK.ink)}${font(11, INK.ink2, true)}${font(11, INK.ink, true)}${font(16, INK.white, true)}${font(10, INK.note)}</fonts>` +
  `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${solid(INK.plate)}${solid(INK.head)}</fills>` +
  `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${under("thin", INK.hair)}${under("thin", INK.edge)}</borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="${XFS.length}">${XFS.join("")}</cellXfs>` +
  `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
  `</styleSheet>`;

/** اسمُ الورقة في مرجعٍ (`'اسم'!$A$1`): بين فاصلتين عُليَين، والفاصلةُ العليا فيه مضاعفة */
const quoted = (name: string) => `'${name.replace(/'/g, "''")}'`;

/** صلةٌ واحدة: الورقةُ برسمها، والرسمُ بصورته */
const rel = (kind: "drawing" | "image", target: string) =>
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${NS_PKG}"><Relationship Id="rId1" Type="${NS_R}/${kind}" Target="${target}"/></Relationships>`;

/**
 * **الملفُّ كلُّه**: ورقةٌ فأكثر، وكلُّ ورقةٍ لوحُها ثمّ رأسُ أعمدتها. و`issued` يومُ الإصدار ومن صدّره (`fileIssue.ts`)، يُكتبان على اللوح. والأسماءُ تُنقّى ويُفكّ تكرارُها هنا (`sheetName`)، فما يُمرَّر
 * اسمٌ مقروءٌ لا اسمٌ صالحٌ لـExcel. ولا ورقة؟ ورقةٌ فارغةٌ برأسها: Excel يرفض مصنّفًا بلا أوراق.
 */
export function xlsx(input: XSheet[], issued: FileIssue): Buffer {
  const taken = new Set<string>();
  const sheets = (input.length ? input : [{ name: "ورقة", title: "نادي أدِيب", columns: [], rows: [] }]).map((s) => ({ ...s, name: sheetName(s.name, taken) }));
  const pictured = sheets.flatMap((s, i) => (s.columns.length > 1 ? [i + 1] : []));
  const enc = (s: string) => Buffer.from(s, "utf8");

  const files: ZipEntry[] = [
    {
      name: "[Content_Types].xml",
      data: enc(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
          `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
          `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
          `<Default Extension="xml" ContentType="application/xml"/>` +
          `<Default Extension="png" ContentType="image/png"/>` +
          `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
          sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
          pictured.map((n) => `<Override PartName="/xl/drawings/drawing${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join("") +
          `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
          `</Types>`,
      ),
    },
    {
      name: "_rels/.rels",
      data: enc(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
          `<Relationships xmlns="${NS_PKG}">` +
          `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
          `</Relationships>`,
      ),
    },
    {
      name: "xl/workbook.xml",
      data: enc(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
          `<workbook xmlns="${NS}" xmlns:r="${NS_R}">` +
          `<bookViews><workbookView activeTab="0"/></bookViews>` +
          `<sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>` +
          // مرشّحُ كلّ ورقةٍ يُسمّى كما يسمّيه Excel حين يصنعه بيده، فلا يعدّ الملفَّ ناقصًا
          `<definedNames>${sheets
            .map((s, i) =>
              `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${esc(quoted(s.name))}!$A$${HEAD_ROW}:$${colName(Math.max(s.columns.length, 1) - 1)}$${s.rows.length + HEAD_ROW}</definedName>` +
              `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${esc(quoted(s.name))}!$1:$${HEAD_ROW}</definedName>`)
            .join("")}</definedNames>` +
          `</workbook>`,
      ),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: enc(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
          `<Relationships xmlns="${NS_PKG}">` +
          sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
          `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
          `</Relationships>`,
      ),
    },
    { name: "xl/styles.xml", data: enc(STYLES) },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc(sheetXml(s, i === 0, issued)) })),
    ...(pictured.length ? [{ name: "xl/media/logo.png", data: Buffer.from(XLSX_LOGO, "base64") }] : []),
    ...pictured.flatMap((n) => [
      { name: `xl/worksheets/_rels/sheet${n}.xml.rels`, data: enc(rel("drawing", `../drawings/drawing${n}.xml`)) },
      { name: `xl/drawings/drawing${n}.xml`, data: enc(DRAWING) },
      { name: `xl/drawings/_rels/drawing${n}.xml.rels`, data: enc(rel("image", "../media/logo.png")) },
    ]),
  ];
  return zip(files);
}

/** نوعُ الملفّ كما يُرسل ويُنزَّل */
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
