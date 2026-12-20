// يُستورَد من مكوّنات خادميّة وحدها — المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { getCurrentAdmin } from "@/lib/auth";
import { presignRafaRead } from "./files";
import { RAFA_EDIT_PLAIN, type RafaEdit } from "@/lib/rafa/edit";
import { isNameStyle, type NameStyle } from "@/lib/personName";
import { clubDayKey } from "@/lib/dates";
import { rafaEditOf, rafaUploadWeeks, rafaWeekOf } from "./vocab";

/**
 * قارئُ رفة — **مخزونٌ مفتوحٌ طولَ السنة** (قرار محمد ٢٠٢٦-١٢-٠٦): الصورةُ لا ترتبط بأسبوع، وتبقى في المخزون حتى يسحبها صاحبُها،
 * وكلَّ أسبوعٍ تُختار واحدةٌ من المخزون كلِّه صورةَ الأسبوع فتخرج منه (`rafa_weeks.chosen_id`).
 *
 * ثلاثُ قراءات: **غرفةُ المشارك** (صورةُ هذا الأسبوع ومشاركاتُه كلُّها)، و**غرفةُ الاختيار** (المخزونُ وأسابيعُه)، و**صفحةُ المنشور**
 * (ومنها المحرّر). **والمشاركُ لا يرى إلّا ما نُشر** (محمد ٢٠٢٦-١٢-٠٧): الاختيارُ يتبدّل حتى «نُشرت»، فما لم يُنشر لا يُقال لصاحبه.
 * القراءةُ بمفتاح الخدمة بمعرّفٍ من الجلسة (`getCurrentAdmin`، فيتبع الهويّةَ المعروضة)، ولا سياسةَ قراءةٍ للمتصفّح على الجدولين.
 * والبابُ قبلها في الصفحة (`denyUnless`): غرفةُ الاختيار لا تُقرأ إلّا لمن يحمل مفتاحها.
 * **وقبل أن يُطبَّق ترحيلُ رفة** تقول الصفحةُ ذلك جملةً لا رمزًا (`RAFA_NOT_MIGRATED`) — كقارئ المهامّ.
 */

/**
 * `name` الاسمُ الكاملُ كما في ملفّه (لسطور البوّابة)، و`nameStyle` ما اختاره صاحبُه لاسمه أمام الناس («اسمك في أدِيب»، محمد
 * ٢٠٢٦-١٢-٠٥): به يُكتب توقيعُ المنشور وتغريدتُه (`rafaByline`، `rafaTweet`). و`null` لمن لم يختر.
 */
export type RafaPerson = { id: string; name: string; nameStyle: NameStyle | null; avatar: string | null; gender: "male" | "female" | null };

/** صورةٌ في رفة: رابطُها موقَّعٌ (ساعة) أو `null` إن لم يُصكّ */
export type RafaEntry = {
  id: string;
  /** الأسبوعُ الذي اختيرت له، أو `null`: في المخزون. وللمشارك: الأسبوعُ الذي **نُشرت** فيه وحده */
  chosenWeek: string | null;
  person: RafaPerson;
  photo: string | null;
  name: string;
  caption: string | null;
  submittedAt: string;
  /** اختيرت صورةَ أسبوع (خرجت من المخزون) */
  chosen: boolean;
};

export type RafaWeek = {
  weekOf: string;
  chosenId: string | null;
  chosenAt: string | null;
  /** من اختار: اسمُه كما في ملفّه */
  chosenBy: string | null;
  /** الوصفُ كما يُنشر */
  caption: string | null;
  /** تعديلُ الصورة في القصّة: تدويرُها وقلبُها وميلُها وإطارُها (`RAFA_EDIT_PLAIN` ما لم تُعدَّل) */
  edit: RafaEdit;
  /** **«نُشرت»** (`rafa_publish`، محمد ٢٠٢٦-١٢-٠٧): متى نُشرت، و`null` ما دام الاختيارُ يتبدّل */
  publishedAt: string | null;
};

