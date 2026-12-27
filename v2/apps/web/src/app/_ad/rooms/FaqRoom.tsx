"use client";

/**
 * غرفةُ الأسئلة على قالب «قائمة السجلّات» (محمد ٢٠٢٦-١٢-٢٧): موضعان، «على المكتب» ستُّ بطاقاتٍ في الرئيسيّة، و«عند ديبو» ما يجيب به
 * من يسأله ولا يظهر. والترتيبُ بسحب كعب السجلّ، وهو ترتيبُ البطاقات على الرفّ. والحذفُ يُنسي ديبو الجوابَ، فتأكيدُه يقول ذلك.
 */
import type { RoomView } from "../view";
import { FAQ_ROOM } from "./faq.meta";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowFatLineDown, ChatCenteredText, Desk, ListNumbers } from "@phosphor-icons/react";
import { PencilSimple, Plus, Trash } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { matchesSearch } from "@adeeb/design-system";
import type { FaqRow } from "@/app/dashboard/website/faq/data";
import { DESK_MAX } from "@/app/_components/deskQuestions";
import { deleteFaq, placeFaq, reorderFaqs } from "@/app/dashboard/website/faq/actions";
import { AdActs, AdButton, AdCard, AdConfirm, AdRow, type AdMeta, type AdOp } from "../primitives";
import { CollectionRoom } from "../collection";
import { fmtNum } from "../format";

export function FaqRoom({ faqs, view }: { faqs: FaqRow[]; view?: RoomView }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const editHref = (f: FaqRow) => `/dashboard/website/faq/${f.id}/edit`;
  const [kill, setKill] = useState<FaqRow | null>(null);

  /** رقمُ السؤال في موضعه: على الرفّ، أو عند ديبو */
  const place = useMemo(() => new Map([true, false].flatMap((on) => faqs.filter((f) => f.onDesk === on).map((f, i) => [f.id, i] as const))), [faqs]);
  const full = faqs.filter((f) => f.onDesk).length >= DESK_MAX;
  const move = (f: FaqRow) => {
    if (!f.onDesk && full) { toast.error(`على المكتب ${DESK_MAX} أسئلة. أنزل واحدًا منها أولًا.`); return; }
    if (!f.onDesk && !f.card) { router.push(`${editHref(f)}?desk=1`); return; }
    start(async () => {
      const r = await placeFaq(f.id, !f.onDesk);
      if (r.ok) { toast.success(r.message); router.refresh(); } else toast.error(r.message);
    });
  };
  const indexOf = (f: FaqRow) => place.get(f.id) ?? 0;

  const ops = (f: FaqRow): AdOp[] => {
    return [
      { key: "desk", label: f.onDesk ? "إنزال من المكتب" : "وضع على المكتب", icon: f.onDesk ? <ArrowFatLineDown /> : <Desk />, onClick: () => move(f) },
      { key: "del", label: "حذف", icon: <Trash />, onClick: () => setKill(f), danger: true },
    ];
  };
  const acts = (f: FaqRow, inRow?: boolean) => (
    <AdActs inRow={inRow} primary={{ label: "تحرير", icon: <PencilSimple />, href: editHref(f) }} ops={ops(f)} />
  );

  const info = (f: FaqRow): AdMeta[] => [{ icon: <ChatCenteredText />, text: f.answer }];
  const stubOf = (f: FaqRow) => ({ big: fmtNum(indexOf(f) + 1), small: "الترتيب" });

  const create = <AdButton variant="fill" icon={<Plus />} href="/dashboard/website/faq/new?desk=1">سؤال جديد</AdButton>;

  return (
    <>
      <CollectionRoom<FaqRow>
        navPath={FAQ_ROOM.navPath}
        title={FAQ_ROOM.title}
        // السؤالُ الجديد يُولد في الموضع المفتوح: على المكتب ببطاقته، أو عند ديبو بجوابٍ حرّ
        action={({ position }) => ({ label: "سؤال جديد", icon: <Plus />, href: `/dashboard/website/faq/new${position === "desk" ? "?desk=1" : ""}` })}
        noun={["سؤالٌ واحد", "سؤالان", "أسئلة", "سؤالًا"]}
        items={faqs}
        positions={[
          { key: "desk", label: "على المكتب", match: (f) => f.onDesk, empty: "لا أسئلة على المكتب", canCreate: true },
          { key: "deebo", label: "عند ديبو", match: (f) => !f.onDesk, empty: "كل الأسئلة على المكتب" },
        ]}
        searchPlaceholder="ابحث في السؤال أو الإجابة…"
        matchSearch={(f, q) => matchesSearch(q, f.question, f.answer)}
        viewKey={FAQ_ROOM.viewKey}
        initialView={view}
        idOf={(f) => f.id}
        // الترتيبُ بسحب الكعب في القائمة نفسِها (محمد ٢٠٢٦-١١-٠١) بدل «تحريك لأعلى/لأسفل» في «المزيد» خطوةً خطوة
        reorder={{ title: (f) => f.question, save: reorderFaqs }}
        table={{
          head: "السؤال",
          stub: { key: "order", label: "الترتيب", icon: <ListNumbers /> },
          columns: [],
        }}
        emptyAll={{ title: "لا أسئلة بعد", desc: "أضف أول سؤال، وضعه على مكتب ديبو في الرئيسية." }}
        createAction={create}
        renderCard={(f) => (
          <AdCard
            key={f.id}
            seed={f.id}
            stub={stubOf(f)}
            title={f.question}
            href={editHref(f)}
            meta={info(f)}
            foot={acts(f)}
          />
        )}
        renderRow={(f) => (
          <AdRow
            key={f.id}
            title={f.question}
            href={editHref(f)}
            stub={{ ...stubOf(f), seed: f.id }}
            sub={info(f)}
            cells={[]}
            acts={acts(f, true)}
          />
        )}
      />
      <AdConfirm
        open={kill !== null}
        onClose={() => setKill(null)}
        tone="danger"
        icon={<Trash />}
        title="حذف السؤال؟"
        text={kill ? `سيُحذف «${kill.question}» نهائيًا، ولن يعرف ديبو جوابه.${kill.onDesk ? " إن أردت أن يغيب عن الرئيسية وحدها فاختر «إنزال من المكتب»." : ""}` : undefined}
        confirmLabel="حذف"
        loading={pending}
        onConfirm={() => {
          if (!kill) return;
          start(async () => {
            const r = await deleteFaq(kill.id);
            if (r.ok) { toast.success(r.message); setKill(null); router.refresh(); } else toast.error(r.message);
          });
        }}
      />
    </>
  );
}
