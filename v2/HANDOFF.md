# تسليم بناء موقع أدِيب (٢٠٢٦-١٢-٢٠)

هذا الملفّ يسلّم إدارةَ البناء من محادثة «المدير العاشر» إلى مشروعٍ جديدٍ بمنسّق، تعمل فيه كلُّ مهمّةٍ في ثريدٍ سحابيٍّ مستقلّ على GitHub.
اقرأه بعد `CLAUDE.md` و`v2/DESIGN.md`، فما فيهما لا يُكرَّر هنا.

**GitHub هو المرجعُ الوحيد من اليوم.** كلُّ ما كان على جهاز محمد وحده صار في فروعٍ على GitHub (القسم ١). ونسخةُ الجهاز (`~/adeeb`) بقيت كما هي لم يُحذف منها شيء، لكنّها ليست مرجعًا ولا يُعمل عليها.

---

## ١) الفروع

| الفرع | ما فيه | القاعدة |
|---|---|---|
| `main` | الموقعُ الحيّ، ومعه الترحيلاتُ المطبَّقة كلُّها بأرقام تطبيقها (طلبُ الدمج ٣٣) | لا يُرفع إليه إلّا بكلمة محمد «ارفع»، ولا يُدمج إلّا بـ«ادمج» |
| `backup/device-2026-12-20` | نسخةُ جهاز محمد حرفيًّا كما كانت يوم التسليم، بلا حلّ أيّ تعارض | **لا يُعدَّل ولا يُدمج أبدًا.** ضمانةٌ ألّا يضيع شيء |
| `wip/device-2026-12-20` | عملُ المكاتب الذي لم يكتمل، فوق `main`، بتعارضاتٍ محلولة اعتمدها محمد | يبني، ويمرّ الأنواعَ واللنتَ والحرّاسَ الستّة واختباراتِه الـ966. **لا يُدمج كتلةً واحدة:** يُفصل منه كلُّ مكتبٍ في فرعه حين يكتمل (القسم ٤) |
| `experiments/device-2026-12-20` | صفحاتُ التجارب والمختبرات، فوق فرع الشغل | **لا يُدمج في main أبدًا.** مرجعٌ للعرض فقط |
| `deebo/redesign` | التصميمُ الجديد لصفحة ديبو وعقلُه، فوق فرع الشغل | **موقوفٌ حتى يعتمد المجلسُ الإداريّ التصميم** (القسم ٤، ديبو). يبني بلا أخطاء (`next build`، ٢٠٢٦-١٢-٢٠)، ويمرّ الأنواعَ واللنتَ والحرّاسَ الستّة والاختباراتِ الـ966، و`/deebo/new` فيه ٤٠٤ في الإنتاج |

### كيف حُلّت التعارضاتُ العشرون (اعتمدها محمد ٢٠٢٦-١٢-٢٠)
- أُخذت نسخةُ الجهاز في ١٩ ملفًّا لأنّها الأحدث، ونسخةُ GitHub في `v2/EVALUATION-SYSTEM.md` لأنّها الأحدث هناك.
- فُحص كلُّ تعديلٍ رُفع إلى `main` من ثريداتٍ سحابيّة بعد آخر ما رُفع من الجهاز (٧ ديسمبر): كلُّه موجودٌ في فرع الشغل.
- `ad.css` في فرع الشغل نسخةُ الجهاز حرفيًّا. (كان الدمجُ الآليّ قد ألحق بآخره ٥٥٣ سطرًا مكرّرًا من نسخةٍ أقدم، فأُزيلت قبل الرفع.)
- ستّةُ ملفّاتٍ حُذفت على الجهاز وعُدّلت على GitHub بقيت بنسخة GitHub، لأنّه لا سببَ واضحًا لحذفها: صفحاتُ الردّ على الاستبيان الخمس في `s/[code]/` (`Answer`، `Done`، `StateScreen`، `SurveyRespond`، `Ticket`)، و`irfan/[token]/SharedCard.tsx` (لا يستورده شيءٌ اليوم).
- ديبو في فرع الشغل كما في `main` حرفًا بحرف (القسم ٤).

