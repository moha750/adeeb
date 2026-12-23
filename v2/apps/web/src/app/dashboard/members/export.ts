"use server";

import { z } from "zod";
import { denyUnless } from "@/app/dashboard/_shell/guard";
import { getCurrentAdmin } from "@/lib/auth";
import type { FileResult } from "@/lib/download";
import type { TableSpec } from "@/lib/tableExport";
import { issueTableFile } from "@/lib/tableFile";
import { membersExport, type MembersRoomKey } from "./exportTable";
import { membersOfRoom, ROOM_PATH } from "./rooms";

const roomSchema = z.enum(["members", "supervised", "department", "committee"]);

/**
 * **تصديرُ كشف الأعضاء من غرفته** (محمد ٢٠٢٦-١٢-٢٣): قفلُ الغرفة نفسُه، ثمّ كشفُها نفسُه بنطاق صاحب الجلسة (`membersOfRoom`: ما ترسله
 * الصفحةُ إليه حرفًا). فلا يُؤخذ من المتصفّح إلّا اسمُ الغرفة والاختيار، ولا يخرج عضوٌ لا يظهر لصاحبه. ويُسجَّل من صدّر قبل أن يخرج الملفّ.
 */
export async function exportMembers(rawRoom: MembersRoomKey, spec: TableSpec): Promise<FileResult> {
  const room = roomSchema.safeParse(rawRoom);
  if (!room.success) return { ok: false, message: "هذه الصفحة لا يُصدَّر منها." };
  if (await denyUnless(ROOM_PATH[room.data])) return { ok: false, message: "حسابك لا يملك صلاحية تصدير هذا الكشف." };
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, message: "انتهت جلستك، فادخل من جديد." };
  const data = await membersOfRoom(room.data, admin);
  if (!data) return { ok: false, message: "تعذّر تجهيز الملفّ. حاول مرّةً أخرى." };
  return issueTableFile({ kind: membersExport(data.title, data.rows), rows: data.rows, spec, admin, action: "export_members", targetType: "members", targetId: data.target });
}
