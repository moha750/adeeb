// من مدخلٍ فرعيٍّ لا من جذر المكتبة: `nav.ts` ملفُّ بياناتٍ بلا JSX تقرؤه وحداتٌ خادميّة
// والمِعيارُ في بيئة node، وجذرُ المكتبة يجرّ شجرةَ المكوّنات كلَّها معه (وقد أسقط المِعيارَ
// فعلًا بـ«React is not defined»). والمصدرُ واحدٌ كما هو — المسارُ إليه وحده تغيّر.
import { matchesSearch } from "@adeeb/design-system/search";
import type { IconKey } from "./icons";
import { canOpen, type NavHref } from "@/lib/capabilities";
import type { ElectionSignal, EvaluationSignal, MyScope, SeatKind } from "@/lib/myScope";

export type NavLeaf = { label: string; href: NavHref; badge?: string };
export type NavItem = {
  label: string;
  icon: IconKey;
  href?: NavHref;       // بند مباشر
  badge?: string;
  children?: NavLeaf[]; // مجموعة قابلة للطيّ
  /** بندٌ لا يُعرض إلّا لصاحب غرفةٍ من هذا النوع — القفلُ وحده لا يكفي (`lib/myScope.ts`). */
  seat?: SeatKind;
  /** بابُ انتخابٍ لا يُعرض إلّا حين تصدق إشارتُه — القفلُ وحده لا يكفي (`scope.elections`). */
  election?: ElectionSignal;
  /** بابُ تقييمٍ لا يُعرض إلّا حين تصدق إشارتُه (`scope.evaluation`)، كأبواب الانتخابات. */
  evaluation?: EvaluationSignal;
};
export type NavGroup = { head?: string; items: NavItem[] };

/** خريطة تنقّل اللوحة — تُبنى الأقسام تباعًا؛ لا يُدرَج بند إلّا بعد تفعيل صفحته.
 *  قفل كلّ بندٍ يُقرأ من `SECTION_CAP` بمساره — فلا تُسمّى القدرة هنا مرّتين. */
