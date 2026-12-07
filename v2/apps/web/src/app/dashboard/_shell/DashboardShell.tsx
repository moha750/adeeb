"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Avatar } from "../_components/Avatar";
import { createClient } from "@/lib/supabase/client";
import { firstHref, navFor, searchNav, type NavItem } from "./nav";
import { navOwnerHref } from "./crumb";
import { NavProvider } from "./nav-context";
import type { MyScope } from "@/lib/myScope";
import { ICONS, IconCaret, IconCaretDown, IconDashboard, IconLogout, IconMe, IconProfile } from "./icons";
import { NotificationsBell } from "@/app/_notifications/NotificationsBell";
import { DuotoneZone } from "@/app/_components/glyphs";
import { DropdownMenu } from "../_components/DropdownMenu";
import { HelpCenter } from "./HelpCenter";
import { stopViewAs } from "./view-as-actions";
import { MobileSheet, MobileTabs, mobileTabs } from "./MobileNav";
import { AppTabsBridge, goInApp, postToApp } from "./AppTabsBridge";
import { NavSearch } from "./NavSearch";

// المستخدم الحاليّ — يُمرَّر من تخطيط اللوحة الخادميّ (getCurrentAdmin)
export type ShellUser = { fullName: string | null; avatar: string | null; gender: "male" | "female" | null };

/* ── طيُّ الشريط: مخزنٌ خارجيٌّ يُقرأ ويُكتَب، لا نسخةٌ منه في حالة ──
   والنسخةُ في الذاكرة فوقه لأنّ متصفّحًا يمنع التخزين لا ينبغي أن يُبطل الزرّ. */
const RAIL_KEY = "ash-rail";
const railListeners = new Set<() => void>();
let railCache: boolean | null = null;

const railSnapshot = (): boolean =>
  (railCache ??= (() => {
    try { return localStorage.getItem(RAIL_KEY) === "1"; } catch { return false; }
  })());
const subscribeRail = (cb: () => void) => {
  railListeners.add(cb);
  return () => { railListeners.delete(cb); };
};
const writeRail = (on: boolean) => {
  railCache = on;
  try { localStorage.setItem(RAIL_KEY, on ? "1" : "0"); } catch { /* مُنع التخزين */ }
  railListeners.forEach((cb) => cb());
};

/** ترحيبُ الساعة — صباحًا من الرابعة إلى الظهر، وما سواه مساء. */
function greetNow(): string {
  const h = new Date().getHours();
  return h >= 4 && h < 12 ? "صباحُ الخير" : "مساءُ الخير";
}

function isActive(pathname: string, href?: string) {
  if (!href) return false;
  return pathname === href;
}
function groupHasActive(pathname: string, item: NavItem) {
  return item.children?.some((c) => isActive(pathname, c.href)) ?? false;
}

