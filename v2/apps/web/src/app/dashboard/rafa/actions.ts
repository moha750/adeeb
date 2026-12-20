"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth";
import { kickDispatch } from "@/lib/notifications/emit";
import { deleteBucketFiles } from "@/lib/surveys/files";
import { asRafaEdit } from "@/lib/rafa/edit";
import { RAFA_CAPTION_MAX, RAFA_DAILY_CAP_MSG, RAFA_DAILY_MAX, RAFA_PHOTO_STORED_MAX, isRafaKey, rafaExtOf, rafaUploadWeeks, rafaWeekOf } from "./vocab";
import { RAFA_FILES_READY, dropRafaFiles, headRafaFile, presignRafaUpload, rafaFileKey, sweepRafaFiles } from "./files";
import { forgetRafaDropped, rafaTodayCount, rafaUploadState } from "./data";

/**
 * أفعالُ رفة — **كلُّها بجلسة صاحبها لا بمفتاح الخدمة**، ودوالُّ القاعدة تقرأ الفاعلَ من `auth.uid()` (ترحيل `rafa_01`).
 * والصورةُ تُرفع من جهاز صاحبها إلى الدلو مباشرةً برابطٍ يصكّه `requestRafaUpload`، ثمّ يُرسَل مسارُها إلى المخزون بعد أن يتحقّق
 * الخادمُ أنّها في الدلو بحجمها ونوعها (`submitRafa`) — نمطُ تسليم المهامّ نفسُه.
 * **المخزونُ مفتوحٌ طولَ السنة بلا حدٍّ كلّيّ** (قرار محمد ٢٠٢٦-١٢-٠٦): لا أسبوعَ يُغلق، والصورةُ تبقى حتى يسحبها صاحبُها أو تُختار.
 * وحدُّه خمسُ صورٍ في اليوم للشخص (`RAFA_DAILY_MAX`، تفرضه القاعدة).
 * **ولا يُنادى شيءٌ منها في المعاينة** (`?demo=1`): الغرفةُ تمثّل أثرَها في الذاكرة.
 */

export type RafaResult = { ok: boolean; message: string; week?: string };

const ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "جلستك غير صالحة. سجّل دخولك من جديد.",
  NOT_ELIGIBLE: "المشاركة في رفة ليست متاحة لحسابك.",
  NOT_AUTHORIZED: "اختيار صورة الأسبوع لفريق رفة.",
  BAD_FILE: "الصورة ما وصلت كاملة، ارفعها من جديد.",
  CAPTION_TOO_LONG: "الوصف أطول من المسموح، اختصره.",
  ALREADY_CHOSEN: "هذي الصورة اختيرت لأسبوع ثاني.",
  BAD_WEEK: "ما ينفع تختار لأسبوع ما جا.",
  NOT_FOUND: "ما لقينا الصورة.",
  CHOSEN: "هذي الصورة اختيرت صورة الأسبوع، فتبقى كما نُشرت.",
  BAD_EDIT: "ما قدرنا نحفظ تعديل الصورة، جرّب مرّة ثانية.",
  // «نُشرت» تقفل الأسبوع (محمد ٢٠٢٦-١٢-٠٧): لا تبديلَ ولا تعديلَ بعدها
  PUBLISHED: "صورة هذا الأسبوع نُشرت، فما تتغيّر.",
  DAILY_CAP: RAFA_DAILY_CAP_MSG,
};
/** ما يصل من المتصفّح نصًّا يُعامَل نصًّا: الفعلُ يُنادى من خارج الغرفة أيضًا */
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
const toArabic = (raw: string): string => {
  const code = Object.keys(ERRORS).sort((a, b) => b.length - a.length).find((c) => raw.includes(c));
  return code ? ERRORS[code] : "تعذّر تنفيذ الطلب. حاول مرّة ثانية.";
};

export type RafaUploadTicket = { ok: true; url: string; path: string } | { ok: false; message: string };

