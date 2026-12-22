import { Lab } from "./Lab";
/** معاينةٌ بأسماءٍ خياليّة، لا تُدمج: `?v=now|next` و`&case=busy|new` و`&theme=dark` */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  return <Lab v={q.v === "now" ? "now" : "next"} kase={q.case === "new" ? "new" : "busy"} dark={q.theme === "dark"} />;
}
