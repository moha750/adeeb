"use client";

/**
 * **مصمّمُ التقرير** على قالب «مساحة العمل» (المنضدة `look="b"`، كغرفة البيانات): التحريرُ في عمودٍ، والتقريرُ مرسومًا صفحاتٍ في
 * المنضدة بجانبه كما سيُنزَّل PDF — يُعاد رسمُه بعد كلّ وقفةٍ في الكتابة. **صفحةٌ واحدةٌ بلا مبدّل** (محمد ٢٠٢٦-١٢-٠٧): «عن التقرير»
 * أوّلًا (نوعُه وشهرُه، ووحدتُه لمن يكتب لأكثر من وحدة، وعنوانُه) ثمّ «المحتوى» تحته في العمود نفسه (الكتلُ قطعٌ تُطوى وتُفتح وتُسحب:
 * عنوان، ونص، وقائمة، وجدول، وأرقام، وصورة). وفي الجوّال مبدّلٌ واحد: «التقرير» و«المعاينة».
 * والالتزام: «أرسل التقرير» لما يذهب إلى مقعد، و«احفظه في الأرشيف» لما هو «لي وحدي»، و«حفظ كمسوّدة». وقبل الإرسال نافذةُ تأكيد:
 * ما يُرسَل لا يُعدَّل، ومن يصله ما طُلب يحكم عليه.
 * **ورؤيةُ محمد (٢٠٢٦-١٢-٠٧)**: القائدُ ونائبُه يكتبان التقريرَ نفسَه، فالغلافُ يقول «بإعداد» بهما (البند ٤)؛ وما لم يُطلب يختار كاتبُه
 * **لمن يذهب** («إلى»: الرئيسة التنفيذية، رئيس أدِيب، أيّ قائد لجنة أو إدارة أو منسّق قسم، أو «لي وحدي»، البند ١).
 */
import { Fragment, useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnchoredPopover, Field, FieldCount, Select, Textarea, overBy, overMessage } from "@adeeb/design-system";
import { Archive, Article, CalendarBlank, ChartBar, Columns, FileText, Files, Flask, ImageSquare, PaperPlaneTilt, Rows, Table, TextAa, TextAlignRight, UserCircle, UsersThree } from "@phosphor-icons/react";
import { Info as InfoIcon, Plus, Trash } from "@/app/_components/glyphs";
import { useToast } from "@/app/dashboard/_components/ToastProvider";
import { fmtDateOnly } from "@/lib/dates";
import { arCount, type ArForms } from "@/lib/arabicCount";
import {
  BLOCK_LABEL, REPORT_BLOCKS_MAX, REPORT_CAPTION_MAX, REPORT_FIGURES_MAX, REPORT_FIGURE_LABEL_MAX, REPORT_FIGURE_VALUE_MAX, REPORT_HEADING_MAX,
  REPORT_IMAGES_MAX, REPORT_LIST_ITEM_MAX, REPORT_LIST_MAX, REPORT_TABLE_CELL_MAX, REPORT_TABLE_COLS_MAX, REPORT_TABLE_COLS_MIN, REPORT_TABLE_ROWS_MAX,
  REPORT_TEXT_MAX, REPORT_TITLE_MAX, blockFilled, listItems, tableShape, blockProblem, imageShown, latinize, newBlock, shownBlocks,
  type ImageUrls, type ReportBlock, type ReportBlockKind, type ReportDoc, type ReportPaper,
} from "@/lib/reports/doc";
import { countReportPages, renderReport } from "@/lib/reports/paper";
import { shrinkImage } from "@/lib/reports/image";
import type { ReportFull, ReportSeatOption, ReportsViewer } from "@/app/dashboard/reports/data";
import { requestReportImageUpload, saveReport, sendReport } from "@/app/dashboard/reports/actions";
import { KIND_COVER, KIND_LABEL, KIND_VALUES, SELF_SEAT, periodLabel, preparedLine, suggestTitle, type ReportKind } from "@/app/dashboard/reports/vocab";
import { AdButton, AdConfirm, AdEmpty, AdGroupTitle, AdIconButton, AdNote } from "../primitives";
import { AdImageField, FormRepeatItem, FormSection } from "../form";
import { fmtDayFull } from "../format";
import { WorkBlock, WorkRoom, useLeaveGuard } from "../workspace";
import { SortArea, SortGrip, SortItem, useSortItem, useSortNode } from "../reorder";

const AR_PAGE: ArForms = ["صفحة واحدة", "صفحتان", "صفحات", "صفحةً"];
const PREVIEW_K = 0.42;
const PREVIEW_WAIT = 650;

const ADDS: { kind: ReportBlockKind; label: string }[] = [
  { kind: "heading", label: "عنوان" },
  { kind: "text", label: "نص" },
  { kind: "list", label: "قائمة" },
  { kind: "table", label: "جدول" },
  { kind: "figures", label: "أرقام" },
  { kind: "image", label: "صورة" },
];

