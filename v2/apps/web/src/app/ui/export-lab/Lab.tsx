"use client";
import { useEffect, useState } from "react";
import { EventRecordRoom } from "@/app/_ad/rooms/EventRecordRoom";
import { AdButton } from "@/app/_ad/primitives";
import { ToastProvider } from "@/app/dashboard/_components/ToastProvider";
import { DashboardShell } from "@/app/dashboard/_shell/DashboardShell";
import { ExportWindow } from "@/app/dashboard/volunteering/volunteers/ExportWindow";
import { DownloadSimple } from "@/app/_components/glyphs";
import { labEvent, labExport } from "./actions";
import { COMMITTEES, ROWS } from "./data";
import { EVENT } from "./event";

const SEEN = ROWS.filter((r) => r.status === "active").map((r) => r.userId);

export function Lab({ room, dark }: { room: "event" | "volunteers"; dark: boolean }) {
  useEffect(() => { document.documentElement.setAttribute("data-theme", dark ? "dark" : "light"); }, [dark]);
  const [open, setOpen] = useState(false);
  return (
    <ToastProvider>
      <DashboardShell user={{ fullName: "محمد الخيالي", avatar: null, gender: "male" }} caps={["manage_activities", "manage_volunteering", "view_own_membership", "use_portal"]} scope={{ unit: null, units: [], department: null, committee: null, elections: { canRun: false, hasCandidacy: false, canVote: false } }}>
        <p className="ad-note" role="note"><b>المقترح</b>، بيانات خياليّة</p>
        {room === "event" ? <EventRecordRoom detail={EVENT} issuer="محمد الخيالي" exporter={labEvent} /> : (
          <>
            <AdButton variant="fill" icon={<DownloadSimple />} onClick={() => setOpen(true)}>افتح نافذة تصدير المتطوّعين</AdButton>
            <ExportWindow open={open ? { initial: "room", room: SEEN, picked: [], label: "متطوّعون", filtering: false } : null} rows={ROWS} committees={COMMITTEES} issuer="محمد الخيالي" onClose={() => setOpen(false)} run={labExport} />
          </>
        )}
      </DashboardShell>
    </ToastProvider>
  );
}
