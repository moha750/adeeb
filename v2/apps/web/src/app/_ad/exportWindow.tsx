"use client";

/**
 * **نافذةُ تصدير القائمة** — نافذةُ تصدير المتطوّعين التي اعتمدها محمد (٢٠٢٦-١٢-٢٣) لكلّ قائمةٍ تصفها `TableKind`: من في الملف، وماذا
 * فيه، ومعاينتُه بجانبهما. **وتفتح على ما تراه أمامك** (الموضعُ والبحثُ والترتيب)، و«الكلّ» خيارٌ بجانبه، وعنده وحده تظهر المرشّحات.
 */
import { useMemo, useState } from "react";
import { Button, Modal, Select } from "@adeeb/design-system";
import { CheckSquare, GenderIntersex, IdentificationCard, MicrosoftExcelLogo, Stack, Table, UsersThree } from "@phosphor-icons/react";
import { ArrowCounterClockwise, Checks } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { clubDayKey } from "@/lib/dates";
import { downloadFile, type FileResult } from "@/lib/download";
import { baseColumns, exportLine, seenLabel, selectRows, tableSheets, type TableKind, type TableScope, type TableSpec } from "@/lib/tableExport";
import { AdSection } from "./account";
import { AdCheckWell } from "./checks";
import type { RoomScope } from "./collection";
import { AdFilePreview } from "./filePreview";
import { AdButton } from "./primitives";

/** ما في الصفحة لحظةَ الضغط، وهل ضُغط من شريط المحدَّد */
export type ExportAt = { room: RoomScope; picked: boolean };

export function AdExportWindow<T>({ at, title, kind, rows, issuer, run, onClose }: {
  at: ExportAt | null;
  title: string;
  kind: TableKind<T>;
  rows: T[];
  issuer: string | null;
  run: (spec: TableSpec) => Promise<FileResult>;
  onClose: () => void;
}) {
  // تُبنى مع كلّ فتحة: تبدأ من اختيارها الأوّل
  return at ? <Body at={at} title={title} kind={kind} rows={rows} issuer={issuer} run={run} onClose={onClose} /> : null;
}

