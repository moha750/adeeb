import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { allRows } from "@/lib/surveys/answers";

const table = (n: number) => Array.from({ length: n }, (_, i) => i);
it("ما زاد على ألف صفٍّ لا يسقط، وتمامُ الألف لا يقف عنده", async () => {
  for (const n of [0, 999, 1000, 2350]) {
    const r = await allRows(async (from, to) => ({ data: table(n).slice(from, to + 1), error: null }));
    expect(r.data).toEqual(table(n));
  }
});
it("وفشلُ صفحةٍ فشلُ القراءة كلِّها: لا ناقصَ يُعرض تامًّا", async () => {
  const r = await allRows(async (from) => (from ? { data: null, error: { message: "x" } } : { data: table(1000), error: null }));
  expect(r).toEqual({ data: [], error: { message: "x" } });
});
