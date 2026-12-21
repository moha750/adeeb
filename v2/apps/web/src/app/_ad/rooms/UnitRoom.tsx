"use client";

/**
 * غرفةُ «إدارتي» (للقائد) و«الإدارات» (للرئيسين، بمبدّلٍ بينها): صفحةٌ واحدة يتغيّر اسمُها بمن يدخلها.
 * أُعيد بناؤها من القطع المعتمدة وحدها (محمد ٢٠٢٦-١٢-٢١): **المهمّةُ أوّلًا** قسمٌ مختومٌ بالكهرمانيّ («5 لجان تنتظر مشرفًا»)
 * وفي كلّ سطرٍ «إسناد»، ثمّ **الفريقُ** سطورًا: الوجه، والاسم، وتحته لجانُه بأسمائها. والنقلُ والإخراجُ وإنهاءُ التكليف في
 * **نافذة الشخص**، فلا أحمرَ على الصفحة. وعددُ المبدّل ما ينتظر لا حجمُ الفريق. (جُرّبت قبلها لوحةُ أعمدةٍ بالسحب فرُفضت:
 * قطعةٌ ليست في الهويّة أُضيفت بلا عرض، وأعمدتُها مختلفةُ الطول، وفيها ثلاثةُ ألوانٍ مشبعة.)
 * **والحارسُ في القاعدة لا هنا** (`can_assign_role`): هذا إخفاءٌ لِما لا يُستطاع لا حراسة.
 */
import type { RoomView } from "../view";
import { UNIT_ROOM } from "./unit.meta";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowsLeftRight, Buildings, CalendarX, UserPlus, UserSwitch, UsersThree } from "@phosphor-icons/react";
import { CaretLeft, SignOut } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { ICONS } from "@/app/dashboard/_shell/icons";
import {
  assignActing, assignPosition, assignSupervision, endActing, loadActingCandidates, removePosition, revokeSupervision, type ActingCandidate,
} from "@/app/dashboard/members/structure/actions";
import type { Position as Seat } from "@/app/dashboard/members/structure/model";
import { ActingModal, type ActingValues } from "@/app/dashboard/members/assignments/ActingModal";
import type { MemberOption } from "@/app/dashboard/members/assignments/AssignmentModal";
import { SupervisionModal, type SupState } from "@/app/dashboard/unit/SupervisionModal";
import { committeesAfterAla, NONE, type Target, type Unit, type UnitMember } from "@/app/dashboard/unit/model";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { rankFor } from "@/lib/positionLabel";
import { AdButton, AdConfirm, AdEmpty, AdNote, AdRoom, AdSwitch, RoomPlate } from "../primitives";
import { AdCols, AdLine, AdLineVoid, AdSection } from "../account";
import { Face } from "@/app/structure/TreeMix";
import { Button, Modal } from "@adeeb/design-system";
import { roomIconKey, useRoomCrumb } from "../crumb";
import { fmtDayFull } from "../format";

const AR_COMMITTEE: ArForms = ["لجنةٌ واحدة", "لجنتان", "لجان", "لجنةً"];
const AR_PERSON: ArForms = ["شخصٌ واحد", "شخصان", "أشخاص", "شخصًا"];


/** إدارةٌ يبلغها الداخل: هي، ومقاعدُ إشرافها (إن كانت تُشرف)، وأعضاؤها — كما تبنيها الصفحةُ من `dashboard/unit/model.ts`. */
export type UnitData = { unit: Unit; seats: Seat[]; roster: UnitMember[] };
/** عضوٌ بإدارته: قد يكون العضوُ في إدارتين، فمعرّفُه الإدارةُ والشخصُ معًا. */
type Item = UnitMember & { unitId: number };
type Person = Pick<UnitMember, "userId" | "name" | "avatar" | "gender">;
/** من تُفتح نافذتُه: عضوٌ في الفريق، أو مشرفٌ بقي إشرافُه وهو خارجه (`outside`، بلا إخراج) */
type Who = Item & { outside: boolean };

/** التكليفُ في الإدارة للتنفيذيّة وحدها: لا يُكلَّف أحدٌ عضوًا في الموارد ولا الضمان (جهتا رقابة، قرار محمد). والقاعدةُ تقول الحكم (`NOT_ACTABLE`). */
const actableOf = (u: Unit) => !["hr_admin_member", "qa_admin_member"].includes(u.memberRoleName);
/** حِملُ الإشراف جملةً (محمد ٢٠٢٦-١٢-٢١): «يشرف على لجنتين» لا «لجنتان» — فيُفهم العددُ إشرافًا لا انتماءً */
const superviseText = (n: number, gender?: string | null) =>
  n === 0 ? (gender === "female" ? "لا تشرف على لجنة بعد" : "لا يشرف على لجنة بعد")
    : `${gender === "female" ? "تشرف" : "يشرف"} على ${committeesAfterAla(n)}`;
