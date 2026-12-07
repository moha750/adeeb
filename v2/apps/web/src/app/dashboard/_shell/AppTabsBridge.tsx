"use client";

import { useEffect } from "react";
import Link from "next/link";
import { isNativeTabsApp } from "@/lib/nativeApp";
import { ICONS, type IconKey } from "./icons";

/**
 * **جسرُ شريط التطبيق** (قرار محمد 2026-12-07، الخيار «ب»): في تطبيق أدِيب للجوّال يصير شريطُ آيفون
 * نفسُه شريطَ البوّابة. والتطبيقُ لا يعرف غرفَ صاحب الحساب، فيقولها له الموقعُ من هنا — الأربعُ التي
 * تحملها جزيرةُ البوّابة (`mobileTabs`) و«الكلّ» — فيرسم بها شريطَه. ولا يرسم هذا المكوّنُ شيئًا.
 *
 * ولكلّ بابٍ في الشريط نافذتُه في التطبيق، فرابطٌ إلى غرفةٍ هي بابٌ آخر لا يُفتح في النافذة الحاضرة
 * بل يُطلب من التطبيق أن ينتقل إلى بابها (وإلّا صارت «عضويّتي» مفتوحةً تحت بابِ «مهامّي»). وما خرج
 * عن البوّابة (الأخبار، ديبو، المكتبة…) يُفتح ورقةً فوقها تُسحب لتُغلق، فلا يضيع موضعُ صاحبها فيها.
 *
 * والرسائلُ أربع، وصيغتُها عقدٌ مع `v2/mobile/src/lib/appTabs.ts`:
 * - `adeeb:tabs` — أبوابُ الشريط: `{ tabs: {href, label, icon}[], more }`.
 * - `adeeb:tab` — انتقِل إلى هذا الباب: `{ href }`.
 * - `adeeb:open` — افتح هذه الصفحة ورقةً فوق البوّابة: `{ href }`.
 * - `adeeb:signed-out` — لا جلسة (صفحتا الدخول): يعود الشريطُ إلى أبوابه الثلاثة.
 */

export type AppTab = { href: string; label: string; icon: IconKey };

/** بابُ «الكلّ» في التطبيق: صفحةٌ تحمل الخريطةَ كاملة (`app/dashboard/all`). */
export const APP_ALL_HREF = "/dashboard/all";

type RNWindow = Window & {
  ReactNativeWebView?: { postMessage: (msg: string) => void };
  /** البابُ الذي تحمله هذه النافذة — يكتبه التطبيقُ قبل تحميل الصفحة. */
  __adeebTab?: string;
};

function post(msg: object) {
  (window as RNWindow).ReactNativeWebView?.postMessage(JSON.stringify(msg));
}

export function AppTabsBridge({ tabs, more }: { tabs: AppTab[]; more: boolean }) {
  // تُرسَل الأبوابُ كلّما تبدّلت (دخولٌ بحسابٍ آخر، أو مقعدٌ جديد)، والتطبيقُ يتجاهل المكرَّر.
  const key = JSON.stringify(tabs) + (more ? "+" : "");
  useEffect(() => {
    if (!isNativeTabsApp()) return;
    post({ type: "adeeb:tabs", tabs, more });
    // `key` يحمل `tabs` و`more` معًا: مصفوفةٌ جديدةٌ في كلّ رسم لا تعني أبوابًا جديدة.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!isNativeTabsApp()) return;
    const doors = new Set(tabs.map((t) => t.href));
    if (more) doors.add(APP_ALL_HREF);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      const path = url.pathname;
      let msg: object | null = null;
      if (!path.startsWith("/dashboard")) {
        // الخروجُ فعلٌ لا صفحة: يمضي في نافذته كما هو.
        if (path === "/logout") return;
        msg = { type: "adeeb:open", href: path + url.search + url.hash };
      } else if (doors.has(path) && path !== (window as RNWindow).__adeebTab) {
        msg = { type: "adeeb:tab", href: path };
      }
      if (!msg) return;
      // في طور الالتقاط على المستند: قبل أن يبلغ الحدثُ `Link` فيتنقّل بنفسه.
      e.preventDefault();
      e.stopPropagation();
      post(msg);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}

/**
 * **بابا الأخبار وديبو في رأس البوّابة** — داخل التطبيق وحدَه (`.app-door` يظهر تحت
 * `html[data-app-tabs]`): خرجا من الشريط حين صار شريطَ البوّابة، فصار لهما في الرأس زرّان
 * يفتحان ورقةً فوقها (الجسرُ أعلاه يلتقط الرابطين). وفي المتصفّح لا يُرسَمان.
 */
export function AppDoors() {
  const News = ICONS.news;
  const Deebo = ICONS.deebo;
  return (
    <>
      <Link href="/news" className="ntf-bell app-door" aria-label="الأخبار">
        <News />
      </Link>
      <Link href="/deebo" className="ntf-bell app-door" aria-label="ديبو">
        <Deebo />
      </Link>
    </>
  );
}

/**
 * **لا جلسةَ هنا** — في صفحتَي الدخول وإنشاء الحساب: يُقال للتطبيق فيعود شريطُه إلى أبوابه الثلاثة
 * (البوّابة والأخبار وديبو). والتطبيقُ يعرف ذلك من العنوان أيضًا، لكنّ الخروجَ تنقّلٌ داخل الصفحة
 * (`router.replace("/login")`) قد لا يبلغه، فتُقال صراحةً.
 */
export function AppSignedOut() {
  useEffect(() => {
    if (isNativeTabsApp()) post({ type: "adeeb:signed-out" });
  }, []);
  return null;
}
