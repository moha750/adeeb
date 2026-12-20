"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAdmin } from "@/lib/auth";
import {
  REPORT_BLOCKS_MAX, REPORT_IMAGES_MAX, REPORT_IMAGE_EXT, REPORT_IMAGE_MAX_BYTES, REPORT_TITLE_MAX, blockProblem, cleanDoc, imageKeys,
  isReportImageKey, isStoredImage, readDoc, type ReportDoc,
} from "@/lib/reports/doc";
import { KIND_VALUES, REQUEST_NOTE_MAX, VERDICT_NOTE_MAX, VERDICT_VALUES, riyadhDay, type ReportKind, type ReportVerdict } from "./vocab";
import { demoAs, demoExtend, demoJudge, demoRemind, demoRequest, demoSave, demoSend, isDemo } from "./demo";
import { writerImages } from "./data";
import { REPORT_FILES_READY, dropReportImages, headReportImage, presignReportUpload, reportImageKey, sweepReportImages } from "./files";

/**
 * أفعالُ غرفة التقارير — **بجلسة صاحبها لا بمفتاح الخدمة**: دوالُّ القاعدة تعرف الفاعلَ من `auth.uid()` (`reports_01_room`)، فمن
 * طلب أو أرسل أو حكم جاء بجلسته. والخادمُ يعيد فحصَ ما فحصته الواجهة (العدّادُ لا يقطع الكتابة).
 *
 * **والمعاينةُ** (`demo`، جهازُ التطوير وحده): الفعلُ نفسُه يصل ذاكرةَ `demo.ts` بقواعدها نفسِها، فتُرى الرحلةُ كاملةً بلا قاعدة.
 */

export type ReportResult = { ok: boolean; message: string; id?: string };
type Demo = { demo?: boolean; as?: string };

const ERRORS: Record<string, string> = {
  NOT_AUTHENTICATED: "جلستك غير صالحة. سجّل دخولك من جديد.",
  // الحكمُ والتذكيرُ والتمديدُ لشاغل المقعد الذي يصله التقرير (رؤيةُ محمد ٢٠٢٦-١٢-٠٧)، والطلبُ باليد للرئيسة التنفيذية
  NOT_AUTHORIZED: "هذا لمن يصله التقرير وحده.",
  TITLE_REQUIRED: "عنوان التقرير مطلوب.",
  TITLE_TOO_LONG: `العنوان أطول من ${REPORT_TITLE_MAX} حرفًا.`,
  NO_RECIPIENTS: "اختر من يُطلب منه التقرير.",
  NO_UNITS: "من اخترتهم لا يشغلون مقعدًا يكتب تقريرًا.",
  DUE_IN_PAST: "الموعد فات، اختر يومًا قادمًا.",
  BAD_DOC: "تعذّر قراءة التقرير، حدّث الصفحة وجرّب.",
  DOC_TOO_LARGE: "التقرير أكبر من الحدّ، خفّف الصور أو النصوص.",
  NOT_YOUR_UNIT: "ما تكتب تقرير هذه الوحدة.",
  REPORT_NOT_FOUND: "لم نعثر على التقرير.",
  NOT_OWNER: "ما تكتب في هذا التقرير.",
  ALREADY_SENT: "أُرسل التقرير، فلا يُعدَّل.",
  EMPTY_REPORT: "التقرير فارغ، أضف له محتوى أوّل.",
  ALREADY_JUDGED: "حُكم على هذا التقرير، فلا يُرسل.",
  BAD_VERDICT: "اختر الحكم.",
  NOTE_TOO_LONG: `الملاحظة أطول من ${VERDICT_NOTE_MAX} حرف.`,
  NOT_REQUESTED: "لا حكم على تقريرٍ لم يُطلب.",
  NOT_ON_SELF: "ما تحكم على تقريرك.",
  NOT_SENT: "لم يُرسل التقرير بعد، فلا يُحكم بتسليمه.",
  BAD_IMAGE: "صورةٌ في التقرير لم تُرفع كما ينبغي، احذفها وأضفها من جديد.",
  REMINDED_TODAY: "ذكّرته اليوم، والتذكير مرّة في اليوم.",
  DUE_REQUIRED: "اختر الموعد الجديد.",
  NOT_LATER: "اختر يومًا بعد موعده الحالي.",
  BAD_SEAT: "اختر لمن يوصل التقرير.",
  SEAT_IS_YOURS: "هذا مقعدك، اختر غيره.",
  PRIVATE_IS_AUTHORS: "«لي وحدي» لمن فتح التقرير وحده.",
};

