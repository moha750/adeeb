// **معاينةُ المهامّ على جهاز التطوير وحده** (٢٠٢٦-١٢-٠٤): القاعدةُ بلا مهامّ، ولا بياناتٍ تجريبيّة فيها، فتُرسم الحالاتُ كلُّها من هنا
// ليحكم محمد بعينه: الأشكالُ الثلاثة للتسليم بملفّاتها، ومن أسند كلَّ مهمّة، والاعتذار، وزملاءُ المهمّة، ومهمّةٌ أسندها غيرُ القارئ
// إلى من تحته، ومفتوحةٌ بمتقدّميها، ومفتوحتان للقارئ (واحدةٌ تقدّم لها وتنتظر). يقرؤها القارئُ قائدًا للجنة التصوير.
// تُفتح بـ `?demo=1`، ولا تعمل في الإنتاج (`page.tsx`). والأفعالُ فيها تصل القاعدةَ بمعرّفاتٍ لا وجودَ لها فتُردّ.
// **تُحذف بعد الاعتماد.**
import { fmtDate, fmtDateOnly } from "@/lib/dates";
import { taskToday } from "./vocab";
import type { ManagedTask, MyTaskRow, OpenTaskRow, TaskApplicant, TaskAssignee, TaskFile, TaskPerson, TasksData } from "./data";

const day = (now: number, offset: number) => {
  const [y, m, d] = taskToday(now).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + offset));
  return t.toISOString().slice(0, 10);
};
const at = (iso: string, hour = 20) => `${iso}T${String(hour - 3).padStart(2, "0")}:00:00Z`;
const file = (name: string, type: string, size: number): TaskFile => ({ path: `tasks/demo/${name}`, name, size, type, url: null });

const P = (id: string, name: string, gender: "male" | "female"): TaskPerson => ({ id, name, avatar: null, gender });
const reem = P("p1", "ريم سعد الأحمد", "female");
const khaled = P("p2", "خالد عبدالله العمر", "male");
const noura = P("p3", "نورة فهد القحطاني", "female");
const faisal = P("p4", "فيصل ناصر السالم", "male");
const haya = P("p5", "هيا محمد الدوسري", "female");
const sara = P("p6", "سارة علي المطيري", "female");

