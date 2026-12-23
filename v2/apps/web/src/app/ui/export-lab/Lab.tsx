"use client";
import { useEffect } from "react";
import { EventRecordRoom } from "@/app/_ad/rooms/EventRecordRoom";
import { MembersRoom } from "@/app/_ad/rooms/MembersRoom";
import { OpportunityRecordRoom } from "@/app/_ad/rooms/OpportunityRecordRoom";
import { VolunteersRoom } from "@/app/_ad/rooms/VolunteersRoom";
import { ToastProvider } from "@/app/dashboard/_components/ToastProvider";
import type { VolunteerRow } from "@/app/dashboard/volunteering/data";
import { DashboardShell } from "@/app/dashboard/_shell/DashboardShell";
import { labCommittee, labEvent, labExport, labMembers, labOpportunity } from "./actions";
import { COMMITTEES, ROWS } from "./data";
import { EVENT } from "./event";
import { APPS, LEADS, MEMBERS, OPP, TEAM } from "./people";


export type LabRoom = "event" | "members" | "committee" | "opportunity" | "volunteers";
const NOW = +new Date("2026-12-23T10:00:00Z");
const me = "محمد الخيالي";

export function Lab({ room, dark }: { room: LabRoom; dark: boolean }) {
  useEffect(() => { document.documentElement.setAttribute("data-theme", dark ? "dark" : "light"); }, [dark]);
  return (
    <ToastProvider>
      <DashboardShell user={{ fullName: me, avatar: null, gender: "male" }} caps={["manage_activities", "manage_volunteering", "view_members", "view_own_membership", "use_portal"]} scope={{ unit: null, units: [], department: null, committee: null, elections: { canRun: false, hasCandidacy: false, canVote: false } }}>
        <p className="ad-note" role="note"><b>المقترح</b>، بيانات خياليّة</p>
        {room === "event" ? <EventRecordRoom detail={EVENT} issuer={me} exporter={labEvent} />
          : room === "members" ? <MembersRoom members={MEMBERS} lockedStatus="active" formerTab serverNow={NOW} exportAs={{ room: "members", title: "أعضاء أدِيب", issuer: me, run: labMembers }} />
          : room === "committee" ? <MembersRoom members={TEAM} committees={LEADS} title="لجنة التصوير" readOnly contact viewerId={TEAM[0].id} serverNow={NOW} navPath="/dashboard/committee" exportAs={{ room: "committee", title: "أعضاء لجنة التصوير", issuer: me, run: labCommittee }} />
          : room === "opportunity" ? <OpportunityRecordRoom opp={OPP} rows={APPS} now={{ day: "2026-12-23", time: "13:00" }} issuer={me} exporter={labOpportunity} />
          : <VolunteersRoom rows={ROWS as unknown as VolunteerRow[]} committees={COMMITTEES} canGrant={false} issuer={me} serverNow={NOW} exporter={labExport} />}
      </DashboardShell>
    </ToastProvider>
  );
}
