-- ══ رفة (١): صورةُ الأسبوع من البوّابة — مخزونٌ مفتوحٌ طولَ السنة (٢٠٢٦-١٢-٠٤، وأُعيد بناؤه بقرار محمد ٢٠٢٦-١٢-٠٦) ══════
--
-- **لم يُطبَّق.** يُطبَّق بكلمة محمد.
--
-- رفة قبل البوّابة: كلَّ خميسٍ صباحًا يصل مجتمعَ أدِيب رابطُ مجلّدٍ في Google Drive، فيرفع فيه من شاء صورَه، ويختار الفريقُ واحدةً
-- يضعها في قالب رفة وينشرها بوصفٍ قصير. وهذا الملفُّ ينقلها إلى البوّابة **بقرار محمد ٢٠٢٦-١٢-٠٥/٠٦**:
--
-- 1. **المشاركةُ مفتوحةٌ طولَ السنة في مخزونٍ واحد، بلا حدٍّ كلّيٍّ للشخص** (`rafa_submit`): لا ترتبط الصورةُ بأسبوع. يرسل صاحبُ الحساب ما شاء
--    من الصور متى شاء، **خمسًا في اليوم بتوقيت الرياض حدًّا** (قرار محمد ٢٠٢٦-١٢-٠٦، `DAILY_CAP`)، ووصفًا اختياريًّا لكلٍّ (60 حرفًا). وتبقى الصورةُ في المخزون حتى يسحبها صاحبُها (`rafa_withdraw`) — لا تنتهي.
--    ويعدّل وصفَها ما دامت في المخزون (`rafa_set_my_caption`).
-- 2. **صورةُ الأسبوع من المخزون كلِّه** (`rafa_pick`): لمن يختار (`rafa_curator`). كلَّ أسبوعٍ (خميسُه مفتاحُه في `rafa_weeks`) تُختار
--    صورةٌ واحدة فتخرج من المخزون ولا تُختار لأسبوعٍ آخر. **والاختيارُ يتبدّل ما لم يُنشر** (محمد ٢٠٢٦-١٢-٠٧): تُبدَّل فتعود السابقةُ إلى
--    المخزون، ويُحفظ مع الأسبوع وصفُه كما يُنشر (`rafa_set_caption`) وتعديلُ الصورة في القصّة (`rafa_set_edit`، `lib/rafa/edit.ts`).
--    وما دام لم يُنشر فصاحبُها لا يعرف: يعدّل وصفَها ويسحبها كأنّها في المخزون، والسحبُ يُسقط اختيارَ أسبوعها.
-- 3. **«نُشرت»** (`rafa_publish`، محمد ٢٠٢٦-١٢-٠٧): بعد أن ينزّل من يختار المنشورَ وينسخ تغريدتَه وينشرهما، يضغط «نُشرت» فيُقفل الأسبوع
--    (لا تبديلَ ولا تعديلَ بعده، ولا سحبَ للصورة)، ويوصل المصوّرَ إشعارُه (`rafa.chosen`) من داخل الفعل نفسِه، فينجحان معًا أو يسقطان معًا.
--    كان الإشعارُ يخرج ساعةَ الاختيار، فإن بُدّلت الصورةُ قبل النشر وصل صاحبَها خبرٌ لم يقع.
-- 4. **تذكيرُ الخميس** (`rafa_weekly_call`، مؤقّت `rafa-call` الخميسَ 8:00 بالرياض): واقعةٌ واحدة `rafa.call` لكلّ أسبوع، إلى كلّ صاحب
--    حساب (`rafa_may_submit`) ما لم يكن حسابُه في طريق الحذف. والمخاطَبون يُحسبون هنا ويُحملون في الواقعة (`to`)، نمطُ المهامّ.
-- 5. **الصورةُ في الدلو**: دلو R2 المغلق نفسُه الذي لمرفقات الاستبيان والمهامّ، تحت `rafa/<خميس أسبوع الرفع>/<uuid>.<امتداد>`.
--    المجلّدُ أسبوعُ الرفع لا أسبوعُ الاختيار: به يُكنس ما رُفع ولم يُرسَل (`dashboard/rafa/files.ts`). ولا يُقرأ منها شيءٌ إلّا برابطٍ
--    موقَّعٍ قصير العمر يصكّه الخادم.
-- 6. **حذفُ الحساب**: تسقط صورُه كلُّها (`on delete cascade`)، ويبقى الأسبوعُ الذي اختيرت له صورتُه مختارًا بوقته (`chosen_at`) وإن فرغ
--    `chosen_id`. وصورُه في الدلو يسجّلها مشغّلٌ في `rafa_dropped_files` ليحذفها الخادمُ عند أوّل طلب رفع (`requestRafaUpload`).
--
-- **من يشارك** موضعُه الواحد `rafa_may_submit` (كلُّ صاحب حساب: عضوٌ ومتطوّعٌ وصديق). **ومن يختار** موضعُه الواحد `rafa_curator`
-- **مربوطٌ بالمقاعد لا بمنحٍ يدويّ** (محمد ٢٠٢٦-١٢-٠٧): قائدُ قسم الإنتاج الإعلامي، وقائدا لجنتَي التصوير والتسويق ونائباهما، والرئيسان.
-- ومنه مفتاحٌ مشتقٌّ `curate_rafa` في `get_user_permissions` (نمطُ `work_vision`)، هو قفلُ `/dashboard/rafa/pick` في `lib/capabilities.ts`:
-- فالبابُ والقاعدةُ يسألان موضعًا واحدًا، ومن ترك مقعدَه سقط مفتاحُه.
--
-- والقراءةُ كلُّها بمفتاح الخدمة في الخادم (`dashboard/rafa/data.ts`) بمعرّفٍ من الجلسة، فلا سياسةَ قراءةٍ للمتصفّح ولا كتابة.
-- والأفعالُ دوالُّ تقرأ الفاعلَ من `auth.uid()` (الجلسةُ هي الحقيقة)، ممنوحةٌ لـ`authenticated` وحده.

