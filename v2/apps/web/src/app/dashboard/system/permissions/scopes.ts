/**
 * **نطاقُ المِنحة** (محمد ٢٠٢٦-١٢-٢٨): الصلاحيةُ تُعطى لمنصبٍ **في نطاق** — كلّ أدِيب، أو قسم، أو لجنة — فلا يأخذ قائدُ التصوير ما
 * أُعطي لقائد السفراء. وكانت تُعطى للدور كلِّه، و«قائد لجنة» دورٌ واحدٌ عند كلّ القادة.
 *
 * والمِنحةُ نصٌّ واحد كما تكتبه القاعدة (`grant_text`): `committee_leader` (كلُّ القادة)، و`committee_leader@d2` (قادةُ قسم)، و`committee_leader@c4` (قائدُ لجنة). والنطاقُ للقائد والنائب والعضو والمنسّق؛
 * وما سواهم منصبٌ في مكانٍ واحد فلا نطاقَ له. آمنٌ للعميل: بلا قاعدةٍ ولا خادم.
 */
export type Seat = { id: string; label: string; ranged?: "committee" | "department" };
/** سطرٌ من السجلّ: ما أُعطي وما سُحب، ومن فعله ومتى */
export type PermEvent = { id: string; at: string; perm: string; add: string[]; cut: string[]; by: string };
export type Dept = { id: string; name: string; committees: { id: string; name: string }[] };

/** الجمعُ لأسماء النطاق: كلُّ اللجان، وقسمٌ منها، ولجنةٌ واحدة */
const WORD: Record<string, [string, string, string]> = {
  committee_leader: ["قادة كل اللجان", "قادة لجان قسم", "قائد لجنة"],
  deputy_committee_leader: ["نوّاب كل القادة", "نوّاب القادة في قسم", "نائب قائد لجنة"],
  committee_member: ["أعضاء كل اللجان", "أعضاء لجان قسم", "أعضاء لجنة"],
};

export function scopeTools(seats: Seat[], depts: Dept[]) {
  const comms = depts.flatMap((d) => d.committees);
  const of = (seat: string) => seats.find((s) => s.id === seat);
  const split = (g: string) => g.split("@") as [string, string | undefined];

  /** المِنحُ مفكوكةً إلى أصغر أجزائها، للمقارنة والعدّ */
  const atoms = (grants: string[]) => new Set(grants.flatMap((g) => {
    const [seat, at] = split(g);
    const r = of(seat)?.ranged;
    if (!r) return [g];
    if (r === "department") return at ? [g] : depts.map((d) => `${seat}@${d.id}`);
    if (!at) return comms.map((c) => `${seat}@${c.id}`);
    const d = depts.find((x) => x.id === at);
    return d ? d.committees.map((c) => `${seat}@${c.id}`) : [g];
  }));

  const label = (g: string) => {
    const [seat, at] = split(g);
    const s = of(seat);
    if (!s?.ranged) return s?.label ?? seat;
    const d = depts.find((x) => x.id === at);
    if (s.ranged === "department") return d ? `منسّق قسم ${d.name}` : "منسّقو كل الأقسام";
    const w = WORD[seat];
    return !at ? w[0] : d ? `${w[1]} ${d.name}` : `${w[2]} ${comms.find((c) => c.id === at)?.name ?? "محذوفة"}`;
  };

  const everyone = seats.filter((s) => s.id !== "adeeb_admin").map((s) => s.id);
  /** من يحملها جملةً واحدة؛ ومن حملها الجميعُ قيل ذلك لا اثنا عشر اسمًا */
  const say = (grants: string[]) => {
    if (everyone.every((id) => grants.includes(id))) return grants.includes("adeeb_admin") ? "كل أعضاء أدِيب، وحساب أدِيب" : "كل أعضاء أدِيب";
    const seen = new Set<string>();
    return sort(grants).flatMap((g) => {
      if (seen.has(g)) return [];
      const [seat, at] = split(g);
      // القائدُ ونائبُه في النطاق نفسِه جملةٌ واحدة: «قائد لجنة السفراء ونائبه»
      const deputy = at ? `deputy_committee_leader@${at}` : "deputy_committee_leader";
      if (seat === "committee_leader" && grants.includes(deputy)) {
        seen.add(deputy);
        return [`${label(g)} ${comms.some((c) => c.id === at) ? "ونائبه" : "ونوّابهم"}`];
      }
      return [label(g)];
    }).join("، ");
  };
  const rank = (g: string) => seats.findIndex((s) => s.id === split(g)[0]);
  const sort = (grants: string[]) => [...grants].sort((a, b) => rank(a) - rank(b));
  const diff = (before: string[], after: string[]) => {
    const a = atoms(before), b = atoms(after);
    return { add: sort(after.filter((g) => [...atoms([g])].some((x) => !a.has(x)))), cut: sort(before.filter((g) => [...atoms([g])].some((x) => !b.has(x)))) };
  };
  return { atoms, label, say, sort, diff, split, comms };
}
