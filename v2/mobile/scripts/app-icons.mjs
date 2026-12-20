#!/usr/bin/env node
/**
 * **أيقوناتُ تطبيق الجوّال وشاشةُ بدئه** — تُستخرج من أيقونة الموقع نفسِها
 * (`v2/apps/web/src/app/icon.svg`) فلا تفارقها لونًا ولا رسمًا، كما تفعل `v2/scripts/pwa-icons.mjs`.
 *
 * **القاعدة** (محمد 2026-12-04، `v2/DESIGN.md`): العلامةُ وحدها ارتفاعُها 75% من ضلع المربّع،
 * موسَّطة، فتظهر للعين بثلاثة أرباع ما يراه المستخدم. وأيقونةُ أندرويد المتكيّفة لا يظهر منها إلّا
 * ثلثاها الأوسطان (72 من 108، وما حولها هامشٌ للحركة والقصّ)، فتُرسم العلامةُ فيها 50% من اللوح
 * لتظهر بعد القصّ 75% من المرئيّ كآيفون. (نسبةُ 62% في DESIGN.md لقناع الموقع المثبَّت `maskable`،
 * وهو يُظهر اللوحَ كلَّه، فلا تصلح هنا.)
 *
 * **المُخرَجات (في `assets/`):**
 *   · `icon.png` — آيفون: 1024 مربّعٌ ممتلئ بلا تدوير وبلا شفافيّة (أبل تدوّر الزوايا بنفسها،
 *     وترفض الأيقونةَ الشفّافة).
 *   · `android-icon-background.png` — سطحُ الأيقونة بتدرّجه ممدودًا إلى الحوافّ.
 *   · `android-icon-foreground.png` — العلامةُ على شفافيّة بـ50% من اللوح.
 *   · `android-icon-monochrome.png` — العلامةُ بيضاءَ بـ50% (أيقوناتُ أندرويد ذاتُ اللون الواحد).
 *   · `splash-icon.png` — العلامةُ وحدها مقصوصةً على حدودها، لشاشة البدء على الكحليّ.
 *
 * التشغيل (من `v2/mobile`):  node scripts/app-icons.mjs
 * و`sharp` يُلتقط من `v2/node_modules` (تابعٌ تطويريّ للمستودع).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.ICON_SVG ?? path.resolve(HERE, "../../apps/web/src/app/icon.svg");
const OUT = process.env.ICON_OUT ?? path.resolve(HERE, "../assets");
const VIEW = 1080; // مربّعُ رسم الأيقونة الأصل
const SIZE = 1024;

const svg = (await fs.readFile(SRC, "utf8")).replace(/<metadata>[\s\S]*?<\/metadata>/, "");
const rect = svg.match(/<rect class="st0"[^>]*\/>/)?.[0];
if (!rect) throw new Error("لم يُعثر على سطح الأيقونة (rect.st0) — تغيّر رسمُها؟");
const open = svg.match(/<svg[^>]*>/)[0];
const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? "";
const glyph = svg.slice(svg.indexOf(rect) + rect.length, svg.lastIndexOf("</svg>"));
const surface = rect.replace(/\s*rx="[^"]*"/, "");

/** حدودُ العلامة على مربّع الرسم: تُقاس بقصّ الشفافيّة لا تُخمَّن. */
async function glyphBox() {
  const raster = await sharp(Buffer.from(`${open}${defs}${glyph}</svg>`), { density: 72 })
    .resize(VIEW, VIEW)
    .png()
    .toBuffer();
  const { info } = await sharp(raster).trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
  const left = -info.trimOffsetLeft;
  const top = -info.trimOffsetTop;
  return { left, top, width: info.width, height: info.height };
}

const box = await glyphBox();
const cx = box.left + box.width / 2;
const cy = box.top + box.height / 2;

/** العلامةُ بارتفاع `ratio` من الضلع، موسَّطةً في المربّع. */
const placed = (ratio, inner = glyph) => {
  const s = (ratio * VIEW) / box.height;
  return `<g transform="translate(${VIEW / 2} ${VIEW / 2}) scale(${s.toFixed(5)}) translate(${-cx} ${-cy})">${inner}</g>`;
};
/** العلامةُ بيضاءَ خالصة (الطبقاتُ الشفّافة الزخرفيّة تصير بيضاء كاملة فتتشوّه — فتُحذف). */
const whiteGlyph = glyph.replace(/<path class="st[12]"[^>]*\/>/g, "");

const render = (body, size = SIZE) =>
  sharp(Buffer.from(`${open}${defs}${body}</svg>`), { density: 300 }).resize(size, size).png({ compressionLevel: 9 });

await fs.mkdir(OUT, { recursive: true });

// آيفون: ممتلئ بلا شفافيّة — `flatten` يضمن ذلك ولو بقي بكسلٌ شفّافٌ على الحافّة.
await render(`${surface}${placed(0.75)}`).flatten({ background: "#274060" }).toFile(path.join(OUT, "icon.png"));
await render(surface).toFile(path.join(OUT, "android-icon-background.png"));
await render(placed(0.5)).toFile(path.join(OUT, "android-icon-foreground.png"));
await render(placed(0.5, whiteGlyph)).toFile(path.join(OUT, "android-icon-monochrome.png"));

// شاشةُ البدء: العلامةُ وحدها مقصوصةً على حدودها، وعرضُها يُضبط في app.json (`imageWidth`).
const splashRaster = await render(placed(0.9)).toBuffer();
await sharp(splashRaster).trim({ threshold: 1 }).png({ compressionLevel: 9 }).toFile(path.join(OUT, "splash-icon.png"));

console.log("✓ أيقوناتُ التطبيق وشاشةُ البدء في", OUT);