/** خطأُ القاعدة جملةً — والدالّةُ المفقودة (`PGRST202`) تعني أنّ الغرفة لم تُرحَّل بعد. و`own` جملُ فعلٍ بعينه تعلو العامّة */
function say(e: { code?: string; message: string }, own: Record<string, string> = {}): string {
  if (e.code === "PGRST202" || e.code === "PGRST205" || e.code === "42P01") return "غرفة التقارير لم تُفعَّل بعد.";
  const all = { ...ERRORS, ...own };
  const key = Object.keys(all).find((k) => e.message.includes(k));
  return key ? all[key] : `تعذّر الحفظ: ${e.message}`;
}

const month = (p: string | null) => (p && /^\d{4}-\d{2}$/.test(p) ? `${p}-01` : null);

/** ما يُحفظ من التقرير بعد إعادة فحصه، أو جملةُ ما يمنعه */
function checkDoc(raw: ReportDoc, real: boolean): { doc: ReportDoc } | { error: string } {
  const doc = cleanDoc(readDoc(raw));
  if (doc.blocks.length > REPORT_BLOCKS_MAX) return { error: `التقرير أطول من ${REPORT_BLOCKS_MAX} كتلة.` };
  const images = doc.blocks.filter((b) => b.kind === "image");
  if (images.length > REPORT_IMAGES_MAX) return { error: `الصور أكثر من ${REPORT_IMAGES_MAX}.` };
  const bad = doc.blocks.map(blockProblem).find(Boolean);
  if (bad) return { error: `${bad}.` };
  // **الصورةُ مسارُها في الدلو لا بايتاتُها** (٢٠٢٦-١٢-٠٥): في المعاينة تبقى عنوانَ بياناتٍ في الذاكرة، وفي الحقيقة لا يُقبل غيرُ مسار
  if (real && images.some((b) => b.kind === "image" && !isStoredImage(b.src))) return { error: "صورةٌ لم تُرفع بعد، انتظر رفعها ثمّ احفظ." };
  return { doc };
}

function checkHead(title: string, kind: string): string | null {
  if (!title.trim()) return ERRORS.TITLE_REQUIRED;
  if (title.trim().length > REPORT_TITLE_MAX) return ERRORS.TITLE_TOO_LONG;
  if (!KIND_VALUES.includes(kind as ReportKind)) return "اختر نوع التقرير.";
  return null;
}

/* ── الطلب ─────────────────────────────────────────────────────────────── */

export async function requestReport(input: Demo & {
  kind: ReportKind; title: string; period: string | null; dueOn: string | null; note: string; to: string[];
}): Promise<ReportResult> {
  const head = checkHead(input.title, input.kind);
  if (head) return { ok: false, message: head };
  if (!input.to.length) return { ok: false, message: ERRORS.NO_RECIPIENTS };
  if (input.note.length > REQUEST_NOTE_MAX) return { ok: false, message: `الملاحظة أطول من ${REQUEST_NOTE_MAX} حرف.` };
  if (input.dueOn && input.dueOn < riyadhDay(Date.now())) return { ok: false, message: ERRORS.DUE_IN_PAST };
  if (isDemo(input.demo)) {
    return demoRequest(demoAs(input.as), { kind: input.kind, title: input.title.trim(), period: input.period, dueOn: input.dueOn, to: input.to }, Date.now());
  }
  const sb = await createClient();
  const { error } = await sb.rpc("request_report", {
    p_kind: input.kind, p_title: input.title.trim(), p_period: month(input.period), p_due_on: input.dueOn || null, p_note: input.note, p_to: input.to,
  });
  if (error) return { ok: false, message: say(error) };
  revalidatePath("/dashboard/reports");
  return { ok: true, message: "وصل الطلب." };
}

/* ── الحفظ والإرسال ─────────────────────────────────────────────────────── */

/** `toSeat`: المقعدُ المستلم لما لم يُطلب («إلى»، `reports.to_seat`)؛ والمطلوبُ مستلمُه مقعدُ طالبه فيُهمَل */
type Draft = Demo & { id: string | null; unit: string | null; kind: ReportKind; title: string; period: string | null; doc: ReportDoc; toSeat: string | null };

