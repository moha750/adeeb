// يُستورَد فقط من مكوّنات خادميّة (page.tsx). المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { STAT_COLUMNS, toStat, type Stat, type StatRecord, type SystemNumber } from "./vocab";

function service() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  // تنقية المفتاح من محارف دخيلة قد تلتصق عند اللصق (JWT لا يحوي إلا هذه)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  return createAdeebServiceClient(url, key);
}

const KEY_HINT = "أضِف SUPABASE_SERVICE_ROLE_KEY إلى apps/web/.env.local ثمّ أعِد تشغيل الخادم.";

/** الإحصائيّاتُ كلُّها، الظاهرةُ والمخفيّة، بأرقام النظام كما هي الآن. والترتيبُ من الرقم نفسِه فلا يُقرأ عمودُ `order`. */
export async function getStats(): Promise<{ items: Stat[]; error: string | null }> {
  const sb = service();
  if (!sb) return { items: [], error: KEY_HINT };

  const [rows, system] = await Promise.all([
    sb.from("achievements").select(STAT_COLUMNS).order("created_at").returns<StatRecord[]>(),
    sb.rpc("club_numbers"),
  ]);
  const error = rows.error ?? system.error;
  if (error) return { items: [], error: error.message };
  return { items: (rows.data ?? []).map((r) => toStat(r, (system.data ?? []) as SystemNumber[])), error: null };
}
