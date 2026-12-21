"use client";

/**
 * غرفةُ «إدارتي» على قالب «قائمة السجلّات» (٢٠٢٦-١١-٠٣)، وأُعيد تنظيمُها (محمد ٢٠٢٦-١٢-٢١): كانت كروتَ أعضاء الإدارة ثمّ جدولَ
 * توزيع الإشراف تحتها، قائمتين تصفان العلاقةَ نفسَها من جهتين، والعملُ في الثانية وحدها. فصارت **قائمةً واحدةً باللجان**: كلُّ لجنةٍ
 * بمشرفها أو «بلا مشرف بعد»، والإسنادُ والاستبدالُ والسحبُ في سطرها؛ و**الفريقُ صفٌّ فوقها** (`AdSeats`) بحِمل كلٍّ وإخراجه، والضمُّ
 * («تعيين …») والتكليفُ من اللوح. والتنفيذيّةُ لا لجانَ تحت إشرافها، فسجلُّها أعضاؤها كما كان. والإداراتُ التي يبلغها الداخلُ مواضعُ
 * الغرفة: القائدُ يبلغ إدارتَه وحدها فلا مبدّل، والرئيسان يبلغان الإدارات فيختاران. **والحارسُ في القاعدة لا هنا** (`can_assign_role`):
 * هذا إخفاءٌ لِما لا يُستطاع لا حراسة.
 */
import type { RoomView } from "../view";
import { UNIT_ROOM } from "./unit.meta";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { matchesSearch } from "@adeeb/design-system";
import { Buildings, CalendarX, UserCircle, UserPlus, UserSwitch } from "@phosphor-icons/react";
import { ArrowsClockwise, SignOut, Trash } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { ICONS } from "@/app/dashboard/_shell/icons";
import {
  assignActing, assignPosition, assignSupervision, endActing, loadActingCandidates, removePosition, revokeSupervision, type ActingCandidate,
} from "@/app/dashboard/members/structure/actions";
import type { Position as Seat } from "@/app/dashboard/members/structure/model";
import { ActingModal, type ActingValues } from "@/app/dashboard/members/assignments/ActingModal";
import type { MemberOption } from "@/app/dashboard/members/assignments/AssignmentModal";
import { SupervisionModal, type SupState } from "@/app/dashboard/unit/SupervisionModal";
import type { Target, Unit, UnitMember } from "@/app/dashboard/unit/model";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { AdActs, AdBadge, AdButton, AdCard, AdConfirm, AdEmpty, AdRoom, AdRow, AdSeats, RoomPlate, type AdFace, type AdMeta, type AdSeat } from "../primitives";
import { CollectionRoom, type Position } from "../collection";
import { roomIconKey, useRoomCrumb } from "../crumb";
import { fmtDayFull } from "../format";

const AR_MEMBER: ArForms = ["عضوٌ واحد", "عضوان", "أعضاء", "عضوًا"];
const AR_COMMITTEE: ArForms = ["لجنةٌ واحدة", "لجنتان", "لجان", "لجنةً"];

/** إدارةٌ يبلغها الداخل: هي، ومقاعدُ إشرافها (إن كانت تُشرف)، وأعضاؤها — كما تبنيها الصفحةُ من `dashboard/unit/model.ts`. */
export type UnitData = { unit: Unit; seats: Seat[]; roster: UnitMember[] };
/** عضوٌ بإدارته: قد يكون العضوُ في إدارتين، فمعرّفُه الإدارةُ والشخصُ معًا. */
type Item = UnitMember & { unitId: number; key: string };
/**
 * **سجلُّ الغرفة** (محمد ٢٠٢٦-١٢-٢١: «هناك كرتٌ وجدول، ولا يُعرف أيَّهما يتعامل معه قائدُ الإدارة»): في الإدارة التي تُشرف **السجلُّ
 * لجنةٌ** بمقعد إشرافها، والفريقُ صفٌّ فوقها. وفي التنفيذيّة (لا لجانَ تحت إشرافها) السجلُّ عضوٌ كما كان.
 */
type Row = { kind: "seat"; unitId: number; key: string; seat: Seat } | ({ kind: "member" } & Item);
type Person = Pick<UnitMember, "userId" | "name" | "avatar" | "gender">;

