"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isNativeTabsApp } from "@/lib/nativeApp";
import { MobileSheet } from "../_shell/MobileNav";
import { useNav } from "../_shell/nav-context";
import type { NavGroup } from "../_shell/nav";
import type { NavHref } from "@/lib/capabilities";

/**
 * أبوابُ أدِيب العامّة في آخر الخريطة: كانت في قائمة ترويسة الموقع، وتلك تغيب داخل التطبيق.
 * والروابطُ تُفتح ورقةً فوق البوّابة (`AppTabsBridge`)، فالمسارُ هنا للعرض والالتقاط لا لقفلٍ يُسأل.
 */
const ADEEB: NavGroup = {
  head: "أدِيب",
  items: [
    { label: "الأخبار", icon: "news", href: "/news" as NavHref },
    { label: "ديبو", icon: "deebo", href: "/deebo" as NavHref },
    { label: "الأنشطة", icon: "cal", href: "/activities" as NavHref },
    { label: "المكتبة", icon: "book", href: "/library" as NavHref },
    { label: "الإذاعة", icon: "mic", href: "/radio" as NavHref },
    { label: "اللوائح", icon: "regs", href: "/regulations" as NavHref },
  ],
};

export function AllDoors() {
  const nav = useNav();
  const pathname = usePathname();
  const all = useMemo(() => [...nav, ADEEB], [nav]);
  // خارجَ التطبيق لا معنى لورقةٍ قائمة: الخريطةُ في الشريط الجانبيّ وجزيرة الجوّال.
  const router = useRouter();
  useEffect(() => {
    if (!isNativeTabsApp()) router.replace("/dashboard");
  }, [router]);
  return <MobileSheet nav={all} pathname={pathname} open pinned onClose={() => {}} />;
}
