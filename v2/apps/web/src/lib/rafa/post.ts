/**
 * **صورةُ منشور رفة** (٢٠٢٦-١٢-٠٥، على قالب رفة نفسِه) — تُرسم في المتصفّح من الصورة المختارة واسمِ المصوّر والوصف، جاهزةً للنشر.
 *
 * **القالبُ قالبُ رفة كما صمّمه محمد** (`قالب رفة.psd` في «Claude outputs/rafa-template»)، لا تخطيطٌ من لوح أدِيب: رفة هويّةٌ مستقلّة.
 * قصّةٌ بمقاس 1080×1920: الصورةُ تملأها، وفوقها طبقةُ القالب صورةً واحدة (`public/rafa/post-frame.png`: الزاويتان في الأعلى،
 * والشكلُ الأبيض في القاع، وشعارُ رفة بنقشه)، ثمّ سطرا النصّ في وسط الأبيض: «المصوّرة فلانة» عريضًا، والوصفُ خفيفًا تحته.
 *
 * **طبقةُ القالب أُخذت من منشوراته لا من الملفّ وحده:** رسّامُ الملفّات لا يرسم نقشَ الشعار (مؤثّرُ «Bevel» في فوتوشوب)، والزاويةُ
 * اليسرى في الملفّ أرقُّ من المنشور. فالشعارُ والزاويتان من المنشورَين المنشورَين فعلًا (تطابقا بكسلًا بكسلًا حيث هما القالب)، والشكلُ
 * الأبيضُ من الملفّ؛ وطابقت الطبقةُ المنشورين في كلّ بكسلٍ معتم.
 *
 * **مواضعُ النصّ مقيسةٌ على المنشور المنشور:** الاسمُ 50 بخطّ أساسه 1819 في الوسط، والوصفُ 38 بخطّ أساسه 1879 (طابق عرضُه
 * وقاعُه المنشورَ إلى بكسل). والخطُّ خطُّ أدِيب نفسُه: ملفّاتُ «Lyon Arabic» في الموقع هي Lyon Arabic Display (العريضُ 700، والخفيفُ 300).
 *
 * **ولماذا في المتصفّح لا في الخادم:** لسبب صورة رابط الاستبيان نفسِه (`lib/surveys/shareCard.ts`): رسّامُ الخادم لا يصل حروفَ العربيّة
 * بقياسها، والمتصفّحُ يشكّلها كما يشكّل الصفحة.
 */

import { displayNameOf, type NameStyle } from "@/lib/personName";
import { RAFA_EDIT_PLAIN, orientedSize, rafaFrameOf, rafaPostMatrix, type RafaEdit } from "./edit";

export const POST_W = 1080;
export const POST_H = 1920;
const FRAME = "/rafa/post-frame.png";

const INK = "rgb(0, 0, 0)";
const FONT = '"Lyon Arabic"';
const CENTER = POST_W / 2;
const NAME_BASE = 1819;
const CAPTION_BASE = 1879;
/** عرضُ السطر في الأبيض: الشكلُ بعرض القصّة تحت خطّ الوصف، ويُترك هامشٌ من الطرفين كما في القالب */
const LINE_W = 900;
/** الاسمُ بمقاس القالب، ويصغر للاسم الطويل حتى يتّسع؛ والوصفُ كذلك سطرًا واحدًا (القالبُ لا يتّسع لسطرين تحت الشعار) */
/* والوصفُ ستّون حرفًا (محمد ٢٠٢٦-١٢-٠٥): جملةٌ عربيّةٌ بستّين حرفًا تأخذ نحو 720 إلى 790 نقطةً بمقاس القالب 38 (قيست بمشكّل HarfBuzz
   على Lyon Arabic الخفيف)، فتتّسع في الـ900 بمقاس القالب نفسِه؛ ولا يصغر إلّا ما كثرت فيه الحروفُ العريضة. */
const NAME_SIZES = [50, 46, 42, 38];
const CAPTION_SIZES = [38, 35, 32, 30];

/**
 * **تعديلُ الصورة** (٢٠٢٦-١٢-٠٥، المحرّرُ الذي اعتمده محمد): الأصلُ لا يُمسّ، والمنشورُ يُرسم منه بالتعديل المحفوظ مع الأسبوع
 * (`edit.ts`: تدويرٌ وقلبٌ وميلٌ وإطارُ القصّة). وبلا تعديلٍ أكبرُ إطارٍ في وسطها، كما كان يُرسم من قبل.
 */
/**
 * `name` الاسمُ الكاملُ كما في ملفّه، و`nameStyle` ما اختاره صاحبُه لاسمه («اسمك في أدِيب»، محمد ٢٠٢٦-١٢-٠٥)؛ والمنشورُ يكتب الاسمَ
 * بالشكل المختار لا الكامل (`displayNameOf`)، والغائبُ اسمُه واسمُ عائلته.
 */
export type RafaPostInput = {
  photo: string; name: string; nameStyle?: NameStyle | null; female: boolean; caption: string | null; edit?: RafaEdit;
};

/** ما يُحمَّل مرّةً واحدة ثمّ يُرسم منه ما شاء المحرّر: الصورةُ وطبقةُ القالب، والخطوطُ محمّلة */
export type RafaPostAssets = { img: HTMLImageElement; frame: HTMLImageElement };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    // صورةٌ من الدلو نطاقٌ آخر: تُطلب بإذن القراءة كي يبقى اللوحُ قابلًا للتصدير (انظر `dashboard/rafa/files.ts`)
    if (/^https?:/.test(src) && !src.startsWith(location.origin)) img.crossOrigin = "anonymous";
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error("تعذّر تحميل الصورة"));
    img.src = src;
  });
}

