/**
 * **بوستُ التهنئة** (محمد ٢٠٢٦-١٢-١٠، وأُعيد تصميمُه ١٢-١٩): تهنئةُ إدارة الموارد البشريّة لصاحب محطّةٍ في «مسيرتي»، تُرسَم صورةً
 * باسمه ومناسبته، فتُعرض في بابها (`/welcome/<رمز>`) ويحفظها أو ينشرها. عميليّةٌ حصرًا (تمسّ DOM).
 *
 * **المناسباتُ أربع** (قاعدةُ محمد ١٢-١٩): القبولُ في أدِيب، والمنصب، والتكليف، والفوزُ بالانتخاب. ولكلٍّ **بيتُها**، وسطرُ مناسبتها
 * بالذهبيّ، و**شارتُها** («عضو أدِيب» للقبول، والمقعدُ بوحدته لغيره). والتوقيعُ في الأربع «مع تهاني إدارة الموارد البشرية».
 *
 * **والتصميمُ** (اعتمده محمد في الجولة الخامسة، مرجعُه تصميمُ الفوتوشوب القديم: أخذنا روحَه وتركنا أدواته): مقاسُ القصّة 1080×1920 على
 * لوح الهويّة، **والاحتفالُ من مادّتها**: قصاصاتٌ ذهبيّةٌ مقطوعةٌ من نقش أدِيب نفسِه لا تاجٌ ولا قصاصاتٌ جاهزة. ورأسُه شعارُ العمادة
 * وشعارُ أدِيب، ثمّ البيت، ثمّ المناسبة، ثمّ **الاسمُ البطل**، ثمّ الشارة، ثمّ التوقيع، ثمّ حساباتُ أدِيب بأيقونات الموقع.
 *
 * **رسّامُ الأوراق نفسُه** (`lib/paper`) للحرف: حروفُنا ممدودة (ss06/ss07/salt) وcanvas لا يعرف مِزات الخطّ. وما عدا الحرف يُرسَم هنا.
 */
import { shareOrDownloadBlob, type SaveResult } from "@/lib/download";
import { displayNameOf, namesOf } from "@/lib/personName";
import { openBlank, sealPaper, fitSize, elongationRatio, loadTemplate, svgToDataUrl, WEIGHTS, type PageSize, type Piece } from "@/lib/paper";
import { SOCIAL_GLYPHS } from "./socialGlyphs";

/** المناسبة: القبولُ في أدِيب، أو منصبٌ تقلّده، أو تكليف، أو فوزٌ بالانتخاب */
export type CongratsOccasion = "join" | "seat" | "acting" | "win";

export type WelcomeCard = {
  /** اسمُه كما في حسابه */
  name: string;
  /** لجنتُه يومَ الإهداء — لا تُكتب في بوست القبول (القبولُ في أدِيب لا في لجنة، ١٢-١٩) */
  committee: string;
  /** من يهنّئ: «إدارة الموارد البشرية» في الأربع (قرار محمد ١٢-١٩) */
  from: string;
  /** بلاها فهي تهنئةُ القبول */
  occasion?: CongratsOccasion;
  /** المقعدُ بوحدته بجنس صاحبه («قائدة لجنة التأليف»)، وللتكليف «بمهامّ …» */
  seat?: string;
  /** لبيت القبول وحده («وأنتِ»)؛ أبياتُ غيره بضمير الجمع فتصلح للجنسين */
  female?: boolean;
  /** سطرُ الباب تحت «تهنئتك باسمك» — لا يُرسم في البوست */
  lead?: string;
};

/** ما تحتاجه صفحةُ «مبروك»: البطاقةُ ومعها الجنسُ ويومُ المناسبة */
export type WelcomeData = WelcomeCard & { female: boolean; date: string; /** قولُ ديبو الصغير تحت «مبروك يا …» في الباب */ say?: string };