export type RafaMineData = {
  /** هذا الأسبوع: هل اختيرت صورتُه */
  week: RafaWeek;
  /** صورةُ هذا الأسبوع بصاحبها إن اختيرت (ولصاحبها حسابٌ قائم) */
  weekPhoto: RafaEntry | null;
  /** مشاركاتُه كلُّها، الأحدثُ أوّلًا: ما في المخزون وما اختير */
  mine: RafaEntry[];
  me: RafaPerson;
  error?: string;
};

/**
 * **غرفةُ الاختيار** (المخزون، محمد ٢٠٢٦-١٢-٠٧): `week` هذا الأسبوع و`current` صورتُه إن اختيرت، و`pool` ما في المخزون (لم يُسحب ولم
 * يُختر لأيّ أسبوع) الأحدثُ أوّلًا، و`past` الأسابيعُ الماضيةُ المختارةُ بصورها الأحدثُ أوّلًا.
 */
export type RafaPickData = {
  week: RafaWeek; current: RafaEntry | null; pool: RafaEntry[]; past: { week: RafaWeek; entry: RafaEntry }[]; error?: string;
};
export type RafaPostData = { week: RafaWeek | null; entry: RafaEntry | null; error?: string };

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  return url && key ? createAdeebServiceClient(url, key) : null;
}

/** «رفة لم تُطبَّق بعد»: الجدولُ أو الدالّةُ أو العمودُ مفقود — تُقال جملةً لا رمزًا */
export const RAFA_NOT_MIGRATED = "رفة مو جاهزة الحين. أبلغ قسم نظم المعلومات.";
const NO_KEY = "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم.";
const migrationGap = (e: { code?: string } | null) => !!e && ["PGRST202", "PGRST205", "42P01", "42703"].includes(e.code ?? "");
const failOf = (e: { code?: string; message?: string }) => (migrationGap(e) ? RAFA_NOT_MIGRATED : e.message ?? "تعذّرت القراءة.");

type RawWeek = {
  week_of: string; chosen_id: string | null; chosen_by: string | null; chosen_at: string | null; caption: string | null;
  published_at: string | null;
  post_turn: number | null; post_flip: boolean | null; post_angle: number | null;
  post_crop_x: number | null; post_crop_y: number | null; post_crop_w: number | null; post_crop_h: number | null;
};
type RawEntry = { id: string; user_id: string; path: string; name: string; caption: string | null; created_at: string };
type RawPerson = { id: string; full_name: string | null; avatar_url: string | null; gender: string | null; name_style?: string | null };
const WEEK_COLS =
  "week_of, chosen_id, chosen_by, chosen_at, caption, published_at, post_turn, post_flip, post_angle, post_crop_x, post_crop_y, post_crop_w, post_crop_h";
const ENTRY_COLS = "id, user_id, path, name, caption, created_at";
/** حدُّ القراءة الواحدة: مشاركاتُ الشخص ومخزونُ غرفة الاختيار. ما زاد يحتاج ترقيمَ صفحات (لم يُبنَ، والحدُّ بعيد) */
const READ_CAP = 400;

type Sb = NonNullable<ReturnType<typeof service>>;

async function peopleOf(sb: Sb, ids: string[]): Promise<Map<string, RafaPerson>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return new Map();
  const read = (cols: string) => sb.from("profiles").select(cols).in("id", unique);
  let res = await read("id, full_name, avatar_url, gender, name_style");
  // قبل ترحيل «اسمك في أدِيب» (`20261205183000_name_style_01`) لا عمودَ للاختيار: يُقرأ بدونه فيُكتب الاسمُ بشكله الافتراضيّ
  if (res.error && migrationGap(res.error)) res = await read("id, full_name, avatar_url, gender");
  return new Map(((res.data ?? []) as unknown as RawPerson[]).map((p) => [p.id, {
    id: p.id, name: p.full_name ?? "بلا اسم", nameStyle: isNameStyle(p.name_style) ? p.name_style : null, avatar: p.avatar_url ?? null,
    gender: p.gender === "male" || p.gender === "female" ? p.gender : null,
  }]));
}

