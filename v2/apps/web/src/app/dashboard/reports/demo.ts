// **معاينةُ غرفة التقارير على جهاز التطوير وحده** (٢٠٢٦-١٢-٠٤، ووُسّعت لرؤية محمد ٢٠٢٦-١٢-٠٧): جداولُ الغرفة لم تُرحَّل، والقاعدةُ
// الحيّة لا بياناتٍ تجريبيّةَ فيها، فالرحلةُ كلُّها تُرسم من هنا في ذاكرة خادم التطوير. والقواعدُ **قواعدُ الغرفة نفسُها** (`rows.ts`:
// من يرى، ومن يكتب، ومن يحكم، ومن أعدّه، وسجلُّ التسليم)، والأفعالُ تتبع دوالَّ `reports_02_vision` في الذاكرة (`actions.ts` يحوّلها إلى
// هذا الملفّ حين `demo`)، فيُرى أثرُها في الصفحة التالية؛ ويعود كلُّ شيءٍ إلى أوّله بإعادة تشغيل الخادم.
// والقارئُ خمسة (`as`): الرئيسةُ التنفيذيّة (`ceo`)، ورئيسُ أدِيب (`president`)، وقائدُ لجنة التصوير (`leader`)، ونائبُ لجنة الفعاليات
// (`deputy`)، وقائدةُ إدارة الضمان والجودة (`qa`). تُفتح بـ `?demo=1`، ولا تعمل في الإنتاج (`isDemo`). **تُحذف بعد الاعتماد.**
import { cleanDoc, newBlock, type ReportBlock, type ReportDoc } from "@/lib/reports/doc";
import {
  buildLog, canSee, canWrite, recipientsOf, seatOptions, shapeRow, viewerFrom, writesUnit,
  type Org, type OrgUnit, type RawReport, type ReportFull, type ReportPerson, type ReportsData, type ReportsViewer,
} from "./data";
import { periodLabel, riyadhDay, type ReportKind, type ReportVerdict } from "./vocab";

export type DemoAs = "ceo" | "president" | "leader" | "deputy" | "qa";
const AS: DemoAs[] = ["ceo", "president", "leader", "deputy", "qa"];

/** المعاينةُ مسموحةٌ هنا؟ على جهاز التطوير وحده، وبطلبها */
export const isDemo = (flag: unknown) => process.env.NODE_ENV !== "production" && (flag === "1" || flag === true);
export const demoAs = (v: unknown): DemoAs => (AS.includes(v as DemoAs) ? (v as DemoAs) : "ceo");

const P = (id: string, name: string, female: boolean): ReportPerson => ({ id, name, female });
const haya = P("dp-ceo", "هيا محمد الدوسري", true);
const chief = P("dp-pr", "عبدالرحمن خالد السبيعي", false);
const khaled = P("dp-1", "خالد عبدالله العمر", false);
// المثالُ نفسُه في وثيقة الرؤية: «بإعداد قائدة لجنة الفعاليات شيماء ونائبها ريان»
const shaima = P("dp-2", "شيماء أحمد الخالدي", true);
const rayan = P("dp-2d", "ريان محمد العلي", false);
const faisal = P("dp-3", "فيصل ناصر السالم", false);
// لجنةٌ خلا مقعدُ قائدها: نائبتُها تكتب وحدها
const lama = P("dp-9d", "لمى سعد الحربي", true);
const reem = P("dp-4", "ريم سعد الأحمد", true);
const sara = P("dp-5", "سارة علي المطيري", true);
const munira = P("dp-6", "منيرة سالم الشهري", true);
const PEOPLE = [haya, chief, khaled, shaima, rayan, faisal, lama, reem, sara, munira];

const U = (key: string, name: string, lead: string, writers: [ReportPerson, string][]): OrgUnit =>
  ({ key, name, lead, writers: writers.map(([p, seat]) => ({ id: p.id, seat })) });
