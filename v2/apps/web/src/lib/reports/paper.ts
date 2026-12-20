/**
 * **ورقةُ التقرير** (غرفةُ التقارير، ٢٠٢٦-١٢-٠٤) — **المقترحُ الأوّل، والحكمُ فيه لمحمد بعينه.** يرسم التقريرَ صفحاتٍ بهويّة أدِيب:
 * - **الصفحةُ الأولى رأسُها لوحُ الهويّة** بمادّته كلِّها (التدرّجُ من الفولاذيّ إلى الكحليّ، والنقشُ، والشبكة) وعليه الشعارُ الأبيض،
 *   ونوعُ التقرير خافتًا، وعنوانُه كبيرًا، ووحدتُه وفترتُه. ثمّ على الورقة سطرُ «بإعداد…» ويومُ الإرسال.
 * - **وما بعدها شريطٌ رفيعٌ من اللوح** بالشعار والعنوان، فيُعرف من أيّ تقريرٍ هي ولو انفصلت.
 * - **الكتلُ تنساب**: عنوانُ القسم بختمٍ صغيرٍ من اللوح قبله (كختم القسم في البوّابة)، والنصُّ بحبر الورقة، **والأرقامُ كرتُ الرقم**:
 *   أوّلُها البطلُ قطعةٌ من اللوح ورقمُه أبيض، والبقيّةُ مصبوغةٌ بحدٍّ رفيع؛ والصورةُ بزاويةٍ مدوّرةٍ وتعليقٍ تحتها.
 * - **والقائمةُ** بنودٌ بختمٍ صغيرٍ من اللوح قبل كلّ بند (ختمُ العنوان مصغّرًا)، **والجدولُ** رأسُه مصبوغٌ بأسماء الأعمدة وصفوفُه
 *   بخيطٍ رفيعٍ تحت كلٍّ منها، وخاناتُه تلتفّ؛ وإن عبر الجدولُ إلى صفحةٍ تالية تكرّر رأسُه فوق ما بقي من صفوفه (محمد ٢٠٢٦-١٢-٠٨).
 * - **وفي قاع كلّ صفحة** خيطٌ ورقمُها («الصفحة 2 من 3») ووحدةُ التقرير.
 * عميليٌّ حصرًا (يمسّ DOM). **والحرفُ من رسّام الأوراق** (`lib/paper.ts`: الخطّ المضمَّن ومِزاتُ المدّ وسباقُ الخطّ) لا رسمٌ ثانٍ،
 * والمقاسُ مقاسُ ورقة البيان (A4 بـ300dpi تقريبًا) فتتّسع لها قطعةُ المعاينة نفسُها (`.ad-stm-page`).
 */
import { downloadBlob } from "@/lib/download";
import { imagesPdf } from "@/lib/pdf";
import { elongationRatio, fitSize, loadTemplate, openBlank, sealPaper, svgToDataUrl, wrap, FONT, WEIGHTS, type PageSize, type Piece } from "@/lib/paper";
import { blockFilled, listItems, tableShape, type ReportBlock, type ReportPaper } from "./doc";

export const REPORT_PAGE: PageSize = { w: 2551, h: 3579 };

/** ألوانُ الورقة من سلّم الهويّة (`tokens.css`): الورقةُ لا تتبع الوضعَ الداكن — تُطبع بيضاء */
const C = {
  from: "#5e88ab", // steel-400
  to: "#1e3350", // navy-800
  title: "#1e3350", // navy-800
  ink: "#33527a", // navy-600
  muted: "#5e779c", // navy-400
  tint: "#eff2f7", // navy-50
  hair: "#dde3ed", // navy-100
  white: "#ffffff",
  whiteSoft: "rgba(255,255,255,.86)",
  whiteFaint: "rgba(255,255,255,.66)",
};

