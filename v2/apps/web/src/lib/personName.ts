/**
 * **الأوّلُ والأخير** — الاسمُ الرباعيّ يطول على خانةٍ أو سطرٍ في سجلّ، فيُؤخذ منه طرفاه
 * (أمرُ المالك ٢٠٢٦-٠٨-١٤): اسمُه وعائلتُه — وهما ما يُنادى به ويُعرَف، أمّا أسماءُ الآباء
 * بينهما فلا تُميّز أحدًا في قاعةٍ واحدة. والكاملُ يبقى حيث يتّسع له المقام.
 *
 * **والكلمةُ ليست اسمًا دائمًا:** «عبد الله» اسمٌ واحدٌ كُتب كلمتين، وأخذُ الكلمات عدًّا يُخرِج
 * «عبد» وحدَها — نداءٌ لا يُقال. وكذلك «بن» و«بنت» و«أبو» و«آل»: كلماتُ وصلٍ تُضمّ إلى ما بعدها،
 * فآخِرُ «نورة بنت سعد آل سعود» هو «آل سعود» لا «سعود». فالقسمةُ **بالأسماء لا بالكلمات**.
 *
 * ويعيش هنا لا في شاشةٍ بعينها: يقرؤه كرتُ الانتخاب وسجلُّه معًا، فلا نسختان تفترقان.
 */
const NAME_GLUE = ["عبد", "عبدُ", "بن", "ابن", "بنت", "ابنة", "أبو", "أبا", "أبي", "آل", "ذو", "ذي"];

/**
 * **الاسمُ عربيٌّ لا سواه** (أمرُ المالك ٢٠٢٦-٠٨-١٥): كلُّ حقلٍ يحفظ اسم إنسان (عضوًا كان أو
 * صاحبَ حسابٍ أو شاغلَ منصب) لا يقبل إلّا الحروف العربيّة. فالاسمُ يُطبع في شهادةٍ ويُرسَم في
 * خطابٍ ويُنادى به في كشف: حرفٌ لاتينيٌّ فيه يقلب سطرَ السجلّ ويكسر الورقة المطبوعة.
 *
 * ويعيش الحكمُ ههنا مع قسمة الاسم لا في كلّ نموذجٍ نسخةً: **حارسٌ واحدٌ على سبعة أبواب** (التسجيل ·
 * الحجز · بياناتي · إكمال السجلّ · كاتبُ بيانات العضو · نموذجُ اللوحة · اسمُ الشهادة)، ووراءه
 * قيدُ القاعدة نفسِها (`*_arabic_check`) فلا يدخل ما فات الشاشات.
 *
 * والمدى مكتوبٌ بالرموز لا بالحروف عمدًا: مدًى عربيٌّ مكتوبٌ حرفًا يُقرأ في المحرّر مقلوبَ
 * الطرفين فيُظنّ غيرَ ما هو.
 */
const ARABIC_LETTERS = "ء-غف-يٱ";
/** التشكيلُ يُقبَل: «زَهرَاء جَواد» اسمٌ مشكولٌ لا اسمٌ مخالف. */
const ARABIC_MARKS = "ً-ٰٕ";
const ARABIC_NAME_RE = new RegExp(`^[${ARABIC_LETTERS}${ARABIC_MARKS} ]+$`);

export const ARABIC_NAME_HINT = "اكتب الاسم بالحروف العربيّة وحدها";

/**
 * تطبيعُ الاسم قبل حفظه أو وزنه: تُنزع محارفُ الاتّجاه الخفيّة والتطويل (زينةٌ لا حرف)،
 * وتُقلَّص المسافات المتوالية إلى واحدة. فما يُخزَّن اسمٌ نظيفٌ يُقارَن ويُطبع كما كُتب.
 */
