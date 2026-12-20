import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * **شريطُ أدِيب** (قرار محمد 2026-12-07، الخيار «ج»): التطبيقُ لمن يعمل في أدِيب أو ينضمّ إليه، فلا أخبار
 * فيه ولا صفحاتٍ عامّة. ومن لم يدخل يرى صفحةَ الدخول وحدها بلا شريط؛ ومن دخل يرى شريطَ أدِيب الكحليّ:
 *
 *   العضو:            غرفةٌ، غرفةٌ، [ديبو]، غرفةٌ، «الكلّ» (يرفع ورقةَ الخريطة فوق الغرفة)
 *   الصديقُ والمتطوّع: غرفةٌ، غرفةٌ، [ديبو]، غرفةٌ، غرفة
 *
 * والغرفُ يقولها الموقع (`AppTabsBridge` في `apps/web`): أبوابُ جزيرة البوّابة نفسُها. وتُحفظ في الجهاز،
 * فيُفتح التطبيقُ بها في المرّة التالية قبل أن يقولها الموقع.
 */

export type AppTab = { href: string; label: string; icon: string };
/** بندٌ في ورقة «الكلّ»: غرفةٌ من خريطة اللوحة كما يراها صاحبُ الحساب، وعددُها إن كان لها. */
export type SheetItem = AppTab & { badge?: string };
export type SheetGroup = { head?: string; items: SheetItem[] };
export type BarItem = AppTab & { kind: "room" | "deebo" | "all" };

export const PORTAL_HREF = "/dashboard";
export const DEEBO_HREF = "/deebo";
const DEEBO: BarItem = { href: DEEBO_HREF, label: "ديبو", icon: "deebo", kind: "deebo" };
const ALL: BarItem = { href: "#all", label: "الكلّ", icon: "all", kind: "all" };

const KEY = "adeeb.bar.v2";
const GROUPS_KEY = "adeeb.sheet.v1";

/**
 * `gen` يزيد كلّما تبدّلت الغرف (دخولٌ أو خروجٌ أو حسابٌ آخر)، ويدخل في مفتاح كلّ نافذة: فلا تبقى
 * نافذةٌ على صفحةٍ من حالٍ مضت (صدرُ البوّابة بعد الخروج، أو صفحةُ الدخول بعد الدخول).
 */
type Snap = {
  loaded: boolean;
  rooms: AppTab[] | null;
  more: boolean;
  gen: number;
  active: string | null;
  /** ورقةُ «الكلّ» مفتوحة: تنزل الجزيرةُ وتأخذ الورقةُ مكانها حتّى أسفل الشاشة. */
  sheet: boolean;
  /** وضعُ الموقع كما يقوله (فاتحٌ ما لم يُختر غيره)، ولونُ أرضه — فلا يختلف الشريطُ عن الصفحة. */
  dark: boolean;
  ground: string;
  /** خريطةُ ورقة «الكلّ» كما قالها الموقع (`null` = موقعٌ قديمٌ لا يقولها: تُرفع ورقتُه هو). */
  groups: SheetGroup[] | null;
  /** ورقةُ «الكلّ» الأصليّة مفتوحة (يرسمها التطبيق فوق الشريط، محمد 2026-12-08). */
  allOpen: boolean;
  /** أين وقفت كلُّ نافذة: البابُ ⇐ مسارُ الصفحة الحاضرة فيها (يُعلَّم به البندُ النشط في الورقة). */
  paths: Record<string, string>;
  /** البندُ المضاء في كلّ نافذة كما يقوله الموقع (`adeeb:here`): صاحبُ المسار في الخريطة، فالصفحةُ الفرعيّة تُضيء بندَها. */
  heres: Record<string, string>;
};
let snap: Snap = {
  loaded: false,
  rooms: null,
  more: false,
  gen: 0,
  active: null,
  sheet: false,
  dark: false,
  ground: "#eef1f6",
  groups: null,
  allOpen: false,
  paths: {},
  heres: {},
};
const listeners = new Set<() => void>();

function set(next: Partial<Snap>) {
  snap = { ...snap, ...next };
  listeners.forEach((fn) => fn());
}

function isTab(x: unknown): x is AppTab {
  if (!x || typeof x !== "object") return false;
  const t = x as Record<string, unknown>;
  return (
    typeof t.href === "string" &&
    t.href.startsWith("/dashboard") &&
    typeof t.label === "string" &&
    t.label.length > 0 &&
    typeof t.icon === "string"
  );
}

