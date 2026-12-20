"use client";

/**
 * ⚠️ **وصلُ الغرفة الجديدة** (١١-٢٤، جهازُ التطوير وحده حتى الاعتماد): الخطّافُ يتكلّم (`useDeebo`) والغرفةُ ترسم (`DeeboStage`)، وهذا
 * يجمعهما ويملك الدرعَ والمسوّدةَ وسِجلَّ المحادثات — كما يفعل `DeeboChat` للغرفة الحيّة، فلا يُلمس ذلك قبل الاعتماد.
 *
 * **السؤالُ لا ينتظر الدرع بزرٍّ باهت** (المراجعةُ المستقلّة ١١-٢٤): كانت أسئلةُ البداية معطّلةً حتى يصل رمزُ Turnstile، فتبدو الغرفةُ
 * مطفأةً في أوّل لحظة. فالسؤالُ يُقبل دائمًا، وإن لم يصل الرمزُ بعدُ حُفظ وديبو يقول «لحظة…»، ثمّ يمضي متى وصل
 * (`useTurnstileWait` في أبواب الحساب على الفكرة نفسِها).
 */
import { useEffect, useState } from "react";
import { TurnstileWidget } from "@/app/_components/Turnstile";
import { clubHour } from "@/lib/dates";
import { nextSeed, pickGreeting } from "@/lib/deebo/greeting";
import { useDeebo } from "@/lib/deebo/useDeebo";
import { DeeboStage } from "../DeeboStage";
import type { ShownTurn } from "../cards";
import { deleteMyConversation, listMyConversations, openMyConversation, type ConversationRow, type ConversationTurn } from "../actions";

export function DeeboRoom({
  siteKey, signedIn = false, initialConversations = null, initialTalk = null, greetingSeed, greetingHour, viewerName = null,
  questions = [], unknownAnswer, demo = null, shell = "full", tag = null, here = "/deebo",
}: {
  siteKey: string | null;
  signedIn?: boolean;
  initialConversations?: ConversationRow[] | null;
  initialTalk?: { id: string; turns: ConversationTurn[] } | null;
  greetingSeed: number;
  greetingHour: number;
  viewerName?: string | null;
  questions?: readonly string[];
  unknownAnswer?: string;
  /** ⚠️ حوارٌ مكتوبٌ ببطاقاتٍ من بياناتٍ حقيقيّة، لا يُرسَل منه شيء */
  demo?: ShownTurn[] | null;
  shell?: "full" | "site";
  /** ⚠️ وسمُ المعاينة: أيُّ اتّجاهٍ هذا */
  tag?: string | null;
  /** مسارُ الغرفة (إليه يعود «ادخل») */
  here?: string;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [demoOn, setDemoOn] = useState(true);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [greet, setGreet] = useState({ seed: greetingSeed, hour: greetingHour });
  const [conversations, setConversations] = useState<ConversationRow[] | null>(initialConversations);
  const [openId, setOpenId] = useState<string | null>(initialTalk?.id ?? null);
  const refresh = async () => {
    if (!signedIn) return;
    setConversations(await listMyConversations());
  };
  const { turns, busy, error, shielded, failures, send, stop, reset, adopt } = useDeebo(token, !signedIn, () => void refresh(), initialTalk);
  const waiting = !!siteKey && shielded && !token;

  // السؤالُ المحفوظُ يمضي متى وصل الرمز
  useEffect(() => {
    if (!pending || waiting) return;
    send(pending);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- أُرسل، فلا يُرسَل مرّةً ثانية
    setPending(null);
  }, [pending, waiting, send]);

  const shownDemo = demoOn ? demo : null;
  const label = tag ? (shownDemo ? `${tag}، والحوار مكتوب بيدنا لعرض الشكل، والبطاقات من بيانات حقيقية في الموقع` : tag) : null;

  return (
    <DeeboStage
      shell={shell}
      here={here}
      label={label}
      questions={questions}
      unknownAnswer={unknownAnswer}
      turns={shownDemo ?? turns}
      greeting={pickGreeting({ seed: greet.seed, hour: greet.hour, name: viewerName })}
      busy={shownDemo ? false : busy || !!pending}
      waiting={!shownDemo && !!pending}
      error={shownDemo ? null : error}
      draft={draft}
      onDraft={setDraft}
      onSend={shownDemo ? () => {} : (q) => (waiting ? setPending(q) : send(q))}
      onStop={() => { setPending(null); stop(); }}
      onReset={() => {
        setDemoOn(false);
        setPending(null);
        reset();
        setDraft("");
        setOpenId(null);
        setGreet((g) => ({ seed: nextSeed(g.seed), hour: clubHour() }));
        void refresh();
      }}
      conversations={conversations}
      onOpenDrawer={() => void refresh()}
      openId={openId}
      onOpenConversation={async (id) => {
        if (shownDemo) setDemoOn(false);
        const talk = await openMyConversation(id);
        if (!talk) return;
        adopt(id, talk);
        setOpenId(id);
      }}
      onDeleteConversation={shownDemo ? undefined : async (id) => {
        const res = await deleteMyConversation(id);
        if (!res.ok) return res;
        if (id === openId) { reset(); setOpenId(null); }
        setConversations((prev) => (prev ? prev.filter((c) => c.id !== id) : prev));
        return res;
      }}
      shield={siteKey && shielded && !shownDemo ? <TurnstileWidget siteKey={siteKey} onToken={setToken} resetSignal={failures} /> : null}
    />
  );
}