---

## ٢) قراراتٌ تنتظر محمدًا

1. **باب «مبروك قبولك» على الحاسوب واللوحيّ:** اعتمد الجوّال. وعلى الحاسوب واللوحيّ أُضيفت «سطورُ التهنئة» (المناسبة، والمنصب أو التكليف، والتاريخ، ومن) لتملأ الفراغ بجانب البوست. لم يحكم عليها بعد.
2. **مقعدُ قائد الإدارة التنفيذيّة** في «هيكلة أدِيب»: هل يكون له مقعدٌ مستقلّ؟
3. **اسمُ فرصة «سفير لمعرض اليوم الوطني»** يُقرأ في الشهادة «متطوّعةٌ في سفير…»: يُصحَّح اسمُ الفرصة، أم تُحاط أسماءُ الفرص كلُّها بـ«»؟
4. **بقايا قديمة في «الإدارات» و«هيكلة أدِيب»** (للنظر): قائمةُ ⋮ على كروت الإشراف، وكروتُ اللجان الفارغة بإطارها المتقطّع، ونافذةُ الإزالة في الهيكلة بجسمها القديم.
5. **الترحيلاتُ الثمانية غير المطبّقة** (القسم ٣): كلٌّ منها ينتظر كلمته.
6. **ردّان خرجا ببريد ردٍّ خاطئ:** ردّان من غرفة الرسائل كان عنوانُ الردّ فيهما `adeab.kfu@gmail.com` قبل تصحيحه إلى `adeeb.kfu`: لعبدالله الزهراني (٢٠٢٦-١٠-٢٧، «الموقع») ولزينب الحماد (٢٠٢٦-١٢-٢٠). فإن ردّا لم يصل ردُّهما. هل يُعاد التواصلُ معهما؟

---

## ٣) الترحيلاتُ الثمانية غير المطبّقة

في فرع الشغل وحده، و**ليست مطبّقةً على القاعدة الحيّة. لا يُطبَّق أيٌّ منها إلّا بكلمة محمد.** وبعد تطبيقه يُعاد تسميةُ ملفّه برقم نسخته المطبَّقة في سجلّ القاعدة (`supabase_migrations.schema_migrations`)، كما فُعل بالاثني عشر في طلب الدمج ٣٣.

| الملفّ | المكتب |
|---|---|
| `20261204120000_tasks_05_rules.sql` | المهامّ |
| `20261204120100_tasks_05_timer.sql` | المهامّ |
| `20261204130000_reports_01_room.sql` | التقارير |
| `20261207200000_reports_02_vision.sql` | التقارير |
| `20261204150000_rafa_01.sql` | رفة |
| `20261205120000_signatures_01.sql` | التوقيع والإنذار |
| `20261205183000_name_style_01.sql` | الاسم |
| `20261206090000_one_name_01.sql` | الاسم |

**عملُ «الاسم الواحد» لا يُدمج في main قبل تطبيق `one_name_01`:** `complete/CompleteFlow.tsx` و`complete/actions.ts` و`lib/personName.ts` تقرأ أعمدتَه (مثل `full_name_triple`)، فدمجُها قبله يكسر إكمالَ السجلّ.

---

## ٤) المكاتب: الحالُ والفرعُ والملفّات

المساراتُ تحت `v2/apps/web/src/` ما لم يُذكر غيرُ ذلك. وكلُّ مكتبٍ في فرع الشغل `wip/device-2026-12-20` ما لم يُذكر فرعٌ آخر. ووثيقةُ كلّ مكتبٍ في مشروع Claude «adeeb» (`claude/…`).