-- ══ ٠) القدرة ═════════════════════════════════════════════════════════════════════════════════════════════

-- «إدارة رفة»: اختيارُ صورة الأسبوع وتجهيزُ منشورها. **مفتاحٌ مشتقٌّ من المقعد** (محمد ٢٠٢٦-١٢-٠٧) لا قدرةٌ تُمنح: كان `manage_rafa`
-- يولد بلا دور ويُمنح من غرفة الصلاحيّات (قرار ٢٠٢٦-١٢-٠٦)، ولم يُطبَّق قطّ. والصفُّ هنا لأنّ `get_user_permissions` يقرأ اسمَه منه،
-- ولا يُربط بدور (`DERIVED_CAPS` في `lib/capabilities.ts` يُخرجه من لوحة الصلاحيّات)
insert into public.permissions (permission_key, permission_name_ar, description, category)
values ('curate_rafa', 'إدارة رفة',
        'مشتقّة: لقائد قسم الإنتاج الإعلامي، وقائدَي لجنتَي التصوير والتسويق ونائبيهما، والرئيسين — اختيارُ صورة الأسبوع في /dashboard/rafa/pick. لا تُمنح بدور.',
        'portal')
on conflict (permission_key) do nothing;

-- ══ ١) البنية ══════════════════════════════════════════════════════════════════════════════════════════════

-- **صورُ المخزون**: كلُّ صفٍّ صورةٌ أرسلها صاحبُها، بلا أسبوعٍ ولا حدّ. وما اختيرت منها يشير إليها `rafa_weeks.chosen_id`
create table if not exists public.rafa_submissions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  path       text not null unique,
  name       text not null,
  size       integer not null,
  type       text not null,
  caption    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rafa_submissions_size check (size > 0 and size <= 10485760),
  constraint rafa_submissions_type check (type in ('image/jpeg', 'image/png', 'image/webp')),
  constraint rafa_submissions_caption_len check (caption is null or char_length(caption) <= 60),
  -- اسمُ الملفّ كما رفعه صاحبه: يصل الدالّةَ من المتصفّح فلا يُترك بلا حدّ
  constraint rafa_submissions_name_len check (char_length(name) between 1 and 200),
  -- الامتدادُ من النوع (`rafaFileKey`)، فلا يُسجَّل مسارُ PNG بنوع JPEG لمن نادى الدالّةَ مباشرةً
  constraint rafa_submissions_type_ext check (
    (type = 'image/jpeg' and path like '%.jpg') or (type = 'image/png' and path like '%.png') or (type = 'image/webp' and path like '%.webp')
  ),
  -- المسارُ من صنع الخادم: مجلّدُ أسبوع الرفع ثمّ معرّفٌ عشوائيّ (`dashboard/rafa/files.ts`)
  constraint rafa_submissions_path_shape check (
    path ~ '^rafa/[0-9]{4}-[0-9]{2}-[0-9]{2}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$'
  )
);

