/**
 * **ورقةُ الإنذار: «التذكرة»** (اعتمدها محمد ٢٠٢٦-١٢-٠٥ من ثلاثة توجّهاتٍ مبنيّة بعد أن رأتها الموارد البشريّة؛ `v2/DESIGN.md`).
 * إعادةُ بناءٍ من الصفر بعد «القالب لا يعجبني… نريد إعادة بناء التصميم نفسه»: لا صورةَ قالبٍ تُرسم فوقها، بل الورقةُ كلُّها من لغة
 * الهويّة (اللوح بتدرّجه وشبكته ونقشه، والورقةُ البيضاء بحبرها)، وكعبٌ من اللوح على جهة البداية بطول الورقة يحمل رتبةَ الإنذار
 * كبيرةً وتاريخَه، كتذكرة السجلّ في البوّابة.
 *
 * **وهي الورقةُ الوحيدة لكلّ إنذارٍ حقيقيّ**: التنزيلُ من غرفة الإنذارات ومن نافذة الإصدار، والإرسالُ عبر واتساب، وخطابُ العضو
 * في «عضويّتي». والموقّعون يُكتبون من البيانات لا من الصورة: من ثُبّت يومَ الصدور (`member_warning_signers`، يقرؤه
 * `warningSigners`). ورُفض التوجّهان الآخران («اللوحُ رأسًا» و«بلون معناه») والقالبُ القديم المرسومُ فيه الاسمان (`letter.ts`).
 * نصُّ الورقة من `message.ts` كما هو، فلا ينحرف المكتوبُ عن المُرسَل.
 */
import { fmtDate } from "@/lib/dates";
import { elongationRatio, openBlank, sealPaper, wrap, FONT, WEIGHTS, type PageSize, type Piece } from "@/lib/paper";
import { downloadBlob } from "@/lib/download";
import { warningSigners } from "@/app/dashboard/members/warnings/signers";
import { greeting, letterParagraphs, salutation, signature, type WarningLetter } from "./message";
import { ordinalBare, ordinalWord } from "./vocab";

/** موقّعٌ كما حُفظ يومَ الإصدار: منصبُه بجنسه، واسمُه، وتوقيعُه (صورةٌ مضمَّنة أو مسارُ عيّنة) */
export type SheetSigner = { title: string; name: string | null; signature?: string | null; /** معاينة: مكانُ التوقيع موسومًا حين لم يُرفع (لا يُخترع توقيع) */ spot?: boolean };

const K = 2;
const WHITE = "white";
const BASE = { w: 1240, h: 1754 };
const PAGE: PageSize = { w: BASE.w * K, h: BASE.h * K };

