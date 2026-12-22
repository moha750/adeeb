"use client";
import { useEffect, useState } from "react";
import { AdButton } from "@/app/_ad/primitives";
import { ToastProvider } from "@/app/dashboard/_components/ToastProvider";
import { ExportWindow } from "@/app/dashboard/volunteering/volunteers/ExportWindow";
import { DownloadSimple } from "@/app/_components/glyphs";
import { labExport } from "./actions";
import { COMMITTEES, ROWS } from "./data";
import { ExportWindowNow } from "./ExportNow";
import css from "./lab.module.css";

export function Lab({ now, dark }: { now: boolean; dark: boolean }) {
  useEffect(() => { document.documentElement.setAttribute("data-theme", dark ? "dark" : "light"); }, [dark]);
  const [open, setOpen] = useState(false);
  // تُفتح بعد أن يستقرّ العرض: النافذةُ بوّابةٌ لا يرسمها الخادم
  useEffect(() => { const t = setTimeout(() => setOpen(true), 0); return () => clearTimeout(t); }, []);
  const at = open ? { initial: "all" as const, room: [], picked: [] } : null;
  const props = { open: at, rows: ROWS, committees: COMMITTEES, onClose: () => setOpen(false) };
  return (
    <ToastProvider>
      <main className={css.page}>
        <p className="ad-note" role="note"><b>{now ? "الشكل الحالي" : "المقترح"}</b>، بيانات خياليّة</p>
        <AdButton variant="fill" icon={<DownloadSimple />} onClick={() => setOpen(true)}>افتح نافذة التصدير</AdButton>
        {now
          ? <ExportWindowNow {...props} run={async () => ({ ok: false, message: "الشكل الحالي للمقارنة، والتنزيل من تبويب المقترح." })} />
          : <ExportWindow {...props} run={labExport} />}
      </main>
    </ToastProvider>
  );
}