**طريقةُ الدمج:** حين يكتمل مكتبٌ ويعتمده محمد، يُنشأ له فرعٌ من `main`، وتُنقل إليه ملفّاتُه من فرع الشغل، ومعه نصيبُه من الملفّات المشتركة (آخرَ هذا القسم)، ثمّ يُفحص ويُرفع ويُدمج بكلمته.

### مبروك قبولك والتهنئات (`gift`): نشط
- **اعتُمد:** بوستُ التهنئة (الاسمُ سطرٌ واحد بحجم 90 وبالوزن الأثقل). وتهنئاتُ المناصب حيّةٌ في القاعدة: ترحيلا `membership_welcome_01` و`position_congrats_01` مطبَّقان وعلى `main`، ومعهما ٦٦ تهنئةً لمن سبق (٥١ مقعدًا، ١١ فوزًا، ٤ تكليفات). وجوالُ صفحة التهنئة معتمد.
- **باقٍ:** حكمُه على الحاسوب واللوحيّ (القسم ٢)، ثمّ حذفُ المعاينات، ثمّ الدمج.
- **الملفّات:** `app/welcome/[token]/` (`page.tsx`، `data.ts`، `WelcomeDoorBody.tsx`)، `lib/welcome/card.ts`، `lib/welcome/socialGlyphs.ts`، `lib/balloons.ts`، `app/_ad/balloons.tsx`، `app/dashboard/volunteering/volunteers/GiftWelcomeWindow.tsx`، `app/dashboard/volunteering/actions.ts`، `app/_door/DoorShell.tsx`، `app/_door/DeeboFace.tsx`، `app/dashboard/_membership/data.ts`، `app/_ad/rooms/MembershipRoom.tsx`، `app/_ad/rooms/VolunteersRoom.tsx`، `app/dashboard/page.tsx`، `v2/apps/web/public/fonts/lyon-arabic-black.woff2`، `v2/apps/web/public/brand/dsa-white.svg`. ونصيبُه في `lib/notifications/catalog.ts` (`congrats` و«افتح تهنئتك»).
- **في فرع التجارب:** `app/dashboard/gift-lab/`، `public/_lab/welcome-tablet.html`، `public/_lab/kfu-white.png`.
- **الوثيقة:** `claude/congrats-2026-12-19.md`.

### التقارير (`reports`): يعمل
- **اعتُمد:** لوحُ الإضافة، والحذفُ المصمت باسم ما يحذفه ونافذتُه، و«أرسله / أحتفظ به لي» مع أكثر من مستلم.
- **ينتظر عينَ محمد:** نماذجُ الغلاف والتاريخ (مختبر `?demo=…&lab=dates`)، والتذييلُ الفارغ في الصفحة الواحدة، ومربّعاتُ الاختيار في القائمة المتعدّدة (قطعةٌ مشتركة).
- **باقٍ:** المستلمون المتعدّدون في القاعدة، ورابطُ التقييم، والسجلُّ على الجوّال، وحقلُ الشهر، وإذنُ الصور. وترحيلاه غيرُ مطبّقين.
- **الملفّات:** `app/dashboard/reports/` كلُّه (ومنه `dates/DatesLab.tsx` الذي تستورده صفحةُ التقرير)، `app/_ad/rooms/ReportsRoom.tsx`، `ReportEditorRoom.tsx`، `ReportRecordRoom.tsx`، `reports.meta.ts`، `lib/reports/` (`doc.ts`، `image.ts`، `paper.ts`)، والترحيلان `reports_01_room` و`reports_02_vision`.
- **في فرع التجارب:** `app/dashboard/reports/dates/page.tsx` (صفحةُ المختبر؛ بلا قفل، فلا تُدمج).
- **الوثيقتان:** `claude/track-reports.md`، `claude/reports-vision-2026-12-07.md`.