/** المواضعُ بوحدات الورقة الكاملة، وتُضرب في `k` للمعاينة */
const L = {
  side: 200,
  cover: { h: 1220, logoW: 520, logoTop: 150, eyebrowY: 690, titleY: 860, titleSize: 140, titleMin: 92, titleLead: 1.32, lineSize: 58, lineGap: 70 },
  byY: 1390,
  firstTop: 1560,
  strip: { h: 250, logoW: 300, titleSize: 48 },
  top: 420,
  bottom: 3220,
  foot: { hairY: 3330, y: 3430, size: 42 },
  heading: { size: 82, lead: 1.4, before: 80, after: 40, mark: 34, markGap: 36 },
  text: { size: 58, lead: 104, after: 56 },
  figures: { h: 330, gap: 40, radius: 48, value: 128, valueMin: 70, label: 48, after: 72 },
  image: { maxH: 1320, minH: 700, radius: 48, caption: 44, captionGap: 64, after: 72 },
  // البندُ بمقاس النصّ وسطرِه، وختمُه نصفُ ختم العنوان؛ وبين البندين فسحةٌ أصغرُ من فسحة ما بعد القائمة
  list: { mark: 18, markGap: 34, gap: 16, after: 56 },
  // الخانةُ أصغرُ من النصّ قليلًا (الجدولُ يُقارَن لا يُقرأ)، ورأسُه بوزن العنوان
  table: { head: 44, size: 46, lead: 1.5, padX: 36, padY: 28, radius: 24, hair: 3, minShare: 0.14, maxShare: 0.6, after: 72 },
} as const;

const BOLD = WEIGHTS.bold;
const BODY = WEIGHTS.body;

/* ── الصور: المتّجهُ يُنقَش بمقاسه (لا يُصغَّر فيتكسّر)، والصورةُ تُجلب مرّة ────────────────────── */

async function loadVectorAt(src: string, w: number, h: number): Promise<HTMLImageElement | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`svg ${res.status}`);
    const svg = (await res.text()).replace(/<svg\b([^>]*)>/, (_m, attrs: string) =>
      `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, "")} width="${Math.round(w)}" height="${Math.round(h)}">`);
    return await loadTemplate(svgToDataUrl(svg));
  } catch {
    return await loadTemplate(src);
  }
}

/**
 * **صورةُ الدلو تُجلب بايتاتٍ ثمّ تُرسم** (٢٠٢٦-١٢-٠٥): رابطُها الموقَّع من نطاقٍ آخر، وصورةٌ من نطاقٍ آخر تُلوّث اللوحَ فيرفض
 * `toBlob` (فلا معاينةَ ولا PDF). فتُجلب بـCORS (الدلوُ يأذن لأصول الموقع بـGET) ويُرسم ما جاء بعنوانٍ محلّيّ (`blob:`) لا يلوّث.
 * و`no-store` لأنّ المتصفّح قد يخبّئ الصورةَ من `<img>` بلا رؤوس CORS فيُعيدها كذلك فتُردّ. وعنوانُ البيانات والمسارُ في الموقع كما هما.
 */
async function loadPhoto(src: string): Promise<HTMLImageElement | null> {
  if (!/^https?:/.test(src)) return loadTemplate(src);
  try {
    const res = await fetch(src, { mode: "cors", cache: "no-store" });
    if (!res.ok) throw new Error(`photo ${res.status}`);
    return await loadTemplate(URL.createObjectURL(await res.blob()));
  } catch (e) {
    console.error("[reports] photo", e);
    return null;
  }
}

const photos = new Map<string, Promise<HTMLImageElement | null>>();
const photo = (src: string) => {
  if (!photos.has(src)) photos.set(src, loadPhoto(src));
  return photos.get(src)!;
};