/** الصورُ بأصحابها وروابطها، و`chosenOf` أسبوعُ كلّ صورةٍ اختيرت (معرّفُها ← خميسُه) */
async function entriesOf(sb: Sb, raw: RawEntry[], chosenOf: ReadonlyMap<string, string>, known?: Map<string, RafaPerson>): Promise<RafaEntry[]> {
  const people = known ?? await peopleOf(sb, raw.map((r) => r.user_id));
  return Promise.all(raw.map(async (r) => {
    const chosenWeek = chosenOf.get(r.id) ?? null;
    return {
      id: r.id, chosenWeek, chosen: chosenWeek !== null,
      name: r.name, caption: r.caption, submittedAt: r.created_at,
      person: people.get(r.user_id) ?? { id: r.user_id, name: "بلا اسم", nameStyle: null, avatar: null, gender: null },
      photo: await presignRafaRead(r.path, r.name).catch(() => null),
    };
  }));
}

function weekOfRaw(w: RawWeek | null, weekOf: string, names: Map<string, RafaPerson>): RafaWeek {
  return {
    weekOf, chosenId: w?.chosen_id ?? null, chosenAt: w?.chosen_at ?? null,
    chosenBy: w?.chosen_by ? names.get(w.chosen_by)?.name ?? null : null, caption: w?.caption ?? null,
    edit: rafaEditOf(w), publishedAt: w?.published_at ?? null,
  };
}

const emptyWeek = (weekOf: string): RafaWeek => ({
  weekOf, chosenId: null, chosenAt: null, chosenBy: null, caption: null, edit: RAFA_EDIT_PLAIN, publishedAt: null,
});
const anon: RafaPerson = { id: "", name: "", nameStyle: null, avatar: null, gender: null };

/**
 * الأسابيعُ المختارة كلُّها (صفٌّ لكلّ أسبوع: ٥٢ في السنة) — منها يُعرف أيُّ صورةٍ خرجت من المخزون ولأيّ أسبوع. و`published`: المنشورةُ
 * وحدها، لغرفة المشارك (ما لم يُنشر لا يُقال لصاحبه)
 */
async function chosenWeeks(sb: Sb, published = false) {
  const res = await sb.from("rafa_weeks").select("week_of, chosen_id, published_at").not("chosen_id", "is", null)
    .order("week_of", { ascending: false }).limit(1000);
  const map = new Map<string, string>();
  for (const w of (res.data ?? []) as { week_of: string; chosen_id: string; published_at: string | null }[]) {
    if (!published || w.published_at) map.set(w.chosen_id, w.week_of);
  }
  return { map, error: res.error };
}

/** غرفةُ المشارك: هذا الأسبوعُ وصورتُه إن اختيرت، ومشاركاتُه كلُّها بحالها */
export async function getRafaMine(now: number): Promise<RafaMineData> {
  const weekOf = rafaWeekOf(now);
  const base: RafaMineData = { week: emptyWeek(weekOf), weekPhoto: null, mine: [], me: anon };
  const me = await getCurrentAdmin();
  if (!me) return { ...base, error: "جلستك غير صالحة." };
  const self: RafaPerson = { id: me.id, name: me.fullName ?? "", nameStyle: null, avatar: me.avatarUrl, gender: me.gender };
  const sb = service();
  if (!sb) return { ...base, me: self, error: NO_KEY };

  const [weekRes, mineRes, chosen] = await Promise.all([
    sb.from("rafa_weeks").select(WEEK_COLS).eq("week_of", weekOf).maybeSingle(),
    sb.from("rafa_submissions").select(ENTRY_COLS).eq("user_id", me.id).order("created_at", { ascending: false }).limit(READ_CAP),
    chosenWeeks(sb, true),
  ]);
  for (const e of [weekRes.error, mineRes.error, chosen.error]) if (e) return { ...base, me: self, error: failOf(e) };

  // هذا الأسبوعُ للمشارك كما نُشر: اختيارٌ لم يُنشر يبقى سرَّ الفريق حتى «نُشرت» (محمد ٢٠٢٦-١٢-٠٧)
  const raw = weekRes.data as RawWeek | null;
  const w = raw?.published_at ? raw : null;
  const week = weekOfRaw(w, weekOf, new Map());
  const mineRaw = (mineRes.data ?? []) as RawEntry[];
  const mine = await entriesOf(sb, mineRaw, chosen.map, new Map([[me.id, self]]));
  // صورةُ هذا الأسبوع: من مشاركاته إن كانت له، وإلّا تُقرأ بصاحبها
  let weekPhoto = week.chosenId ? mine.find((e) => e.id === week.chosenId) ?? null : null;
  if (week.chosenId && !weekPhoto) {
    const { data, error } = await sb.from("rafa_submissions").select(ENTRY_COLS).eq("id", week.chosenId).maybeSingle();
    if (error) return { ...base, me: self, error: failOf(error) };
    weekPhoto = data ? (await entriesOf(sb, [data as RawEntry], chosen.map))[0] ?? null : null;
  }
  return { week, weekPhoto, mine, me: self };
}

