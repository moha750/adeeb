"use client";

import { useEffect } from "react";
import { isNativeTabsApp } from "@/lib/nativeApp";
import type { IconKey } from "./icons";

/**
 * **جسرُ شريط التطبيق** (قرار محمد 2026-12-07، الخيار «ج»): في تطبيق أدِيب للجوّال شريطُ أدِيب الكحليّ
 * هو شريطُ البوّابة — غرفٌ، وديبو في وسطه، و«الكلّ» للعضو. والتطبيقُ لا يعرف غرفَ صاحب الحساب، فيقولها
 * له الموقعُ من هنا — أوائلُ أبواب جزيرة البوّابة (`mobileTabs`) — فيرسم بها شريطَه. ولا يرسم هذا شيئًا.
 *
 * ولكلّ بابٍ في الشريط نافذتُه في التطبيق، فرابطٌ إلى غرفةٍ هي بابٌ آخر (أو إلى ديبو) لا يُفتح في النافذة
 * الحاضرة بل يُطلب من التطبيق أن ينتقل إلى بابها. وما خرج عن البوّابة يُفتح ورقةً فوقها تُسحب لتُغلق.
 * و«الكلّ» في الشريط يرفع ورقةَ الخريطة في الغرفة المفتوحة: يكتب التطبيقُ فيها الحدثَ `adeeb:all`.
 *
 * والرسائلُ ستّ، وصيغتُها عقدٌ مع `v2/mobile/src/lib/appTabs.ts`:
 * - `adeeb:tabs` — أبوابُ الشريط: `{ tabs: {href, label, icon}[], more }`.
 * - `adeeb:tab` — انتقِل إلى هذا الباب: `{ href }`.
 * - `adeeb:open` — افتح هذه الصفحة ورقةً فوق البوّابة: `{ href }`.
 * - `adeeb:signed-out` — لا جلسة (صفحتا الدخول): يغيب الشريط.
 * - `adeeb:theme` — وضعُ الموقع ولونُ أرضه: `{ dark, ground }`.
 * - `adeeb:sheet` — ورقةُ «الكلّ» فُتحت أو أُغلقت: `{ open }` (تنزل الجزيرةُ وتأخذ الورقةُ مكانها).
 */

export type AppTab = { href: string; label: string; icon: IconKey };

/** ديبو بابٌ في وسط الشريط لا ورقة: يستعمله الأعضاء (محمد 2026-12-07). */
const DEEBO = "/deebo";

type RNWindow = Window & {
  ReactNativeWebView?: { postMessage: (msg: string) => void };
  /** البابُ الذي تحمله هذه النافذة — يكتبه التطبيقُ قبل تحميل الصفحة. */
  __adeebTab?: string;
};

function post(msg: object) {
  (window as RNWindow).ReactNativeWebView?.postMessage(JSON.stringify(msg));
}

/** رسالةٌ إلى التطبيق من خارج الجسر (ورقةُ «الكلّ» في `DashboardShell`). لا شيءَ في المتصفّح. */
export function postToApp(msg: object) {
  if (isNativeTabsApp()) post(msg);
}

/** لونُ أرض الصفحة كما يُرسم (أوّلُ سطحٍ غيرِ شفّافٍ من حاوية اللوحة إلى الجسم). */
function groundColor(): string {
  for (const sel of [".ash-main", ".agw", ".ash", "body"]) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const bg = getComputedStyle(el).backgroundColor;
    if (bg && bg !== "transparent" && !/rgba\(.*,\s*0\)$/.test(bg)) return bg;
  }
  return getComputedStyle(document.documentElement).backgroundColor;
}

/** أبوابُ الشريط كما قالها الجسرُ آخرَ مرّة — يقرؤها `appRoute` لمن يتنقّل بالشيفرة لا برابط. */
let doorsNow = new Set<string>();

/**
 * **ما الذي يفعله التطبيقُ بهذا الرابط؟** `null` = يمضي في النافذة الحاضرة كما في المتصفّح.
 * - بابٌ آخرُ في الشريط (بلا استعلامٍ ولا علامة، وليس الصفحةَ الحاضرة) ⇐ الانتقالُ إلى بابه.
 *   فالاستعلامُ (`?m=…`) والعلامةُ (`#acc-…`) يُفتحان في مكانهما: الانتقالُ إلى الباب يُسقطهما.
 * - صفحةٌ خارج البوّابة ⇐ ورقةٌ فوقها (إلّا الخروج: فعلٌ يمضي في نافذته).
 */
/** يُرسَل الطلبُ، ويُقال للصفحة إنّ صاحبها غادرها (فتُغلق ورقةُ الخريطة إن كانت مفتوحة). */
function leave(msg: object) {
  post(msg);
  window.dispatchEvent(new Event("adeeb:left"));
}

function appRoute(href: string): object | null {
  if (!isNativeTabsApp()) return null;
  const url = new URL(href, location.href);
  if (url.origin !== location.origin) return null;
  const path = url.pathname;
  if (path === DEEBO && !url.search && !url.hash) return { type: "adeeb:tab", href: DEEBO };
  if (!path.startsWith("/dashboard")) {
    if (path === "/logout") return null;
    return { type: "adeeb:open", href: path + url.search + url.hash };
  }
  if (url.search || url.hash || path === location.pathname) return null;
  if (doorsNow.has(path) && path !== (window as RNWindow).__adeebTab) return { type: "adeeb:tab", href: path };
  return null;
}

/**
 * **تنقّلٌ بالشيفرة يعرف التطبيق** — بديلُ `router.push` حيث يقود إلى غرفةٍ قد تكون بابًا في الشريط
 * (قائمةُ الحساب، وبحثُ الورقة). في المتصفّح هو `router.push` نفسُه.
 */
export function goInApp(href: string, push: (href: string) => void) {
  const msg = appRoute(href);
  if (msg) leave(msg);
  else push(href);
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

  // **وضعُ الموقع ولونُ أرضه** للتطبيق: جزيرتُه تلبس الوضعَ نفسَه، وما تحتها لونُ الصفحة لا لونٌ مخترع.
  // ويُعاد إن تبدّل الوضع (`data-theme` على الجذر).
  useEffect(() => {
    if (!isNativeTabsApp()) return;
    const say = () =>
      post({ type: "adeeb:theme", dark: document.documentElement.dataset.theme === "dark", ground: groundColor() });
    say();
    const mo = new MutationObserver(say);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);

  useEffect(() => {
    if (!isNativeTabsApp()) return;
    doorsNow = new Set(tabs.map((t) => t.href));

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const msg = appRoute(a.href);
      if (!msg) return;
      // في طور الالتقاط على المستند: قبل أن يبلغ الحدثُ `Link` فيتنقّل بنفسه.
      e.preventDefault();
      e.stopPropagation();
      leave(msg);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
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