const UNITS: OrgUnit[] = [
  U("c:37", "الإدارة التنفيذية", "E", [[haya, "E"]]),
  U("c:15", "إدارة الموارد البشرية", "A", [[sara, "A"]]),
  U("c:16", "إدارة الضمان والجودة", "A", [[munira, "A"]]),
  U("c:7", "لجنة التصوير", "L", [[khaled, "L"]]),
  U("c:4", "لجنة الفعاليات", "L", [[shaima, "L"], [rayan, "D"]]),
  U("c:3", "لجنة التأليف", "L", [[faisal, "L"]]),
  U("c:9", "لجنة البرمجة", "L", [[lama, "D"]]),
  U("d:2", "قسم الإنتاج الإعلامي", "H", [[reem, "H"]]),
];
const ORG: Org = {
  units: new Map(UNITS.map((u) => [u.key, u])),
  holders: new Map<string, string[]>([
    ["ceo", [haya.id]], ["president", [chief.id]],
    ...UNITS.map((u) => [u.key, u.writers.filter((w) => w.seat !== "D").map((w) => w.id)] as [string, string[]]),
  ]),
  people: new Map(PEOPLE.map((p) => [p.id, p])),
  execKey: "c:37",
};

type DemoReport = RawReport & { doc: ReportDoc };
type Store = { reports: DemoReport[]; seq: number };

const day = (now: number, offset: number) => {
  const [y, m, d] = riyadhDay(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
};
const shift = (iso: string, offset: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + offset * 86_400_000).toISOString().slice(0, 10);
const at = (iso: string, hour = 20) => `${iso}T${String(hour - 3).padStart(2, "0")}:00:00Z`;
const month = (now: number, back: number) => {
  const [y, m] = riyadhDay(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - back, 1)).toISOString().slice(0, 7);
};
/** آخرُ يومٍ في الشهر: موعدُ الشهريّ الآليّ */
const lastDay = (period: string) => {
  const [y, m] = period.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};
const label = (period: string) => periodLabel(period) ?? period;

type NoId = { [K in ReportBlock["kind"]]: Omit<Extract<ReportBlock, { kind: K }>, "id"> }[ReportBlock["kind"]];
const B = (b: NoId, i: number): ReportBlock => ({ ...b, id: `b${i}` } as ReportBlock);

/** تقريرٌ مكتملٌ بكلّ أنواع الكتل — ما يراه محمد مرسومًا */
function fullDoc(unit: string): ReportDoc {
  return {
    blocks: [
      B({ kind: "heading", text: "ما أنجزناه هذا الشهر" }, 1),
      B({ kind: "text", text: `غطّت ${unit} ست فعاليات للنادي هذا الشهر، أبرزها ركن أدِيب في معرض القهوة وليلة الشعر. ورتّبنا أرشيف الصور في مجلّد مشترك مسمّى بالتاريخ والفعالية، فصار الوصول لأي لقطة أسرع على اللجان كلها.` }, 2),
      B({ kind: "figures", items: [{ value: "6", label: "تغطيات" }, { value: "340", label: "صورة منشورة" }, { value: "4", label: "أعضاء جدد" }, { value: "92%", label: "حضور الاجتماعات" }] }, 3),
      B({ kind: "image", src: "/story/assets/bts/04.webp", caption: "من كواليس تغطية ليلة الشعر." }, 4),
      B({ kind: "heading", text: "ما واجهناه" }, 5),
      B({ kind: "text", text: "تعطّلت كاميرا اللجنة أسبوعًا كاملًا فاستعرنا كاميرا من قسم الإنتاج الإعلامي، وتأخّر تسليم صور ورشة الإضاءة يومين بسبب ذلك." }, 6),
      B({ kind: "heading", text: "خطّة الشهر القادم" }, 7),
      B({ kind: "text", text: "تدريب الأعضاء الجدد على الإضاءة في ورشة داخلية، وتغطية ركن «عشها بالعربي» في اليوم العالمي للغة العربية، وتجهيز ألبوم نهاية الفصل." }, 8),
      B({ kind: "image", src: "/story/assets/bts/07.webp", caption: "تجهيز الإضاءة قبل التصوير." }, 9),
    ],
  };
}

