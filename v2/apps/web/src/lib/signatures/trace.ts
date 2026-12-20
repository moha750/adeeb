/**
 * **من الحبر إلى رسم** (محمد ٢٠٢٦-١٢-٠٥): الصورةُ المقبولة لا تُرفع صورةً، بل تُتتبَّع حدودُ حبرها خطوطًا ثمّ تُملأ بلون قلم الموقع
 * الواحد، فيبدو التوقيعُ مرسومًا على الموقع لا ملصوقًا من ورقة: لا ملمسَ ورق، ولا ظلّ، ولا حبرٌ يخفّ ويغمق.
 *
 * الخطوات (كلُّها نقيّة، تُقاس في `__tests__/trace.test.ts`):
 * ١) **الحقل**: شفافيّةُ الحبر المنظَّف (٠ ورق، ١ حبر) بين ٠ و١، يُصغَّر بمتوسّط المربّعات إن زاد على حاجة الملفّ (`fieldOf`).
 * ٢) **تنظيفُ القناع** على العتبة: النقطةُ المعزولة تُمحى، والثقبُ بحجم نقطةٍ يُسدّ (`tidyField`)، ثمّ تنعيمٌ خفيفٌ (١-٢-١) يذيب
 *    درجاتِ السلّم في الحوافّ المائلة.
 * ٣) **المربّعاتُ الزاحفة** (`marchingSquares`): حدودٌ مغلقةٌ بدقّةٍ دون النقطة، بالحبر دائمًا في جهةٍ واحدة من السير، فالحدُّ الخارجيُّ
 *    وحدُّ الثقب يدوران عكسَ بعض. والسرجُ (قطران متقابلان) يُفصل بمتوسّط الخليّة.
 * ٤) **التبسيط** (`simplifyLoop`، رامر-دوغلاس-بوكر على الحلقة المغلقة): تسقط النقاطُ التي لا تغيّر الشكلَ أكثرَ من جزءٍ من نقطة.
 * ٥) **المنحنيات** (`loopsPath`): مسارُ SVG تربيعيٌّ يمرّ بأوساط الأضلاع وينعطف عند النقاط (كخطّ لوح الرسم في `draw.ts`)، يُملأ
 *    **بالزوجيّ-الفرديّ** فتبقى ثقوبُ الحروف (عينُ الهاء، وبطنُ الصاد) مفتوحة.
 */

export type Pt = { x: number; y: number };
export type Loop = Pt[];

export const TRACE = {
  /** حدُّ الحبر في الحقل بعد التنعيم: أخفضُ من النصف قليلًا، فالخطُّ الرفيعُ (نقطةٌ واحدةٌ عرضًا) لا ينقطع */
  iso: 0.4,
  /** أقصى ما يبتعد الشكلُ المبسَّط عن الحدّ، بنقاط الحقل (والملفُّ نفسُه بنصفها أو أقلّ، فلا يُرى) */
  simplify: 0.3,
  /** حلقةُ حبرٍ أصغرُ من هذا (بالنقاط المربّعة) ذرّةٌ تُترك، وثقبٌ أصغرُ من هذا يُسدّ */
  minArea: 6,
  minHole: 3,
  /** أكبرُ حقلٍ يُتتبَّع: ضعفُ عرض الملفّ المرفوع وارتفاعه يكفي حدَّه بأضعاف */
  maxWidth: 2000,
  maxHeight: 1200,
} as const;

/** **الحقل** من شفافيّة الصورة المنظَّفة، مصغَّرًا بمتوسّط مربّعاتٍ صحيحة إن زاد على الحدّ. `k` نسبةُ التصغير (١ بلا تصغير). */
export function fieldOf(alpha: ArrayLike<number>, w: number, h: number, max = 255): { field: Float32Array; w: number; h: number; k: number } {
  const k = Math.max(1, Math.ceil(Math.max(w / TRACE.maxWidth, h / TRACE.maxHeight)));
  const fw = Math.ceil(w / k), fh = Math.ceil(h / k);
  const field = new Float32Array(fw * fh);
  for (let y = 0; y < fh; y++) {
    for (let x = 0; x < fw; x++) {
      let s = 0, n = 0;
      for (let yy = y * k; yy < Math.min(h, (y + 1) * k); yy++) {
        for (let xx = x * k; xx < Math.min(w, (x + 1) * k); xx++) { s += alpha[yy * w + xx]; n++; }
      }
      field[y * fw + x] = n ? s / n / max : 0;
    }
  }
  return { field, w: fw, h: fh, k };
}

