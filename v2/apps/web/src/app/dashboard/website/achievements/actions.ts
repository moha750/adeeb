"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { revalidatePath } from "next/cache";
import { getWebsiteManager } from "@/lib/website/authz";
import { UPLOAD_RULES, checkFile } from "@/lib/upload";
import { MAX_STAMPS, type StampAt } from "@/app/_components/clubNumbers";
import { LABEL_MAX, PLATFORM_KEYS, VALUE_MAX, isSystem, sumParts, type PlatformParts, type StatSource } from "./vocab";

export type StatResult = { ok: boolean; message: string };
export type StatInput = { label: string; value: number; parts: PlatformParts | null; round: boolean; image: string | null; at: StampAt };

/** يقلّم المسافات ومحارف الاتّجاه الخفيّة اللاصقة من اللصق العربيّ */
const clean = (v: unknown) => (typeof v === "string" ? v.replace(/[\u200e\u200f\u202a-\u202e]/g, "").trim() : "");

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

const NO_KEY = "إعداد الخادم ناقص (مفتاح الخدمة).";
const NO_PERM = "لا تملك صلاحية إدارة الإحصاءات.";
const GONE = "لا وجود لهذه الإحصائية.";
const FULL = `الرئيسية تتسع لـ${MAX_STAMPS} إحصائيات. أخفِ واحدة أولًا.`;

/** ينعش التبويبَ والصفحةَ الرئيسيّة */
function revalidateStats() {
  revalidatePath("/dashboard/website/achievements");
  revalidatePath("/");
}

const BUCKET = "images";
const PREFIX = "stats";
const RULE = UPLOAD_RULES.siteImage;
const EXT_BY_MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const AT: readonly StampAt[] = ["top", "mid", "low"];
const whole = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= VALUE_MAX;

