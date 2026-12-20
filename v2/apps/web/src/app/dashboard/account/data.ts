// يُستورَد من مكوّنات خادميّة وحدها — المفتاح بلا بادئة NEXT_PUBLIC فلا يصل المتصفّح.
import "server-only";
import { createAdeebServiceClient } from "@adeeb/core";
import { isNameStyle, type NameStyle } from "@/lib/personName";

/**
 * **اسمُك في أدِيب** (محمد ٢٠٢٦-١٢-٠٥): الشكلُ الذي اختاره صاحبُ الحساب لاسمه (`profiles.name_style`)، أو `null` لمن لم يختر.
 *
 * بمفتاح الخدمة وبمعرّف صاحب الجلسة وحده (`getCurrentAdmin`، فيتبع الهويّةَ المعروضة في «المعاينة كعضو») كسائر قارئي «حسابي».
 * **وقبل أن يُطبَّق ترحيلُه** (`20261205183000_name_style_01`) لا عمودَ بعد: يُقرأ `null` فيظهر الافتراضيّ، ولا تسقط الغرفة.
 */
export async function getMyNameStyle(userId: string): Promise<NameStyle | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.replace(/[^A-Za-z0-9._-]/g, "");
  if (!url || !key) return null;
  const { data, error } = await createAdeebServiceClient(url, key).from("profiles").select("name_style").eq("id", userId).maybeSingle();
  if (error) return null;
  const v = (data as { name_style?: unknown } | null)?.name_style;
  return isNameStyle(v) ? v : null;
}
