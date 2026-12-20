/**
 * **صورةُ التقرير تُصغَّر في الجهاز قبل أن تُرفع** (٢٠٢٦-١٢-٠٤): صورةُ الجوّال بأربعة آلاف بكسل وعدّة ميغابايتات، والورقةُ لا تحتاج
 * أكثرَ من عرض متنها (2151 بكسلًا). فتُرسم على لوحٍ بأطول ضلعٍ محدود وتُحفظ JPEG، فتخفّ الحمولةُ ويبقى وضوحُها في PDF.
 * عميليٌّ حصرًا. **ويُعيد الصورةَ مرّتين** (٢٠٢٦-١٢-٠٥): ملفًّا يُرفع إلى الدلو برابطٍ موقَّع (`requestReportImageUpload`)، وعنوانَ
 * بياناتٍ (`data:`) يُرى في المحرّر ومعاينته لحظتَها بلا انتظار رابط القراءة (وهو وحدَه ما تحفظه معاينةُ جهاز التطوير).
 */
// 1280 بكسلًا بجودة 0.78 (نحو مئتي كيلوبايت): أخفُّ على الرفع وعلى رسم الصفحات، وحدُّ الدلو (`REPORT_IMAGE_MAX_BYTES`) أرحبُ منه بكثير
const MAX_SIDE = 1280;
const QUALITY = 0.78;

export type ShrunkImage = { blob: Blob; url: string };

export async function shrinkImage(file: File): Promise<ShrunkImage> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("نوع الصورة غير مقبول.");
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const s = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s);
    c.height = Math.round(img.naturalHeight * s);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("تعذّر تجهيز الصورة.");
    // أرضٌ بيضاء تحت الشفّاف: JPEG لا يحمل الشفافية فيسودّ ما خلفها
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", QUALITY));
    if (!blob) throw new Error("تعذّر تجهيز الصورة.");
    const url = c.toDataURL("image/jpeg", QUALITY);
    c.width = 0;
    return { blob, url };
  } finally {
    URL.revokeObjectURL(src);
  }
}
