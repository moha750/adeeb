import "server-only";

import { getPublicOrg } from "@/app/structure/data";
import { personTitle } from "@/lib/positionLabel";
import type { OrgCouncil, OrgPerson, OrgUnit, PubOrg } from "@/app/structure/org";
import type { KnowledgeChunk } from "./knowledge";

/** شخصٌ من الهيكلة العلنيّة بما تحتاجه بطاقتُه: اسمُه، ومنصبُه كما يُقال، ووجهُه، وصفحتُه. */
export type StructurePerson = { name: string; seat: string; avatar: string | null; gender: "male" | "female" | null; href?: string };

const seatHref = (p: OrgPerson): string | undefined => (p.slug ? `/m/${encodeURIComponent(p.slug)}` : undefined);

/** منصبُه كما يُقال — `personTitle` (مصدرُ أدِيب الواحد): الرتبةُ بجنسه، ووحدتُه إن لم يكن
 * مسمّاه تامًّا («قائد لجنة التسويق»)، و«تكليفًا» إن كان مكلَّفًا. */
const label = (rank: string, p: OrgPerson, home?: string | null): string => personTitle(rank, home ?? null, p.gender, p.acting) ?? rank;

/**
 * **كلُّ شخصٍ تذكره الهيكلةُ العلنيّةُ، بمعرّفه ومنصبه.**
 *
 * دالّةٌ واحدة يقرؤها بابان: معرفةُ ديبو النثريّة (`loadLiveStructureKnowledge` أدناه)
 * وبطاقاتُه (`cardSource.ts`) — فلا يُبنى منصبُ الشخص مرّتين بصياغتين قد تفترقان.
 */
export function personMapOf(org: PubOrg): Map<string, StructurePerson> {
  const map = new Map<string, StructurePerson>();
  const put = (p: OrgPerson, seat: string) => {
    if (!map.has(p.id)) map.set(p.id, { name: p.name, seat, avatar: p.avatar, gender: p.gender, href: seatHref(p) });
  };

  const council = (c: OrgCouncil) => {
    if (c.head) put(c.head, label(c.headTitle, c.head));
    for (const seat of c.seats) {
      if (seat.head) continue; // سبق برئيسه أعلاه، فلا يُكرَّر بمقعده
      for (const h of seat.holders) put(h, label(seat.title, h));
    }
  };

  const unit = (u: OrgUnit) => {
    if (u.leader.person) put(u.leader.person, label("قائد", u.leader.person, u.name));
    if (u.deputy?.person) put(u.deputy.person, label("نائب", u.deputy.person, u.name));
  };

  council(org.administrative);
  for (const u of org.administrative.units) unit(u);
  council(org.executive);
  for (const d of org.executive.departments) {
    if (d.head.person) put(d.head.person, label("منسّق", d.head.person, d.name));
    for (const u of d.units) unit(u);
  }

  return map;
}

/**
 * **معرفةُ ديبو الحيّة — قيادةُ أدِيب.**
 *
 * تاريخُ فعاليّةٍ ومقعدُها المتبقّي رقمٌ متغيّر، واسمُ قائدٍ حاليّ كذلك — فكلاهما لا يُكتب في
 * `deebo_knowledge` (تعليقُ العمود في `20260731_deebo_foundation.sql`). تُقرأ هنا من
 * `getPublicOrg` — المصدر الذي تُبنى منه شجرةُ `/structure` العلنيّة نفسُها (مفتاح anon،
 * RLS: المنشورُ للزائر وحده) — فما يقوله ديبو عن القيادة هو ما تعرضه الصفحةُ في اللحظة
 * نفسِها، لا نسخةٌ قد تَفسُد.
 *
 * **ولكلّ شخصٍ مقطعُه الخاصّ** (`person-<id>`) لا مقطعٌ واحدٌ جامع (كان كذلك حتّى ١١-٢٤،
 * حين لم تكن بطاقاتُ الأشخاص قائمةً بعد): حين يختار النموذجُ شخصًا لبطاقته (اتّفاقُ الجواب)
 * يحتاج معرّفًا لكلّ واحدٍ على حدة — تمامًا كما فُعل بالفعاليّات والأخبار من قبل.
 *
 * **ولا شيءَ يُذكر هنا لم ترسمه الصفحةُ أصلًا**: الأعضاءُ العاديّون لا يُسمَّون (الصفحةُ نفسُها
 * لا تُبرزهم بالاسم في كشفٍ يُقرأ)، فحدُّ النشر واحدٌ: ما لا تقوله `/structure` لا يقوله ديبو.
 * (والمشرفون صاروا يُذكرون في الصفحة منذ بنائها الجديد ١١-٢١ — `org.ts`؛ لم يُضافوا هنا بعدُ
 * عمدًا: خطوةٌ لاحقةٌ لا جزءٌ من بطاقات هذه المرحلة.)
 *
 * **وتعثُّرُ القراءة لا يُسقط الجواب**: يعود ديبو إلى معرفته الثابتة وحدها (كما لو لم يكن لهذا
 * الملفّ وجود)، ولا يُعطَّل المِنفذُ بسببه — خلافًا لـ`faq`/`deebo_knowledge` اللذين يُغلقان
 * الطلبَ عند تعذّرهما، لأنّ هذا بابٌ إضافيّ لا الأساس.
 */
export async function loadLiveStructureKnowledge(): Promise<KnowledgeChunk[]> {
  const { data, error } = await getPublicOrg();
  if (error || !data) return [];

  return [...personMapOf(data).entries()].map(([id, p]) => ({
    slug: `person-${id}`,
    title: p.name,
    body: `${p.seat}.`,
  }));
}
