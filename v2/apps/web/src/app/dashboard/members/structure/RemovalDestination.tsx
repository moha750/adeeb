"use client";

/**
 * **أين يرجع من يُزال؟** (محمد ٢٠٢٦-١٢-٠٧) — قطعةٌ تقرؤها نوافذُ الإزالة (إخراجُ عضوٍ من إدارته، والإزالةُ في الهيكلة).
 * كانت قائدةُ الموارد تُخرج مشرفةً فتُرفض الإزالةُ بـ«هذا مقعده الوحيد» ولا تعرف لماذا: القاعدةُ لم تبحث عن لجنتها السابقة.
 * فصار المُخرِجُ يرى قبل التأكيد أين سيرجع صاحبُه: **حقلٌ واحد** قيمتُه لجنتُه السابقة جاهزةً، يغيّرها منه إن شاء، أو يختارها
 * لمن لا سابقةَ له (لا زرَّ «غيّر» بجانب جملة: محمد ٢٠٢٦-١٢-٠٧، «هل النافذة مطابقة للهويّة؟»). والحكمُ للقاعدة (`removal_destination`).
 */
import { useEffect, useState } from "react";
import { Select } from "@adeeb/design-system";
import { UsersThree } from "@phosphor-icons/react";
import { removalDestination, type RemovalDestination as Dest } from "./actions";

export type DestinationState = {
  dest: Dest | null;
  value: string;
  setValue: (v: string) => void;
  /** أتصحّ الإزالةُ الآن؟ لا تصحّ ومن يحتاج لجنةً لم تُختر له */
  ready: boolean;
  /** ما يُرسَل إلى `revoke_position`: اللجنةُ إن اختيرت غيرُ السابقة، وإلّا فالقاعدةُ تُرجعه إلى سابقته بنفسها */
  toCommittee: number | null;
};

/** تُسأل القاعدةُ مرّةً لكلّ نافذة: صاحبُها ومقعدُه لا يتغيّران وهي مفتوحة. وإن تعذّر السؤالُ بقيت الإزالةُ كما كانت. */
export function useRemovalDestination(input: { userId: string; roleName: string; committeeId?: number | null } | null): DestinationState {
  const key = input ? `${input.userId}|${input.roleName}|${input.committeeId ?? ""}` : "";
  // الجوابُ موسومٌ بصاحبه: إن تبدّلت النافذةُ قبل وصوله لم يُقرأ جوابُ غيرها (لا تصفيرَ داخل الأثر)
  const [got, setGot] = useState<{ key: string; dest: Dest | null; value: string } | null>(null);

  useEffect(() => {
    if (!input) return;
    let live = true;
    removalDestination(input).then((r) => {
      if (!live) return;
      const d = r.ok ? r.data : null;
      setGot({ key, dest: d, value: d?.backId && d.options.length ? String(d.backId) : "" });
    });
    return () => { live = false; };
    // المفتاحُ وحده يكفي: هو صاحبُ النافذة ومقعدُه
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const mine = got && got.key === key && key !== "" ? got : null;
  const dest = mine?.dest ?? null;
  const value = mine?.value ?? "";
  const setValue = (v: string) => setGot((g) => (g && g.key === key ? { ...g, value: v } : g));
  const ready = !!mine && (!dest?.needsPick || value !== "");
  const toCommittee = value && dest && String(dest.backId ?? "") !== value ? Number(value) : null;
  return { dest, value, setValue, ready, toCommittee };
}

/** حقلُ «ترجع عضوةً في» — لعضو الإدارة وحده (لغيره لا خيار: القائدُ يرجع إلى لجنته، ونقلُه بالإسناد). */
export function DestinationField({ state, female, tone }: { state: DestinationState; female: boolean; tone?: "danger" }) {
  const { dest, value, setValue } = state;
  if (!dest || !dest.options.length) return null;
  const member = female ? "عضوة" : "عضوًا";
  const helper = !dest.backName
    ? `${female ? "لم تكن" : "لم يكن"} ${member} في لجنة قبل هذا المنصب.`
    : String(dest.backId) === value ? `${female ? "لجنتها" : "لجنته"} السابقة.` : `${female ? "كانت لجنتها" : "كانت لجنته"} السابقة ${dest.backName}.`;
  return (
    <Select
      label={`${female ? "ترجع" : "يرجع"} ${member} في`}
      icon={<UsersThree />}
      searchable
      tone={tone}
      options={dest.options.map((o) => ({ value: String(o.id), label: o.name }))}
      value={value}
      onValueChange={setValue}
      helper={helper}
      required
    />
  );
}

/** جملةُ الوجهة في عاقبة الفعل: «وترجع عضوةً في لجنة التصميم» — من الحقل إن كان، وإلّا من القاعدة */
export function destinationClause(state: DestinationState, female: boolean): string {
  const { dest, value } = state;
  const name = dest?.options.find((o) => String(o.id) === value)?.name ?? dest?.backName ?? null;
  return name ? `، و${female ? "ترجع عضوة" : "يرجع عضوًا"} في ${name}` : "";
}
