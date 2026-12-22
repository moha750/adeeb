import { Lab } from "./Lab";
import css from "./lab.module.css";
/** معاينةُ نافذة التصدير ببياناتٍ خياليّة، لا تُدمج: `?v=now|next|phones` و`&theme=dark` */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : "light";
  if (q.v === "phones") {
    return (
      <div className={css.pair}>
        {(["now", "next"] as const).map((v) => (
          <figure key={v}>
            <figcaption>{v === "now" ? "الجوال: الشكل الحالي" : "الجوال: المقترح"}</figcaption>
            <iframe title={v} src={`/ui/export-lab?v=${v}&theme=${theme}`} />
          </figure>
        ))}
      </div>
    );
  }
  return <Lab now={q.v === "now"} dark={theme === "dark"} />;
}
