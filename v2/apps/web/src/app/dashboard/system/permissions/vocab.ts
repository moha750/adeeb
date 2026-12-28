/**
 * **الصلاحياتُ كما تُقرأ** (محمد ٢٠٢٦-١٢-٢٨): الخمسون التي لها أثرٌ في الموقع، بأسمائها المفهومة ومجموعاتها وما تفعله كلُّ واحدة. كان
 * الاسمُ يُقرأ من `permissions` («إدارة الموقع» لغرفة سجلّ البريد) ولا يُعرض إلّا ما يفتح غرفة، فخفيت عشرٌ تعمل داخل الغرف وفي القاعدة.
 *
 * والمفتاحُ مفتاحُ `permissions.permission_key`. من أضاف قفلًا إلى `SECTION_CAP` أضافه هنا، ويحرسه `__tests__/vocab.test.ts`. والمشتقّةُ
 * (`DERIVED_CAPS`) لا تُمنح فلا تُذكر. آمنٌ للعميل: بلا قاعدةٍ ولا خادم.
 */
export type PermGroup = { key: string; label: string };
export type Perm = {
  key: string; group: string; name: string; what: string;
  /** غرفةٌ فيها بياناتُ أشخاص: تُنبَّه قبل توسيعها */
  people?: boolean;
  /** منصبٌ لا تُسحب منه (وتحرسه `set_permission_grants`) */
  keep?: string;
};

export const PERM_GROUPS: PermGroup[] = [
  { key: "members", label: "الأعضاء" },
  { key: "units", label: "المناصب واللجان" },
  { key: "elections", label: "الانتخابات والتقييم" },
  { key: "vision", label: "الرؤية والأنظمة" },
  { key: "people", label: "الناس والفعاليات" },
  { key: "content", label: "محتوى الموقع" },
  { key: "tools", label: "ديبو والأدوات" },
];