/**
 * **القائمةُ والجدول** (محمد ٢٠٢٦-١٢-٠٨): بندٌ يلتفّ سطرين، وجدولٌ قصير، ثمّ جدولٌ طويلٌ يعبر إلى الصفحة التالية فيتكرّر رأسُه فوقها
 */
function listTableDoc(): ReportDoc {
  const nov = (d: number) => `${d} نوفمبر 2026`;
  const log: [string, number, string, string][] = [
    ["ليلة الشعر", 2, "4", "120"], ["ورشة الإضاءة", 5, "2", "36"], ["ركن أدِيب في معرض القهوة", 7, "6", "210"], ["لقاء الأعضاء الجدد", 9, "3", "48"],
    ["جلسة تقييم الصور", 12, "2", "40"], ["مسابقة صورة الأسبوع", 14, "1", "12"], ["حفل التكريم الشهري", 16, "5", "150"], ["ورشة التصوير بالجوال", 18, "2", "44"],
    ["زيارة قسم الإنتاج الإعلامي", 20, "3", "30"], ["تغطية اجتماع الإدارة التنفيذية", 21, "1", "18"], ["أمسية القصة القصيرة", 23, "4", "96"],
    ["تصوير بورتريه أعضاء النادي", 25, "3", "64"], ["معرض صور الفصل", 27, "6", "180"], ["تجهيز ألبوم نهاية الفصل", 29, "2", "300"], ["جلسة تقييم الشهر", 30, "2", "24"],
  ];
  return {
    blocks: [
      B({ kind: "heading", text: "أنشطة الشهر" }, 1),
      B({ kind: "list", items: ["ورشة الإضاءة", "تغطية معرض القهوة", "جلسة تقييم الصور",
        "تجهيز ألبوم نهاية الفصل مع لجنة الفعاليات، وتسليمه للإدارة التنفيذية قبل نهاية الشهر حتى يدخل في التقرير السنوي"] }, 2),
      B({ kind: "heading", text: "الحضور" }, 3),
      B({ kind: "table", cols: ["النشاط", "التاريخ", "عدد الحضور"], rows: [["ورشة الإضاءة", nov(12), "18"], ["تغطية معرض القهوة", nov(19), "7"], ["جلسة تقييم الصور", nov(26), "14"]] }, 4),
      B({ kind: "text", text: "زاد الحضور في ورشة الإضاءة عن المتوقع، فنقترح تكرارها الشهر القادم في قاعة أكبر." }, 5),
      B({ kind: "heading", text: "سجل التغطيات" }, 6),
      B({ kind: "table", cols: ["التغطية", "اليوم", "المصورون", "الصور المسلّمة"], rows: log.map(([a, d, c, n]) => [a, nov(d), c, n]) }, 7),
    ],
  };
}

const prepared = (key: string) => ORG.units.get(key)!.writers.map((w) => ({ ...w }));

