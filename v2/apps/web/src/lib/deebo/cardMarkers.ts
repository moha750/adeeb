import "server-only";

/**
 * **مستخرِجُ علاماتِ البطاقات من بثّ النموذج.**
 *
 * ديبو يطلب بطاقةً بعلامةٍ وسط نثره: `[[card:event-12]]`. هذا المِبضعُ يبتلع قطعَ النصّ
 * الواردةَ من المزوّد (كما يفعل `guard.ts` بجمله) ويخرج نصًّا نظيفًا لا علامة فيه، مع قائمة
 * المعرّفات التي طُلبت بترتيب ورودها — **قبل** أن يمرّ النصُّ على الحارس، فلا يرى الحارسُ
 * قوسين لا معنى لهما، ولا يصل القارئَ حرفٌ من صياغة العلامة نفسِها أبدًا.
 *
 * والمعرّفُ لا يُصدَّق بذاته: `resolveCards` (`cardSource.ts`) يملأ البطاقةَ من القاعدة، فمعرّفٌ
 * مخترَعٌ أو لا بابَ له يُهمَل بصمتٍ — لا عطبَ يصل الزائر لعلامةٍ لم تُفهم.
 */

const MARKER = /\[\[card:([a-z0-9_-]{1,64})\]\]/gi;

export type CardMarkerExtractor = {
  /** يُمرَّر كلّ قطعةٍ واردة من البثّ؛ يعيد ما خلا من العلامات وصلح للدفع (قد يكون فارغًا). */
  push(chunk: string): string;
  /** يُستدعى عند انتهاء البثّ؛ يعيد بقيّة المخزن نظيفةً. */
  end(): string;
  /** معرّفاتُ البطاقات المطلوبة، بترتيب ورودها ومن غير تكرار. */
  readonly cardIds: readonly string[];
};

export function createCardMarkerExtractor(): CardMarkerExtractor {
  let buffer = "";
  const ids: string[] = [];
  const seen = new Set<string>();

  // يستخرج العلامات الكاملة من نصٍّ جاهز، ويُسقطها من الناتج.
  const strip = (ready: string): string => {
    MARKER.lastIndex = 0;
    return ready.replace(MARKER, (_, id: string) => {
      const key = id.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        ids.push(key);
      }
      return "";
    });
  };

  return {
    push(chunk: string): string {
      buffer += chunk;
      // نُبقي في المخزن كلَّ ما قد يكون بدايةَ علامةٍ لم تكتمل بعد (قد تنقسم «[[card:…» بين
      // قطعتين من المزوّد)، كي لا تُقصّ العلامةُ نصفين فيصل القارئَ شظيّةٌ منها.
      const openAt = buffer.lastIndexOf("[[");
      const closedAfterOpen = openAt !== -1 && buffer.indexOf("]]", openAt) !== -1;
      let ready: string;
      if (openAt === -1 || closedAfterOpen) {
        ready = buffer;
        buffer = "";
      } else {
        ready = buffer.slice(0, openAt);
        buffer = buffer.slice(openAt);
      }
      return strip(ready);
    },
    end(): string {
      const out = strip(buffer);
      buffer = "";
      return out;
    },
    get cardIds(): readonly string[] {
      return ids;
    },
  };
}