/* ── أشكالُ الهويّة على اللوح ─────────────────────────────────────────── */

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** مادّةُ اللوح في مستطيل: التدرّجُ والشبكةُ والنقش (والقصُّ لمن يمرّره مدوّرًا) */
async function plate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number, opts: { radius?: number; pattern?: boolean } = {}) {
  ctx.save();
  // القصُّ دائمًا: النقشُ أدناه أكبرُ من اللوح ويُقصّ على حدوده (الشريطُ الرفيع في الصفحات التالية لا زاويةَ له)
  if (opts.radius) roundRect(ctx, x, y, w, h, opts.radius); else { ctx.beginPath(); ctx.rect(x, y, w, h); }
  ctx.clip();
  const g = ctx.createLinearGradient(x + w, y, x, y + h);
  g.addColorStop(0, C.from);
  g.addColorStop(1, C.to);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // الشبكة: خليّةُ الهويّة بمقاس الورقة، خيوطٌ بيضاءُ خافتة
  const cell = 132 * k;
  ctx.strokeStyle = "rgba(255,255,255,.06)";
  ctx.lineWidth = Math.max(1, 2 * k);
  ctx.beginPath();
  for (let gx = x + w; gx > x; gx -= cell) { ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); }
  for (let gy = y + cell; gy < y + h; gy += cell) { ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); }
  ctx.stroke();
  if (opts.pattern !== false) {
    // **نقشٌ واحدٌ بطول الأرضية** (محمد ٢٠٢٦-١٢-٠٨: «الباترن مكرّر، أريده واحدًا… بطول الأرضية»): نسخةٌ واحدةٌ يملأ ارتفاعُها
    // اللوحَ من أعلاه إلى قاعه، في وسطه، ويُقصّ ما زاد عرضًا — لا صفوفٌ متراصّة، ولا شريطٌ في أعلاه وحده
    // بنسبته لا يُمطّ: يملأ الارتفاعَ في الرأس الكبير، ويملأ العرضَ في الشريط الرفيع، ويُقصّ الزائد
    const ph = Math.max(h, (287 / 1920) * w);
    const pw = (1920 / 287) * ph;
    const pat = await loadVectorAt("/brand/pattern-white.svg", pw, ph);
    if (pat) {
      ctx.globalAlpha = 0.04; // خفيفٌ تحت الكتابة: محمد ٢٠٢٦-١٢-٠٨ رأى ٠٫٠٨ «واضحًا بشكلٍ مزعجٍ للعين»
      ctx.drawImage(pat, x + (w - pw) / 2, y, pw, ph);
    }
  }
  ctx.restore();
}

/* ── التخطيط: الكتلُ قطعٌ بارتفاعاتها، والنصُّ يُقسم أسطرًا ────────────────────────────────── */

type THead = { kind: "thead"; cells: string[][]; widths: number[]; h: number };
type Item =
  | { kind: "heading"; lines: string[] }
  | { kind: "line"; text: string; last: boolean }
  | { kind: "figures"; items: { value: string; label: string }[] }
  | { kind: "image"; img: HTMLImageElement; caption: string; h: number }
  /** سطرٌ من بند: `first` أوّلُ سطوره (يحمل الختم)، و`end` آخرُها، و`last` آخرُ القائمة */
  | { kind: "li"; text: string; first: boolean; end: boolean; last: boolean }
  /** رأسُ الجدول، ويتكرّر فوق صفوفه في كلّ صفحةٍ يعبر إليها */
  | THead
  | { kind: "trow"; cells: string[][]; widths: number[]; h: number; head: THead; last: boolean };

function lineBreaker(ctx: CanvasRenderingContext2D, size: number, weight: number, maxW: number) {
  const ratio = elongationRatio(ctx, "تقرير أدِيب الشهري للجنة", size, weight);
  ctx.font = `${weight} ${size}px ${FONT}`;
  return (text: string) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return wrap(ctx, text, maxW / ratio);
  };
}

/**
 * **عرضُ الأعمدة بقدر ما فيها** (محمد ٢٠٢٦-١٢-٠٨): عمودُ «التاريخ» و«عدد الحضور» لا يأخذ ما يأخذه «النشاط». فلكلّ عمودٍ عرضُ أطول
 * ما فيه سطرًا واحدًا، لا يقلّ عن حدٍّ (فلا يصير عمودٌ خيطًا) ولا يزيد على حدّ (فلا يبتلع عمودٌ الجدول)، ثمّ تُوزَّع الورقةُ بنسبها.
 */
