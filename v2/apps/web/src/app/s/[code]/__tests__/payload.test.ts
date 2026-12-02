import { describe, expect, it } from "vitest";
import { toPublicQuestions } from "../public";
import { encodeFile, fromStored, toPayload } from "../logic";

// الأنواعُ الجديدة تُحفظ في القاعدة أنواعًا مستقلّة والصفحةُ تقرؤها أعلامًا: الترجمةُ ذهابًا وإيابًا لا تضيّع شيئًا
const row = (id: number, question_type: string, options: unknown, is_required = false) =>
  ({ id, question_text: "س", question_description: null, question_type, is_required, options });

const qs = toPublicQuestions([
  row(1, "section", null),
  row(2, "rating_group", { items: [{ id: "i1", label: "التنظيم" }, { id: "i2", label: "المحتوى" }, { id: "i3", label: "قديم", retired: true }] }, true),
  row(3, "ranking", { choices: [{ id: "a", label: "أ" }, { id: "b", label: "ب" }] }),
  row(4, "consent", { choices: [{ id: "yes", label: "أوافق" }] }),
  row(5, "file_upload", { max_files: 3 }),
  row(6, "single_choice", { other: true, choices: [{ id: "a", label: "أ" }] }),
  row(7, "image_choice", { choices: [{ id: "a", label: "أ", image: "https://x/a.webp" }] }),
]);

describe("ترجمةُ الأنواع الجديدة", () => {
  it("تقرأ الأنواعَ أعلامًا كما اعتُمدت الصفحة", () => {
    const by = Object.fromEntries(qs.map((q) => [q.id, q]));
    expect(by[1].divider).toBe(true);
    expect(by[2]).toMatchObject({ type: "rating_stars", items: ["التنظيم", "المحتوى"], itemIds: ["i1", "i2"], scale: { min: 1, max: 5 } });
    expect(by[3]).toMatchObject({ type: "multiple_choice", rank: true });
    expect(by[4]).toMatchObject({ type: "yes_no", consent: true });
    expect(by[5]).toMatchObject({ file: true, maxFiles: 3 });
    expect(by[6].other).toBe(true);
    expect(by[7].images).toEqual(["https://x/a.webp"]);
  });

  it("ترسل الإجاباتِ بأشكال القاعدة", () => {
    const f = encodeFile({ path: "surveys/9/x.pdf", name: "سيرة.pdf", size: 10, type: "application/pdf" });
    const out = toPayload(qs, { 2: ["0:4", "1:5"], 3: ["b", "a"], 4: true, 5: [f], 6: "__other:ورشة" });
    expect(out).toEqual({
      2: { i1: 4, i2: 5 },
      3: ["b", "a"],
      4: true,
      5: [{ path: "surveys/9/x.pdf", name: "سيرة.pdf" }],
      6: "__other:ورشة",
    });
  });

  it("تقرأ المحفوظَ كما تعرضه «إجاباتك»", () => {
    const by = Object.fromEntries(qs.map((q) => [q.id, q]));
    expect(fromStored(by[2], { i2: 5, i1: 4 })).toEqual(["0:4", "1:5"]);
    const ref = { path: "surveys/9/x.pdf", name: "سيرة.pdf", size: 10, type: "application/pdf" };
    expect(fromStored(by[5], [ref])).toEqual([encodeFile(ref)]);
  });
});
