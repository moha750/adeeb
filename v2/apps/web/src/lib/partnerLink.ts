/**
 * روابطُ الشريك: موقعُه الإلكترونيّ أو حسابُه، ومكانُه على الخريطة. يقرؤها الكتابُ والنموذجُ معًا. و«الموقع» وحدها لا تُكتب: تحتمل الاثنين.
 */

export type PartnerPlace = "x" | "instagram" | "linkedin" | "tiktok" | "snapchat" | "youtube" | "web";
const PLACES: [RegExp, PartnerPlace, string][] = [
  [/(^|\.)(x|twitter)\.com$/, "x", "حسابهم على إكس"],
  [/(^|\.)instagram\.com$/, "instagram", "حسابهم على إنستغرام"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin", "حسابهم على لينكدإن"],
  [/(^|\.)tiktok\.com$/, "tiktok", "حسابهم على تيك توك"],
  [/(^|\.)snapchat\.com$/, "snapchat", "حسابهم على سناب شات"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube", "قناتهم على يوتيوب"],
];

/** `null` لما لا يصلح رابطًا. وما كُتب بلا `https://` يُكمَل: الناسُ ينسخون `instagram.com/adeeb` كما يرونه */
function readUrl(raw: string | null | undefined): URL | null {
  const text = raw?.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    if (url.username || url.password || !/\.[a-z][a-z0-9-]+$/.test(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

export function readPartnerLink(raw: string | null | undefined): { href: string; place: PartnerPlace; label: string } | null {
  const url = readUrl(raw);
  if (!url) return null;
  const [, place, label] = PLACES.find(([re]) => re.test(url.hostname)) ?? [null, "web" as const, "موقعهم الإلكتروني"];
  return { href: url.href, place, label };
}

const GOOGLE = /^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/;
const isMap = ({ hostname: h, pathname: p }: URL) =>
  /^(maps\.app\.goo\.gl|maps\.apple\.com|maps\.apple|g\.page)$/.test(h) || /^maps\.google\./.test(h) || (GOOGLE.test(h) && /^\/maps(\/|$)/.test(p)) || (h === "goo.gl" && p.startsWith("/maps/"));

/** رابطُ المكان من خرائط قوقل أو أبل، و`null` لما سواهما */
export function readMapLink(raw: string | null | undefined): string | null {
  const url = readUrl(raw);
  return url && isMap(url) ? url.href : null;
}