function tableOf(ctx: CanvasRenderingContext2D, t: { cols: string[]; rows: string[][] }, W: number, k: number): Item[] {
  const tb = L.table;
  const hs = tb.head * k, bs = tb.size * k, pad = tb.padX * k;
  const hr = elongationRatio(ctx, "تقرير أدِيب الشهري للجنة", hs, BOLD);
  const br = elongationRatio(ctx, "تقرير أدِيب الشهري للجنة", bs, BODY);
  const width = (text: string, size: number, weight: number, ratio: number) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return ctx.measureText(text).width * ratio;
  };
  const natural = t.cols.map((c, i) => Math.max(width(c, hs, BOLD, hr), ...t.rows.map((r) => width(r[i], bs, BODY, br))) + 2 * pad);
  const want = natural.map((v) => Math.min(Math.max(v, W * tb.minShare), W * tb.maxShare));
  const sum = want.reduce((a, b) => a + b, 0);
  const widths = want.map((v) => (v * W) / sum);
  const heads = widths.map((w) => lineBreaker(ctx, hs, BOLD, w - 2 * pad));
  const bodies = widths.map((w) => lineBreaker(ctx, bs, BODY, w - 2 * pad));
  const rowH = (cells: string[][], size: number) => 2 * tb.padY * k + Math.max(1, ...cells.map((c) => c.length)) * size * tb.lead;
  const headCells = t.cols.map((c, i) => heads[i](c));
  const head: THead = { kind: "thead", cells: headCells, widths, h: rowH(headCells, hs) };
  const rows = t.rows.map((r, ri): Item => {
    const cells = r.map((c, i) => (c ? bodies[i](c) : []));
    return { kind: "trow", cells, widths, h: rowH(cells, bs), head, last: ri === t.rows.length - 1 };
  });
  return [head, ...rows];
}

async function itemsOf(ctx: CanvasRenderingContext2D, blocks: ReportBlock[], k: number): Promise<Item[]> {
  const W = (REPORT_PAGE.w - 2 * L.side) * k;
  const head = lineBreaker(ctx, L.heading.size * k, BOLD, W - (L.heading.mark + L.heading.markGap) * k);
  const body = lineBreaker(ctx, L.text.size * k, BODY, W);
  const bullet = lineBreaker(ctx, L.text.size * k, BODY, W - (L.list.mark + L.list.markGap) * k);
  const out: Item[] = [];
  for (const b of blocks.filter(blockFilled)) {
    if (b.kind === "heading") out.push({ kind: "heading", lines: head(b.text.trim()) });
    else if (b.kind === "text") {
      const paras = b.text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
      paras.forEach((p, pi) => {
        const lines = body(p);
        lines.forEach((text, i) => out.push({ kind: "line", text, last: i === lines.length - 1 && pi === paras.length - 1 }));
      });
    } else if (b.kind === "figures") out.push({ kind: "figures", items: b.items.filter((f) => f.value.trim() || f.label.trim()).slice(0, 4) });
    else if (b.kind === "image" && b.src) {
      const img = await photo(b.src);
      if (!img) continue;
      const h = Math.min(L.image.maxH * k, (W * img.naturalHeight) / Math.max(1, img.naturalWidth));
      out.push({ kind: "image", img, caption: b.caption.trim(), h });
    } else if (b.kind === "list") {
      const items = listItems(b.items);
      items.forEach((t, ii) => {
        const lines = bullet(t);
        lines.forEach((text, i) => out.push({ kind: "li", text, first: i === 0, end: i === lines.length - 1, last: ii === items.length - 1 }));
      });
    } else if (b.kind === "table") {
      const t = tableShape(b);
      if (t.cols.length && t.rows.length) out.push(...tableOf(ctx, t, W, k));
    }
  }
  return out;
}

function heightOf(it: Item, k: number): number {
  if (it.kind === "heading") return it.lines.length * L.heading.size * L.heading.lead * k + L.heading.after * k;
  if (it.kind === "line") return L.text.lead * k + (it.last ? L.text.after * k : 0);
  if (it.kind === "figures") return (L.figures.h + L.figures.after) * k;
  if (it.kind === "li") return L.text.lead * k + (it.end ? (it.last ? L.list.after : L.list.gap) * k : 0);
  if (it.kind === "thead") return it.h;
  if (it.kind === "trow") return it.h + (it.last ? L.table.after * k : 0);
  return it.h + (it.caption ? L.image.captionGap * k : 0) + L.image.after * k;
}

/**
 * يوزّع القطعَ على الصفحات: لا يبقى عنوانٌ وحيدًا في ذيل صفحة، والصورةُ والأرقامُ لا تنقسم. **والجدولُ ينقسم بين صفوفه لا داخلها**:
 * رأسُه لا يبقى وحيدًا (يصحب صفَّه الأوّل)، والصفُّ الذي يعبر إلى صفحةٍ جديدة يسبقه رأسُه مكرّرًا (محمد ٢٠٢٦-١٢-٠٨).
 */