/**
 * **الأبيات** (اعتمدها محمد ١٢-١٩): لغةٌ متداولة يفهمها كلُّ عضو. بيتُ القبول بيتُ عضوٍ من أدِيب كما كتبه، والثلاثةُ بضمير الجمع.
 * والكافُ في «سكّانه» و«كُلّفتم» ممدودةٌ بكشيدتين (المدُّ المتوسّط، اختاره محمد من أربعة أطوال).
 */
const VERSE: Record<CongratsOccasion, (female: boolean) => [string, string]> = {
  join: (f) => ["أهلًا بصيدِ المعاني جاءَ في حُلَلٍ", `النادي عرشٌ ${f ? "وأنتِ" : "وأنتَ"} اليومَ تيجانُه`],
  seat: () => ["أنتم لها، وأدِيبُ يعرفُ أهلَهُ", "والمجدُ بيتٌ أنتمُ سكّــانُهُ"],
  acting: () => ["كُــلِّفتمُ الأمرَ، والأكفاءُ قد عُرِفوا", "وفي أدِيبَ لكم بالجِدِّ ميدانُ"],
  win: () => ["اختارَكم صحبُكم، والصوتُ شاهدُهُ", "والحرفُ يرفعُ من بالصدقِ يُختارُ"],
};
const KICK: Record<CongratsOccasion, string> = {
  join: "مبروك قبولك في نادي أدِيب",
  seat: "مبروك منصبك الجديد",
  acting: "مبروك تكليفك",
  win: "مبروك فوزك بالمقعد",
};

const CARD: PageSize = { w: 1080, h: 1920 };
/**
 * **مواضعُ البوست** (مراكزُ السطور): ترتيبُ الجولة الخامسة الذي اعتمده محمد. جُرّب ترتيبان بعده (كتلةٌ متوسَّطة، ثمّ الأثلاث)
 * فرفضهما (٢٠٢٦-١٢-٢٠: «الحاليُّ قطعًا كان أفضل»)، وسيرتّبه هو بيده في ملفٍّ مفتوحٍ ثمّ تُنقل مواضعُه إلى هنا.
 * `logos` أعلى الشعارين، و`band` أعلى النقشين.
 * رتّبه محمد بيده في ملفّ الطبقات (٢٠٢٦-١٢-٢٠): كبّر الشعارين والبيتَ نحو سدسٍ، وأنزل البيت والمناسبة، وقرّب الاسمَ والشارةَ منهما، وأنزل التوقيعَ والحسابات قليلًا؛ والقصاصاتُ والنقشُ كما هي.
 */
const L = {
  band: [-40, 1500],
  logos: 107.5,
  verse: [647, 762],
  rule: 922,
  kick: 1056,
  name: 1163,
  pill: 1263,
  thanks: 1607.5, from: 1664.5, icons: 1777, handle: 1835,
};
const CX = CARD.w / 2;

/**
 * **ألوانُ البوست**: الكحليُّ والأزرقُ من رموز الهويّة إن قُرئت، والذهبُ ذهبُ القصّة المستعارُ بمصدره (بطاقةُ عِرفان ونتيجةُ الانتخاب)
 * بدرجاته الثلاث للقصاصات والشارة. canvas لا يقرأ `var()`، فتُقرأ الرموزُ مرّةً من الجذر.
 */
function palette() {
  const cs = typeof document !== "undefined" ? getComputedStyle(document.documentElement) : null;
  const v = (name: string, fb: string) => cs?.getPropertyValue(name).trim() || fb;
  return {
    steel400: v("--steel-400", "#5e88ab"),
    navy800: v("--navy-800", "#1e3350"),
    mid: "#2f5378",
    deep: "#142338",
    gold: "#e8c77a",
    goldHi: "#f7dc95",
    goldMid: "#d9ad52",
    goldLo: "#a87a2a",
    pillHi: "#f1d58e",
    pillLo: "#d4a84a",
    white: "#ffffff",
  };
}

