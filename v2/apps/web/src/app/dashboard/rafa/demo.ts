// **معاينةُ رفة على جهاز التطوير وحده** (٢٠٢٦-١٢-٠٤؛ المخزونُ المفتوح ٢٠٢٦-١٢-٠٦؛ جهةُ الاختيار من جديد ٢٠٢٦-١٢-٠٧): الترحيلُ لم يُطبَّق
// ولا بياناتٍ تجريبيّةً في القاعدة، فتُرسم الرحلةُ كلُّها من هنا ليحكم محمد بعينه: غرفةُ المشارك بحالاتها الثلاث، ونموذجُ المشاركة،
// وصفحةُ الاختيار بحالاتها الأربع، والمحرّر، وصفحةُ المنشور قبل «نُشرت» وبعدها.
// والصورُ صورُ أدِيب الموجودة في الموقع (`public/story/assets`). تُفتح بـ `?demo=1` (والحالةُ بـ `&case=`)، ولا تعمل في الإنتاج
// (الصفحات تشترط `NODE_ENV !== "production"`). والأفعالُ فيها لا تصل القاعدة ولا الدلو: الغرفُ تمثّل أثرَها في الذاكرة.
// **تُحذف بعد الاعتماد.**
import { RAFA_EDIT_PLAIN } from "@/lib/rafa/edit";
import { rafaWeekOf } from "./vocab";
import type { RafaEntry, RafaMineData, RafaPerson, RafaPickData, RafaPostData, RafaWeek } from "./data";
import type { NameStyle } from "@/lib/personName";

/**
 * **المعاينةُ على جهاز التطوير وحده** — بها تتجاوز صفحاتُ جهة الاختيار قفلَها (`curate_rafa`، محمد ٢٠٢٦-١٢-٠٧): المفتاحُ مشتقٌّ من مقعدٍ
 * في قاعدةٍ لم يُطبَّق عليها الترحيل، فلا يحمله أحدٌ بعد. والمعاينةُ لا تقرأ القاعدةَ ولا تكتب فيها.
 */
export const rafaDemoOn = (demo?: string): boolean => process.env.NODE_ENV !== "production" && demo === "1";

/**
 * حالاتُ غرفة المشارك: `empty` لم يشارك بعد وصورةُ الأسبوع لم تُنشر، و`pool` صورٌ في المخزون وواحدةٌ نُشرت قبل أسابيع وصورةُ هذا
 * الأسبوع لغيره، و`chosen` صورتُه صورةُ هذا الأسبوع (منشورة: المشاركُ لا يرى ما لم يُنشر).
 */
export type RafaDemoCase = "empty" | "pool" | "chosen";
export const RAFA_DEMO_CASES: { key: RafaDemoCase; label: string }[] = [
  { key: "empty", label: "بلا مشاركات" }, { key: "pool", label: "في المخزون" }, { key: "chosen", label: "صورتك اختيرت" },
];
export const asDemoCase = (v?: string): RafaDemoCase => (v === "empty" || v === "chosen" ? v : "pool");

/**
 * **حالاتُ جهة الاختيار** (محمد ٢٠٢٦-١٢-٠٧): `empty` المخزونُ فارغٌ وما اختير شيء، و`pool` مخزونٌ ممتلئٌ وهذا الأسبوعُ بلا صورة،
 * و`chosen` اختيرت صورةُ هذا الأسبوع ولم تُنشر، و`published` نُشرت.
 */
export type RafaPickCase = "empty" | "pool" | "chosen" | "published";
export const RAFA_PICK_CASES: { key: RafaPickCase; label: string }[] = [
  { key: "empty", label: "مخزون فارغ" }, { key: "pool", label: "مخزون ممتلئ" }, { key: "chosen", label: "اختيرت ولم تُنشر" }, { key: "published", label: "نُشرت" },
];
export const asPickCase = (v?: string): RafaPickCase => (v === "empty" || v === "chosen" || v === "published" ? v : "pool");