export function demoTasks(now: number, as: "leader" | "member" = "leader"): TasksData {
  const soon = day(now, 3), tomorrow = day(now, 1), past = day(now, -2), older = day(now, -6);
  const base = { submission: null, submittedAt: null, submittedLabel: "", files: [], note: null, overdue: false, late: false, excuse: null, canExcuse: true, mates: [] };
  const mine: MyTaskRow[] = [
    {
      ...base, assignmentId: "d-m1", taskId: "d-x1", title: "كتابة سكربت حلقة موجز", description: "حلقة نوفمبر، خمس دقائق تقريبًا.",
      dueOn: soon, dueLabel: fmtDateOnly(soon), status: "open", state: "pending", deliver: "text",
      by: "بإسناد منسّقة قسم الإنتاج الإعلامي", mates: [reem, noura],
    },
    {
      ...base, assignmentId: "d-m2", taskId: "d-x2", title: "تصميم بطاقات المعرض", description: null,
      dueOn: tomorrow, dueLabel: fmtDateOnly(tomorrow), status: "open", state: "pending", deliver: "files",
      by: "بإسناد قائد إدارة الموارد البشرية", submission: "النسخة الأولى، والألوان قابلة للتعديل",
      submittedAt: at(day(now, -1)), submittedLabel: fmtDate(at(day(now, -1))),
      files: [file("بطاقة-المعرض.pdf", "application/pdf", 840_000), file("المقاس-العمودي.webp", "image/webp", 312_000)],
    },
    {
      ...base, assignmentId: "d-m3", taskId: "d-x3", title: "حضور اجتماع المجلس التشغيلي", description: null,
      dueOn: soon, dueLabel: fmtDateOnly(soon), status: "open", state: "pending", deliver: "done",
      by: "بإسناد الرئيس التنفيذي", excuse: "عندي اختبار نهائي في الوقت نفسه", canExcuse: true,
    },
    {
      ...base, assignmentId: "d-m4", taskId: "d-x4", title: "رفع صور الورشة", description: null,
      dueOn: past, dueLabel: fmtDateOnly(past), status: "open", state: "pending", deliver: "files", overdue: true, canExcuse: false,
      by: "بإسناد رئيس أدِيب",
    },
    // **أُغلقت قبل أن يسلّمها** (معاينةُ «إشعار الإغلاق» ٢٠٢٦-١٢-٠٥)
    {
      ...base, assignmentId: "d-m7", taskId: "d-x7", title: "تصميم غلاف التقرير", description: null,
      dueOn: soon, dueLabel: fmtDateOnly(soon), status: "closed", state: "pending", deliver: "files", canExcuse: false, by: "بإسناد قائد لجنة التصوير",
    },
    {
      ...base, assignmentId: "d-m5", taskId: "d-x5", title: "تفريغ مقابلة الضيف", description: null,
      dueOn: older, dueLabel: fmtDateOnly(older), status: "open", state: "delivered", deliver: "text", canExcuse: false,
      submission: "التفريغ كامل في مجلّد اللجنة.", submittedAt: at(day(now, -4)), submittedLabel: fmtDate(at(day(now, -4))), note: "ممتاز، شكرًا", late: true,
      by: "بإسناد منسّقة قسم الإنتاج الإعلامي",
    },
    {
      ...base, assignmentId: "d-m6", taskId: "d-x6", title: "تأكيد حضور الضيوف", description: null,
      dueOn: older, dueLabel: fmtDateOnly(older), status: "open", state: "delivered", deliver: "done", canExcuse: false,
      submittedAt: at(older, 18), submittedLabel: fmtDate(at(older, 18)), by: "بإسناد الرئيس التنفيذي",
    },
  ];

  const who = (p: TaskPerson, extra: Partial<TaskAssignee>): TaskAssignee => ({
    ...p, assignmentId: `d-a-${p.id}-${extra.source ?? "a"}`, state: "pending", source: "assigned", submission: null, submittedLabel: "", files: [], note: null,
    overdue: false, late: false, by: "بإسناد قائد لجنة التصوير", byOther: false, excuse: null, canMark: true, ...extra,
  });
  const applicant = (p: TaskPerson, state: TaskApplicant["state"], offset: number): TaskApplicant => ({ ...p, state, appliedLabel: fmtDate(at(day(now, offset), 19)) });
  const task = { description: null, ownerBy: null, applicants: [], seats: null, applyingClosed: false, mode: "direct" as const, canEdit: true, own: true };

  const managed: ManagedTask[] = [
    {
      ...task, id: "d-t1", title: "تصوير لقطات معرض القهوة", description: "لقطاتٌ قصيرة لركن أدِيب، أفقيّة وعموديّة.", deliver: "files",
      dueOn: past, dueLabel: fmtDateOnly(past), status: "open",
      people: [
        who(reem, { state: "delivered", submission: "المجلّد الأول للأفقيّة", submittedLabel: fmtDate(at(day(now, -3))),
          files: [file("لقطات-أفقية.pdf", "application/pdf", 2_400_000), file("الركن.jpg", "image/jpeg", 980_000), file("الضيوف.webp", "image/webp", 450_000)] }),
        who(khaled, { overdue: true, excuse: "تعطّلت الكاميرا، وأحتاج يومين" }),
        who(noura, { state: "delivered", submittedLabel: fmtDate(at(day(now, -1))), late: true, files: [file("عمودي.webp", "image/webp", 620_000)] }),
        who(faisal, { state: "missed", note: "لم يحضر يوم التصوير" }),
        who(haya, { state: "excused", note: "عندها اختبار في اليوم نفسه" }),
      ],
    },
    {
      ...task, id: "d-t2", title: "مونتاج إعلان الورشة", mode: "open", seats: 3, deliver: "files",
      description: "إعلانٌ عموديّ بثلاثين ثانية من لقطات الورشة.", dueOn: soon, dueLabel: fmtDateOnly(soon), status: "open",
      people: [who(sara, { source: "applied" })],
      applicants: [applicant(reem, "waiting", -1), applicant(noura, "waiting", 0), applicant(sara, "picked", -2), applicant(faisal, "waiting", 0)],
    },
    {
      ...task, id: "d-t3", title: "حضور ورشة الإضاءة", deliver: "done", dueOn: soon, dueLabel: fmtDateOnly(soon), status: "open",
      // خالدٌ أسندته المنسّقةُ في مهمّةٍ يملكها القارئ (`byOther`): يُقال «من أسندها» على صفّه وحده
      people: [
        who(reem, { state: "delivered", submittedLabel: fmtDate(at(day(now, -1))) }),
        who(khaled, { by: "بإسناد منسّقة قسم الإنتاج الإعلامي", byOther: true }),
      ],
    },
    // **أسندها غيري إلى من تحتي** (المنسّقة فوق القائد): يراها القائدُ ولا يؤشّر، إلّا على من أسنده بنفسه فيها
    {
      ...task, id: "d-t4", title: "توثيق ليلة الشعر", own: false, canEdit: false, deliver: "text",
      ownerBy: "بإسناد منسّقة قسم الإنتاج الإعلامي", dueOn: tomorrow, dueLabel: fmtDateOnly(tomorrow), status: "open",
      people: [
        who(haya, { canMark: false, by: "بإسناد منسّقة قسم الإنتاج الإعلامي", submission: "رفعتُ الصور في المجلّد المشترك", submittedLabel: fmtDate(at(day(now, -1))) }),
        who(khaled, { canMark: false, by: "بإسناد منسّقة قسم الإنتاج الإعلامي" }),
      ],
    },
    // **مفتوحةٌ أُغلق تقدّمُها قبل أن تمتلئ** (معاينةُ «إعادة فتح التقدّم» ٢٠٢٦-١٢-٠٥): اختير واحدٌ من اثنين، ومن لم يُختر بلغه ذلك
    {
      ...task, id: "d-t6", title: "تصوير حفل الختام", mode: "open", seats: 2, deliver: "files", applyingClosed: true,
      description: "تصويرُ الحفل من زاويتين.", dueOn: soon, dueLabel: fmtDateOnly(soon), status: "open",
      people: [who(faisal, { source: "applied" })],
      applicants: [applicant(faisal, "picked", -2), applicant(haya, "passed", -2), applicant(khaled, "passed", -1)],
    },
    {
      ...task, id: "d-t5", title: "تجهيز خلفيّة الاستوديو", deliver: "done", dueOn: null, dueLabel: "", status: "cancelled",
      people: [who(noura, {})],
    },
  ];

  const open: OpenTaskRow[] = [
    {
      taskId: "d-o1", title: "تقديم فقرة في اليوم العالمي للغة العربية", description: "فقرةٌ من خمس دقائق في ركن «عشها بالعربي».",
      dueOn: soon, dueLabel: fmtDateOnly(soon), deliver: "done", seats: 2, taken: 0, by: "بطرح قائد إدارة الموارد البشرية", applied: null,
    },
    {
      taskId: "d-o2", title: "تصميم شعار برنامج موزون", description: null,
      dueOn: tomorrow, dueLabel: fmtDateOnly(tomorrow), deliver: "files", seats: 1, taken: 0, by: "بطرح منسّقة قسم الإنتاج الإعلامي", applied: "waiting",
    },
  ];

  // بعين عضوٍ لا يُسند: ما كُلِّف به والمفتوحةُ له وحدهما (معاينةُ أسماء المبدّل ٢٠٢٦-١٢-٠٥)
  // والجنسُ يختلف بين العينين ليُرى الوجهان: القائدُ رجل، والعضوُ امرأة («معذورة»، «اضغطي «أنجزتها»»)
  if (as === "member") return { mine, managed: [], open, pool: [], canManage: false, gender: "female" };
  return { mine, managed, open, pool: [reem, khaled, noura, faisal, haya, sara], canManage: true, gender: "male" };
}