export async function saveReport(input: Draft): Promise<ReportResult> {
  const head = checkHead(input.title, input.kind);
  if (head) return { ok: false, message: head };
  const demo = isDemo(input.demo);
  const c = checkDoc(input.doc, !demo);
  if ("error" in c) return { ok: false, message: c.error };
  if (demo) return demoSave(demoAs(input.as), { ...input, title: input.title.trim(), doc: c.doc }, Date.now());

  // **الصورُ قبل الحفظ** (٢٠٢٦-١٢-٠٥): كلُّ مسارٍ من مجلّد كاتبه (والقاعدةُ تعيد الفحص بـ`BAD_IMAGE`)، والجديدُ منها في الدلو فعلًا
  // بنوعٍ وحجمٍ يقبلهما، يُقرآن من الدلو لا من المتصفّح. والكاتبُ الهويّةُ المعروضة، وهي `auth.uid()` في القاعدة (المعاينةُ الكاملة).
  const me = await getCurrentAdmin();
  if (!me) return { ok: false, message: ERRORS.NOT_AUTHENTICATED };
  const keys = imageKeys(c.doc);
  const mine = keys.length || input.id ? await writerImages(me.id) : null;
  const before = input.id ? mine?.reports.get(input.id)?.keys ?? [] : [];
  for (const k of keys) {
    // ما في المستند المحفوظ صالحٌ ولو من مجلّد شريكه (القائدُ ونائبُه في التقرير نفسِه، `save_report`)، والجديدُ من مجلّده وحده
    if (before.includes(k)) continue;
    if (!isReportImageKey(me.id, k)) return { ok: false, message: ERRORS.BAD_IMAGE };
    const head = await headReportImage(me.id, k);
    if (!head || !REPORT_IMAGE_EXT[head.type] || head.size > REPORT_IMAGE_MAX_BYTES) {
      // رابطُ الرفع لا يوقّع الحجم (`aws4fetch` يُسقط `content-length`)، فما وصل أكبرَ من حدّه أو بغير نوعه يُحذف لحظتَه
      if (head && !before.includes(k)) await dropReportImages([k]);
      return { ok: false, message: ERRORS.BAD_IMAGE };
    }
  }

  const sb = await createClient();
  const { data, error } = await sb.rpc("save_report", {
    p_report: input.id, p_unit: input.unit, p_kind: input.kind, p_title: input.title.trim(), p_period: month(input.period), p_doc: c.doc,
    p_to_seat: input.toSeat,
  });
  if (error) return { ok: false, message: say(error) };

  // **ما خرج من المستند يُحذف من الدلو** بعد نجاح الحفظ، ما لم يكن في تقريرٍ آخر للكاتب؛ ثمّ يُكنس مجلّدُه من يتامى مضى عليها يوم
  if (mine) {
    const id = String(data);
    const elsewhere = new Set([...mine.reports].flatMap(([rid, r]) => (rid === id ? [] : r.keys)));
    await dropReportImages(before.filter((k) => !keys.includes(k) && !elsewhere.has(k)));
    await sweepReportImages(me.id, new Set([...elsewhere, ...keys])).catch(() => {});
  }
  revalidatePath("/dashboard/reports");
  return { ok: true, message: "حُفظت المسوّدة.", id: String(data) };
}

/* ── رفعُ الصور ─────────────────────────────────────────────────────────── */

export type ReportUploadTicket = { ok: true; url: string; key: string } | { ok: false; message: string };

/**
 * **رابطُ رفع صورةٍ واحدة في تقرير** (٢٠٢٦-١٢-٠٥) — كملفّات المهامّ (`requestTaskUpload`): يُطلب ساعةَ تُختار الصورةُ وتُصغَّر، فيرفعها
 * الجهازُ إلى الدلو مباشرةً (فلا تمرّ بحدّ جسم أفعال الخادم، ميغابايتٌ واحد). ولا يُصكّ إلّا لمن يكتب تقريرًا: صاحبُ وحدةٍ لتقريرٍ جديد،
 * أو صاحبُ التقرير ما لم يُرسَل. والمسارُ يصنعه الخادمُ في مجلّد الكاتب، والنوعُ موقَّعٌ مع الرابط.
 */
export async function requestReportImageUpload(input: { report: string | null; type: string; size: number }): Promise<ReportUploadTicket> {
  const fail = (message: string): ReportUploadTicket => ({ ok: false, message });
  if (!REPORT_FILES_READY) return fail("رفع الصور غير متاح الآن. أبلغ الإدارة.");
  if (!REPORT_IMAGE_EXT[input.type]) return fail("الصيغةُ غير مدعومة، المدعوم JPG أو PNG أو WEBP");
  if (!(input.size > 0) || input.size > REPORT_IMAGE_MAX_BYTES) return fail("الصورة أكبر من 2 ميغابايت.");
  const me = await getCurrentAdmin();
  if (!me) return fail(ERRORS.NOT_AUTHENTICATED);
  const mine = await writerImages(me.id);
  if (!mine) return fail("غرفة التقارير لم تُفعَّل بعد.");
  if (input.report) {
    const r = mine.reports.get(input.report);
    if (r?.status === "sent") return fail(ERRORS.ALREADY_SENT);
    if (!r?.writable) return fail(ERRORS.NOT_OWNER);
  } else if (!mine.canWrite) return fail("التقرير يكتبه قادة اللجان ونوّابهم وقادة الإدارات ومنسّقو الأقسام لوحداتهم.");

  // كنسُ يتاماه قبل أن يُضاف إليها (ما رُفع ولم يُحفظ في مستندٍ ومضى عليه يوم)
  await sweepReportImages(me.id, new Set([...mine.reports.values()].flatMap((r) => r.keys))).catch(() => {});
  const key = reportImageKey(me.id, input.type);
  const url = await presignReportUpload(key, input.type);
  return url ? { ok: true, url, key } : fail("تعذّر تجهيز الرفع. حاول مجدّدًا.");
}