/**
 * **غرفةُ الاختيار** (محمد ٢٠٢٦-١٢-٠٧): هذا الأسبوعُ وصورتُه إن اختيرت، والمخزونُ كلُّه (ما لم يُختر لأيّ أسبوع، الأحدثُ أوّلًا حتى
 * `READ_CAP`)، والأسابيعُ الماضيةُ المختارةُ بصورها (الأحدثُ أوّلًا). وصورةُ أسبوعٍ سقطت بحذف حساب صاحبها لا تُعرض فيها.
 */
export async function getRafaPick(now: number): Promise<RafaPickData> {
  const weekOf = rafaWeekOf(now);
  const base: RafaPickData = { week: emptyWeek(weekOf), current: null, pool: [], past: [] };
  const sb = service();
  if (!sb) return { ...base, error: NO_KEY };
  const [weeksRes, chosen] = await Promise.all([
    sb.from("rafa_weeks").select(WEEK_COLS).not("chosen_id", "is", null).order("week_of", { ascending: false }).limit(READ_CAP),
    chosenWeeks(sb),
  ]);
  const thisRes = await sb.from("rafa_weeks").select(WEEK_COLS).eq("week_of", weekOf).maybeSingle();
  for (const e of [weeksRes.error, chosen.error, thisRes.error]) if (e) return { ...base, error: failOf(e) };
  // المخزونُ: ما لم يُختر لأيّ أسبوع. يُقرأ أكثرَ من الحدّ بعدد المختارات ثمّ تُطرح، فلا تزاحمه
  const poolRes = await sb.from("rafa_submissions").select(ENTRY_COLS).order("created_at", { ascending: false }).limit(READ_CAP + chosen.map.size);
  if (poolRes.error) return { ...base, error: failOf(poolRes.error) };
  const rawWeeks = (weeksRes.data ?? []) as RawWeek[];
  const pickedIds = rawWeeks.map((w) => w.chosen_id).filter((x): x is string => !!x);
  const { data: picked, error: pErr } = pickedIds.length
    ? await sb.from("rafa_submissions").select(ENTRY_COLS).in("id", pickedIds)
    : { data: [] as RawEntry[], error: null };
  if (pErr) return { ...base, error: failOf(pErr) };
  const rawPool = ((poolRes.data ?? []) as RawEntry[]).filter((r) => !chosen.map.has(r.id)).slice(0, READ_CAP);
  const rawPicked = (picked ?? []) as RawEntry[];
  const people = await peopleOf(sb, [...rawPool, ...rawPicked].map((r) => r.user_id).concat(rawWeeks.map((w) => w.chosen_by ?? "")));
  const [pool, pickedEntries] = await Promise.all([entriesOf(sb, rawPool, chosen.map, people), entriesOf(sb, rawPicked, chosen.map, people)]);
  const byId = new Map(pickedEntries.map((e) => [e.id, e]));
  const week = weekOfRaw(thisRes.data as RawWeek | null, weekOf, people);
  const past = rawWeeks
    .filter((w) => w.week_of !== weekOf && w.chosen_id && byId.has(w.chosen_id))
    .map((w) => ({ week: weekOfRaw(w, w.week_of, people), entry: byId.get(w.chosen_id!)! }));
  return { week, current: week.chosenId ? byId.get(week.chosenId) ?? null : null, pool, past };
}