export function normalizeName(raw: string): string {
  return raw
    .replace(/[​-‏‪-‮⁦-⁩ـ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * خطأُ الاسم إن خالف العربيّة، وإلّا `null`.
 *
 * والخلوُّ ليس من شأنه: كلُّ بابٍ يعرف كم يلزمه من الاسم (حرفان ههنا وخمسةٌ هناك)، فلا يُصادَر
 * حكمُه ولا تُزاحَم رسالتُه. وهذا يحكم **جنسَ الحروف** وحدَه.
 */
export function arabicNameError(raw: string | null | undefined): string | null {
  const name = normalizeName(raw ?? "");
  if (!name) return null;
  return ARABIC_NAME_RE.test(name) ? null : ARABIC_NAME_HINT;
}

/**
 * شطرُ الاسم الكامل إلى **أسماءٍ لا كلمات**: «عبد الله بن سالم آل ناصر» أربعُ أسماءٍ
 * لا سبعُ كلمات. وهي مقسِّمُ الجميع، فمن أراد الأوّلَ أو الأخيرَ أخذه من هنا ولا يعيد
 * حلقةَ الوصل في موضعه (كانت محبوسةً داخل `firstAndLastOf` فتُنسَخ عند كلّ حاجةٍ جديدة).
 */
export function namesOf(full: string): string[] {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  const names: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    let name = parts[i];
    // كلمةُ الوصل تبتلع ما بعدها (وقد تتوالى: «أبو عبد الله»)
    while (NAME_GLUE.includes(parts[i]) && i + 1 < parts.length) {
      name = `${name} ${parts[i + 1]}`;
      i += 1;
    }
    names.push(name);
  }
  return names;
}

/** الاسمُ الأوّل وحدَه — لمخاطبةٍ قصيرةٍ أو شارةٍ ضيّقة («حذفها محمّد»). */
export function firstNameOf(full: string): string {
  return namesOf(full)[0] ?? full.trim();
}

export function firstAndLastOf(full: string): string {
  const names = namesOf(full);
  if (names.length < 2) return names[0] ?? full;
  return `${names[0]} ${names[names.length - 1]}`;
}

/**
 * **الاسمُ الكامل: ثلاثيٌّ على الأقلّ** (محمد ٢٠٢٦-١٢-٠٥): عمادةُ شؤون الطلاب تطلبه، والأوراقُ الرسميّة تُكتب به (الشهادة،
 * وخطابُ الإنذار، وكشوفُ العمادة). والعدُّ **بالأسماء لا بالكلمات** (`namesOf`): «عبد الله الغامدي» اسمان لا ثلاثة.
 *
 * وهو حارسُ **اسم صاحب الحساب** وحده، لا بديلُ `arabicNameError`: ذاك يحكم جنسَ الحروف في كلّ اسمٍ يُكتب (ضيفُ فعاليّة،
 * وعضوُ فريق رؤية، واسمُ شهادة)، وهذا يزيد عليه العددَ حيث يكون الاسمُ اسمَ حسابٍ يُطبع في ورقة.
 */
export const NAME_MIN_PARTS = 3;
export const FULL_NAME_HINT = "اكتب اسمك الثلاثيّ على الأقلّ: اسمك واسم أبيك واسم عائلتك";

export function fullNameError(raw: string | null | undefined): string | null {
  const name = normalizeName(raw ?? "");
  if (!name) return null;
  return arabicNameError(name) ?? (namesOf(name).length < NAME_MIN_PARTS ? FULL_NAME_HINT : null);
}

/**
 * **اسمُك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): كلُّ صاحب حسابٍ يختار كيف يظهر اسمُه للناس: اسمُه واسمُ أبيه، أو اسمُه واسمُ عائلته،
 * أو الثلاثيّ (والرباعيُّ يُختصر إلى الأوّل والأب والعائلة). **والمختارُ لما يراه الناس** (توقيعُ منشور رفة وتغريدتُه في هذه المرحلة)،
 * **والكاملُ للأوراق الرسميّة** وسجلِّ الأعضاء في البوّابة. ومن لم يختر بعدُ فاسمُه واسمُ عائلته (`firstAndLastOf` نفسُه).
 *
 * والقيمُ الثلاث مرآةُ قيد القاعدة `profiles_name_style_check`: لا تُزاد قيمةٌ هنا بلا ترحيلٍ معها.
 */
export const NAME_STYLES = ["father", "family", "triple"] as const;
export type NameStyle = (typeof NAME_STYLES)[number];
export const DEFAULT_NAME_STYLE: NameStyle = "family";
/** ما يقوله الخيارُ عن نفسه تحت الاسم المكتوب به */
export const NAME_STYLE_HINT: Record<NameStyle, string> = {
  father: "اسمك واسم أبيك",
  family: "اسمك واسم عائلتك",
  triple: "اسمك الثلاثيّ",
};

export function isNameStyle(v: unknown): v is NameStyle {
  return typeof v === "string" && (NAME_STYLES as readonly string[]).includes(v);
}

/**
 * الاسمُ كما اختار صاحبُه أن يظهر — **المصدرُ الواحد** لكلّ موضعٍ يراه الناس. وما قلّ عن ثلاثة أسماءٍ يُكتب كما هو
 * (الأشكالُ الثلاثة فيه شكلٌ واحد)، حتى يُكمله صاحبُه.
 */
export function displayNameOf(full: string, style?: NameStyle | null): string {
  const names = namesOf(normalizeName(full));
  if (names.length < 3) return names.join(" ");
  const [first, father] = names;
  const family = names[names.length - 1];
  switch (style ?? DEFAULT_NAME_STYLE) {
    case "father":
      return `${first} ${father}`;
    case "triple":
      return `${first} ${father} ${family}`;
    default:
      return `${first} ${family}`;
  }
}

/**
 * خياراتُ «اسمك في أدِيب» مكتوبةً **باسم صاحبها الحقيقيّ** («محمد إسماعيل»، «محمد المطر»، «محمد إسماعيل المطر»)، وما تكرّر
 * لفظُه منها يسقط (اسمٌ من كلمتين أشكالُه واحدة): خياران بلفظٍ واحدٍ لا يُفرَّق بينهما. **ويبقى الافتراضيُّ منهما** حين يتكرّر،
 * فلا يغيب عن القائمة ما هو مختارٌ فعلًا لمن لم يختر.
 */
export function nameStyleOptions(full: string): { value: NameStyle; label: string; hint: string }[] {
  const all = NAME_STYLES.map((value) => ({ value, label: displayNameOf(full, value), hint: NAME_STYLE_HINT[value] }));
  const keep = new Map<string, NameStyle>();
  for (const o of [...all].sort((a, b) => Number(b.value === DEFAULT_NAME_STYLE) - Number(a.value === DEFAULT_NAME_STYLE))) {
    if (o.label && !keep.has(o.label)) keep.set(o.label, o.value);
  }
  return all.filter((o) => keep.get(o.label) === o.value);
}
