"use client";

/**
 * غرفةُ «إدارتي» (للقائد) و«الإدارات» (للرئيسين، بمبدّلٍ بينها): صفحةٌ واحدة يتغيّر اسمُها بمن يدخلها.
 * أُعيد بناؤها من جديد (محمد ٢٠٢٦-١٢-٢١) لأنّ القائد الذي يدخلها أوّلَ مرّة لم يكن يعرف أين يعمل: كروتٌ للفريق
 * ثمّ جدولٌ للإشراف، يصفان العلاقةَ نفسَها من جهتين. فصارت **لوحةَ توزيع** (`AdBoard`): عمودٌ لكلّ عضوٍ في الفريق
 * تحته لجانُه، وأوّلُها عمودُ «بلا مشرف» بما ينقص. فالتوزيعُ نقلُ لجنةٍ بين عمودين، سحبًا أو بزرّ «نقل»/«إسناد»،
 * وكلاهما يفتح النافذةَ نفسها للتأكيد. والتنفيذيّةُ لا لجانَ تحت إشرافها، فتُعرض فريقًا (`AdTeam`).
 * **والحارسُ في القاعدة لا هنا** (`can_assign_role`): هذا إخفاءٌ لِما لا يُستطاع لا حراسة.
 */
import type { RoomView } from "../view";
import { UNIT_ROOM } from "./unit.meta";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowsLeftRight, Buildings, CalendarX, UserPlus, UserSwitch } from "@phosphor-icons/react";
import { SignOut } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { ICONS } from "@/app/dashboard/_shell/icons";
import {
  assignActing, assignPosition, assignSupervision, endActing, loadActingCandidates, removePosition, revokeSupervision, type ActingCandidate,
} from "@/app/dashboard/members/structure/actions";
import type { Position as Seat } from "@/app/dashboard/members/structure/model";
import { ActingModal, type ActingValues } from "@/app/dashboard/members/assignments/ActingModal";
import type { MemberOption } from "@/app/dashboard/members/assignments/AssignmentModal";
import { SupervisionModal, type SupState } from "@/app/dashboard/unit/SupervisionModal";
import { NONE, type Target, type Unit, type UnitMember } from "@/app/dashboard/unit/model";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { AdButton, AdConfirm, AdEmpty, AdRoom, AdSwitch, RoomPlate } from "../primitives";
import { AdBoard, AdTeam, type AdBoardColumn, type AdBoardItem } from "../board";
import { roomIconKey, useRoomCrumb } from "../crumb";
import { fmtDayFull } from "../format";

const AR_COMMITTEE: ArForms = ["لجنةٌ واحدة", "لجنتان", "لجان", "لجنةً"];


/** إدارةٌ يبلغها الداخل: هي، ومقاعدُ إشرافها (إن كانت تُشرف)، وأعضاؤها — كما تبنيها الصفحةُ من `dashboard/unit/model.ts`. */
export type UnitData = { unit: Unit; seats: Seat[]; roster: UnitMember[] };
/** عضوٌ بإدارته: قد يكون العضوُ في إدارتين، فمعرّفُه الإدارةُ والشخصُ معًا. */
type Item = UnitMember & { unitId: number };
type Person = Pick<UnitMember, "userId" | "name" | "avatar" | "gender">;

/** التكليفُ في الإدارة للتنفيذيّة وحدها: لا يُكلَّف أحدٌ عضوًا في الموارد ولا الضمان (جهتا رقابة، قرار محمد). والقاعدةُ تقول الحكم (`NOT_ACTABLE`). */
const actableOf = (u: Unit) => !["hr_admin_member", "qa_admin_member"].includes(u.memberRoleName);
/** حِملُ الإشراف كما كان تحت الاسم: «بلا لجان»، «لجنةٌ واحدة»، «لجنتان»، «3 لجان». */
const loadText = (n: number) => (n === 0 ? "بلا لجان" : arCount(n, AR_COMMITTEE));
/** آخرُ يوم التكليف (`date` بلا وقت) بسنته — ظهرَه بساعة النادي، فلا ينقلب يومًا بين الخادم والمتصفّح. */
const dayOnly = (d: string) => fmtDayFull(`${d.slice(0, 10)}T12:00:00+03:00`);

