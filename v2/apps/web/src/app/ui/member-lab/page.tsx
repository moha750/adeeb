import { Lab } from "./Lab";
import css from "./lab.module.css";
/** معاينةٌ بأسماءٍ خياليّة، لا تُدمج: `?v=now|next|phones` و`&case=busy|new` و`&theme=dark` */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : "light";
  if (q.v === "phones") {
    return (
      <div className={css.pair}>
        {(["now", "next"] as const).map((v) => (
          <figure key={v}>
            <figcaption>{v === "now" ? "الجوال: الشكل الحالي" : "الجوال: المقترح"}</figcaption>
            <iframe title={v} src={`/ui/member-lab?v=${v}&case=${q.case ?? "busy"}&theme=${theme}`} />
          </figure>
        ))}
      </div>
    );
  }
  return <Lab v={q.v === "now" ? "now" : "next"} kase={q.case === "new" ? "new" : "busy"} online={q.v === "online"} dark={theme === "dark"} />;
}