/** التكليفُ في الإدارة للتنفيذيّة وحدها: لا يُكلَّف أحدٌ عضوًا في الموارد ولا الضمان (جهتا رقابة، قرار محمد). والقاعدةُ تقول الحكم (`NOT_ACTABLE`). */
const actableOf = (u: Unit) => !["hr_admin_member", "qa_admin_member"].includes(u.memberRoleName);
/** حِملُ الإشراف كما كان تحت الاسم: «بلا لجان»، «لجنةٌ واحدة»، «لجنتان»، «3 لجان». */
const loadText = (n: number) => (n === 0 ? "بلا لجان" : arCount(n, AR_COMMITTEE));
/** آخرُ يوم التكليف (`date` بلا وقت) بسنته — ظهرَه بساعة النادي، فلا ينقلب يومًا بين الخادم والمتصفّح. */
const dayOnly = (d: string) => fmtDayFull(`${d.slice(0, 10)}T12:00:00+03:00`);

/** `serverNow` يمرّره كلُّ مسارٍ على القالب؛ ولا وقتَ نسبيًّا يُعرض هنا فلا يُقرأ. */
export function UnitRoom({ units, members, initial, view }: {
  units: UnitData[];
  /** بِركةُ الضمّ: أعضاءُ النادي الذين يجوز للداخل إسنادُهم (`assignable_members`). */
  members: MemberOption[];
  /** الإدارةُ التي تُفتح عليها الغرفة: ما طلبه الرابط (`?u=`) إن كان في المدى، وإلّا مقعدُ الداخل، وإلّا أوّلُ ما يبلغ. */
  initial: number | null;
  serverNow: number;
  view?: RoomView;
}) {
  if (units.length === 0) return <NoUnitRoom />;
  return <UnitList units={units} members={members} initial={initial ?? units[0].unit.id} view={view} />;
}