-- **أسابيعُ رفة**: صورةُ كلّ أسبوعٍ كما اختيرت. الصفُّ يُنشأ عند أوّل حاجةٍ إليه (تذكيرُ الخميس، أو الاختيار) فلا جدولَ يُملأ مسبقًا
create table if not exists public.rafa_weeks (
  week_of    date primary key,
  -- متى خرج تذكيرُ الخميس لهذا الأسبوع: لا يُذكَّر أسبوعٌ مرّتين
  called_at  timestamptz,
  -- الصورةُ واحدةٌ لأسبوعٍ واحد: ما اختير لأسبوعٍ لا يُختار لغيره (خرج من المخزون)
  chosen_id  uuid unique references public.rafa_submissions(id) on delete set null,
  chosen_by  uuid references auth.users(id) on delete set null,
  chosen_at  timestamptz,
  -- الوصفُ كما يُنشر مع الصورة: يبدأ بوصف المصوّر، ولمن يختار أن يعدّله
  caption    text,
  -- تعديلُ الصورة في القصّة (مرآةُ `lib/rafa/edit.ts`): الأصلُ يُدار ربعَ دوراتٍ مع عقارب الساعة (`post_turn`) ثمّ يُقلب أفقيًّا
  -- (`post_flip`) — هذه «الصورةُ القائمة» — ثمّ يميل حول وسطه بالدرجات (`post_angle`، الموجبُ مع عقارب الساعة)، ثمّ يُقصّ منه إطارُ
  -- القصّة (9:16). والإطارُ نسبٌ من الصورة القائمة في محاورها (يدور معها): x وy أوّلُه، وw وh عرضُه وارتفاعُه. والفراغُ أكبرُ إطارٍ في وسطها
  post_turn   smallint not null default 0,
  post_flip   boolean not null default false,
  post_angle  real not null default 0,
  post_crop_x real,
  post_crop_y real,
  post_crop_w real,
  post_crop_h real,
  -- **«نُشرت»** (`rafa_publish`، محمد ٢٠٢٦-١٢-٠٧): متى نشر الفريقُ صورةَ الأسبوع ومن ضغطها. قبلها الاختيارُ يتبدّل ولا يُشعَر أحد،
  -- وبعدها يُقفل الأسبوع ويوصل المصوّرَ إشعارُه
  published_at timestamptz,
  published_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint rafa_weeks_post_turn check (post_turn between 0 and 3),
  -- `between` يردّ NaN واللانهاية: NaN في Postgres أكبرُ من كلّ رقم
  constraint rafa_weeks_post_angle check (post_angle between -45 and 45),
  -- الإطارُ أربعتُه معًا أو لا شيء، وداخلَ الصورة (والسماحُ 0.0001 لتقريب الحفظ، `RAFA_CROP_SLACK`). والمجموعُ يردّ NaN واللانهاية
  constraint rafa_weeks_post_crop check (
    num_nulls(post_crop_x, post_crop_y, post_crop_w, post_crop_h) = 4
    or (num_nulls(post_crop_x, post_crop_y, post_crop_w, post_crop_h) = 0
        and post_crop_x >= 0 and post_crop_y >= 0 and post_crop_w > 0 and post_crop_h > 0
        and post_crop_x + post_crop_w <= 1.0001 and post_crop_y + post_crop_h <= 1.0001)
  ),
  constraint rafa_weeks_thursday check (extract(isodow from week_of) = 4),
  constraint rafa_weeks_caption_len check (caption is null or char_length(caption) <= 60),
  -- المختارةُ لها وقتُ اختيار. والعكسُ لا يُشترط: حذفُ حسابٍ يحذف صورتَه فيصير `chosen_id` فارغًا ويبقى الأسبوعُ مختارًا بوقته
  constraint rafa_weeks_chosen_whole check (chosen_id is null or chosen_at is not null),
  -- لا يُنشر أسبوعٌ لم يُختر له. والعكسُ كقيد الاختيار: حذفُ حساب صاحب المنشورة يُفرغ `chosen_id` ويبقى الأسبوعُ منشورًا بوقته
  constraint rafa_weeks_published_whole check (published_at is null or chosen_at is not null)
);

-- **صورٌ سقط صفُّها ولم يحذفها أحد**: حذفُ حسابٍ يحذف صورَه كلَّها، وكنسُ الدلو لا يبلغ إلّا مجلّدَي هذا الأسبوع والذي قبله. فيُسجَّل
-- المسارُ هنا، ويحذفه الخادمُ من الدلو ثمّ يمحو صفَّه (`dashboard/rafa/actions.ts`). مغلقٌ على المتصفّح كإخوته
create table if not exists public.rafa_dropped_files (
  path       text primary key,
  dropped_at timestamptz not null default now()
);

create index if not exists rafa_submissions_user_idx on public.rafa_submissions (user_id, created_at desc);
create index if not exists rafa_submissions_created_idx on public.rafa_submissions (created_at desc);