const tone = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });
}
async function loadSvg(src: string): Promise<HTMLImageElement | null> {
  try {
    const text = await (await fetch(src)).text();
    return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`);
  } catch {
    return null;
  }
}

/** التوقيعُ صورةٌ أو SVG (عيّناتُ المعاينة) */
function loadSvgOrImage(src: string): Promise<HTMLImageElement | null> {
  return src.endsWith(".svg") ? loadSvg(src) : loadImage(src);
}

/**
 * **مستطيلُ الحبر في صورة التوقيع** بوحدات الصورة نفسِها: المرفوعُ مقصوصٌ بهامش، والمرسومُ القصيرُ في وسط لوحةٍ أوسعَ منه، والعيّناتُ
 * بلوحاتها؛ فالمقاسُ يُحسب على الحبر لا على اللوحة. يُقرأ على نسخةٍ مصغّرة (أطولُ ضلعٍ ٥١٢) فلا يُثقل الرسم، وإن تعذّرت القراءةُ
 * فالصورةُ كلُّها.
 */
function inkBounds(img: HTMLImageElement): { x: number; y: number; w: number; h: number } {
  const W = img.naturalWidth, H = img.naturalHeight;
  const all = { x: 0, y: 0, w: W, h: H };
  const s = Math.min(1, 512 / Math.max(W, H));
  const cw = Math.max(1, Math.round(W * s)), ch = Math.max(1, Math.round(H * s));
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) return all;
  try {
    x.drawImage(img, 0, 0, cw, ch);
    const a = x.getImageData(0, 0, cw, ch).data;
    let x0 = cw, y0 = ch, x1 = -1, y1 = -1;
    for (let y = 0; y < ch; y++) for (let i = 0; i < cw; i++) {
      if (a[(y * cw + i) * 4 + 3] < 32) continue;
      if (i < x0) x0 = i;
      if (i > x1) x1 = i;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0) return all;
    return { x: x0 / s, y: y0 / s, w: (x1 - x0 + 1) / s, h: (y1 - y0 + 1) / s };
  } catch {
    return all;
  }
}

/**
 * **مقاسُ التوقيع على الورقة** (محمد ٢٠٢٦-١٢-٠٦: «توقيعان متجاوران بالثقل نفسِه، كأنّ شخصين وقّعا بالقلم نفسِه»). كان كلُّ توقيعٍ يُحتوى
 * في مربّعٍ ثابت (110 × 221)، فالعريضُ المسطّح يحكمه العرضُ فيصغر، والطويلُ المضغوط يحكمه الارتفاعُ فيكبر حتى يبدو صاحبُه وقّع بقلمٍ
 * آخر. فصار **الجذرُ التربيعيّ لمساحة صندوق الحبر قيمةً واحدةً لكلّ توقيع** (`area`)، ضمن حدٍّ أقصى للعرض والارتفاع. جُرّبت ثلاثةُ
 * مقاييس على توقيع محمد (عرضُه ضعفا ارتفاعه) وعيّنةٍ طويلةٍ مضغوطة وأخرى مسطّحة: **ارتفاعُ الحبر** يجعل المضغوطَ صغيرًا بجانب العريض
 * (حلقةٌ واحدةٌ بارتفاع سطر)، والمربّعُ الثابت يعكس ذلك، **والمساحةُ** تعطي كلًّا حصّتَه من الورقة نفسَها فيتقارب ما يُرى من الحبر.
 * والحدّان يحفظان المكان: العرضُ يتجاوز الخطَّ قليلًا ولا يبلغ الختم، والارتفاعُ لا يصعد إلى الاسم.
 */
const SIGN = { area: 140, maxW: 300, maxH: 140 } as const;

/** صورةٌ بيضاء مصبوغةٌ بلونٍ (الشعارُ الأبيض كحليًّا على البياض) */
function tinted(img: HTMLImageElement, w: number, h: number, color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const x = c.getContext("2d");
  if (x) {
    x.drawImage(img, 0, 0, w, h);
    x.globalCompositeOperation = "source-in";
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
  }
  return c;
}

/** مادّةُ اللوح في مستطيل: التدرّج، والشبكةُ الكامنة تذوب، والنقش */
function plate(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, from: string, to: string, ink: string, naqsh: HTMLImageElement | null, naqshAlpha = 0.075) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const g = ctx.createLinearGradient(x + w, y, x, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // الشبكة: خليّةُ 44 بمقاس الورقة، تذوب من جهة البداية
  const cell = 44 * K;
  const mesh = document.createElement("canvas");
  mesh.width = Math.ceil(w);
  mesh.height = Math.ceil(h);
  const m = mesh.getContext("2d");
  if (m) {
    m.fillStyle = ink;
    m.globalAlpha = 0.15;
    for (let i = 0; i <= w; i += cell) m.fillRect(w - i, 0, K, h);
    for (let j = 0; j <= h; j += cell) m.fillRect(0, j, w, K);
    m.globalAlpha = 1;
    m.globalCompositeOperation = "destination-in";
    const mask = m.createLinearGradient(w, 0, 0, h);
    mask.addColorStop(0, "black");
    mask.addColorStop(0.5, "hsl(0 0% 0% / 0.35)");
    mask.addColorStop(0.9, "transparent");
    m.fillStyle = mask;
    m.fillRect(0, 0, w, h);
    ctx.drawImage(mesh, x, y);
  }
  if (naqsh) {
    const nw = 1522 * K;
    const nh = (naqsh.naturalHeight / naqsh.naturalWidth) * nw;
    ctx.globalAlpha = naqshAlpha;
    for (let ny = y - nh * 0.25; ny < y + h; ny += nh) ctx.drawImage(naqsh, x + (w - nw) / 2, ny, nw, nh);
    ctx.globalAlpha = 1;
  }
  // ضوءٌ من الأعلى في جهة البداية (كاللوح المضاء)
  const light = ctx.createRadialGradient(x + w, y, 0, x + w, y, Math.max(w, h) * 0.9);
  light.addColorStop(0, WHITE);
  light.addColorStop(1, "transparent");
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  ctx.restore();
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

type Palette = { navy: string; ink: string; ink2: string; hair: string; steel: string; sign: string };

/**
 * المتنُ من التحيّة إلى التوقيع النصّيّ، في صندوقٍ (بوحدات الورقة) **يُقاس ولا يُفرض**: يكبر حتى يملأ ما فوق الموقّعين ويصغر إن طال السبب.
 */
function body(ctx: CanvasRenderingContext2D, l: WarningLetter, box: { right: number; left: number; top: number; bottom: number }, p: Palette, pieces: Piece[]) {
  const maxW = (box.right - box.left) * K;
  const paras = letterParagraphs(l);
  const ratio = elongationRatio(ctx, paras[0], 32 * K, WEIGHTS.body);
  const limit = maxW / ratio;
  const avail = (box.bottom - box.top) * K;

  const plan = (s: number) => {
    const lead = s * 1.78;
    const gap = s * 0.7;
    const rows: { text: string; size: number; weight: number; color: string; dy: number }[] = [];
    let y = 0;
    const head = (text: string, weight: number, color: string, size: number) => { rows.push({ text, size, weight, color, dy: y }); y += size * 1.7; };
    head(greeting, WEIGHTS.body, p.ink2, s * 0.92);
    head(salutation(l), WEIGHTS.bold, p.navy, s * 1.1);
    y += gap * 0.8;
    ctx.font = `${WEIGHTS.body} ${s}px ${FONT}`;
    paras.forEach((para, i) => {
      for (const line of wrap(ctx, para, limit)) { rows.push({ text: line, size: s, weight: WEIGHTS.body, color: p.ink, dy: y }); y += lead; }
      if (i < paras.length - 1) y += gap;
    });
    y += gap * 0.6;
    rows.push({ text: signature, size: s, weight: WEIGHTS.bold, color: p.navy, dy: y });
    return { rows, span: y };
  };
  let size = 18 * K;
  let best = plan(size);
  for (let s = 34 * K; s >= 18 * K; s -= K) {
    const pl = plan(s);
    if (pl.span <= avail) { size = s; best = pl; break; }
  }
  for (const r of best.rows) pieces.push({ text: r.text, x: box.right * K, y: box.top * K + r.dy + r.size, size: r.size, weight: r.weight, color: r.color, anchor: "start" });
  return size;
}

/**
 * الموقّعون (واحدٌ أو اثنان): لكلٍّ منصبُه ثمّ اسمُه ثمّ توقيعُه فوق خيطٍ رفيع، بترتيب جهاتهم كما حُفظت (`ord`).
 * ولا يصدر اليومَ إنذارٌ وأحدُ موقّعيه بلا توقيع (المُطلِقُ يرفضه في القاعدة)، فالاسمُ بلا توقيعٍ والمنصبُ بلا اسمٍ لا يأتيان من
 * إنذارٍ حقيقيّ: يبقى رسمُهما لـ«قرارُ محمد معلّق» في المقعد الشاغر (`_warning_signers_for`)، ولمكان التوقيع في المعاينة.
 */
async function signers(ctx: CanvasRenderingContext2D, list: SheetSigner[], box: { right: number; left: number; top: number }, p: Palette, pieces: Piece[], stamp: HTMLImageElement | null) {
  /*
   * **كلُّ موقّعٍ على طرفٍ من الورقة، ونصُّه ينتهي بنهاية خطّه** (محمد ٢٠٢٦-١٢-٠٥: «التوقيعُ لاصقٌ في الختم»): الأوّلُ (من أصدره،
   * أو القائدةُ إن أصدرته وحدها) في جهة البداية، نصُّه وخطُّه يبدآن من حافّة اليمين؛ والثاني (القائدة) في الطرف الآخر، نصُّه
   * وخطُّه ينتهيان عند حافّة اليسار. والختمُ في الوسط وحولَه فراغ، ومع موقّعٍ واحدٍ أقصى اليسار.
   */
  const LINE = 260;
  const lineY = (box.top + 170) * K;
  const ends = list.slice(0, 2).map((_, i) => (i === 0 ? { from: box.right - LINE, to: box.right, edge: "right" as const } : { from: box.left, to: box.left + LINE, edge: "left" as const }));
  /** عرضُ سطرٍ ممدودًا كما يُرسَم */
  const widthOf = (text: string, size: number, weight: number) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return ctx.measureText(text).width * elongationRatio(ctx, text, size, weight);
  };
  for (let i = 0; i < ends.length; i++) {
    const s = list[i], e = ends[i];
    const cx = ((e.from + e.to) / 2) * K;
    // **المنصبُ في وسط الاسم فوقه** (محمد ٢٠٢٦-١٢-٠٥)، والكتلةُ كلُّها تنتهي عند حافّة خطّها: أعرضُ السطرين يلمس الحافّة، والآخرُ في وسطه.
    const nameSize = 27 * K, titleSize = 21 * K;
    const tw = widthOf(s.title, titleSize, WEIGHTS.body);
    const nw = s.name ? widthOf(s.name, nameSize, WEIGHTS.bold) : 0;
    const bw = Math.max(tw, nw);
    const mid = e.edge === "right" ? e.to * K - bw / 2 : e.from * K + bw / 2;
    pieces.push({ text: s.title, x: mid, y: (box.top + 22) * K, size: titleSize, weight: WEIGHTS.body, color: p.ink2, anchor: "middle" });
    // بلا اسم: منصبُ مقعدٍ شاغر، إن حُسم «منصبًا بلا اسم» (قرارُ محمد معلّق؛ والقاعدةُ اليومَ لا تُخرجه)
    if (s.name) pieces.push({ text: s.name, x: mid, y: (box.top + 58) * K, size: nameSize, weight: WEIGHTS.bold, color: p.navy, anchor: "middle" });
    // **الخطُّ يمرّ في وسط التوقيع لا تحته** (محمد ٢٠٢٦-١٢-٠٥: «يكون واقعيًّا أكثر»): يُرسم الخطّ أوّلًا ثمّ التوقيعُ فوقه
    ctx.fillStyle = p.hair;
    ctx.fillRect(e.from * K, lineY, LINE * K, 1.5 * K);
    const sig = s.signature ? await loadSvgOrImage(s.signature) : null;
    if (sig) {
      // المقاسُ على صندوق الحبر (`SIGN`)، والحبرُ لا اللوحةُ يتوسّط الخطَّ ويقطعه على ثلاثة أخماسه
      const ink = inkBounds(sig);
      const r = Math.min((SIGN.area * K) / Math.sqrt(ink.w * ink.h), (SIGN.maxW * K) / ink.w, (SIGN.maxH * K) / ink.h);
      const w = sig.naturalWidth * r, h = sig.naturalHeight * r;
      ctx.drawImage(tinted(sig, w, h, p.sign), cx - (ink.x + ink.w / 2) * r, lineY - ink.h * r * 0.6 - ink.y * r);
    } else if (s.spot) {
      const bw = LINE * 0.8 * K, bh = 84 * K;
      roundRect(ctx, cx - bw / 2, lineY - bh * 0.6, bw, bh, 14 * K);
      ctx.setLineDash([8 * K, 8 * K]);
      ctx.strokeStyle = p.hair;
      ctx.lineWidth = 1.5 * K;
      ctx.stroke();
      ctx.setLineDash([]);
      pieces.push({ text: "مكان التوقيع", x: cx, y: lineY - bh * 0.6 + bh / 2 + 6 * K, size: 18 * K, weight: WEIGHTS.body, color: p.ink2, anchor: "middle" });
    }
  }
  if (stamp) {
    const d = 150 * K;
    // **موقّعان: الختمُ في الوسط بينهما. وموقّعٌ واحد: الختمُ أقصى اليسار** (محمد ٢٠٢٦-١٢-٠٥، حين اعتمد «أ» للمقعد الفارغ): حافّتُه عند
    // حافّة اليسار التي ينتهي عندها خطُّ الموقّع الثاني حين يكون، فلا يجاور الختمُ توقيعًا واحدًا ملاصقًا له في وسط الورقة.
    const x = ends.length > 1 ? ((ends[0].from + ends[1].to) / 2) * K - d / 2 : box.left * K;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(stamp, x, (box.top + 40) * K, d, d);
    ctx.globalAlpha = 1;
  }
}

/**
 * `stamp`: **الختمُ صورةً مضمَّنة** يقرؤها الخادمُ مع الموقّعين لمن يرى الإنذار (`warningSheet`)، أو `null` بلا ختم. وغيابُه (`undefined`)
 * للمعاينة وحدها (`PaperPreviewRooms`): تطلبه من باب أصول البيانات، ولا يسلّمه إلّا للرئيسين (`app/api/statements/asset/[name]/route.ts`).
 * وتعذُّرُه لا يُسقط الورقة.
 */
export async function renderWarningSheet(l: WarningLetter, list: SheetSigner[], stampSrc?: string | null): Promise<Blob> {
  const ctx = await openBlank(PAGE);
  // بلا شعار الجامعة (محمد ٢٠٢٦-١٢-٠٥)
  const [naqsh, logoW, stamp] = await Promise.all([
    loadSvg("/brand/pattern-white.svg"),
    loadSvg("/brand/logo-vertical-white.svg"),
    stampSrc === null ? Promise.resolve(null) : loadImage(stampSrc ?? "/api/statements/asset/stamp"),
  ]);
  let p: Palette = { navy: tone("--navy-800"), ink: tone("--navy-700") || tone("--navy-800"), ink2: tone("--steel-500"), hair: tone("--steel-300"), steel: tone("--steel-400"), sign: tone("--navy-800") };
  const final = l.activeCount >= l.limit;
  const pieces: Piece[] = [];
  const W = BASE.w, H = BASE.h;

  ctx.fillStyle = WHITE;
  ctx.fillRect(0, 0, PAGE.w, PAGE.h);

  const title = `إنذار ${ordinalBare(l.ordinal)}`;
  const date = fmtDate(l.issuedAt);
  // **لونُ اللوح برتبة الإنذار** (محمد ٢٠٢٦-١٢-٠٥): الأوّلُ كحليّ، والثاني كهرمانيّ، والثالثُ (وما بلغ الحدّ) أحمر.
  // وعلى الكهرمانيّ حبرٌ داكنٌ من لونه (الأبيضُ لا يُقرأ عليه)، وعلى الكحليّ والأحمر أبيض.
  const rank = {
    navy: { from: tone("--steel-400"), to: tone("--navy-800"), onPlate: WHITE },
    amber: { from: tone("--warning-400"), to: tone("--warning-600"), onPlate: tone("--warning-900") },
    red: { from: tone("--danger-500"), to: tone("--danger-700"), onPlate: WHITE },
  };
  const rankTone = final || l.ordinal >= 3 ? rank.red : l.ordinal === 2 ? rank.amber : rank.navy;
  // **الورقةُ بنغمةٍ واحدة** (قاعدةُ «النافذة الخطرة بنغمة واحدة» في `DESIGN.md`): في الكهرمانيّ والأحمر ما يحمل الورقةَ بلونها
  // (النداء والخاتمة وعنوانُ «خطاب إنذار» والخيوط)، والمتنُ بحبرٍ داكنٍ محايد لا أزرق، لأنّه ما يُقرأ. والكحليُّ على حاله.
  if (rankTone !== rank.navy) {
    const t = rankTone === rank.red ? "danger" : "warning";
    p = { navy: tone(`--${t}-700`), ink: tone("--neutral-800"), ink2: tone("--neutral-500"), hair: tone(`--${t}-200`), steel: tone("--neutral-400"), sign: tone("--neutral-900") };
  }

  // الكعبُ على جهة البداية بطول الورقة
  const STUB = 300;
  const sx = (W - STUB) * K;
  plate(ctx, sx, 0, STUB * K, PAGE.h, rankTone.from, rankTone.to, WHITE, naqsh, rankTone === rank.navy ? 0.075 : 0.1);
  if (logoW) {
    const w = 150 * K, h = (logoW.naturalHeight / logoW.naturalWidth) * w;
    ctx.drawImage(rankTone.onPlate === WHITE ? logoW : tinted(logoW, w, h, rankTone.onPlate), sx + (STUB * K - w) / 2, 90 * K, w, h);
  }
  const mid = sx + (STUB * K) / 2;
  pieces.push({ text: String(l.ordinal), x: mid, y: 900 * K, size: 300 * K, weight: WEIGHTS.bold, color: rankTone.onPlate, anchor: "middle" });
  pieces.push({ text: title, x: mid, y: 990 * K, size: 40 * K, weight: WEIGHTS.bold, color: rankTone.onPlate, anchor: "middle" });
  pieces.push({ text: `من ${l.limit}`, x: mid, y: 1046 * K, size: 26 * K, weight: WEIGHTS.body, color: rankTone.onPlate, anchor: "middle" });
  // التاريخُ بسطره (محمد ٢٠٢٦-١٢-٠٥: «ليكون أوضح»)، وبلون حبر الكعب نفسِه لا أبيضَ مزرقًّا
  pieces.push({ text: "صدر في", x: mid, y: (H - 128) * K, size: 21 * K, weight: WEIGHTS.body, color: rankTone.onPlate, anchor: "middle" });
  pieces.push({ text: date, x: mid, y: (H - 88) * K, size: 28 * K, weight: WEIGHTS.bold, color: rankTone.onPlate, anchor: "middle" });
  // ثلمتان على خطّ القطع
  ctx.fillStyle = WHITE;
  for (const ny of [0, PAGE.h]) { ctx.beginPath(); ctx.arc(sx, ny, 26 * K, 0, Math.PI * 2); ctx.fill(); }
  // رأسُ الورقة: عنوانٌ صغير
  pieces.push({ text: "خطاب إنذار", x: (W - STUB - 80) * K, y: 150 * K, size: 44 * K, weight: WEIGHTS.bold, color: p.navy, anchor: "start" });
  ctx.fillStyle = p.hair;
  ctx.fillRect(80 * K, 220 * K, (W - STUB - 160) * K, 1.5 * K);
  body(ctx, l, { right: W - STUB - 80, left: 80, top: 270, bottom: H - 360 }, p, pieces);
  ctx.fillRect(80 * K, (H - 320) * K, (W - STUB - 160) * K, 1.5 * K);
  // قرارُ محمد معلّق: **إنذارٌ صدر قبل التواقيع** (قبل ٢٠٢٦-١٢-٠٥) لا موقّعين محفوظين له، فلا تُرسم كتلةُ الموقّعين ولا الختمُ
  // في وسطها حتى يقرّر ما تُظهره ورقتُه. ولا يُخترع له موقّعُ اليوم ولا من كان في القالب القديم.
  if (list.length) await signers(ctx, list, { right: W - STUB - 80, left: 80, top: H - 290 }, p, pieces, stamp);

  return await sealPaper(ctx, pieces, PAGE);
}

/**
 * **ورقةُ إنذارٍ حقيقيٍّ بموقّعيه** — المدخلُ الواحد لكلّ ما يخرج (التنزيل، وواتساب، وخطابُ العضو): يسأل الخادمَ عن موقّعيه كما
 * ثُبّتوا يومَ صدر (`warningSigners`: القاعدةُ تحكم من يراهم، والتواقيعُ والختمُ تصل صورًا مضمَّنة)، ثمّ يرسم. وما صدر قبل التواقيع
 * (`frozen: false`) يصل بلا موقّعين فيُرسم بلا كتلتهم (قرارُ محمد معلّق، في `renderWarningSheet`).
 */
export async function warningSheet(l: WarningLetter, warningId: string): Promise<Blob> {
  const r = await warningSigners(warningId);
  if (!r.ok) throw new Error(r.message);
  return renderWarningSheet(l, r.signers.map((s) => ({ title: s.title, name: s.name, signature: s.signature })), r.stamp);
}

/** يرسم ورقةَ الإنذار بموقّعيه ويُنزّلها PNG باسم صاحبها ورتبة إنذاره. */
export async function downloadWarningSheet(l: WarningLetter, warningId: string): Promise<void> {
  const blob = await warningSheet(l, warningId);
  downloadBlob(blob, `إنذار-${l.name || "عضو"}-${ordinalWord(l.ordinal)}.png`);
}
