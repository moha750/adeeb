"use server";

import { LAB_COMMITTEES, LAB_ROWS } from "../export-lab/fixtures";

/** مختبر (لا يُرفع): إهداءٌ وهميّ — لا يكتب شيئًا، ويردّ رمزَ معاينةٍ يحمل اسمَ المُهدى إليه ولجنتَه وجنسَه */
export async function fakeGrant(userId: string, committeeId: number): Promise<{ ok: boolean; message: string; welcome?: { token: string } }> {
  if (process.env.NODE_ENV === "production") return { ok: false, message: "غير متاح." };
  const row = LAB_ROWS.find((r) => r.userId === userId);
  const c = LAB_COMMITTEES.find((x) => x.id === committeeId);
  if (!row || !c) return { ok: false, message: "لا متطوّع بهذا المعرّف." };
  const q = new URLSearchParams({ n: row.name, c: c.name, g: row.gender === "female" ? "f" : "m" });
  return { ok: true, message: "", welcome: { token: `${row.gender === "female" ? "demo" : "demo-m"}?${q.toString()}` } };
}