function seed(now: number): Store {
  const blank = {
    requestId: null, auto: false, period: null, authorId: null, authorSeat: null, pages: null, sentAt: null, dueOn: null, extended: false,
    verdict: null, verdictNote: null, verdictAt: null, remindedAt: null, toSeat: "ceo", preparedBy: null, readAt: null, readBy: null,
    doc: { blocks: [] } as ReportDoc,
  } as const;
  const r = (x: Partial<DemoReport> & Pick<DemoReport, "id" | "kind" | "title" | "unitKey" | "status">): DemoReport => {
    const u = ORG.units.get(x.unitKey)!;
    return { ...blank, unitName: u.name, updatedAt: at(day(now, -1)), ...x };
  };

  /**
   * **الشهريُّ الآليُّ لثلاثة شهور** (يوم ٢٥، موعدُه آخرُ الشهر): الشهرُ الماضي بكلّ حالاته (في موعده وحُكم، متأخّرٌ ينتظر الحكم، مسوّدةٌ
   * فات موعدُها، مُمدَّدٌ، أُعفيت، وتقريرُ الإدارة التنفيذيّة إلى رئيس أدِيب)، والشهران قبله لسجلّ التسليم.
   */
  const cycle = (back: number, rid: string, states: Record<string, Partial<DemoReport>>) => {
    const period = month(now, back);
    const due = lastDay(period);
    const title = `التقرير الشهري ل${label(period)}`;
    return UNITS.map((u) => {
      const s = states[u.key] ?? {};
      const { sentOffset, ...rest } = s as Partial<DemoReport> & { sentOffset?: number };
      const sent = sentOffset !== undefined ? at(shift(due, sentOffset), 19) : null;
      return r({
        id: `${rid}-${u.key}`, requestId: rid, auto: true, kind: "monthly", title, period, unitKey: u.key, dueOn: due,
        toSeat: u.lead === "E" ? "president" : "ceo",
        ...(sent ? { status: "sent", sentAt: sent, pages: 2, doc: fullDoc(u.name), preparedBy: prepared(u.key), authorId: u.writers[0].id, authorSeat: u.writers[0].seat }
          : { status: "requested" }),
        ...rest,
      } as DemoReport);
    });
  };
  const ok = (offset: number, judged?: string): Partial<DemoReport> & { sentOffset: number } =>
    ({ sentOffset: offset, ...(judged ? { verdict: "delivered" as ReportVerdict, verdictAt: at(judged, 11) } : {}) });

  const prev = month(now, 1);
  const dueP = lastDay(prev);
  const m1 = cycle(1, "dq-m1", {
    "c:7": ok(-1, shift(dueP, 2)),
    // متأخّرٌ يومين، أعدّته القائدةُ ونائبُها، وينتظر حكمَ الرئيسة
    "c:4": { sentOffset: 2 } as Partial<DemoReport>,
    // فات موعدُها ولم تُرسل: النائبةُ وحدها تكتبه
    "c:9": { status: "draft", authorId: lama.id, authorSeat: "D", doc: { blocks: fullDoc("لجنة البرمجة").blocks.slice(0, 2) } },
    // مُدّد له وحده أربعةَ أيّامٍ من اليوم
    "c:3": { status: "draft", authorId: faisal.id, authorSeat: "L", dueOn: day(now, 4), extended: true, doc: { blocks: [B({ kind: "heading", text: "ما أنجزناه" }, 1)] } },
    "d:2": { verdict: "exempt", verdictNote: "عندها اختبارات نهائية هذا الأسبوع", verdictAt: at(shift(dueP, 1), 12) },
    "c:15": ok(0),
    "c:16": ok(-2, shift(dueP, 1)),
    // تقريرُ الإدارة التنفيذيّة إلى رئيس أدِيب، متأخّرٌ يومًا ينتظر حكمَه
    "c:37": { sentOffset: 1 } as Partial<DemoReport>,
  });
  const dueO = lastDay(month(now, 2));
  const m2 = cycle(2, "dq-m2", {
    "c:37": ok(-1, shift(dueO, 3)), "c:15": ok(0, shift(dueO, 2)), "c:16": ok(-3, shift(dueO, 2)), "c:7": ok(-2, shift(dueO, 2)),
    "c:4": ok(0, shift(dueO, 2)), "c:3": ok(3, shift(dueO, 5)), "d:2": ok(-1, shift(dueO, 2)),
    "c:9": { verdict: "missed", verdictNote: "لم يصل حتى نهاية الأسبوع", verdictAt: at(shift(dueO, 7), 10) },
  });
  const dueS = lastDay(month(now, 3));
  const m3 = cycle(3, "dq-m3", Object.fromEntries(UNITS.map((u) => [u.key, u.key === "c:4" ? ok(1, shift(dueS, 3)) : ok(-1, shift(dueS, 2))])));

  const OTHER = "تقرير ركن عشها بالعربي";
  return {
    seq: 100,
    reports: [
      // طلبٌ بيد الرئيسة: موعدُه بعد ثلاثة أيّام
      r({ id: "dr-a1", requestId: "dq-2", kind: "other", title: OTHER, unitKey: "c:7", dueOn: day(now, 3), status: "draft", authorId: khaled.id, authorSeat: "L",
        doc: { blocks: [B({ kind: "heading", text: "تجهيز الركن" }, 1)] }, updatedAt: at(day(now, 0), 13) }),
      r({ id: "dr-a2", requestId: "dq-2", kind: "other", title: OTHER, unitKey: "c:4", dueOn: day(now, 3), status: "requested" }),
      // ما لم يُطلب: إلى الرئيسة وقد قرأته (إيصالُ القراءة)
      r({ id: "dr-u1", kind: "other", title: "تقرير ورشة الإضاءة", unitKey: "c:7", period: prev, status: "sent", authorId: khaled.id, authorSeat: "L",
        toSeat: "ceo", preparedBy: prepared("c:7"), pages: 1, sentAt: at(day(now, -3), 17), readAt: at(day(now, -1), 9), readBy: haya.id,
        doc: { blocks: [B({ kind: "text", text: "أقامت اللجنة ورشة إضاءة لأعضائها حضرها اثنا عشر عضوًا، وقدّمها المصوّر حسن الخالدي." }, 1), B({ kind: "image", src: "/story/assets/bts/05.webp", caption: "" }, 2)] } }),
      // من لجنة الفعاليات إلى قائد لجنة التصوير، لم يقرأه بعد («وصلتك» عنده)
      r({ id: "dr-u2", kind: "other", title: "تقرير التعاون في تغطية ليلة الشعر", unitKey: "c:4", status: "sent", authorId: shaima.id, authorSeat: "L",
        toSeat: "c:7", preparedBy: prepared("c:4"), pages: 1, sentAt: at(day(now, -1), 21),
        doc: { blocks: [B({ kind: "heading", text: "ما اتفقنا عليه" }, 1), B({ kind: "text", text: "تغطّي لجنة التصوير ليالي الشعر كلها هذا الفصل، وتجهّز لجنة الفعاليات الإضاءة والمكان قبلها بساعة." }, 2)] } }),
      // «لي وحدي»: مسوّدةُ النائب لنفسه، لا تراها قائدتُه
      r({ id: "dr-u3", kind: "other", title: "ملاحظاتي على ورشة الإلقاء", unitKey: "c:4", status: "draft", authorId: rayan.id, authorSeat: "D", toSeat: "self",
        doc: { blocks: [B({ kind: "text", text: "الحضور أقل من المتوقع، والوقت ضيّق على التمارين." }, 1)] } }),
      // أرسله القائدُ إلى الرئيسة ولم تقرأه بعد
      r({ id: "dr-u4", kind: "other", title: "تقرير تغطية معرض القهوة", unitKey: "c:7", period: prev, status: "sent", authorId: khaled.id, authorSeat: "L",
        toSeat: "ceo", preparedBy: prepared("c:7"), pages: 1, sentAt: at(day(now, -2), 18),
        doc: { blocks: [B({ kind: "text", text: "غطّت اللجنة ركن أدِيب في معرض القهوة يومين كاملين." }, 1)] } }),
      // القائمةُ والجدول (٢٠٢٦-١٢-٠٨): مسوّدةٌ في المصمّم (`as=leader`)، ومرسَلٌ في صفحة التقرير (`as=ceo`)
      r({ id: "dr-l1", kind: "other", title: "تقرير أنشطة اللجنة وحضورها", unitKey: "c:7", period: prev, status: "draft", authorId: khaled.id, authorSeat: "L",
        toSeat: "ceo", doc: listTableDoc(), updatedAt: at(day(now, 0), 15) }),
      r({ id: "dr-l2", kind: "other", title: "تقرير أنشطة اللجنة وحضورها", unitKey: "c:7", period: prev, status: "sent", authorId: khaled.id, authorSeat: "L",
        toSeat: "ceo", preparedBy: prepared("c:7"), pages: 2, sentAt: at(day(now, -1), 16), doc: listTableDoc() }),
      // صورةٌ طوليّة وصورةٌ مربّعة: تظهران كاملتين في الورقة لا جزءًا منهما (٢٠٢٦-١٢-٠٨)
      r({ id: "dr-l3", kind: "other", title: "تقرير بصورة طولية", unitKey: "c:7", period: prev, status: "sent", authorId: khaled.id, authorSeat: "L",
        toSeat: "ceo", preparedBy: prepared("c:7"), pages: 2, sentAt: at(day(now, -1), 18), doc: { blocks: [
          B({ kind: "text", text: "صورة طولية من تغطية الشهر، ثم صورة مربعة بعدها." }, 1),
          B({ kind: "image", src: "/story/assets/ch2/07.webp", caption: "صورة طولية." }, 2),
          B({ kind: "image", src: "/story/assets/bts/04.webp", caption: "صورة مربعة." }, 3),
        ] } }),
      ...m1, ...m2, ...m3,
    ],
  };
}

