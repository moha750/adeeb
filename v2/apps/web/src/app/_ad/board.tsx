"use client";

/**
 * **لوحةُ التوزيع** (`AdBoard`، قطعةٌ جديدة أُعلنت لمحمد ٢٠٢٦-١٢-٢١ مع إعادة بناء «الإدارات»): أعمدةٌ متجاورة، كلُّ عمودٍ وعاءٌ
 * (شخصٌ في الفريق، أو «بلا مشرف»)، وتحته ما وُزِّع عليه سطورًا. والسؤالُ الذي تجيبه صورةٌ واحدة: ما الذي لم يُوزَّع (العمودُ الأوّل)،
 * وكيف توزّع الحِملُ (طولُ كلّ عمود)، ومن في الفريق (رؤوسُ الأعمدة). كانت الغرفةُ كروتَ أشخاصٍ وجدولَ لجانٍ تصفان العلاقةَ نفسَها من
 * جهتين («هناك كرتٌ وجدول، ولا يُعرف أيَّهما يتعامل معه قائدُ الإدارة»).
 *
 * **النقلُ بطريقين، وكلاهما يمرّ بنافذةٍ تؤكّده**: زرُّ السطر الظاهر («نقل»، «إسناد»)، أو سحبُ السطر إلى عمودٍ آخر — والسحبُ اختصارٌ
 * لمن يعرفه لا طريقٌ وحيد (لا يُكتشف على اللمس). فالإفلاتُ لا يكتب شيئًا بنفسه: يفتح النافذةَ نفسَها ووجهتُها مختارة.
 * والقطعةُ من مادّة الهويّة: العمودُ قسمٌ (`.ad-sec`) برأسه وسطوره، والسطرُ سطرُ القسم برمزه وفعله.
 */
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { Avatar } from "@/app/dashboard/_components/Avatar";

export type AdBoardItem = {
  id: string;
  title: string;
  icon: ReactNode;
  /** فعلُ السطر الظاهر — الطريقُ الأوّل، والسحبُ اختصارُه */
  act: { label: string; icon: ReactNode; onClick: () => void };
};

export type AdBoardColumn = {
  id: string;
  /** رأسُ العمود: وجهُ صاحبه، أو ختمٌ برمزٍ حين لا صاحبَ له («بلا مشرف») */
  face?: { name: string; src?: string | null; gender?: string | null };
  icon?: ReactNode;
  title: string;
  /** سطرٌ تحت الاسم: حِملُه («لجنتان»)، وبنغمة التنبيه حين يلفت (`warn`) */
  sub?: string;
  subTone?: "warn";
  /** فعلُ العمود في طرف رأسه («إخراج») */
  act?: ReactNode;
  /** العمودُ الذي يلفت: «بلا مشرف» ما دام فيه شيء */
  tone?: "warn";
  items: AdBoardItem[];
  /** ما يُقال حين يخلو («كلّ اللجان لها مشرف») */
  empty: string;
};

function Line({ item, column }: { item: AdBoardItem; column: string }) {
  // لا تُبسط `attributes`: تصف للقارئ الصوتيّ سحبًا بلوحة المفاتيح غيرَ موجود، والطريقُ إليه زرُّ السطر
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: item.id, data: { from: column } });
  return (
    <li ref={setNodeRef} className="ad-board-line" data-dragging={isDragging || undefined} {...listeners} role="listitem">
      <span className="ad-line-ic" aria-hidden>{item.icon}</span>
      <span className="ad-board-line-t">{item.title}</span>
      <button
        type="button"
        className="ad-btn ad-btn-soft ad-btn-sm"
        // الزرُّ لا يبدأ سحبًا: نقرتُه نقرةٌ دائمًا (حسّاسا dnd-kit يسمعان mousedown وtouchstart لا pointerdown)
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        aria-label={`${item.act.label} ${item.title}`}
        onClick={item.act.onClick}
      >
        {item.act.icon}{item.act.label}
      </button>
    </li>
  );
}

