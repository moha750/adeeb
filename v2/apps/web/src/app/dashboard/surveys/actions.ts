"use server";

import { createAdeebServiceClient } from "@adeeb/core";
import { revalidatePath } from "next/cache";
import { authorizeSurvey, getSurveyManager } from "@/lib/surveys/authz";
import {
  ACCESS_TYPES, MAX_FILES_LIMIT, OP_NEEDS, QUESTION_TYPE_VALUES, SCALE_MAX, SCALE_MIN, STATUS_OPS,
  canEditSurvey, canOther, canSurvey, hasChoices, hasItems, hasScale, isDataType, isShareLevel, shareErrorMessage,
  type AccessType, type Choice, type QuestionOptions, type QuestionType, type ShareLevel, type StatusOp, type SurveyStatus,
} from "./vocab";
import { IMAGE_EXT } from "@/lib/radio/r2";
import { UPLOAD_RULES } from "@/lib/upload";
import { purgeSurveyFiles } from "@/lib/surveys/files";
import { toPublicSurvey, toPublicQuestions } from "@/app/s/[code]/public";
import type { PublicSurvey, PublicQuestion } from "@/app/s/[code]/types";
import { getSurveySharing, type SurveyShareCandidate, type SurveyShareRow } from "./data";

export type SurveyResult = { ok: boolean; message: string; id?: number };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // تنقية المفتاح من محارف دخيلة قد تلتصق عند اللصق (JWT لا يحوي إلا هذه)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

/** يحوّل الفارغ إلى null ويقلّم المسافات ومحارف الاتّجاه الخفيّة اللاصقة من اللصق العربيّ. */
const clean = (v: string | null | undefined): string | null => {
  const t = v?.replace(/[‎‏‪-‮]/g, "").trim();
  return t ? t : null;
};

export type QuestionInput = {
  /** id في القاعدة — null للسؤال الجديد. */
  id: number | null;
  text: string;
  description?: string;
  type: QuestionType;
  required: boolean;
  /** خيارات الأنواع الاختياريّة — الموجود يحمل هُويّته، والجديد id فارغ يعيّنه الخادم. */
  choices?: { id: string | null; label: string; image?: string | null }[];
  scale?: { min: number; max: number };
  /** «أخرى» (الخيار الواحد والمتعدّد) */
  other?: boolean;
  /** «اختيار صورة»: يُختار أكثرُ من صورة */
  multi?: boolean;
  /** بنودُ «تقييم مجموعة» — كالخيارات: الموجود بهُويّته والجديد بلا id */
  items?: { id: string | null; label: string }[];
  /** نصُّ «الموافقة» */
  consent?: string;
  /** أقصى عددٍ من الملفّات في «رفع ملف» */
  maxFiles?: number;
  /** حقلُ بياناتٍ أم سؤالُ رأي — يُخزَّن حين يخالف افتراضَ النوع وحده (`isDataQuestion`) */
  data?: boolean;
};

export type SurveyInput = {
  title: string;
  description?: string;
  access: AccessType;
  allowMultiple: boolean;
  allowAnonymous: boolean;
  showProgress: boolean;
  startDate?: string | null; // ISO أو null
  endDate?: string | null;
  thankYou?: string;
  closedMessage?: string;
  questions: QuestionInput[];
};

/**
 * **صورُ «اختيار صورة»** (٢٠٢٦-١٢-٠٢): يرفعها صاحبُ الاستبيان إلى دلو الصور العامّ `images` تحت `surveys/` (صورُ الموقع
 * التي يراها كلُّ زائر، كغلاف الخبر)، والخيارُ يحفظ رابطَها العامّ. ولا يُقبل رابطٌ من غير هذا المكان: لا تُعرض في صفحة
 * الاستبيان صورةٌ من موقعٍ آخر بعنوانٍ كتبه المتصفّح.
 */