/** **تنظيفُ القناع**: نقطةٌ فوق العتبة بلا جارٍ فوقها تُمحى، ونقطةٌ تحتها جيرانُها الأربعةُ فوقها تُسدّ. ثمّ تنعيمُ ١-٢-١ في الاتّجاهين. */
export function tidyField(f: Float32Array, w: number, h: number, iso: number = TRACE.iso): Float32Array {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && f[y * w + x] >= iso;
  const g = new Float32Array(f);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (on(x, y)) {
        let any = false;
        for (let dy = -1; dy <= 1 && !any; dy++) for (let dx = -1; dx <= 1 && !any; dx++) if ((dx || dy) && on(x + dx, y + dy)) any = true;
        if (!any) g[p] = 0;
      } else if (on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) {
        g[p] = Math.max(f[p - 1], f[p + 1], f[p - w], f[p + w]);
      }
    }
  }
  // التنعيم: الحافّةُ خارجَ الحقل ورق
  const t = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      t[p] = ((x > 0 ? g[p - 1] : 0) + 2 * g[p] + (x < w - 1 ? g[p + 1] : 0)) / 4;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      out[p] = ((y > 0 ? t[p - w] : 0) + 2 * t[p] + (y < h - 1 ? t[p + w] : 0)) / 4;
    }
  }
  return out;
}

/**
 * **المربّعاتُ الزاحفة**: حدودُ ما بلغ العتبةَ حلقاتٍ مغلقة. الحقلُ محاطٌ بإطارٍ من الورق فلا تنفتح حلقةٌ على حافّته.
 * النقاطُ بإحداثيّات النقاط (مركزُ النقطة الأولى ٠٫٥)، فتنطبق على الصورة نفسِها.
 */
