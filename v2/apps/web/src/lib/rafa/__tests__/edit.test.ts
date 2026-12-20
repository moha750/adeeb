/**
 * مِعيارُ محرّر صورة رفة — **الحسابُ النقيّ وحده** (اللوحُ والمؤشّرُ في المتصفّح): الإطارُ يبقى داخلَ الصورة المائلة بعد كلّ حركة،
 * والمنشورُ المرسومُ بمصفوفته هو الإطارُ نفسُه ركنًا بركن، ولا ركنَ من القصّة خارجَ الأصل (فلا ركنَ فارغًا)، والحفظُ يعود كما كان.
 */
import { describe, expect, it } from "vitest";
import {
  RAFA_EDIT_PLAIN, applyAffine, asRafaEdit, clampRafaFrame, fitsRafaFrame, flipRafaEdit, largestRafaFrame, maxHalfWidth, moveRafaFrame,
  orientedSize, rafaCropOf, rafaFrameBox, rafaFrameCenter, rafaFrameOf, rafaPostMatrix, rafaStageMatrix, rafaStagePoint, resizeRafaFrame,
  tidyRafaEdit, tiltRafaFrame, turnRafaEdit, zoomRafaFrame, type Affine, type RafaEdit, type RafaFrame, type RafaTurn, type Size,
} from "../edit";

const OUT: Size = { w: 1080, h: 1920 };
const PHOTOS: Size[] = [{ w: 2560, h: 1707 }, { w: 1440, h: 2560 }, { w: 2000, h: 2000 }, { w: 2560, h: 640 }, { w: 300, h: 2400 }];
const ANGLES = [0, 1, -3, 7.5, 12, -20, 33, -45, 45];