const SURVEY_IMAGES = "images";
const surveyImageBase = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "")}/storage/v1/object/public/${SURVEY_IMAGES}/surveys/`;
const isSurveyImage = (url: string | null | undefined): boolean =>
  typeof url === "string" && url.startsWith(surveyImageBase()) && /^[0-9a-f-]{36}\.(webp|jpg|png)$/.test(url.slice(surveyImageBase().length));

export type ImageTicket = { ok: true; path: string; token: string; url: string } | { ok: false; message: string };

/** رابطُ رفعٍ موقَّعٌ لصورة خيار — لمن يدير الاستبيانات وحده، والصورةُ تُصغَّر في متصفّحه قبلها. */
export async function surveyImageUploadUrl(type: string, size: number): Promise<ImageTicket> {
  const mgr = await getSurveyManager();
  if (!mgr) return { ok: false, message: "لا تملك صلاحية إدارة الاستبيانات." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const ext = IMAGE_EXT[type];
  if (!ext) return { ok: false, message: `الصيغةُ غير مدعومة، المدعوم ${UPLOAD_RULES.siteImage.formats}` };
  if (!(size > 0) || size > UPLOAD_RULES.siteImage.maxBytes) return { ok: false, message: "الصورة أكبر من 5 ميغابايت." };
  const path = `surveys/${crypto.randomUUID()}.${ext}`;
  const { data, error } = await sb.storage.from(SURVEY_IMAGES).createSignedUploadUrl(path);
  if (error || !data) return { ok: false, message: "تعذّر تجهيز الرفع. حاول مجدّدًا." };
  return { ok: true, path: data.path, token: data.token, url: sb.storage.from(SURVEY_IMAGES).getPublicUrl(path).data.publicUrl };
}

/**
 * **صورةُ رابط الاستبيان** (محمد ٢٠٢٦-١٢-٠٣): يرسمها المحرّرُ في المتصفّح عند كلّ حفظ (`lib/surveys/shareCard.ts`) ويرفعها إلى دلو
 * الصور العامّ في موضعٍ واحدٍ لكلّ استبيان (`surveys/share/<رقمه>.jpg`، يُستبدل فلا تتراكم نسخُه)، ثمّ يُحفظ رابطُها في
 * `surveys.share_image` بعلامة وقتٍ (`?v=`): المحادثاتُ تحفظ الصورةَ بعنوانها، فلولا العلامةُ لبقيت القديمةُ بعد تغيير العنوان.
 * ولمن يحرّر الاستبيانَ وحده، ولا يُقبل رابطٌ غيرُ رابط استبيانه.
 */
const sharePath = (surveyId: number) => `surveys/share/${surveyId}.jpg`;

export async function surveyShareUploadUrl(surveyId: number): Promise<ImageTicket> {
  const grant = await authorizeSurvey(surveyId, "edit");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const path = sharePath(surveyId);
  const { data, error } = await sb.storage.from(SURVEY_IMAGES).createSignedUploadUrl(path, { upsert: true });
  if (error || !data) return { ok: false, message: "تعذّر تجهيز رفع صورة الرابط." };
  return { ok: true, path: data.path, token: data.token, url: `${sb.storage.from(SURVEY_IMAGES).getPublicUrl(path).data.publicUrl}?v=${Date.now()}` };
}

export async function setSurveyShareImage(surveyId: number, url: string): Promise<SurveyResult> {
  const grant = await authorizeSurvey(surveyId, "edit");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const own = `${sb.storage.from(SURVEY_IMAGES).getPublicUrl(sharePath(surveyId)).data.publicUrl}?v=`;
  if (!url.startsWith(own) || !/^\d{10,16}$/.test(url.slice(own.length))) return { ok: false, message: "رابطُ الصورة غيرُ صالح." };
  const { error } = await sb.from("surveys").update({ share_image: url }).eq("id", surveyId);
  if (error) return { ok: false, message: "تعذّر حفظ صورة الرابط." };
  return { ok: true, message: "حُفظت صورةُ الرابط.", id: surveyId };
}

/* ── التحقّق المشترك — نفس قيود القاعدة برسائل عربيّة (لا نثق بالعميل) ── */

function validateSurvey(input: SurveyInput): string | null {
  if (!clean(input.title)) return "عنوان الاستبيان مطلوب.";
  if (!ACCESS_TYPES.some((a) => a.value === input.access)) return "نوع وصول غير معروف.";
  if (input.startDate && input.endDate && new Date(input.startDate) >= new Date(input.endDate)) {
    return "تاريخ النهاية يجب أن يلي تاريخ البداية.";
  }
  for (const q of input.questions) {
    if (!clean(q.text)) return "كلّ سؤال يحتاج نصًّا.";
    if (!QUESTION_TYPE_VALUES.includes(q.type)) return "نوع سؤال غير معروف.";
    const name = `السؤال «${q.text.slice(0, 40)}»`;
    if (hasChoices(q.type)) {
      const labels = (q.choices ?? []).map((c) => clean(c.label)).filter(Boolean);
      if (labels.length < 2) return `${name} يحتاج خيارين على الأقلّ.`;
      if (new Set(labels).size !== labels.length) return `${name} فيه خيارات مكرّرة.`;
      if (q.type === "image_choice" && (q.choices ?? []).some((c) => clean(c.label) && !isSurveyImage(c.image))) return `${name}: لكلّ خيارٍ صورتُه.`;
    }
    if (hasItems(q.type)) {
      const labels = (q.items ?? []).map((c) => clean(c.label)).filter(Boolean);
      if (labels.length < 2) return `${name} يحتاج بندين على الأقلّ.`;
      if (new Set(labels).size !== labels.length) return `${name} فيه بنود مكرّرة.`;
    }
    if (q.type === "consent" && !clean(q.consent)) return `${name} يحتاج نصَّ ما يُوافَق عليه.`;
    if (q.type === "file_upload" && !(Number.isInteger(q.maxFiles ?? 1) && (q.maxFiles ?? 1) >= 1 && (q.maxFiles ?? 1) <= MAX_FILES_LIMIT)) {
      return `${name}: عددُ الملفّات من 1 إلى ${MAX_FILES_LIMIT}.`;
    }
    if (hasScale(q.type)) {
      const s = q.scale ?? { min: 1, max: 5 };
      if (!Number.isInteger(s.min) || !Number.isInteger(s.max) || s.min < SCALE_MIN || s.max > SCALE_MAX || s.min >= s.max) {
        return `مقياس السؤال «${q.text.slice(0, 40)}» غير صالح (من ${SCALE_MIN} إلى ${SCALE_MAX} والبداية قبل النهاية).`;
      }
    }
  }
  return null;
}

/** أعمدة surveys من مُدخَل النموذج — مكان واحد للإنشاء والتحديث معًا. */
function surveyColumns(input: SurveyInput) {
  return {
    title: clean(input.title),
    description: clean(input.description),
    access_type: input.access,
    allow_multiple_responses: input.allowMultiple,
    allow_anonymous: input.allowAnonymous,
    show_progress_bar: input.showProgress,
    start_date: input.startDate || null,
    end_date: input.endDate || null,
    thank_you_message: clean(input.thankYou),
    closed_message: clean(input.closedMessage),
  };
}

/**
 * بناء عمود options لسؤال — هُويّات الخيارات ثابتة:
 * الموجود يحتفظ بهُويّته، والجديد يأخذ التالية، والمحذوف **ذو الإجابات** يتقاعد
 * (retired) فلا يُعرض للمجيب ويبقى تجميعه صادقًا — لا حذف يُيتّم إجابات.
 */
function buildOptions(
  q: QuestionInput,
  existing: QuestionOptions,
  hasAnswers: boolean,
): QuestionOptions {
  // قرارُ «حقل بيانات أم رأي» يُكتب حين يخالف افتراضَ النوع وحده، فتبقى صفوفُ القديم كما هي
  const flag = typeof q.data === "boolean" && q.data !== isDataType(q.type) ? { data: q.data } : {};
  const core = coreOptions(q, existing, hasAnswers);
  return core || Object.keys(flag).length ? { ...(core ?? {}), ...flag } : null;
}

/** هُويّاتٌ ثابتةٌ لقائمةٍ تُحرَّر (الخيارات والبنود): الموجودُ بهُويّته، والجديدُ التاليةُ بالبادئة، والمحذوفُ ذو الإجابات يتقاعد */
function stableList(
  next: { id: string | null; label: string; image?: string | null }[],
  prior: (Choice & { image?: string })[],
  hasAnswers: boolean,
  prefix: string,
): (Choice & { image?: string })[] {
  const result: (Choice & { image?: string })[] = [];
  const re = new RegExp(`^${prefix}(\\d+)$`);
  const nextIndex = () => 1 + prior.concat(result).reduce((mx, c) => {
    const m = re.exec(c.id);
    return m ? Math.max(mx, Number(m[1])) : mx;
  }, 0);
  const seen = new Set<string>();
  for (const c of next) {
    const label = clean(c.label);
    if (!label) continue;
    const id = c.id && prior.some((p) => p.id === c.id) ? c.id : `${prefix}${nextIndex()}`;
    result.push(isSurveyImage(c.image) ? { id, label, image: c.image! } : { id, label });
    seen.add(id);
  }
  for (const p of prior) {
    if (seen.has(p.id)) continue;
    if (p.retired || hasAnswers) result.push({ ...p, retired: true });
  }
  return result;
}

function coreOptions(
  q: QuestionInput,
  existing: QuestionOptions,
  hasAnswers: boolean,
): Exclude<QuestionOptions, null> | null {
  // الأنواعُ الجديدة (٢٠٢٦-١٢-٠٢): أشكالُ `options` التي تقرؤها `submit_survey_response` (ترحيلُ survey_types_01)
  if (hasChoices(q.type)) {
    const choices = stableList(q.choices ?? [], existing?.choices ?? [], hasAnswers, "c");
    if (q.type === "image_choice" && q.multi) return { choices, multi: true };
    return canOther(q.type) && q.other ? { choices, other: true } : { choices };
  }
  if (hasItems(q.type)) {
    return { items: stableList(q.items ?? [], existing?.items ?? [], hasAnswers, "i"), scale: q.scale ?? { min: 1, max: 5 } };
  }
  if (q.type === "consent") return { choices: [{ id: "yes", label: clean(q.consent) ?? "" }] };
  if (q.type === "file_upload") return { max_files: q.maxFiles ?? 1 };
  if (hasScale(q.type)) return { scale: q.scale ?? { min: 1, max: 5 } };
  return null;
}

/* ── الإنشاء ── */

export async function createSurvey(input: SurveyInput, publish = false): Promise<SurveyResult> {
  const mgr = await getSurveyManager();
  if (!mgr) return { ok: false, message: "لا تملك صلاحية إدارة الاستبيانات." };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const invalid = validateSurvey(input);
  if (invalid) return { ok: false, message: invalid };
  // حارس النشر المباشر — كـ setSurveyStatus('publish'): لا نشرَ بلا سؤال (والموجودُ صحّحه validateSurvey)
  if (publish && input.questions.length === 0) return { ok: false, message: "أضِف سؤالًا واحدًا على الأقلّ قبل النشر." };

  // يُنشأ مسودّةً ثمّ تُدرَج الأسئلة ثمّ يُنشَر (إن طُلب): فإن فشل إدراج الأسئلة بقي مسودّةً — لا يُنشَر بلا أسئلته
  const { data: created, error } = await sb
    .from("surveys")
    .insert({ ...surveyColumns(input), status: "draft", created_by: mgr.userId })
    .select("id")
    .single();
  if (error || !created) return { ok: false, message: `تعذّر إنشاء الاستبيان: ${error?.message ?? "بلا تفاصيل"}` };

  if (input.questions.length) {
    const rows = input.questions.map((q, i) => ({
      survey_id: created.id,
      question_text: clean(q.text),
      question_description: clean(q.description),
      question_type: q.type,
      question_order: i,
      is_required: q.type === "section" ? false : q.required,
      options: buildOptions(q, null, false),
    }));
    const { error: qErr } = await sb.from("survey_questions").insert(rows);
    if (qErr) return { ok: false, message: `أُنشئ الاستبيان لكن تعذّر حفظ الأسئلة: ${qErr.message}`, id: created.id };
  }

  if (publish) {
    const { error: pErr } = await sb
      .from("surveys")
      .update({ status: "active", published_at: new Date().toISOString() })
      .eq("id", created.id);
    if (pErr) return { ok: false, message: `حُفظ مسودّةً لكن تعذّر النشر: ${pErr.message}`, id: created.id };
  }

  revalidatePath("/dashboard/surveys", "layout");
  return { ok: true, message: publish ? "نُشِر الاستبيان." : "أُنشئ الاستبيان مسودّةً.", id: created.id };
}

/* ── التحديث التفاضليّ ── */

/**
 * تحديث استبيان وأسئلته **في مكانها** — لا حذفَ الكلّ وإعادة الإدراج:
 * ذاك كان عطب V1 الأسوأ (كلّ حفظٍ يعيد إصدار ids فتسقط الإجابات المرتبطة سلسلةً).
 * الموجود يُحدَّث بهُويّته، والجديد يُدرَج، والمحذوف وحده يُحذف (وإجاباته معه — واجهة
 * البنّاء تُصادق على ذلك صراحةً). والسؤال **المُجاب** لا يتغيّر نوعه: قيمه مخزّنة
 * بعمود نوعه، وتغييره يجعل القديم غير مقروء.
 */
export async function updateSurvey(surveyId: number, input: SurveyInput): Promise<SurveyResult> {
  const grant = await authorizeSurvey(surveyId, "edit");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const invalid = validateSurvey(input);
  if (invalid) return { ok: false, message: invalid };

  // الركنُ يحكم مع الدور: المؤرشفُ والمحذوفُ لا يحرّرهما إلّا من يملك إعادتَهما
  const { data: cur, error: cErr } = await sb.from("surveys").select("archived_at, deleted_at").eq("id", surveyId).maybeSingle();
  if (cErr) return { ok: false, message: `تعذّر قراءة الاستبيان: ${cErr.message}` };
  if (!cur) return { ok: false, message: "لا وجود لهذا الاستبيان." };
  if (!canEditSurvey(grant.role, { archived: cur.archived_at != null, deleted: cur.deleted_at != null })) {
    return { ok: false, message: "الاستبيانُ مركونٌ في الأرشيف أو المحذوفات، وصاحبُه وحده يعيده." };
  }

  const { data: existing, error: eErr } = await sb
    .from("survey_questions")
    .select("id, question_type, options")
    .eq("survey_id", surveyId);
  if (eErr) return { ok: false, message: `تعذّر قراءة الأسئلة الحاليّة: ${eErr.message}` };

  const existingById = new Map((existing ?? []).map((q) => [q.id as number, q]));

  // عدد الإجابات لكلّ سؤال موجود — يحكم تقاعد الخيارات ومنع تغيير النوع
  const answerCount = new Map<number, number>();
  if (existingById.size) {
    const aRes = await sb.from("survey_answers").select("question_id").in("question_id", [...existingById.keys()]);
    if (aRes.error) return { ok: false, message: `تعذّر فحص الإجابات: ${aRes.error.message}` };
    for (const a of aRes.data ?? []) answerCount.set(a.question_id, (answerCount.get(a.question_id) ?? 0) + 1);
  }

  // **حذفُ سؤالٍ له إجاباتٌ حذفٌ لإجاباته** (السلسلةُ في القاعدة تمحوها): فهو حذفٌ لا تحرير،
  // ولصاحب الاستبيان (وحساب النادي) وحده. الشريكُ المحرِّر يضيف ويعدّل، ولا يمحو ما جُمع.
  const keeping = new Set(input.questions.map((q) => q.id).filter((id): id is number => id != null));
  const dropsAnswers = [...existingById.keys()].some((id) => !keeping.has(id) && (answerCount.get(id) ?? 0) > 0);
  if (dropsAnswers && !canSurvey(grant.role, "delete")) {
    return { ok: false, message: "حذفُ سؤالٍ له إجاباتٌ يمحو إجاباته، وهذا لصاحب الاستبيان وحده." };
  }

  for (const q of input.questions) {
    if (q.id != null) {
      const cur = existingById.get(q.id);
      if (!cur) return { ok: false, message: "أحد الأسئلة لم يعد موجودًا. حدّث الصفحة وأعد المحاولة." };
      if ((answerCount.get(q.id) ?? 0) > 0 && cur.question_type !== q.type) {
        return { ok: false, message: `السؤال «${q.text.slice(0, 40)}» له إجابات مخزّنة، لا يتغيّر نوعه. أضِف سؤالًا جديدًا بدله.` };
      }
    }
  }

  const { error: sErr } = await sb.from("surveys").update(surveyColumns(input)).eq("id", surveyId);
  if (sErr) return { ok: false, message: `تعذّر حفظ الإعدادات: ${sErr.message}` };

  const keptIds = new Set<number>();
  for (let i = 0; i < input.questions.length; i++) {
    const q = input.questions[i];
    const cur = q.id != null ? existingById.get(q.id) : undefined;
    const prior = cur ? ((cur.options ?? null) as QuestionOptions) : null;
    const columns = {
      question_text: clean(q.text),
      question_description: clean(q.description),
      question_type: q.type,
      question_order: i,
      // فاصلُ الأقسام ليس سؤالًا: لا إلزامَ فيه
      is_required: q.type === "section" ? false : q.required,
      options: buildOptions(q, prior, (q.id != null ? answerCount.get(q.id) ?? 0 : 0) > 0),
    };
    if (q.id != null && cur) {
      keptIds.add(q.id);
      const { error } = await sb.from("survey_questions").update(columns).eq("id", q.id);
      if (error) return { ok: false, message: `تعذّر حفظ السؤال «${q.text.slice(0, 40)}»: ${error.message}` };
    } else {
      const { error } = await sb.from("survey_questions").insert({ survey_id: surveyId, ...columns });
      if (error) return { ok: false, message: `تعذّر إضافة السؤال «${q.text.slice(0, 40)}»: ${error.message}` };
    }
  }

  const removed = [...existingById.keys()].filter((id) => !keptIds.has(id));
  if (removed.length) {
    const { error } = await sb.from("survey_questions").delete().in("id", removed);
    if (error) return { ok: false, message: `تعذّر حذف أسئلة أُزيلت: ${error.message}` };
  }

  revalidatePath("/dashboard/surveys", "layout");
  return { ok: true, message: "حُفظت التغييرات.", id: surveyId };
}

/* ── دورة الحياة ── */

/** ينفّذ فعلًا من STATUS_OPS — التحقّق على الحالة **والعلمين** الحقيقيّين لا على ما تعرضه الواجهة. */
export async function setSurveyStatus(surveyId: number, op: StatusOp): Promise<SurveyResult> {
  const spec = STATUS_OPS[op];
  if (!spec) return { ok: false, message: "إجراء غير معروف." };
  // كلُّ فعلٍ يسأل عمّا يحتاجه بالمصفوفة نفسها التي تُخفي أزراره في الواجهة
  const grant = await authorizeSurvey(surveyId, OP_NEEDS[op]);
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data: survey, error } = await sb.from("surveys").select("id, status, title, published_at, archived_at, deleted_at").eq("id", surveyId).maybeSingle();
  if (error) return { ok: false, message: `تعذّر قراءة الاستبيان: ${error.message}` };
  if (!survey) return { ok: false, message: "لا وجود لهذا الاستبيان." };

  // الحارس على الحالة والعلمين (الأرشفة/الحذف صارا عَلَمين متعامدين)
  const state = { status: survey.status as SurveyStatus, archived: survey.archived_at != null, deleted: survey.deleted_at != null };
  if (!spec.when(state)) {
    return { ok: false, message: `لا يصحّ «${spec.label}» على هذا الاستبيان في وضعه الحاليّ.` };
  }

  // النشر وإعادة الفتح كلاهما يُصيّره نشطًا — واستبيان بلا أسئلة لا يُجاب
  if (op === "publish" || op === "reopen") {
    const { count, error: cErr } = await sb.from("survey_questions").select("id", { count: "exact", head: true }).eq("survey_id", surveyId);
    if (cErr) return { ok: false, message: `تعذّر فحص الأسئلة: ${cErr.message}` };
    if (!count) return { ok: false, message: "أضِف سؤالًا واحدًا على الأقلّ قبل النشر." };
  }

  const now = new Date().toISOString();
  // الأثر: انتقالات الحالة تكتب `status` (+طوابع)؛ وأفعال العَلَم تضبط/تمسح العَلَم دون مساس الحالة.
  // «إعادة الفتح» تعيد للنشط وتمسح `end_date` (سببَ الإغلاق) و`closed_at`.
  const effects: Record<StatusOp, Record<string, unknown>> = {
    publish:    { status: "active", published_at: survey.published_at ?? now },
    pause:      { status: "paused" },
    close:      { status: "closed", closed_at: now },
    reopen:     { status: "active", end_date: null, closed_at: null },
    archive:    { archived_at: now, archived_by: grant.userId },
    unarchive:  { archived_at: null, archived_by: null },
    softDelete: { deleted_at: now, deleted_by: grant.userId },
    restore:    { deleted_at: null, deleted_by: null },
  };

  const { error: uErr } = await sb.from("surveys").update(effects[op]).eq("id", surveyId);
  if (uErr) return { ok: false, message: `تعذّر التنفيذ: ${uErr.message}` };

  revalidatePath("/dashboard/surveys", "layout");
  const msg = op === "reopen"
    ? `أُعيد فتح «${survey.title}»: نشطٌ الآن بلا موعد نهاية؛ اضبط موعدًا جديدًا من التحرير إن شئت.`
    : `${spec.label}: تمّ لـ«${survey.title}».`;
  return { ok: true, message: msg };
}

/** حذف نهائيّ — للمحذوف ناعمًا وحده، ويُسقط أسئلته ومشاركاته وإجاباته سلسلةً. */
export async function deleteSurveyPermanently(surveyId: number): Promise<SurveyResult> {
  const grant = await authorizeSurvey(surveyId, "delete");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { data: survey, error } = await sb.from("surveys").select("id, title, deleted_at").eq("id", surveyId).maybeSingle();
  if (error) return { ok: false, message: `تعذّر قراءة الاستبيان: ${error.message}` };
  if (!survey) return { ok: false, message: "لا وجود لهذا الاستبيان." };
  // بوّابة على حالة الهدف: النهائيّ يمرّ عبر المحذوفات أوّلًا — خطوتان لا خطوة واحدة قاتلة.
  // (العَلَم `deleted_at` لا الحالة: الحالةُ صارت رباعيّةً في 2026-07-23 ولا «deleted» فيها،
  // فكان الشرطُ القديم `status !== "deleted"` يرفض كلَّ حذفٍ نهائيّ.)
  if (survey.deleted_at == null) return { ok: false, message: "انقله إلى المحذوفات أوّلًا، ثمّ احذفه نهائيًّا من هناك." };

  // صورُ خياراته تُقرأ قبل الحذف: بعده تسقط أسئلتُه سلسلةً ولا يبقى ما يدلّ عليها.
  const { data: own } = await sb.from("survey_questions").select("options").eq("survey_id", surveyId).eq("question_type", "image_choice");

  const { error: dErr } = await sb.from("surveys").delete().eq("id", surveyId);
  if (dErr) return { ok: false, message: `تعذّر الحذف النهائيّ: ${dErr.message}` };

  revalidatePath("/dashboard/surveys", "layout");
  const swept = await purgeSurveyLeftovers(sb, surveyId, own ?? []);
  return swept
    ? { ok: true, message: `حُذف «${survey.title}» نهائيًّا بمشاركاته وملفّاته.` }
    : { ok: true, message: `حُذف «${survey.title}» نهائيًّا بمشاركاته، وبقي من ملفّاته ما تعذّر حذفه.` };
}

/** مسارُ صورة الخيار في دلو الصور من رابطها العامّ، إن كانت من صنعنا. */
const surveyImagePath = (url: unknown): string | null =>
  typeof url === "string" && isSurveyImage(url) ? `surveys/${url.slice(surveyImageBase().length)}` : null;
const choiceImagePaths = (rows: { options: unknown }[]): string[] =>
  rows.flatMap((r) => {
    const choices = (r.options as { choices?: { image?: unknown }[] } | null)?.choices ?? [];
    return choices.map((c) => surveyImagePath(c.image)).filter((p): p is string => p != null);
  });

/**
 * **ما يتركه الاستبيانُ بعد حذفه النهائيّ** (محمد ٢٠٢٦-١٢-٠٣): مرفقاتُ المجيبين في R2، وصورةُ رابطه، وصورُ خياراته في دلو
 * الصور. كان الحذفُ يُسقط الصفَّ وحده فتبقى ملفّاتٌ يتيمةٌ تأكل المخزن، وحُذفت بيدٍ أوّلَ مرّة. وصورةُ خيارٍ يشير إليها
 * استبيانٌ آخرُ لا تُحذف (احتياطٌ لنسخ الأسئلة). يرجع `false` إن تعذّر شيء، ليُقال لمن حذف.
 */
async function purgeSurveyLeftovers(
  sb: NonNullable<ReturnType<typeof service>>,
  surveyId: number,
  own: { options: unknown }[],
): Promise<boolean> {
  const mine = new Set(choiceImagePaths(own));
  if (mine.size) {
    const { data: others, error } = await sb.from("survey_questions").select("options").eq("question_type", "image_choice");
    if (error) mine.clear();
    else for (const p of choiceImagePaths(others ?? [])) mine.delete(p);
  }
  const [files, images] = await Promise.all([
    purgeSurveyFiles(surveyId),
    sb.storage.from(SURVEY_IMAGES).remove([sharePath(surveyId), ...mine]),
  ]);
  return files && !images.error;
}

/* ── معاينة المدير — تفاصيل الاستبيان بشكل صفحة الاستبيان، لأيّ حالة، بلا بوّابةٍ ولا عدّ مشاهدة ──
   يُغذّي الطبقةَ الحيّة (SurveyPreview) في القائمة كما تُغذّى في البنّاء — نفس المُحوّل ونفس الراسم. */
export async function getSurveyPreview(surveyId: number): Promise<
  { ok: true; survey: PublicSurvey; questions: PublicQuestion[] } | { ok: false; message: string }
> {
  const grant = await authorizeSurvey(surveyId, "see");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const [sRes, qRes] = await Promise.all([
    sb.from("surveys").select("id, code, title, description, thank_you_message, show_progress_bar, allow_anonymous, allow_multiple_responses, end_date").eq("id", surveyId).maybeSingle(),
    sb.from("survey_questions").select("id, question_text, question_description, question_type, is_required, options").eq("survey_id", surveyId).order("question_order", { ascending: true }),
  ]);
  if (sRes.error) return { ok: false, message: `تعذّر جلب الاستبيان: ${sRes.error.message}` };
  if (!sRes.data) return { ok: false, message: "لا وجود لهذا الاستبيان." };
  if (qRes.error) return { ok: false, message: `تعذّر جلب الأسئلة: ${qRes.error.message}` };

  return { ok: true, survey: toPublicSurvey(sRes.data), questions: toPublicQuestions(qRes.data ?? []) };
}

/* ── المشاركة — لصاحب الاستبيان وحده ──
   الفرضُ في القاعدة (`survey_share_set`/`survey_share_remove` يفحصان الملكيّةَ وصلاحيةَ الشريك)،
   والفاعلُ من الجلسة الحقيقيّة. والحارسُ هنا أوّلًا ليُقال السببُ بالعربيّة قبل أن يُسأل الخادم.
   والأفعالُ الثلاثة بعقد لوح الشركاء (`SharePanel`، المشترك مع الباركود): كلٌّ يرجع `{ ok, message }`. */

/** شركاءُ الاستبيان ومن يصلح شريكًا — تجلبها نافذةُ المشاركة قبل أن تُفتح، ولصاحبه وحده. */
export async function getSurveyShares(surveyId: number): Promise<
  { ok: true; rows: SurveyShareRow[]; candidates: SurveyShareCandidate[] } | { ok: false; message: string }
> {
  const grant = await authorizeSurvey(surveyId, "share");
  if (!grant.ok) return { ok: false, message: grant.message };
  const { rows, candidates, error } = await getSurveySharing(surveyId, grant.userId);
  if (error) return { ok: false, message: `تعذّر جلب الشركاء: ${error}` };
  return { ok: true, rows, candidates };
}

async function writeShare(surveyId: number, userId: string, access: ShareLevel, message: string): Promise<SurveyResult> {
  if (!isShareLevel(access)) return { ok: false, message: shareErrorMessage("bad_access") };
  const grant = await authorizeSurvey(surveyId, "share");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { error } = await sb.rpc("survey_share_set", { p_actor: grant.userId, p_survey_id: surveyId, p_user: userId, p_access: access });
  if (error) return { ok: false, message: shareErrorMessage(error.message) };

  revalidatePath("/dashboard/surveys", "layout");
  return { ok: true, message };
}

/** يضمّ شريكًا بإذنه. */
export async function shareSurvey(surveyId: number, userId: string, access: ShareLevel): Promise<SurveyResult> {
  return writeShare(surveyId, userId, access, access === "edit" ? "أُضيف شريكٌ يحرّر الاستبيان." : "أُضيف شريكٌ يقرأ الاستبيان.");
}

/**
 * يبدّل إذنَ شريكٍ **قائم** — تبديلٌ لا منح: `survey_share_set` يُدرج إن لم يجد، فلو أُخرج الشريكُ
 * من نافذةٍ أخرى ثمّ بُدّل إذنُه من صفٍّ قديمٍ لعاد شريكًا بصمت. فيُسأل عن صفّه أوّلًا.
 */
export async function setSurveyShareAccess(surveyId: number, userId: string, access: ShareLevel): Promise<SurveyResult> {
  // الحارسُ قبل السؤال عن الصفّ: لا يعرف غيرُ صاحب الاستبيان من شريكُه ومن ليس شريكَه
  const grant = await authorizeSurvey(surveyId, "share");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };
  const { data: row, error } = await sb.from("survey_shares").select("user_id").eq("survey_id", surveyId).eq("user_id", userId).maybeSingle();
  if (error) return { ok: false, message: `تعذّر قراءة المشاركة: ${error.message}` };
  if (!row) return { ok: false, message: "لم يعد هذا العضو شريكًا. حدّث النافذة." };
  return writeShare(surveyId, userId, access, access === "edit" ? "صار الشريكُ يحرّر." : "صار الشريكُ يقرأ فقط.");
}

/** يُخرج شريكًا: يختفي الاستبيانُ من لوحته فورًا. */
export async function unshareSurvey(surveyId: number, userId: string): Promise<SurveyResult> {
  const grant = await authorizeSurvey(surveyId, "share");
  if (!grant.ok) return { ok: false, message: grant.message };
  const sb = service();
  if (!sb) return { ok: false, message: "إعداد الخادم ناقص (مفتاح الخدمة)." };

  const { error } = await sb.rpc("survey_share_remove", { p_actor: grant.userId, p_survey_id: surveyId, p_user: userId });
  if (error) return { ok: false, message: shareErrorMessage(error.message) };

  revalidatePath("/dashboard/surveys", "layout");
  return { ok: true, message: "أُخرج الشريك." };
}
