import { Lab, type LabRoom } from "./Lab";
import css from "./lab.module.css";
const ROOMS: LabRoom[] = ["event", "members", "committee", "opportunity", "volunteers"];
/** معاينةُ التصدير ببياناتٍ خياليّة، لا تُدمج: `?v=event|members|committee|opportunity|volunteers|phones` و`&theme=dark`، وللجوّال `&room=` */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const theme = q.theme === "dark" ? "dark" : "light";
  const pick = (v?: string): LabRoom => ROOMS.find((r) => r === v) ?? "event";
  if (q.v === "phones") {
    return (
      <div className={css.pair}>
        {(["light", "dark"] as const).map((t) => (
          <figure key={t}>
            <figcaption>{t === "light" ? "الجوال: الوضع الفاتح" : "الجوال: الوضع الداكن"}</figcaption>
            <iframe title={t} src={`/ui/export-lab?v=${pick(q.room)}&theme=${t}`} />
          </figure>
        ))}
      </div>
    );
  }
  return <Lab room={pick(q.v)} dark={theme === "dark"} />;
}