function isGroups(x: unknown): x is SheetGroup[] {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    x.every(
      (g) =>
        g &&
        typeof g === "object" &&
        (g.head === undefined || typeof g.head === "string") &&
        Array.isArray(g.items) &&
        g.items.every((i: unknown) => isTab(i) && ((i as SheetItem).badge === undefined || typeof (i as SheetItem).badge === "string")),
    )
  );
}

AsyncStorage.getItem(GROUPS_KEY)
  .then((raw) => {
    if (!raw || snap.groups) return;
    const g = JSON.parse(raw) as unknown;
    if (isGroups(g)) set({ groups: g });
  })
  .catch(() => {});

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw || snap.rooms) return;
    const saved = JSON.parse(raw) as { rooms?: unknown; more?: unknown };
    if (Array.isArray(saved.rooms) && saved.rooms.length > 0 && saved.rooms.every(isTab)) {
      snap = { ...snap, rooms: saved.rooms, more: saved.more === true };
    }
  })
  .catch(() => {})
  .finally(() => set({ loaded: true }));

/** ما قاله الموقع: غرفُ الشريط، و`more` إن كان لصاحبها «الكلّ» (العضو)، وخريطةُ الورقة. */
export function setTabsFromWeb(tabs: unknown, more: unknown, groups?: unknown) {
  if (!Array.isArray(tabs)) return;
  // موقعٌ لا يقول الخريطة (أقدمُ من الورقة الأصليّة، أو بوّابةُ الصديق) يمحو المحفوظة: فتعود «الكلّ» إلى ورقته.
  if (!isGroups(groups)) {
    if (snap.groups) {
      AsyncStorage.removeItem(GROUPS_KEY).catch(() => {});
      set({ groups: null });
    }
  } else if (JSON.stringify(groups) !== JSON.stringify(snap.groups)) {
    // الأعدادُ لا تُحفظ: رقمٌ من الأمس على بندٍ أوّلَ الفتح أسوأُ من لا رقم.
    const bare = groups.map((g) => ({ ...g, items: g.items.map(({ badge: _b, ...i }) => i) }));
    AsyncStorage.setItem(GROUPS_KEY, JSON.stringify(bare)).catch(() => {});
    set({ groups });
  }
  const withMore = more === true;
  const rooms = tabs.filter(isTab).slice(0, withMore ? 3 : 4);
  if (rooms.length === 0) return;
  if (JSON.stringify(rooms) === JSON.stringify(snap.rooms) && withMore === snap.more) return;
  AsyncStorage.setItem(KEY, JSON.stringify({ rooms, more: withMore })).catch(() => {});
  set({ rooms, more: withMore, loaded: true, gen: snap.gen + 1, active: null, paths: {}, heres: {} });
}

/** خرج صاحبُ الحساب (أو انتهت جلستُه): يغيب الشريط وتبقى صفحةُ الدخول. */
export function clearTabs() {
  if (snap.rooms === null) {
    if (snap.groups) set({ groups: null });
    AsyncStorage.removeItem(GROUPS_KEY).catch(() => {});
    return;
  }
  AsyncStorage.multiRemove([KEY, GROUPS_KEY]).catch(() => {});
  set({ rooms: null, more: false, gen: snap.gen + 1, active: null, groups: null, allOpen: false, paths: {}, heres: {} });
}

/** أبوابُ الشريط بترتيبها (من اليمين): غرفتان، ديبو، ثمّ غرفةٌ و«الكلّ» أو غرفتان. */
export function barItems(rooms: AppTab[], more: boolean): BarItem[] {
  const r = rooms.map((t) => ({ ...t, kind: "room" as const }));
  const tail = more ? [...r.slice(2, 3), ALL] : r.slice(2, 4);
  return [...r.slice(0, 2), DEEBO, ...tail];
}

/** هل هذا العنوانُ بابٌ في الشريط؟ (غرفةٌ أو ديبو) */
export function isDoor(href: string): boolean {
  return href === DEEBO_HREF || !!snap.rooms?.some((t) => t.href === href);
}