/** مولّدٌ ثابتُ البذرة: المِعيارُ يُعاد كما هو */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function invert(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det, (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}

/** أركانُ القصّة الأربعة تقع في الأصل (بسماحٍ بالبكسل): لا ركنَ فارغًا */
function postInsidePhoto(nat: Size, e: RafaEdit, f: RafaFrame, bleed = 0, tol = 1e-3) {
  const inv = invert(rafaPostMatrix(nat, e, f, OUT, bleed));
  return [[0, 0], [OUT.w, 0], [0, OUT.h], [OUT.w, OUT.h]].every(([x, y]) => {
    const p = applyAffine(inv, x, y);
    return p.x >= -tol && p.y >= -tol && p.x <= nat.w + tol && p.y <= nat.h + tol;
  });
}

describe("الإطارُ داخل الصورة المائلة", () => {
  it("أكبرُ إطارٍ في الوسط يتّسع بالضبط، ويلمس حدَّها", () => {
    for (const nat of PHOTOS) for (const angle of ANGLES) {
      const o = orientedSize(nat, 0);
      const f = largestRafaFrame(o, angle);
      expect(fitsRafaFrame(o, angle, f)).toBe(true);
      expect(fitsRafaFrame(o, angle, { ...f, hw: f.hw * 1.001 })).toBe(false);
    }
  });

  it("كلُّ حركةٍ عشوائيّة (سحبٌ ومقابضُ وقرصٌ وميل) تنتهي داخلها", () => {
    const r = rng(7);
    for (const nat of PHOTOS) for (const turn of [0, 1, 2, 3] as RafaTurn[]) {
      const o = orientedSize(nat, turn);
      let angle = 0;
      let f = largestRafaFrame(o, angle);
      let base: RafaFrame | null = null;
      for (let i = 0; i < 400; i++) {
        const k = Math.floor(r() * 4);
        if (k === 0) { f = moveRafaFrame(o, angle, f, (r() - 0.5) * o.w, (r() - 0.5) * o.h); base = null; }
        else if (k === 1) {
          const sx = r() < 0.5 ? 1 : -1, sy = r() < 0.5 ? 1 : -1;
          f = resizeRafaFrame(o, angle, f, sx, sy, (r() - 0.5) * o.w * 1.6, (r() - 0.5) * o.h * 1.6);
          base = null;
        } else if (k === 2) { f = zoomRafaFrame(o, angle, f, f.hw * (0.5 + r())); base = null; }
        else {
          base ??= f;
          angle = Math.round((r() - 0.5) * 90);
          f = tiltRafaFrame(o, angle, base);
        }
        expect(fitsRafaFrame(o, angle, f)).toBe(true);
        expect(f.hw).toBeGreaterThan(0);
      }
    }
  });

  it("الميلُ يُبقي الموضوعَ ويصغّر الإطار، والرجوعُ يعيد مقاسَه", () => {
    const o = { w: 2400, h: 1600 };
    const base: RafaFrame = { cx: 300, cy: -100, hw: 380 };
    const tilted = tiltRafaFrame(o, 20, base);
    expect(tilted.cx).toBeCloseTo(300);
    expect(tilted.cy).toBeCloseTo(-100);
    expect(tilted.hw).toBeLessThan(base.hw);
    expect(tiltRafaFrame(o, 0, base)).toEqual(base);
    expect(tiltRafaFrame(o, 12, null)).toEqual(largestRafaFrame(o, 12));
  });

  it("المقبضُ يُبقي الركنَ المقابلَ في موضعه على الشاشة", () => {
    const o = { w: 2400, h: 1600 };
    const angle = 8;
    const f = clampRafaFrame(o, angle, { cx: 0, cy: 0, hw: 200 });
    const opposite = (g: RafaFrame) => { const c = rafaFrameCenter(angle, g); return { x: c.x - g.hw, y: c.y - g.hw * 16 / 9 }; };
    const g = resizeRafaFrame(o, angle, f, 1, 1, 400, 500);
    expect(opposite(g).x).toBeCloseTo(opposite(f).x, 6);
    expect(opposite(g).y).toBeCloseTo(opposite(f).y, 6);
    expect(g.hw).toBeGreaterThan(f.hw);
    // إلى ما وراء الحدّ: يقف عند أكبر ما يتّسع، ولا يخرج
    const far = resizeRafaFrame(o, angle, f, 1, 1, 1e5, 1e5);
    expect(fitsRafaFrame(o, angle, far)).toBe(true);
    expect(opposite(far).x).toBeCloseTo(opposite(f).x, 6);
  });

  it("ما لا يُقرأ يعود أكبرَ إطارٍ في الوسط", () => {
    const o = { w: 1000, h: 1500 };
    expect(clampRafaFrame(o, 5, { cx: Number.NaN, cy: 0, hw: 10 })).toEqual(largestRafaFrame(o, 5));
  });
});

describe("المنشورُ هو الإطار", () => {
  it("أركانُ الإطار تقع على أركان القصّة، ولا ركنَ منها خارج الأصل", () => {
    const r = rng(11);
    for (const nat of PHOTOS) for (const turn of [0, 1, 2, 3] as RafaTurn[]) for (const flip of [false, true]) for (const angle of ANGLES) {
      const e: RafaEdit = { turn, flip, angle, crop: null };
      const o = orientedSize(nat, turn);
      const f = clampRafaFrame(o, angle, { cx: (r() - 0.5) * o.w, cy: (r() - 0.5) * o.h, hw: maxHalfWidth(o, angle) * (0.2 + r() * 0.8) });
      const m = rafaPostMatrix(nat, e, f, OUT);
      // الإطارُ في محاور الصورة القائمة: أركانُه المدوَّرةُ معها، تُرَدّ إلى الأصل ثمّ تُرسم
      // (مصفوفةُ السطح بلا ميلٍ وبمقاس الصورة القائمة: الصورةُ القائمةُ من ركنها)
      const toNat = invert(rafaStageMatrix(nat, { ...e, angle: 0 }, o));
      const t = (angle * Math.PI) / 180;
      for (const [sx, sy, X, Y] of [[-1, -1, 0, 0], [1, -1, OUT.w, 0], [-1, 1, 0, OUT.h], [1, 1, OUT.w, OUT.h]]) {
        const dx = sx * f.hw, dy = sy * f.hw * 16 / 9;
        // الركنُ على الشاشة (dx,dy) يُعاد إلى محاور الصورة بعكس الميل
        const qx = f.cx + dx * Math.cos(t) + dy * Math.sin(t);
        const qy = f.cy - dx * Math.sin(t) + dy * Math.cos(t);
        const n = applyAffine(toNat, qx + o.w / 2, qy + o.h / 2);
        const p = applyAffine(m, n.x, n.y);
        expect(p.x).toBeCloseTo(X, 6);
        expect(p.y).toBeCloseTo(Y, 6);
      }
      expect(postInsidePhoto(nat, e, f)).toBe(true);
      expect(postInsidePhoto(nat, e, f, 1, -1e-3)).toBe(true);
    }
  });

  it("السطحُ والإطارُ فوقه بالحساب نفسِه: ركنُ الإطار على السطح يقع على النقطة نفسِها من الصورة", () => {
    const nat = { w: 2560, h: 1707 };
    const stage = { w: 640, h: 640 * 1707 / 2560 };
    for (const angle of ANGLES) for (const flip of [false, true]) {
      const e: RafaEdit = { turn: 0, flip, angle, crop: null };
      const o = orientedSize(nat, 0);
      const f = clampRafaFrame(o, angle, { cx: 120, cy: -80, hw: 300 });
      const box = rafaFrameBox(o, angle, f);
      // ركنُ الإطار الأيسرُ الأعلى على السطح، يُعاد إلى الأصل بمصفوفة السطح، ثمّ يُرسم بمصفوفة المنشور
      const n = applyAffine(invert(rafaStageMatrix(nat, e, stage)), box.x * stage.w, box.y * stage.h);
      const p = applyAffine(rafaPostMatrix(nat, e, f, OUT), n.x, n.y);
      expect(p.x).toBeCloseTo(0, 4);
      expect(p.y).toBeCloseTo(0, 4);
      // والمؤشّرُ في وسط الإطار على السطح هو مركزُه على الشاشة
      const mid = rafaStagePoint(o, angle, box.x + box.w / 2, box.y + box.h / 2);
      const c = rafaFrameCenter(angle, f);
      expect(mid.x).toBeCloseTo(c.x, 6);
      expect(mid.y).toBeCloseTo(c.y, 6);
    }
  });

  it("الإطارُ بين 0 و1 حتى ميل 45°", () => {
    for (const nat of PHOTOS) for (const angle of ANGLES) {
      const o = orientedSize(nat, 0);
      for (const [cx, cy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const f = clampRafaFrame(o, angle, { cx: cx * o.w, cy: cy * o.h, hw: maxHalfWidth(o, angle) * 0.3 });
        const c = rafaCropOf(o, f);
        expect(c.x).toBeGreaterThanOrEqual(-1e-9);
        expect(c.y).toBeGreaterThanOrEqual(-1e-9);
        expect(c.x + c.w).toBeLessThanOrEqual(1 + 1e-9);
        expect(c.y + c.h).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
  });
});

describe("القلبُ والتدويرُ والحفظ", () => {
  it("القلبُ يرسم المنشورَ نفسَه معكوسًا", () => {
    const nat = { w: 2000, h: 1500 };
    const o = orientedSize(nat, 0);
    const e: RafaEdit = { turn: 0, flip: false, angle: 9, crop: rafaCropOf(o, clampRafaFrame(o, 9, { cx: 200, cy: 100, hw: 250 })) };
    const g = flipRafaEdit(e);
    const m1 = rafaPostMatrix(nat, e, rafaFrameOf(o, e.angle, e.crop), OUT);
    const m2 = rafaPostMatrix(nat, g, rafaFrameOf(o, g.angle, g.crop), OUT);
    for (const [x, y] of [[100, 200], [1500, 300], [900, 1400]]) {
      const a = applyAffine(m1, x, y), b = applyAffine(m2, x, y);
      expect(b.x).toBeCloseTo(OUT.w - a.x, 4);
      expect(b.y).toBeCloseTo(a.y, 4);
    }
    expect(flipRafaEdit(g)).toEqual(e);
  });

  it("التدويرُ مع عقارب الساعة كما يُرى، مقلوبةً أو لا", () => {
    expect(turnRafaEdit(RAFA_EDIT_PLAIN).turn).toBe(1);
    expect(turnRafaEdit({ ...RAFA_EDIT_PLAIN, flip: true }).turn).toBe(3);
    // المقلوبةُ: ما كان أعلى الصورة القائمة يصير يمينَها
    const nat = { w: 400, h: 300 };
    const e = { turn: 0 as RafaTurn, flip: true, angle: 0 };
    const top = applyAffine(rafaStageMatrix(nat, e, { w: 400, h: 300 }), 200, 0);
    const turned = { ...e, turn: turnRafaEdit({ ...e, crop: null }).turn };
    const after = applyAffine(rafaStageMatrix(nat, turned, { w: 300, h: 400 }), 200, 0);
    expect(top.y).toBeCloseTo(0);
    expect(after.x).toBeCloseTo(300);
  });

  it("الحفظُ: أكبرُ إطارٍ في الوسط فارغ، وما سواه يعود كما كان، والقاعدةُ تقبله", () => {
    const o = { w: 2560, h: 1707 };
    expect(tidyRafaEdit(o, { turn: 0, flip: false, angle: 4.4, crop: rafaCropOf(o, largestRafaFrame(o, 4)) }).crop).toBeNull();
    const f = clampRafaFrame(o, 6, { cx: 321.123456, cy: -12.5, hw: 400 });
    const t = tidyRafaEdit(o, { turn: 0, flip: false, angle: 6, crop: rafaCropOf(o, f) });
    const back = rafaFrameOf(o, 6, t.crop);
    expect(back.cx).toBeCloseTo(f.cx, 2);
    expect(back.hw).toBeCloseTo(f.hw, 2);
    expect(asRafaEdit(t)).toEqual(t);
  });

  it("ما خرج عن قاعدة القاعدة يُرفض", () => {
    const ok = { turn: 1, flip: true, angle: -12, crop: { x: 0.1, y: 0, w: 0.5, h: 1 } };
    expect(asRafaEdit(ok)).toEqual(ok);
    expect(asRafaEdit({ ...ok, crop: null })).toEqual({ ...ok, crop: null });
    for (const bad of [
      { ...ok, turn: 4 }, { ...ok, turn: 1.5 }, { ...ok, flip: "yes" }, { ...ok, angle: 46 }, { ...ok, angle: Number.NaN },
      { ...ok, crop: { x: -0.01, y: 0, w: 0.5, h: 1 } }, { ...ok, crop: { x: 0.6, y: 0, w: 0.5, h: 1 } },
      { ...ok, crop: { x: 0, y: 0, w: 0, h: 1 } }, { ...ok, crop: { x: 0, y: 0, w: 0.5 } }, { ...ok, crop: { x: 0, y: 0, w: Infinity, h: 1 } },
      null, "edit", { ...ok, crop: 3 },
    ]) expect(asRafaEdit(bad)).toBeNull();
  });
});