-- لا قراءةَ ولا كتابةَ من المتصفّح: الخادمُ يقرأ بمفتاح الخدمة، والأفعالُ دوالّ
alter table public.rafa_weeks enable row level security;
alter table public.rafa_submissions enable row level security;
alter table public.rafa_dropped_files enable row level security;
revoke all on public.rafa_weeks from anon, authenticated;
revoke all on public.rafa_submissions from anon, authenticated;
revoke all on public.rafa_dropped_files from anon, authenticated;

-- صورةٌ تسقط بغير يد صاحبها (حذفُ حسابه): يُسجَّل مسارُها ليُحذف من الدلو. والسحبُ لا يمرّ هنا: الخادمُ يحذف ما يُرجعه بنفسه.
-- مشغّلٌ فلا منحَ له (`security_01`)، ومعرّفٌ بصاحبه لأنّ حذفَ الحساب يجري بدورٍ لا يكتب في الجدول
create or replace function public._rafa_submission_dropped()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  if not exists (select 1 from auth.users where id = old.user_id) then
    insert into rafa_dropped_files (path) values (old.path) on conflict (path) do nothing;
  end if;
  return null;
end;
$$;
revoke execute on function public._rafa_submission_dropped() from public, anon, authenticated;

drop trigger if exists rafa_submission_dropped on public.rafa_submissions;
create trigger rafa_submission_dropped
  after delete on public.rafa_submissions
  for each row execute function public._rafa_submission_dropped();

-- ══ ٢) الأسبوعُ ومن يشارك ومن يختار ══════════════════════════════════════════════════════════════════════════

-- خميسُ الأسبوع الجاري بتوقيت الرياض (الخميسُ نفسُه يومُه الأوّل)
create or replace function public.rafa_week_now()
returns date
language sql
stable
set search_path to 'public', 'pg_temp'
as $$
  select d - ((extract(isodow from d)::int - 4 + 7) % 7)
  from (select (now() at time zone 'Asia/Riyadh')::date as d) t;
$$;

-- صفُّ أسبوعٍ بخميسه، يُنشأ عند أوّل حاجة
create or replace function public._rafa_week(p_week date default null)
returns public.rafa_weeks
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_w date := coalesce(p_week, public.rafa_week_now());
  v_row public.rafa_weeks;
begin
  insert into rafa_weeks (week_of) values (v_w) on conflict (week_of) do nothing;
  select * into v_row from rafa_weeks where week_of = v_w;
  return v_row;
end;
$$;

