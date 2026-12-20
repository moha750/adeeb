import path from "node:path";
import { cropPixels, fitSize, judgePhoto } from "@/lib/signatures/clean";
import { fieldOf, loopsPath, traceInk } from "@/lib/signatures/trace";
import { readPng } from "@/lib/signatures/__tests__/png";

/**
 * **معاينةٌ على جهاز التطوير وحده: صورةُ ورقةٍ حقيقيّة بحافّتها بعد القصّ** (٢٠٢٦-١٢-٠٦)، لحالة «توقيعان مختلفان» في نموذج الخطاب
 * (`PaperPreviewRooms`، `?by=shapes`). تمرّ الصورةُ (`__tests__/paper-edge-signature.png`، مثبّتُ مِعيار القصّ: ورقةُ محمد وتوقيعٌ مخترَعٌ مكانَ توقيعه) بالطريق نفسِه الذي في
 * المتصفّح (`judgePhoto` ← القصّ ← التتبّع ← `loopsPath`) وتخرج SVG كما يُرفع. فما يُرى في الورقة هو ما يخرج من الصورة اليوم.
 * وفي الموقع الحيّ لا شيء هنا.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.NODE_ENV === "production") return new Response(null, { status: 404 });
  const file = path.join(process.cwd(), "src/lib/signatures/__tests__/paper-edge-signature.png");
  const r = judgePhoto(readPng(file));
  if (!r.ok) return new Response(r.flaw, { status: 422 });
  const cut = cropPixels(r.pixels, r.box);
  const alpha = new Uint8Array(cut.width * cut.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = cut.data[i * 4 + 3];
  const f = fieldOf(alpha, cut.width, cut.height);
  const fit = fitSize(cut.width, cut.height);
  const d = loopsPath(traceInk(f.field, f.w, f.h), (fit.w / cut.width) * f.k, (fit.cw - fit.w) / 2, (fit.ch - fit.h) / 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${fit.cw}" height="${fit.ch}" viewBox="0 0 ${fit.cw} ${fit.ch}"><path fill="black" fill-rule="evenodd" d="${d}"/></svg>`;
  return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "no-store" } });
}
