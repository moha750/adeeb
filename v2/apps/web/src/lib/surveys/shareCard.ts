/**
 * **صورةُ رابط الاستبيان** (محمد ٢٠٢٦-١٢-٠٢: «أفضّل أن تتغيّر الصورةُ بحسب الاستبيان»). كان رابطُ كلّ استبيانٍ يخرج في المحادثات بصورة
 * أدِيب العامّة، فلا تقول البطاقةُ ما وراءها. فصار لكلّ استبيانٍ وجهُه: **لوحُ الهويّة نفسُه** (تدرّجُها والشبكةُ الكامنة والنقش)، والشعارُ
 * في رأسه، وعنوانُ الاستبيان كبيرًا، وحقائقُه (عددُ الأسئلة والمدّة) في قاعه كما يراها المشارك في صفحته.
 *
 * **لماذا تُرسم في المتصفّح لا في الخادم:** رسّامُ الخادم المضمَّن في Next (`next/og`) لا يصل حروفَ العربيّة بقياسها الصحيح فتتباعد الكلمات،
 * ويُسقط الشدّة؛ والمتصفّحُ يشكّلها كما يشكّل الصفحةَ نفسها، بخطّي الهويّة (Lyon للعربيّة وEras للأرقام) المحمّلين فيها.
 * فتُرسم في المحرّر عند الحفظ، وتُرفع صورةً ثابتةً يقرؤها الرابط.
 *
 * المقاسُ ١٢٠٠×٦٣٠ (مواصفةُ `public/share/README.md`)، والنصُّ كبيرٌ لأنّ البطاقة تُعرض بعرض ٣٠٠ بكسل في قائمة المحادثات.
 */

export const SHARE_W = 1200;
export const SHARE_H = 630;

/**
 * **الألوانُ من رموز الهويّة نفسها** تُقرأ من الصفحة ساعةَ الرسم (`tokens.css`)، لا تُنسخ قيمًا هنا: التدرّجُ steel-400 ← navy-800
 * (`--grad-primary`)، والحبرُ steel-50/100. والشفوفُ نسبُ اللوح: الشبكة ١٥٪ (`--ad-plate-mesh`)، والنقش ٧٫٥٪ (`--ad-plate-naqsh`)،
 * وزجاجُ الرمز ١٠٪ وحدُّه ٢٢٪ (`--ad-plate-veil`، `--ad-plate-hair`).
 */
const tone = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const MESH_ALPHA = 0.15;
const MESH_CELL = 44;
const NAQSH_ALPHA = 0.075;
const NAQSH_W = 1522;
const VEIL_ALPHA = 0.1;
const HAIR_ALPHA = 0.22;

const PAD = 72;
const FONT = '"Lyon Arabic"';

/** حقيقةٌ برمزها: `icon` نصُّ SVG بلون الحبر (`shareIcon`) */
export type ShareFact = { icon: string; text: string };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error(`تعذّر تحميل ${src}`));
    img.src = src;
  });
}

/** ملفُّ SVG من الموقع يُقرأ نصًّا ثمّ يُحمَّل: الشعارُ بمساره لم يكتمل تحميلُه في <img> خارج الصفحة (١٢-٠٣)، ونصُّه يُحمَّل في الحال */
async function loadSvg(src: string): Promise<HTMLImageElement> {
  const text = await (await fetch(src)).text();
  return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
}

/** يقطع العنوانَ أسطرًا بعرضٍ أقصى (بالكلمات، والمتصفّحُ يشكّل كلَّ سطرٍ كاملًا) */
function lines(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > max) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