-- **من يشارك** (موضعُه الواحد): كلُّ صاحب حساب — عضوٌ ومتطوّعٌ وصديق
create or replace function public.rafa_may_submit(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null and coalesce(public.adeeb_standing(p_user) in ('member', 'volunteer', 'visitor'), false);
$$;

-- **من يختار** (موضعُه الواحد، محمد ٢٠٢٦-١٢-٠٧: «مربوطٌ بالمقاعد لا بمنحٍ يدويّ»): من يجلس الآن في مقعدٍ من هذه —
--   قائدُ قسم الإنتاج الإعلامي (`departments.id = 1`)، وقائدُ لجنة التصوير (5) ولجنة التسويق (7) ونائباهما، ورئيسُ أدِيب، والرئيسُ التنفيذيّ.
-- الأرقامُ لا الأسماء: الاسمُ يُعدَّل من غرفة الهيكلة فلا يسقط المفتاحُ بتصحيح حرف. والمقعدُ قائمٌ غيرُ مجمَّد (`frozen_by`: صاحبُه
-- الأصيلُ في إجازة والمكلَّفُ يقوم مقامه — نمطُ `_evaluation_*`)، والمكلَّفُ (`is_acting`) يختار ما دام في مقعده.
-- ولا يسأل `check_user_permission`: هو نفسُه مصدرُ المفتاح المشتقّ `curate_rafa` في `get_user_permissions` (أدناه)، فلا دورانَ بينهما
create or replace function public.rafa_curator(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null and exists (
    select 1 from user_roles ur
    where ur.user_id = p_user and ur.is_active and ur.frozen_by is null
      and (ur.role_name in ('club_president', 'executive_council_president')
           or (ur.role_name = 'department_head' and ur.department_id = 1)
           or (ur.role_name in ('committee_leader', 'deputy_committee_leader') and ur.committee_id in (5, 7)))
  );
$$;

-- **المفتاحُ المشتقّ `curate_rafa`** (محمد ٢٠٢٦-١٢-٠٧): الدالّةُ كما هي في القاعدة الحيّة (آخرُ تعريفٍ لها `20261123121418_vision_lifecycle`)
-- وسطرٌ واحدٌ زائد بعد `work_vision`. فقفلُ الباب (`lib/auth.ts` → `caps`) يقرأ `rafa_curator` نفسَه، ولا قدرةَ تُمنح باليد.
-- **وإن عدّلها ترحيلٌ آخرُ قبل هذا فليُدمج السطرُ فيه**: هذه تحلّ محلَّ الدالّة كلِّها
create or replace function public.get_user_permissions(p_user_id uuid)
 returns table(permission_key text, permission_name_ar text, category text)
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
begin
    return query
    select distinct perm.permission_key, perm.permission_name_ar, perm.category
    from user_roles ur
    join role_permissions rp on rp.role_name = ur.role_name
    join permissions perm    on perm.id = rp.permission_id
    where ur.user_id  = p_user_id
      and ur.is_active = true

    union

    select distinct perm.permission_key, perm.permission_name_ar, perm.category
    from user_specific_permissions usp
    join permissions perm on perm.id = usp.permission_id
    where usp.user_id   = p_user_id
      and usp.is_granted = true
      and (usp.expires_at is null or usp.expires_at > now())

    union

    select perm.permission_key, perm.permission_name_ar, perm.category
    from permissions perm
    where (perm.permission_key = 'use_portal'
           and exists (select 1 from auth.users u where u.id = p_user_id))
       or (perm.permission_key = 'view_own_volunteering'
           and public.adeeb_standing(p_user_id) = 'volunteer')
       or (perm.permission_key = 'work_vision'
           and (exists (select 1 from public.vision_team vt join public.visions v on v.id = vt.vision_id
                        where vt.profile_id = p_user_id and v.status = 'active')
                or public.check_user_permission(p_user_id, 'manage_vision')
                or public.check_user_permission(p_user_id, 'draft_vision')))
       or (perm.permission_key = 'curate_rafa'
           and public.rafa_curator(p_user_id))

    except

    select distinct perm.permission_key, perm.permission_name_ar, perm.category
    from user_specific_permissions usp
    join permissions perm on perm.id = usp.permission_id
    where usp.user_id   = p_user_id
      and usp.is_granted = false
      and (usp.expires_at is null or usp.expires_at > now());
end;
$function$;

revoke execute on function public.rafa_week_now() from public, anon, authenticated;
revoke execute on function public._rafa_week(date) from public, anon, authenticated;
revoke execute on function public.rafa_may_submit(uuid) from public, anon, authenticated;
revoke execute on function public.rafa_curator(uuid) from public, anon, authenticated;

-- ══ ٣) المشاركة ════════════════════════════════════════════════════════════════════════════════════════════

-- توقيعاتُ الأسبوع الواحد (قبل المخزون) تُسقط إن بقيت في قاعدة تجربة: الأنواعُ والمعاملاتُ تغيّرت
drop function if exists public.rafa_submit(text, text, integer, text, text);
drop function if exists public.rafa_withdraw();
drop function if exists public.rafa_pick(uuid, text);
drop function if exists public._rafa_week();

-- يرسل صورةً جديدةً إلى المخزون، ويُرجع معرّفَها. والمسارُ من مجلّد هذا الأسبوع أو الذي قبله (رابطُ رفعٍ صُكّ قبل منتصف ليل الخميس بدقائق).
-- **حدُّ اليوم خمسُ صور** (قرار محمد ٢٠٢٦-١٢-٠٦) ولا حدَّ كلّيّ: اليومُ يومُ الرياض، والرقمُ 5 يطابق `RAFA_DAILY_MAX` في
-- `dashboard/rafa/vocab.ts` (لا يُغيَّر أحدُهما بلا الآخر). يُعدّ ما في المخزون ممّا أُرسل اليوم، فالمسحوبةُ تُرجع خانتَها (صفُّها يُحذف).
-- وقفلٌ على صاحب الجلسة يمنع إرسالين متزامنين من أن يعبرا الحدَّ معًا.
create or replace function public.rafa_submit(p_path text, p_name text, p_size integer, p_type text, p_caption text)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_now date := public.rafa_week_now();
  v_id uuid;
  v_caption text := nullif(btrim(coalesce(p_caption, '')), '');
  -- أوّلُ لحظةٍ في يوم الرياض الجاري
  v_day timestamptz := ((now() at time zone 'Asia/Riyadh')::date)::timestamp at time zone 'Asia/Riyadh';
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.rafa_may_submit(v_me) then raise exception 'NOT_ELIGIBLE'; end if;
  perform pg_advisory_xact_lock(hashtext('rafa_submit'), hashtext(v_me::text));
  if (select count(*) from rafa_submissions where user_id = v_me and created_at >= v_day) >= 5 then -- = RAFA_DAILY_MAX
    raise exception 'DAILY_CAP';
  end if;
  if p_path is null
     or split_part(p_path, '/', 2) not in (to_char(v_now, 'YYYY-MM-DD'), to_char(v_now - 7, 'YYYY-MM-DD')) then
    raise exception 'BAD_FILE';
  end if;
  if v_caption is not null and char_length(v_caption) > 60 then raise exception 'CAPTION_TOO_LONG'; end if;

  insert into rafa_submissions (user_id, path, name, size, type, caption)
  values (v_me, p_path, left(coalesce(nullif(btrim(p_name), ''), 'صورة'), 200), p_size, p_type, v_caption)
  returning id into v_id;
  return v_id;
exception
  when unique_violation then raise exception 'BAD_FILE';
end;
$$;

-- يعدّل وصفَ صورته ما لم تُنشر. **والمختارةُ قبل النشر كالتي في المخزون** (محمد ٢٠٢٦-١٢-٠٧): صاحبُها لم يُخبَر بعد، فلا يُردّ بـ«اختيرت»
-- فيعرف قبل أوانه. ووصفُ المنشور نسخةُ الأسبوع (`rafa_weeks.caption`) فلا يتغيّر بهذا
create or replace function public.rafa_set_my_caption(p_submission uuid, p_caption text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_caption text := nullif(btrim(coalesce(p_caption, '')), '');
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if v_caption is not null and char_length(v_caption) > 60 then raise exception 'CAPTION_TOO_LONG'; end if;
  -- قفلُ الصورة نفسِها: الاختيارُ يقفلها كذلك، فلا يتعدّل وصفُ صورةٍ تُختار في اللحظة نفسِها
  perform 1 from rafa_submissions where id = p_submission and user_id = v_me for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from rafa_weeks where chosen_id = p_submission and published_at is not null) then raise exception 'CHOSEN'; end if;
  update rafa_submissions set caption = v_caption, updated_at = now() where id = p_submission;
end;
$$;

-- يسحب صورتَه ما لم تُنشر، ويُرجع مسارَها ليُحذف من الدلو. **وإن كانت مختارةً لم تُنشر** (محمد ٢٠٢٦-١٢-٠٧) سقط اختيارُ أسبوعها كلُّه
-- (الوصفُ والتعديلُ معه)، فيرى من يختار أسبوعًا بلا صورة ويختار غيرها: صاحبُها لم يُخبَر، فلا يُمنع من صورته بسرٍّ لا يعرفه
create or replace function public.rafa_withdraw(p_submission uuid)
returns text
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_path text;
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select path into v_path from rafa_submissions where id = p_submission and user_id = v_me for update;
  if v_path is null then raise exception 'NOT_FOUND'; end if;
  -- المنشورةُ لا تُسحب: نُشرت باسمه، والأسبوعُ يبقى بصورته
  if exists (select 1 from rafa_weeks where chosen_id = p_submission and published_at is not null) then raise exception 'CHOSEN'; end if;
  update rafa_weeks
    set chosen_id = null, chosen_by = null, chosen_at = null, caption = null,
        post_turn = 0, post_flip = false, post_angle = 0, post_crop_x = null, post_crop_y = null, post_crop_w = null, post_crop_h = null
    where chosen_id = p_submission;
  delete from rafa_submissions where id = p_submission;
  return v_path;
end;
$$;

grant execute on function public.rafa_submit(text, text, integer, text, text) to authenticated; -- المشاركةُ من جلسة صاحبها
grant execute on function public.rafa_set_my_caption(uuid, text) to authenticated;               -- وتعديلُ وصفه كذلك
grant execute on function public.rafa_withdraw(uuid) to authenticated;                            -- والسحبُ كذلك
revoke execute on function public.rafa_submit(text, text, integer, text, text) from public, anon;
revoke execute on function public.rafa_set_my_caption(uuid, text) from public, anon;
revoke execute on function public.rafa_withdraw(uuid) from public, anon;

-- ══ ٤) الاختيارُ والوصف ════════════════════════════════════════════════════════════════════════════════════