export function marchingSquares(f: Float32Array, w: number, h: number, iso: number = TRACE.iso): Loop[] {
  const GW = w + 2, GH = h + 2;
  const val = (i: number, j: number) => (i < 1 || j < 1 || i > w || j > h ? 0 : f[(j - 1) * w + (i - 1)]);
  const keys = GW * GH * 2;
  const next = new Int32Array(keys).fill(-1);
  const ex = new Float32Array(keys), ey = new Float32Array(keys);
  const clampT = (t: number) => (t < 0.001 ? 0.001 : t > 0.999 ? 0.999 : t);
  // نقطةُ العبور على الضلع، وتُكتب مرّةً واحدة (الخليّتان المتجاورتان تريان الضلعَ نفسَه)
  const hEdge = (i: number, j: number) => {
    const key = (j * GW + i) * 2;
    const a = val(i, j), b = val(i + 1, j);
    ex[key] = i + clampT((iso - a) / (b - a)) - 0.5;
    ey[key] = j - 0.5;
    return key;
  };
  const vEdge = (i: number, j: number) => {
    const key = (j * GW + i) * 2 + 1;
    const a = val(i, j), b = val(i, j + 1);
    ex[key] = i - 0.5;
    ey[key] = j + clampT((iso - a) / (b - a)) - 0.5;
    return key;
  };
  /** قطعةٌ من ضلعٍ إلى ضلع، يُختار اتّجاهُها بحيث يقع الحبرُ يمينَ السير دائمًا (في إحداثيّات الشاشة) */
  const seg = (p: number, q: number, kx: number, ky: number, kin: boolean) => {
    const cross = (ex[q] - ex[p]) * (ky - ey[p]) - (ey[q] - ey[p]) * (kx - ex[p]);
    if ((kin ? cross : -cross) < 0) next[q] = p;
    else next[p] = q;
  };
  for (let j = 0; j < GH - 1; j++) {
    for (let i = 0; i < GW - 1; i++) {
      const va = val(i, j), vb = val(i + 1, j), vc = val(i + 1, j + 1), vd = val(i, j + 1);
      const a = va >= iso, b = vb >= iso, c = vc >= iso, d = vd >= iso;
      if (a === b && b === c && c === d) continue;
      // الأضلاع: أعلى، يمين، أسفل، يسار — والأركان: tl(i,j) tr(i+1,j) br(i+1,j+1) bl(i,j+1) بإحداثيّات الإطار ناقصًا نصفًا
      const T = a !== b ? hEdge(i, j) : -1;
      const R = b !== c ? vEdge(i + 1, j) : -1;
      const B = d !== c ? hEdge(i, j + 1) : -1;
      const L = a !== d ? vEdge(i, j) : -1;
      const cx = (n: number) => n - 0.5;
      const corner = { tl: [cx(i), cx(j), a], tr: [cx(i + 1), cx(j), b], br: [cx(i + 1), cx(j + 1), c], bl: [cx(i), cx(j + 1), d] } as const;
      const cut = (k: keyof typeof corner, e1: number, e2: number) => seg(e1, e2, corner[k][0] as number, corner[k][1] as number, corner[k][2] as boolean);
      if (T >= 0 && R >= 0 && B >= 0 && L >= 0) {
        // السرج: متوسّطُ الخليّة يقول أيُّ القطرين متّصل، فتُقصّ الركنان الآخران
        const mid = (va + vb + vc + vd) / 4 >= iso;
        const cutTl = a !== mid, cutTr = b !== mid, cutBr = c !== mid, cutBl = d !== mid;
        if (cutTl) cut("tl", T, L);
        if (cutTr) cut("tr", T, R);
        if (cutBr) cut("br", R, B);
        if (cutBl) cut("bl", L, B);
        continue;
      }
      if (T >= 0 && R >= 0) cut("tr", T, R);
      else if (R >= 0 && B >= 0) cut("br", R, B);
      else if (B >= 0 && L >= 0) cut("bl", L, B);
      else if (L >= 0 && T >= 0) cut("tl", T, L);
      else if (T >= 0 && B >= 0) cut("tl", T, B);
      else if (L >= 0 && R >= 0) cut("tl", L, R);
    }
  }
  const loops: Loop[] = [];
  const seen = new Uint8Array(keys);
  for (let s = 0; s < keys; s++) {
    if (next[s] < 0 || seen[s]) continue;
    const loop: Loop = [];
    let k = s;
    while (k >= 0 && !seen[k]) {
      seen[k] = 1;
      loop.push({ x: ex[k], y: ey[k] });
      k = next[k];
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

/** مساحةُ الحلقة بإشارتها (الحبرُ والثقبُ بإشارتين متعاكستين) */
export function loopArea(loop: Loop): number {
  let s = 0;
  for (let i = 0, n = loop.length; i < n; i++) {
    const p = loop[i], q = loop[(i + 1) % n];
    s += p.x * q.y - q.x * p.y;
  }
  return s / 2;
}

/** بُعدُ النقطة عن القطعة */
function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** **رامر-دوغلاس-بوكر على الحلقة المغلقة**: تُقسم عند أبعد نقطةٍ عن الأولى، ثمّ يُبسَّط كلُّ نصفٍ بلا عودٍ ذاتيّ (مكدّس) */
export function simplifyLoop(loop: Loop, eps: number = TRACE.simplify): Loop {
  const n = loop.length;
  if (n < 4) return loop.slice();
  let far = 0, best = -1;
  for (let i = 1; i < n; i++) {
    const d = Math.hypot(loop[i].x - loop[0].x, loop[i].y - loop[0].y);
    if (d > best) { best = d; far = i; }
  }
  const pts = loop.concat([loop[0]]);
  const keep = new Uint8Array(n + 1);
  keep[0] = keep[far] = keep[n] = 1;
  const stack: [number, number][] = [[0, far], [far, n]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    let idx = -1, dmax = eps;
    for (let i = s + 1; i < e; i++) {
      const d = segDist(pts[i], pts[s], pts[e]);
      if (d > dmax) { dmax = d; idx = i; }
    }
    if (idx > 0) { keep[idx] = 1; stack.push([s, idx], [idx, e]); }
  }
  const out: Loop = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[i]);
  return out;
}

/**
 * **التتبّعُ كلُّه**: حقلٌ ← تنظيفٌ وتنعيم ← حلقات ← تُترك الذرّاتُ وتُسدّ الثقوبُ الصغيرة ← تبسيط. الحلقاتُ بإحداثيّات الحقل
 * (`fieldOf` يقول نسبتَه إلى الصورة).
 */
export function traceInk(field: Float32Array, w: number, h: number): Loop[] {
  const loops = marchingSquares(tidyField(field, w, h), w, h);
  if (!loops.length) return [];
  // الحلقةُ الكبرى حبرٌ دائمًا (الثقبُ داخلَ حبرٍ أكبرَ منه)، فإشارتُها إشارةُ الحبر
  const areas = loops.map(loopArea);
  let big = 0;
  for (let i = 1; i < areas.length; i++) if (Math.abs(areas[i]) > Math.abs(areas[big])) big = i;
  const ink = Math.sign(areas[big]);
  const out: Loop[] = [];
  loops.forEach((l, i) => {
    const a = areas[i];
    if (Math.sign(a) === ink ? Math.abs(a) < TRACE.minArea : Math.abs(a) < TRACE.minHole) return;
    const s = simplifyLoop(l);
    if (s.length >= 3) out.push(s);
  });
  return out;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * **المسارُ الناعم** بلغة SVG (`Path2D` يقرؤها): لكلّ حلقةٍ منحنياتٌ تربيعيّة من وسط ضلعٍ إلى وسط الذي يليه، تنعطف عند رأسه.
 * `k` تكبيرٌ و`dx`/`dy` إزاحةٌ إلى لوحة الملفّ. يُملأ بـ`evenodd`.
 */
export function loopsPath(loops: Loop[], k = 1, dx = 0, dy = 0): string {
  const P = (p: Pt) => `${r2(p.x * k + dx)} ${r2(p.y * k + dy)}`;
  const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  let d = "";
  for (const l of loops) {
    const n = l.length;
    if (n < 3) continue;
    d += `M${P(mid(l[n - 1], l[0]))}`;
    for (let i = 0; i < n; i++) d += `Q${P(l[i])} ${P(mid(l[i], l[(i + 1) % n]))}`;
    d += "Z";
  }
  return d;
}

/** هل النقطةُ في الحبر بقاعدة الزوجيّ-الفرديّ؟ (للمِعيار ولمن يريد أن يتحقّق من الشكل بلا لوحة) */
export function insideEvenOdd(loops: Loop[], x: number, y: number): boolean {
  let inside = false;
  for (const l of loops) {
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
      const a = l[i], b = l[j];
      if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
  }
  return inside;
}
