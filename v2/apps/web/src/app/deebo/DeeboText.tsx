"use client";

/**
 * **نصُّ جواب ديبو منسّقًا** — التنسيقُ الخفيفُ الذي في الاتّفاق وحده: الفقرات، و**العريض**، والقوائمُ النقطيّة والمرقّمة، والروابطُ
 * **الداخليّة** (`/…`). وما سوى ذلك يُعرض نصًّا كما كُتب. يُبنى عناصرَ React لا HTML، فلا يُحقن شيءٌ في الصفحة أيًّا كان ما كتبه النموذج.
 * ويُرسم والبثُّ جارٍ: سطرٌ لم يكتمل يُعرض كما هو حتى يكتمل.
 *
 * **والرابطُ داخل الكلام حبّةٌ بسهمها لا كلمةٌ مسطَّرة** (قاعدةُ الهويّة: لا خطَّ تحت نصٍّ أبدًا، والفعلُ يُرى فعلًا): زجاجٌ على الفقاعة.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "@/app/_components/glyphs";

/**
 * **مساراتٌ لا يكون إليها رابطٌ في جواب** (المراجعة ١١-٢٤): `/logout` معالجُ GET، ورابطٌ إليه يُحمَّل مسبقًا فيُخرج صاحبَه بلا نقرة؛ والـAPI
 * ومعالجاتُ الدخول والبوّابة وما يبدأ بـ`/_` ليست صفحاتٍ يُدَلّ عليها زائر. فيُعرض اسمُ الرابط نصًّا. ولا تحميلَ مسبقًا لأيّ رابطٍ في جواب
 * (`prefetch={false}`): ما يكتبه النموذجُ لا يُطلب قبل أن يُنقر.
 */
const CLOSED = /^\/(logout|api|auth|dashboard|q|_)(?![\p{L}\p{N}])|^\/_/iu;
/** حروفُ التحكّم وعلاماتُ الاتّجاه: لا مكانَ لها في مسار، وقد تُخفي ما بعدها عن العين */
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/;
const ORIGIN = "http://x.invalid";
/**
 * **الرابطُ كما سيفهمه المتصفّح لا كما كُتب** (المراجعة ١١-٢٤): `/./logout` و`/x/../logout` و`/a\..\logout` و`/%2e/logout` كلُّها عنده
 * `/logout`. فيُحلَّل بـ`URL` (يوحّد النقاطَ والشرطاتِ المائلة والنقاطَ المرمّزة) ويُردّ إن خرج إلى أصلٍ آخر، ثمّ يُفكّ ويُوحَّد **مرّةً
 * ثانية** (`/x/..%2flogout` و`/%2e%2e%2flogout` لا تظهر إلّا بعد الفكّ)، ويُفحص المسارُ بصوره الثلاث. ويُردّ ما بقي فيه `%` بعد الفكّ
 * (ترميزٌ مضاعف)، أو فيه حرفُ تحكّمٍ أو علامةُ اتّجاه أو شرطةٌ عكسيّة، أو صار `//`. والكلمةُ الممنوعة تُمنع وما بعدها أيُّ حرفٍ غير
 * حرفٍ أو رقم (`/dashboard;x`، `/logout.`)، و`/q/…` منها لأنّه يكتب مسحةً بـGET. يُرجع المسارَ الآمن، أو `null` فيُعرض اسمُ الرابط نصًّا.
 */
export function safeAnswerHref(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw, ORIGIN); } catch { return null; }
  if (u.origin !== ORIGIN) return null;
  let decoded: string;
  try { decoded = decodeURIComponent(u.pathname); } catch { return null; }
  if (decoded.includes("%") || decoded.includes("\\") || decoded.startsWith("//") || CONTROL.test(decoded)) return null;
  let again: URL;
  try { again = new URL(decoded, ORIGIN); } catch { return null; }
  if (again.origin !== ORIGIN) return null;
  if ([u.pathname, decoded, again.pathname].some((p) => CLOSED.test(p))) return null;
  return u.pathname + u.search + u.hash;
}

/** العريضُ والرابطُ الداخليّ في سطرٍ واحد */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  // الرابطُ داخليٌّ وحده: يبدأ بـ`/` ولا يتبعها `/` ولا `\` (`//evil.com` و`/\evil.com` يصيران عند المتصفّح نطاقًا آخر)
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((\/(?![\/\\])[^)\s]*)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}-b${i++}`}>{m[1]}</strong>);
    else {
      const href = safeAnswerHref(m[3]);
      out.push(href ? <Link key={`${key}-a${i++}`} href={href} prefetch={false} className="ad-dbo-link">{m[2]}<ArrowLeft aria-hidden /></Link> : m[2]);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const BULLET = /^\s*[-•*]\s+/;
/** العنوانُ ليس من التنسيق المتّفق عليه: تُنزع علامتُه ويبقى سطرُه كلامًا */
const HEADING = /^\s*#{1,6}\s+/;

/** **الكلامُ بلا رموز التنسيق** — لما يُنسخ («انسخ»): العريضُ نصُّه، والرابطُ اسمُه، والعنوانُ بلا علامته */
export function plainText(text: string): string {
  return text
    .split("\n")
    .map((l) => l.replace(HEADING, ""))
    .join("\n")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)\s]*)\)/g, "$1");
}
const NUMBER = /^\s*\d+[.)]\s+/;

export function DeeboText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split("\n");
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flushPara = () => {
    if (para.length) blocks.push(<p key={`p${blocks.length}`}>{para.flatMap((l, i) => (i ? [<br key={`br${i}`} />, ...inline(l, `p${blocks.length}-${i}`)] : inline(l, `p${blocks.length}-${i}`)))}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(<Tag key={`l${blocks.length}`}>{list.items.map((it, i) => <li key={i}>{inline(it, `l${blocks.length}-${i}`)}</li>)}</Tag>);
    list = null;
  };
  for (const line of lines) {
    const raw = line.replace(HEADING, "");
    const ordered = NUMBER.test(raw);
    if (BULLET.test(raw) || ordered) {
      flushPara();
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] }; }
      list.items.push(raw.replace(ordered ? NUMBER : BULLET, ""));
    } else if (!raw.trim()) {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(raw);
    }
  }
  flushPara(); flushList();
  return <div className="ad-dbo-prose">{blocks}</div>;
}