/** الموقعُ يقول وضعَه ولونَ أرضه (`adeeb:theme`). */
export function setTheme(dark: unknown, ground: unknown) {
  const d = dark === true;
  const g = typeof ground === "string" && /^(#|rgb)/.test(ground) ? ground : snap.ground;
  if (d !== snap.dark || g !== snap.ground) set({ dark: d, ground: g });
}

/** فُتحت ورقةُ «الكلّ» أو أُغلقت (`adeeb:sheet`). */
export function setSheet(open: unknown) {
  const o = open === true;
  if (o !== snap.sheet) set({ sheet: o });
}

export function setActive(href: string) {
  if (snap.active !== href) set({ active: href, sheet: false });
}

/** النافذةُ التي تحمل هذا البابَ صارت على هذا المسار. */
export function setPath(tab: string, path: string) {
  if (snap.paths[tab] !== path) set({ paths: { ...snap.paths, [tab]: path } });
}

export function setHere(tab: string, href: unknown) {
  if (typeof href !== "string" || !href.startsWith("/")) return;
  if (snap.heres[tab] !== href) set({ heres: { ...snap.heres, [tab]: href } });
}

export function closeAll() {
  if (snap.allOpen) set({ allOpen: false });
}

/** البابُ المفتوح الآن (ما لم يُختر شيءٌ: أوّلُ الغرف). */
export function currentDoor(): string | null {
  const rooms = snap.rooms;
  if (!rooms) return null;
  const a = snap.active;
  return a && (a === DEEBO_HREF || rooms.some((r) => r.href === a)) ? a : rooms[0].href;
}

/**
 * **بندٌ من ورقة «الكلّ»**: إن كان بابًا في الشريط انتُقل إليه، وإلّا فُتحت صفحتُه في الغرفة المفتوحة
 * (وإن كان المفتوحُ ديبو فأوّلُ الغرف) — تنقّلٌ داخل الصفحة لا تحميلٌ جديد (`__adeebGo` في الموقع).
 */
export function goFromSheet(href: string) {
  const rooms = snap.rooms;
  set({ allOpen: false });
  if (!rooms) return;
  const current = currentDoor()!;
  const h = JSON.stringify(href);
  const js = `(window.__adeebGo ? window.__adeebGo(${h}) : location.assign(${h})); true;`;
  if (href === DEEBO_HREF || rooms.some((r) => r.href === href)) {
    // البابُ المفتوحُ نفسُه وصاحبُه في صفحةٍ تحته: يعود إلى صدره تنقّلًا في مكانه لا تحميلًا جديدًا.
    if (href === current) {
      if (snap.paths[current] !== href && href !== DEEBO_HREF) injectInto(current, js);
    } else setActive(href);
    return;
  }
  if (current !== DEEBO_HREF) return injectInto(current, js);
  // المفتوحُ ديبو: نافذةُ أوّل الغرف حيّةٌ مخفيّة، فتُوجَّه أوّلًا ثمّ تُظهَر — لا تُرى على صفحتها القديمة.
  injectInto(rooms[0].href, js);
  setActive(rooms[0].href);
}

/* ── نوافذُ الأبواب: يُكتب فيها من خارجها (ورقةُ «الكلّ»، والعودةُ إلى الغرفة) ── */
const injectors = new Map<string, (js: string) => void>();
export function registerWebView(tab: string, inject: (js: string) => void) {
  injectors.set(tab, inject);
  return () => {
    if (injectors.get(tab) === inject) injectors.delete(tab);
  };
}
function injectInto(tab: string, js: string) {
  injectors.get(tab)?.(js);
}

/**
 * **«الكلّ»** يرفع ورقةَ الخريطة في الغرفة المفتوحة (الورقةُ نفسُها التي اعتمدها محمد للبوّابة،
 * `MobileSheet` في الموقع). فإن كان المفتوحُ ديبو انتقل أوّلًا إلى أوّل الغرف.
 */
export function openAll() {
  const rooms = snap.rooms;
  if (!rooms) return;
  // الورقةُ الأصليّة فوق الشريط متى قال الموقعُ خريطتَها (محمد 2026-12-08)؛ وإلّا فورقةُ الموقع كما كانت.
  if (snap.groups) return set({ allOpen: true });
  const js = "window.dispatchEvent(new Event('adeeb:all')); true;";
  const current = snap.active ?? rooms[0].href;
  if (current !== DEEBO_HREF) return injectInto(current, js);
  setActive(rooms[0].href);
  setTimeout(() => injectInto(rooms[0].href, js), 350);
}

/** اللمسةُ على البابِ المفتوح تعيده إلى غرفته، أو إلى أعلاها إن كان فيها — عُرفُ آيفون في شريطه. */
const retap = new Map<string, Set<() => void>>();
export function emitRetap(href: string) {
  retap.get(href)?.forEach((fn) => fn());
}
export function onRetap(href: string, fn: () => void) {
  const bucket = retap.get(href) ?? new Set<() => void>();
  bucket.add(fn);
  retap.set(href, bucket);
  return () => {
    bucket.delete(fn);
  };
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useAppTabs(): Snap {
  return useSyncExternalStore(subscribe, () => snap);
}