function Body<T>({ at, title, kind, rows, issuer, run, onClose }: {
  at: ExportAt; title: string; kind: TableKind<T>; rows: T[]; issuer: string | null; run: (spec: TableSpec) => Promise<FileResult>; onClose: () => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { room } = at;
  // ما تراه هو الكلُّ نفسُه: لا يُسأل بين اثنين متساويين. وصفحةٌ خاليةٌ (بحثٌ بلا نتيجة) لا تُعرض خيارًا
  const scopes: { value: TableScope; label: string }[] = [
    ...(room.picked.length ? [{ value: "picked" as const, label: `المحدّدون (${room.picked.length})` }] : []),
    ...(room.ids.length > 0 && room.ids.length < rows.length ? [{ value: "room" as const, label: seenLabel(room.label, room.filtering, room.ids.length) }] : []),
    { value: "all", label: `الكلّ (${rows.length})` },
  ];
  const base = useMemo(() => baseColumns(kind), [kind]);
  const [spec, setSpec] = useState<TableSpec>({
    scope: at.picked && room.picked.length ? "picked" : (scopes.find((s) => s.value !== "picked") ?? scopes[0]).value,
    ids: [], filters: {}, columns: base, split: "one",
  });
  const set = (p: Partial<TableSpec>) => setSpec((s) => ({ ...s, ...p }));
  const full: TableSpec = { ...spec, ids: spec.scope === "room" ? room.ids : spec.scope === "picked" ? room.picked : [] };
  const today = useMemo(() => clubDayKey(new Date().toISOString()), []);
  const list = selectRows(kind, rows, full);
  const sheets = tableSheets(kind, list, full);
  // عمودٌ لا معنى له في هذه القائمة (عمودا السابقين بلا سابقين) لا يُعرض خيارًا
  const offered = kind.columns.filter((c) => c.when?.(list) ?? true);
  const allCols = offered.every((c) => spec.columns.includes(c.key));
  // لا يُسأل عمّا لا يفرّق: مرشّحٌ كلُّ الصفوف فيه على خيارٍ واحد (فعاليّةٌ للنساء وحدهنّ) لا يظهر، ولا تقسيمُه
  const wells = kind.filters
    .map((f) => ({ f, options: f.options.filter((o) => rows.some((r) => f.of(r) === o.value)) }))
    .filter((x) => x.options.length > 1);
  const splits = [{ value: "one", label: "جدول واحد للجميع" }, ...kind.splits.filter((s) => wells.some((w) => w.f.key === s.by)).map((s) => ({ value: s.by, label: s.label }))];

  const go = async () => {
    setBusy(true);
    // انقطاعُ الشبكة يرمي ولا يعيد نتيجة، فلا يبقى الزرُّ يدور
    const r = await run(full).catch(() => ({ ok: false as const, message: "تعذّر تجهيز الملفّ. حاول مرّةً أخرى." }));
    setBusy(false);
    if (!r.ok) { toast.error(r.message); return; }
    downloadFile(r.file, `${kind.sheet}.xlsx`);
    toast.success(r.message);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      title={title}
      description={exportLine(list.length, sheets.length, kind.noun, "لا شيء يطابق اختيارك")}
      size="lg"
      className="ad-evd ad-xp"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={onClose}>إلغاء</Button>
          <Button variant="primary" size="md" loading={busy} disabled={list.length === 0} onClick={go}>تنزيل ملف Excel</Button>
        </>
      }
    >
      <AdSection
        icon={<UsersThree />}
        title="من في الملف؟"
        media={
          <div className="form-grid">
            {/* خيارٌ واحدٌ لا يُسأل عنه، إلّا أن يخلو القسمُ بدونه */}
            {(scopes.length > 1 || !wells.length) && <Select className="form-full" label="من القائمة" icon={<CheckSquare />} value={spec.scope} onValueChange={(v) => set({ scope: v as TableScope })} options={scopes} />}
            {spec.scope === "all" && wells.map(({ f, options }) => (
              <div key={f.key} className="form-full">
                <AdCheckWell label={f.label} icon={f.key === "gender" ? <GenderIntersex /> : <IdentificationCard />} all="الكلّ" options={options}
                  values={spec.filters[f.key] ?? []} onChange={(v) => set({ filters: { ...spec.filters, [f.key]: v } })} />
              </div>
            ))}
          </div>
        }
      />
      <AdSection
        icon={<Table />}
        title="ماذا في الملف؟"
        media={
          <div className="form-grid">
            <div className="form-full">
              <AdCheckWell label="الأعمدة" icon={<Table />} options={offered.map((c) => ({ value: c.key, label: c.label, fixed: c.fixed }))} values={spec.columns}
                act={
                  allCols
                    ? <AdButton variant="soft" size="sm" icon={<ArrowCounterClockwise />} onClick={() => set({ columns: base })}>الأساسيّة</AdButton>
                    : <AdButton variant="soft" size="sm" icon={<Checks />} onClick={() => set({ columns: kind.columns.map((c) => c.key) })}>اختر الكلّ</AdButton>
                }
                onChange={(columns) => set({ columns })} />
            </div>
            {splits.length > 1 && (
              <Select className="form-full" label="تقسيم الملف" icon={<Stack />} value={spec.split} onValueChange={(split) => set({ split })} options={splits}
                helper={spec.split === "one" ? undefined : "كل جدول في صفحة مستقلة داخل الملف نفسه، تتنقّل بينها من أسفله."} />
            )}
          </div>
        }
      />
      <AdSection
        icon={<MicrosoftExcelLogo />}
        title="معاينة الملف"
        sub="ملف Excel، ويفتح في Google Sheets أيضًا."
        media={<AdFilePreview sheets={sheets} issued={{ day: today, by: issuer }} empty="لا شيء يطابق اختيارك، فلا ملف." />}
      />
    </Modal>
  );
}
