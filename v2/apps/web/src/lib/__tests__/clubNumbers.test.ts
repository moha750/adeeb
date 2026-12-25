import { describe, expect, it } from "vitest";
import { rankNumbers, roundDown } from "@/app/_components/clubNumbers";
import { NO_PARTS, shownOf, sumParts, toStat, type StatRecord } from "@/app/dashboard/website/achievements/vocab";

const row = (p: Partial<StatRecord>): StatRecord => ({
  id: "a", label: "فعالية", source: "typed", count_number: 0, plus_flag: false, parts: null,
  image_url: null, image_at: "top", is_visible: true, counted_at: null, created_at: "2026-12-25T00:00:00Z", ...p,
});

describe("أدِيب بالأرقام", () => {
  it("التقريبُ إلى أسفل، فلا يُقال «أكثر من» رقمٍ لم نبلغه", () => {
    expect([2_563_410, 2_500_000, 9_998, 471, 7].map(roundDown)).toEqual([2_500_000, 2_500_000, 9_900, 470, 7]);
  });
  it("الأكبرُ أوّلًا، وما لا قيمةَ له يغيب", () => {
    const items = [108, 0, 471].map((value) => ({ id: `${value}`, value, label: "" }));
    expect(rankNumbers(items).map((x) => x.value)).toEqual([471, 108]);
  });
  it("المشاهداتُ مجموعًا واحدًا تبقى كما كُتبت", () => {
    const s = toStat(row({ source: "platforms", count_number: 2_500_000, plus_flag: true }), []);
    expect(s.parts).toBeNull();
    expect(shownOf(s)).toEqual({ value: 2_500_000, over: true });
  });
  it("رقمُ النظام من الحساب لا من العمود، ولا يُقرَّب", () => {
    const s = toStat(row({ source: "community", count_number: 5, plus_flag: true }), [{ source: "community", n: 471 }]);
    expect(shownOf(s)).toEqual({ value: 471, over: false });
  });
  it("منصّةٌ ناقصةٌ في السجلّ صفر", () => {
    const s = toStat(row({ source: "platforms", parts: { x: 10 } }), []);
    expect(s.parts).toEqual({ ...NO_PARTS, x: 10 });
    expect(sumParts(s.parts!)).toBe(10);
  });
});