function paginate(items: Item[], k: number): Item[][] {
  const pages: Item[][] = [[]];
  let y = L.firstTop * k;
  const bottom = L.bottom * k;
  items.forEach((it, i) => {
    const page = pages[pages.length - 1];
    const before = it.kind === "heading" && page.length ? L.heading.before * k : 0;
    let need = before + heightOf(it, k);
    // العنوانُ يصحب ما بعده: سطرٌ أو قطعة
    if (it.kind === "heading" && items[i + 1]) {
      const next = items[i + 1];
      // قبل الجدول يصحب العنوانُ رأسَه وصفَّه الأوّل، فلا يُفصل عن جدوله
      need += next.kind === "thead" ? heightOf(next, k) + (items[i + 2] ? heightOf(items[i + 2], k) : 0) : Math.min(heightOf(next, k), 2 * L.text.lead * k);
    }
    if (it.kind === "thead" && items[i + 1]) need += heightOf(items[i + 1], k);
    // الصورةُ لا تهجر صفحةً فيها متّسعٌ معقول: تقصر إلى ما بقي (لا تقلّ عن ثلث ارتفاعها الأقصى) بدل أن تترك بياضًا
    if (it.kind === "image" && y + need > bottom && page.length) {
      const room = bottom - y - (it.caption ? L.image.captionGap * k : 0) - L.image.after * k;
      if (room >= L.image.minH * k) { it.h = room; need = heightOf(it, k); }
    }
    if (y + need > bottom && page.length) {
      if (it.kind === "trow") {
        pages.push([it.head, it]);
        y = L.top * k + heightOf(it.head, k) + heightOf(it, k);
        return;
      }
      pages.push([it]);
      y = L.top * k + heightOf(it, k);
      return;
    }
    page.push(it);
    y += before + heightOf(it, k);
  });
  return pages;
}

/* ── الرسم ─────────────────────────────────────────────────────────────── */

async function drawCover(ctx: CanvasRenderingContext2D, pieces: Piece[], doc: ReportPaper, k: number, oldCover = false) {
  const W = REPORT_PAGE.w * k;
  const right = (REPORT_PAGE.w - L.side) * k;
  const cv = L.cover;
  await plate(ctx, 0, 0, W, cv.h * k, k);
  const logoH = (1080 / 1841.8) * cv.logoW * k;
  const logo = await loadVectorAt("/brand/logo-horizontal-white.svg", cv.logoW * k, logoH);
  if (logo) ctx.drawImage(logo, right - cv.logoW * k, cv.logoTop * k, cv.logoW * k, logoH);

  // «آخر» لا يُطبع فوق العنوان (محمد ٢٠٢٦-١٢-٠٧): لا سطرَ هناك، والعنوانُ في موضعه لا يصعد
  /**
   * **الغلافُ لا يكرّر عنوانه** (محمد ٢٠٢٦-١٢-٠٨): الشهريُّ كان يقول «التقرير الشهري» فوق «التقرير الشهري لنوفمبر 2026» وتحته
   * «لجنة التصوير، نوفمبر 2026». فالسطرُ فوق العنوان يسقط إن بدأ العنوانُ به، والشهرُ يسقط من سطر الوحدة إن كان في العنوان. وإن بقي
   * قيل «عن نوفمبر 2026»: هو الشهرُ الذي يتكلّم عنه التقرير، لا يومُ إرساله المكتوبُ بجانب «بإعداد».
   */
  const eyebrow = doc.eyebrow && (oldCover || !doc.title.startsWith(doc.eyebrow)) ? doc.eyebrow : null;
  const period = doc.period && (oldCover || !doc.title.includes(doc.period)) ? (oldCover ? doc.period : `عن ${doc.period}`) : null;
  if (eyebrow) pieces.push({ text: eyebrow, x: right, y: cv.eyebrowY * k, size: cv.lineSize * k, weight: BODY, color: C.whiteFaint, anchor: "start" });
  // العنوانُ سطرٌ بمقاسه الكامل، فإن طال التفّ إلى سطرين بمقاسٍ أصغر
  const maxW = (REPORT_PAGE.w - 2 * L.side) * k;
  let size = cv.titleSize * k;
  let lines = lineBreaker(ctx, size, BOLD, maxW)(doc.title);
  while (lines.length > 2 && size > cv.titleMin * k) {
    size -= 8 * k;
    lines = lineBreaker(ctx, size, BOLD, maxW)(doc.title);
  }
  lines = lines.slice(0, 2);
  lines.forEach((t, i) => pieces.push({ text: t, x: right, y: cv.titleY * k + i * size * cv.titleLead, size, weight: BOLD, color: C.white, anchor: "start" }));
  const after = cv.titleY * k + (lines.length - 1) * size * cv.titleLead + cv.lineGap * k + cv.lineSize * k;
  const line = [doc.unit, period].filter(Boolean).join("، ");
  pieces.push({ text: line, x: right, y: after, size: fitSize(ctx, line, maxW, cv.lineSize * k, BODY, 36 * k), weight: BODY, color: C.whiteSoft, anchor: "start" });

  // على الورقة: من أعدّه ويومُ إرساله
  pieces.push({ text: doc.by, x: right, y: L.byY * k, size: fitSize(ctx, doc.by, maxW * 0.66, 50 * k, BODY, 34 * k), weight: BODY, color: C.muted, anchor: "start" });
  if (doc.date) {
    ctx.font = `${BODY} ${50 * k}px ${FONT}`;
    pieces.push({ text: doc.date, x: L.side * k + ctx.measureText(doc.date).width * 1.08, y: L.byY * k, size: 50 * k, weight: BODY, color: C.muted, anchor: "start" });
  }
  ctx.fillStyle = C.hair;
  ctx.fillRect(L.side * k, (L.byY + 60) * k, maxW, Math.max(1, 3 * k));
}