### رفة (`rafa`): متوقّف
- **الحال:** بُني جانبُ الاختيار (المخزون، والعارض، والمحرّرُ صفحةً كاملة، والمنشور و«نُشرت») بوكيل، وينتظر مراجعةً بعين المنسّق قبل أن يُعرض على محمد. وترحيلُه غيرُ مطبّق.
- **الملفّات:** `app/dashboard/rafa/` كلُّه، `app/_ad/rooms/Rafa*.tsx` (`RafaRoom`، `RafaFormRoom`، `RafaPickRoom`، `RafaEditRoom`، `RafaEditWindow`، `RafaPostRoom`)، `rafa.meta.ts`، `lib/rafa/` (`collage.ts`، `edit.ts`، `post.ts`، واختباراتُها)، `v2/apps/web/public/rafa/post-frame.png`، والترحيلُ `rafa_01`.
- **في فرع التجارب:** `public/_lab/rafa-published.html`، `public/_lab/rafa-published.png`.
- **الوثيقة:** `claude/track-rafa.md`.

### التوقيع والإنذار (`signature`): متوقّف
- **اعتُمد:** «توقيعي» (جرّب محمد التصوير فنجح)، وورقةُ الشطرنج خلف التوقيع.
- **باقٍ:** تطبيقُ ترحيل التواقيع بكلمته، ثمّ الرفع، ثمّ تجربةُ الكاميرا على جوّالٍ حقيقيّ.
- **الملفّات:** `lib/signatures/` كلُّه واختباراتُه، `app/_ad/rooms/MySignatureSection.tsx`، `app/dashboard/account/` (`page.tsx`، `actions.ts`، `data.ts`)، `app/dashboard/members/warnings/` (`signers.ts`، `actions.ts`، `IssueWarningModal.tsx`، `preview/page.tsx`، `preview/sig-photo/route.ts`)، `lib/warnings/sheet.ts`، `lib/paper.ts`، `app/_ad/rooms/PaperPreviewRooms.tsx`، ونصيبُه في `MyAccountRoom.tsx`، والترحيلُ `signatures_01`.
- **في فرع التجارب:** `public/_lab/sig-sample-1.svg`، `sig-sample-2.svg`، `sig-sample-tall.svg` (عيّناتٌ مرسومة، لا توقيعَ لشخصٍ حقيقيّ).

### الاسم (`display-name`): متوقّف
- **طُبّق على الحيّ:** تصحيحُ اسم شهادة، وحذفُ ١٦ حسابَ تجربة.
- **باقٍ:** تطبيقُ `one_name_01` و`name_style_01` بكلمته، ثمّ الدمج (لا قبل ذلك، القسم ٣)، ثمّ التعميم، وقاعدةُ الاسم الثلاثيّ.
- **الملفّات:** `lib/personName.ts`، `lib/__tests__/personName.test.ts`، `app/_ad/rooms/MyNameLine.tsx`، `app/complete/` (`CompleteFlow.tsx`، `actions.ts`، `vocab.ts`)، والترحيلان.
- **الوثيقة:** `claude/display-name.md`.

### الملفّ الشخصيّ (`profile`): متوقّف
- **الحال:** أنهى الوكيلُ ما يُصلَح من ملفّات الصفحة. ثلاثُ مسائل تحتاج قطعةً مشتركة بكلمة محمد.
- **الملفّات:** `app/_ad/rooms/MemberProfileRoom.tsx`، `member-profile.meta.ts`، `memberVocab.tsx`، `MyMemberSections.tsx`، `app/_ad/say.tsx`، `app/dashboard/members/_profile/`، `members/[status]/[id]/`، `members/supervised/[id]/`، `committee/[id]/`، `department/[id]/`، `app/dashboard/profile/data.ts`، `app/dashboard/statements/data.ts`، ونصيبُه في `MembersRoom.tsx` و`members/data.ts` (`reach`، من يصله الإشعار).
- **الوثيقة:** `claude/track-profile-m7.md`.