// «اسمك في أدِيب» (٢٠٢٦-١٢-٠٥): بعضُهم اختار شكلًا وبعضُهم لم يختر، ليُرى الاسمُ بالأشكال كلِّها. والأسماءُ بأطوالٍ مختلفة
const P = (id: string, name: string, gender: "male" | "female", nameStyle: NameStyle | null = null): RafaPerson => ({ id, name, nameStyle, avatar: null, gender });
const PEOPLE = [
  P("p1", "ريم سعد الأحمد", "female", "triple"), P("p2", "خالد عبدالله العمر", "male", "father"), P("p3", "نورة فهد القحطاني", "female"),
  P("p4", "فيصل ناصر السالم", "male"), P("p5", "هيا محمد الدوسري", "female"), P("p6", "سارة علي المطيري", "female"),
  P("p7", "عبدالرحمن يوسف الملحم", "male"), P("p8", "جود إبراهيم البقشي", "female"),
  P("p9", "عبدالإله عبدالعزيز آل عبدالقادر", "male", "triple"), P("p10", "لمى زيد الحسن", "female", "father"),
  P("p11", "مشاعل عبدالمحسن العبدالكريم", "female"), P("p12", "علي حسن", "male"),
];
const PHOTOS = [
  "/story/assets/bts/01.webp", "/story/assets/ch2/02.webp", "/story/assets/bts/03.webp", "/story/assets/ch2/05.webp",
  "/story/assets/bts/05.webp", "/story/assets/ch2/07.webp", "/story/assets/bts/07.webp", "/story/assets/ch2/09.webp",
  "/story/assets/bts/02.webp", "/story/assets/ch2/03.webp", "/story/assets/bts/04.webp", "/story/assets/ch2/06.webp",
  "/story/assets/bts/06.webp", "/story/assets/ch2/10.webp", "/story/assets/bts/08.webp", "/story/assets/ch2/04.webp",
];
/** أوصافٌ بأطوالٍ مختلفة: بلا وصف، وكلمة، وجملةٌ تقارب الستّين حرفًا (`RAFA_CAPTION_MAX`) */
const CAPTIONS = [
  "ضوء العصر على طاولة الورشة", null, "لحظة قبل ما يبدأ الحوار", "الكواليس أصدق من المسرح", "يد تكتب وعين تسمع", null,
  "نخلة الأحساء في آخر النهار والظل يمد يده على الرمل", "المقاعد تنتظر أصحابها", "ضحكة", null, "الميكروفون قبل البث",
  "زاوية من معرض القهوة حيث التقى الناس على فنجان وحكاية",
];

const DAY = 86_400_000;
const keyPlus = (key: string, days: number) => new Date(Date.parse(`${key}T12:00:00Z`) + days * DAY).toISOString().slice(0, 10);
/** لحظةٌ قبل الآن بساعات */
const ago = (now: number, hours: number) => new Date(now - hours * 3_600_000).toISOString();

/** صورةٌ في المخزون (أو مختارةٌ لأسبوعها `chosenWeek`)، أُرسلت قبل `hours` ساعة */
function entry(n: number, person: RafaPerson, now: number, hours: number, chosenWeek: string | null = null): RafaEntry {
  return {
    id: `d-${person.id}-${n}`, chosenWeek, chosen: chosenWeek !== null,
    person, photo: PHOTOS[n % PHOTOS.length], name: `IMG_${2040 + n}.jpg`, caption: CAPTIONS[n % CAPTIONS.length], submittedAt: ago(now, hours),
  };
}

/** أسبوعٌ بصورته: `published` نُشرت (والمشاركُ لا يرى غيرَها) */
function week(weekOf: string, chosen: RafaEntry | null, now: number, published = !!chosen): RafaWeek {
  const chosenAt = chosen ? new Date(Math.min(Date.parse(`${weekOf}T10:00:00+03:00`), now - 7_200_000)).toISOString() : null;
  return {
    weekOf, chosenId: chosen?.id ?? null, chosenAt,
    chosenBy: chosen ? "محمد إسماعيل المطر" : null,
    caption: chosen ? chosen.caption : null,
    edit: RAFA_EDIT_PLAIN,
    publishedAt: chosenAt && published ? new Date(Date.parse(chosenAt) + 3_600_000).toISOString() : null,
  };
}