/** رابطُ رفع صورةٍ واحدة في مجلّد أسبوعها الجاري — بنوعٍ وحجمٍ يقبلهما الدلو، ولصاحب جلسةٍ حيّة */
export async function requestRafaUpload(input: { type: string; size: number }): Promise<RafaUploadTicket> {
  const fail = (message: string): RafaUploadTicket => ({ ok: false, message });
  if (!RAFA_FILES_READY) return fail("رفع الصور غير متاح الحين. أبلغ الإدارة.");
  if (!rafaExtOf(input?.type)) return fail("الصيغة غير مدعومة، المدعوم JPG أو PNG أو WEBP");
  if (typeof input.size !== "number" || !(input.size > 0) || input.size > RAFA_PHOTO_STORED_MAX) return fail("الصورة أكبر من 10 ميغابايت بعد تصغيرها.");
  const me = await getCurrentAdmin();
  if (!me) return fail(ERRORS.NOT_AUTHENTICATED);
  const now = Date.now();
  // حدُّ اليوم قبل الرفع: صورةٌ تُرفع ثمّ يردّها `rafa_submit` تعبٌ ضائعٌ وملفٌّ يُكنس. والحكمُ للقاعدة، وهذا تسبيقٌ له
  if ((await rafaTodayCount(me.id, now)) >= RAFA_DAILY_MAX) return fail(ERRORS.DAILY_CAP);
  const state = await rafaUploadState(now);
  if (!state) return fail("تعذّر تجهيز الرفع. حاول مرّة ثانية.");
  if (state.sweepable) await sweepRafaFiles(state.weeks, state.kept);
  // صورُ من حُذفت حساباتُهم في مجلّداتٍ لا يبلغها الكنس: تُحذف من الدلو، ولا تُنسى إلّا إن حُذفت كلُّها فعلًا
  const dropped = state.dropped.filter((k) => k.startsWith("rafa/"));
  if (dropped.length && (await deleteBucketFiles(dropped).catch(() => false))) await forgetRafaDropped(state.dropped).catch(() => undefined);
  const path = rafaFileKey(rafaWeekOf(now), input.type);
  const url = await presignRafaUpload(path, input.type);
  return url ? { ok: true, url, path } : fail("تعذّر تجهيز الرفع. حاول مرّة ثانية.");
}

/** يرسل صورةً جديدةً إلى المخزون. والمسارُ من مجلّد هذا الأسبوع أو الذي قبله (رابطٌ صُكّ قبل منتصف ليل الخميس) */
export async function submitRafa(input: { path: string; name: string; caption: string }): Promise<RafaResult> {
  const caption = str(input?.caption).trim();
  const path = str(input?.path);
  if (caption.length > RAFA_CAPTION_MAX) return { ok: false, message: ERRORS.CAPTION_TOO_LONG };
  const folder = rafaUploadWeeks(Date.now()).find((w) => isRafaKey(w, path));
  if (!folder) return { ok: false, message: ERRORS.BAD_FILE };
  const head = await headRafaFile(folder, path);
  // النوعُ كما في الدلو يطابق امتدادَ المسار الذي صُكّ له (`rafa_submissions_type_ext`)
  const ext = head ? rafaExtOf(head.type) : null;
  if (!head || !ext || !path.endsWith(`.${ext}`) || !(head.size > 0) || head.size > RAFA_PHOTO_STORED_MAX) {
    return { ok: false, message: ERRORS.BAD_FILE };
  }
  const sb = await createClient();
  const { error } = await sb.rpc("rafa_submit", {
    p_path: path, p_name: str(input?.name).slice(0, 200), p_size: head.size, p_type: head.type, p_caption: caption || null,
  });
  if (error) return { ok: false, message: toArabic(error.message) };
  revalidatePath("/dashboard/rafa");
  return { ok: true, message: "وصلت صورتك، وصارت في مخزون رفة." };
}

/** يعدّل وصفَ صورته ما دامت في المخزون */
export async function editRafaCaption(submissionId: string, caption: string): Promise<RafaResult> {
  const text = str(caption).trim();
  if (!UUID.test(str(submissionId))) return { ok: false, message: ERRORS.NOT_FOUND };
  if (text.length > RAFA_CAPTION_MAX) return { ok: false, message: ERRORS.CAPTION_TOO_LONG };
  const sb = await createClient();
  const { error } = await sb.rpc("rafa_set_my_caption", { p_submission: submissionId, p_caption: text || null });
  if (error) return { ok: false, message: toArabic(error.message) };
  revalidatePath("/dashboard/rafa");
  return { ok: true, message: "حُفظ الوصف." };
}

/** يسحب صورتَه من المخزون، وتُحذف من الدلو */
export async function withdrawRafa(submissionId: string): Promise<RafaResult> {
  if (!UUID.test(str(submissionId))) return { ok: false, message: ERRORS.NOT_FOUND };
  const sb = await createClient();
  const { data, error } = await sb.rpc("rafa_withdraw", { p_submission: submissionId });
  if (error) return { ok: false, message: toArabic(error.message) };
  await dropRafaFiles([typeof data === "string" ? data : null]);
  revalidatePath("/dashboard/rafa");
  return { ok: true, message: "سحبت صورتك من رفة." };
}

