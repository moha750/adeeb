/**
 * **فكُّ PNG في المِعيار بلا حزمة** — صورةُ الورقة الحقيقيّة (`paper-edge-signature.png`) تُقرأ هنا كما يعطيها `getImageData`. المِعيارُ
 * بيئتُه `node` لا متصفّح، وفكُّ PNG ثمانيِّ البتّ غيرِ المتشابك قصيرٌ: قطعُ IDAT تُوصل وتُنفخ بـ`zlib`، ثمّ يُعكس مرشّحُ كلّ سطر.
 * فلا حزمةَ تُضاف لملفٍّ واحد. (حُفظت PNG لا JPEG: الـJPEG يفكّه كلُّ فاكٍّ بفروقٍ صغيرة، والـPNG بكسلاتُه هي هي.)
 */
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import type { Pixels } from "../clean";

export function readPng(path: string): Pixels {
  const buf = readFileSync(path);
  let pos = 8, width = 0, height = 0, type = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const kind = buf.toString("latin1", pos + 4, pos + 8);
    const body = buf.subarray(pos + 8, pos + 8 + len);
    if (kind === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error("PNG: ثمانيُّ البتّ غيرُ متشابكٍ وحده");
      type = body[9];
    } else if (kind === "IDAT") idat.push(body);
    else if (kind === "IEND") break;
    pos += 12 + len;
  }
  const bpp = type === 2 ? 3 : type === 6 ? 4 : 0;
  if (!bpp) throw new Error("PNG: RGB أو RGBA وحده");
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[i] = v & 255;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      data[o] = cur[x * bpp];
      data[o + 1] = cur[x * bpp + 1];
      data[o + 2] = cur[x * bpp + 2];
      data[o + 3] = bpp === 4 ? cur[x * bpp + 3] : 255;
    }
    prev.set(cur);
  }
  return { width, height, data };
}