export const PERMS: Perm[] = [
  { key: "view_members", group: "members", name: "سجلّ الأعضاء", what: "يفتح سجلّ كل أعضاء أدِيب وبياناتهم.", people: true },
  { key: "view_suspended_members", group: "members", name: "الأعضاء السابقون", what: "يرى من انتهت عضويتهم.", people: true },
  { key: "view_supervised_members", group: "members", name: "من أشرف عليهم", what: "يرى أعضاء اللجان التي يشرف عليها فقط." },
  { key: "manage_member_data", group: "members", name: "بيانات الدخول", what: "يغيّر بريد الدخول وكلمة المرور. حساب رئيس أدِيب لا يغيّره غيره، وحساب الرئيس التنفيذي لا يغيّره إلا هو ورئيس أدِيب. والمنسّق وقائد اللجنة ونائبه يغيّرون للأعضاء فقط.", people: true },
  { key: "view_birthdays", group: "members", name: "أعياد الميلاد", what: "يرى أعياد ميلاد الأعضاء. وعضو الموارد يرى من يشرف عليهم فقط." },
  { key: "view_warnings", group: "members", name: "سجلّ الإنذارات", what: "يقرأ إنذارات من يصل إليهم، ولا يُصدر.", people: true },
  { key: "manage_warnings", group: "members", name: "إصدار الإنذارات", what: "يُنذر من يصل إليهم، ويُلغي الإنذار." },
  { key: "decide_membership_exits", group: "members", name: "طلبات الخروج", what: "يقبل طلب عضو يريد ترك العضوية أو يردّه." },
  { key: "manage_certificates", group: "members", name: "شهادات الخبرة", what: "يُصدر شهادة خبرة لمن يصل إليهم." },
  { key: "manage_membership_applications", group: "members", name: "إهداء العضوية", what: "يحوّل متطوّعًا إلى عضو في لجنة." },
  { key: "view_friends", group: "members", name: "أصدقاء أدِيب", what: "يرى أصحاب الحسابات من غير الأعضاء والمتطوّعين، ومعهم جوّالاتهم.", people: true },
  { key: "view_own_membership", group: "units", name: "عضويتي", what: "يرى عضويته هو، وملفّه ومهامّه." },
  { key: "assign_positions", group: "units", name: "تعيين المناصب", what: "يفتح تبويب التعيينات. ومن يُعيِّن من تحدّده غرفة «السلطة»." },
  { key: "assign_unit_members", group: "units", name: "إدارتي", what: "يضمّ أعضاء إدارته ويوزّع عليهم الإشراف على اللجان." },
  { key: "manage_department", group: "units", name: "قسمي", what: "يرى لجان قسمه وأعضاءها، للاطّلاع فقط." },
  { key: "manage_committee_members", group: "units", name: "لجنتي", what: "يرى أعضاء لجنته، للاطّلاع فقط." },
  { key: "manage_positions", group: "units", name: "بيانات اللجان والأقسام", what: "يعدّل وصف اللجنة ورابط مجموعتها ورمزها." },
  { key: "manage_tasks", group: "units", name: "إسناد المهامّ", what: "يُسند المهامّ لأعضاء لجنته." },
  { key: "run_for_election", group: "elections", name: "الترشّح", what: "يترشّح في الانتخابات التي يحقّ له الترشّح فيها." },
  { key: "view_election_candidates", group: "elections", name: "الاطّلاع على الانتخابات", what: "يرى المرشّحين وسجلّ الانتخاب، ولا يدير." },
  { key: "manage_elections", group: "elections", name: "إدارة الانتخابات", what: "يفتح الانتخاب ويحدّد مواعيده ويعتمد المرشّحين." },
  { key: "view_leader_evaluation_results", group: "elections", name: "نتائج تقييم القيادات", what: "يقرأ نتائج تقييم القادة." },
  { key: "manage_leader_evaluation", group: "elections", name: "إدارة تقييم القيادات", what: "يدير دورة التقييم ويصحّح فيها." },
  { key: "view_leader_evaluation_participation", group: "elections", name: "من قيّم ومن لم يقيّم", what: "يعرف من شارك في التقييم، ولا يرى ماذا كتب." },
  { key: "view_leader_evaluation_ballots", group: "elections", name: "ماذا كتب كل مقيِّم", what: "يقرأ درجات كل مقيِّم وملاحظاته باسمه.", people: true },
  { key: "draft_vision", group: "vision", name: "إعداد الرؤى", what: "يكتب مسودّة الرؤية القادمة." },
  { key: "manage_vision", group: "vision", name: "متابعة الرؤية", what: "يسمّي فريق الرؤية السارية." },
  { key: "manage_regulations", group: "vision", name: "أنظمة أدِيب", what: "يحرّر الدستور والأنظمة." },
  { key: "issue_statements", group: "vision", name: "البيانات الرسمية", what: "يُصدر بيان تكليف أو تعميم بالختم." },
  { key: "manage_volunteering", group: "people", name: "التطوّع", what: "يفتح الفرص، ويقبل المتطوّعين، ويُصدر شهاداتهم.", people: true },
  { key: "manage_activities", group: "people", name: "الفعاليات", what: "ينشئ الفعالية، ويرى حجوزاتها، ويسجّل الحضور.", people: true },
  { key: "manage_surveys", group: "people", name: "الاستبيانات", what: "ينشئ استبياناته ويرى نتائجها. ولا يرى استبيانات غيره إلا إذا شاركوه." },
  { key: "manage_contact", group: "people", name: "رسائل التواصل", what: "يقرأ رسائل الزوّار ويردّ باسم النادي.", people: true },
  { key: "manage_sponsors", group: "content", name: "الشركاء", what: "يضيف شركاء النادي إلى الموقع." },
  { key: "write_news", group: "content", name: "كتابة الأخبار", what: "يكتب أخباره وما كُلّف به من أخبار." },
  { key: "manage_news", group: "content", name: "إدارة الأخبار", what: "يصل إلى كل خبر، ويكلّف الكتّاب." },
  { key: "manage_library", group: "content", name: "المكتبة", what: "يضيف إلى مكتبة أدِيب." },
  { key: "manage_radio", group: "content", name: "الإذاعة", what: "يدير برامج الإذاعة وحلقاتها." },
  { key: "manage_works", group: "content", name: "الأعمال", what: "يضيف أعمال النادي المعروضة في الموقع." },
  { key: "manage_faq", group: "content", name: "الأسئلة الشائعة", what: "يكتب الأسئلة وأجوبتها." },
  { key: "manage_achievements", group: "content", name: "الإحصاءات", what: "يحدّث أرقام النادي في الصفحة الرئيسية." },
  { key: "manage_announcements", group: "content", name: "اللوحة الإعلانية", what: "يكتب كلمات الشريط الجاري في الصفحة الرئيسية." },
  { key: "manage_games", group: "content", name: "ألعاب أدِيب", what: "يدير صالة الألعاب ومسابقاتها." },
  { key: "manage_deebo", group: "tools", name: "ديبو", what: "يقرأ محادثات ديبو، ويعدّل معرفته وشخصيته.", people: true },
  { key: "view_site_stats", group: "tools", name: "إحصائيات الزوّار", what: "يرى أرقام زيارات الموقع." },
  { key: "use_qr_generator", group: "tools", name: "مولّد الباركود", what: "يصنع باركودًا ويتابع عدد من مسحه." },
  { key: "oversee_qr", group: "tools", name: "إشراف الباركود", what: "يرى كل باركود صنعه الأعضاء، ويوقف المشبوه." },
  { key: "oversee_irfan", group: "tools", name: "إشراف عِرفان", what: "يقرأ رسائل الشكر بين الأعضاء وقادتهم." },
  { key: "manage_website", group: "tools", name: "سجلّ البريد", what: "يرى كل بريد خرج من النادي أو تعثّر، ويصله إنذار العطل.", people: true },
  { key: "manage_permissions", group: "tools", name: "الصلاحيات والسلطة", what: "يوزّع الصلاحيات نفسها، ويعاين البوّابة بعين غيره.", keep: "club_president" },
];

/** أسماءُ المقاعد في هذه الغرفة بترتيبها: المجموعةُ جمعٌ («أعضاء الموارد البشرية») والمقعدُ مفرد. ومن لا اسمَ له هنا سمّته `seatName`. */
export const SEAT_LABEL: Record<string, string> = {
  club_president: "رئيس أدِيب",
  executive_council_president: "الرئيس التنفيذي",
  hr_committee_leader: "قائد الموارد البشرية",
  hr_admin_member: "أعضاء الموارد البشرية",
  qa_committee_leader: "قائد الضمان والجودة",
  qa_admin_member: "أعضاء الضمان والجودة",
  exec_committee_leader: "قائد الإدارة التنفيذية",
  exec_admin_member: "أعضاء الإدارة التنفيذية",
  department_head: "منسّق القسم",
  committee_leader: "قائد اللجنة",
  deputy_committee_leader: "نائب القائد",
  committee_member: "عضو اللجنة",
  adeeb_admin: "حساب أدِيب",
};

/** من يتكرّر مقعدُه فله نطاق (وتحرسه القاعدة: `role_permissions_range_check`) */
export const SEAT_RANGE: Record<string, "committee" | "department"> = {
  department_head: "department", committee_leader: "committee", deputy_committee_leader: "committee", committee_member: "committee",
};