/** الذاكرةُ على `globalThis`: تبقى بين الطلبات وبين إعادات التحميل الساخن في التطوير */
function store(now: number): Store {
  const g = globalThis as unknown as { __adeebReportsDemo5?: Store };
  if (!g.__adeebReportsDemo5) g.__adeebReportsDemo5 = seed(now);
  return g.__adeebReportsDemo5;
}

const WHO: Record<DemoAs, ReportPerson> = { ceo: haya, president: chief, leader: khaled, deputy: rayan, qa: munira };
function viewerOf(as: DemoAs): ReportsViewer {
  return viewerFrom(ORG, WHO[as], as === "ceo" || as === "president" || as === "qa");
}

export function demoReports(as: DemoAs, now: number): ReportsData {
  const v = viewerOf(as);
  const s = store(now);
  const list = s.reports.filter((r) => canSee(r, v, ORG)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return {
    viewer: v, reports: list.map((r) => shapeRow(r, v, ORG, now)),
    recipients: v.ceo ? recipientsOf(ORG, v.id) : [], seats: v.units.length ? seatOptions(ORG) : [],
    log: v.logs ? buildLog(s.reports, ORG, now) : null, error: null, pending: false,
  };
}

export function demoReport(id: string, as: DemoAs, now: number): { report: ReportFull | null; viewer: ReportsViewer; seats: ReportsData["seats"] } {
  const v = viewerOf(as);
  const r = store(now).reports.find((x) => x.id === id);
  return { report: r && canSee(r, v, ORG) ? { ...shapeRow(r, v, ORG, now), doc: r.doc, images: {} } : null, viewer: v, seats: v.units.length ? seatOptions(ORG) : [] };
}

/* ── الأفعالُ في الذاكرة: قواعدُ دوالّ القاعدة نفسُها (`reports_02_vision`) ─────────────────── */

type Out = { ok: boolean; message: string; id?: string };
const find = (now: number, id: string) => store(now).reports.find((x) => x.id === id);

/** إيصالُ القراءة: شاغلُ المقعد المستلم، أوّلَ مرّة، لما أُرسل ولم يُطلب — `mark_report_read` */
export function demoMarkRead(as: DemoAs, id: string, now: number) {
  const v = viewerOf(as);
  const r = find(now, id);
  if (!r || r.requestId || r.status !== "sent" || r.readAt || r.toSeat === "self" || !v.seats.includes(r.toSeat) || writesUnit(r, v, ORG)) return;
  Object.assign(r, { readAt: new Date(now).toISOString(), readBy: v.id });
}

export function demoRequest(as: DemoAs, input: { kind: ReportKind; title: string; period: string | null; dueOn: string | null; to: string[] }, now: number): Out {
  if (as !== "ceo") return { ok: false, message: "طلبُ التقارير للرئيسة التنفيذية وحدها." };
  const s = store(now);
  const rid = `dq-${++s.seq}`;
  let n = 0;
  for (const id of input.to) {
    const u = UNITS.find((x) => x.writers[0]?.id === id);
    if (!u || u.key === ORG.execKey) continue;
    s.reports.unshift({
      id: `dr-${++s.seq}`, requestId: rid, auto: false, kind: input.kind, title: input.title, period: input.period, unitKey: u.key, unitName: u.name,
      authorId: id, authorSeat: u.writers[0].seat, status: "requested", doc: { blocks: [] }, pages: null, sentAt: null, updatedAt: new Date(now).toISOString(),
      dueOn: input.dueOn, extended: false, verdict: null, verdictNote: null, verdictAt: null, remindedAt: null, toSeat: "ceo", preparedBy: null, readAt: null, readBy: null,
    });
    n++;
  }
  return n ? { ok: true, message: "وصل الطلب." } : { ok: false, message: "اختر من يُطلب منه التقرير." };
}

/** المقعدُ يصحّ لهذه الوحدة؟ — `_report_check_seat` */
function seatProblem(seat: string, unitKey: string): string | null {
  if (seat === unitKey || (seat === "ceo" && unitKey === ORG.execKey) || seat === ORG.execKey) return "هذا مقعدك، اختر غيره.";
  if (seat !== "self" && seat !== "ceo" && seat !== "president" && !ORG.units.has(seat)) return "اختر لمن يوصل التقرير.";
  return null;
}

export function demoSave(as: DemoAs, input: { id: string | null; unit: string | null; kind: ReportKind; title: string; period: string | null; doc: ReportDoc; toSeat: string | null }, now: number): Out {
  const v = viewerOf(as);
  const s = store(now);
  const doc = cleanDoc(input.doc);
  if (!input.id) {
    const unit = v.units.find((u) => u.key === input.unit);
    if (!unit) return { ok: false, message: "اختر الوحدة التي تكتب تقريرها." };
    const toSeat = input.toSeat ?? (unit.seat === "E" ? "president" : "ceo");
    const bad = seatProblem(toSeat, unit.key);
    if (bad) return { ok: false, message: bad };
    const id = `dr-${++s.seq}`;
    s.reports.unshift({
      id, requestId: null, auto: false, kind: input.kind, title: input.title, period: input.period, unitKey: unit.key, unitName: unit.name,
      authorId: v.id, authorSeat: unit.seat, status: "draft", doc, pages: null, sentAt: null, updatedAt: new Date(now).toISOString(), dueOn: null,
      extended: false, verdict: null, verdictNote: null, verdictAt: null, remindedAt: null, toSeat, preparedBy: null, readAt: null, readBy: null,
    });
    return { ok: true, message: "حُفظت المسوّدة.", id };
  }
  const r = find(now, input.id);
  if (!r) return { ok: false, message: "لم نعثر على التقرير." };
  if (!canWrite(r, v, ORG)) return { ok: false, message: "ما تكتب في هذا التقرير." };
  if (r.status === "sent") return { ok: false, message: "أُرسل التقرير، فلا يُعدَّل." };
  if (r.verdict) return { ok: false, message: "حُكم على هذا التقرير، فلا يُرسل." };
  if (!r.requestId && input.toSeat && input.toSeat !== r.toSeat) {
    if (input.toSeat === "self" && r.authorId && r.authorId !== v.id) return { ok: false, message: "«لي وحدي» لمن فتح التقرير وحده." };
    const bad = seatProblem(input.toSeat, r.unitKey);
    if (bad) return { ok: false, message: bad };
  }
  const seat = v.units.find((u) => u.key === r.unitKey)?.seat ?? null;
  Object.assign(r, { title: input.title, doc, status: "draft", updatedAt: new Date(now).toISOString(), authorId: r.authorId ?? v.id, authorSeat: r.authorSeat ?? seat },
    r.requestId ? {} : { kind: input.kind, period: input.period, toSeat: input.toSeat ?? r.toSeat });
  return { ok: true, message: "حُفظت المسوّدة.", id: r.id };
}

export function demoSend(as: DemoAs, id: string, pages: number, now: number): Out {
  const v = viewerOf(as);
  const r = find(now, id);
  if (!r) return { ok: false, message: "لم نعثر على التقرير." };
  if (!canWrite(r, v, ORG)) return { ok: false, message: "ما تكتب في هذا التقرير." };
  if (r.status === "sent") return { ok: false, message: "أُرسل التقرير من قبل." };
  if (!r.doc.blocks.length) return { ok: false, message: "التقرير فارغ، أضف له محتوى أوّل." };
  if (r.verdict) return { ok: false, message: "حُكم على هذا التقرير، فلا يُرسل." };
  const preparedBy = r.toSeat === "self" ? [{ id: r.authorId ?? v.id, seat: r.authorSeat ?? "L" }] : prepared(r.unitKey);
  Object.assign(r, { status: "sent", sentAt: new Date(now).toISOString(), pages, updatedAt: new Date(now).toISOString(), preparedBy });
  return { ok: true, message: r.toSeat === "self" ? "حُفظ التقرير في الأرشيف." : "وصل تقريرك." };
}

/** الحكمُ والتذكيرُ والتمديدُ لشاغل المقعد المستلم، على ما طُلب، لا على ما تكتبه وحدتُه */
function judgeable(as: DemoAs, id: string, now: number): DemoReport | string {
  const v = viewerOf(as);
  const r = find(now, id);
  if (!r) return "لم نعثر على التقرير.";
  if (!v.seats.includes(r.toSeat)) return "هذا لمن يصله التقرير وحده.";
  if (!r.requestId) return "لا حكم على تقريرٍ لم يُطلب.";
  if (writesUnit(r, v, ORG)) return "ما تحكم على تقريرك.";
  return r;
}

export function demoJudge(as: DemoAs, id: string, verdict: ReportVerdict | null, note: string, now: number): Out {
  const r = judgeable(as, id, now);
  if (typeof r === "string") return { ok: false, message: r };
  if (verdict === "delivered" && r.status !== "sent") return { ok: false, message: "لم يُرسل التقرير بعد، فلا يُحكم بتسليمه." };
  Object.assign(r, verdict
    ? { verdict, verdictNote: note.trim() || null, verdictAt: new Date(now).toISOString() }
    : { verdict: null, verdictNote: null, verdictAt: null });
  return { ok: true, message: verdict ? "حُفظ الحكم." : "رُفع الحكم." };
}

/** «ذكّره»: مرّةٌ في اليوم بيوم الرياض */
export function demoRemind(as: DemoAs, id: string, now: number): Out {
  const r = judgeable(as, id, now);
  if (typeof r === "string") return { ok: false, message: r };
  if (r.status === "sent") return { ok: false, message: "أُرسل التقرير، فلا يُعدَّل." };
  if (r.verdict) return { ok: false, message: "حُكم على هذا التقرير، فلا يُرسل." };
  if (r.remindedAt && riyadhDay(+new Date(r.remindedAt)) === riyadhDay(now)) return { ok: false, message: "ذكّرته اليوم، والتذكير مرّة في اليوم." };
  r.remindedAt = new Date(now).toISOString();
  return { ok: true, message: "وصله التذكير." };
}

/** «مدّد الموعد»: يومٌ لا ماضٍ وبعد موعده */
export function demoExtend(as: DemoAs, id: string, dueOn: string, now: number): Out {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) return { ok: false, message: "اختر الموعد الجديد." };
  if (dueOn < riyadhDay(now)) return { ok: false, message: "الموعد فات، اختر يومًا قادمًا." };
  const r = judgeable(as, id, now);
  if (typeof r === "string") return { ok: false, message: r };
  if (r.status === "sent") return { ok: false, message: "وصل التقرير، فلا موعد يُمدّد." };
  if (r.verdict) return { ok: false, message: "حُكم على هذا التقرير، فلا يُمدّد موعده." };
  if (r.dueOn && dueOn <= r.dueOn) return { ok: false, message: "اختر يومًا بعد موعده الحالي." };
  Object.assign(r, { dueOn, extended: true });
  return { ok: true, message: "مُدّد الموعد، ووصله إشعار." };
}

/** مستندٌ فارغٌ بكتلتين يبدأ بهما من يفتح تقريرًا لأوّل مرّة */
export const starterDoc = (): ReportDoc => ({ blocks: [newBlock("heading"), newBlock("text")] });
