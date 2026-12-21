"use client";

import { useEffect } from "react";
import { Alert, Button, Select, type SelectOption, Modal } from "@adeeb/design-system";
import { UserPlus } from "@phosphor-icons/react";
import { Avatar } from "../_components/Avatar";
import type { MemberOption } from "../members/assignments/AssignmentModal";
import { DestinationField, destinationClause, useRemovalDestination } from "../members/structure/RemovalDestination";
import { NONE, type UnitMember, type Target, type Unit, committeesAfterAla } from "./model";

type Person = Pick<UnitMember, "userId" | "name" | "avatar" | "gender">;

/**
 * حالة المحرّر — **فعلان تنظيميّان واثنان تشغيليّان**، وهذا هو انقسامُ الشاشة نفسه ظاهرًا:
 *   `recruit` ← ضمُّ عضوٍ إلى الإدارة (انتماء)      · `expel`  ← إخراجه منها
 *   `seat`    ← اللجنة معلومة ويُختار المشرف       ؛ وسحبُ الإشراف «بلا مشرف» في نافذة المقعد نفسها.
 * وسحبُ آخر لجنةٍ لم يعد يُخرج أحدًا من إدارته — لذلك سقط تحذيرُ «آخر لجنة».
 */
export type SupState =
  | { kind: "recruit" }
  | { kind: "expel"; member: Person; count: number }
  | { kind: "seat"; committee: Target; holder: Person | null };

/**
 * **نوافذُ الإدارات على قالب النافذة** (محمد ٢٠٢٦-١٢-٠٧: «هل النافذة مطابقة للهويّة؟ أنا أشكّ»). كان إطارُها من الهويّة وجسمُها قديمًا:
 * سطرُ «العضو» باسمه فوق الجسم، والعاقبةُ جملةٌ رماديّةٌ سائبةٌ برمزٍ صغير. فصار كأخواتها (الحرمانُ من الترشّح، وإبطالُ الشهادة):
 * **من يُفعل به سطرٌ على اللوح تحت العنوان**، ثمّ الحقول، ثمّ **العاقبةُ شريطٌ مضاءٌ فوق الزرّ**، والأساسيُّ أوّلًا ثمّ «تراجع».
 * والنغمةُ تقول شدّة الفعل: ضمٌّ أو إسنادٌ لمقعدٍ فارغ محايد، واستبدالُ مشرفٍ قائم تحذير، وسحبٌ أو إخراج خطر.
 */