-- يختار صورةَ أسبوعٍ من المخزون (الجاري ما لم يُذكر أسبوع، أو أسبوعًا مضى فاته الاختيار)، أو يبدّل اختيارَه فتعود السابقةُ إلى المخزون،
-- ويحفظ الوصفَ كما يُنشر. **ولا إشعارَ هنا** (محمد ٢٠٢٦-١٢-٠٧): الاختيارُ يتبدّل حتى «نُشرت» (`rafa_publish`)، وهي التي تُشعر المصوّر.
-- والأسبوعُ المنشورُ لا يُبدَّل (`PUBLISHED`)
create or replace function public.rafa_pick(p_submission uuid, p_caption text default null, p_week date default null)
returns date
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_week date := coalesce(p_week, public.rafa_week_now());
  v_sub public.rafa_submissions;
  v_was uuid;
  v_caption text := nullif(btrim(coalesce(p_caption, '')), '');
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.rafa_curator(v_me) then raise exception 'NOT_AUTHORIZED'; end if;
  if extract(isodow from v_week) <> 4 or v_week > public.rafa_week_now() then raise exception 'BAD_WEEK'; end if;
  if v_caption is not null and char_length(v_caption) > 60 then raise exception 'CAPTION_TOO_LONG'; end if;
  -- قفلُ الصورة أوّلًا (ثمّ الأسبوع): السحبُ وتعديلُ الوصف يقفلانها كذلك، فلا تُسحب صورةٌ تُختار الآن
  select * into v_sub from rafa_submissions where id = p_submission for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from rafa_weeks where chosen_id = v_sub.id and week_of <> v_week) then raise exception 'ALREADY_CHOSEN'; end if;

  perform public._rafa_week(v_week);
  select chosen_id into v_was from rafa_weeks where week_of = v_week for update;
  if exists (select 1 from rafa_weeks where week_of = v_week and published_at is not null) then raise exception 'PUBLISHED'; end if;
  update rafa_weeks
    set chosen_id = v_sub.id, chosen_by = v_me, chosen_at = now(),
        caption = coalesce(v_caption, v_sub.caption),
        -- تعديلُ الصورة للصورة نفسِها: صورةٌ أخرى تبدأ كما أُرسلت
        post_turn   = case when v_was is distinct from v_sub.id then 0 else post_turn end,
        post_flip   = case when v_was is distinct from v_sub.id then false else post_flip end,
        post_angle  = case when v_was is distinct from v_sub.id then 0 else post_angle end,
        post_crop_x = case when v_was is distinct from v_sub.id then null else post_crop_x end,
        post_crop_y = case when v_was is distinct from v_sub.id then null else post_crop_y end,
        post_crop_w = case when v_was is distinct from v_sub.id then null else post_crop_w end,
        post_crop_h = case when v_was is distinct from v_sub.id then null else post_crop_h end
    where week_of = v_week;
  return v_week;