/** نقاطُ القصّة التي يُقصّ بها الإطارُ من داخله: لا يلمس حدُّ الصورة المائل ركنَ القصّة فيترك فيه بكسلًا نصفَ شفّاف */
const BLEED = 1;

/** الصورةُ في القصّة بتعديلها: الإطارُ يملأ القصّة، ولا تُمطّ */
function photo(ctx: CanvasRenderingContext2D, img: HTMLImageElement, edit: RafaEdit) {
  const nat = { w: img.naturalWidth, h: img.naturalHeight };
  const o = orientedSize(nat, edit.turn);
  ctx.save();
  ctx.setTransform(...rafaPostMatrix(nat, edit, rafaFrameOf(o, edit.angle, edit.crop), { w: POST_W, h: POST_H }, BLEED));
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/** أكبرُ مقاسٍ يتّسع فيه السطرُ لعرضه؛ وإن لم يتّسع في أصغرها عاد أصغرُها (يمنعه حدُّ الطول قبل أن يصل هنا) */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, sizes: number[]): number {
  for (const size of sizes) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= LINE_W) return size;
  }
  return sizes[sizes.length - 1];
}

/**
 * «المصوّرة فلانة» بجنس صاحب الصورة، كما يكتبها القالب — **والاسمُ كما اختار صاحبُه أن يظهر للناس** (محمد ٢٠٢٦-١٢-٠٥): يُعطى
 * الكاملُ وشكلُه، وتقسمه `displayNameOf` وحدها، فلا يُقصّ الاسمُ في موضعٍ آخر.
 */
export function rafaByline(name: string, female: boolean, style: NameStyle | null | undefined): string {
  return `${female ? "المصورة" : "المصور"} ${displayNameOf(name, style)}`;
}

/** يحمّل ما يُرسم منه المنشور: الصورةَ وطبقةَ القالب، ومقاساتِ الخطّ كلَّها لنصّه */
/**
 * **نصُّ التغريدة** (محمد ٢٠٢٦-١٢-٠٥): رفة تُنشر في «إكس» أيضًا بنصٍّ ثابتٍ لا يتغيّر فيه إلّا الاسم، والاسمُ هو نفسُه الذي يُكتب في
 * المنشور (`rafaByline`): الشكلُ الذي اختاره صاحبُه. سطرٌ ثمّ سطرٌ فارغ ثمّ الوسمان، كما يكتبه الفريق.
 */
export function rafaTweet(name: string, style: NameStyle | null | undefined): string {
  return `حكاية هذا الأسبوع بعدسة «${displayNameOf(name, style)}»📸\n\n#رفة #صورة_الأسبوع`;
}

export async function loadRafaPostAssets({ photo, name, nameStyle, female, caption }: RafaPostInput): Promise<RafaPostAssets> {
  const byline = rafaByline(name, female, nameStyle);
  const text = caption?.trim() ?? "";
  await Promise.all([
    ...NAME_SIZES.map((size) => document.fonts.load(`700 ${size}px ${FONT}`, byline)),
    ...CAPTION_SIZES.map((size) => document.fonts.load(`300 ${size}px ${FONT}`, text || "رفة")),
  ]);
  const [img, frame] = await Promise.all([loadImage(photo), loadImage(FRAME)]);
  return { img, frame };
}

/**
 * يرسم المنشورَ من أصولٍ محمّلة، بلا انتظار: هو نفسُه لمعاينة المحرّر وهي تتحرّك تحت الإصبع، وللمنشور الذي يُنزَّل،
 * فما يُرى في المحرّر هو ما يُنشر.
 */
export function paintRafaPost(canvas: HTMLCanvasElement, { img, frame }: RafaPostAssets, { name, nameStyle, female, caption, edit }: RafaPostInput) {
  if (canvas.width !== POST_W) canvas.width = POST_W;
  if (canvas.height !== POST_H) canvas.height = POST_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("لا لوحَ رسم");
  const byline = rafaByline(name, female, nameStyle);
  const text = caption?.trim() ?? "";

  ctx.clearRect(0, 0, POST_W, POST_H);
  photo(ctx, img, edit ?? RAFA_EDIT_PLAIN);
  ctx.drawImage(frame, 0, 0, POST_W, POST_H);

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = INK;
  const nameSize = fit(ctx, byline, 700, NAME_SIZES);
  ctx.font = `700 ${nameSize}px ${FONT}`;
  ctx.fillText(byline, CENTER, NAME_BASE);
  if (text) {
    const capSize = fit(ctx, text, 300, CAPTION_SIZES);
    ctx.font = `300 ${capSize}px ${FONT}`;
    ctx.fillText(text, CENTER, CAPTION_BASE);
  }
}

export async function drawRafaPost(canvas: HTMLCanvasElement, input: RafaPostInput) {
  paintRafaPost(canvas, await loadRafaPostAssets(input), input);
}

/** المنشورُ ملفَّ JPEG بجودةٍ عالية: يُنشر كما هو، فلا يُضغط أكثر */
export const RAFA_POST_TYPE = "image/jpeg";
export function rafaPostBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("تعذّر حفظ الصورة"))), RAFA_POST_TYPE, 0.92));
}

/** يرسم المنشورَ ويعيده ملفًّا: للمعاينة في الصفحة وللتنزيل معًا */
export async function renderRafaPost(input: RafaPostInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  await drawRafaPost(canvas, input);
  return rafaPostBlob(canvas);
}