async function drawStrip(ctx: CanvasRenderingContext2D, pieces: Piece[], doc: ReportPaper, k: number) {
  const W = REPORT_PAGE.w * k;
  const s = L.strip;
  await plate(ctx, 0, 0, W, s.h * k, k);
  const right = (REPORT_PAGE.w - L.side) * k;
  const logoH = (1080 / 1841.8) * s.logoW * k;
  const logo = await loadVectorAt("/brand/logo-horizontal-white.svg", s.logoW * k, logoH);
  if (logo) ctx.drawImage(logo, right - s.logoW * k, (s.h * k - logoH) / 2, s.logoW * k, logoH);
  const maxW = (REPORT_PAGE.w - 2 * L.side - s.logoW - 120) * k;
  const size = fitSize(ctx, doc.title, maxW, s.titleSize * k, BOLD, 32 * k);
  ctx.font = `${BOLD} ${size}px ${FONT}`;
  const w = Math.min(maxW, ctx.measureText(doc.title).width * 1.08);
  pieces.push({ text: doc.title, x: L.side * k + w, y: (s.h * k) / 2 + size * 0.36, size, weight: BOLD, color: C.whiteSoft, anchor: "start" });
}

function drawFoot(ctx: CanvasRenderingContext2D, pieces: Piece[], doc: ReportPaper, page: number, total: number, k: number) {
  const f = L.foot;
  const right = (REPORT_PAGE.w - L.side) * k;
  ctx.fillStyle = C.hair;
  ctx.fillRect(L.side * k, f.hairY * k, (REPORT_PAGE.w - 2 * L.side) * k, Math.max(1, 3 * k));
  pieces.push({ text: doc.unit, x: right, y: f.y * k, size: f.size * k, weight: BODY, color: C.muted, anchor: "start" });
  // معاينةٌ مؤقّتة (٢٠٢٦-١٢-٠٨): `?foot=empty` يترك يسارَ التذييل فارغًا في الصفحة الواحدة بدل «نادي أدِيب» — تُحذف بعد قرار محمد
  const emptyFoot = process.env.NODE_ENV !== "production" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("foot") === "empty";
  const folio = total > 1 ? `الصفحة ${page} من ${total}` : emptyFoot ? "" : "نادي أدِيب";
  ctx.font = `${BODY} ${f.size * k}px ${FONT}`;
  if (folio) pieces.push({ text: folio, x: L.side * k + ctx.measureText(folio).width * 1.08, y: f.y * k, size: f.size * k, weight: BODY, color: C.muted, anchor: "start" });
}

