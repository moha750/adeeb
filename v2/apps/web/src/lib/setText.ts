/**
 * **نصٌّ يتبدّل بلا أن يُحسَب تنسيقُ الصفحة كلِّها** (٢٠٢٦-١٢-٢٧، قياسُ جوّال).
 *
 * `textContent` يُسقط عقدةَ النصّ ويضع غيرَها، وفي أوراقنا محدِّداتُ `:has` على `html` و`body`، فيعيد المتصفّحُ حسابَ الصفحة من
 * أوّلها مع كلّ تبديل (٦٠ مللي على جوّالٍ متوسّط). وتبديلُ `data` في العقدة نفسها لا يفعل (أقلّ من ٢ مللي). فكلُّ نصٍّ يُقاس في
 * حلقةٍ أو يتبدّل مع الوقت يُكتب من هنا.
 */
export function setText(el: HTMLElement, text: string) {
  const node = el.firstChild;
  if (node instanceof Text && !node.nextSibling) {
    if (node.data !== text) node.data = text;
  } else el.textContent = text;
}