/**
 * **قبل صكّ رابط الرفع**: ما المسجَّلُ من صور مجلّدَي هذا الأسبوع والذي قبله، ليُكنس ما سواه من الدلو (صورٌ رُفعت ثمّ لم تُرسَل).
 * المجلّدان يحسبهما الخادم، لا معرّفَ من المتصفّح. و`null` حين تتعذّر القراءة: فلا رفعَ ولا كنس، والكنسُ لا يعمل على قائمةٍ قد تكون
 * مبتورة (ألفُ صفٍّ حدُّ القراءة الواحدة). والمشاركةُ مفتوحةٌ دائمًا، فلا سؤالَ عن أسبوعٍ مغلق.
 * **و`dropped`**: صورٌ سقط صفُّها بحذف حساب صاحبها (`rafa_dropped_files`، يملؤه مشغّلٌ في القاعدة)، فلا يبلغها كنسُ المجلّدين؛ تُحذف من
 * الدلو ثمّ تُنسى (`forgetRafaDropped`). وقراءتُها لا توقف الرفع إن تعذّرت.
 */
export async function rafaUploadState(now: number): Promise<{ weeks: string[]; kept: Set<string>; sweepable: boolean; dropped: string[] } | null> {
  const sb = service();
  if (!sb) return null;
  const weeks = rafaUploadWeeks(now);
  const [a, b, d] = await Promise.all([
    ...weeks.map((w) => sb.from("rafa_submissions").select("path").like("path", `rafa/${w}/%`).limit(1000)),
    sb.from("rafa_dropped_files").select("path").order("dropped_at").limit(50),
  ]);
  if (a.error || b.error) return null;
  const lists = [a, b].map((r) => ((r.data ?? []) as { path: string }[]).map((x) => x.path));
  return {
    weeks,
    kept: new Set(lists.flat()),
    sweepable: lists.every((l) => l.length < 1000),
    dropped: d.error ? [] : ((d.data ?? []) as { path: string }[]).map((r) => r.path),
  };
}

/**
 * **ما أرسله صاحبُ الجلسة اليوم** (يومُ الرياض) — تسبيقُ حدّ اليوم قبل الرفع (`requestRafaUpload`)، والحكمُ لـ`rafa_submit`. والمعرّفُ من
 * الجلسة لا من المتصفّح. وإن تعذّرت القراءةُ عُدَّ صفرًا: القاعدةُ تردّ ما يعبر الحدَّ على كلّ حال.
 */
export async function rafaTodayCount(userId: string, now: number): Promise<number> {
  const sb = service();
  if (!sb) return 0;
  const since = `${clubDayKey(new Date(now).toISOString())}T00:00:00+03:00`;
  const { count, error } = await sb.from("rafa_submissions").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since);
  return error ? 0 : count ?? 0;
}

/** تُنسى الصورُ الساقطةُ بعد أن حُذفت من الدلو فعلًا — الكتابةُ الوحيدةُ هنا، بمفتاح الخدمة لأنّ الجدولَ مغلقٌ على المتصفّح */
export async function forgetRafaDropped(paths: string[]): Promise<void> {
  const sb = service();
  if (!sb || !paths.length) return;
  await sb.from("rafa_dropped_files").delete().in("path", paths);
}

/** صفحةُ المنشور: أسبوعٌ اختيرت صورتُه، وصورتُه بصاحبها */
export async function getRafaPost(weekOf: string): Promise<RafaPostData> {
  const sb = service();
  if (!sb) return { week: null, entry: null, error: NO_KEY };
  const { data, error } = await sb.from("rafa_weeks").select(WEEK_COLS).eq("week_of", weekOf).maybeSingle();
  if (error) return { week: null, entry: null, error: failOf(error) };
  const w = data as RawWeek | null;
  if (!w?.chosen_id) return { week: w ? weekOfRaw(w, weekOf, new Map()) : null, entry: null };
  const [{ data: raw, error: eErr }, names] = await Promise.all([
    sb.from("rafa_submissions").select(ENTRY_COLS).eq("id", w.chosen_id).maybeSingle(),
    peopleOf(sb, [w.chosen_by ?? ""]),
  ]);
  if (eErr) return { week: null, entry: null, error: failOf(eErr) };
  const [entry] = raw ? await entriesOf(sb, [raw as RawEntry], new Map([[w.chosen_id, weekOf]])) : [null];
  return { week: weekOfRaw(w, weekOf, names), entry: entry ?? null };
}