### المهامّ (`tasks`): موقوفة بكلمة محمد حتى يقول نعود إليها
- **باقٍ:** عرضُ ما غيّره الوكيلُ في النصوص بعد فحص الجوّال والداكن، ثمّ كلمتُه للقاعدة الحيّة، ثمّ الرفع.
- **الملفّات:** `app/_ad/rooms/TasksRoom.tsx`، `app/dashboard/tasks/` (`actions.ts`، `data.ts`، `page.tsx`، `demo.ts`، `files.ts`، واختبارا `rules` و`timing`)، `v2/packages/core/src/tasks.ts`، ونصيبُه في `catalog.ts`، والترحيلان `tasks_05_*`.
- **في فرع التجارب:** `public/_lab/tasks-names.html`.
- **الوثائق:** `claude/track-tasks-m7.md`، `claude/tasks-review-2026-12-04-m7.md`.

### خروجُ عضو الإدارة من الهيكلة
- **الحال:** ترحيلُه `admin_member_exit` مطبَّقٌ وعلى `main`، والكودُ في فرع الشغل ينتظر الدمج: نافذةُ الإشراف تسأل إلى أيّ لجنةٍ يرجع من يُخرَج من الإدارة، بنصٍّ بجنس صاحبه.
- **الملفّات:** `app/dashboard/unit/SupervisionModal.tsx`، `app/dashboard/members/structure/RemovalDestination.tsx`، `structure/actions.ts`، `members/assignments/AssignmentModal.tsx`.

### تطبيقُ الجوّال
- **الحال:** مشروعُ Expo يغلّف بوّابةَ أدِيب، وصل إلى شريط أدِيب وورقة «الكلّ» وحركة الافتتاح. وما يخصّ الموقعَ منه (يعرف أنّه داخل التطبيق) على `main` منذ ٧ ديسمبر.
- **الملفّات:** `v2/mobile/` كلُّه.
- **الوثيقة:** `claude/mobile-app.md`.

### ديبو (`deebo-page`): فرع `deebo/redesign`، موقوف
- **الحال:** موقوفٌ بكلمة محمد: المجلسُ الإداريّ يراجع ديبو من كلّ نواحيه. **لا يُدمج حتى يعتمد المجلسُ التصميم، ولا قبل «عقل ديبو»** (صفحةٌ تَعِد ببطاقاتٍ لا تأتي أسوأُ من القديمة).
- **في فرع الشغل و`main`:** ديبو كما هو حيٌّ اليوم، حرفًا بحرف.
- **في `deebo/redesign`:** نسخةُ الجهاز كاملة: الغرفةُ الثالثة في مسارٍ مستقلّ `/deebo/new` (٤٠٤ في الإنتاج)، و`DeeboStage` و`DeeboCards` و`DeeboText` و`cards.ts` و`demo.ts`، وعقلُه في `lib/deebo/` (البطاقات والمعرفةُ الحيّة: `cardMarkers`، `cardSource`، `cards`، `knownPages`، `live*`، `myAccount`، وتعديلُ `persona` و`probeSet` و`useDeebo`)، و`app/api/deebo/route.ts`. وفيه `/deebo` و`DeeboChat.tsx` بنسختهما قبل ٢٤ نوفمبر عمدًا.
- **عن تعديل GitHub في `/deebo` و`DeeboChat.tsx`:** آخرُ ما رُفع فيهما (التزام `052d9888`، ٢٤ نوفمبر ١٧:١٨) معاينةُ الغرفة الجديدة على `/deebo?v=new`. ثمّ نقلها مسارُ الصفحة بعد ساعاتٍ على الجهاز إلى `/deebo/new` بعد مراجعةٍ مستقلّة (كانت تُحمّل `ad.css` كلَّه على الصفحة الحيّة)، وأسقط خيارَي المقارنة المردودَين (`answer=plain`) والمستبدَلَين (`look=flat` صار `look=site`). فلا تعديلَ على GitHub بعد ذلك يغيب عن `deebo/redesign`.
- **الوثائق:** `claude/track-deebo-page.md`، `claude/deebo-page-handoff.md`، `claude/deebo-answer-contract.md`.