/**
 * يختار صورةَ أسبوعٍ من المخزون (`weekOf` خميسُه، والجاري ما لم يُذكر)، أو يبدّلها ما لم يُنشر الأسبوع. **ولا إشعارَ هنا** (محمد
 * ٢٠٢٦-١٢-٠٧): صاحبُها لا يعرف حتى «نُشرت» (`publishRafa`)، فإن بُدّلت قبلها لم يصله خبرٌ لم يقع.
 */
export async function pickRafa(submissionId: string, caption?: string, weekOf?: string): Promise<RafaResult> {
  const text = str(caption).trim();
  const week = weekOf === undefined ? null : str(weekOf);
  if (!UUID.test(str(submissionId))) return { ok: false, message: ERRORS.NOT_FOUND };
  if (week !== null && !DAY_KEY.test(week)) return { ok: false, message: ERRORS.BAD_WEEK };
  if (text.length > RAFA_CAPTION_MAX) return { ok: false, message: ERRORS.CAPTION_TOO_LONG };
  const sb = await createClient();
  const { data, error } = await sb.rpc("rafa_pick", { p_submission: submissionId, p_caption: text || null, p_week: week });
  if (error) return { ok: false, message: toArabic(error.message) };
  revalidatePath("/dashboard/rafa/pick");
  return { ok: true, message: "اخترت صورة الأسبوع، وتقدر تبدّلها ما دامت ما نُشرت.", week: typeof data === "string" ? data : undefined };
}

/**
 * **«نُشرت»** (محمد ٢٠٢٦-١٢-٠٧): آخرُ خطوةٍ بعد تنزيل المنشور ونسخ تغريدته ونشرهما. تقفل الأسبوعَ بصورته، ويوصل صاحبَها إشعارُه
 * (`rafa.chosen`) من داخل الدالّة نفسِها (`rafa_publish`)، ثمّ يُوقَظ الموزّع.
 */
export async function publishRafa(weekOf: string): Promise<RafaResult> {
  if (!DAY_KEY.test(str(weekOf))) return { ok: false, message: ERRORS.NOT_FOUND };
  const sb = await createClient();
  const { error } = await sb.rpc("rafa_publish", { p_week: weekOf });
  if (error) return { ok: false, message: toArabic(error.message) };
  kickDispatch();
  revalidatePath("/dashboard/rafa/pick");
  revalidatePath(`/dashboard/rafa/pick/${weekOf}`);
  revalidatePath("/dashboard/rafa");
  return { ok: true, message: "نُشرت صورة الأسبوع، ووصل صاحبها إشعار.", week: weekOf };
}

/** الوصفُ كما يُنشر مع الصورة */
export async function saveRafaCaption(weekOf: string, caption: string): Promise<RafaResult> {
  const text = str(caption).trim();
  if (!DAY_KEY.test(str(weekOf))) return { ok: false, message: ERRORS.NOT_FOUND };
  if (text.length > RAFA_CAPTION_MAX) return { ok: false, message: ERRORS.CAPTION_TOO_LONG };
  const sb = await createClient();
  const { error } = await sb.rpc("rafa_set_caption", { p_week: weekOf, p_caption: text || null });
  if (error) return { ok: false, message: toArabic(error.message) };
  revalidatePath(`/dashboard/rafa/pick/${weekOf}`);
  return { ok: true, message: "حُفظ الوصف." };
}

/**
 * **تعديلُ الصورة في القصّة** (٢٠٢٦-١٢-٠٥، المحرّرُ الذي اعتمده محمد): التدويرُ والقلبُ والميلُ وإطارُ القصّة كما حفظها من يختار، فيُرسم
 * المنشورُ ويُنزَّل بها. والأصلُ في الدلو لا يُمسّ. ويُعاد فحصُه هنا بقاعدة القاعدة نفسِها (`asRafaEdit`)، والقاعدةُ تفحصه ثالثةً.
 */
export async function saveRafaEdit(weekOf: string, edit: unknown): Promise<RafaResult> {
  const e = asRafaEdit(edit);
  if (!DAY_KEY.test(str(weekOf))) return { ok: false, message: ERRORS.NOT_FOUND };
  if (!e) return { ok: false, message: ERRORS.BAD_EDIT };
  const sb = await createClient();
  const { error } = await sb.rpc("rafa_set_edit", {
    p_week: weekOf, p_turn: e.turn, p_flip: e.flip, p_angle: e.angle,
    p_x: e.crop?.x ?? null, p_y: e.crop?.y ?? null, p_w: e.crop?.w ?? null, p_h: e.crop?.h ?? null,
  });
  if (error) return { ok: false, message: toArabic(error.message) };
  revalidatePath(`/dashboard/rafa/pick/${weekOf}`);
  return { ok: true, message: "حُفظ تعديل الصورة." };
}