/**
 * يحفظ ثمّ يرسل — ما يُرسَل هو ما في المحرّر لحظةَ الضغط. ورسالتُه بمستلمه: ما يذهب إلى مقعدٍ «وصل»، و«لي وحدي» يُحفظ في الأرشيف.
 * (كانت «وحُسب تسليمًا لمهمّته» لكلّ مطلوب؛ والشهريُّ الآليُّ لا مهمّةَ له، وربطُ المهامّ لم يُبنَ بعد.)
 */
export async function sendReport(input: Draft & { pages: number }): Promise<ReportResult> {
  const saved = await saveReport(input);
  if (!saved.ok || !saved.id) return saved;
  if (isDemo(input.demo)) {
    const r = demoSend(demoAs(input.as), saved.id, input.pages, Date.now());
    return { ...r, id: saved.id };
  }
  const sb = await createClient();
  const { error } = await sb.rpc("send_report", { p_report: saved.id, p_pages: input.pages });
  if (error) return { ok: false, message: say(error), id: saved.id };
  revalidatePath("/dashboard/reports");
  return { ok: true, message: input.toSeat === "self" ? "حُفظ التقرير في الأرشيف." : "وصل تقريرك.", id: saved.id };
}

/* ── الحكم ─────────────────────────────────────────────────────────────── */

export async function judgeReport(input: Demo & { id: string; verdict: ReportVerdict | null; note: string }): Promise<ReportResult> {
  if (input.verdict && !VERDICT_VALUES.includes(input.verdict)) return { ok: false, message: ERRORS.BAD_VERDICT };
  if (input.note.length > VERDICT_NOTE_MAX) return { ok: false, message: ERRORS.NOTE_TOO_LONG };
  if (isDemo(input.demo)) return demoJudge(demoAs(input.as), input.id, input.verdict, input.note, Date.now());
  const sb = await createClient();
  const { error } = await sb.rpc("judge_report", { p_report: input.id, p_verdict: input.verdict, p_note: input.note });
  if (error) return { ok: false, message: say(error) };
  revalidatePath("/dashboard/reports");
  return { ok: true, message: input.verdict ? "حُفظ الحكم." : "رُفع الحكم." };
}

/* ── التذكير ───────────────────────────────────────────────────────────── */

/** **«ذكّره»** (محمد ٢٠٢٦-١٢-٠٧): الرئيسةُ التنفيذيّة تذكّر صاحبَ تقريرٍ طلبته ولم يُرسله — إشعارٌ في جرسه، مرّةً في اليوم (`remind_report`) */
export async function remindReport(input: Demo & { id: string }): Promise<ReportResult> {
  if (isDemo(input.demo)) return demoRemind(demoAs(input.as), input.id, Date.now());
  const sb = await createClient();
  const { error } = await sb.rpc("remind_report", { p_report: input.id });
  if (error) return { ok: false, message: say(error) };
  revalidatePath("/dashboard/reports");
  return { ok: true, message: "وصله التذكير." };
}

/* ── «مدّد الموعد» ─────────────────────────────────────────────────────── */

/**
 * **«مدّد الموعد»** (محمد ٢٠٢٦-١٢-٠٧): فعلٌ لا حكم — الرئيسةُ التنفيذيّة تعطي صاحبَ تقريرٍ طلبته ولم يُرسله موعدًا جديدًا له وحده
 * (`extend_report`)، فيبقى في «لم تصل» بموعده الجديد ويصله إشعار. ولا ماضٍ، ولا قبل موعده القائم (تفرضهما القاعدة).
 */
export async function extendReport(input: Demo & { id: string; dueOn: string }): Promise<ReportResult> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.dueOn)) return { ok: false, message: ERRORS.DUE_REQUIRED };
  if (input.dueOn < riyadhDay(Date.now())) return { ok: false, message: ERRORS.DUE_IN_PAST };
  if (isDemo(input.demo)) return demoExtend(demoAs(input.as), input.id, input.dueOn, Date.now());
  const sb = await createClient();
  const { error } = await sb.rpc("extend_report", { p_report: input.id, p_due_on: input.dueOn });
  if (error) {
    return { ok: false, message: say(error, {
      ALREADY_SENT: "وصل التقرير، فلا موعد يُمدّد.",
      ALREADY_JUDGED: "حُكم على هذا التقرير، فلا يُمدّد موعده.",
      NOT_REQUESTED: "لا تمديد لتقريرٍ لم يُطلب.",
    }) };
  }
  revalidatePath("/dashboard/reports");
  return { ok: true, message: "مُدّد الموعد، ووصله إشعار." };
}