export function DashboardShell({ children, user, caps, scope }: { children: React.ReactNode; user: ShellUser; caps: string[]; scope: MyScope }) {
  const pathname = usePathname();
  // البندُ المضاء: صاحبُ المسار في الخريطة (الصفحةُ الفرعيّة تُضيء بندَها)، لا المطابقةُ الحرفيّة
  const here = navOwnerHref(pathname) ?? pathname;
  const router = useRouter();
  // الخريطة كما يراها صاحب هذه القدرات في موقعه — بندٌ لا مفتاح له لا يُعرَض، وبندُ الهويّة
  // لا يُعرَض بلا غرفة (والحراسة في الصفحة نفسها)
  const nav = useMemo(() => navFor(caps, scope), [caps, scope]);
  // أبوابُ شريط التطبيق — أوائلُ أبواب جزيرة الجوّال نفسُها لا اختيارٌ ثانٍ: ثلاثٌ وديبو و«الكلّ» (انظر `AppTabsBridge`)
  const appTabs = useMemo(
    () => mobileTabs(nav, 3).map((it) => ({ href: it.href!, label: it.label, icon: it.icon })),
    [nav],
  );
  const [signingOut, startSignOut] = useTransition();
  const signOut = () =>
    startSignOut(async () => {
      // الهويّة المستعارة تُترَك عند الباب — وإلّا استأنفتها الجلسةُ القادمة بلا أن يطلبها أحد
      await stopViewAs();
      await createClient().auth.signOut();
      router.replace("/login");
      router.refresh();
    });
  // ورقةُ الجوّال الصاعدة — خلَفُ الدُرج الجانبيّ (اعتُمدت المنهجيّة ٢٠٢٦-٠٨-٢٠)
  const [sheetOpen, setSheetOpen] = useState(false);
  // **وفي تطبيق الجوّال يرفعها «الكلّ» في شريطه** (`adeeb:all` يكتبه التطبيق)، وتُغلق إذا انتقل صاحبُها
  // إلى بابٍ آخر في الشريط (`adeeb:left` من `AppTabsBridge`) — فلا يعود إلى غرفته فيجدها مفتوحة.
  useEffect(() => {
    const open = () => setSheetOpen(true);
    const close = () => setSheetOpen(false);
    window.addEventListener("adeeb:all", open);
    window.addEventListener("adeeb:left", close);
    return () => {
      window.removeEventListener("adeeb:all", open);
      window.removeEventListener("adeeb:left", close);
    };
  }, []);
  // ويُقال للتطبيق متى فُتحت فتنزل جزيرتُه وتأخذ الورقةُ مكانها؛ والإغلاقُ يُقال بعد أن تنزل الورقة
  // (مدّةُ حركتها `--dur`)، وإلّا عادت الجزيرةُ فوق ورقةٍ لم تغب بعد.
  useEffect(() => {
    if (sheetOpen) {
      postToApp({ type: "adeeb:sheet", open: true });
      return;
    }
    const t = window.setTimeout(() => postToApp({ type: "adeeb:sheet", open: false }), 260);
    return () => window.clearTimeout(t);
  }, [sheetOpen]);
  // طيّ الشريط إلى ريّل (سطح المكتب) — يُحفظ بين الجلسات. **والمخزنُ هو المصدر**
  // يُقرأ بـ`useSyncExternalStore` لا يُنسَخ في حالةٍ داخل أثر (سابقةُ `lib/useDraft`):
  // النسخُ كان يرسم اللوحةَ مبسوطةً ثمّ يطويها بعد الترطيب، فيُرى الشريطُ يقفز.
  const rail = useSyncExternalStore(subscribeRail, railSnapshot, () => false);
  const toggleRail = () => writeRail(!rail);

  /* ── خانةُ البحث: ترشيحٌ للعرض وحده ──
     `nav` هي الخريطةُ الكاملة وتبقى هي ما يقرؤه `NavProvider` (فتاتُ المسار تحتاج
     الخريطةَ لا ما بقي منها بعد الترشيح)، و`shown` ما يُرسَم في الشريط. */
  const [q, setQ] = useState("");
  const shown = useMemo(() => searchNav(nav, q), [nav, q]);
  /** الإقرار: يفتح أوّلَ ما بقي — ولا يفعل شيئًا إن لم يبقَ شيء. */
  const submitSearch = () => {
    const href = firstHref(shown);
    if (href) router.push(href);
  };

  // المجموعات المفتوحة — تُفتح تلقائيًا المجموعة الحاوية للمسار النشط
  const initialOpen = useMemo(() => {
    const s = new Set<string>();
    nav.forEach((g) => g.items.forEach((it) => {
      if (it.children && groupHasActive(here, it)) s.add(it.label);
    }));
    return s;
  }, [here, nav]);
  const [open, setOpen] = useState<Set<string>>(initialOpen);
  const toggle = (label: string) =>
    setOpen((prev) => {
      const n = new Set(prev);
      n.has(label) ? n.delete(label) : n.add(label);
      return n;
    });

  // ترحيب حسب الوقت — ساعةُ الجهاز مصدرٌ خارجيّ: لقطةُ الخادم `null` (لا ترحيب) ولقطةُ
  // المتصفّح ساعتُه، فلا يختلف المرسَلُ عن المرسوم ولا تُنسَخ الساعةُ في حالةٍ داخل أثر.
  const greet = useSyncExternalStore(() => () => {}, greetNow, () => null);

  // إغلاق الدُرج عند تغيّر المسار — **في الرسم لا في أثر**: الأثرُ يرسم الصفحةَ الجديدة
  // والدُرجُ مفتوحٌ عليها رسمةً كاملة ثمّ يُغلقه، فيُرى الدرجُ يومض على الصفحة الجديدة.
  const [lastPath, setLastPath] = useState(pathname);
  // ويُمسَح معه ما كُتب في البحث: من بلغ وجهتَه انتهت حاجتُه إلى الترشيح، وشريطٌ
  // يبقى منخولًا بعد النقر يُخفي عن صاحبه بقيّةَ أبوابه بلا أن يطلب ذلك.
  if (lastPath !== pathname) { setLastPath(pathname); setSheetOpen(false); setQ(""); }

  // تلاشي طرفَي التنقّل — بديلُ شريط التمرير المخفيّ (الوصفُ في `.ash-nav` بالمكتبة).
  // باتّجاهٍ: يتلاشى الطرفُ الذي **خلفه مزيد** وحده، فلا يبهت رأسُ القائمة بلا سبب.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const sync = () => {
      const more = el.scrollHeight - el.clientHeight - el.scrollTop;
      el.style.setProperty("--ash-fade-top", el.scrollTop > 1 ? "18px" : "0px");
      el.style.setProperty("--ash-fade-bot", more > 1 ? "18px" : "0px");
    };
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    // المراقبُ يلتقط ما لا يلتقطه التمرير: فتحُ مطويّةٍ · طيُّ الشريط · تبدّلُ الخريطة
    // بالقدرات. ويُراقَب الأبناءُ لا الحاويةُ وحدها — ارتفاعُها ثابتٌ بينما ينمو محتواها.
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    for (const child of Array.from(el.children)) ro.observe(child);
    return () => { el.removeEventListener("scroll", sync); ro.disconnect(); };
  }, [shown, rail]);

  const cls = ["ash", rail && "rail"].filter(Boolean).join(" ");

  return (
    <div className={cls}>
      {/* **الشريطُ منطقةُ duotone** (قرار المالك ٢٠٢٦-٠٨-١٣): كلُّ أيقونةٍ فيه ترجع إلى وزن
          الموقع ولو كان اسمُها في قائمة الاستثناء — الشيفرونُ وصندوقُ الاقتراع وبابُ الخروج
          وزرُّ الطيّ سواءً. والإعلانُ على الحاوية مرّةً، لا خاصّةٌ في بندٍ ولا صنفٌ يُرصَّع. */}
      <DuotoneZone>
      <aside className="ash-side">
        {/* طبقاتُ اللوح المذهّب — شبكةٌ فنقشٌ فحجاب، كلُّها خلف المحتوى وخارج شجرة القراءة.
            والشبكةُ صنفُ الهوية نفسُه (`.amb-mesh`) لا نسخةً منه — يتبدّل قناعُه وحده
            (`--amb-mask` على `.ash-canvas`) فيتبع ضوءَ اللوح بدل بؤر الشفق. */}
        <div className="ash-canvas" aria-hidden>
          <div className="amb-mesh" />
          <div className="ash-naqsh" />
        </div>

        <button type="button" className="ash-handle" onClick={toggleRail} aria-label={rail ? "توسيع الشريط" : "طيّ الشريط"}>
          <IconCaret />
        </button>
        {/* الاسمُ نصٌّ لا صورة (اللوحُ نفسُه علامة)، والرمزُ يدلّ على اللوحة لا ينوب عن الشعار */}
        <div className="ash-brand">
          <span className="ash-mark" aria-hidden><IconDashboard /></span>
          <b className="ash-name">بوّابة أدِيب</b>
        </div>
        {/* البحثُ فوق القائمة لا داخلها: `.ash-nav` هو ما يُمرَّر، فحقلٌ بداخله ينزلق
            مع البنود ويغيب عن صاحبه أوّلَ ما يمرّر. والمطويُّ يبسط نفسَه عند التركيز
            (`writeRail(false)`) — حقلٌ عرضُه 38px لا يُكتَب فيه.

            **وموضعُه فوق الخيط لا تحته** (أمر المالك ٢٠٢٦-٠٩-١٩): الخيطُ يفصل رأسَ اللوح
            عن قائمته، والبحثُ من الرأس لا من القائمة — هو أداةُ اللوح نفسِه كاسمِه ورمزِه،
            لا بندًا أوّلَ في خريطة الوجهات. فصار الخيطُ يفصل **ما تبحث به** عمّا تبحث فيه. */}
        <NavSearch value={q} onChange={setQ} onSubmit={submitSearch} onFocus={() => rail && writeRail(false)} />
        <div className="ash-rule" aria-hidden />

        {/* زرُّ «إجراء سريع» مخفيٌّ حاليًّا حتى يُقرَّر ما يفعله؛ أنماطُه (`.ash-cta`) باقيةٌ
            في المكتبة فيعود بردّ السطر وحده.
            `inverse` لا `primary`: الأساسيُّ تدرّجُ الهوية نفسُه، فيذوب في لوحٍ مذهّب —
            والمعكوسُ مصنوعٌ لهذا («يُعكَس ما يختفي على الداكن»).
        <Button variant="inverse" className="ash-cta"><IconPlus /><span>إجراء سريع</span></Button> */}

        {/* لا `weight` في بندٍ ولا سياقَ محلّيّ هنا: الوزنُ يأتي من الجذر (`IconDefaults`)
            أو من قائمة الاستثناء (`_components/glyphs.tsx`)، و`DuotoneZone` أعلاه تردّ
            المستثنى إلى duotone ما دام في الشريط. */}
        <nav className="ash-nav" ref={navRef}>
          {q && shown.length === 0 ? <div className="ash-srch-none" role="status">لا تبويبَ بهذا الاسم</div> : null}
          {shown.map((g, gi) => (
            <div className="ash-group" key={g.head ?? gi}>
              {g.head ? <div className="ash-nav-head">{g.head}</div> : null}
              {g.items.map((it) => {
                const Icon = ICONS[it.icon];
                if (!it.children) {
                  return (
                    <Link key={it.label} href={it.href!} className={"ash-i" + (isActive(here, it.href) ? " on" : "")}>
                      <Icon /><span className="lbl">{it.label}</span>
                      {it.badge ? <em className="ash-b">{it.badge}</em> : null}
                    </Link>
                  );
                }
                const isOpen = open.has(it.label);
                return (
                  <div key={it.label}>
                    <button type="button" className={"ash-i" + (isOpen ? " open" : "")} onClick={() => toggle(it.label)}>
                      <Icon /><span className="lbl">{it.label}</span><IconCaret className="ash-caret" />
                    </button>
                    <div className="ash-sub">
                      <div className="ash-sub-in">
                        {it.children.map((c) => (
                          <Link key={c.href} href={c.href} className={"ash-s" + (isActive(here, c.href) ? " on" : "")}>
                            <span className="lbl">{c.label}</span>
                            {c.badge ? <em className="ash-b">{c.badge}</em> : null}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* مركز المساعدة: طوقُ النجاة بندٌ في الشريط كسائر البنود. */}
        <HelpCenter />
      </aside>
      </DuotoneZone>

      <div className="ash-main">
        <header className="ash-top">
          {/* **لا برغرَ هنا** (٢٠٢٦-٠٨-٢٠): كان في أبعد زاويةٍ عن الإبهام، وثلاثةُ خطوطٍ
              لا تقول ما خلفها. وخلَفُه شريطُ الوجهات في القاع وورقتُه — أسفلَ هذا الملفّ. */}
          {/* الهويّة هي المُطلِق: تنقر «من أنت» فتجد «ما تفعله بحسابك». والشيفرون هو ما يحوّلها من
              صورةٍ إلى أداة — بدونه لا شيء في الشريط يقول إنّ هنا قائمةً تُفتح.
              السلوك كلّه (أسهم · ESC · نقر‑خارج · إرجاع التركيز · ARIA) من `DropdownMenu`. */}
          <DropdownMenu
            ariaLabel="حسابي"
            triggerClassName="ash-greet"
            trigger={
              <>
                <Avatar name={user.fullName ?? undefined} src={user.avatar || undefined} gender={user.gender} className="ash-av" />
                <span className="ash-gtx">
                  <span className="ash-ghi">{greet ?? "مرحبًا"} 👋</span>
                  <b>{user.fullName?.trim() || "مستخدم"}</b>
                </span>
                <IconCaretDown className="ash-gcaret" />
              </>
            }
            groups={[
              { items: [
                { label: "عضويّتي", icon: <IconMe />, onSelect: () => goInApp("/dashboard", (h) => router.push(h)) },
                // «حسابي» يُبلَغ من الأفتار ولا يقع في جزيرة الجوّال (`TAB_NEVER`)
                { label: "حسابي", icon: <IconProfile />, onSelect: () => goInApp("/dashboard/account", (h) => router.push(h)) },
              ] },
              { items: [{ label: "تسجيل الخروج", icon: <IconLogout />, danger: true, disabled: signingOut, onSelect: signOut }] },
            ]}
          />
          <div className="ash-tools">
            {/* جرسُ صاحب الجلسة وصندوقُه (v2/NOTIFICATIONS-SYSTEM.md). كان زرًّا شكليًّا بنقطةٍ ثابتة لا يقرأ شيئًا. */}
            <NotificationsBell />
          </div>
        </header>

        {/* الخريطة المرشَّحة تُحسب هنا مرّةً، وتقرؤها فتاتُ المسار في كلّ صفحة — لا ترشيحَ ثانٍ
            ولا قدراتٌ تُمرَّر عبر عشرات الشاشات */}
        <main className="ash-content"><NavProvider value={nav}>{children}</NavProvider></main>
      </div>

      {/* ── طبقةُ الجوّال: شريطُ الوجهات وورقتُه ──
          غلافٌ `display: contents` يُطفَأ فوق 860px (`.ash-mob` بالمكتبة)، فلا يُرسَم
          على سطح المكتب شيءٌ ولا يُقاس بعرض مكوّنٍ عرضَ نافذة. والشريطُ الجانبيُّ نفسُه
          هو ما ترفعه الورقة، فلا خريطةَ ثانيةٌ تُصان. */}
      <AppTabsBridge tabs={appTabs} more />
      <div className="ash-mob">
        <MobileTabs nav={nav} pathname={here} sheetOpen={sheetOpen} onOpenAll={() => setSheetOpen(true)} />
        <MobileSheet nav={nav} pathname={here} open={sheetOpen} onClose={() => setSheetOpen(false)} />
      </div>
    </div>
  );
}