async function loadVectorAt(src: string, w: number, h: number): Promise<HTMLImageElement | null> {
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error(`svg ${res.status}`);
    const svg = (await res.text()).replace(
      /<svg\b([^>]*)>/,
      (_m, attrs: string) => `<svg${attrs.replace(/\s(width|height)="[^"]*"/g, "")} width="${Math.round(w)}" height="${Math.round(h)}">`,
    );
    return await loadTemplate(svgToDataUrl(svg));
  } catch {
    return await loadTemplate(src);
  }
}

/** حدودُ مسارٍ كما يرسمه SVG — لقصّ القصاصة والأيقونة على رسمها لا على مربّعها */
function bboxOf(ds: string[]): DOMRect | null {
  try {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.style.cssText = "position:absolute;left:-9999px;top:-9999px;visibility:hidden";
    const g = document.createElementNS(NS, "g");
    for (const d of ds) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      g.appendChild(p);
    }
    svg.appendChild(g);
    document.body.appendChild(svg);
    const b = g.getBBox();
    document.body.removeChild(svg);
    return b.width && b.height ? b : null;
  } catch {
    return null;
  }
}

/**
 * **القصاصاتُ الذهبيّة**: ضرباتُ نقش أدِيب الكبيرة، كلٌّ في موضعه وميله وشفافيّته وغَبَشه (القريبُ حادّ، والبعيدُ مغبّش).
 * [x, y, العرض, الميل°, الشفافيّة, الغبش] — مواضعُ الجولة الخامسة، بعيدةً عن البيت والاسم والتوقيع والأيقونات.
 */
const SPOTS: [number, number, number, number, number, number][] = [
  [40, 360, 230, -28, 1, 0], [820, 340, 210, 22, 0.95, 0], [930, 520, 150, -60, 0.8, 2], [-30, 640, 160, 40, 0.7, 3],
  [-40, 1290, 180, 18, 0.9, 0], [920, 1290, 200, -16, 1, 0], [-40, 1460, 260, 34, 0.85, 1], [820, 1500, 220, -38, 0.9, 0],
  [-70, 1660, 230, 8, 0.95, 0], [930, 1700, 160, 50, 0.8, 1], [60, 1830, 110, -48, 0.6, 3], [470, 300, 110, 70, 0.5, 4],
  [990, 900, 120, 15, 0.55, 4], [10, 960, 110, -20, 0.5, 4],
];

async function drawRibbons(ctx: CanvasRenderingContext2D, c: ReturnType<typeof palette>) {
  let text: string;
  try {
    const res = await fetch("/brand/pattern-white.svg");
    if (!res.ok) return;
    text = await res.text();
  } catch {
    return;
  }
  const big = [...text.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1].replace(/\s+/g, " ")).filter((d) => d.length > 250);
  if (!big.length) return;
  SPOTS.forEach(([x, y, w, deg, alpha, blur], i) => {
    const d = big[i % big.length];
    const b = bboxOf([d]);
    if (!b) return;
    const s = w / b.width;
    const h = b.height * s;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.scale(s, s);
    ctx.translate(-b.x - b.width / 2, -b.y - b.height / 2);
    const g = ctx.createLinearGradient(b.x, b.y, b.x + b.width, b.y + b.height);
    g.addColorStop(0, c.goldHi);
    g.addColorStop(0.5, c.goldMid);
    g.addColorStop(1, c.goldLo);
    ctx.fillStyle = g;
    ctx.globalAlpha = alpha;
    if (blur) ctx.filter = `blur(${blur}px)`; // سفاري لا يعرفه: تبقى حادّة، ولا ضرر
    ctx.shadowColor = "rgba(0,0,0,.25)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fill(new Path2D(d));
    ctx.restore();
  });
}

