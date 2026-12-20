import "server-only";

import { createAdeebServerClient } from "@adeeb/core";
import { getPublicActivities } from "@/app/activities/data";
import { getPublicNews } from "@/app/news/data";
import { newsHref } from "@/lib/news/link";
import { AUDIENCE_LABEL, TYPE_META } from "@/lib/activities";
import { CATEGORY_META } from "@/app/dashboard/news/vocab";
import { getShelf } from "@/app/library/shelf";
import { getPublicOrg } from "@/app/structure/data";
import { personMapOf, type StructurePerson } from "./liveStructure";
import { REG_BASE } from "@/lib/regulations/data";
import { pageCardFor } from "./knownPages";
import type { DeeboCard } from "./cards";

/**
 * **يملأ بطاقاتٍ من معرّفاتٍ اختارها النموذج.**
 *
 * الاتّفاق (`claude/deebo-answer-contract.md`): «كلُّ حقلٍ فيها من القاعدة لا من النموذج».
 * فالنموذجُ لا يكتب هنا عنوانًا ولا تاريخًا ولا رابطًا — يختار *معرّفًا* ورد في معرفته
 * (`cardMarkers.ts` يستخرجه من نثره)، وهذه الدالّةُ تُعيد قراءته من مصدره العلنيّ نفسِه الذي
 * بُنيت منه المعرفةُ أصلًا (`live*.ts`) — لا من ذاكرةٍ ولا من نسخةٍ ثانية.
 *
 * **ثلاثُ بطاقاتٍ في الجواب على الأكثر**، تُقتصّ هنا احتياطًا وإن اقتصّها المِنفذُ قبل
 * النداء. ومعرّفٌ لا يُحلّ (حُذف، أو بابٌ لا نعرفه) يُسقَط بصمت — بطاقةٌ ناقصةٌ خيرٌ من
 * جوابٍ يفشل كلُّه لأجلها.
 */
export async function resolveCards(ids: readonly string[]): Promise<DeeboCard[]> {
  const wanted = ids.slice(0, 3);
  if (!wanted.length) return [];

  const eventIds = new Set<string>();
  const newsIds = new Set<string>();
  const bookIds = new Set<string>();
  const personIds = new Set<string>();
  const regSlugs = new Set<string>();

  for (const id of wanted) {
    const dash = id.indexOf("-");
    if (dash === -1) continue;
    const prefix = id.slice(0, dash);
    const rest = id.slice(dash + 1);
    if (prefix === "event") eventIds.add(rest);
    else if (prefix === "news") newsIds.add(rest);
    else if (prefix === "book") bookIds.add(rest);
    else if (prefix === "person") personIds.add(rest);
    else if (prefix === "regulation") regSlugs.add(rest);
    // "page": سجلٌّ ثابتٌ بلا استعلام، يُحلّ مباشرةً في الحلقة أدناه.
  }

  const [events, news, books, org, regs] = await Promise.all([
    eventIds.size ? getPublicActivities() : Promise.resolve([]),
    newsIds.size ? getPublicNews() : Promise.resolve([]),
    bookIds.size ? getShelf().then((r) => r.books) : Promise.resolve([]),
    personIds.size ? getPublicOrg().then((r) => r.data) : Promise.resolve(null),
    regSlugs.size ? fetchRegulations([...regSlugs]) : Promise.resolve(new Map<string, { title: string; summary: string }>()),
  ]);

  const eventById = new Map(events.map((a) => [a.id, a]));
  const newsById = new Map(news.map((n) => [n.id, n]));
  const bookById = new Map(books.map((b) => [b.id, b]));
  const personById: Map<string, StructurePerson> = org ? personMapOf(org) : new Map();

  const out: DeeboCard[] = [];
  for (const id of wanted) {
    const dash = id.indexOf("-");
    if (dash === -1) continue;
    const prefix = id.slice(0, dash);
    const rest = id.slice(dash + 1);

    if (prefix === "event") {
      const a = eventById.get(rest);
      if (!a) continue;
      out.push({
        kind: "event",
        id: a.id,
        title: a.name,
        startsAt: `${a.date}T${a.startTime ?? "00:00:00"}`,
        dateLabel: a.dateLabel,
        timeLabel: a.timeLabel || undefined,
        place: a.location ?? undefined,
        image: a.cover ?? undefined,
        tag: a.targetGender ? `${TYPE_META[a.type].label} ${AUDIENCE_LABEL[a.targetGender]}` : TYPE_META[a.type].label,
        full: a.full || undefined,
        past: a.past || undefined,
        href: `/activities/${a.id}`,
        action: !a.past && !a.full && !a.cancelled ? { label: "احجز مقعدك", href: `/activities/${a.id}` } : undefined,
      });
    } else if (prefix === "news") {
      const n = newsById.get(rest);
      if (!n) continue;
      out.push({
        kind: "news",
        id: n.id,
        title: n.title,
        publishedAt: n.publishedAt ?? "",
        dateLabel: n.dateLabel,
        image: n.cover ?? undefined,
        tag: n.featured ? CATEGORY_META[n.category].featured : CATEGORY_META[n.category].label,
        href: newsHref(n),
      });
    } else if (prefix === "book") {
      const b = bookById.get(rest);
      if (!b) continue;
      out.push({ kind: "book", id: b.id, title: b.title, cover: b.coverUrl ?? undefined, tag: b.kindLabel, year: b.yearLabel || undefined, href: `/library/${b.slug}` });
    } else if (prefix === "person") {
      const p = personById.get(rest);
      if (!p) continue;
      out.push({ kind: "person", id: rest, name: p.name, seat: p.seat, avatar: p.avatar ?? undefined, gender: p.gender ?? undefined, href: p.href });
    } else if (prefix === "page") {
      const card = pageCardFor(rest);
      if (card) out.push(card);
    } else if (prefix === "regulation") {
      const r = regs.get(rest);
      if (!r) continue;
      out.push({ kind: "page", title: r.title, description: r.summary, href: `${REG_BASE}/${rest}` });
    }
  }
  return out;
}

async function fetchRegulations(slugs: string[]): Promise<Map<string, { title: string; summary: string }>> {
  const sb = createAdeebServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data } = await sb.from("regulations_current").select("slug, title, summary").in("slug", slugs);
  const map = new Map<string, { title: string; summary: string }>();
  for (const row of (data ?? []) as { slug: string; title: string; summary: string }[]) map.set(row.slug, { title: row.title, summary: row.summary });
  return map;
}
