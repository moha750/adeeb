/**
 * **مدُّ الاسم بالكشيدة** كما مُدّت «حيث تولد الكلمة» في صدر الرئيسيّة: محرفُ التطويل يمدّ وصلةَ الحرف فيبقى الخطُّ موصولًا، وتباعدُ الحروف يكسره.
 * والمحارفُ مكتوبةٌ بأرقامها لا برسمها: نطاقٌ عربيٌّ في تعبيرٍ نمطيٍّ يُقرأ معكوسًا في المحرّر.
 */

/** حروفٌ تصل ما بعدها: ب ت ث ج ح خ، س إلى غ، ف إلى ي (بلا و)، وئ */
const JOINS_NEXT = /[\u0626\u0628\u062A-\u062E\u0633-\u063A\u0641-\u0647\u064A]/;
/** ما يقبل الوصلَ من قبله: كلُّ حرفٍ إلّا الهمزةَ المفردة */
const LETTER = /[\u0622-\u063A\u0641-\u064A]/;
const LAM = "\u0644";
/** الألفاتُ بعد اللام رسمٌ واحد «لا»، والمدُّ بينهما يكسره */
const ALEFS = "\u0622\u0623\u0625\u0627";

/** موضعُ المدّ: آخرُ وصلةٍ في الكلمة الأخيرة، كما يمدّ الخطّاطُ قبل الحرف الأخير. و‎-1 إن لم يكن فيها وصل («دارا»). */
export function kashidaAt(name: string): number {
  // «عبدالله» و«هبةالله»: لفظُ الجلالة رسمٌ واحدٌ في الخطّ لا يُمدّ من وسطه
  const end = name.replace(/\u0627\u0644\u0644\u0647$/, "").length;
  const start = end < name.length ? 0 : name.lastIndexOf(" ") + 1;
  for (let i = end - 2; i >= start; i--) {
    const a = name[i];
    const b = name[i + 1];
    if (JOINS_NEXT.test(a) && LETTER.test(b) && !(a === LAM && ALEFS.includes(b))) return i;
  }
  return -1;
}

export function stretchName(name: string, n: number): string {
  const at = kashidaAt(name);
  return at < 0 || n < 1 ? name : name.slice(0, at + 1) + "\u0640".repeat(n) + name.slice(at + 1);
}
