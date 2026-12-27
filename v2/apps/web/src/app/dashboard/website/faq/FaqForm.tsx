"use client";

/**
 * نموذجُ السؤال على قالب «صفحة النموذج»، وبجانبه البطاقةُ وديبو كما سيظهران في الرئيسيّة. ما على المكتب يُكتب قطعًا بقدر البطاقة،
 * وما يعرفه ديبو وحده جوابٌ حرّ. ولكلّ حقلٍ حدُّه من حجم البطاقة على الجوّال.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Select, Textarea } from "@adeeb/design-system";
import { ChatCenteredText, ChatText, Desk, FloppyDisk, Signpost, Smiley, TextT } from "@phosphor-icons/react";
import { PencilSimple, Plus, Question } from "@/app/_components/glyphs";
import { DESK_FACES, DESK_LIMITS, DESK_MAX, DESK_PAGES, type DeskCard, type DeskFace } from "@/app/_components/deskQuestions";
import { DeskSolo } from "@/app/_components/FaqDesk";
import { AdCard, AdNote } from "@/app/_ad/primitives";
import { FormChoice, FormRoom, FormSection } from "@/app/_ad/form";
import { useToast } from "../../_components/ToastProvider";
import { saveFaq } from "./actions";
import type { FaqRow } from "./data";

const PATH = "/dashboard/website/faq";
const BLANK: DeskCard = { lead: "نعم", steps: null, text: "", href: "/join", label: "", face: "waving" };
const WORDS = [{ value: "نعم", label: "نعم" }, { value: "لا", label: "لا" }, { value: "steps", label: "خطوتان" }];

/** `others` كم سؤالًا غيرَه على المكتب، و`desk` جاء من «وضع على المكتب» أو من «سؤال جديد» وهو فيه. وموضعُ السؤال يُغيَّر من القائمة لا من هنا */
export function FaqForm({ faq, others, desk }: { faq?: FaqRow; others: number; desk?: boolean }) {
  const toast = useToast();
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const room = others < DESK_MAX;
  const [origin] = useState({ question: faq?.question ?? "", answer: faq?.answer ?? "", onDesk: faq?.onDesk ?? false, card: faq?.card ?? null });
  const [s, setS] = useState({ ...origin, onDesk: origin.onDesk || (!!desk && room), card: origin.card ?? BLANK });
  /** الخطوتان تبقيان إن بُدّلت الكلمةُ ثم أُعيدت */
  const [steps, setSteps] = useState<[string, string]>(origin.card?.steps ?? ["", ""]);
  const put = (p: Partial<DeskCard>) => setS((x) => ({ ...x, card: { ...x.card, ...p } }));
  const c = s.card;
  const input = { ...s, card: s.onDesk || origin.card ? c : null };
  const dirty = JSON.stringify(input) !== JSON.stringify(origin);

  const word = (w: string) => put(w === "steps" ? { lead: null, steps } : { lead: w as "نعم" | "لا", steps: null });
  const step = (i: 0 | 1, v: string) => { const next: [string, string] = i ? [steps[0], v] : [v, steps[1]]; setSteps(next); put({ steps: next }); };
  const save = () => startSave(async () => {
    const r = await saveFaq(faq?.id ?? null, input);
    if (r.ok) { toast.success(r.message); router.push(PATH); router.refresh(); } else toast.error(r.message);
  });

  const preview = s.onDesk ? (
    <DeskSolo q={{ id: "solo", question: s.question.trim() || "السؤال", ...c, text: c.text || "شرح الجواب", label: c.label || "الخطوة", steps: c.steps && [c.steps[0] || "الأولى", c.steps[1] || "الثانية"] }} />
  ) : (
    <div className="ad-form-preview-card" data-untitled={s.question.trim() ? undefined : ""}>
      <AdCard seed={faq?.id ?? "new-faq"} title={s.question.trim() || "السؤال"} meta={[{ icon: <ChatCenteredText />, text: s.answer.trim() || "الإجابة لم تُكتب" }]} />
    </div>
  );
  return (
    <FormRoom
      path={PATH}
      title={faq ? "تحرير السؤال" : "سؤال جديد"}
      previewLabel={s.onDesk ? { label: "كما يظهر على المكتب", icon: <Desk /> } : { label: "يعرفه ديبو، ولا يظهر على المكتب", icon: <ChatCenteredText /> }}
      preview={preview}
      commit={{
        primary: { label: faq ? "حفظ التغييرات" : "إضافة السؤال", icon: faq ? <FloppyDisk /> : <Plus />, onClick: save, busy: saving, held: !dirty },
        cancelHref: PATH, dirty,
      }}
    >
      {desk && !room ? <AdNote tone="info" title={`على المكتب ${DESK_MAX} أسئلة، ولا يتسع لغيرها`}>{faq ? "أنزل واحدًا منها أولًا، ثم ضع هذا السؤال مكانه." : "يُحفظ هذا السؤال عند ديبو، وتضعه على المكتب حين تُنزل واحدًا منها."}</AdNote> : null}
      <FormSection id="q" icon={<Question />} title="السؤال">
        <div className="form-grid">
          <Field className="form-full" label="السؤال كما يسأله الزائر" icon={<Question />} innerIcon={<PencilSimple />} placeholder="مثال: كيف أنضم إلى أدِيب؟" value={s.question} onChange={(e) => setS({ ...s, question: e.target.value })} count={s.onDesk ? { max: DESK_LIMITS.question } : undefined} required />
        </div>
      </FormSection>

      <FormSection id="a" icon={<ChatText />} title="الجواب">
        {s.onDesk ? (
          <div className="form-grid">
            <div className="form-full"><FormChoice label="كلمة الجواب" items={WORDS} value={c.steps ? "steps" : (c.lead ?? "")} onChange={word} /></div>
            {c.steps ? ([0, 1] as const).map((i) => (
              <Field key={i} label={i ? "الخطوة الثانية" : "الخطوة الأولى"} icon={<Signpost />} innerIcon={<PencilSimple />} placeholder={i ? "تطوّع معنا" : "افتح حسابك"} value={steps[i]} onChange={(e) => step(i, e.target.value)} count={{ max: DESK_LIMITS.step }} required />
            )) : null}
            <Textarea className="form-full" label="الشرح" icon={<TextT />} innerIcon={<ChatText />} placeholder="جملة أو جملتان بعد كلمة الجواب" rows={3} value={c.text} onChange={(e) => put({ text: e.target.value })} count={{ max: DESK_LIMITS.text }} required />
          </div>
        ) : (
          <div className="form-grid">
            <Textarea className="form-full" label="الجواب كاملًا" icon={<TextT />} innerIcon={<ChatText />} placeholder="اكتب جوابًا واضحًا ومختصرًا" rows={5} value={s.answer} onChange={(e) => setS({ ...s, answer: e.target.value })} required />
          </div>
        )}
      </FormSection>

      {s.onDesk ? (<>
        <FormSection id="next" icon={<Signpost />} title="الخطوة التالية">
          <div className="form-grid">
            <Select label="الصفحة التي تفتحها" icon={<Signpost />} options={DESK_PAGES} value={c.href} onValueChange={(href) => put({ href })} />
            <Field label="الكلام على البطاقة" icon={<TextT />} innerIcon={<PencilSimple />} placeholder="مثال: ابدأ من هنا" value={c.label} onChange={(e) => put({ label: e.target.value })} count={{ max: DESK_LIMITS.label }} required />
          </div>
        </FormSection>
        <FormSection id="face" icon={<Smiley />} title="وجه ديبو">
          <div className="ad-faces" role="radiogroup" aria-label="وجه ديبو">
            {(Object.keys(DESK_FACES) as DeskFace[]).map((f) => (
              <label key={f}>
                <input type="radio" name="face" checked={c.face === f} onChange={() => put({ face: f })} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/deebo/hero/${f}.webp`} alt="" draggable={false} />
                <span>{DESK_FACES[f]}</span>
              </label>
            ))}
          </div>
        </FormSection>
      </>) : null}
    </FormRoom>
  );
}
