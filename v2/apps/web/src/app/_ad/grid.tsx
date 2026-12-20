"use client";

/**
 * **جدولُ البيانات** (٢٠٢٦-١١-٠٨، لنتائج الاستبيان): مصفوفةٌ كاملة — سطرٌ لكلّ سجلّ وعمودٌ لكلّ حقل — تُمرَّر أفقيًّا وعمودُها الأوّل
 * ثابت. وهو غيرُ جدول الغرف (`AdList`): ذاك قائمةُ سجلّاتٍ بأعمدةٍ قليلةٍ تصير سطورًا في الضيّق؛ وهذا بياناتٌ تُقارَن سطرًا بسطر
 * (استبيانُ تسجيلٍ بعشرين حقلًا)، فلا يُطوى ولا يُقصّ: الخليّةُ تلتفّ على عرضٍ أقصاه (على `.ad-grid-c` داخلها: المتصفّحُ يتجاهل أقصى العرض على خليّة الجدول)، والجدولُ يُمرَّر. ويُبلَغ باللوحة (`region`).
 * و`on`: العمودُ المؤكَّد (سؤالُ التصفية).
 */
import { useEffect, useRef, type ReactNode } from "react";

/** من كم حرفًا يُعدّ الجوابُ طويلًا */
const WIDE_AT = 60;

export type AdGridColumn = { key: string; label: string };
/**
 * الخليّةُ نصٌّ في الغالب، وقد تحمل أزرارًا (محمد ٢٠٢٦-١٢-٠٢: مرفقاتُ الاستبيان تُنزَّل من جدول بياناته، كلُّ ملفٍّ زرٌّ باسمه وختم التنزيل،
 * لا اسمٌ ملوّنٌ ولا مسطَّر). والفارغُ «—» كما كان، والعرضُ الأقصى للنصّ الطويل وحده.
 */
export type AdGridRow = { id: string | number; head: ReactNode; cells: ReactNode[] };

export function AdDataGrid({ label, head, columns, rows, on }: {
  label: string;
  /** اسمُ العمود الأوّل الثابت («المجيب») */
  head: string;
  columns: AdGridColumn[];
  rows: AdGridRow[];
  on?: string | null;
}) {
  // عمودٌ فيه جوابٌ طويلٌ يُحفظ له عرضُه الأقصى حين تكثر الأعمدة، فلا يصير مقالًا بعرض كلمتين
  const wide = columns.map((_, i) => rows.some((r) => { const v = r.cells[i]; return typeof v === "string" && v.length > WIDE_AT; }));
  /**
   * **قاعٌ يلحقك** (محمد ٢٠٢٦-١٢-٠٢، «ب» من شكلين مبنيّين، بعد محاولتين ردّهما «شاطحًا وليس جزءًا من الجدول»): كان شريطُ التمرير الأفقيّ في
   * قاع جدولٍ طويل، فلا يصل إلى الأعمدة الأخرى إلّا من نزل إلى آخر الصفحة. فما دام قاعُ الجدول خارج الشاشة ينتهي قسمُه عند أسفلها بقاعه
   * (زاويتاه وحدُّه وأرضُ رأس الجدول) وفيه شريطُ الجدول الوحيد، ويستقرّ تحت آخر سطرٍ حين تبلغه. والتمريرُ متزامنٌ في الاتّجاهين.
   * (رُفض: الجدولُ بطول الشاشة تمرّ سطورُه داخله «أ»، والشريطُ العاري فوق السطور.)
   */
  const box = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const g = box.current, r = rail.current, k = knob.current;
    if (!g || !r || !k) return;
    // القاعُ هو شريطُ الجدول الوحيد: يُخفى الشريطُ الأصليّ متى ظهر القاع، فلا شريطان (محمد ٢٠٢٦-١٢-٠٢).
    // ومقبضُه مرسومٌ لا شريطَ متصفّحٍ ثانٍ يُزامَن: المزامنةُ أخّرت المقبضَ عن الفأرة وأرجفته وأنت تسحبه،
    // فصار المقبضُ يُحسب من موضع الجدول نفسِه، والسحبُ يحرّك الجدولَ مباشرة.
    const rtl = () => getComputedStyle(g).direction === "rtl";
    const max = () => g.scrollWidth - g.clientWidth;
    const room = () => r.clientWidth - k.offsetWidth;
    const place = () => {
      const m = max();
      const at = m > 0 ? Math.abs(g.scrollLeft) / m : 0;
      k.style.setProperty("inset-inline-start", `${at * room()}px`);
    };
    const size = () => {
      const need = max() > 1;
      g.toggleAttribute("data-follow", need);
      r.closest(".ad-dgrid-follow")?.toggleAttribute("data-off", !need);
      if (!need) return;
      k.style.setProperty("inline-size", `${Math.max(r.clientWidth * (g.clientWidth / g.scrollWidth), 32)}px`);
      place();
    };
    const to = (at: number) => {
      const v = Math.min(Math.max(at, 0), 1) * max();
      g.scrollLeft = rtl() ? -v : v;
    };
    // السحب: المقبضُ يبقى تحت الفأرة حيث أمسكته
    let from = 0, start = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (e.target !== k) {
        // نقرةٌ في السكّة: يقفز المقبضُ فيقع وسطُه حيث نقرت، ثمّ يُسحب من هناك
        const box2 = r.getBoundingClientRect();
        const off = rtl() ? box2.right - e.clientX : e.clientX - box2.left;
        to((off - k.offsetWidth / 2) / (room() || 1));
      }
      from = e.clientX;
      start = max() > 0 ? Math.abs(g.scrollLeft) / max() : 0;
      r.setPointerCapture(e.pointerId);
      r.setAttribute("data-drag", "");
    };
    const move = (e: PointerEvent) => {
      if (!r.hasPointerCapture(e.pointerId)) return;
      const dx = (e.clientX - from) * (rtl() ? -1 : 1);
      to(start + dx / (room() || 1));
    };
    const up = (e: PointerEvent) => {
      if (r.hasPointerCapture(e.pointerId)) r.releasePointerCapture(e.pointerId);
      r.removeAttribute("data-drag");
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(g);
    ro.observe(r);
    g.addEventListener("scroll", place);
    r.addEventListener("pointerdown", down);
    r.addEventListener("pointermove", move);
    r.addEventListener("pointerup", up);
    r.addEventListener("pointercancel", up);
    return () => {
      ro.disconnect();
      g.removeEventListener("scroll", place);
      r.removeEventListener("pointerdown", down);
      r.removeEventListener("pointermove", move);
      r.removeEventListener("pointerup", up);
      r.removeEventListener("pointercancel", up);
    };
  }, [rows.length, columns.length]);
  return (
    <>
    <div ref={box} className="ad-dgrid" tabIndex={0} role="region" aria-label={label}>
      <table className="ad-grid-t" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{head}</th>
            {columns.map((c, i) => <th key={c.key} scope="col" data-on={on === c.key ? "" : undefined}><span className="ad-grid-c" data-wide={wide[i] || undefined}>{c.label}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.head}</th>
              {r.cells.map((v, i) => (
                <td key={columns[i]?.key ?? i} data-na={v ? undefined : ""} data-on={on && columns[i]?.key === on ? "" : undefined}><span className="ad-grid-c" data-wide={wide[i] || undefined}>{v || "—"}</span></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="ad-dgrid-follow" aria-hidden data-off=""><div className="ad-dgrid-foot"><div ref={rail} className="ad-dgrid-rail"><div ref={knob} className="ad-dgrid-knob" /></div></div></div>
    </>
  );
}