function Column({ col, moving }: { col: AdBoardColumn; moving: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  const lit = col.tone === "warn" && col.items.length > 0;
  return (
    <section ref={setNodeRef} className="ad-sec ad-board-col" data-stamp={lit ? "warn" : undefined}
      data-over={isOver && moving !== null && moving !== col.id ? "" : undefined} aria-label={col.title}>
      <header className="ad-sec-head ad-board-head">
        {col.face
          ? <Avatar name={col.face.name} src={col.face.src ?? undefined} gender={col.face.gender} size="lg" />
          : <span className="ad-sec-ic" aria-hidden>{col.icon}</span>}
        <span className="ad-sec-t">
          <h2>{col.title}</h2>
          {col.sub ? <p data-tone={col.subTone}>{col.sub}</p> : null}
        </span>
      </header>
      {col.items.length ? (
        <ul className="ad-board-lines" role="list">
          {col.items.map((it) => <Line key={it.id} item={it} column={col.id} />)}
        </ul>
      ) : (
        <p className="ad-board-empty">{col.empty}</p>
      )}
      {/* فعلُ العمود في قاعه لا في رأسه: العمودُ ضيّقٌ، والزرُّ بجانب الاسم كان يعصره */}
      {col.act ? <footer className="ad-board-foot">{col.act}</footer> : null}
    </section>
  );
}

const NOOP_SUB = () => () => {};
// إعلاناتُ dnd-kit الإنجليزيّة صامتة: الإفلاتُ يفتح نافذةً هي التي تتكلّم
const QUIET = { onDragStart: () => undefined, onDragOver: () => undefined, onDragEnd: () => undefined, onDragCancel: () => undefined };

export function AdBoard({ label, columns, onMove }: {
  label: string;
  columns: AdBoardColumn[];
  /** إفلاتُ سطرٍ على عمودٍ غيرِ عموده: يفتح نافذةَ النقل ووجهتُها مختارة — لا يكتب بنفسه */
  onMove: (itemId: string, to: string) => void;
}) {
  // الفأرةُ بعد خمس نقاط، واللمسُ بعد ضغطةٍ مطوّلة: فلا يسرق السحبُ تمريرَ الصفحة في الجوّال
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  // معرّفٌ ثابتٌ بين الخادم والمتصفّح: بدونه يعدّ dnd-kit عدّادًا عامًّا فيختلف
  // aria-describedby بين الجهتين ويشكو React من عدم التطابق عند الترطيب.
  const dndId = useId();
  // الشبحُ في جسم الصفحة: `.ad-room` حاويةُ استعلامٍ فتصير حاضنةً للثابت، فيُرسم الشبحُ مُزاحًا بعرض الشريط الجانبيّ
  const mounted = useSyncExternalStore(NOOP_SUB, () => true, () => false);
  const [moving, setMoving] = useState<string | null>(null);
  const [dragged, setDragged] = useState<AdBoardItem | null>(null);
  const start = (e: DragStartEvent) => {
    setMoving(String(e.active.data.current?.from ?? ""));
    setDragged(columns.flatMap((c) => c.items).find((i) => i.id === e.active.id) ?? null);
  };
  const end = (e: DragEndEvent) => {
    const from = String(e.active.data.current?.from ?? "");
    setMoving(null);
    setDragged(null);
    if (e.over && String(e.over.id) !== from) onMove(String(e.active.id), String(e.over.id));
  };
  return (
    <DndContext id={dndId} sensors={sensors} accessibility={{ announcements: QUIET, screenReaderInstructions: { draggable: "" } }} onDragStart={start} onDragEnd={end} onDragCancel={() => { setMoving(null); setDragged(null); }}>
      <div className="ad-board" role="group" aria-label={label} data-n={Math.min(columns.length, 5)}>
        {columns.map((c) => <Column key={c.id} col={c} moving={moving} />)}
      </div>
      {mounted ? createPortal(<DragOverlay dropAnimation={null}>
        {dragged ? (
          <div className="ad-board-line ad-board-ghost">
            <span className="ad-line-ic" aria-hidden>{dragged.icon}</span>
            <span className="ad-board-line-t">{dragged.title}</span>
          </div>
        ) : null}
      </DragOverlay>, document.body) : null}
    </DndContext>
  );
}

/** الفريقُ وحده (إدارةٌ لا لجانَ تحت إشرافها): رؤوسُ الأعمدة نفسُها صفًّا، بلا سطورٍ تحتها */
export function AdTeam({ label, people }: {
  label: string;
  people: { id: string; face: { name: string; src?: string | null; gender?: string | null }; sub?: string; act?: ReactNode }[];
}) {
  return (
    <div className="ad-board" role="list" aria-label={label} data-n={Math.min(people.length, 5)} data-team="">
      {people.map((p) => (
        <section key={p.id} className="ad-sec ad-board-col" role="listitem" aria-label={p.face.name}>
          <header className="ad-sec-head ad-board-head">
            <Avatar name={p.face.name} src={p.face.src ?? undefined} gender={p.face.gender} size="lg" />
            <span className="ad-sec-t">
              <h2>{p.face.name}</h2>
              {p.sub ? <p>{p.sub}</p> : null}
            </span>
          </header>
          {p.act ? <footer className="ad-board-foot">{p.act}</footer> : null}
        </section>
      ))}
    </div>
  );
}