/** الاسمُ والصورة: لكلّ إحصائيّة، حتى ما يحسبه النظام */
function face(input: StatInput) {
  const label = clean(input.label);
  if (!label) return { why: "اكتب ما الذي يعدّه الرقم." };
  if (label.length > LABEL_MAX) return { why: `الاسم ${LABEL_MAX} حرفًا على الأكثر.` };
  if (!AT.includes(input.at)) return { why: "اختر ما يظهر من الصورة." };
  const image = clean(input.image) || null;
  // صورُ موقعنا وحدها: الرابطُ يأتي من المتصفّح ويُعرض في الرئيسيّة
  if (image && !image.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()}/storage/v1/object/public/${BUCKET}/`)) return { why: "ارفع الصورة من جديد." };
  return { cols: { label, image_url: image, image_at: input.at } };
}

/** الرقم: تفصيلُ المنصّات يجمعه الخادمُ بنفسه، ولا يأخذ المجموعَ من المتصفّح */
function figure(input: StatInput, source: StatSource) {
  let parts: PlatformParts | null = null;
  if (source === "platforms" && input.parts) {
    const given = input.parts;
    if (!PLATFORM_KEYS.every((k) => whole(given[k]))) return { why: "أرقام المنصات غير صحيحة." };
    parts = Object.fromEntries(PLATFORM_KEYS.map((k) => [k, given[k]])) as PlatformParts;
  }
  const value = parts ? sumParts(parts) : input.value;
  if (!whole(value)) return { why: "الرقم غير صحيح، أو أكبر مما نقدر نعرضه." };
  if (value === 0) return { why: "اكتب الرقم أولًا." };
  return { cols: { count_number: value, plus_flag: input.round === true, parts } };
}

type Client = NonNullable<ReturnType<typeof service>>;
async function hasRoom(sb: Client) {
  const { count, error } = await sb.from("achievements").select("id", { count: "exact", head: true }).eq("is_visible", true);
  return { room: (count ?? 0) < MAX_STAMPS, error };
}

/** الجديدةُ يحدّثها المسؤولُ دائمًا، وتظهر في الرئيسيّة مباشرةً ما اتّسعت لها */
export async function createStat(input: StatInput): Promise<StatResult> {
  const mgr = await getWebsiteManager("achievements");
  if (!mgr) return { ok: false, message: NO_PERM };
  const sb = service();
  if (!sb) return { ok: false, message: NO_KEY };

  const f = face(input);
  if (!f.cols) return { ok: false, message: f.why };
  const n = figure(input, "typed");
  if (!n.cols) return { ok: false, message: n.why };

  const { room, error: countErr } = await hasRoom(sb);
  if (countErr) return { ok: false, message: `تعذّرت إضافة الإحصائية: ${countErr.message}` };
  const { error } = await sb.from("achievements")
    .insert({ ...f.cols, ...n.cols, source: "typed", is_visible: room, counted_at: new Date().toISOString(), created_by: mgr.userId });
  if (error) return { ok: false, message: `تعذّرت إضافة الإحصائية: ${error.message}` };

  revalidateStats();
  return { ok: true, message: room ? "أُضيفت الإحصائية، وهي الآن في الرئيسية." : "أُضيفت الإحصائية إلى «مخفية»." };
}

export async function updateStat(id: string, input: StatInput): Promise<StatResult> {
  const mgr = await getWebsiteManager("achievements");
  if (!mgr) return { ok: false, message: NO_PERM };
  const sb = service();
  if (!sb) return { ok: false, message: NO_KEY };

  const { data: was, error: readErr } = await sb.from("achievements").select("source, count_number").eq("id", id).maybeSingle();
  if (readErr) return { ok: false, message: `تعذّر الحفظ: ${readErr.message}` };
  if (!was) return { ok: false, message: GONE };

  const f = face(input);
  if (!f.cols) return { ok: false, message: f.why };
  const source = was.source as StatSource;
  let number: Record<string, unknown> = {};
  if (!isSystem(source)) {
    const n = figure(input, source);
    if (!n.cols) return { ok: false, message: n.why };
    number = { ...n.cols, ...(n.cols.count_number !== was.count_number ? { counted_at: new Date().toISOString() } : {}) };
  }

  const { error } = await sb.from("achievements").update({ ...f.cols, ...number }).eq("id", id);
  if (error) return { ok: false, message: `تعذّر الحفظ: ${error.message}` };

  revalidateStats();
  return { ok: true, message: "حُفظت التغييرات." };
}

export async function showStat(id: string, on: boolean): Promise<StatResult> {
  const mgr = await getWebsiteManager("achievements");
  if (!mgr) return { ok: false, message: NO_PERM };
  const sb = service();
  if (!sb) return { ok: false, message: NO_KEY };

  if (on) {
    const { room, error } = await hasRoom(sb);
    if (error) return { ok: false, message: `تعذّر الإظهار: ${error.message}` };
    if (!room) return { ok: false, message: FULL };
  }
  const { data, error } = await sb.from("achievements").update({ is_visible: on === true }).eq("id", id).select("label").maybeSingle();
  if (error) return { ok: false, message: `تعذّر الحفظ: ${error.message}` };
  if (!data) return { ok: false, message: GONE };

  revalidateStats();
  return { ok: true, message: on ? `ظهرت «${data.label}» في الرئيسية.` : `أُخفيت «${data.label}» من الرئيسية.` };
}

/** يُحذف ما كُتب باليد وحده؛ وما له مصدرٌ معروفٌ يُخفى ولا يُحذف */
export async function deleteStat(id: string): Promise<StatResult> {
  const mgr = await getWebsiteManager("achievements");
  if (!mgr) return { ok: false, message: NO_PERM };
  const sb = service();
  if (!sb) return { ok: false, message: NO_KEY };

  const { data, error } = await sb.from("achievements").delete().eq("id", id).eq("source", "typed").select("label").maybeSingle();
  if (error) return { ok: false, message: `تعذّر الحذف: ${error.message}` };
  if (!data) return { ok: false, message: GONE };

  revalidateStats();
  return { ok: true, message: `حُذفت «${data.label}».` };
}

export async function uploadStatImage(formData: FormData): Promise<{ ok: boolean; message?: string; url?: string }> {
  const mgr = await getWebsiteManager("achievements");
  if (!mgr) return { ok: false, message: NO_PERM };
  const sb = service();
  if (!sb) return { ok: false, message: NO_KEY };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "لم تُرفَق صورة." };
  // الحدُّ والجملةُ من قانون المرفقات (`lib/upload`) — ظهيرُ الخادم يقول ما قاله العميل
  const why = checkFile(file, RULE);
  if (why) return { ok: false, message: why };
  const ext = EXT_BY_MIME[file.type];
  if (!ext) return { ok: false, message: `الصيغةُ غير مدعومة، المدعوم ${RULE.formats}` };

  const path = `${PREFIX}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { ok: false, message: `تعذّر رفع الصورة: ${error.message}` };
  return { ok: true, url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}