/** حساباتُ أدِيب: ستُّ أيقوناتٍ بارتفاعِ رسمٍ واحد (لا بمربّعٍ واحد: رسمُ بعضها أصغرُ في مربّعه)، يسارًا إلى يمين كما تُقرأ */
function drawGlyphs(ctx: CanvasRenderingContext2D, cy: number, h: number, gap: number, color: string) {
  const items = SOCIAL_GLYPHS.map((g) => ({ g, b: bboxOf(g.parts.map((p) => p.d)) })).filter((x) => x.b) as {
    g: (typeof SOCIAL_GLYPHS)[number];
    b: DOMRect;
  }[];
  const widths = items.map(({ b }) => (h * b.width) / b.height);
  const total = widths.reduce((a, w) => a + w, 0) + gap * (items.length - 1);
  let x = CX - total / 2;
  items.forEach(({ g, b }, i) => {
    const s = h / b.height;
    ctx.save();
    ctx.translate(x, cy - h / 2);
    ctx.scale(s, s);
    ctx.translate(-b.x, -b.y);
    ctx.fillStyle = color;
    for (const p of g.parts) {
      ctx.globalAlpha = p.soft ? 0.2 : 0.9;
      ctx.fill(new Path2D(p.d));
    }
    ctx.restore();
    x += widths[i] + gap;
  });
}

/** مستطيلٌ مدوّرُ الطرفين — الشارةُ الذهبيّة */
function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.closePath();
}

/** عرضُ السطر كما يُرسَم ممدودًا */
function drawnWidth(ctx: CanvasRenderingContext2D, text: string, size: number, weight: number): number {
  ctx.font = `${weight} ${size}px "Eras", "Lyon Arabic"`;
  return ctx.measureText(text).width * elongationRatio(ctx, text, size, weight);
}

/**
 * **الاسمُ البطل في سطرٍ واحد وبحجمٍ ثابت** (محمد ٢٠٢٦-١٢-٢٠، ثابتٌ لا يُناقش: «أريد الاسم في سطر واحد، ومقاسُه ثابت»): الثلاثيُّ
 * دائمًا، وسطرُه 960 (هوامشُ ستّون، وقصاصاتُ الجانبين بعيدةٌ عن خطّه)، وحجمُه 90 (أطولُ الأسماء الثلاثيّة في القاعدة يتّسع له بلا مدّ).
 * **والمدُّ يُزال من الاسم الذي لا يسعه السطرُ ممدودًا** (فكرةُ محمد): المدُّ يزيد العرضَ حتى الربع، فيبقى للقصير مدُّه
 * («الخالدي» بيائها) ويُكتب الطويلُ بحروفه الأصليّة. وما لم يسعه السطرُ حتى بلا مدّ — ولا مثالَ له في القاعدة يومَ بُني — يصغر
 * بقدر ما يسعه وحده، فلا ينكسر سطرٌ أبدًا.
 */
/**
 * **اسمُ البوست**: الثلاثيُّ (`displayNameOf`)، وتُحذف «بن» و«بنت» من صدر اسم الأب وحده (محمد ٢٠٢٦-١٢-٢٠): «فارس بن عبد الرحمن
 * الغامدي» ⇐ «فارس عبد الرحمن الغامدي»، على الصيغة الثلاثيّة المألوفة، فيسع السطرَ بالحجم الثابت. ولا تُمسّ في اسم العائلة
 * («بن محفوظ» اسمُ عائلةٍ لا نسب)، ولا خارج البوست: الحسابُ والأوراقُ الرسميّة بالاسم كما كتبه صاحبُه.
 */
function postName(full: string): string {
  const names = namesOf(displayNameOf(full, "triple"));
  const glue = ["بن ", "بنت "].find((g) => names.length >= 3 && names[1].startsWith(g));
  if (glue) names[1] = names[1].slice(glue.length);
  return names.join(" ");
}

