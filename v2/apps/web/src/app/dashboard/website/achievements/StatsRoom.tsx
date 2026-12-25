"use client";

/**
 * **تبويبُ «أدِيب بالأرقام»** (اعتمده محمد ٢٠٢٦-١٢-٢٥) على قالب «قائمة السجلّات». كلُّ إحصائيّةٍ تقول من يحدّثها: أنت أو النظام.
 * والترتيبُ من الرقم نفسِه: الأكبرُ يأخذ الطابعَ الكبير، فلا محرّكَ ترتيب. والإظهارُ والإخفاءُ من هنا لا من النموذج.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { matchesSearch } from "@adeeb/design-system";
import { CalendarBlank, Hash, Image as ImageIcon, Stamp as StampIcon, UsersThree } from "@phosphor-icons/react";
import { ArrowsClockwise, Eye, EyeSlash, PencilSimple, Plus, Trash } from "@/app/_components/glyphs";
import { AdActs, AdBadge, AdButton, AdCard, AdConfirm, AdRow, type AdMeta, type AdOp } from "@/app/_ad/primitives";
import { CollectionRoom } from "@/app/_ad/collection";
import { fmtDayFull, fmtNum } from "@/app/_ad/format";
import { ACHIEVEMENTS_ROOM } from "@/app/_ad/rooms/achievements.meta";
import { useToast } from "../../_components/ToastProvider";
import { deleteStat, showStat } from "./actions";
import { SYSTEM_COUNTS, isSystem, shownOf, type Stat } from "./vocab";

const STATS_PATH = ACHIEVEMENTS_ROOM.navPath;

/** من يحدّث الرقم: الثلاثةُ المربوطةُ بالنظام يحدّثها النظام، وكلُّ ما سواها يكتبه المسؤول */
export const Keeper = ({ s }: { s: Pick<Stat, "source"> }) =>
  isSystem(s.source) ? <AdBadge icon={<ArrowsClockwise />}>يحدّثها النظام</AdBadge> : <AdBadge icon={<PencilSimple />}>تحدّثها أنت</AdBadge>;
/** الرقمُ كما يُقرأ على الطابع */
export const shownText = (s: Pick<Stat, "value" | "round">) => { const { value, over } = shownOf(s); return `${over ? "أكثر من " : ""}${fmtNum(value)}`; };

export function StatsRoom({ all }: { all: Stat[] }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kill, setKill] = useState<Stat | null>(null);
  const items = [...all].sort((a, b) => shownOf(b).value - shownOf(a).value);
  const top = items.find((s) => s.on)?.id;
  const href = (s: Stat) => `${STATS_PATH}/${s.id}/edit`;
  const create = { label: "إحصائية جديدة", icon: <Plus />, href: `${STATS_PATH}/new` };

  const flip = (s: Stat) => start(async () => {
    const r = await showStat(s.id, !s.on);
    if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.message);
  });
  const ops = (s: Stat): AdOp[] => [
    { key: "flip", label: s.on ? "إخفاء" : "إظهار", icon: s.on ? <EyeSlash /> : <Eye />, onClick: () => flip(s) },
    ...(s.source === "typed" ? [{ key: "del", label: "حذف", icon: <Trash />, onClick: () => setKill(s), danger: true }] : []),
  ];
  const acts = (s: Stat, inRow?: boolean) => (
    <AdActs inRow={inRow} ops={ops(s)} primary={isSystem(s.source) ? { label: "تعديل", icon: <PencilSimple />, href: href(s) } : { label: "تحديث الرقم", icon: <Hash />, href: href(s) }} />
  );
  const info = (s: Stat): AdMeta[] => [
    isSystem(s.source) ? { icon: <UsersThree />, text: SYSTEM_COUNTS[s.source] } : { icon: <CalendarBlank />, text: `آخر تحديث ${fmtDayFull(s.updated ?? "")}` },
  ];
  const place = (s: Stat) => (!s.on ? "مخفي" : s.id === top ? "الكبير" : "صغير");
  return (
    <>
      <CollectionRoom<Stat>
        navPath={STATS_PATH}
        title={ACHIEVEMENTS_ROOM.title}
        action={create}
        noun={["إحصائية واحدة", "إحصائيتان", "إحصائيات", "إحصائية"]}
        items={items}
        positions={[
          { key: "on", label: "في الرئيسية", match: (s) => s.on, empty: "لا إحصائيات في الرئيسية", canCreate: true },
          { key: "off", label: "مخفية", match: (s) => !s.on, empty: "لا إحصائيات مخفية" },
        ]}
        searchPlaceholder="ابحث باسم الإحصائية…"
        matchSearch={(s, q) => matchesSearch(q, s.label)}
        listOnly
        idOf={(s) => s.id}
        table={{
          head: "الإحصائية",
          stub: { key: "img", label: "الصورة", icon: <ImageIcon /> },
          columns: [{ key: "n", label: "الرقم", icon: <Hash />, text: true }, { key: "place", label: "الطابع", icon: <StampIcon />, text: true }],
        }}
        emptyAll={{ title: "لا إحصائيات بعد", desc: "أضف أول إحصائية لتظهر في الرئيسية." }}
        createAction={<AdButton variant="fill" icon={<Plus />} href={create.href}>{create.label}</AdButton>}
        renderCard={(s) => <AdCard key={s.id} seed={s.id} cover={s.image} chips={<Keeper s={s} />} title={s.label} href={href(s)} meta={info(s)} figures={[{ value: shownText(s), label: "الرقم", icon: <Hash /> }]} foot={acts(s)} />}
        renderRow={(s) => (
          <AdRow key={s.id} badge={<Keeper s={s} />} title={s.label} href={href(s)} stub={{ cover: s.image, seed: s.id }} sub={info(s)}
            cells={[{ label: "الرقم", value: shownText(s), text: true }, { label: "الطابع", value: place(s), text: true }]} acts={acts(s, true)} />
        )}
      />
      <AdConfirm open={kill !== null} onClose={() => setKill(null)} tone="danger" icon={<Trash />} title="حذف الإحصائية؟"
        text={kill ? `ستُحذف «${kill.label}» نهائيًا. إن أردت أن تغيب عن الرئيسية وحدها فاخترْ «إخفاء».` : undefined} confirmLabel="حذف" loading={pending}
        onConfirm={() => { if (!kill) return; start(async () => {
          const r = await deleteStat(kill.id);
          if (r.ok) { toast.success(r.message); setKill(null); router.refresh(); } else toast.error(r.message);
        }); }} />
    </>
  );
}