export const NAV: NavGroup[] = [
  // «عضويتي» صدر اللوحة وتبويبها الافتراضيّ — الجذر نفسه، فلا تحويلَ ولا مسارَ ثانٍ يقصده.
  //
  // وبجوارها **تبويبات الهويّة**: كلٌّ منها شاشةُ صاحبها — تلك أنت عضوًا، وهذه أنت في موقعك
  // من الهيكل. وهي بأسماء المضاف إلى المتكلّم لا بأسماء الوحدات: «إدارتي» و«قسمي» و«لجنتي»
  // (والاسمُ الحقيقيّ في عنوان الصفحة نفسها). ولا يرى المرءُ منها إلّا ما له فيه مقعد.
  //
  // و«وحدتي» الواحدة انقسمت هنا (20260801): كانت بندًا يخدم قائد الإدارة وقائد اللجنة معًا،
  // فصار لكلّ موقعٍ بندُه واسمُه وسلطتُه — والقسمُ نال بندَه الذي لم يكن له.
  {
    items: [
      { label: "عضويتي", icon: "me", href: "/dashboard" },
      // **غرفُ صاحب الحساب** (بوّابة أدِيب ٢٠٢٦-١٠-١٣): ما كان في `/me` صار غرفًا في البوّابة،
      // يراها العضوُ هنا في شريطه كما يراها الصديقُ والمتطوّعُ في تبويباتهما. و«تطوّعي» لا يظهر
      // إلّا لمتطوّعٍ يحمل مفتاحَ غرفة عمل (المتطوّعُ عادةً يرى الإطارَ الخفيف).
      { label: "حجوزاتي", icon: "ticket", href: "/dashboard/bookings" },
      { label: "شهاداتي", icon: "certificate", href: "/dashboard/certificates" },
      { label: "تطوّعي", icon: "handshake", href: "/dashboard/volunteer" },
      // «حسابي» — ما كان «الملف الشخصي» و«الإعدادات» معًا (قرار المالك ٢٠٢٦-١٠-١٣): هويّتُك
      // وبياناتُك وحساباتُك، ودخولُك وأجهزتُك وإشعاراتُك، وبابُ خروجك. والصدرُ كلُّه «أنت».
      { label: "حسابي", icon: "profile", href: "/dashboard/account" },
      // «مهامّي» — ما كُلِّفتَ به. وموضعُها في صدر «أنت» لا في «العضوية»: المهمّةُ شأنُ صاحبها
      // أوّلًا، ويراها القائدُ فيها لجنتَه كما يرى «لجنتي» كشفَها. بندٌ واحدٌ لوجهين.
      { label: "مهامّي", icon: "tasks", href: "/dashboard/tasks" },
      // «التقارير» جارةُ «مهامّي» (٢٠٢٦-١٢-٠٤): التقريرُ المطلوبُ مهمّةٌ عند صاحبه، يُصمَّم ويُرسل من غرفته. لا يراه إلّا من يُسند المهامّ
      { label: "التقارير", icon: "doc", href: "/dashboard/reports" },
      // **عِرفان** (٢٠٢٦-١٠-١٧) — رسائلُ الشكر: ما وصلك وما كتبت. في صدر «أنت» لأنّه بريدُ صاحبه،
      // وقفلُه قفلُ «مهامّي» (للعضو وحده، بقرار المالك: لا متطوّعَ ولا صديق).
      { label: "عِرفان", icon: "irfan", href: "/dashboard/irfan" },
      // بندٌ لا يراه إلّا حاملُ مفتاحه (`navFor` ينخُل بالقدرات): رئيسُ أدِيب
      { label: "إشراف عِرفان", icon: "irfan", href: "/dashboard/irfan/oversight" },
      // **رفة** (صورةُ الأسبوع، ٢٠٢٦-١٢-٠٤، مقترح): ترسل صورتَك باسمك، في صدر «أنت» لأنّها مشاركتُك. ورمزُها «الصور» حتى يُضاف رمزُ كاميرا
      { label: "رفة", icon: "images", href: "/dashboard/rafa" },
      { label: "إدارتي", icon: "unit", href: "/dashboard/unit", seat: "unit" },
      { label: "قسمي", icon: "dept", href: "/dashboard/department", seat: "department" },
      { label: "لجنتي", icon: "users", href: "/dashboard/committee", seat: "committee" },
      // «هيكلة أدِيب» لكلّ عضو (٢٠٢٦-١١-١٤): يفتح الصفحةَ العلنيّة — أين أنت من إداراتك ولجانك. في صدر «أنت» بعد غرف موقعك،
      // لا في «العضوية» (تلك غرفُ إدارة الأعضاء)
      { label: "هيكلة أدِيب", icon: "tree", href: "/dashboard/members/structure" },
    ],
  },
  {
    // **الانتخابات** رأسٌ قائمٌ بنفسه: أبوابُها كانت مبعثرةً — فعلُ العضو في صدر «أنت»
    // والغرفةُ في «التفاعل» — فجُمعت ههنا في موضعٍ واحد. وموضعُه فوق «العضوية» لأنّ
    // «صوّت الآن» بابٌ موقوت: يُفتح أيّامًا ثمّ يُغلَق، فلا يُدفَن في ذيل القائمة.
    // وترتيبُه ترتيبُ الفعل: تترشّح، فيصير لك سجلّ، ثمّ تصوّت، والغرفةُ آخرًا لأهلها.
    head: "الانتخابات",
    items: [
      // أبواب العضو الثلاثة — كلٌّ فعلٌ له، يظهر حين يصير متاحًا (لا بابَ بلا غرفة).
      { label: "الترشُّح", icon: "candidacy", href: "/dashboard/elections/run", election: "canRun" },
      { label: "سِجلّ ترشُّحي", icon: "myruns", href: "/dashboard/elections/my", election: "hasCandidacy" },
      { label: "صوّت الآن", icon: "ballot", href: "/dashboard/elections/vote", election: "canVote" },
      // غرفةُ الإدارة والاطّلاع — قفلُها `view_election_candidates`، ويتفرّع داخلها المديرُ عن المطّلِع.
      { label: "إدارة الانتخابات", icon: "vote", href: "/dashboard/elections" },
    ],
  },
  {
    // **تقييم القيادات** (٢٠٢٦-١٠-٢٠): رأسٌ قائمٌ بنفسه بعد الانتخابات وللعلّة نفسِها: «قيّم القيادات» بابٌ
    // موقوتٌ ثلاثةَ أيّامٍ كلَّ شهر، فلا يُدفَن. والغرفةُ آخرًا لأهلها (الرئيسان وقائدا الإدارتين).
    head: "تقييم القيادات",
    items: [
      // «القيادات» لا «قادتك» (محمد ٢٠٢٦-١٠-٢٧): المجلسُ والمنسّقُ والقائدُ يقيّمون من تحتهم، فلا يصدق «قادتك» إلّا على العضو
      { label: "قيّم القيادات", icon: "rate", href: "/dashboard/evaluation/rate", evaluation: "canRate" },
      { label: "نتيجتي", icon: "verdict", href: "/dashboard/evaluation/mine", evaluation: "hasResults" },
      { label: "إدارة التقييم", icon: "evaluation", href: "/dashboard/evaluation" },
    ],
  },
  {
    // **الرؤية** (٢٠٢٦-١١-٠٣): رأسٌ قائمٌ بنفسه بعد التقييم ولأهله أنفسِهم (الضمانُ والجودة والرئيسان): يتابعون منها
    // أهدافَ الرؤية السارية، وكلُّ هدفٍ يتحقّق تُضاء قطعتُه في هلال الصفحة العلنيّة.
    head: "الرؤية",
    items: [
      { label: "متابعة الرؤية", icon: "vision", href: "/dashboard/vision" },
      // «الرؤى» (محمد ٢٠٢٦-١١-٢٣): إعدادُ الرؤية القادمة وأرشيفُ ما مضى، لمن يُعدّها وحده (`draft_vision`: الضمانُ والجودة والرئيسان)
      { label: "الرؤى", icon: "visions", href: "/dashboard/vision/plans" },
    ],
  },
  {
    head: "العضوية",
    // بنودٌ مسطّحة كبقيّة الأقسام — الرأس «العضوية» يحمل التجميع، فلا حاجة لمجموعةٍ قابلة للطيّ.
    items: [
      { label: "أعضاء أدِيب", icon: "active", href: "/dashboard/members/active" },
      // «أعضاء سابقون» صار قسمًا داخل «أعضاء أدِيب» (قرار المالك ٢٠٢٦-١٠-٠٩)، فسقط بندُه
      { label: "من أشرف عليهم", icon: "supervise", href: "/dashboard/members/supervised" },
      { label: "الإنذارات", icon: "warn", href: "/dashboard/members/warnings" },
      { label: "طلبات الخروج", icon: "suspended", href: "/dashboard/members/exits" },
      { label: "شهادات الخبرة", icon: "certificate", href: "/dashboard/members/certificates" },
      { label: "أعياد الميلاد", icon: "cake", href: "/dashboard/members/birthdays" },
      { label: "تعيين المناصب", icon: "assign", href: "/dashboard/members/assignments" },
      { label: "بيانات الدخول", icon: "key", href: "/dashboard/members/credentials" },
    ],
  },
  {
    // **متطوّعو أدِيب** رأسٌ قائمٌ بنفسه لا بندان في «التفاعل»: التطوّعُ محطّةٌ في طريق العضويّة
    // لا فعّاليّةٌ تُقام للناس — ومن ههنا تُهدى العضويّةُ نفسُها. وموضعُه تحت «العضوية» مباشرةً
    // لأنّه رافدُها: هؤلاء من يصيرون أعضاءً غدًا.
    head: "متطوّعو أدِيب",
    items: [
      { label: "الفرص التطوّعيّة", icon: "handshake", href: "/dashboard/volunteering" },
      { label: "سجلّ المتطوّعين", icon: "supervise", href: "/dashboard/volunteering/volunteers" },
      // **شهاداتُ المتطوّعين** (٢٠٢٦-١٠-٠١، والاسمُ بكلمة المالك) — دفترُ ما تأخّر وما صدر عبر
      // الفرص كلِّها: كان كلُّ متأخّرٍ محبوسًا في صفحة فرصته فلا يراه أحد. والحسمُ (الحضورُ
      // والاستحقاق) باقٍ في سجلّ الفرصة. والورقةُ نفسُها تبقى «شهادة مشاركة» كما تُرسَم.
      { label: "شهادات المتطوّعين", icon: "certificate", href: "/dashboard/volunteering/certificates" },
    ],
  },
  {
    head: "التفاعل",
    items: [
      // **أصدقاء أدِيب** أوّلَ «التفاعل»: جمهورُ برامج النادي كلِّها، ومنهم يأتي المتطوّعون ثمّ الأعضاء
      { label: "أصدقاء أدِيب", icon: "friends", href: "/dashboard/friends" },
      { label: "الفعاليّات", icon: "cal", href: "/dashboard/events" },
      { label: "الاستبيانات", icon: "clip", href: "/dashboard/surveys" },
      // رسائل التواصل — تفاعلٌ **وارد**: هذه أخواتُها تدعو الناسَ إلى النادي، وهي تحمل
      // ما يقوله الناسُ للنادي. فمكانُها هنا لا في «المحتوى» (نشرٌ) ولا في «النظام» (إدارة).
      { label: "رسائل التواصل", icon: "inbox", href: "/dashboard/contact" },
      // «ديبو» جارُ «رسائل التواصل» للعلّة نفسِها: كلاهما يحمل ما يقوله الناسُ للنادي.
      // والفارقُ أنّ الرسالةَ تُكتب لتُقرأ، والسؤالَ يُلقى على آلةٍ فيُقرأ عندنا **لنعرف
      // بمَ يُسأل النادي حقًّا** وأين تكذب معرفتُه. غرفةُ اطّلاعٍ لا فعلَ فيها بعد.
      { label: "ديبو", icon: "deebo", href: "/dashboard/deebo" },
      // **معرفة ديبو** (٢٠٢٦-٠٨-٢٢) — بندٌ **مسطّحٌ** بجوار سجلّه لا مجموعةٌ تطويه:
      // جُرّبت المجموعةُ فكشف البناءُ أنّ `MobileNav` يرسم كلَّ بندٍ رابطًا (`it.href!`)
      // ولا يعرف الأبناء، واللوحةُ منتَجُ جوّالٍ قبل كلّ شيء. وهو بندان لفعلٍ واحدٍ في
      // وجهين: تقرأ في السجلّ أين كذب، فتصلحه في الغرفة المجاورة.
      { label: "معرفة ديبو", icon: "faq", href: "/dashboard/deebo/knowledge" },
      { label: "شخصية ديبو", icon: "profile", href: "/dashboard/deebo/persona" }, // كانت «طبع ديبو»: الكلمةُ أربكت محمد نفسَه (٢٠٢٦-١١-١٣)
    ],
  },
  {
    head: "المحتوى",
    items: [
      // محتوى الصفحة الرئيسية — بنودٌ مسطّحة تحت رأس «المحتوى» (كالتفاعل والنظام)، كلٌّ بأيقونته.
      { label: "الأعمال", icon: "images", href: "/dashboard/website/works" },
      { label: "الإحصاءات", icon: "stats", href: "/dashboard/website/achievements" },
      { label: "الشركاء", icon: "handshake", href: "/dashboard/website/sponsors" },
      { label: "الأسئلة الشائعة", icon: "faq", href: "/dashboard/website/faq" },
      // **اللوحة الإعلانية** — كلماتُ الشريط الجاري في صدر الهبوط. وموضعُها هنا مع
      // إخوتها: هي محتوى الصفحة الرئيسية كالأعمال والإحصاءات، لا أداةٌ ولا نظام.
      { label: "اللوحة الإعلانية", icon: "announce", href: "/dashboard/website/announcements" },
      { label: "الأخبار", icon: "news", href: "/dashboard/news" },
      // «إدارة رفة» جارُ «الأخبار»: اختيارُ صورة الأسبوع ومنشورُها نشرٌ كالأخبار
      { label: "إدارة رفة", icon: "images", href: "/dashboard/rafa/pick" },
      { label: "المكتبة", icon: "book", href: "/dashboard/library" },
      { label: "أنظمة أدِيب", icon: "regs", href: "/dashboard/regulations" },
      // **البيانات** جارُ «أنظمة أدِيب»: كلاهما صوتُ النادي الرسميّ، هذا قانونُه وذاك قراراتُه (٢٠٢٦-١٠-٢٣).
      { label: "البيانات", icon: "statement", href: "/dashboard/statements" },
      // «إذاعة أدِيب» باسمها كاملًا بأمر المالك (٢٠٢٦-٠٨-١٨) — كما يقول عنوانُ غرفتها.
      { label: "إذاعة أدِيب", icon: "mic", href: "/dashboard/radio" },
      { label: "ألعاب أدِيب", icon: "games", href: "/dashboard/games" },
    ],
  },
  {
    head: "النظام",
    items: [
      { label: "الصلاحيات", icon: "gear", href: "/dashboard/system/permissions" },
      { label: "السلطة", icon: "assign", href: "/dashboard/system/authority" },
      { label: "إحصائيّات الزوّار", icon: "chart", href: "/dashboard/analytics" },
      // سجلُّ البريد: إدارةٌ لا تفاعل، فما فيه رسائلُ النادي إلى الناس لا كلامُ الناس إليه.
      { label: "سجلّ البريد", icon: "mail", href: "/dashboard/system/email" },
    ],
  },
  {
    head: "أدوات",
    items: [
      { label: "مولّد الباركود", icon: "qr", href: "/dashboard/tools/qr" },
      // بندٌ لا يراه إلّا حاملُ مفتاحه (`navFor` ينخُل بالقدرات): عينُ النادي على ملصقاته.
      { label: "إشراف الباركود", icon: "qr", href: "/dashboard/tools/qr/oversight" },
    ],
  },
];

