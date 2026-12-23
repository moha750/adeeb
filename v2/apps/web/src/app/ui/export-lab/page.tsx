import { Lab } from "./Lab";
import css from "./lab.module.css";
/** معاينةُ التصدير ببياناتٍ خياليّة، لا تُدمج: `?v=event|volunteers|phones` و`&theme=dark` */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : "light";
  if (q.v === "phones") {
    return (
      <div className={css.pair}>
        {(["light", "dark"] as const).map((t) => (
          <figure key={t}>
            <figcaption>{t === "light" ? "الجوال: الوضع الفاتح" : "الجوال: الوضع الداكن"}</figcaption>
            <iframe title={t} src={`/ui/export-lab?v=event&theme=${t}`} />
          </figure>
        ))}
      </div>
    );
  }
  return <Lab room={q.v === "volunteers" ? "volunteers" : "event"} dark={theme === "dark"} />;
}
