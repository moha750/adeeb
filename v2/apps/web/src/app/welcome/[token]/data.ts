import "server-only";
import { notificationsDb } from "@/lib/notifications/db";
import { fmtDayFull } from "@/app/_ad/format";
import type { WelcomeData } from "@/lib/welcome/card";
import { positionLine } from "@/lib/positionLabel";

/**
 * **صفحةُ «مبروك قبولك» برمزها** — بمفتاح الخدمة، لأنّ الصفحة علنيّة (يفتحها صاحبُها من واتساب أو البريد بلا جلسة، ويقرؤها
 * واتساب). ولا يُقرأ إلّا ما يُرسم في البوست: الاسمُ والجنسُ (من الحساب ساعةَ الفتح، فيتبعان تصحيحَه) واللجنةُ ويومُ الإهداء.
 * وبلا جدولها (قبل تطبيق ترحيلها) تقول «غير موجودة» ولا تسقط.
 */
const TOKEN = /^[0-9a-f]{32}$/;

export async function getWelcome(token: string): Promise<WelcomeData | null> {
  if (!TOKEN.test(token)) return null;
  const db = notificationsDb();
  if (!db) return null;
  return (await getJoin(db, token)) ?? (await getPosition(db, token));
}

type Db = NonNullable<ReturnType<typeof notificationsDb>>;
type Person = { full_name: string | null; gender: string | null };
const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] ?? null : x ?? null);

/** القبولُ في أدِيب: من `membership_welcomes` (يصنعه إهداءُ العضويّة) */
async function getJoin(db: Db, token: string): Promise<WelcomeData | null> {
  const { data, error } = await db
    .from("membership_welcomes")
    .select("committee_name, created_at, profiles!membership_welcomes_user_id_fkey(full_name, gender)")
    .eq("token", token)
    .maybeSingle();
  if (error || !data) return null;
  const p = one(data.profiles as Person | Person[] | null);
  if (!p?.full_name) return null;
  return {
    name: p.full_name,
    female: p.gender === "female",
    committee: data.committee_name,
    from: "إدارة الموارد البشرية",
    occasion: "join",
    date: fmtDayFull(data.created_at),
  };
}

/**
 * **تهنئةُ منصب** (٢٠٢٦-١٢-٢٠): من `position_congrats` (يصنعها الإسنادُ والتكليفُ وإعلانُ الفوز). الرتبةُ تُقرأ من `roles` ساعةَ
 * الفتح وتُقال بجنس صاحبها، ووحدتُها كما حُفظت يومَ التقلّد. والمناسبةُ تختار البيتَ وسطرَ «مبروك» والشارة، وقولَ ديبو في الباب.
 */
async function getPosition(db: Db, token: string): Promise<WelcomeData | null> {
  const { data, error } = await db
    .from("position_congrats")
    .select("role_name, unit_name, occasion, created_at, profiles!position_congrats_user_id_fkey(full_name, gender)")
    .eq("token", token)
    .maybeSingle();
  if (error || !data) return null;
  const p = one(data.profiles as Person | Person[] | null);
  if (!p?.full_name) return null;
  const { data: role } = await db.from("roles").select("role_name_ar").eq("role_name", data.role_name).maybeSingle();
  const female = p.gender === "female";
  const line = positionLine((role as { role_name_ar?: string | null } | null)?.role_name_ar ?? null, data.unit_name, p.gender);
  if (!line) return null;
  const g = (m: string, w: string) => (female ? w : m);
  const base = { name: p.full_name, female, committee: data.unit_name ?? "", from: "إدارة الموارد البشرية", date: fmtDayFull(data.created_at) };
  switch (data.occasion) {
    case "acting":
      return { ...base, occasion: "acting", lead: "تكليفك في نادي أدِيب", seat: `بمهامّ ${line}`, say: `${g("كُلّفت", "كُلّفتِ")} بمهامّ ${line}.` };
    case "win":
      return { ...base, occasion: "win", lead: "فوزك بمقعدٍ في أدِيب", seat: line, say: `${g("فزت", "فزتِ")} بمقعد ${line}.` };
    default:
      return { ...base, occasion: "seat", lead: "منصبك الجديد في أدِيب", seat: line, say: `${g("صرت", "صرتِ")} ${line}.` };
  }
}
