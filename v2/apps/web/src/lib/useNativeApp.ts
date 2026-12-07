import { useSyncExternalStore } from "react";
import { isNativeApp } from "./nativeApp";

// في ملفٍّ وحدَه لا في `nativeApp.ts`: ذاك يستورده الخادمُ (التخطيطُ وبابُ العودة)، واستيرادُ خطّافِ
// React في شجرة الخادم يُسقط البناء.

/**
 * **هل نحن في التطبيق؟ لمكوّنٍ يرسم** — `false` على الخادم وفي الترطيب فلا يختلف ما أُرسل عمّا يُرطَّب،
 * ثمّ يتبدّل إلى الحقّ قبل الرسم (النمطُ نفسُه في `SiteHeader` لكوكي الجلسة).
 */
export function useNativeApp(): boolean {
  return useSyncExternalStore(subscribeNothing, isNativeApp, () => false);
}

/** وكيلُ المستخدم لا يتبدّل في عمر الصفحة، فلا حدثَ يُشترَك فيه. */
function subscribeNothing() {
  return () => {};
}