/**
 * الخريطة كما يراها صاحب هذه القدرات **في موقعه هذا** — يسقط ما لا يملك مفتاحه، ويسقط
 * معه رأسُ المجموعة إن خلت. وبندُ الهويّة (`seat`) يسقط كذلك إن لم تكن له غرفةٌ من نوعه:
 * قدرةٌ كـ`manage_committee_members` يحملها من لا لجنةَ له، فبندٌ بلا غرفةٍ وعدٌ كاذب.
 *
 * ترشيحٌ للعرض لا حراسة: الحراسة الحقيقيّة في حارس كلّ صفحة، لأنّ إخفاء الرابط لا يمنع
 * كتابة المسار في شريط العنوان.
 */
export function navFor(caps: readonly string[], scope: MyScope): NavGroup[] {
  // مقعدُ «الإدارة» وحدَه يُسأل عن **المدى** لا عن المقعد (20260819): الرئيسان لا يقودان
  // إدارةً وتعيينُهما يبلغ الإدارتين، فلو سُئل عن مقعدٍ لسقط البندُ عنهما وهما أهلُه.
  const seated = (it: NavItem) =>
    !it.seat || (it.seat === "unit" ? scope.units.length > 0 : scope[it.seat] !== null);
  const has = (it: NavItem) =>
    seated(it) && (!it.election || scope.elections[it.election]) && (!it.evaluation || !!scope.evaluation?.[it.evaluation]);
  // شارةُ «قيّم القيادات»: عددُ ما بقي من أوراق، فيعرف صاحبُها أنّ عليه شيئًا قبل أن يفتح
  const badged = (it: NavItem): NavItem =>
    it.evaluation === "canRate" && (scope.evaluation?.pending ?? 0) > 0 ? { ...it, badge: String(scope.evaluation!.pending) } : it;
  // والاسمُ يتبع الحقيقة: «إدارتي» لمن له فيها مقعد، و«الإدارات» لمن يبلغها ولا يجلس فيها.
  const named = (it: NavItem): NavItem =>
    it.seat === "unit" && !scope.unit ? { ...it, label: "الإدارات" } : it.href === "/dashboard" && !caps.includes("view_own_membership")
      // الصدرُ «عضويتي» لمن له عضويّة، و«الرئيسية» لحامل مفاتيحَ بلا عضويّة (حسابُ النادي)
      ? { ...it, label: "الرئيسية", icon: "home" }
      : it;
  return NAV.map((g) => ({
    ...g,
    items: g.items.flatMap((it) => {
      if (it.children) {
        const children = it.children.filter((c) => canOpen(caps, c.href));
        return children.length ? [{ ...it, children }] : [];
      }
      return it.href && canOpen(caps, it.href) && has(it) ? [badged(named(it))] : [];
    }),
  })).filter((g) => g.items.length > 0);
}