// مقاسُ الاسم ثابت 90 (محمد ٢٠٢٦-١٢-٢٠: رأى 95 و99 وأبقى المساحةَ كما هي، ورفعه من 89 إلى 90)
const NAME_SIZE = 90;
const NAME_W = 960;
function nameLine(ctx: CanvasRenderingContext2D, name: string, weight: number): { text: string; size: number; plain: boolean } {
  const text = name.trim();
  if (drawnWidth(ctx, text, NAME_SIZE, weight) <= NAME_W) return { text, size: NAME_SIZE, plain: false };
  ctx.font = `${weight} ${NAME_SIZE}px "Eras", "Lyon Arabic"`;
  const bare = ctx.measureText(text).width;
  if (bare <= NAME_W) return { text, size: NAME_SIZE, plain: true };
  return { text, size: Math.floor((NAME_SIZE * NAME_W) / bare), plain: true };
}

/** خطُّ الوسط في Lyon: يُرسَم السطرُ على خطّ أساسه، فيُنزَل عن مركزه بنحو ثلث حجمه */
const base = (center: number, size: number) => center + size * 0.34;

export async function renderWelcomeCard(card: WelcomeCard): Promise<Blob> {
  const occasion: CongratsOccasion = card.occasion ?? "join";
  const ctx = await openBlank(CARD);
  const c = palette();
  ctx.imageSmoothingQuality = "high";

  // اللوح: تدرّجُ الهويّة بزاوية ١٦٠°، ووهجٌ ذهبيٌّ خلف الاسم، وعتمةٌ في القاع
  const bg = ctx.createLinearGradient(168, -61, 912, 1981);
  bg.addColorStop(0, c.steel400);
  bg.addColorStop(0.38, c.mid);
  bg.addColorStop(0.7, c.navy800);
  bg.addColorStop(1, c.deep);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD.w, CARD.h);
  const glow = ctx.createRadialGradient(CX, L.name, 0, CX, L.name, 650);
  glow.addColorStop(0, "rgba(214,170,80,.20)");
  glow.addColorStop(0.7, "rgba(214,170,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD.w, CARD.h);
  const dusk = ctx.createRadialGradient(CX, 2208, 0, CX, 2208, 1060);
  dusk.addColorStop(0, "rgba(10,22,40,.7)");
  dusk.addColorStop(0.7, "rgba(10,22,40,0)");
  ctx.fillStyle = dusk;
  ctx.fillRect(0, 0, CARD.w, CARD.h);

  // النقشُ مرّتين خافتًا: أعلى اللوح وأسفلُه
  const pw = 3600;
  const ph = (287 / 1920) * pw;
  const pattern = await loadVectorAt("/brand/pattern-white.svg", pw, ph);
  if (pattern) {
    ctx.save();
    ctx.globalAlpha = 0.06;
    for (const y of L.band) ctx.drawImage(pattern, (CARD.w - pw) / 2, y, pw, ph);
    ctx.restore();
  }

  await drawRibbons(ctx, c);

  // الرأس: شعارُ العمادة يمينًا، وفاصل، وشعارُ أدِيب يسارًا (قرار محمد: يبقى شعارُ الجامعة والعمادة)
  const H = 175; // كبّره محمد من ١٥٠ (٢٠٢٦-١٢-٢٠)
  const dsaW = (1675.4 / 1085) * H;
  const adW = (1841.8 / 1080) * H;
  const gap = 65;
  const left = (CARD.w - (dsaW + gap + 2 + gap + adW)) / 2;
  const [dsa, ad] = await Promise.all([loadVectorAt("/brand/dsa-white.svg", dsaW, H), loadVectorAt("/brand/logo-horizontal-white.svg", adW, H)]);
  const top = L.logos;
  if (ad) ctx.drawImage(ad, left, top, adW, H);
  ctx.fillStyle = "rgba(255,255,255,.45)";
  ctx.fillRect(left + adW + gap, L.logos + 17.5, 2, 140);
  if (dsa) ctx.drawImage(dsa, left + adW + gap + 2 + gap, top, dsaW, H);

  // الفاصلُ الذهبيّ بين البيت والمناسبة: خيطان يتلاشيان ومعينٌ بينهما
  const ry = L.rule;
  for (const dir of [-1, 1]) {
    const x0 = CX + dir * 24;
    const x1 = CX + dir * 144;
    const lg = ctx.createLinearGradient(x1, 0, x0, 0);
    lg.addColorStop(0, "rgba(226,185,90,0)");
    lg.addColorStop(1, "rgba(226,185,90,1)");
    ctx.fillStyle = lg;
    ctx.fillRect(Math.min(x0, x1), ry - 1, 120, 2);
  }
  ctx.save();
  ctx.translate(CX, ry);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgba(226,185,90,1)";
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();

  // الحرف
  const W_NAME = WEIGHTS.black; // الأثقلُ كما في الصور المعتمدة (محمد ٢٠٢٦-١٢-٢٠)
  const verse = VERSE[occasion](!!card.female);
  // الاسمُ الثلاثيّ دائمًا: الأوّلُ والأبُ والعائلة (محمد ٢٠٢٦-١٢-٢٠)
  const nm = nameLine(ctx, postName(card.name), W_NAME);
  const nameCenters = [L.name];
  const py = L.pill;
  const seatText = occasion === "join" ? "عضو أدِيب" : (card.seat ?? "").trim();
  const seatSize = fitSize(ctx, seatText, 760, 50, WEIGHTS.bold, 34);
  const seatW = drawnWidth(ctx, seatText, seatSize, WEIGHTS.bold) + 88;

  // الشارةُ الذهبيّة تحت الاسم
  if (seatText) {
    ctx.save();
    const pg = ctx.createLinearGradient(0, py, 0, py + 94);
    pg.addColorStop(0, c.pillHi);
    pg.addColorStop(1, c.pillLo);
    ctx.fillStyle = pg;
    ctx.shadowColor = "rgba(0,0,0,.25)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    pill(ctx, CX - seatW / 2, py, seatW, 94);
    ctx.fill();
    ctx.restore();
  }

  drawGlyphs(ctx, L.icons, 46, 26, c.white);

  const piece = (text: string, center: number, size: number, weight: number, color: string): Piece => ({
    text, x: CX, y: base(center, size), size, weight, color, anchor: "middle",
  });
  const verseSize = Math.min(...verse.map((l) => fitSize(ctx, l, 960 / elongationRatio(ctx, l, 77, WEIGHTS.body), 77, WEIGHTS.body, 51)));
  const pieces: Piece[] = [
    piece(verse[0], L.verse[0], verseSize, WEIGHTS.body, "rgba(255,255,255,.96)"),
    piece(verse[1], L.verse[1], verseSize, WEIGHTS.body, "rgba(255,255,255,.96)"),
    piece(KICK[occasion], L.kick, 44, WEIGHTS.bold, c.gold),
    { ...piece(nm.text, nameCenters[0], nm.size, W_NAME, c.white), plain: nm.plain },
    ...(seatText ? [piece(seatText, py + 43, seatSize, WEIGHTS.bold, c.navy800)] : []),
    piece("مع تهاني", L.thanks, 40, WEIGHTS.body, c.gold),
    piece(card.from.trim() || "إدارة الموارد البشرية", L.from, 50, WEIGHTS.bold, c.white),
    piece("AB_KFU", L.handle, 36, WEIGHTS.bold, "rgba(255,255,255,.85)"),
  ];

  return await sealPaper(ctx, pieces, CARD);
}

export const welcomeFileName = (c: WelcomeCard): string => `${c.occasion && c.occasion !== "join" ? "مبروك" : "مبروك قبولك"} ${c.name}`.trim() + ".png";

/** يحفظها: ورقةُ المشاركة في الجوّال، وتنزيلٌ في الحاسب */
export async function saveWelcomeCard(c: WelcomeCard): Promise<SaveResult> {
  return await shareOrDownloadBlob(await renderWelcomeCard(c), welcomeFileName(c), "مبروك.png");
}
