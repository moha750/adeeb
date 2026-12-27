"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { revalidatePath } from "next/cache";
import { getWebsiteManager } from "@/lib/website/authz";
import { DESK_MAX, cardFault, sayCard, type DeskCard } from "@/app/_components/deskQuestions";
import type { FaqRow } from "./data";

export type FaqResult = { ok: boolean; message: string; id?: string };

/** يقلّم المسافات ومحارف الاتّجاه الخفيّة اللاصقة من اللصق العربيّ (يُبقي النصّ متعدّد الأسطر). */
const clean = (v: string | null | undefined): string | null => {
  const t = v?.replace(/[‎‏‪-‮]/g, "").trim();
  return t ? t : null;
};

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

const NO_KEY = "إعداد الخادم ناقص (مفتاح الخدمة).";
const NO_PERM = "لا تملك صلاحية إدارة الأسئلة الشائعة.";

/** ينعش لوحة الأسئلة والصفحة الرئيسية العلنيّة (قسم الأسئلة الشائعة). */
function revalidateFaqs() {
  revalidatePath("/dashboard/website/faq");
  revalidatePath("/");
}

const line = (v: string | null | undefined) => (clean(v) ?? "").replace(/\s+/g, " ");
const FULL = `المكتب يتسع لـ${DESK_MAX} أسئلة. أنزل واحدًا منها أولًا.`;

export type FaqInput = { question: string; answer: string; onDesk: boolean; card: DeskCard | null };

/** يعيد ما يُكتب في القاعدة، أو سببَ الرفض. وجوابُ ما على المكتب يُركَّب من بطاقته، فيقول ديبو ما تقوله البطاقة. */
function ready(input: FaqInput): { row: Omit<FaqRow, "id"> } | { fault: string } {
  const question = line(input.question);
  if (!question) return { fault: "السؤال مطلوب." };
  const c = input.card;
  const card: DeskCard | null = c && {
    lead: c.steps ? null : c.lead, steps: c.steps ? [line(c.steps[0]), line(c.steps[1])] : null,
    text: line(c.text), href: c.href, label: line(c.label), face: c.face,
  };
  if (input.onDesk) {
    if (!card) return { fault: "أكمل بطاقة السؤال." };
    const fault = cardFault(question, card);
    return fault ? { fault } : { row: { question, answer: sayCard(card), onDesk: true, card } };
  }
  const answer = clean(input.answer);
  if (!answer) return { fault: "الإجابة مطلوبة." };
  // بطاقةُ ما أُنزل من المكتب تبقى له ما بقي جوابُه جوابَها، وإلّا شاخت وعادت بكلامٍ قديم
  return { row: { question, answer, onDesk: false, card: card && !cardFault(question, card) && sayCard(card) === answer ? card : null } };
}
const columns = ({ onDesk, ...r }: Omit<FaqRow, "id">) => ({ ...r, on_desk: onDesk });

/** هل بقي على المكتب مكان؟ يُعدّ ما سوى السؤال نفسِه */
async function deskFull(sb: NonNullable<ReturnType<typeof service>>, but?: string): Promise<boolean> {
  const { data } = await sb.from("faq").select("id").eq("on_desk", true);
  return (data ?? []).filter((f) => f.id !== but).length >= DESK_MAX;
}

async function gate() {
  const mgr = await getWebsiteManager("faq");
  if (!mgr) return { why: NO_PERM };
  const sb = service();
  return sb ? { mgr, sb } : { why: NO_KEY };
}
const no = (message: string): FaqResult => ({ ok: false, message });
const done = (message: string): FaqResult => { revalidateFaqs(); return { ok: true, message }; };

export async function saveFaq(id: string | null, input: FaqInput): Promise<FaqResult> {
  const g = await gate();
  if (!g.sb) return no(g.why);
  const r = ready(input);
  if ("fault" in r) return no(r.fault);
  const said = id ? "حُفظت التغييرات." : "أُضيف السؤال.";

  if (r.row.onDesk && (await deskFull(g.sb, id ?? undefined))) return no(FULL);
  if (id) {
    const { data, error } = await g.sb.from("faq").update({ ...columns(r.row), updated_at: new Date().toISOString() }).eq("id", id).select("id");
    if (error) return no(`تعذّر الحفظ: ${error.message}`);
    return data?.length ? done(said) : no("لا وجود لهذا السؤال.");
  }
  const { data: last } = await g.sb.from("faq").select("order").order("order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await g.sb.from("faq").insert({ ...columns(r.row), order: (last?.order ?? 0) + 1, created_by: g.mgr.userId });
  return error ? no(`تعذّر إضافة السؤال: ${error.message}`) : done(said);
}

/** يضع السؤالَ على المكتب ببطاقته، أو يُنزله فيبقى عند ديبو وحده */
export async function placeFaq(id: string, onDesk: boolean): Promise<FaqResult> {
  const g = await gate();
  if (!g.sb) return no(g.why);
  const said = onDesk ? "صار على المكتب في الرئيسية." : "أُنزل من المكتب، وديبو ما زال يعرف جوابه.";
  if (onDesk && (await deskFull(g.sb, id))) return no(FULL);
  let q = g.sb.from("faq").update({ on_desk: onDesk }).eq("id", id);
  if (onDesk) q = q.not("card", "is", null);
  const { data, error } = await q.select("id");
  if (error) return no(`تعذّر الحفظ: ${error.message}`);
  return data?.length ? done(said) : no(onDesk ? "أكمل بطاقة السؤال أولًا." : "لا وجود لهذا السؤال.");
}

export async function deleteFaq(id: string): Promise<FaqResult> {
  const g = await gate();
  if (!g.sb) return no(g.why);
  const { data, error } = await g.sb.from("faq").delete().eq("id", id).select("id");
  if (error) return no(`تعذّر الحذف: ${error.message}`);
  return data?.length ? done("حُذف السؤال.") : no("لا وجود لهذا السؤال.");
}

/** حفظُ الترتيب كاملًا بعد السحب. ويرفض إن تغيّرت القائمةُ في الخادم منذ فُتحت، فلا يُكتب ترتيبٌ ناقص. */
export async function reorderFaqs(ids: string[]): Promise<FaqResult> {
  const g = await gate();
  if (!g.sb) return no(g.why);
  const { data: rows, error } = await g.sb.from("faq").select("id");
  if (error) return no(error.message);
  const now = new Set((rows ?? []).map((r) => r.id as string));
  if (ids.length !== now.size || new Set(ids).size !== ids.length || !ids.every((id) => now.has(id))) return no("تغيّرت القائمة منذ فُتحت. حدّث الصفحة ثم رتّبها من جديد.");
  const results = await Promise.all(ids.map((id, i) => g.sb.from("faq").update({ order: i + 1 }).eq("id", id)));
  const failed = results.find((r) => r.error);
  return failed?.error ? no(`تعذّر حفظ الترتيب: ${failed.error.message}`) : done("حُفظ الترتيب.");
}