/** `serverNow` يمرّره كلُّ مسارٍ على القالب؛ ولا وقتَ نسبيًّا يُعرض هنا فلا يُقرأ. */
export function UnitRoom({ units, members, initial }: {
  units: UnitData[];
  /** بِركةُ الضمّ: أعضاءُ النادي الذين يجوز للداخل إسنادُهم (`assignable_members`). */
  members: MemberOption[];
  /** الإدارةُ التي تُفتح عليها الغرفة: ما طلبه الرابط (`?u=`) إن كان في المدى، وإلّا مقعدُ الداخل، وإلّا أوّلُ ما يبلغ. */
  initial: number | null;
  serverNow: number;
  view?: RoomView;
}) {
  if (units.length === 0) return <NoUnitRoom />;
  return <UnitList units={units} members={members} initial={initial ?? units[0].unit.id} />;
}

function UnitList({ units, members, initial }: { units: UnitData[]; members: MemberOption[]; initial: number }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  /** النافذةُ وإدارتُها: الضمُّ والإسنادُ لإدارة اللوح، والإخراجُ لإدارة العضو نفسِه. */
  const [modal, setModal] = useState<{ s: SupState; unitId: number } | null>(null);
  const [pick, setPick] = useState("");
  const [actingFor, setActingFor] = useState<Unit | null>(null);
  const [actingPool, setActingPool] = useState<ActingCandidate[] | null>(null);
  const actingAsk = useRef(0);
  const [endFor, setEndFor] = useState<Item | null>(null);

  /**
   * **الإدارةُ المعروضة موضعُ القالب المختار** — والقالبُ يكتبه في الرابط (`?pos=`، ويحذفه للموضع الأوّل)، فتقرؤه الغرفةُ من هناك
   * بقاعدته نفسِها: رأسُ اللوح وأفعالُه (الضمُّ والتكليف) وقسمُ الإشراف للإدارة المعروضة، كما كانت الصفحةُ تُبنى لإدارةٍ واحدة.
   * (القالبُ لا يُخبر الغرفةَ بموضعها؛ حاجةٌ في التقرير.)
   */
  const sp = useSearchParams();
  const fallback = String(initial);
  const asked = sp.get("pos");
  const cur = units.find((u) => String(u.unit.id) === asked) ?? units.find((u) => String(u.unit.id) === fallback) ?? units[0];
  const byId = useMemo(() => new Map(units.map((u) => [u.unit.id, u])), [units]);

  const open = (s: SupState, unitId: number) => { setPick(""); setModal({ s, unitId }); };
  const recruit = () => open({ kind: "recruit" }, cur.unit.id);

  // إدارةُ النافذة المفتوحة (وإلّا المعروضة) — منها بِركتا الضمّ والتوزيع كما في القديمة
  const target = (modal ? byId.get(modal.unitId) : undefined) ?? cur;
  // أعضاءُ الإدارة: بِركةُ التوزيع (لا يُوزَّع إلّا من ضُمّ)
  const unitMembers = useMemo<MemberOption[]>(
    // وحِملُ كلٍّ تلميحٌ بجانب اسمه («لجنتان»)، فيُختار من يتّسع
    () => target.roster.map((s) => ({ id: s.userId, name: s.name, avatar: s.avatar, gender: s.gender, held: loadText(s.committees.length) })),
    [target],
  );
  // مرشّحو الضمّ = بقيّةُ النادي، مضيَّقةً بشرط المقعد (منصبٌ بعينه، أو العضويّةُ في أدِيب الآن) — بيانٌ من القاعدة لا حُكمٌ مستنسخ
  const candidates = useMemo<MemberOption[]>(() => {
    const u = target.unit;
    const inUnit = new Set(target.roster.map((s) => s.userId));
    return members.filter((m) => !inUnit.has(m.id)
      && (!u.memberPrerequisite || m.heldRole === u.memberPrerequisite)
      && (!u.memberRequiresMembership || m.heldRole != null));
  }, [members, target]);

  const openActing = (u: Unit) => {
    const ask = ++actingAsk.current;
    setActingPool(null);
    setActingFor(u);
    void loadActingCandidates(u.memberRoleName).then((r) => {
      if (ask !== actingAsk.current) return; // فُتحت النافذةُ لإدارةٍ أخرى قبل الردّ
      if (!r.ok) toast.error(r.message ?? "تعذّر جلب المرشّحين.");
      setActingPool(r.members);
    });
  };
  const submitActing = (v: ActingValues) => {
    const u = actingFor;
    if (!u) return;
    start(async () => {
      const r = await assignActing({ userId: v.userId, roleName: u.memberRoleName, committeeId: u.id, until: v.until, freeze: v.freeze, reason: v.reason });
      if (r.ok) { toast.success(r.message); setActingFor(null); router.refresh(); } else toast.error(r.message);
    });
  };
  const submitEnd = () => {
    const rowId = endFor?.acting?.rowId;
    if (!rowId) return;
    start(async () => {
      const r = await endActing({ rowId });
      if (r.ok) { toast.success(r.message); setEndFor(null); router.refresh(); } else toast.error(r.message);
    });
  };

  const seatOf = (p: Seat): Target => ({ id: p.committeeId as number, name: p.scope });
  // مقعدُ الإشراف مفردٌ بحكم فهرس `committee_supervision` (لجنة + إدارة)، فأوّلُ الشاغلين هو كلُّهم
  const seatHolder = (p: Seat): Person | null => {
    const h = p.holders[0];
    return h ? { userId: h.userId, name: h.name, avatar: h.avatar, gender: h.gender } : null;
  };
  // المكلَّفُ لا يُخرَج من الإدارة، بل يُنهى تكليفُه (فيعود أصيلُه المجمَّد إن كان)
  const openExpel = (m: Item) => open({ kind: "expel", member: m, count: m.committees.length }, m.unitId);

  // إرسالٌ واحدٌ يخدم الأفعالَ الأربعة كما في القديمة: الانتماءُ إلى `assign/removePosition`، والإشرافُ إلى `assign/revokeSupervision`
  // `toCommittee`: في الإخراج، اللجنةُ التي يرجع إليها إن اختيرت غيرُ سابقته (النافذةُ تسأل القاعدة، محمد ٢٠٢٦-١٢-٠٧)
  const submit = (toCommittee?: number | null) => {
    if (!modal) return;
    const { s } = modal;
    const u = target.unit;
    const done = (r: { ok: boolean; message: string }) => {
      if (r.ok) { toast.success(r.message); setModal(null); router.refresh(); } else toast.error(r.message);
    };
    if (s.kind === "expel") {
      start(async () => done(await removePosition({ userId: s.member.userId, roleName: u.memberRoleName, committeeId: u.id, toCommittee })));
      return;
    }
    if (!pick) return;
    if (s.kind === "recruit") {
      start(async () => done(await assignPosition({ userId: pick, roleName: u.memberRoleName, committeeId: u.id })));
      return;
    }
    // «بلا مشرف» في نافذة المقعد سحبٌ للإشراف (الإفلاتُ على عموده في اللوحة)
    if (s.kind === "seat" && pick === NONE) {
      const h = s.holder;
      if (h) start(async () => done(await revokeSupervision({ userId: h.userId, committeeId: s.committee.id, unitId: u.id })));
      return;
    }
    // والباقي مقعد: اللجنةُ معلومةٌ ويُختار مشرفُها، والاستبدالُ يُعلَن حين يكون مشغولًا (تُصدّقه القاعدة بـ`OCCUPIED`)
    start(async () => done(await assignSupervision({ userId: pick, committeeId: s.committee.id, unitId: u.id, replace: s.holder !== null })));
  };

  /** **الكرتُ والسطرُ مصدرُهما واحد**: آخرُ يوم التكليف سطرًا (كان «تكليفًا حتى …» تحت الاسم). */
  const actingNote = (m: Item) => (m.acting ? (m.acting.until ? `تكليفًا حتى ${dayOnly(m.acting.until)}` : "تكليفًا") : null);
  /**
   * **فعلُ العضو الواحد**: الإخراجُ من الإدارة (بنافذته في `SupervisionModal`)، وللمكلَّف إنهاءُ تكليفه (بتأكيده). وهو هدّامٌ فيُرسم
   * صندوقًا بختمه الأحمر كما يرسم `AdActs` الفعلَ الخطِرَ الوحيد.
   */
  const acts = (m: Item) =>
    m.acting ? (
      <AdButton variant="danger" size="sm" icon={<CalendarX />} aria-label={`إنهاء تكليف ${m.name}`} onClick={() => setEndFor(m)}>إنهاء التكليف</AdButton>
    ) : (
      <AdButton variant="danger" size="sm" icon={<SignOut />} aria-label={`إخراج ${m.name} من ${cur.unit.name}`} onClick={() => openExpel(m)}>إخراج</AdButton>
    );

  /**
   * **النقلُ نافذةُ الإسناد نفسُها ووجهتُها مختارة**: زرُّ السطر يفتحها فارغةً، والإفلاتُ على عمودٍ يفتحها وقد اختير صاحبُه — أو «بلا مشرف»
   * إن أُفلت عليه، فيصير سحبًا للإشراف. فالسحبُ لا يكتب شيئًا بنفسه.
   */
  const moveSeat = (p: Seat, to: string | null) => {
    open({ kind: "seat", committee: seatOf(p), holder: seatHolder(p) }, cur.unit.id);
    if (to) setPick(to);
  };
  const seatById = new Map(cur.seats.map((p) => [String(p.committeeId), p]));
  const vacant = cur.seats.filter((p) => !seatHolder(p));
  const inTeam = new Set(cur.roster.map((m) => m.userId));
  const outsiders = [...new Map(cur.seats.map(seatHolder).filter((h): h is Person => h !== null && !inTeam.has(h.userId))
    .map((h) => [h.userId, h])).values()];
  const lineOf = (p: Seat, held: boolean): AdBoardItem => ({
    id: String(p.committeeId),
    title: p.scope,
    icon: <Buildings />,
    act: held
      ? { label: "نقل", icon: <ArrowsLeftRight />, onClick: () => moveSeat(p, null) }
      : { label: "إسناد", icon: <UserPlus />, onClick: () => moveSeat(p, null) },
  });
  const columns: AdBoardColumn[] = [
    {
      id: NONE,
      icon: <Buildings />,
      title: "بلا مشرف",
      sub: vacant.length ? arCount(vacant.length, AR_COMMITTEE) : undefined,
      tone: "warn",
      items: vacant.map((p) => lineOf(p, false)),
      empty: "كلّ اللجان لها مشرف.",
    },
    ...cur.roster.map((m): AdBoardColumn => {
      const it: Item = { ...m, unitId: cur.unit.id };
      const mine = cur.seats.filter((p) => seatHolder(p)?.userId === m.userId);
      const note = actingNote(it);
      return {
        id: m.userId,
        face: { name: m.name, src: m.avatar, gender: m.gender },
        title: m.name,
        sub: [loadText(mine.length), note].filter(Boolean).join("، "),
        subTone: mine.length ? undefined : "warn",
        items: mine.map((p) => lineOf(p, true)),
        empty: m.gender === "female" ? "لم تُسنَد إليها لجنة بعد." : "لم تُسنَد إليه لجنة بعد.",
        act: acts(it),
      };
    }),
    // مشرفٌ ليس في الفريق (إشرافٌ بقي بعد انتهاء منصبه، أو أصيلٌ مجمَّدٌ في تكليف): عمودُه بلا فعلِ إخراج،
    // ولجانُه تُنقل أو يُسحب إشرافُها كغيرها — فلا تختفي لجنةٌ من اللوحة لأنّ صاحبَها خرج من القائمة
    ...outsiders.map((h): AdBoardColumn => {
      const mine = cur.seats.filter((p) => seatHolder(p)?.userId === h.userId);
      return {
        id: h.userId,
        face: { name: h.name, src: h.avatar, gender: h.gender },
        title: h.name,
        sub: h.gender === "female" ? "ليست في الفريق" : "ليس في الفريق",
        subTone: "warn",
        items: mine.map((p) => lineOf(p, true)),
        empty: "",
      };
    }),
  ];

  const crumb = useRoomCrumb(UNIT_ROOM.navPath, UNIT_ROOM.title);
  // الإدارةُ المعروضةُ في الرابط (`?pos=`) كما كانت على القالب، فيعيد الرجوعُ إليها
  const choose = (key: string) => {
    const q = new URLSearchParams(sp.toString());
    if (key === fallback) q.delete("pos"); else q.set("pos", key);
    const qs = q.toString();
    router.replace(qs ? `?${qs}` : "?", { scroll: false });
  };
  const roomIcon = roomIconKey(UNIT_ROOM.navPath);
  const RoomIcon = roomIcon ? ICONS[roomIcon] : null;

  return (
    <>
      <AdRoom label={cur.unit.name}>
        <div className="ad-room-head">
          <RoomPlate
            // العنوانُ اسمُ الإدارة المعروضة — فيعرف الداخلُ أيَّها يدير بلا سطرٍ يشرح
            title={cur.unit.name}
            crumb={crumb}
            // مسمّى المقعد من الكتالوج: «مشرف الموارد البشرية»، «عضو تنفيذي» (توحيد المسمّيات 2026-11-23)
            action={{ label: `تعيين ${cur.unit.memberRoleAr}`, icon: <UserPlus />, onClick: recruit }}
            extra={actableOf(cur.unit) ? { label: "تكليف", icon: <UserSwitch />, onClick: () => openActing(cur.unit) } : undefined}
          />
          {/* الإداراتُ مواضعُ الغرفة لمن يبلغ أكثرَ من واحدة (الرئيسان)، وعددُ كلٍّ فريقُها */}
          <AdSwitch label="الإدارات" positions={units.map(({ unit, roster }) => ({ key: String(unit.id), label: unit.name, count: roster.length }))}
            position={String(cur.unit.id)} onPosition={choose} />
        </div>

        {cur.unit.supervises ? (
          <AdBoard label={`توزيع لجان ${cur.unit.name}`} columns={columns}
            onMove={(id, to) => { const p = seatById.get(id); if (p) moveSeat(p, to); }} />
        ) : cur.roster.length ? (
          // التنفيذيّةُ لا لجانَ تحت إشرافها (ذراعُ الرئيس التنفيذيّ لا رقيبٌ على اللجان): فريقُها وحده
          <AdTeam label={`فريق ${cur.unit.name}`} people={cur.roster.map((m) => {
            const it: Item = { ...m, unitId: cur.unit.id };
            return { id: m.userId, face: { name: m.name, src: m.avatar, gender: m.gender }, sub: actingNote(it) ?? undefined, act: acts(it) };
          })} />
        ) : (
          <AdEmpty icon={RoomIcon ? <RoomIcon /> : undefined} title="لا أحد في الإدارة بعد" desc={`ابدأ بـ«تعيين ${cur.unit.memberRoleAr}».`}
            action={<AdButton variant="fill" icon={<UserPlus />} onClick={recruit}>{`تعيين ${cur.unit.memberRoleAr}`}</AdButton>} />
        )}
      </AdRoom>

      {/* الضمُّ والإخراجُ والإسنادُ والسحب — نافذةُ الغرفة القديمة كما هي */}
      <SupervisionModal
        state={modal?.s ?? null}
        unit={target.unit}
        candidates={candidates}
        unitMembers={unitMembers}
        pick={pick}
        onPick={setPick}
        busy={busy}
        onClose={() => setModal(null)}
        onSubmit={submit}
      />

      {/* التكليف — نافذةُ الغرفة القديمة كما هي، للإدارة التنفيذيّة وحدها */}
      <ActingModal
        key={actingFor ? `acting-${actingFor.id}` : "acting-closed"}
        seat={actingFor ? { roleAr: actingFor.memberRoleAr, scope: actingFor.name, owner: null } : null}
        members={actingPool}
        busy={busy}
        onClose={() => setActingFor(null)}
        onSubmit={submitActing}
      />

      <AdConfirm
        open={endFor !== null}
        onClose={() => setEndFor(null)}
        tone="warning"
        icon={<CalendarX />}
        title="إنهاء التكليف؟"
        text={endFor ? `ينتهي تكليف ${endFor.name} الآن.` : undefined}
        confirmLabel="إنهاء التكليف"
        onConfirm={submitEnd}
        loading={busy}
      />
    </>
  );
}

/**
 * **من لا إدارةَ يبلغها** — كانت تنبيهًا تحت الرأس، فصارت «القطعة» برمز الغرفة على هيئة الفراغ الواحدة، بلا أدواتٍ ولا قائمة
 * (لا شيءَ يُبحث فيه).
 */
function NoUnitRoom() {
  const crumb = useRoomCrumb(UNIT_ROOM.navPath, UNIT_ROOM.title);
  const iconKey = roomIconKey(UNIT_ROOM.navPath);
  const RoomIcon = iconKey ? ICONS[iconKey] : null;
  return (
    <AdRoom label={UNIT_ROOM.title}>
      <div className="ad-room-head">
        <RoomPlate title={UNIT_ROOM.title} crumb={crumb} />
      </div>
      <AdEmpty
        icon={RoomIcon ? <RoomIcon /> : undefined}
        title="لا إدارة تبلغها"
        desc="هذه الشاشة لمن يعيّن الأعضاء الإداريّين: يضمّهم إلى إداراتهم ويوزّع إشرافهم على لجان المجلس التشغيليّ. وقائدُ اللجنة غرفتُه «لجنتي»، ومنسّقُ القسم «قسمي»."
      />
    </AdRoom>
  );
}
