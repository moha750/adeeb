/**
 * سؤالٌ كُتب خارج صفحة ديبو (مكتبُ «اسأل ديبو» في الرئيسيّة) يُحمل إليها فيُجاب هناك.
 * في ذاكرة التبويب لا في الرابط: كلامُ الزائر لا يدخل سجلًّا ولا إحصاءً، ورابطٌ يُرسَل لا يسأل باسم صاحبه.
 */
const KEY = "deebo-ask";

export function leaveQuestion(q: string): void {
  try { sessionStorage.setItem(KEY, q); } catch { /* الذاكرةُ محجوبة: تُفتح صفحةُ ديبو بلا السؤال */ }
}
export function takeQuestion(): string | null {
  try {
    const q = sessionStorage.getItem(KEY)?.trim();
    sessionStorage.removeItem(KEY);
    return q || null;
  } catch { return null; }
}
