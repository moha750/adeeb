"use client";

/**
 * **الصلاحيات بنطاقها** (اعتمده محمد ٢٠٢٦-١٢-٢٨، بعد أن وزّع الخمسين بنفسه) — كانت الغرفةُ تعطي الدورَ كلَّه وتخفي عشرَ صلاحياتٍ مؤثّرة
 * ولا تسجّل من غيّر. فصارت أربعة مواضع:
 * - **حسب الصلاحية**: مجموعاتُها في الجانب، وكلُّ صلاحيةٍ سطرٌ يقول من يحملها، و«تعديل» نافذةٌ يُختار فيها المنصبُ ثمّ نطاقُه.
 * - **حسب المنصب**: البياناتُ نفسُها من الجهة الأخرى، ما يحمله المنصبُ المختار ونطاقُ كلٍّ منها. والسطرُ يفتح النافذةَ نفسَها، فللتغيير بابٌ واحد.
 *   (كانا «الصلاحيات» و«المناصب» فاستعصى عليه التفريقُ بينهما: الاسمُ يقول الآن من أين تنظر، وتحت كلٍّ سؤالُه.)
 * - **السجل**: كلُّ تغييرٍ بمن فعله ومتى.
 * - **المعاينة**: كما كانت (`PermissionsPreview`).
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Alert, Button, Modal } from "@adeeb/design-system";
import { ClockCounterClockwise, Globe, HandHeart, IdentificationBadge, Key, Robot, Scales, ShieldCheck, TreeStructure, Trophy, UserCircle, UsersFour, UsersThree } from "@phosphor-icons/react";
import { PencilSimple } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { arCount, type ArForms } from "@/lib/arabicCount";
import { savePermissionGrants } from "@/app/dashboard/system/permissions/actions";
import type { PermMap, VacantSeat, ViewAsTarget } from "@/app/dashboard/system/permissions/data";
import { scopeTools } from "@/app/dashboard/system/permissions/scopes";
import { PERMS, PERM_GROUPS, type Perm } from "@/app/dashboard/system/permissions/vocab";
import { AdNote, AdSwitch, type AdPosition } from "../primitives";
import { AccountRoom, AdCols, AdLine, AdSection } from "../account";
import { AdCheckWell } from "../checks";
import { AdLog } from "../log";
import { PermissionsPreview } from "./PermissionsPreview";

const ICON: Record<string, ReactNode> = {
  members: <UsersThree />, units: <TreeStructure />, elections: <Trophy />, vision: <Scales />, people: <HandHeart />, content: <Globe />, tools: <Robot />,
};
const SEAT_ICON: Record<string, ReactNode> = { committee_leader: <UsersFour />, deputy_committee_leader: <UsersFour />, committee_member: <UsersThree />, department_head: <TreeStructure />, adeeb_admin: <UserCircle /> };

const AR_PERMS: ArForms = ["صلاحية واحدة", "صلاحيتان", "صلاحيات", "صلاحية"];

export function PermissionsRoom({ seats, depts, grants: initial, log: past, by, now, targets, vacancies, error, dry }: PermMap & {
  /** اسمُ صاحب الجلسة، لسطر السجلّ الذي يُضاف في الصفحة بعد الحفظ */
  by: string; now: number; targets: ViewAsTarget[]; vacancies: VacantSeat[];
  /** مختبر: يتبدّل في الصفحة ولا يُكتب، فلا تتغيّر صلاحيّةٌ حقيقيّة */
  dry?: boolean;
}) {
  const toast = useToast();
  const t = useMemo(() => scopeTools(seats, depts), [seats, depts]);
  const [pos, setPos] = useState("perms");
  const [grants, setGrants] = useState(initial);
  const [log, setLog] = useState(past);
  const [group, setGroup] = useState(PERM_GROUPS[0].key);
  const [seat, setSeat] = useState(seats[0]?.id ?? "");
  const [open, setOpen] = useState<Perm | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const main = useRef<HTMLDivElement>(null);

  // حين ينزل العمودُ العريض تحت القائمة فالاختيارُ يأخذك إليه (سلوكُ الغرفة القائمة نفسُه)
  const reveal = () => {
    const el = main.current, cols = el?.closest(".ad-acc-cols");
    if (el && cols && getComputedStyle(cols).gridTemplateColumns.split(" ").length === 1) requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const edit = (p: Perm) => { setDraft(grants[p.key] ?? []); setOpen(p); };

  const seatOf = (g: string) => t.split(g)[0];
  const chosen = [...new Set(draft.map(seatOf))];
  const pickSeats = (ids: string[]) => setDraft((d) => [...d.filter((g) => ids.includes(seatOf(g))), ...ids.filter((id) => !d.some((g) => seatOf(g) === id))]);
  const scopeOf = (id: string) => draft.filter((g) => seatOf(g) === id).map((g) => t.split(g)[1]).filter((x): x is string => !!x);
  const pickScope = (id: string, values: string[]) => {
    // القسمُ كلُّه يغني عن لجانه، فلا تبقى المِنحةُ مرّتين
    const inner = depts.filter((d) => values.includes(d.id)).flatMap((d) => d.committees.map((c) => c.id));
    const v = values.filter((x) => !inner.includes(x));
    setDraft((d) => [...d.filter((g) => seatOf(g) !== id), ...(v.length ? v.map((x) => `${id}@${x}`) : [id])]);
  };
  const change = open ? t.diff(grants[open.key] ?? [], draft) : { add: [], cut: [] };
  const dirty = change.add.length + change.cut.length > 0;

  async function save() {
    if (!open || !dirty) return;
    setBusy(true);
    const res = dry ? { ok: true, message: "حُفظت الصلاحية." } : await savePermissionGrants({ perm: open.key, before: grants[open.key] ?? [], after: draft });
    setBusy(false);
    if (!res.ok) { toast.error(res.message); return; }
    setGrants((g) => ({ ...g, [open.key]: draft }));
    setLog((l) => [{ id: `${open.key}-${l.length}`, at: new Date().toISOString(), perm: open.name, add: change.add, cut: change.cut, by }, ...l]);
    toast.success(res.message);
    setOpen(null);
  }

  const positions: AdPosition[] = [
    { key: "perms", label: "حسب الصلاحية" }, { key: "seats", label: "حسب المنصب" }, { key: "log", label: "السجل" },
    ...(targets.length || vacancies.length ? [{ key: "preview", label: "المعاينة" }] : []),
  ];
  if (error || !seats.length) {
    return (
      <AccountRoom navPath="/dashboard/system/permissions" title="الصلاحيات">
        <AdNote tone="bad" title="تعذّر جلب الصلاحيات">{error ?? "لا مناصب في القاعدة."}</AdNote>
      </AccountRoom>
    );
  }

  const act = (p: Perm) => ({ icon: <PencilSimple />, text: "تعديل", label: `تعديل ${p.name}` });
  const g = PERM_GROUPS.find((x) => x.key === group)!;
  const holds = (id: string, p: Perm) => (grants[p.key] ?? []).filter((x) => seatOf(x) === id);
  const s = seats.find((x) => x.id === seat)!;

  return (
    <AccountRoom navPath="/dashboard/system/permissions" title="الصلاحيات" head={<AdSwitch positions={positions} position={pos} onPosition={setPos} />}>
      {pos === "perms" ? (
        <AdCols asideFirst sticky aside={
          <AdSection icon={<Key />} title="المجموعات" sub="اختر صلاحية لترى من يحملها">
            {PERM_GROUPS.map((x) => (
              <AdLine key={x.key} icon={ICON[x.key]} v={x.label} sub={arCount(PERMS.filter((p) => p.group === x.key).length, AR_PERMS)}
                current={x.key === group} onClick={() => { setGroup(x.key); reveal(); }} />
            ))}
          </AdSection>
        }>
          <div ref={main} className="ad-perm-caps">
            <AdSection icon={ICON[g.key]} title={g.label}>
              {PERMS.filter((p) => p.group === g.key).map((p) => {
                const held = grants[p.key] ?? [];
                return <AdLine key={p.key} icon={<Key />} v={p.name} sub={held.length ? t.say(held) : "لا أحد يحملها"} tone={held.length ? undefined : "warn"} toneAt="sub" act={act(p)} onClick={() => edit(p)} />;
              })}
            </AdSection>
          </div>
        </AdCols>
      ) : pos === "seats" ? (
        <AdCols asideFirst sticky aside={
          <AdSection icon={<ShieldCheck />} title="المناصب" sub="اختر منصبًا لترى ما يحمله">
            {seats.map((x) => (
              <AdLine key={x.id} icon={SEAT_ICON[x.id] ?? <IdentificationBadge />} v={x.label} sub={`${PERMS.filter((p) => holds(x.id, p).length).length} من ${PERMS.length}`}
                current={x.id === seat} onClick={() => { setSeat(x.id); reveal(); }} />
            ))}
          </AdSection>
        }>
          <div ref={main} className="ad-perm-caps">
            {PERM_GROUPS.map((x) => {
              const mine = PERMS.filter((p) => p.group === x.key && holds(seat, p).length);
              return mine.length ? (
                <AdSection key={x.key} icon={ICON[x.key]} title={x.label}>
                  {mine.map((p) => <AdLine key={p.key} icon={<Key />} v={p.name} sub={s.ranged ? t.say(holds(seat, p)) : undefined} act={act(p)} onClick={() => edit(p)} />)}
                </AdSection>
              ) : null;
            })}
          </div>
        </AdCols>
      ) : pos === "log" ? (
        <AdLog title="ما تغيّر في الصلاحيات" icon={<ClockCounterClockwise />} items={log} at={(e) => e.at} idOf={(e) => e.id} now={now}
          noun={["تغيير واحد", "تغييران", "تغييرات", "تغييرًا"]} empty={{ title: "لا تغيير بعد", text: "كل تعديل على الصلاحيات يُكتب هنا باسم صاحبه ووقته." }}
          event={(e) => ({
            icon: <Key />, tone: e.cut.length && !e.add.length ? "warn" : "ok", title: e.perm,
            change: [e.add.length ? `أُعطيت: ${e.add.map(t.label).join("، ")}` : "", e.cut.length ? `سُحبت: ${e.cut.map(t.label).join("، ")}` : ""].filter(Boolean).join(". "),
            meta: [{ icon: <UserCircle />, text: e.by }],
          })} />
      ) : <PermissionsPreview targets={targets} vacancies={vacancies} />}

      <Modal open={!!open} onClose={() => { if (!busy) setOpen(null); }} busy={busy} title={open ? `من يحمل «${open.name}»؟` : ""} size="lg"
        footer={<><Button variant="primary" loading={busy} disabled={!dirty} onClick={save}>حفظ</Button><Button variant="ghost" disabled={busy} onClick={() => setOpen(null)}>إلغاء</Button></>}>
        {open ? (
          <>
            <p className="ad-perm-what">{open.what}</p>
            <AdCheckWell label="المناصب" icon={<ShieldCheck />} values={chosen} onChange={pickSeats}
              options={seats.map((x) => ({ value: x.id, label: x.label, fixed: open.keep === x.id }))} />
            {seats.filter((x) => x.ranged && chosen.includes(x.id)).map((x) => {
              const at = scopeOf(x.id);
              return (
                <AdCheckWell key={x.id} label={`نطاق ${x.label}`} icon={SEAT_ICON[x.id]} values={at} onChange={(v) => pickScope(x.id, v)}
                  all={x.ranged === "department" ? "كل الأقسام" : "كل اللجان"}
                  options={x.ranged === "department" ? depts.map((d) => ({ value: d.id, label: `قسم ${d.name}` }))
                    : depts.flatMap((d) => [{ value: d.id, label: `قسم ${d.name} كله`, lead: true }, ...d.committees.map((c) => ({ value: c.id, label: `لجنة ${c.name}`, fixed: at.includes(d.id) }))])} />
              );
            })}
            {!draft.length ? <Alert tone="warning">لن يحملها أحد، فلن تُفتح غرفتها لأحد.</Alert>
              : open.people && change.add.some((x) => seats.find((z) => z.id === seatOf(x))?.ranged) ? <Alert tone="warning">في هذه الغرفة بيانات أشخاص، وسيراها كل من تعطيه إياها.</Alert> : null}
          </>
        ) : null}
      </Modal>
    </AccountRoom>
  );
}