/** غرفةُ المشارك. `me` صاحبُ الجلسة الحقيقيّ (اسمُه وحده)، فيرى محمد اسمَه على صوره */
export function demoRafaMine(now: number, me: RafaPerson, kase: RafaDemoCase): RafaMineData {
  const weekOf = rafaWeekOf(now);
  if (kase === "empty") return { week: week(weekOf, null, now), weekPhoto: null, mine: [], me };
  const mine = [
    entry(5, me, now, 3), entry(10, me, now, 30), entry(3, me, now, 5 * 24), entry(14, me, now, 12 * 24),
    entry(6, me, now, 40 * 24, keyPlus(weekOf, -21)), entry(9, me, now, 60 * 24),
  ];
  if (kase === "chosen") {
    const mineNow = { ...mine[1], chosenWeek: weekOf, chosen: true };
    const list = [mine[0], mineNow, ...mine.slice(2)];
    return { week: week(weekOf, mineNow, now), weekPhoto: mineNow, mine: list, me };
  }
  const other = entry(7, PEOPLE[2], now, 4 * 24, weekOf);
  return { week: week(weekOf, other, now), weekPhoto: other, mine, me };
}

/** المخزونُ الممتلئ: أربعَ عشرةَ صورةً من اثني عشرَ شخصًا على ثلاثة أسابيع وصول، الأحدثُ أوّلًا */
function demoPool(now: number): RafaEntry[] {
  const hours = [2, 5, 9, 20, 30, 47, 70, 96, 130, 170, 200, 260, 300, 340];
  return hours.map((h, i) => entry(i, PEOPLE[i % PEOPLE.length], now, h));
}

/** الأسابيعُ الماضيةُ المختارة: ثلاثةٌ نُشرت، والرابعُ (قبل أربعة أسابيع) فاته «نُشرت» */
function demoPast(now: number, weekOf: string): RafaPickData["past"] {
  return [1, 2, 3, 4].map((back) => {
    const e = entry(back + 20, PEOPLE[(back + 3) % PEOPLE.length], now, (7 * back + 3) * 24, keyPlus(weekOf, -7 * back));
    return { week: week(keyPlus(weekOf, -7 * back), e, now, back !== 4), entry: e };
  });
}

/** صفحةُ الاختيار بحالاتها (`RafaPickCase`) */
export function demoRafaPick(now: number, kase: RafaPickCase): RafaPickData {
  const weekOf = rafaWeekOf(now);
  if (kase === "empty") return { week: week(weekOf, null, now), current: null, pool: [], past: [] };
  const pool = demoPool(now);
  const past = demoPast(now, weekOf);
  if (kase === "pool") return { week: week(weekOf, null, now), current: null, pool, past };
  // المختارةُ تخرج من المخزون: الثالثةُ
  const current = { ...pool[2], chosenWeek: weekOf, chosen: true };
  return { week: week(weekOf, current, now, kase === "published"), current, pool: pool.filter((e) => e.id !== current.id), past };
}

/**
 * صفحةُ المنشور والمحرّر: هذا الأسبوعُ بما اختير في المعاينة (`chosen` معرّفُه من صفحة الاختيار، وإلّا الثالثةُ من المخزون)، أو أسبوعٌ
 * ماضٍ بصورته. و`published`: بعد «نُشرت»
 */
export function demoRafaPost(weekOf: string, now: number, chosen?: string, published?: boolean): RafaPostData {
  const thisWeek = rafaWeekOf(now);
  if (weekOf !== thisWeek) {
    const hit = demoPast(now, thisWeek).find((x) => x.week.weekOf === weekOf);
    return hit ? { week: hit.week, entry: hit.entry } : { week: null, entry: null };
  }
  const pool = demoPool(now);
  const pick = pool.find((e) => e.id === chosen) ?? pool[2];
  const e = { ...pick, chosenWeek: weekOf, chosen: true };
  return { week: week(weekOf, e, now, !!published), entry: e };
}
