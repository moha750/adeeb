"use client";

/**
 * **المعاينة** في غرفة الصلاحيات (نُقلت كما هي من `PermissionsRoom` القديمة، ٢٠٢٦-١٢-٢٨): اللوحةُ بعينَي عضو، ومنصبٌ فارغٌ بشاغلٍ مؤقّت.
 * قسمان من أقسام النموذج، اختيارُهما في جسمهما وزرُّهما في رأسهما.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@adeeb/design-system";
import { TreeStructure, UsersFour } from "@phosphor-icons/react";
import { Eye } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { startViewAs, previewVacantPosition } from "@/app/dashboard/_shell/view-as-actions";
import type { VacantSeat, ViewAsTarget } from "@/app/dashboard/system/permissions/data";
import { AdButton } from "../primitives";
import { FormSection } from "../form";

export function PermissionsPreview({ targets, vacancies }: { targets: ViewAsTarget[]; vacancies: VacantSeat[] }) {
  const toast = useToast();
  const router = useRouter();
  // ── المعاينتان (حارسُهما حارسُ الغرفة: من يمنح القدرات يرى أثرها بعينَي صاحبها) ──
  const [who, setWho] = useState("");
  const [seatName, setSeatName] = useState("");
  const [unitId, setUnitId] = useState("");
  // لكلّ معاينةٍ انتظارُها: زرٌّ واحدٌ يدور لا الاثنان
  const [goingWho, startWho] = useTransition();
  const [goingSeat, startSeat] = useTransition();
  const seat = vacancies.find((s) => s.roleName === seatName) ?? null;
  const needsUnit = seat != null && seat.scope !== "none";
  const seatReady = seat != null && (!needsUnit || unitId !== "");
  const enter = (start: typeof startWho, run: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      const res = await run();
      toast[res.ok ? "success" : "error"](res.message);
      if (!res.ok) return;
      router.push("/dashboard");
      router.refresh();
    });

  return (
    <>
      {targets.length ? (
        <FormSection icon={<Eye />} title="معاينة اللوحة بعينَي عضو"
          sub="تدخل اللوحة بهويّته كاملةً: ترى تبويباته ونطاقه، وتنفّذ بصلاحيّته، فتبويبٌ كـ«توزيع الإشراف» نطاقُه هويّةُ القائد لا قدرتُه وحدها. وينتهي كلّ شيءٍ بزرّ «إنهاء المعاينة»."
          act={<AdButton variant="fill" size="sm" icon={<Eye />} busy={goingWho} held={!who} onClick={() => enter(startWho, () => startViewAs(who))}>ابدأ المعاينة</AdButton>}>
          <div className="form-grid">
            <Select className="form-full" label="العضو" icon={<Eye aria-hidden />} required searchable
              options={targets.map((t) => ({ value: t.id, label: t.name, group: t.roleAr }))} value={who} onValueChange={setWho} />
          </div>
        </FormSection>
      ) : null}
      {vacancies.length ? (
        <FormSection icon={<TreeStructure />} title="معاينة منصبٍ فارغ"
          sub="يُجلَس عليه شاغلٌ مؤقّت (ملفٌّ واحد بلا حساب دخول، خارج سجلّ الأعضاء) ثمّ تلبس هويّته، ويُحذف مقعده بمجرّد «إنهاء المعاينة» فيعود المنصب فارغًا كما كان."
          act={<AdButton variant="fill" size="sm" icon={<Eye />} busy={goingSeat} held={!seatReady}
            onClick={() => enter(startSeat, () => previewVacantPosition({ roleName: seat!.roleName, unitId: needsUnit ? Number(unitId) : null }))}>ابدأ المعاينة</AdButton>}>
          <div className="form-grid">
            <Select className="form-full" label="المنصب الفارغ" icon={<TreeStructure aria-hidden />} required
              options={vacancies.map((s) => ({ value: s.roleName, label: s.roleAr }))} value={seatName}
              onValueChange={(v) => { setSeatName(v); setUnitId(""); }} />
            {needsUnit ? (
              <Select className="form-full" label={seat!.scope === "committee" ? "اللجنة" : "القسم"} icon={<UsersFour aria-hidden />} required searchable
                options={seat!.units.map((u) => ({ value: String(u.id), label: u.name }))} value={unitId} onValueChange={setUnitId} />
            ) : null}
          </div>
        </FormSection>
      ) : null}
    </>
  );
}