async function drawItems(ctx: CanvasRenderingContext2D, pieces: Piece[], items: Item[], top: number, k: number) {
  const right = (REPORT_PAGE.w - L.side) * k;
  const left = L.side * k;
  const W = right - left;
  let y = top;
  for (const [i, it] of items.entries()) {
    if (it.kind === "heading") {
      const h = L.heading;
      if (i) y += h.before * k;
      const size = h.size * k;
      // ختمُ القسم: مربّعٌ صغيرٌ من مادّة اللوح قبل العنوان
      await plate(ctx, right - h.mark * k, y + size * 0.66 - (h.mark * k) / 2, h.mark * k, h.mark * k, k, { radius: 10 * k, pattern: false });
      it.lines.forEach((t, li) => pieces.push({ text: t, x: right - (h.mark + h.markGap) * k, y: y + size + li * size * h.lead, size, weight: BOLD, color: C.title, anchor: "start" }));
      y += heightOf(it, k);
    } else if (it.kind === "line") {
      pieces.push({ text: it.text, x: right, y: y + L.text.size * k * 1.1, size: L.text.size * k, weight: BODY, color: C.ink, anchor: "start" });
      y += heightOf(it, k);
    } else if (it.kind === "li") {
      const li = L.list;
      const size = L.text.size * k;
      // ختمُ البند: ختمُ العنوان مصغّرًا، على خطّ وسط الحروف في أوّل سطوره
      if (it.first) await plate(ctx, right - li.mark * k, y + size * 0.78 - (li.mark * k) / 2, li.mark * k, li.mark * k, k, { radius: 5 * k, pattern: false });
      pieces.push({ text: it.text, x: right - (li.mark + li.markGap) * k, y: y + size * 1.1, size, weight: BODY, color: C.ink, anchor: "start" });
      y += heightOf(it, k);
    } else if (it.kind === "thead" || it.kind === "trow") {
      const tb = L.table;
      const isHead = it.kind === "thead";
      const size = (isHead ? tb.head : tb.size) * k;
      if (isHead) {
        ctx.save();
        roundRect(ctx, left, y, W, it.h, tb.radius * k);
        ctx.fillStyle = C.tint;
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = C.hair;
        ctx.fillRect(left, y + it.h - Math.max(1, tb.hair * k), W, Math.max(1, tb.hair * k));
      }
      // الأعمدةُ من اليمين، والخانةُ من حافّتها اليمنى بحشوتها
      let edge = right;
      it.cells.forEach((lines, ci) => {
        lines.forEach((t, li) => pieces.push({ text: t, x: edge - tb.padX * k, y: y + tb.padY * k + size + li * size * tb.lead, size, weight: isHead ? BOLD : BODY, color: isHead ? C.title : C.ink, anchor: "start" }));
        edge -= it.widths[ci];
      });
      y += heightOf(it, k);
    } else if (it.kind === "figures") {
      const f = L.figures;
      const n = it.items.length;
      const tw = (W - f.gap * k * (n - 1)) / n;
      for (const [fi, fig] of it.items.entries()) {
        const x = right - (fi + 1) * tw - fi * f.gap * k;
        const hero = fi === 0;
        if (hero) await plate(ctx, x, y, tw, f.h * k, k, { radius: f.radius * k });
        else {
          ctx.save();
          roundRect(ctx, x, y, tw, f.h * k, f.radius * k);
          ctx.fillStyle = C.tint;
          ctx.fill();
          ctx.lineWidth = Math.max(1, 3 * k);
          ctx.strokeStyle = C.hair;
          ctx.stroke();
          ctx.restore();
        }
        const cx = x + tw / 2;
        const vs = fitSize(ctx, fig.value, tw - 80 * k, f.value * k, BOLD, f.valueMin * k);
        pieces.push({ text: fig.value, x: cx, y: y + 60 * k + vs * 0.95, size: vs, weight: BOLD, color: hero ? C.white : C.title, anchor: "middle" });
        const ls = fitSize(ctx, fig.label, tw - 60 * k, f.label * k, BODY, 30 * k);
        pieces.push({ text: fig.label, x: cx, y: y + (f.h - 62) * k, size: ls, weight: BODY, color: hero ? C.whiteSoft : C.muted, anchor: "middle" });
      }
      y += heightOf(it, k);
    } else {
      const im = L.image;
      // **الصورةُ كاملةً لا جزءًا منها** (محمد ٢٠٢٦-١٢-٠٨: الطوليّةُ كان لا يظهر منها إلّا جزء): إطارُها بنسبتها نفسِها، فإن كانت
      // أضيقَ من السطر (طوليّةٌ بلغت أقصى الارتفاع) ضاق إطارُها وتوسّط. والعريضةُ تملأ السطرَ كما كانت.
      const ratio = it.img.naturalWidth / Math.max(1, it.img.naturalHeight);
      const fw = Math.min(W, it.h * ratio);
      const fx = left + (W - fw) / 2;
      ctx.save();
      roundRect(ctx, fx, y, fw, it.h, im.radius * k);
      ctx.clip();
      const s = Math.max(fw / it.img.naturalWidth, it.h / it.img.naturalHeight);
      const dw = it.img.naturalWidth * s, dh = it.img.naturalHeight * s;
      ctx.drawImage(it.img, fx + (fw - dw) / 2, y + (it.h - dh) / 2, dw, dh);
      ctx.restore();
      // التعليقُ يبدأ من حافّة الصورة لا من حافّة الصفحة، ويتّسع إلى حافّة الصفحة المقابلة إن طال
      if (it.caption) pieces.push({ text: it.caption, x: fx + fw, y: y + it.h + im.captionGap * k * 0.85, size: fitSize(ctx, it.caption, (W + fw) / 2, im.caption * k, BODY, 30 * k), weight: BODY, color: C.muted, anchor: "start" });
      y += heightOf(it, k);
    }
  }
}