function UnitList({ units, members, initial, view }: { units: UnitData[]; members: MemberOption[]; initial: number; view?: RoomView }) {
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

  // الفارغُ أوّلًا: عملُ القائد اليوميّ أن تجد كلُّ لجنةٍ مشرفَها، فما ينقص يُرى قبل ما اكتمل (والترتيبُ ثابتٌ فيما سواه)
  const items = useMemo<Row[]>(
    () => units.flatMap(({ unit, roster, seats }) => (unit.supervises
      ? [...seats].sort((a, b) => Number(a.holders.length > 0) - Number(b.holders.length > 0))
        .map((seat): Row => ({ kind: "seat", unitId: unit.id, key: `${unit.id}:c${seat.committeeId}`, seat }))
      : roster.map((m): Row => ({ kind: "member", ...m, unitId: unit.id, key: `${unit.id}:${m.userId}` })))),
    [units],
  );
  /** **المواضعُ الإداراتُ** بأعدادها (كان عددُ أعضاء الإدارة كاردَ إحصاءٍ فوق قسمها) — وإدارةٌ واحدةٌ لا مبدّلَ لها. */
  const positions = useMemo<Position<Row>[]>(
    () => units.map(({ unit }) => ({
      key: String(unit.id), label: unit.name, match: (r: Row) => r.unitId === unit.id,
      empty: unit.supervises ? "لا لجنةَ تحت إشراف إدارتك." : "لا عضو في إدارتك بعد.", canCreate: !unit.supervises,
      noun: unit.supervises ? AR_COMMITTEE : AR_MEMBER,
    })),
    [units],
  );

  const open = (s: SupState, unitId: number) => { setPick(""); setModal({ s, unitId }); };
  const recruit = () => open({ kind: "recruit" }, cur.unit.id);

  // إدارةُ النافذة المفتوحة (وإلّا المعروضة) — منها بِركتا الضمّ والتوزيع كما في القديمة
  const target = (modal ? byId.get(modal.unitId) : undefined) ?? cur;
  // أعضاءُ الإدارة: بِركةُ التوزيع (لا يُوزَّع إلّا من ضُمّ)
  const unitMembers = useMemo<MemberOption[]>(
    () => target.roster.map((s) => ({ id: s.userId, name: s.name, avatar: s.avatar, gender: s.gender })),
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
  const openSeat = (p: Seat, u: Unit) => open({ kind: "seat", committee: seatOf(p), holder: seatHolder(p) }, u.id);
  const openSeatRemove = (p: Seat, u: Unit) => {
    const h = seatHolder(p);
    if (h) open({ kind: "remove", member: h, committee: seatOf(p) }, u.id);
  };

  // المكلَّفُ لا يُخرَج من الإدارة، بل يُنهى تكليفُه (فيعود أصيلُه المجمَّد إن كان)
  const openExpel = (m: Item) => (m.acting ? setEndFor(m) : open({ kind: "expel", member: m, count: m.committees.length }, m.unitId));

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
    if (s.kind === "remove") {
      start(async () => done(await revokeSupervision({ userId: s.member.userId, committeeId: s.committee.id, unitId: u.id })));
      return;
    }
    if (!pick) return;
    if (s.kind === "recruit") {
      start(async () => done(await assignPosition({ userId: pick, roleName: u.memberRoleName, committeeId: u.id })));
      return;
    }
    // والباقي مقعد: اللجنةُ معلومةٌ ويُختار مشرفُها، والاستبدالُ يُعلَن حين يكون مشغولًا (تُصدّقه القاعدة بـ`OCCUPIED`)
    start(async () => done(await assignSupervision({ userId: pick, committeeId: s.committee.id, unitId: u.id, replace: s.holder !== null })));
  };

  const face = (m: Item) => ({ src: m.avatar, gender: m.gender, name: m.name });
  /**
   * **لا شارةَ مقعدٍ على كلّ كرت**: المقعدُ واحدٌ للجميع («مشرف الموارد البشرية») يقوله عنوانُ الغرفة وموضعُها، فتكرارُه على كلّ
   * كرتٍ معلومةٌ مكرّرة (قاعدة «الرقمُ الذي يكرّر جملةً بجانبه يُحذف»). والذي يميّز صاحبَه وحدَه «تكليفًا».
   */
  const where = (m: Item) => (m.acting ? <AdBadge>تكليفًا</AdBadge> : null);
  /** **الكرتُ والسطرُ مصدرُهما واحد**: آخرُ يوم التكليف سطرًا (كان «تكليفًا حتى …» تحت الاسم، و«تكليفًا» صارت في الشارة). */
  const info = (m: Item): AdMeta[] => (m.acting?.until ? [{ icon: <CalendarX />, text: `التكليف حتى ${dayOnly(m.acting.until)}` }] : []);
  /**
   * **فعلٌ واحدٌ لكلّ عضو**: الإخراجُ من الإدارة (بنافذته في `SupervisionModal`)، وللمكلَّف إنهاءُ تكليفه (بتأكيده). وهو هدّامٌ فلا
   * يكون أساسيًّا: يُرسم كما يرسم `AdActs` الفعلَ الخطِرَ الوحيد — صندوقًا بختمه الأحمر.
   */
  const acts = (m: Item) =>
    m.acting ? (
      <AdButton variant="danger" size="sm" icon={<CalendarX />} onClick={() => setEndFor(m)}>إنهاء التكليف</AdButton>
    ) : (
      <AdButton variant="danger" size="sm" icon={<SignOut />} onClick={() => openExpel(m)}>إخراج</AdButton>
    );

  /**
   * **اللجنةُ سجلٌّ: اسمُها عنوانُه، ووجهُ مشرفها كعبُه** (أو مكانُه فارغًا)، ومشرفُها سطرٌ تحت اسمها في الكرت وعمودٌ في الجدول.
   * والأفعالُ ظاهرةٌ لا قائمةَ ⋮ («الأزرار كلّها ظاهرة»): «استبدال» و«سحب الإشراف» للمشغولة، و«إسناد» للفارغة.
   */
  const seatFace = (p: Seat): AdFace => {
    const h = seatHolder(p);
    return h ? { name: h.name, src: h.avatar, gender: h.gender } : { name: "", vacant: true };
  };
  const supervisor = (p: Seat): AdMeta => {
    const h = seatHolder(p);
    return h ? { icon: <UserCircle />, text: h.name } : { icon: <UserCircle />, text: "بلا مشرف بعد", tone: "warn" };
  };
  const seatActs = (p: Seat, inRow?: boolean) => {
    const u = cur.unit;
    return seatHolder(p) ? (
      <AdActs inRow={inRow} primary={{ label: "استبدال", icon: <ArrowsClockwise />, onClick: () => openSeat(p, u) }}
        ops={[{ key: "rm", label: "سحب الإشراف", icon: <Trash />, danger: true, onClick: () => openSeatRemove(p, u) }]} />
    ) : (
      <AdActs inRow={inRow} primary={{ label: "إسناد", icon: <UserPlus />, onClick: () => openSeat(p, u) }} ops={[]} />
    );
  };

  /**
   * **فريقُ الإدارة صفٌّ فوق لجانها** (صفُّ القيادة `AdSeats`، كما في «أعضاء أدِيب»): كلُّ عضوٍ كرتٌ واقفٌ بمقعده، وتحت اسمه حِملُه
   * من اللجان («لجنتان»، «بلا لجان» تنبيهًا لمن ضُمّ ولم يُوزَّع)، وفي قاعه «إخراج». والضمُّ زرُّ اللوح.
   */
  const team = cur.unit.supervises ? (
    <AdSeats
      label={`فريق ${cur.unit.name}`}
      seats={cur.roster.map((m): AdSeat => {
        const it: Item = { ...m, unitId: cur.unit.id, key: `${cur.unit.id}:${m.userId}` };
        return {
          // لا مسمّى على كلّ كرت: المقعدُ واحدٌ للفريق كلّه («مشرف الموارد البشرية»)، يقوله عنوانُ الصفّ وزرُّ اللوح
          title: "",
          person: { name: m.name, src: m.avatar, gender: m.gender },
          meta: [
            { icon: <Buildings />, text: loadText(m.committees.length), tone: m.committees.length ? undefined : "warn" },
            ...info(it),
          ],
          foot: acts(it),
        };
      })}
      gaps={cur.roster.length ? null : `لا أحد في الفريق بعد. ابدأ بـ«تعيين ${cur.unit.memberRoleAr}»، ثمّ أسند إليه اللجان.`}
    />
  ) : undefined;

  const create = <AdButton variant="fill" icon={<UserPlus />} onClick={recruit}>{`تعيين ${cur.unit.memberRoleAr}`}</AdButton>;

  return (
    <>
      <CollectionRoom<Row>
        navPath={UNIT_ROOM.navPath}
        // العنوانُ اسمُ الإدارة المعروضة — فيعرف الداخلُ أيَّها يدير بلا سطرٍ يشرح (كما كان رأسُها)
        title={cur.unit.name}
        // مسمّى المقعد من الكتالوج: «مشرف الموارد البشرية»، «عضو تنفيذي» (توحيد المسمّيات 2026-11-23)
        action={{ label: `تعيين ${cur.unit.memberRoleAr}`, icon: <UserPlus />, onClick: recruit }}
        // كان زرًّا هادئًا بجانب الضمّ في رأس قسم الأعضاء؛ واللوحُ يحمل فعلًا ثانيًا هادئًا بجانب الأساسيّ
        extra={actableOf(cur.unit) ? { label: "تكليف", icon: <UserSwitch />, onClick: () => openActing(cur.unit) } : undefined}
        noun={AR_MEMBER}
        items={items}
        positions={positions}
        defaultPosition={fallback}
        searchPlaceholder={cur.unit.supervises ? "ابحث باللجنة أو المشرف…" : "ابحث بالاسم…"}
        matchSearch={(r, q) => (r.kind === "seat" ? matchesSearch(q, r.seat.scope, seatHolder(r.seat)?.name ?? "") : matchesSearch(q, r.name))}
        viewKey={UNIT_ROOM.viewKey}
        initialView={view}
        idOf={(r) => r.key}
        notice={team}
        // **الفريقُ كروتٌ والّلجانُ سطور**: لو كانت اللجانُ كروتًا لصارت الصفحةُ شبكتين متشابهتين كما كانت، فالفرقُ بين «من» و«ماذا» يُرى
        listOnly={cur.unit.supervises}
        table={cur.unit.supervises ? {
          head: "اللجنة",
          headSortBy: (r) => (r.kind === "seat" ? r.seat.scope : r.name),
          stub: { key: "face", label: "", icon: <UserCircle /> },
          columns: [{ key: "sup", label: "المشرف", icon: <UserCircle />, text: true, sortBy: (r) => (r.kind === "seat" ? seatHolder(r.seat)?.name ?? "" : "") }],
        } : {
          head: "العضو",
          headSortBy: (r) => (r.kind === "member" ? r.name : ""),
          stub: { key: "face", label: "", icon: <UserCircle /> },
          columns: [],
        }}
        emptyAll={{ title: "لا عضو في إدارتك بعد", desc: "ابدأ بتعيين عضوٍ إداريٍّ في الإدارة." }}
        createAction={create}
        renderCard={(r) => (r.kind === "seat" ? (
          <AdCard key={r.key} seed={r.key} face={seatFace(r.seat)} title={r.seat.scope} meta={[supervisor(r.seat)]} foot={seatActs(r.seat)} />
        ) : (
          <AdCard key={r.key} seed={r.key} face={face(r)} chips={where(r)} title={r.name} meta={info(r)} figures={[]} foot={acts(r)} />
        ))}
        renderRow={(r) => (r.kind === "seat" ? (
          <AdRow
            key={r.key}
            face={seatFace(r.seat)}
            title={r.seat.scope}
            cells={[{ label: "المشرف", value: supervisor(r.seat).text, text: true, tone: seatHolder(r.seat) ? undefined : "warn" }]}
            acts={seatActs(r.seat, true)}
          />
        ) : (
          <AdRow key={r.key} face={face(r)} title={r.name} badge={where(r)} sub={info(r)} cells={[]} acts={acts(r)} />
        ))}
      />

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