/**
 * **الخريطة مُرشَّحةً بما كُتب في خانة البحث** (٢٠٢٦-٠٩-١٩) — ترشيحُ عرضٍ لا خريطةٌ ثانية:
 * يُنادى **بعد** `navFor`، فلا يُظهر بندًا لا مفتاحَ له بحال.
 *
 * والمطابقةُ بـ`matchesSearch` وحدها (المصدرُ الواحد لكلّ بحثٍ في اللوحة): فمن كتب «الاخبار»
 * بلا همزة يجد «الأخبار»، ومن كتب «فعاليات» يجد «الفعاليّات» — وبحثٌ عربيٌّ بلا تطبيعٍ يُخفي
 * البندَ عمّن يعرف اسمَه ولا يقول له لماذا.
 *
 * **ورأسُ المجموعة حقلٌ يُطابَق كالبند:** من كتب «الانتخابات» أراد بابَها كلَّه لا بندًا واحدًا
 * يحمل الكلمة، ومن كتب «عضوية اعضاء» جمع الحقلين في استعلامٍ واحد (كلماتُ الاستعلام تُطلَب
 * كلُّها، في أيّ حقل). والمجموعةُ التي خلت يسقط رأسُها معها كما في `navFor`.
 */
export function searchNav(nav: NavGroup[], query: string): NavGroup[] {
  if (!query.trim()) return nav;
  return nav.flatMap((g) => {
    const items = g.items.flatMap((it) => {
      if (it.children) {
        // الابنُ يُطابَق باسمه واسمِ أبيه ورأسِ مجموعته؛ وأبٌ طابق اسمُه يأتي بأبنائه كلِّهم
        const parent = matchesSearch(query, it.label, g.head);
        const children = parent
          ? it.children
          : it.children.filter((c) => matchesSearch(query, c.label, it.label, g.head));
        return children.length ? [{ ...it, children }] : [];
      }
      return matchesSearch(query, it.label, g.head) ? [it] : [];
    });
    return items.length ? [{ ...g, items }] : [];
  });
}