/** يرسم التقريرَ صفحاتٍ (Blob لكلّ صفحة). `k` نسبةُ الرسم: 1 للتنزيل، وأصغر للمعاينة. */
export async function renderReport(doc: ReportPaper, opts: { k?: number; type?: "image/png" | "image/jpeg"; oldCover?: boolean } = {}): Promise<Blob[]> {
  const k = opts.k ?? 1;
  const type = opts.type ?? "image/png";
  const page: PageSize = { w: Math.round(REPORT_PAGE.w * k), h: Math.round(REPORT_PAGE.h * k) };
  const probe = await openBlank(page);
  const pages = paginate(await itemsOf(probe, doc.blocks, k), k);
  probe.canvas.width = 0;
  const out: Blob[] = [];
  for (let pi = 0; pi < pages.length; pi++) {
    const ctx = await openBlank(page);
    ctx.fillStyle = C.white;
    ctx.fillRect(0, 0, page.w, page.h);
    const pieces: Piece[] = [];
    if (pi === 0) await drawCover(ctx, pieces, doc, k, opts.oldCover);
    else await drawStrip(ctx, pieces, doc, k);
    await drawItems(ctx, pieces, pages[pi], (pi === 0 ? L.firstTop : L.top) * k, k);
    drawFoot(ctx, pieces, doc, pi + 1, pages.length, k);
    out.push(await sealPaper(ctx, pieces, page, type, 0.9));
  }
  return out;
}

/** اسمُ الملفّ: «التقرير الشهري لنوفمبر 2026، لجنة التصوير.pdf» */
const fileName = (doc: ReportPaper) => `${doc.title}، ${doc.unit}`.replace(/[\\/:*?"<>|]+/g, " ").trim();

/** يرسم التقريرَ بمقاسه الكامل ويُنزّله PDF (صفحاتُه صورٌ بنسبة الورقة). يُعيد عدد الصفحات. */
export async function downloadReport(doc: ReportPaper): Promise<number> {
  const jpegs = await renderReport(doc, { type: "image/jpeg" });
  const images = await Promise.all(jpegs.map(async (b) => ({ jpeg: new Uint8Array(await b.arrayBuffer()), size: REPORT_PAGE })));
  downloadBlob(imagesPdf(images, { w: 595.28, h: (595.28 * REPORT_PAGE.h) / REPORT_PAGE.w }), `${fileName(doc)}.pdf`, "تقرير.pdf");
  return images.length;
}

/** كم صفحةً يأخذ التقرير — بالتخطيط نفسه بلا رسم (يُحفظ مع الإرسال) */
export async function countReportPages(doc: ReportPaper): Promise<number> {
  const probe = await openBlank({ w: 10, h: 10 });
  const n = paginate(await itemsOf(probe, doc.blocks, 1), 1).length;
  probe.canvas.width = 0;
  return n;
}