/** أكبرُ مقاسٍ يُبقي العنوانَ في سطرين، فإن طال فثلاثة؛ وما زاد على الثلاثة يُختصر */
function fitTitle(ctx: CanvasRenderingContext2D, title: string, max: number): { size: number; rows: string[] } {
  const sizes = [96, 88, 80, 72, 64, 58];
  for (const limit of [2, 3]) {
    for (const size of sizes) {
      ctx.font = `700 ${size}px ${FONT}`;
      const rows = lines(ctx, title, max);
      if (rows.length <= limit) return { size, rows };
    }
  }
  const size = sizes[sizes.length - 1];
  ctx.font = `700 ${size}px ${FONT}`;
  const rows = lines(ctx, title, max).slice(0, 3);
  let last = rows[2];
  while (last && ctx.measureText(`${last}…`).width > max) last = last.split(" ").slice(0, -1).join(" ");
  rows[2] = `${last}…`;
  return { size, rows };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * يرسم الصورةَ على لوحٍ بمقاسها. `facts` حقائقُ الصفحة نفسُها (`facts()` في غرفة الاستبيان)، ورمزُ كلٍّ منها SVG نصّيّ.
 */
export async function drawShareCard(canvas: HTMLCanvasElement, { title, facts }: { title: string; facts: ShareFact[] }) {
  canvas.width = SHARE_W;
  canvas.height = SHARE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("لا لوحَ رسم");
  // الخطّان يُحمَّلان قبل القياس: لو قيس العنوانُ بخطّ المتصفّح البديل لانقطعت أسطرُه في غير موضعها
  await Promise.all([document.fonts.load(`700 96px ${FONT}`, title), document.fonts.load(`500 34px ${FONT}`, "نحو 5 دقائق")]);

  // ١) اللوح: التدرّج
  const INK = tone("--steel-50");
  const INK_2 = tone("--steel-100");
  const g = ctx.createLinearGradient(0, 0, SHARE_W, SHARE_H);
  g.addColorStop(0, tone("--steel-400"));
  g.addColorStop(1, tone("--navy-800"));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SHARE_W, SHARE_H);

  // ٢) الشبكةُ الكامنة تذوب نحو القاع (قناعُ `.ad-plate::before`)
  const mesh = document.createElement("canvas");
  mesh.width = SHARE_W;
  mesh.height = SHARE_H;
  const m = mesh.getContext("2d");
  if (m) {
    m.fillStyle = INK;
    m.globalAlpha = MESH_ALPHA;
    for (let x = 0; x <= SHARE_W; x += MESH_CELL) m.fillRect(x, 0, 1, SHARE_H);
    for (let y = 0; y <= SHARE_H; y += MESH_CELL) m.fillRect(0, y, SHARE_W, 1);
    m.globalAlpha = 1;
    m.globalCompositeOperation = "destination-in";
    const mask = m.createLinearGradient(0, 0, SHARE_W, SHARE_H);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop(0.45, "rgba(0,0,0,0.4)");
    mask.addColorStop(0.8, "rgba(0,0,0,0)");
    m.fillStyle = mask;
    m.fillRect(0, 0, SHARE_W, SHARE_H);
    ctx.drawImage(mesh, 0, 0);
  }

  // ٣) النقشُ والشعار
  const [naqsh, logo] = await Promise.all([loadSvg("/brand/pattern-white.svg"), loadSvg("/brand/logo-horizontal-white.svg")]);
  const nh = (naqsh.naturalHeight / naqsh.naturalWidth) * NAQSH_W;
  ctx.globalAlpha = NAQSH_ALPHA;
  ctx.drawImage(naqsh, (SHARE_W - NAQSH_W) / 2, 0, NAQSH_W, nh);
  ctx.globalAlpha = 1;
  const lh = 116;
  const lw = (logo.naturalWidth / logo.naturalHeight) * lh;
  ctx.drawImage(logo, SHARE_W - PAD - lw, PAD - 16, lw, lh);

  // ٤) العنوان: من جهة البداية (اليمين)، كبيرًا، فوق الحقائق
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  const { size, rows } = fitTitle(ctx, title.trim(), SHARE_W - PAD * 2);
  ctx.font = `700 ${size}px ${FONT}`;
  const lead = Math.round(size * 1.32);
  const box = 64;
  const factsTop = SHARE_H - PAD - box;
  const bottom = factsTop - 48;
  rows.forEach((row, i) => ctx.fillText(row, SHARE_W - PAD, bottom - (rows.length - 1 - i) * lead));

  // ٥) الحقائق: رمزٌ في زجاجه ثمّ نصُّه، من اليمين
  let x = SHARE_W - PAD;
  ctx.font = `500 34px ${FONT}`;
  for (const f of facts) {
    roundRect(ctx, x - box, factsTop, box, box, 16);
    ctx.fillStyle = INK;
    ctx.globalAlpha = VEIL_ALPHA;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = HAIR_ALPHA;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    // رمزٌ تعذّر تحميله لا يُسقط الصورة: يبقى مربّعُه وحده
    const icon = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(f.icon)}`).catch(() => null);
    if (icon) ctx.drawImage(icon, x - box + 15, factsTop + 15, 34, 34);
    ctx.fillStyle = INK_2;
    ctx.fillText(f.text, x - box - 18, factsTop + 44);
    x -= box + 18 + ctx.measureText(f.text).width + 44;
  }
}

/**
 * الصورةُ ملفَّ JPEG للرفع (محمد ١٢-٠٣): كانت PNG بـ٨١٧ كيلوبايت فتأخّرت معاينةُ الرابط في الواتساب نحو دقيقة، وبـJPEG
 * بجودة ٠٫٨٨ صارت نحو ٦٥ كيلوبايت بلا فرقٍ تراه العين.
 */
export const SHARE_TYPE = "image/jpeg";
export function shareCardBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("تعذّر حفظ الصورة"))), SHARE_TYPE, 0.88));
}
