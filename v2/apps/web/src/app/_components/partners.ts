import "server-only";
import { createAdeebServerClient } from "@adeeb/core";
import type { Partner } from "./PartnersBook";

/** شركاءُ «كتاب الإهداء» في الرئيسية بترتيبهم في التبويب، بعميل الزائر لا بمفتاح الخدمة. وإن تعذّرت القراءةُ أو لم يُضف أحدٌ غاب القسم */
export async function getPartners(): Promise<Partner[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  const { data } = await createAdeebServerClient(url, key)
    .from("sponsors")
    .select("id, name, logo_url, badge, description, link_url, map_url, since_year, photo_url")
    .order("order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data ?? []).map((s) => ({ id: s.id, name: s.name, logo: s.logo_url, badge: s.badge, description: s.description, href: s.link_url, map: s.map_url, since: s.since_year, photo: s.photo_url }));
}