### مكاتب بلا ملفّاتٍ في فرع الشغل
- **التصدير** (`export`): على `main` وحيّ. ينتظر أوّلَ تصديرٍ حقيقيٍّ يجرّبه محمد بنفسه ويفتح ملفَّه في Excel.
- **العامّة** (`public`): انتهت الاستبيانات. التالي: بقيّةُ المكتبة والأخبار، و«غير موجودة»، والتذييل، والرئيسيّةُ آخرَها.
- **الليل** (`dark`): ينتظر الصفحاتِ العامّة، ثمّ مفتاحُ «نهاريّ، داكن، حسب الجهاز».
- **الصفر** (`zero`): ينتظر العامّةَ والداكن، ثمّ حذفُ الهويّة القديمة وTailwind.
- **الأنظمة** (`regulations`): آخرُ خطوة، بقرار محمد.
- **انتهت وحيّة:** فترةُ شهادة الخبرة، والشركاء، وبطاقةُ المحفظة.

### ملفّاتٌ مشتركة بين المكاتب
كلُّ مكتبٍ يأخذ منها نصيبَه حين يُدمج، ولا تُدمج كتلةً واحدة:
`v2/packages/design-system/ad.css` (كتلُ المكاتب بين علاماتِ `BEGIN` و`END` أو بعناوينها)، `v2/DESIGN.md`، `CLAUDE.md`، `v2/CERTIFICATES-SYSTEM.md`، `app/_ad/` (`primitives.tsx`، `account.tsx`، `collection.tsx`، `form.tsx`، `record.tsx`، `workspace.tsx`)، `lib/capabilities.ts` (المفتاحان المشتقّان `curate_rafa` و`use_reports`) واختبارُه، `lib/notifications/` (`catalog.ts`، `dispatch.ts`، `render.ts`)، `lib/email/kinds.ts`، `app/dashboard/_shell/nav.ts`، `lib/surveys/files.ts`، `v2/packages/core/src/database.types.ts`، `v2/packages/design-system/src/components/Lightbox.tsx`، وغرفُ `AssignmentsRoom` و`RateRoom` و`UnitRoom` و`WarningsRoom` و`MembersRoom`.

### ملاحظاتٌ صغيرة
- تعليقاتٌ في `v2/packages/core/src/activities.ts` و`app/dashboard/website/works/vocab.ts` و`lib/capabilities.ts` ما زالت تذكر الأرقامَ القديمة لثمانية ترحيلاتٍ أُعيدت تسميتُها في طلب الدمج ٣٣. لا أثرَ لها في السلوك.

---

## ٥) آخرُ ما اعتُمد

- **بوستُ التهنئة:** صمّمه محمد بيده في ملفّ طبقات PSD، ونُقلت مواضعُه إلى `lib/welcome/card.ts` كما هي. الاسمُ سطرٌ واحد بحجم 90 بالوزن الأثقل، ثلاثيٌّ بلا «بن» ولا «بنت».
- **تهنئاتُ المناصب:** كلُّ تعيينٍ في مقعد، وكلُّ تكليف، وكلُّ فوزٍ في انتخاب يصنع تهنئةً برابطٍ خاصّ (`/welcome/<token>`)، ويصل صاحبَها إشعارٌ فيه «افتح تهنئتك».
- **سطرُ «مسيرتي»:** كلُّ سطرٍ في «مسيرتي» له تهنئة يحمل ختمَ «افتح» يفتحها.
- **باب التهنئة:** يُبنى على هندسة أبواب الحساب (`DoorShell`). وفيه لا «العودة إلى الموقع»، لأنّ أحدًا لا يصله من الموقع.
- **بريدُ النادي** `adeeb.kfu@gmail.com` (لا `adeab`)، صُحّح في الكود وعلى `main`.

---