/** لجانُ المشرف بأسمائها جملةً: «يشرف على لجنة التصوير»، «على لجنتي التصميم والتسويق»، «على لجان التصميم والتسويق والرواة» */
const superviseNames = (names: string[], gender?: string | null) => {
  const verb = gender === "female" ? "تشرف" : "يشرف";
  if (names.length === 0) return gender === "female" ? "لا تشرف على لجنة بعد" : "لا يشرف على لجنة بعد";
  const bare = names.map((n) => n.replace(/^لجنة\s+/, ""));
  if (names.length === 1) return `${verb} على ${names[0]}`;
  // الواوُ بين كلّ اسمين (محمد ٢٠٢٦-١٢-٢١: الأصحّ لغويًّا)، لا الفاصلةُ ثمّ واوُ الأخير المنقولةُ من الإنجليزيّة
  const list = bare.join(" و");
  return `${verb} على ${names.length === 2 ? "لجنتي" : "لجان"} ${list}`;
};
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
  /** `back`: من فُتحت النافذةُ من نافذته — «تراجع» يعيدها إليه (محمد ٢٠٢٦-١٢-٢١: «يغلق ولا يرجعني للذي قبله») */
  const [modal, setModal] = useState<{ s: SupState; unitId: number; back?: Who } | null>(null);
  const [pick, setPick] = useState("");
  const [actingFor, setActingFor] = useState<Unit | null>(null);
  const [actingPool, setActingPool] = useState<ActingCandidate[] | null>(null);
  const actingAsk = useRef(0);
  const [endFor, setEndFor] = useState<Item | null>(null);
  const [who, setWho] = useState<Who | null>(null);
  /** نافذةُ الشخص عائدةً من نافذةٍ فوقها: الستارُ قائمٌ بلا دخول */
  const [whoBack, setWhoBack] = useState(false);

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

  // نافذةُ الشخص تُغلق حين تصير نافذةُ الإخراج جاهزة، فتحلّ محلَّها بلا فراغ بينهما
  const closeWho = useCallback(() => setWho(null), []);
  const open = (s: SupState, unitId: number, back?: Who) => { setPick(""); setModal({ s, unitId, back }); };
  const recruit = () => open({ kind: "recruit" }, cur.unit.id);

  // إدارةُ النافذة المفتوحة (وإلّا المعروضة) — منها بِركتا الضمّ والتوزيع كما في القديمة
  const target = (modal ? byId.get(modal.unitId) : undefined) ?? cur;
  // أعضاءُ الإدارة: بِركةُ التوزيع (لا يُوزَّع إلّا من ضُمّ)
  const unitMembers = useMemo<MemberOption[]>(
    // وحِملُ كلٍّ تلميحٌ بجانب اسمه («لجنتان»)، فيُختار من يتّسع
    () => target.roster.map((s) => ({ id: s.userId, name: s.name, avatar: s.avatar, gender: s.gender, held: superviseText(s.committees.length, s.gender) })),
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
  // الإخراجُ للأصيل وحده؛ والمكلَّفُ يُنهى تكليفُه من نافذته (فيعود أصيلُه المجمَّد إن كان)
  const openExpel = (m: Item, back?: Who) => open({ kind: "expel", member: m, count: m.committees.length }, m.unitId, back);

  // إرسالٌ واحدٌ يخدم الأفعالَ الأربعة كما في القديمة: الانتماءُ إلى `assign/removePosition`، والإشرافُ إلى `assign/revokeSupervision`
  // `toCommittee`: في الإخراج، اللجنةُ التي يرجع إليها إن اختيرت غيرُ سابقته (النافذةُ تسأل القاعدة، محمد ٢٠٢٦-١٢-٠٧)
  const submit = (toCommittee?: number | null) => {
    if (!modal) return;
    if (allSet) { toast.error("هذه معاينة، ولا يُحفظ فيها شيء."); return; }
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
   * **النقلُ نافذةُ الإسناد نفسُها**: زرُّ «إسناد» في قسم «تنتظر مشرفًا»، و«نقل» في نافذة الشخص — ومنها «بلا مشرف» سحبٌ للإشراف.
   */
  const moveSeat = (p: Seat) => { const back = who ?? undefined; setWho(null); open({ kind: "seat", committee: seatOf(p), holder: seatHolder(p) }, cur.unit.id, back); };
  /**
   * **معاينةُ «كلّ اللجان لها مشرف»** (`?preview=all-set`، جهازُ التطوير وحده، محمد ٢٠٢٦-١٢-٢١): تُسند اللجانَ الفارغة إلى الفريق
   * بالتناوب في الذاكرة لا في القاعدة، والصفحةُ موسومة، والحفظُ موقوف. تُحذف بعد الاعتماد.
   */
  const allSet = process.env.NODE_ENV !== "production" && sp.get("preview") === "all-set" && cur.roster.length > 0;
  /** **معاينةُ «إدارتي»** (`?preview=leader`، جهازُ التطوير وحده): ما يراه قائدُ الإدارة — إدارتُه وحدها بلا مبدّل. تُحذف بعد الاعتماد. */
  const asLeader = process.env.NODE_ENV !== "production" && sp.get("preview") === "leader";
  const seats: Seat[] = allSet
    ? cur.seats.map((p, i) => (p.holders[0] ? p : { ...p, holders: [{ ...cur.roster[i % cur.roster.length] } as unknown as Seat["holders"][number]] }))
    : cur.seats;
  const vacant = seats.filter((p) => !seatHolder(p));
  const seatsOf = (userId: string) => seats.filter((p) => seatHolder(p)?.userId === userId);
  // مشرفٌ ليس في الفريق (إشرافٌ بقي بعد انتهاء منصبه، أو أصيلٌ مجمَّدٌ في تكليف): سطرُه في الفريق بلا إخراج، فلا تغيب لجنتُه
  const inTeam = new Set(cur.roster.map((m) => m.userId));
  const outsiders = [...new Map(seats.map(seatHolder).filter((h): h is Person => h !== null && !inTeam.has(h.userId))
    .map((h) => [h.userId, h])).values()];
  const people: Who[] = [
    ...cur.roster.map((m): Who => ({ ...m, unitId: cur.unit.id, outside: false })),
    ...outsiders.map((h): Who => ({ ...h, committees: [], acting: null, unitId: cur.unit.id, outside: true })),
  ];
  /** سطرُ الشخص تحت اسمه: لجانُه بأسمائها (الإشراف)، أو تكليفُه، أو أنّه خارج الفريق */
  const whoSub = (w: Who) => {
    const parts: string[] = [];
    if (w.outside) parts.push(w.gender === "female" ? "ليست في الفريق" : "ليس في الفريق");
    if (cur.unit.supervises) {
      const mine = seatsOf(w.userId);
      parts.push(superviseNames(mine.map((p) => p.scope), w.gender));
    }
    const note = actingNote(w);
    if (note) parts.push(note);
    return parts.join("، ");
  };
  const whoWarn = (w: Who) => w.outside || (cur.unit.supervises && seatsOf(w.userId).length === 0);
  const face = (w: Person) => <Face p={{ id: w.userId, name: w.name, avatar: w.avatar, gender: w.gender, slug: null, acting: false }} size="xs" />;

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
  // عددُ المبدّل ما ينتظر: لجانٌ بلا مشرف (لا حجمُ الفريق، فلم يكن يُفهم). والتنفيذيّةُ لا تنتظر شيئًا فلا عدد
  const waiting = (d: UnitData) => (d.unit.supervises && !(allSet && d === cur) ? d.seats.filter((p) => !p.holders[0]).length : 0);

  return (
    <>
      <AdRoom label={cur.unit.name}>
        <div className="ad-room-head">
          <RoomPlate
            // العنوانُ اسمُ الإدارة المعروضة — فيعرف الداخلُ أيَّها يدير بلا سطرٍ يشرح
            title={cur.unit.name}
            crumb={crumb}
          />
          {units.length > 1 && !asLeader ? (
            <AdSwitch label="الإدارات" positions={units.map((d) => ({ key: String(d.unit.id), label: d.unit.name, count: waiting(d) || undefined }))}
              position={String(cur.unit.id)} onPosition={choose} />
          ) : null}
          {asLeader ? <AdNote tone="info" title="معاينة: «إدارتي» كما يراها قائد الإدارة">إدارتُه وحدها بلا مبدّل، واسمُها في القائمة الجانبيّة «إدارتي».</AdNote> : null}
          {allSet ? <AdNote tone="info" title="معاينة: كلّ اللجان لها مشرف" >أُسندت اللجانُ الفارغة إلى الفريق هنا وحده، على جهاز التطوير، ولا يُحفظ شيء.</AdNote> : null}
        </div>

        <AdCols>
          {/* المهمّةُ أوّلًا: ما ينقص الإدارةَ قسمٌ مختومٌ بالكهرمانيّ، وكلُّ لجنةٍ سطرُها وفعلُها (محمد ٢٠٢٦-١٢-٢١) */}
          {cur.unit.supervises && vacant.length ? (
            <AdSection icon={<Buildings />} stamp="warn" title={`${arCount(vacant.length, AR_COMMITTEE)} ${vacant.length === 2 ? "تنتظران" : "تنتظر"} مشرفًا`}>
              {vacant.map((p) => (
                <AdLine key={p.key} icon={<Buildings />} v={p.scope} onClick={() => moveSeat(p)}
                  act={{ icon: <UserPlus />, text: "إسناد", label: `إسناد ${p.scope}` }} />
              ))}
            </AdSection>
          ) : cur.unit.supervises && seats.length ? (
            <AdNote tone="ok" icon={<Buildings />} title="كلّ اللجان لها مشرف" />
          ) : null}

          {people.length ? (
            // التعيينُ فعلُ الفريق فهو في رأس قسمه (محمد ٢٠٢٦-١٢-٢١)، ومسمّاه من الكتالوج («مشرف الموارد البشرية»)
            <AdSection icon={<UsersThree />} title="الفريق" sub={arCount(people.length, AR_PERSON)} act={
              <>
                {actableOf(cur.unit) ? <AdButton size="sm" icon={<UserSwitch />} onClick={() => openActing(cur.unit)}>تكليف</AdButton> : null}
                <AdButton size="sm" icon={<UserPlus />} onClick={recruit}>{`تعيين ${cur.unit.memberRoleAr}`}</AdButton>
              </>
            }>
              {people.map((w) => (
                <AdLine key={w.userId} icon={face(w)} v={w.name} sub={whoSub(w)} tone={whoWarn(w) ? "warn" : undefined} toneAt="sub"
                  onClick={() => { setWhoBack(false); setWho(w); }} act={{ icon: <CaretLeft />, text: "تفاصيل", label: `تفاصيل ${w.name}`, end: true }} />
              ))}
            </AdSection>
          ) : (
            <AdEmpty icon={RoomIcon ? <RoomIcon /> : undefined} title="لا أحد في الإدارة بعد" desc={`ابدأ بـ«تعيين ${cur.unit.memberRoleAr}».`}
              action={<AdButton variant="fill" icon={<UserPlus />} onClick={recruit}>{`تعيين ${cur.unit.memberRoleAr}`}</AdButton>} />
          )}
        </AdCols>
      </AdRoom>

      {/* نافذةُ الشخص: لجانُه بنقلها، ثمّ خروجُه في منطقة الخطر — فلا أحمرَ على الصفحة (محمد ٢٠٢٦-١٢-٢١) */}
      {who ? (
        <Modal open swap={whoBack} onClose={() => setWho(null)} size="sm" title={who.name} description={who.outside ? `${who.gender === "female" ? "ليست في" : "ليس في"} ${cur.unit.name}` : rankFor(cur.unit.memberRoleAr, who.gender)} className="ad-evd"
          // الخروجُ فعلُ الذيل لا قسمٌ في الجسم (النافذةُ هي الحاوية): صندوقٌ بختمه الأحمر فعلًا بين فعلين، و«إغلاق» بجانبه.
          // وللمكلَّف «إنهاء التكليف» تحذيرًا لا خطرًا (يعود الأصيل). ومن ليس في الفريق لا يُخرَج منه.
          footer={
            <>
              {who.outside ? null : who.acting ? (
                <Button variant="ghost-warning" size="md" onClick={() => { const w = who; setWho(null); setEndFor(w); }}><CalendarX aria-hidden />إنهاء التكليف</Button>
              ) : (
                // يدور الزرُّ حتى تجهز نافذةُ الإخراج (نحو ثانية)، فلا تبدو النقرةُ ضائعة
                <AdButton variant="danger" icon={<SignOut />} busy={modal?.s.kind === "expel"} onClick={() => openExpel(who, who)}>إخراج من الإدارة</AdButton>
              )}
              <Button variant="ghost" size="md" onClick={() => setWho(null)}>إغلاق</Button>
            </>
          }>
          {cur.unit.supervises ? (
            <AdSection icon={<Buildings />} title={who.gender === "female" ? "تشرف على" : "يشرف على"}>
              {seatsOf(who.userId).length ? seatsOf(who.userId).map((p) => (
                <AdLine key={p.key} icon={<Buildings />} v={p.scope} onClick={() => moveSeat(p)}
                  act={{ icon: <ArrowsLeftRight />, text: "نقل", label: `نقل ${p.scope}` }} />
              )) : (
                <AdLineVoid icon={<Buildings />} text="بلا لجان" />
              )}
            </AdSection>
          ) : null}
        </Modal>
      ) : null}

      {/* الضمُّ والإخراجُ والإسنادُ والسحب — نافذةُ الغرفة القديمة كما هي */}
      <SupervisionModal
        state={modal?.s ?? null}
        swap={!!modal?.back}
        onReady={closeWho}
        unit={target.unit}
        candidates={candidates}
        unitMembers={unitMembers}
        pick={pick}
        onPick={setPick}
        busy={busy}
        onClose={() => { const b = modal?.back; setModal(null); if (b) { setWhoBack(true); setWho(b); } }}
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
