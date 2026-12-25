import "server-only";
import { createAdeebServerClient } from "@adeeb/core";
import { STAT_COLUMNS, numberOf, toStat, type StatRecord, type SystemNumber } from "@/app/dashboard/website/achievements/vocab";
import type { ClubNumber } from "./clubNumbers";

/**
 * أرقامُ «أدِيب بالأرقام» الظاهرةُ في الرئيسيّة: ما كُتب في التبويب، وما يحسبه النظامُ لحظةَ توليد الصفحة. بعميل الزائر لا بمفتاح
 * الخدمة. وإن تعذّر حسابُ النظام غابت أرقامُه وحدها، وإن تعذّرت القراءةُ غاب القسم.
 */
export async function getClubStats(): Promise<ClubNumber[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const sb = createAdeebServerClient(url, key);
  const [rows, system] = await Promise.all([
    sb.from("achievements").select(STAT_COLUMNS).eq("is_visible", true).returns<StatRecord[]>(),
    sb.rpc("club_numbers"),
  ]);
  return (rows.data ?? []).map((r) => numberOf(toStat(r, (system.data ?? []) as SystemNumber[])));
}