/**
 * **رسمُ الكتلة على الورقة مصغّرًا** — ما يُختار به في لوح الإضافة: الشخصُ يرى شكلَ ما سيضيفه قبل أن يضيفه، فلا يقرأ ستّةَ أسماءٍ
 * ويخمّن (محمد ٢٠٢٦-١٢-٠٨: الأزرارُ الستّة في سطرين «تجعل الشخص يتوه»). خطوطٌ بحبر الهويّة لا صور، فتتبع الداكن وحدها.
 */
const SKETCH: Record<ReportBlockKind, React.ReactNode> = {
  heading: <><span className="ad-addk-h" /><i /><i data-w="s" /></>,
  text: <><i /><i /><i /><i data-w="s" /></>,
  list: <><span className="ad-addk-li"><i /></span><span className="ad-addk-li"><i data-w="m" /></span><span className="ad-addk-li"><i data-w="s" /></span></>,
  table: <span className="ad-addk-tb">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</span>,
  figures: <span className="ad-addk-fg"><span><i /></span><span><i /></span></span>,
  image: <span className="ad-addk-im"><ImageSquare /></span>,
};

/** **لوحُ الإضافة**: زرٌّ واحدٌ بعرض القسم (زرُّ «إضافة فصل» في محرّر الخبر نفسُه) يفتح ستَّ بطاقات، في كلٍّ رسمُ الكتلة واسمُها */
function AddPicker({ onAdd }: { onAdd: (k: ReportBlockKind) => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const id = useId();
  return (
    <span ref={wrap} id={id} className="ad-wblks-add">
      <AdButton variant="fill" icon={<Plus />} onClick={() => setOpen((o) => !o)}>أضف إلى التقرير</AdButton>
      <AnchoredPopover open={open} anchorRef={wrap} onDismiss={() => setOpen(false)} matchWidth align="start" className="ad-fpanel ad-addk" role="dialog" ariaLabelledby={id}>
        <div className="ad-addk-grid">
          {ADDS.map((a) => (
            <button key={a.kind} type="button" className="ad-addk-t" onClick={() => { setOpen(false); onAdd(a.kind); }}>
              <span className="ad-addk-p" data-k={a.kind} aria-hidden>{SKETCH[a.kind]}</span>
              <b>{a.label}</b>
            </button>
          ))}
        </div>
      </AnchoredPopover>
    </span>
  );
}

/** عنوانُ الكتلة مطويّةً ما يقوله أوّلُها (كالسؤال في منشئ الاستبيان)، وسطرُها نوعُها؛ والفارغةُ باسم نوعها خافتًا */
function titleOf(b: ReportBlock): string {
  if (b.kind === "figures") return b.items.filter((f) => f.value.trim()).map((f) => `${f.value} ${f.label}`.trim()).join("، ");
  if (b.kind === "image") return b.src ? b.caption.trim() || "صورة بلا تعليق" : "";
  if (b.kind === "list") return listItems(b.items).join("، ").slice(0, 90);
  if (b.kind === "table") return tableShape(b).cols.filter(Boolean).join("، ").slice(0, 90);
  return b.text.trim().slice(0, 90);
}

export function ReportEditorRoom({ report, viewer, seats, demo }: {
  /** التقريرُ بمستنده، أو لا شيء لتقريرٍ جديدٍ لم يُطلب */
  report: ReportFull | null;
  viewer: ReportsViewer;
  /** مقاعدُ «إلى» بأسماء شاغليها الآن (`seatOptions`) */
  seats: ReportSeatOption[];
  demo?: { as: string; q: string } | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const q = demo?.q ?? "";
  const requested = !!report?.requestId;
  const [title, setTitle] = useState(report?.title ?? "");
  const [kind, setKind] = useState<ReportKind>(report?.kind ?? "other");
  const [period, setPeriod] = useState(report?.period ?? "");
  const [unit, setUnit] = useState(report?.unitKey ?? viewer.units[0]?.key ?? "");
  const [blocks, setBlocks] = useState<ReportBlock[]>(() =>
    report?.doc.blocks.length ? report.doc.blocks : [newBlock("heading"), newBlock("text")]);
  const [open, setOpen] = useState<string | null>(() => (report?.doc.blocks.length ? null : blocks[0]?.id ?? null));
  const [confirm, setConfirm] = useState(false);
  /** الكتلةُ التي طُلب حذفُها وفيها ما كُتب: تُسأل قبل أن تُحذف (محمد ٢٠٢٦-١٢-٠٨ حذف واحدةً خطأً بين أزرار حذفٍ كثيرة) */
  const [dropping, setDropping] = useState<ReportBlock | null>(null);
  const [busy, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  /** روابطُ الصور: ما صكّه الخادمُ لما حُفظ، وما رُفع لتوّه يُرى من الجهاز نفسِه */
  const [photoUrls, setPhotoUrls] = useState<ImageUrls>(() => report?.images ?? {});
  /** الكتلُ التي تُرفع صورُها الآن: لا حفظَ حتى تصل */
  const [uploading, setUploading] = useState<ReadonlySet<string>>(() => new Set());
  const leave = useLeaveGuard((dirty || uploading.size > 0) && !busy);

  const myUnit = viewer.units.find((u) => u.key === (report?.unitKey ?? unit));
  const unitName = report?.unitName ?? myUnit?.name ?? "";
  const shownTitle = title || (requested ? "" : suggestTitle(kind, period || null));

  /**
   * **«إلى»** (البند ١): لما لم يُطلب يختاره كاتبُه، وبلا اختيارٍ الرئيسةُ التنفيذيّة (والإدارةُ التنفيذيّة إلى رئيس أدِيب). ولا يُرسَل إلى
   * مقعد وحدته نفسِها، و«لي وحدي» لمن فتحه وحده (`canPrivate`). والمطلوبُ مستلمُه مقعدُ طالبه، لا يُختار.
   */
  const ownE = myUnit?.seat === "E";
  /**
   * **«أرسله» أو «أحتفظ به لي»** (محمد ٢٠٢٦-١٢-٠٨: «إلى: لي وحدي» يُوقف القارئ، فالاحتفاظُ ليس إرسالًا): اختيارٌ أوّلَ القسم، ثمّ «إلى»
   * لمن يرسل وحده — **ويُختار فيه أكثرُ من مستلم** لما لم يُطلب (لا حكمَ عليه، فلكلٍّ قراءتُه). معاينةٌ تنتظر عينَ محمد: الحفظُ والإرسالُ
   * يحملان المستلمَ الأوّلَ وحده حتى يُبنى المستلمون المتعدّدون في القاعدة.
   */
  const canPrivate = report ? report.canPrivate : true;
  const [keep, setKeep] = useState(report?.toSeat === SELF_SEAT);
  const [toSeats, setToSeats] = useState<string[]>(report?.toSeat && report.toSeat !== SELF_SEAT ? [report.toSeat] : [ownE ? "president" : "ceo"]);
  const seatChoices = seats.filter((x) => x.key !== myUnit?.key && !(ownE && x.key === "ceo")).map((x) => ({ value: x.key, label: x.label, group: x.group }));
  const isSelf = keep;
  const toSeat = keep ? SELF_SEAT : toSeats[0] ?? "";
  const toLabel = report?.requestId ? report.toLabel
    : toSeats.map((k) => seatChoices.find((x) => x.value === k)?.label).filter(Boolean).join("، ").replace(/، ([^،]+)$/, " و$1");

  /** **من أعدّه** (البند ٤): القائدُ ونائبُه الآن، أو صاحبُه وحده في «لي وحدي» — الغلافُ يقول ما سيُحفظ ساعةَ الإرسال */
  const preparers = useMemo(() => (isSelf
    ? [{ name: viewer.name, female: viewer.female, seat: myUnit?.seat ?? "L" }]
    : myUnit?.writers ?? report?.preparers ?? []), [isSelf, viewer.name, viewer.female, myUnit, report?.preparers]);

  // يومُ الإرسال على الورقة: المعاينةُ تكتب اليومَ، فهو يومُ إرسالها إن أُرسلت الآن (محمد ٢٠٢٦-١٢-٠٨: كان يغيب حتى تُرسَل)
  const [today] = useState(() => fmtDayFull(new Date().toISOString()));
  const paper: ReportPaper = useMemo(() => ({
    title: shownTitle.trim() || "تقرير بلا عنوان",
    eyebrow: KIND_COVER[kind],
    unit: unitName,
    period: periodLabel(period || null),
    by: preparers.length ? preparedLine(preparers, unitName) : `بإعداد ${unitName}`,
    date: today,
    blocks: shownBlocks(blocks, photoUrls),
  }), [shownTitle, kind, unitName, period, preparers, blocks, photoUrls, today]);

  /* ── المعاينة: تُعاد بعد وقفةٍ في الكتابة، والأحدثُ يغلب ── */
  const [pages, setPages] = useState<string[]>([]);
  const [drawing, setDrawing] = useState(false);
  const seq = useRef(0);
  const urls = useRef<string[]>([]);
  const key = JSON.stringify(paper);
  useEffect(() => {
    const mine = ++seq.current;
    const doc = JSON.parse(key) as ReportPaper;
    const t = window.setTimeout(async () => {
      setDrawing(true);
      try {
        const blobs = await renderReport(doc, { k: PREVIEW_K });
        if (mine !== seq.current) return;
        urls.current.forEach((u) => URL.revokeObjectURL(u));
        urls.current = blobs.map((b) => URL.createObjectURL(b));
        setPages(urls.current);
      } catch (e) {
        console.error("[reports] preview", e);
      } finally {
        if (mine === seq.current) setDrawing(false);
      }
    }, PREVIEW_WAIT);
    return () => window.clearTimeout(t);
  }, [key]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  /* ── الكتل ── */
  const touch = () => setDirty(true);
  const patch = (id: string, p: Partial<ReportBlock>) => { setBlocks((bs) => bs.map((b) => (b.id === id ? ({ ...b, ...p } as ReportBlock) : b))); touch(); };
  const add = (k: ReportBlockKind) => {
    if (blocks.length >= REPORT_BLOCKS_MAX) { toast.error(`الحدّ ${REPORT_BLOCKS_MAX} كتلة.`); return; }
    if (k === "image" && blocks.filter((b) => b.kind === "image").length >= REPORT_IMAGES_MAX) { toast.error(`الحدّ ${REPORT_IMAGES_MAX} صورة.`); return; }
    const b = newBlock(k);
    setBlocks((bs) => [...bs, b]);
    setOpen(b.id);
    touch();
  };
  const remove = (id: string) => { setBlocks((bs) => bs.filter((b) => b.id !== id)); touch(); };
  const move = (from: string, to: string) => {
    setBlocks((bs) => {
      const i = bs.findIndex((b) => b.id === from), j = bs.findIndex((b) => b.id === to);
      if (i < 0 || j < 0) return bs;
      const next = [...bs];
      const [x] = next.splice(i, 1);
      next.splice(j, 0, x);
      return next;
    });
    touch();
  };
  const step = (i: number, dir: -1 | 1) => { const b = blocks[i + dir]; if (b) move(blocks[i].id, b.id); };

  /**
   * **الصورةُ تُصغَّر ثمّ تُرفع ساعةَ تُختار** (٢٠٢٦-١٢-٠٥، كملفّات المهامّ): رابطٌ موقَّعٌ يصكّه الخادم، فيرفعها الجهازُ إلى الدلو مباشرةً،
   * والكتلةُ تحفظ مسارَها وتُرى من الجهاز بلا انتظار. والمعاينةُ لا ترفع شيئًا: الصورةُ في ذاكرتها.
   */
  const onImage = async (id: string, file: File) => {
    let shrunk: Awaited<ReturnType<typeof shrinkImage>>;
    try { shrunk = await shrinkImage(file); }
    catch { toast.error("تعذّر قراءة الصورة، جرّب صورة أخرى."); return; }
    if (demo) { patch(id, { src: shrunk.url }); return; }
    setUploading((u) => new Set(u).add(id));
    try {
      const t = await requestReportImageUpload({ report: report?.id ?? null, type: shrunk.blob.type, size: shrunk.blob.size });
      if (!t.ok) { toast.error(t.message); return; }
      const res = await fetch(t.url, { method: "PUT", body: shrunk.blob, headers: { "content-type": shrunk.blob.type } });
      if (!res.ok) { toast.error("تعذّر رفع الصورة. حاول مجدّدًا."); return; }
      setPhotoUrls((u) => ({ ...u, [t.key]: shrunk.url }));
      patch(id, { src: t.key });
    } catch {
      toast.error("انقطع الاتصال أثناء الرفع. حاول مجدّدًا.");
    } finally {
      setUploading((u) => { const n = new Set(u); n.delete(id); return n; });
    }
  };

  /* ── الحفظ والإرسال ── */
  const filled = blocks.filter(blockFilled);
  const problem = blocks.map(blockProblem).find(Boolean) ?? null;
  const headOk = shownTitle.trim().length >= 2 && shownTitle.length <= REPORT_TITLE_MAX && !!unit;
  const canSave = headOk && !problem && uploading.size === 0;
  const canSend = canSave && filled.length > 0 && (requested || keep || toSeats.length > 0);
  const draft = () => ({
    demo: !!demo, as: demo?.as, id: report?.id ?? null, unit: report ? null : unit, kind, title: shownTitle.trim(),
    period: period || null, doc: { blocks } as ReportDoc, toSeat: requested ? null : toSeat,
  });

  const save = () => start(async () => {
    const r = await saveReport(draft());
    if (!r.ok) { toast.error(r.message); return; }
    toast.success(r.message);
    setDirty(false);
    if (!report && r.id) router.replace(`/dashboard/reports/${r.id}${q}`);
    else router.refresh();
  });

  const send = () => start(async () => {
    const pagesN = await countReportPages(paper);
    const r = await sendReport({ ...draft(), pages: pagesN });
    if (!r.ok) { toast.error(r.message); if (r.id && !report) router.replace(`/dashboard/reports/${r.id}${q}`); return; }
    toast.success(r.message);
    setDirty(false);
    setConfirm(false);
    // الصفحةُ نفسُها تصير تذكرتَه المفتوحة بعد الإرسال: تحديثٌ لا انتقال (الانتقالُ إلى الرابط نفسِه علّق الدوّارة)، والجديدُ ينتقل إلى رابطه
    if (report) router.refresh();
    else if (r.id) router.replace(`/dashboard/reports/${r.id}${q}`);
  });

  /* ── القسمان: «عن التقرير» ثمّ «المحتوى» ── */
  const lead = (
    <>
      {demo ? <AdNote tone="warn" icon={<Flask />} title="معاينة: بياناتٌ تجريبيّة">على جهاز التطوير وحده، والحفظ في ذاكرة الخادم. والصور لا تُرفع.</AdNote> : null}
      {requested && report ? (
        <AdNote tone={report.overdue ? "bad" : "info"} label={report.requestedBy ?? "مطلوب منك"}
          title={report.dueOn ? (report.overdue ? `فات موعده ${fmtDateOnly(report.dueOn)}` : `موعده ${fmtDateOnly(report.dueOn)}`) : "بلا موعد"}>
          {`${report.toLabel} ${report.toFemale ? "تحكم" : "يحكم"} عليه بعد ما يوصل${report.toFemale ? "ها" : "ه"}${report.preparers.length > 1 ? "، وتكتبه أنت وشريكك في الوحدة معًا" : ""}.`}
        </AdNote>
      ) : null}
    </>
  );

  const contentPane = (
    <FormSection icon={<Article />} title={`المحتوى (${blocks.length})`}>
      {blocks.length ? (
        <div className="ad-wblks">
          <SortArea list ids={blocks.map((b) => b.id)} total={blocks.length} nameOf={(id) => BLOCK_LABEL[blocks.find((b) => b.id === id)?.kind ?? "text"]}
            placeOf={(id) => blocks.findIndex((b) => b.id === id) + 1} onMove={move}>
            {blocks.map((b, i) => (
              <div key={b.id} className="ad-wblk-slot">
                <SortItem id={b.id} label={BLOCK_LABEL[b.kind]} n={i + 1} on prev={i > 0} next={i < blocks.length - 1} onStep={(dir) => step(i, dir)}>
                  <WorkBlock n={i + 1} title={titleOf(b) || BLOCK_LABEL[b.kind]} untitled={!titleOf(b)} sub={titleOf(b) ? BLOCK_LABEL[b.kind] : undefined /* الفارغُ عنوانُه نوعُه، فلا يتكرّر تحته (المدير ٢٠٢٦-١٢-٠٦) */} warn={open === b.id ? undefined : blockProblem(b) ?? undefined}
                    open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)}
                    acts={<span className="ad-wblk-foot-full"><AdButton variant="danger-fill" icon={<Trash />} onClick={() => (blockFilled(b) ? setDropping(b) : remove(b.id))}>{`حذف ال${BLOCK_LABEL[b.kind]}`}</AdButton></span>}>
                    <BlockFields b={b} shown={b.kind === "image" ? imageShown(b.src, photoUrls) : null} busy={uploading.has(b.id)}
                      patch={(p) => patch(b.id, p)} onImage={(f) => void onImage(b.id, f)} />
                  </WorkBlock>
                </SortItem>
              </div>
            ))}
          </SortArea>
        </div>
      ) : <AdEmpty icon={<Article />} title="التقرير فارغ" desc="أضف عنوانًا أو نصًّا أو قائمة أو جدولًا أو أرقامًا أو صورة." />}
      <AddPicker onAdd={add} />
    </FormSection>
  );

  const aboutPane = (
    <FormSection icon={<InfoIcon />} title="عن التقرير" mark="required">
      <div className="form-grid">
        {requested ? null : (
          <>
            <Select label="النوع" icon={<Files />} options={KIND_VALUES.map((k) => ({ value: k, label: KIND_LABEL[k] }))} value={kind}
              onValueChange={(v) => { setKind(v as ReportKind); touch(); }} required />
            <Field label="الشهر" type="month" icon={<CalendarBlank />} innerIcon={<CalendarBlank />} placeholder="" value={period}
              onChange={(e) => { setPeriod(e.target.value); touch(); }} optional />
          </>
        )}
        {!report && viewer.units.length > 1 ? (
          <Select className="form-full" label="الوحدة" icon={<UsersThree />} options={viewer.units.map((u) => ({ value: u.key, label: u.name }))} value={unit}
            onValueChange={(v) => { setUnit(v); touch(); }} required />
        ) : null}
        <Field className="form-full" label="العنوان" icon={<FileText />} innerIcon={<FileText />} placeholder=""
          value={shownTitle} onChange={(e) => { setTitle(latinize(e.target.value)); touch(); }} count={{ max: REPORT_TITLE_MAX }} required />
        {requested ? null : (
          <>
            {canPrivate ? (
              <div className="ad-switch form-full" role="radiogroup" aria-label="ماذا تفعل بالتقرير">
                {([[false, "أرسله", <PaperPlaneTilt key="s" />], [true, "أحتفظ به لي", <Archive key="k" />]] as const).map(([v, l, ic]) => (
                  <button key={l} type="button" role="radio" aria-checked={keep === v} className={"ad-switch-seg" + (keep === v ? " is-on" : "")}
                    onClick={() => { setKeep(v); touch(); }}>{ic}<span className="ad-switch-l">{l}</span></button>
                ))}
              </div>
            ) : null}
            {keep ? null : (
              <Select className="form-full" label="إلى" icon={<UserCircle />} options={seatChoices} multiple values={toSeats}
                onValuesChange={(v) => { setToSeats(v); touch(); }} required />
            )}
          </>
        )}
      </div>
    </FormSection>
  );

  const stage = pages.length ? (
    <div className="ad-stm-pages" data-drawing={drawing || undefined} aria-live="polite">
      {pages.map((src, i) => (
        <Fragment key={src}>
          {i ? <div className="ad-stm-break" aria-hidden /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element -- صفحةٌ مرسومةٌ في المتصفّح (blob) */}
          <img src={src} alt={`الصفحة ${i + 1}`} className="ad-stm-page" />
        </Fragment>
      ))}
    </div>
  ) : <AdEmpty icon={<Files />} title="تُرسم المعاينة" desc="صفحات التقرير كما ستُنزَّل." />;

  const primaryLabel = isSelf ? "احفظه في الأرشيف" : "أرسل التقرير";
  return (
    <>
      {leave}
      <WorkRoom look="b" path="/dashboard/reports" title={report ? shownTitle || "تقرير بلا عنوان" : "تقرير جديد"}
        commit={{
          primary: { label: primaryLabel, icon: <PaperPlaneTilt />, onClick: () => setConfirm(true), busy, held: !canSend },
          secondary: { label: "حفظ كمسوّدة", onClick: save, busy, held: !canSave || (!dirty && !!report) },
          cancelHref: `/dashboard/reports${q}`, dirty,
        }}
        lead={lead}
        stage={stage} stageTitle={pages.length ? `المعاينة، ${arCount(pages.length, AR_PAGE)}` : "المعاينة"}
        editLabel="التقرير">
        {aboutPane}
        {contentPane}
      </WorkRoom>
      <AdConfirm open={confirm} onClose={() => { if (!busy) setConfirm(false); }} tone="success" icon={<PaperPlaneTilt />}
        title={isSelf ? "تحفظه في الأرشيف؟" : "ترسل التقرير؟"}
        text={isSelf ? "بعد الحفظ ما يتعدّل، ويبقى لك وحدك."
          : requested ? `بعد الإرسال ما يتعدّل، و${toLabel} ${report?.toFemale ? "تحكم" : "يحكم"} عليه.`
          : `بعد الإرسال ما يتعدّل، ويوصل إلى ${toLabel} ويبقى في أرشيف وحدتك.`}
        confirmLabel={primaryLabel} cancelLabel="ارجع للتصميم" loading={busy} onConfirm={send} />
      <AdConfirm open={dropping !== null} onClose={() => setDropping(null)} tone="danger" icon={<Trash />}
        title={dropping ? `حذف ال${BLOCK_LABEL[dropping.kind]}؟` : ""} text={dropping?.kind === "image" ? "الصورة تروح من التقرير، وما ترجع." : "ما كتبته فيه يروح، وما يرجع."}
        confirmLabel="حذف" cancelLabel="تراجع" onConfirm={() => { if (dropping) remove(dropping.id); setDropping(null); }} />
    </>
  );
}

/** حقولُ الكتلة مفتوحةً، بحسب نوعها */
function BlockFields({ b, shown, busy, patch, onImage }: {
  b: ReportBlock;
  /** الصورةُ كما تُرى (رابطُها أو معاينتُها)، لا مسارُها في الدلو */
  shown: string | null;
  busy: boolean;
  patch: (p: Partial<ReportBlock>) => void;
  onImage: (f: File) => void;
}) {
  if (b.kind === "heading") {
    return (
      <div className="form-grid">
        <Field className="form-full" label="العنوان" icon={<TextAa />} innerIcon={<TextAa />} placeholder="" value={b.text}
          onChange={(e) => patch({ text: latinize(e.target.value) })} count={{ max: REPORT_HEADING_MAX }} required />
      </div>
    );
  }
  if (b.kind === "text") {
    return (
      <div className="form-grid">
        <Textarea className="form-full" label="النص" icon={<TextAlignRight />} innerIcon={<TextAlignRight />} rows={7}
          placeholder="اكتب بأسلوبك: ما صار، وما واجهتم، وما تخطّطون له." value={b.text}
          onChange={(e) => patch({ text: latinize(e.target.value) })} count={{ max: REPORT_TEXT_MAX }} required />
      </div>
    );
  }
  if (b.kind === "image") {
    return (
      <div className="form-grid">
        <div className="form-full">
          <AdImageField label="الصورة" icon={<ImageSquare />} value={shown} busy={busy} onFile={onImage} onClear={() => patch({ src: null })}
            accept="image/jpeg,image/png,image/webp" alt={b.caption || "صورة في التقرير"} required whole />
        </div>
        <Field className="form-full" label="التعليق" icon={<Article />} innerIcon={<Article />} placeholder=""
          value={b.caption} onChange={(e) => patch({ caption: latinize(e.target.value) })} count={{ max: REPORT_CAPTION_MAX }} optional />
      </div>
    );
  }
  if (b.kind === "list") return <ListFields b={b} patch={patch} />;
  if (b.kind === "table") return <TableFields b={b} patch={patch} />;
  const items = b.items;
  const set = (i: number, p: Partial<{ value: string; label: string }>) => patch({ items: items.map((f, j) => (j === i ? { ...f, ...p } : f)) });
  return (
    <>
      {items.map((f, i) => (
        <FormRepeatItem key={i} n={i + 1} label={i === 0 ? "الرقم الأبرز" : "رقم"} removeLabel="حذف الرقم" onRemove={items.length > 1 ? () => patch({ items: items.filter((_, j) => j !== i) }) : undefined}>
          <Field label="الرقم" icon={<ChartBar />} innerIcon={<ChartBar />} placeholder="" value={f.value} dir="ltr"
            onChange={(e) => set(i, { value: latinize(e.target.value) })} count={{ max: REPORT_FIGURE_VALUE_MAX }} required />
          <Field label="اسمه" icon={<TextAa />} innerIcon={<TextAa />} placeholder="" value={f.label}
            onChange={(e) => set(i, { label: latinize(e.target.value) })} count={{ max: REPORT_FIGURE_LABEL_MAX }} required />
        </FormRepeatItem>
      ))}
      {items.length < REPORT_FIGURES_MAX ? (
        <div className="ad-stm-tools">
          <AdButton variant="line" size="sm" icon={<Plus />} onClick={() => patch({ items: [...items, { value: "", label: "" }] })}>أضف رقمًا</AdButton>
        </div>
      ) : null}
    </>
  );
}

/* ── القائمةُ والجدول (محمد ٢٠٢٦-١٢-٠٨) ── */

/** ينقل عنصرًا من موضعٍ إلى موضع (البندُ، والعمودُ بخاناته) */
function moved<T>(a: T[], i: number, j: number): T[] {
  const next = [...a];
  const [x] = next.splice(i, 1);
  next.splice(j, 0, x);
  return next;
}

/**
 * ساحةُ سحبٍ لسطورٍ بلا معرّف: الموضعُ هو المعرّف (البندُ نصٌّ والعمودُ اسم)، فالنقلُ يُبلغ بموضعين. ساحةٌ داخل القطعة لا تمسّ
 * ساحةَ القطع حولها: لكلٍّ سياقُه، ومقبضُ السطر يحرّك السطرَ وحده.
 */
function LineSort({ scope, names, onMove, children }: {
  scope: string;
  names: string[];
  onMove: (i: number, j: number) => void;
  children: (i: number) => React.ReactNode;
}) {
  const ids = names.map((_, i) => `${scope}:${i}`);
  return (
    <SortArea list ids={ids} total={ids.length} nameOf={(id) => names[ids.indexOf(id)] ?? ""} placeOf={(id) => ids.indexOf(id) + 1}
      onMove={(from, to) => onMove(ids.indexOf(from), ids.indexOf(to))}>
      {names.map((name, i) => (
        <SortItem key={ids[i]} id={ids[i]} label={name} n={i + 1} on prev={i > 0} next={i < ids.length - 1} onStep={(dir) => onMove(i, i + dir)}>
          {children(i)}
        </SortItem>
      ))}
    </SortArea>
  );
}

/**
 * **سطرُ البند** (`.ad-wli`): سطرُ الخيار في محرّر الاستبيان نفسُه (بئرٌ بارتفاع الزرّ الكبير، أوّلُه رقمُه، وحذفُه زرُّ الأيقونة الخطِر)،
 * اعتمده محمد للخيارات لأنّ الحقلَ الكاملَ سميكٌ لما هو سطرٌ واحد (٢٠٢٦-١١-١٢). وزاد عليه ما تحتاجه القائمة: المحرّكُ (▲ ⠿ ▼)
 * أوّلَه، والعدّادُ تحت البئر في طرف سطره (قاعدةُ العدّاد الواحدة)، والبئرُ بحدّ الخطر حين يزيد.
 */
function ItemLine({ n, value, max, placeholder, name, onChange, onRemove }: {
  n: number;
  value: string;
  max: number;
  placeholder: string;
  /** اسمُ السطر لقارئ الشاشة وزرّ الحذف («البند 2») */
  name: string;
  onChange: (v: string) => void;
  onRemove?: () => void;
}) {
  const sort = useSortItem();
  const ref = useSortNode(sort);
  const over = overBy(value, max);
  return (
    <div ref={ref} className="ad-wli" data-over={over ? "" : undefined} data-moving={sort?.moving || undefined}>
      <SortGrip sort={sort} axis="y" />
      <label className="ad-wopt-f">
        <span className="ad-wopt-n lat" aria-hidden>{sort?.n ?? n}</span>
        <input className="ad-wopt-in" placeholder={placeholder} value={value} aria-label={`${name} ${n}`} aria-invalid={over > 0 || undefined}
          onChange={(e) => onChange(latinize(e.target.value))} />
      </label>
      {onRemove ? <AdIconButton label={`حذف ${name} ${n}`} icon={<Trash />} danger onClick={onRemove} /> : null}
      <span className="fld-under">{over ? <span className="fld-help">{overMessage(over)}</span> : null}<FieldCount rule={{ max }} text={value} /></span>
    </div>
  );
}

/** **عنصرٌ متكرّرٌ يُرتَّب** (صفُّ الجدول): العنصرُ المتكرّرُ نفسُه، وأوّلَ رأسه المحرّكُ كسطر البند، ورقمُه يتبع السحب */
function SortRepeatItem({ n, label, onRemove, removeLabel, children }: { n: number; label: string; onRemove?: () => void; removeLabel?: string; children: React.ReactNode }) {
  const sort = useSortItem();
  const ref = useSortNode(sort);
  return (
    <FormRepeatItem n={sort?.n ?? n} label={label} onRemove={onRemove} removeLabel={removeLabel} grip={<SortGrip sort={sort} axis="y" />} nodeRef={ref} moving={sort?.moving}>
      {children}
    </FormRepeatItem>
  );
}


/** **القائمة**: بندٌ في كلّ سطر، يُضاف ويُحذف ويُسحب. والبندُ الأخيرُ لا يُحذف (القطعةُ نفسُها تُحذف من ذيلها) */
function ListFields({ b, patch }: { b: Extract<ReportBlock, { kind: "list" }>; patch: (p: Partial<ReportBlock>) => void }) {
  const items = b.items;
  return (
    <div className="ad-wopts" role="group" aria-label="البنود">
      <LineSort scope={b.id} names={items.map((t, i) => t.trim() || `البند ${i + 1}`)} onMove={(i, j) => { if (j >= 0 && j < items.length) patch({ items: moved(items, i, j) }); }}>
        {(i) => (
          <ItemLine n={i + 1} value={items[i]} max={REPORT_LIST_ITEM_MAX} placeholder="" name="البند"
            onChange={(v) => patch({ items: items.map((x, j) => (j === i ? v : x)) })}
            onRemove={items.length > 1 ? () => patch({ items: items.filter((_, j) => j !== i) }) : undefined} />
        )}
      </LineSort>
      {items.length < REPORT_LIST_MAX ? (
        <AdButton variant="line" size="sm" icon={<Plus />} onClick={() => patch({ items: [...items, ""] })}>أضف بندًا</AdButton>
      ) : null}
    </div>
  );
}


/**
 * **الجدول**: الأعمدةُ أوّلًا سطورًا بأسمائها (من عمودين إلى خمسة، تُسحب فتنتقل خاناتُها معها)، ثمّ الصفوفُ عنصرًا متكرّرًا كأرقام
 * التقرير: في كلّ صفٍّ خانةٌ لكلّ عمود باسمه. والعمودُ يُضاف ويُحذف في الصفوف كلّها معًا، فلا يختلف صفٌّ عن رأسه.
 */
function TableFields({ b, patch }: { b: Extract<ReportBlock, { kind: "table" }>; patch: (p: Partial<ReportBlock>) => void }) {
  const { cols, rows } = b;
  const colName = (i: number) => cols[i].trim() || `العمود ${i + 1}`;
  const setCell = (ri: number, ci: number, v: string) => patch({ rows: rows.map((r, j) => (j === ri ? r.map((c, k) => (k === ci ? v : c)) : r)) });
  const moveCol = (i: number, j: number) => { if (j >= 0 && j < cols.length) patch({ cols: moved(cols, i, j), rows: rows.map((r) => moved(r, i, j)) }); };
  return (
    <>
      <div className="ad-wopts" role="group" aria-label="الأعمدة">
        <AdGroupTitle icon={<Columns />}>الأعمدة</AdGroupTitle>
        <LineSort scope={`${b.id}:c`} names={cols.map((_, i) => colName(i))} onMove={moveCol}>
          {(i) => (
            <ItemLine n={i + 1} value={cols[i]} max={REPORT_TABLE_CELL_MAX} placeholder="" name="العمود"
              onChange={(v) => patch({ cols: cols.map((x, j) => (j === i ? v : x)) })}
              onRemove={cols.length > REPORT_TABLE_COLS_MIN ? () => patch({ cols: cols.filter((_, j) => j !== i), rows: rows.map((r) => r.filter((_, j) => j !== i)) }) : undefined} />
          )}
        </LineSort>
        {cols.length < REPORT_TABLE_COLS_MAX ? (
          <AdButton variant="line" size="sm" icon={<Plus />} onClick={() => patch({ cols: [...cols, ""], rows: rows.map((r) => [...r, ""]) })}>أضف عمودًا</AdButton>
        ) : null}
      </div>
      <AdGroupTitle icon={<Rows />}>الصفوف</AdGroupTitle>
      <LineSort scope={`${b.id}:r`} names={rows.map((r, i) => r[0]?.trim() || `الصف ${i + 1}`)} onMove={(i, j) => { if (j >= 0 && j < rows.length) patch({ rows: moved(rows, i, j) }); }}>
        {(ri) => (
          <SortRepeatItem n={ri + 1} label="صف" removeLabel="حذف الصف" onRemove={rows.length > 1 ? () => patch({ rows: rows.filter((_, j) => j !== ri) }) : undefined}>
            {cols.map((_, ci) => (
              <Field key={ci} label={colName(ci)} icon={<Table />} innerIcon={<Table />} placeholder="" value={rows[ri][ci] ?? ""}
                onChange={(e) => setCell(ri, ci, latinize(e.target.value))} count={{ max: REPORT_TABLE_CELL_MAX }} />
            ))}
          </SortRepeatItem>
        )}
      </LineSort>
      {rows.length < REPORT_TABLE_ROWS_MAX ? (
        <div className="ad-stm-tools">
          <AdButton variant="line" size="sm" icon={<Plus />} onClick={() => patch({ rows: [...rows, cols.map(() => "")] })}>أضف صفًّا</AdButton>
        </div>
      ) : null}
    </>
  );
}