## ٦) طريقةُ العمل مع محمد (ما ليس في CLAUDE.md ولا DESIGN.md)

### التواصل
- رسائلُ قصيرةٌ بالعربيّة: خطوةٌ واحدةٌ أو قرارٌ واحدٌ في الرسالة، وفي آخرها سؤالٌ واحدٌ واضح.
- **أرِه ولا تصف:** كلُّ شيءٍ بصريٍّ يُفتح في **كروم** محمد (لا المتصفّح المدمج)، وكلُّ بديلٍ في تبويبٍ مستقلّ، وأعلى كلّ صفحةٍ وسمٌ يقول ما هي.
- ما يقوله يُكتب في الوثائق بصياغةٍ مصقولة، لا بكلماته حرفيًّا.
- حين لا تحسم الكلماتُ ترتيبَ تصميم، يُعطى **ملفَّ طبقات PSD** يرتّبه بيده (لا SVG: البرامجُ تعرضه بغير ما يُرى في المتصفّح)، ثمّ تُنقل مواضعُه إلى الكود كما هي.

### في التصميم
- **لا فراغاتٍ كبيرة:** أكثرُ ما يزعجه في صفحة.
- الأزرارُ المتجاورة بحجمٍ واحد.
- لا «العودة إلى الموقع» في صفحةٍ لا يصلها أحدٌ من الموقع.

### الأمان
- لا حذف، ولا كتابةَ في القاعدة الحيّة، ولا تغييرَ لبنيتها بلا كلمته. **والقاعدةُ الحيّة هي الموقعُ الحيّ:** لا بيانات تجريبيّة فيها، وقراءةُ `SELECT` وحدها مسموحة.
- كلُّ كتابةٍ في القاعدة الحيّة تصير ملفَّ ترحيلٍ في المستودع، **باسم رقم نسختها المطبَّقة** في سجلّ القاعدة.
- لا يُستعمل مفتاحُ الخدمة باليد، ولا يُقرأ `SUPABASE_JWT_SECRET`، ولا يُنسخ `.env.local`.
- على الصفحات الحقيقيّة لا يُنقر حفظٌ ولا نشرٌ ولا حذفٌ ولا مفاتيحُ الصلاحيّات ولا «المعاينة كعضو» ولا إصدار.
- لا يُدخَل مفتاحٌ ولا كلمةُ مرورٍ ولا رمزُ تحقّق في حقل: محمد يُدخل الرموزَ بنفسه.
- لا يوضع توقيعُ شخصٍ حقيقيٍّ في المستودع.
- مجلّداتُ المختبر لا تُرفع إلى `main`: `gift-lab`، `export-lab`، `public/_lab`، ومثيلاتُها.
- لا تُغيَّر كوكيز محمد ولا تخزينُه المحلّيّ ولا حجمُ نافذته دون إعادتها.
- **«توقّف» تعني التوقّفَ فورًا.**

### البيئة
- خادمُ التطوير يعمل على جهاز محمد وحده، لا في بيئة وكيل. وحين يتغيّر `.env.local` يُعاد تشغيلُه بلمس `v2/apps/web/next.config.ts`.
- **الردُّ على رسائل التواصل من localhost** يحتاج `CONTACT_REPLY_DOMAIN` في `.env.local`، وإلّا صار عنوانُ الردّ بريدَ النادي، فيذهب جوابُ المرسِل إلى Gmail لا إلى غرفة الرسائل. (أُضيف إلى جهاز محمد ٢٠٢٦-١٢-٢٠، وقيمتُه على Vercel صحيحة.)
- `next build` يحتاج المفتاحَ العامّ للقاعدة ليجمع بيانات الصفحات (صفحةُ الأنظمة تقرأ منها)؛ والمفتاحُ الوهميّ يُسقطه. والمفتاحُ العامّ (`anon`) يُقرأ من Supabase.
- `vitest` لا يعمل في جهاز محمد الافتراضيّ (ينقصه ملفٌّ أصليٌّ لـrollup)، فيُشغَّل في السحابة.