/** أوّلُ وجهةٍ في خريطةٍ مُرشَّحة — وجهةُ الإقرار (Enter) في خانة البحث. */
export function firstHref(nav: NavGroup[]): NavHref | null {
  for (const g of nav) {
    for (const it of g.items) {
      if (it.href) return it.href;
      const first = it.children?.[0];
      if (first) return first.href;
    }
  }
  return null;
}

/**
 * أيقونةُ مسارٍ من خريطة التنقّل نفسها — **مصدرٌ واحد**: الأيقونة التي يراها العضو في الشريط
 * الجانبيّ هي التي تظهر بجانب المسار في التحليلات، فالتعرّف فوريّ ولا أيقونةَ تُخترَع لقائمة.
 * الورقة ترث أيقونة مجموعتها (لا أيقونة لها في `NavLeaf`)، وإن لم يُطابق المسارُ بندًا بعينه
 * جُرّب أطولُ بندٍ يبدأ به (‏`/dashboard/members` ← بند `‎/dashboard/members/active`‎).
 * تُعيد المفتاح لا المكوّن: هذا ملفُّ بياناتٍ بلا JSX، والراسمُ `ICONS[key]` عند المستهلك.
 */
/** **اسمُ البند من الخريطة كلِّها لا من المرئيّ منها** (٢٠٢٦-١١-١٧): من أُقفلت دونه غرفةٌ لا يرى بندَها، فيُقرأ اسمُها هنا لتُسمّى على لوح «خارج صلاحياتك» */
export function navLabelForHref(href: string): string | null {
  for (const g of NAV) {
    for (const it of g.items) {
      if (it.href === href) return it.label;
      for (const c of it.children ?? []) if (c.href === href) return c.label;
    }
  }
  return null;
}

export function iconKeyForHref(href: string): IconKey | null {
  let prefix: IconKey | null = null;
  for (const g of NAV) {
    for (const it of g.items) {
      if (it.href === href) return it.icon;
      for (const c of it.children ?? []) if (c.href === href) return it.icon;
      const hrefs = [it.href, ...(it.children ?? []).map((c) => c.href)].filter(Boolean) as string[];
      if (prefix === null && hrefs.some((h) => h.startsWith(href + "/"))) prefix = it.icon;
    }
  }
  return prefix;
}
