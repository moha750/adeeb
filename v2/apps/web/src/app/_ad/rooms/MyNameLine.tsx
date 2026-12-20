"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IdentificationBadge } from "@phosphor-icons/react";
import { Check } from "@/app/_components/glyphs";
import { Alert } from "@adeeb/design-system";
import { DEFAULT_NAME_STYLE, displayNameOf, nameStyleOptions, type NameStyle } from "@/lib/personName";
import { setMyNameStyle } from "@/app/dashboard/account/actions";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { AdEditLine } from "../account";

/**
 * **اسمُك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): مكتوبٌ على الشاشة «اسمك أمام الناس» وجارُه «اسمك في الأوراق الرسمية» (محمد ٢٠٢٦-١٢-٠٦:
 * «اسمك في أدِيب» تحت الاسم الكامل لا يُفهم منه شيء، فصار السطران يشرح أحدُهما الآخر). سطرٌ في «حسابي» يقول الاسمَ كما يراه الناس، و«تعديل» يفتح نافذةَ سطور الحساب نفسَها بقائمةٍ
 * من ثلاثة أشكالٍ مكتوبةٍ **باسم صاحبها الحقيقيّ** («محمد إسماعيل»، «محمد المطر»، «محمد إسماعيل المطر»). وهي **ظاهرةٌ كلُّها
 * سطورَ اختيارٍ** كخيارات الاستبيان لا قائمةً منسدلة (المدير ٢٠٢٦-١٢-٠٦): ثلاثةُ أشكالٍ يقارنها صاحبُها بعينه مرّةً واحدة، والقائمةُ
 * تخفيها خلف نقرةٍ، ونجمةُ «مطلوب» عليها ضجيجٌ لأنّ الاختيارَ لا يفرغ أبدًا. والقسمةُ كلُّها في `lib/personName.ts` (`displayNameOf`)، فما يراه هنا هو ما يُكتب في رفة.
 *
 * **والمعاينة** (`demo`، جهازُ التطوير وحده، `?demo=name`): يتبدّل السطرُ في مكانه ولا يصل شيءٌ للقاعدة.
 */
export type MyNameState = { full: string; style: NameStyle | null; demo?: boolean };

export function MyNameLine({ state }: { state: MyNameState }) {
  const router = useRouter();
  const toast = useToast();
  const [local, setLocal] = useState<NameStyle | null>(state.style);
  const style = state.demo ? local : state.style;
  const [draft, setDraft] = useState<NameStyle>(style ?? DEFAULT_NAME_STYLE);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const options = nameStyleOptions(state.full);
  // شكلٌ سقط من القائمة لأنّ لفظَه لفظُ غيره (اسمٌ قصير) يُختار له الخيارُ الذي يُكتب مثلَه
  const picked = options.some((o) => o.value === draft)
    ? draft
    : options.find((o) => o.label === displayNameOf(state.full, draft))?.value ?? DEFAULT_NAME_STYLE;

  const save = async () => {
    setErr(null);
    if (state.demo) {
      setLocal(picked);
      toast.success("معاينة: تغيّر الشكل هنا وما انحفظ");
      return true;
    }
    setBusy(true);
    const r = await setMyNameStyle(picked);
    setBusy(false);
    if (!r.ok) { setErr(r.message); return false; }
    toast.success(r.message);
    router.refresh();
    return true;
  };

  return (
    <AdEditLine icon={<IdentificationBadge />} k="اسمك أمام الناس" v={displayNameOf(state.full, style)} busy={busy} error={err}
      onOpen={() => { setDraft(style ?? DEFAULT_NAME_STYLE); setErr(null); }} onSave={save}
      field={<>
        <Alert tone="info" title="كيف تحب اسمك يظهر أمام الناس؟">
          الشهادات والأوراق الرسمية تبقى باسمك الكامل.
        </Alert>
        <ul className="ad-lines ad-sv-opts" role="radiogroup" aria-label="اسمك أمام الناس">
          {options.map((o, i) => {
            const on = o.value === picked;
            return (
              <li key={o.value} className="ad-line" role="none">
                <button type="button" className="ad-line-hit" role="radio" aria-checked={on} onClick={() => setDraft(o.value)}>
                  <span className="ad-line-ic" aria-hidden>{on ? <Check /> : ["أ", "ب", "ج"][i]}</span>
                  <span className="ad-line-kv"><span className="ad-line-k">{o.hint}</span><span className="ad-line-v">{o.label}</span></span>
                </button>
              </li>
            );
          })}
        </ul>
      </>} />
  );
}