end;
$$;

-- الوصفُ كما يُنشر: يعدّله من يختار بعد الاختيار وقبل النشر
create or replace function public.rafa_set_caption(p_week date, p_caption text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_caption text := nullif(btrim(coalesce(p_caption, '')), '');
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.rafa_curator(v_me) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_caption is not null and char_length(v_caption) > 60 then raise exception 'CAPTION_TOO_LONG'; end if;
  if exists (select 1 from rafa_weeks where week_of = p_week and published_at is not null) then raise exception 'PUBLISHED'; end if;
  update rafa_weeks set caption = v_caption where week_of = p_week and chosen_id is not null;
  if not found then raise exception 'NOT_FOUND'; end if;
end;
$$;

-- تعديلُ الصورة في القصّة: يقصّها ويميلها ويديرها ويقلبها من يختار بعد الاختيار وقبل النشر (نمطُ `rafa_set_caption` نفسُه). والإطارُ الفارغُ
-- (أربعتُه فارغة) أكبرُ إطارٍ في وسطها. وما خرج عن القيود يُردّ هنا باسمه قبل أن يُسقطه قيدُ الجدول
create or replace function public.rafa_set_edit(
  p_week date, p_turn integer, p_flip boolean, p_angle real, p_x real, p_y real, p_w real, p_h real
)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_crop int := num_nulls(p_x, p_y, p_w, p_h);
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.rafa_curator(v_me) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_turn is null or p_turn not between 0 and 3 or p_flip is null
     or p_angle is null or p_angle = 'NaN'::real or p_angle not between -45 and 45
     or v_crop not in (0, 4)
     or (v_crop = 0 and not (p_x >= 0 and p_y >= 0 and p_w > 0 and p_h > 0 and p_x + p_w <= 1.0001 and p_y + p_h <= 1.0001)) then
    raise exception 'BAD_EDIT';
  end if;
  if exists (select 1 from rafa_weeks where week_of = p_week and published_at is not null) then raise exception 'PUBLISHED'; end if;
  update rafa_weeks
    set post_turn = p_turn, post_flip = p_flip, post_angle = p_angle,
        post_crop_x = p_x, post_crop_y = p_y, post_crop_w = p_w, post_crop_h = p_h
    where week_of = p_week and chosen_id is not null;
  if not found then raise exception 'NOT_FOUND'; end if;
end;
$$;

-- **«نُشرت»** (محمد ٢٠٢٦-١٢-٠٧): نزّل من يختار المنشورَ ونسخ تغريدتَه ونشرهما، فيقفل الأسبوعَ بصورته ويوصل المصوّرَ إشعارُه
-- (`rafa.chosen`) من داخل الفعل نفسِه، فينجحان معًا أو يسقطان معًا. ولا يُنشر أسبوعٌ مرّتين، ولا أسبوعٌ لم يأتِ، ولا أسبوعٌ سقطت صورتُه
-- (حُذف حسابُ صاحبها فصار `chosen_id` فارغًا)
create or replace function public.rafa_publish(p_week date)
returns timestamptz
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := auth.uid();
  v_row public.rafa_weeks;
  v_owner uuid;
  v_at timestamptz := now();
begin
  if v_me is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.rafa_curator(v_me) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_week is null or p_week > public.rafa_week_now() then raise exception 'BAD_WEEK'; end if;
  select * into v_row from rafa_weeks where week_of = p_week for update;
  if not found or v_row.chosen_id is null then raise exception 'NOT_FOUND'; end if;
  if v_row.published_at is not null then raise exception 'PUBLISHED'; end if;
  -- الصورةُ مقفلةٌ كذلك: سحبٌ في اللحظة نفسِها ينتظر، ثمّ يجد الأسبوعَ منشورًا فيُردّ
  select user_id into v_owner from rafa_submissions where id = v_row.chosen_id for update;
  if v_owner is null then raise exception 'NOT_FOUND'; end if;
  update rafa_weeks set published_at = v_at, published_by = v_me where week_of = p_week;
  perform public.notify_event('rafa.chosen', jsonb_build_object(
    'userId', v_owner, 'weekOf', p_week, 'submissionId', v_row.chosen_id
  ), v_me);
  return v_at;
end;
$$;

grant execute on function public.rafa_pick(uuid, text, date) to authenticated; -- الاختيارُ من جلسة من يختار، والقدرةُ تُسأل داخلها
grant execute on function public.rafa_set_caption(date, text) to authenticated; -- وتعديلُ الوصف كذلك
grant execute on function public.rafa_set_edit(date, integer, boolean, real, real, real, real, real) to authenticated; -- وتعديلُ الصورة كذلك
grant execute on function public.rafa_publish(date) to authenticated;          -- و«نُشرت» كذلك
revoke execute on function public.rafa_pick(uuid, text, date) from public, anon;
revoke execute on function public.rafa_publish(date) from public, anon;
revoke execute on function public.rafa_set_caption(date, text) from public, anon;
revoke execute on function public.rafa_set_edit(date, integer, boolean, real, real, real, real, real) from public, anon;

-- ══ ٥) تذكيرُ الخميس ═══════════════════════════════════════════════════════════════════════════════════════