export function SupervisionModal({
  state,
  unit,
  candidates,
  unitMembers,
  pick,
  onPick,
  busy,
  onClose,
  onSubmit,
  swap,
  onReady,
}: {
  /** نافذةُ الإخراج جاهزةٌ للعرض (عُرفت وجهةُ الخارج): من فتحها من نافذةٍ أخرى يُغلق تلك الآن، لا قبلُ */
  onReady?: () => void;
  /** فُتحت من نافذة الشخص فحلّت محلَّها: الستارُ قائمٌ بلا دخول (`Modal swap`) */
  swap?: boolean;
  state: SupState | null;
  unit: Unit;
  /** مرشّحو الضمّ: أعضاء النادي ممّن ليسوا في الإدارة بعد. */
  candidates: MemberOption[];
  /** أعضاء الإدارة وحدهم — فالتوزيع لا يقع إلّا على من ضُمّ. */
  unitMembers: MemberOption[];
  pick: string;
  onPick: (v: string) => void;
  busy: boolean;
  onClose: () => void;
  /** `toCommittee`: في الإخراج وحده، اللجنةُ التي يرجع إليها إن اختيرت غيرُ سابقته (`useRemovalDestination`) */
  onSubmit: (toCommittee?: number | null) => void;
}) {
  // «بلا مشرف» خيارٌ في نافذة المقعد المشغول: سحبٌ للإشراف (لوحةُ التوزيع، ٢٠٢٦-١٢-٢١)
  const toNone = state?.kind === "seat" && state.holder !== null && pick === NONE;
  const isDanger = state?.kind === "expel" || toNone;
  const isReplace = state?.kind === "seat" && state.holder !== null && !toNone;
  const tone = isDanger ? "danger" : isReplace ? "warning" : undefined;

  // أين يرجع من يُخرَج (محمد ٢٠٢٦-١٢-٠٧) — يُسأل عند فتح نافذة الإخراج وحدها
  const exiting = state?.kind === "expel" ? state.member : null;
  const dest = useRemovalDestination(exiting ? { userId: exiting.userId, roleName: unit.memberRoleName, committeeId: unit.id } : null);

  // الضمير بجنس صاحب الفعل: أكثرُ أهل الإدارات نساء، وكانت الجملُ مذكّرةً للجميع
  const person: Person | null = !state ? null : state.kind === "seat" ? state.holder : state.kind === "recruit" ? null : state.member;
  const she = person?.gender === "female";

  const title = !state ? ""
    : state.kind === "recruit" ? `تعيين ${unit.memberRoleAr}`
      : state.kind === "expel" ? `إخراج من ${unit.name}`
        : toNone ? `سحب الإشراف على ${state.committee.name}`
          : state.holder ? `نقل ${state.committee.name}` : `إسناد ${state.committee.name}`;
  // سطرُ اللوح: من يُفعل به، أو الوحدةُ حين لا أحد بعد
  const line = !state ? undefined
    : state.kind === "expel" ? state.member.name
      : state.kind === "seat" && state.holder ? `${state.holder.gender === "female" ? "المشرفة الحاليّة" : "المشرف الحاليّ"} ${state.holder.name}`
        : unit.name;

  const optionsOf = (list: MemberOption[]): SelectOption[] =>
    list.map((m) => ({
      value: m.id,
      label: m.name,
      hint: m.held ?? undefined,
      icon: <Avatar name={m.name} src={m.avatar ?? undefined} gender={m.gender} size="xs" />,
    }));

  // ضمُّ صاحبِ مقعدٍ غيرِ «عضو لجنة» يُخلي مقعدَه: يُقال قبل التأكيد (20261010).
  const picked = state?.kind === "recruit" ? candidates.find((m) => m.id === pick) ?? null : null;
  const vacates = picked?.heldRole != null && picked.heldRole !== "committee_member" ? picked.held ?? null : null;

  const confirmLabel = state?.kind === "expel" ? "إخراج" : toNone ? "سحب الإشراف"
    : state?.kind === "recruit" ? "تعيين" : isReplace ? "نقل" : "إسناد";
  const expelReady = state?.kind === "expel" && dest.ready;
  useEffect(() => { if (expelReady) onReady?.(); }, [expelReady, onReady]);
  const canSubmit = state?.kind === "expel" ? dest.ready : isDanger ? true : pick !== "";

  return (
    <Modal
      swap={swap}
      // نافذةُ الإخراج لا تُفتح قبل أن تُعرف وجهةُ الخارج: كانت تظهر ناقصةً ثمّ يكبر جسمُها بحقل الوجهة بعد لحظة،
      // فتبدو نافذةً ثمّ أخرى (محمد ٢٠٢٦-١٢-٢١)
      open={state !== null && (state.kind !== "expel" || dest.ready)}
      onClose={onClose}
      busy={busy}
      size="sm"
      className={tone ? `mdl-tone-${tone}` : undefined}
      title={title}
      description={line}
      footer={
        <>
          <Button variant={isDanger ? "danger" : isReplace ? "warning" : "primary"} size="md" loading={busy} disabled={!canSubmit}
            onClick={() => onSubmit(state?.kind === "expel" ? dest.toCommittee : undefined)}>{confirmLabel}</Button>
          <Button variant={isDanger ? "ghost-danger" : isReplace ? "ghost-warning" : "ghost"} size="md" onClick={onClose} disabled={busy}>تراجع</Button>
        </>
      }
    >
      {state?.kind === "recruit" ? (
        candidates.length ? (
          <>
            <Select label="العضو" icon={<UserPlus />} searchable options={optionsOf(candidates)} value={pick} onValueChange={onPick} required />
            {vacates ? (
              <Alert tone="warning" title={`يُخلى مقعد «${vacates}»`}>بنقله إلى الإدارة، ويبقى فارغًا حتى يُعيَّن بديل.</Alert>
            ) : unit.supervises ? (
              <Alert tone="info" title="التعيين انتماء لا توزيع">{`يصير «${unit.memberRoleAr}» بلا لجنة، ثمّ تُسند إليه ما تشاء من مقاعد الإشراف.`}</Alert>
            ) : null}
          </>
        ) : (
          <Alert tone="info" title="لا مرشّح">أعضاء النادي كلّهم في هذه الإدارة.</Alert>
        )
      ) : null}

      {state?.kind === "seat" ? (
        unitMembers.length ? (
          <>
            {/* الوجهات: أهلُ الإدارة إلّا المشرفَ الحاليّ، و«بلا مشرف» للمشغولة (سحبُ الإشراف) */}
            <Select label={state.holder ? "إلى" : "المشرف"} icon={<UserPlus />} searchable tone={tone}
              options={[
                ...optionsOf(unitMembers.filter((m) => m.id !== state.holder?.userId)),
                ...(state.holder ? [{ value: NONE, label: "بلا مشرف", hint: "يُسحب الإشراف" }] : []),
              ]}
              value={pick} onValueChange={onPick} required />
            {toNone ? (
              <Alert tone="danger" title={`${she ? "تبقى عضوة" : "يبقى عضوًا"} في ${unit.name}`}>
                {`يُسحب ${she ? "إشرافها" : "إشرافه"} على ${state.committee.name} وحده، وتبقى اللجنة بلا مشرف حتى تُسند.`}
              </Alert>
            ) : null}
          </>
        ) : (
          <Alert tone="info" title={`لا أحد في ${unit.name} بعد`}>{`عيّن «${unit.memberRoleAr}» أوّلًا، فالتوزيع لا يقع إلّا على أهل إدارتك.`}</Alert>
        )
      ) : null}

      {state?.kind === "expel" ? (
        <>
          <DestinationField state={dest} female={she} tone="danger" />
          <Alert tone="danger" title={`${she ? "تخرج" : "يخرج"} من ${unit.name}`}>
            {`ويُطوى ${she ? "منصبها" : "منصبه"} فيها${state.count ? `، ويُسحب معه ${she ? "إشرافها" : "إشرافه"} على ${committeesAfterAla(state.count)}` : ""}${destinationClause(dest, she)}. وقد يُسحب ${she ? "ترشّحها" : "ترشّحه"} الانتخابيّ إن كان قائمًا.`}
          </Alert>
        </>
      ) : null}
    </Modal>
  );
}