### الرفع
- يُلتزم باسم `moha750 <Mohammad.bin.ismael@gmail.com>` ومعه سطرُ `Co-Authored-By: Claude <noreply@anthropic.com>`. ورسائلُ الالتزام عربيّةٌ أدبيّة (CLAUDE.md §٤).
- يُرفع الفرع، ويُفتح طلبُ دمج، ويُنتظر نجاحُ CI، ثمّ يُدمج بكلمة محمد.
- قبل الرفع: الحرّاسُ (`node scripts/check.mjs` من `v2`)، والأنواعُ (`tsconfig.srconly.json`)، واللنت، و`vitest`، و`next build`.

---

## ٧) متغيّراتُ البيئة (الأسماءُ وحدها)

القيمُ في `v2/apps/web/.env.local` على جهاز محمد، وعلى Vercel للإنتاج. الثريداتُ السحابيّة لا تراها: من احتاج منها شيئًا لتجربةٍ طلبه من محمد، ولا يُكتب في المستودع. والقالبُ `v2/apps/web/.env.example` فيه شرحُ كلّ متغيّر.

| المجال | الأسماء |
|---|---|
| القاعدة | `NEXT_PUBLIC_SUPABASE_URL`، `NEXT_PUBLIC_SUPABASE_ANON_KEY`، `SUPABASE_SERVICE_ROLE_KEY`، `SUPABASE_JWT_SECRET`، `SUPABASE_ACCESS_TOKEN` |
| الموقع | `NEXT_PUBLIC_SITE_URL`، `PORT` |
| الدرع | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`، `TURNSTILE_SECRET_KEY` |
| التخزين (R2) | `R2_ACCOUNT_ID`، `R2_ACCESS_KEY_ID`، `R2_SECRET_ACCESS_KEY`، `R2_BUCKET`، `R2_SURVEY_BUCKET`، `R2_PUBLIC_BASE` |
| البريد | `RESEND_API_KEY`، `RESEND_WEBHOOK_SECRET`، `CONTACT_REPLY_DOMAIN`، `RESEND_INBOUND_WEBHOOK_SECRET`، `RESEND_INBOUND_API_KEY` |
| الدخول | `GOOGLE_OAUTH_SECRET`، `APPLE_OAUTH_SECRET`، `APPLE_KEY_ID`، `APPLE_KEY_FILE` |
| المحفظة | `GOOGLE_WALLET_ISSUER_ID`، `GOOGLE_WALLET_SA_EMAIL`، `GOOGLE_WALLET_SA_KEY`، `WALLET_PASS_TYPE_ID`، `WALLET_TEAM_ID`، `WALLET_PASS_CERT_PEM`، `WALLET_PASS_KEY_PEM`، `WALLET_PASS_KEY_PASSPHRASE`، `WALLET_WWDR_PEM` |
| الإشعارات | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`، `VAPID_PRIVATE_KEY`، `VAPID_SUBJECT`، `NOTIFICATIONS_DRAIN_SECRET` |
| ديبو | `DEEBO_PROVIDER`، `DEEPSEEK_API_KEY`، `DEEPSEEK_MODEL`، `ANTHROPIC_API_KEY`، `GEMINI_API_KEY`، `GEMINI_MODEL`، `DEEBO_SALT`، `DEEBO_MAX_PER_HOUR`، `DEEBO_DAILY_USD_CAP` |
| المهامّ المجدولة | `CRON_SECRET`، `QR_ALERTS_ENABLED`، `QR_ALERTS_CRON_SECRET` |
| الإحصاء | `VISITOR_SALT` |

ولا يحتاج الفحصُ في السحابة (الحرّاس، والأنواع، واللنت، و`vitest`) أيَّ سرّ. ويحتاج `next build` المتغيّرين العامّين للقاعدة وحدهما.