-- واقعةٌ واحدةٌ لكلّ أسبوع، يومَ الخميس وحده، إلى كلّ صاحب حساب (قرار محمد ٢٠٢٦-١٢-٠٦). ومن طلب حذفَ حسابه لا يُذكَّر: حسابُه مجمَّدٌ
-- في مهلته، ولا رسائلَ إليه (`ACCOUNT-DELETION.md` §٣ب). والقائمةُ تُحمل في الواقعة فيقرؤها الدليل (`rafa.call` في `catalog.ts`)
create or replace function public.rafa_weekly_call()
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_week public.rafa_weeks;
  v_to jsonb;
begin
  if extract(isodow from (now() at time zone 'Asia/Riyadh')) <> 4 then return; end if;
  v_week := public._rafa_week();
  if v_week.called_at is not null then return; end if;
  update rafa_weeks set called_at = now() where week_of = v_week.week_of and called_at is null;
  if not found then return; end if;
  select coalesce(jsonb_agg(u.id order by u.id), '[]'::jsonb) into v_to
    from auth.users u
   where public.rafa_may_submit(u.id)
     and not exists (select 1 from profiles p where p.id = u.id and (p.deletion_requested_at is not null or p.deleted_at is not null))
     and not exists (select 1 from account_deletion_requests q where q.user_id = u.id and q.closed_at is null);
  if jsonb_array_length(v_to) = 0 then return; end if;
  perform public.notify_event('rafa.call', jsonb_build_object('weekOf', v_week.week_of, 'to', v_to), null);
end;
$$;

revoke execute on function public.rafa_weekly_call() from public, anon, authenticated;

-- الخميسَ 05:00 بغرينتش = 8:00 صباحًا بالرياض. وموزّعُ الإشعارات (`notifications-drain`) يلتقط الواقعةَ في دقيقتها
select cron.unschedule('rafa-call')
where exists (select 1 from cron.job where jobname = 'rafa-call');
select cron.schedule('rafa-call', '0 5 * * 4', $cron$select public.rafa_weekly_call();$cron$);
