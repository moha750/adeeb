import { describe, expect, it } from "vitest";
import type { PublicActivity } from "@/app/activities/data";
import { activityTicket } from "@/lib/activityTicket";

/** تذكرةُ الفعاليّة: حالُها وزرُّها من بياناتها، والأسبقُ في الترتيب يغلب */
const make = (x: Partial<PublicActivity> = {}) => activityTicket({
  id: "a", name: "ورشة ٣", description: null, type: "workshop", location: "مدرج معمل كود", locationUrl: null, date: "2026-05-04", dateLabel: "", timeLabel: "", cover: null,
  splitByGender: false, unlimited: false, targetGender: null, totalSeats: 60, totalRemaining: 40, maleSeats: null, femaleSeats: null, maleRemaining: null, femaleRemaining: null,
  full: false, past: false, cancelled: false, startTime: "11:00:00", endTime: null, ...x,
});

describe("activityTicket", () => {
  it("اليومُ على الكعب، والسنةُ لما مضى وحده", () => {
    expect(make()).toMatchObject({ day: "4", month: "مايو", line: "الإثنين، 11 صباحًا", name: "ورشة 3" });
    expect(make({ past: true }).month).toBe("مايو 2026");
  });
  it.each<[string, Partial<PublicActivity>, boolean]>([
    ["انتهت", { past: true, full: true, closed: true }, false],
    ["أُلغيت", { cancelled: true, full: true }, false],
    ["اكتملت المقاعد", { full: true, closed: true }, false],
    ["أُغلق التسجيل", { closed: true, totalRemaining: 5 }, false],
    ["التسجيل مفتوح", { unlimited: true }, true],
    ["المقاعد متاحة", { totalRemaining: 11 }, true],
    ["بقي 10 مقاعد", { totalRemaining: 10 }, true],
    ["بقي مقعد واحد", { totalRemaining: 1 }, true],
    ["المقاعد متاحة للنساء", { splitByGender: true, maleRemaining: 0, femaleRemaining: 40 }, true],
    ["بقي 3 مقاعد للرجال", { splitByGender: true, maleRemaining: 3, femaleRemaining: 0 }, true],
  ])("%s", (text, x, open) => {
    const t = make(x);
    expect(t.state.text).toBe(text);
    expect(t.open).toBe(open);
  });
});
