-- ══ المهامّ (٥): السلّمُ والإسنادُ المفتوح وأشكالُ التسليم (محمد ٢٠٢٦-١٢-٠٤) ════════════════════════════════
--
-- قرّر محمد اليومَ ما يحكم دفترَ المهامّ قبل أن يُفتح للناس، وهذا الملفُّ يكتبه في القاعدة حيث تُحرَس الكتابةُ كلُّها.
-- (كُتب على حال القاعدة الحيّة يومها: الجدولان بلا صفّ، و`tasks.kind` و`task_assignments.selected_at` محذوفان منذ
-- `20261003192300_drop_aspirants_path`، و`source` مقيَّدٌ بقيمته الواحدة.)
--
-- 1. **السلّمُ خمسُ درجات، تُحسب بين الفاعل والشخص بمقاعد الشخص** (`_task_degree`): الرئيسان ٤ فوق الجميع؛ ثمّ قادةُ إدارات
--    المجلس الإداريّ ٣ (الموارد البشريّة والضمان والجودة؛ وقائدُ الإدارة التنفيذيّة هو رئيسُ المجلس التنفيذيّ نفسُه فدرجتُه ٤)،
--    كلٌّ منهم فوق المجلس التشغيليّ كلِّه وفوق أعضاء إدارته، ولا يعلو قائدَ إدارةٍ أخرى ولا أعضاءَها؛ ثمّ منسّقُ القسم ٢ فوق
--    لجان قسمه؛ ثمّ قائدُ اللجنة ونائبُه ١ فوق أعضائها؛ ثمّ الأعضاء. **والحكمُ مقعدًا بمقعد:** من كان فوق مقعدٍ واحدٍ للشخص
--    فهو فوقه، ولو علاه الشخصُ في مكانٍ آخر (عضوٌ في لجنتك وقائدٌ في غيرها). ولا أحدَ على نفسه ولا على من في درجته.
-- 2. **الحكمُ للمقعد لا للدرجة** (قرار محمد، ٢٠٢٦-١٢-٠٤، المدير السابع — ويحلّ محلّ ما كُتب أوّلًا: «من ساواه أو علاه يؤشّر
--    معه»، وتبادلُ القائد ونائبه): الإسنادُ يحفظ مَن أسند ودرجتَه ومقعدَه (`assigned_by`، `assigned_level`، `assigned_seat`، والمقعدُ
--    بمفتاحه: الدورُ واللجنةُ أو القسم)، و**الحكمُ عليه لمن يشغل ذلك المقعدَ اليوم وحده** (`_task_can_mark`): التأشيرُ، وقبولُ
--    الاعتذار وردُّه، وإرجاعُها «معلّقة»، ونزعُ الإسناد. و**المهمّةُ نفسُها لمن يشغل مقعدَ صاحبها** (`owner_seat`، `_task_editable`):
--    تعديلُ عنوانها ووصفها وموعدها، وإغلاقُها وإلغاؤها وإعادةُ فتحها، والإسنادُ فيها، واختيارُ المتقدّمين وإغلاقُ التقدّم. فإن غادر
--    القائدُ مقعدَه انتقل الحكمُ إلى من خلفه فيه، ولا يرثه أحدٌ سواه: لا المنسّقُ ولا قادةُ الإدارات ولا الرئيسان ولا نظيرُه في
--    اللجنة. وإن شغر المقعدُ فلا حاكمَ حتى يُشغَل، ولا خطأ. ومن لا مقعدَ له حين أنشأ (حسابٌ بالقدرة وحدها) تبقى مهمّتُه له باسمه.
--    وما يُبلَّغ من يحكم (التسليمُ، والاعتذارُ، وفواتُ الموعد) يصل شاغلَ المقعد وحده (`_task_markers`، `_task_judges`).
-- 3. **من فوق الشخص يرى ولا يحكم** (`_task_sees`): يرى ما أسنده غيرُه إليه كما كان، ومشرفو اللجان من الموارد البشريّة يرون مهامَّ
--    لجانهم ولا يُسندون ولا يؤشّرون. **ومن يُسند إلى من** باقٍ على السلّم بدرجاته الخمس لم يتغيّر.
-- 4. **التسليمُ بثلاثة أشكال يختارها صاحبُ المهمّة** (`deliver_kind`): ملفّاتٌ وصورٌ ومعها سطرٌ اختياريّ، أو نصٌّ مكتوب، أو
--    «أنجزتها» وحدها. والملفّاتُ في دلو R2 المغلق نفسِه الذي لمرفقات الاستبيان، والقاعدةُ تحفظ مسارَها (`task_files`).
-- 5. **الإسنادُ بشكلين** (`assign_mode`): إلى شخصٍ بعينه، أو **مهمّةٌ مفتوحة** بعدد من تحتاجهم (`seats`) يتقدّم لها من
--    يستطيع صاحبُها أن يُسند إليه (`task_applicants`)، فيختار صاحبُها منهم، ومن اختاره صار إسنادًا عاديًّا مُسنِدُه صاحبُها.
-- 6. **قراراتُ المجلس الإداريّ (٢٠٢٦-١٢-٠٤):** يصل نشرُ المفتوحة من يحقّ له التقدّم «مهمًّا» مرّةً واحدة؛ ولصاحب الإسناد أن
--    **يعتذر** قبل الموعد بسببٍ يكتبه (`excuse`)، فيصل من يحكم عليه، ولا يغيّر الاعتذارُ وحده الحال: يؤشّر من يحكم «معذور» أو
--    يُبقيها عليه، ولصاحبه سحبُه قبل ذلك، **ولا يسلّم ما دام اعتذارُه قائمًا** (محمد ١٢-٠٤: يسحبه ثمّ يسلّم)؛ ويصل صاحبَ الإسناد ما يمسّه: تغيّرُ الموعد، والإلغاء، ونزعُ الإسناد عنه. و«لم تُسلَّم»
--    لا يترتّب عليها شيءٌ آليّ، ولا تتكرّر المهامُّ آليًّا.
-- 7. **ما بقي من القرارات السابقة يبقى:** التسليمُ يُقبل ويُعدَّل ما دام الإسنادُ معلّقًا والمهمّةُ مفتوحة، و«بعد الموعد»
--    يُشتقّ للعرض؛ والتأشيرُ في سجلّ النشاط؛ والإشعاراتُ من هنا (`notify_event`) بلا بريد؛ والفاعلُ من `auth.uid()`؛
--    والدوالُّ التي تأخذ فاعلًا مُعاملًا لا تُمنح لغير `service_role`.

-- ══ ٠) البنية ══════════════════════════════════════════════════════════════════════════════════════════════

-- شكلُ الإسناد، وعددُ المفتوحة، وشكلُ التسليم، ومتى أُغلق التقدّم، ومقعدُ صاحبها حين طرحها (يُقال في المفتوحة: «بطرح قائد لجنة التصوير»).
alter table public.tasks
  add column if not exists assign_mode        text not null default 'direct',
  add column if not exists seats              smallint,
  add column if not exists deliver_kind       text not null default 'text',
  add column if not exists applying_closed_at timestamptz,
  add column if not exists owner_seat         jsonb;

alter table public.tasks drop constraint if exists tasks_assign_mode_check;
alter table public.tasks add constraint tasks_assign_mode_check check (assign_mode in ('direct', 'open'));
alter table public.tasks drop constraint if exists tasks_deliver_kind_check;
alter table public.tasks add constraint tasks_deliver_kind_check check (deliver_kind in ('files', 'text', 'done'));
-- العددُ للمفتوحة وحدها، ولا تُطرح مفتوحةٌ بلا عدد
alter table public.tasks drop constraint if exists tasks_seats_check;
alter table public.tasks add constraint tasks_seats_check
  check ((assign_mode = 'open') = (seats is not null) and (seats is null or seats between 1 and 50));

comment on column public.tasks.created_by is 'صاحبُ المهمّة: أنشأها، وله اختيارُ المتقدّمين وإغلاقُ التقدّم.';
comment on column public.tasks.assign_mode is 'direct: إلى أشخاصٍ بأعيانهم؛ open: مفتوحةٌ يتقدّم لها من يستطيع صاحبُها الإسنادَ إليه.';
comment on column public.tasks.deliver_kind is 'files: ملفّاتٌ وصورٌ وسطرٌ اختياريّ؛ text: نصٌّ مكتوب؛ done: «أنجزتها» وحدها.';

-- **من أسند كلَّ إسناد** (كان النظامُ يحفظ منشئَ المهمّة وحده): ودرجتُه على الشخص يومَ أسند (منها يُعرف من يؤشّر ولو غادر
-- المُسنِدُ مقعدَه)، ومقعدُه يومها (فيبقى «بإسناد قائد لجنة التصوير» صادقًا بعد أن يتبدّل القائد).
alter table public.task_assignments
  add column if not exists assigned_by    uuid references public.profiles(id),
  add column if not exists assigned_level smallint,
  add column if not exists assigned_seat  jsonb;
alter table public.task_assignments drop constraint if exists task_assignments_level_check;
alter table public.task_assignments add constraint task_assignments_level_check check (assigned_level is null or assigned_level between 1 and 4);
create index if not exists idx_task_assignments_assigned_by on public.task_assignments (assigned_by);

-- **الاعتذارُ قبل الموعد** (قرار المجلس الإداريّ): سببُه وساعتُه. طلبٌ لا حكم: الحالُ تبقى «معلّقة» حتى يؤشّر من يحكم.
alter table public.task_assignments
  add column if not exists excuse    text,
  add column if not exists excuse_at timestamptz;
alter table public.task_assignments drop constraint if exists task_assignments_excuse_check;
alter table public.task_assignments add constraint task_assignments_excuse_check
  check ((excuse is null) = (excuse_at is null) and (excuse is null or char_length(excuse) between 1 and 500));

-- `source` كان ينتظر الحذف بعد نحر مسار الطامحين؛ وعاد له معنى: أُسند مباشرةً، أم اختير من المتقدّمين لمهمّةٍ مفتوحة.
alter table public.task_assignments drop constraint if exists task_assignments_source_check;
alter table public.task_assignments add constraint task_assignments_source_check check (source in ('assigned', 'applied'));

-- **المتقدّمون للمفتوحة.** ينتظر الطلبُ الاختيار (`waiting`)، ثمّ يُختار (`picked`، ومعه صفُّ إسناد) أو لا (`passed`: اكتمل
-- العددُ أو أغلق صاحبُها التقدّم). ويُسحب الطلبُ المنتظِر حذفًا: لا أثرَ لطلبٍ تراجع عنه صاحبُه.
create table if not exists public.task_applicants (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  state      text not null default 'waiting' check (state in ('waiting', 'picked', 'passed')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (task_id, user_id)
);
create index if not exists idx_task_applicants_user on public.task_applicants (user_id);
comment on table public.task_applicants is 'من تقدّم لمهمّةٍ مفتوحة، وهل اختاره صاحبُها.';

-- **ملفّاتُ التسليم.** الملفُّ نفسُه في دلو R2 المغلق (`adeeb-surveys`، بمسار الرفع الموقَّع الذي لمرفقات الاستبيان)، والقاعدةُ
-- تحفظ مسارَه واسمَه كما سمّاه صاحبُه. والمسارُ مقيَّدٌ بإسناده: لا يُنسب إلى تسليمٍ ملفٌّ رُفع لغيره.
create table if not exists public.task_files (
  id            uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.task_assignments(id) on delete cascade,
  path          text not null unique,
  name          text not null check (btrim(name) <> '' and char_length(name) <= 200),
  size          integer not null check (size > 0 and size <= 10485760),
  type          text not null check (type in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  created_at    timestamptz not null default now(),
  constraint task_files_path_shape check (
    path ~ ('^tasks/' || assignment_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$')
  )
);
create index if not exists idx_task_files_assignment on public.task_files (assignment_id);
comment on table public.task_files is 'ملفّاتُ تسليم المهامّ: مسارُها في دلو R2 المغلق، تُقرأ بروابط موقَّعة يصكّها الخادم.';

alter table public.task_applicants enable row level security;
alter table public.task_files      enable row level security;
-- لا كتابةَ لأحدٍ إلّا بالدوالّ المفوَّضة أدناه (كالجدولين قبلهما). **والمنحُ يُكتب كاملًا لا طرحًا** (المدير السابع ٢٠٢٦-١٢-٠٤):
-- كان يُنزع من `authenticated` الإدراجُ والتعديلُ والحذف وحدها، فيبقى له ما تمنحه امتيازاتُ Supabase الافتراضيّة سواها
-- (`truncate` و`references` و`trigger`). فيُنزع كلُّ شيءٍ ثمّ تُمنح القراءةُ وحدها، والسياساتُ أدناه تقول أيَّ صفٍّ يُقرأ.
revoke all on public.task_applicants from authenticated, anon;
revoke all on public.task_files      from authenticated, anon;
grant select on public.task_applicants to authenticated;
grant select on public.task_files      to authenticated;

-- ══ ١) السلّم ══════════════════════════════════════════════════════════════════════════════════════════════

-- **مقاعدُ الناس بدرجاتها** — كلُّ صفٍّ حيٍّ في `user_roles` له وحدة: P الرئيسان (٤)، A قائدُ إدارةٍ في المجلس الإداريّ (٣)،
-- H منسّقُ قسم (٢)، L قائدُ لجنةٍ تشغيليّةٍ أو نائبُه (١)، M ما سواها في لجنة (٠). وما لا وحدةَ له (حسابُ النادي) ليس فيها.
create or replace function public._task_seat_rows()
returns table(user_id uuid, cls text, lvl smallint, role_name text, committee_id integer, department_id integer, council text, acting boolean)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select s.user_id, s.cls,
         (case s.cls when 'P' then 4 when 'A' then 3 when 'H' then 2 when 'L' then 1 else 0 end)::smallint,
         s.role_name, s.committee_id, s.department_id, s.council, s.acting
  from (
    select ur.user_id, ur.role_name, ur.is_acting as acting,
           c.id as committee_id,
           coalesce(c.department_id, ur.department_id) as department_id,
           coalesce(c.council_id, d.council_id) as council,
           case
             when ur.role_name in ('club_president', 'executive_council_president') then 'P'
             when c.id is not null and c.council_id = 'administrative' and ur.role_name = c.leader_role_name then 'A'
             when ur.role_name = 'department_head' and ur.department_id is not null then 'H'
             when c.id is not null and c.council_id = 'executive'
                  and (ur.role_name = c.leader_role_name or ur.role_name = 'deputy_committee_leader') then 'L'
             when c.id is not null then 'M'
           end as cls
    from user_roles ur
    left join committees c on c.id = ur.committee_id
    left join departments d on d.id = ur.department_id
    where ur.is_active
  ) s
  where s.cls is not null;
$$;

-- أيعلو مقعدٌ مقعدًا؟ (قراراتُ محمد في السلّم، مقعدًا بمقعد)
create or replace function public._task_above(
  a_cls text, a_committee integer, a_dept integer,
  t_cls text, t_committee integer, t_dept integer, t_council text
)
returns boolean
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  select coalesce(case a_cls
    -- الرئيسان فوق كلّ مقعدٍ له وحدة، إلّا مقعدَ الرئيسين
    when 'P' then t_cls <> 'P'
    -- قائدُ الإدارة فوق المجلس التشغيليّ كلِّه (منسّقيه وقادته ونوّابهم وأعضائه) وفوق أعضاء إدارته،
    -- لا فوق قائد إدارةٍ أخرى ولا أعضائها
    when 'A' then (t_cls in ('H', 'L', 'M') and (t_cls = 'H' or t_council = 'executive'))
               or (t_cls = 'M' and t_committee = a_committee)
    -- المنسّقُ فوق لجان قسمه: قادتِها ونوّابِهم وأعضائِها
    when 'H' then t_cls in ('L', 'M') and t_dept = a_dept
    -- القائدُ ونائبُه فوق أعضاء لجنتهما، لا فوق أحدهما الآخر
    when 'L' then t_cls = 'M' and t_committee = a_committee
    else false
  end, false);
$$;

-- **درجةُ الفاعل على الشخص**: أعلى مقعدٍ له فوق مقعدٍ للشخص، وصفرٌ إن لم يعلُه في شيء أو كان هو.
create or replace function public._task_degree(p_actor uuid, p_target uuid)
returns smallint
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case when p_actor is null or p_target is null or p_actor = p_target then 0::smallint
  else coalesce((
    select max(a.lvl)
    from _task_seat_rows() a
    join _task_seat_rows() t
      on t.user_id = p_target
     and _task_above(a.cls, a.committee_id, a.department_id, t.cls, t.committee_id, t.department_id, t.council)
    where a.user_id = p_actor
  ), 0)::smallint end;
$$;

-- **يُسند إليه؟** القدرةُ تفتح (`manage_tasks`) والمقعدُ يسمّي: درجتُه عليه فوق الصفر.
create or replace function public._task_can_assign(p_actor uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_actor is not null and p_target is not null
     and check_user_permission(p_actor, 'manage_tasks')
     and _task_degree(p_actor, p_target) > 0;
$$;

-- **مقعدُ الفاعل الذي علا به الشخصَ** (رتبةٌ ووحدةٌ وتكليف): «قائد لجنة التصوير» أسند، «منسّق قسم الإنتاج الإعلامي» أشّر.
-- وبلا شخصٍ (`p_target` فارغ) أعلى مقاعده: مقعدُه حين طرح مهمّةً مفتوحة. والرئيسُ رئيسٌ ولو كان له مقعدٌ في لجنة.
create or replace function public._task_seat(p_actor uuid, p_target uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select _position_facts(
             a.role_name,
             case when a.cls in ('A', 'L', 'M') then a.committee_id end,
             case when a.cls = 'H' then a.department_id end
           ) || jsonb_build_object('acting', coalesce(a.acting, false))
             -- **مفتاحُ المقعد** (المدير السابع ٢٠٢٦-١٢-٠٤): الرتبةُ والوحدةُ أسماءٌ للعرض، والحكمُ لشاغل المقعد اليوم (`_task_holds`)
             -- فيُحفظ ما يُعرف به: الدورُ ولجنتُه أو قسمُه كما في `user_roles`
             || jsonb_build_object(
                  'role', a.role_name,
                  'committee', case when a.cls in ('A', 'L', 'M') then a.committee_id end,
                  'department', case when a.cls = 'H' then a.department_id end)
    from _task_seat_rows() a
    where a.user_id = p_actor
      and (p_target is null or exists (
        select 1 from _task_seat_rows() t
        where t.user_id = p_target and t.user_id <> p_actor
          and _task_above(a.cls, a.committee_id, a.department_id, t.cls, t.committee_id, t.department_id, t.council)
      ))
    order by a.lvl desc, (a.role_name = 'club_president') desc, (a.role_name = 'deputy_committee_leader'), a.committee_id
    limit 1
  ), jsonb_build_object('rank', null, 'unit', null));
$$;

-- **شاغلو المقعد اليوم** (قرار محمد ٢٠٢٦-١٢-٠٤، المدير السابع): من له في `user_roles` صفٌّ حيٌّ بدور المقعد ولجنته أو قسمه (والمكلَّفُ
-- شاغلٌ). ومقعدٌ بلا مفتاح (أنشأ صاحبُه بالقدرة بلا مقعد) شاغلُه صاحبُه باسمه (`p_fallback`). وشاغرٌ: لا أحد.
create or replace function public._task_holders(p_seat jsonb, p_fallback uuid)
returns uuid[]
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when nullif(p_seat ->> 'role', '') is not null then coalesce((
      select array_agg(distinct ur.user_id order by ur.user_id)
      from user_roles ur
      where ur.is_active
        and ur.role_name = p_seat ->> 'role'
        and (p_seat ->> 'committee' is null or ur.committee_id = (p_seat ->> 'committee')::integer)
        and (p_seat ->> 'department' is null or ur.department_id = (p_seat ->> 'department')::integer)
    ), '{}'::uuid[])
    when p_fallback is not null then array[p_fallback]
    else '{}'::uuid[]
  end;
$$;

create or replace function public._task_holds(p_actor uuid, p_seat jsonb, p_fallback uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_actor is not null and p_actor = any(_task_holders(p_seat, p_fallback));
$$;

-- **يؤشّر على هذا الإسناد؟** ليس صاحبَه، ويملك القدرة، ويشغل اليومَ المقعدَ الذي أُسند منه (قرار محمد ٢٠٢٦-١٢-٠٤): من فوقه يرى
-- ولا يحكم، ومن خلف المُسنِدَ في مقعده يحكم.
create or replace function public._task_can_mark(p_actor uuid, p_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select p_actor is not null and p_actor <> a.user_id
       and check_user_permission(p_actor, 'manage_tasks')
       and _task_holds(p_actor, a.assigned_seat, a.assigned_by)
    from task_assignments a where a.id = p_assignment
  ), false);
$$;

-- **يرى هذا الإسناد؟** صاحبُه، ومنشئُ المهمّة، وشاغلُ مقعدها، ومن يحكم عليه (شاغلُ مقعد من أسنده)، ومن فوق صاحبه في مقعدٍ (رؤيةً
-- بلا حكم)، ومشرفُ لجنةٍ لصاحبه فيها مقعد.
create or replace function public._task_sees(p_actor uuid, p_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select p_actor is not null and (
         a.user_id = p_actor
      or t.created_by = p_actor
      or _task_holds(p_actor, t.owner_seat, t.created_by)
      or _task_holds(p_actor, a.assigned_seat, a.assigned_by)
      or _task_degree(p_actor, a.user_id) > 0
      or exists (
        select 1 from user_roles ur
        where ur.user_id = a.user_id and ur.is_active and ur.committee_id is not null
          and _is_committee_supervisor(p_actor, ur.committee_id)
      ))
    from task_assignments a join tasks t on t.id = a.task_id
    where a.id = p_assignment
  ), false);
$$;

-- **يعدّل المهمّة ويغلقها ويلغيها ويعيد فتحها ويُسند فيها ويختار متقدّميها؟** شاغلُ مقعد صاحبها اليوم وحده، ما دام يملك القدرة (قرار
-- محمد ٢٠٢٦-١٢-٠٤، المدير السابع). كان يعدّلها أيضًا من يؤشّر على كلّ من فيها، فسقط ذلك مع سقوط الحكم بالدرجة.
create or replace function public._task_editable(p_actor uuid, p_task uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select p_actor is not null and check_user_permission(p_actor, 'manage_tasks')
       and _task_holds(p_actor, t.owner_seat, t.created_by)
    from tasks t where t.id = p_task
  ), false);
$$;

-- **أصحابُ المهمّة اليوم**: شاغلو مقعد صاحبها ممّن يملكون القدرة — إليهم يصل التقدّمُ وتذكيرُ المفتوحة الناقصة.
create or replace function public._task_owners(p_task uuid)
returns uuid[]
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select array_agg(h order by h)
    from tasks t, unnest(_task_holders(t.owner_seat, t.created_by)) h
    where t.id = p_task and check_user_permission(h, 'manage_tasks')
  ), '{}'::uuid[]);
$$;

-- **يتقدّم لمفتوحتها؟** يستطيع أحدُ أصحابها اليوم أن يُسند إليه (السلّمُ نفسُه)، وليس منهم.
create or replace function public._task_open_eligible(p_task uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null
     and not (p_user = any(_task_owners(p_task)))
     and exists (select 1 from unnest(_task_owners(p_task)) h where _task_can_assign(h, p_user));
$$;

-- **من يُبلَغ بتسليم إسنادٍ وبفوات موعده**: من يحكم عليه وحده، شاغلُ المقعد الذي أُسند منه اليوم (قرار محمد ٢٠٢٦-١٢-٠٤). كان يصل
-- أقربَ من فوقه درجةً إن غادر المُسنِدُ مقعدَه، فسقط ذلك: من فوقه يرى ولا يحكم. والمقعدُ الشاغرُ لا يُبلَّغ فيه أحد.
create or replace function public._task_markers(p_assignment uuid)
returns uuid[]
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select array_agg(h order by h)
    from task_assignments a, unnest(_task_holders(a.assigned_seat, a.assigned_by)) h
    where a.id = p_assignment and h <> a.user_id and check_user_permission(h, 'manage_tasks')
  ), '{}'::uuid[]);
$$;

-- **من يُبلَغ باعتذار صاحب الإسناد**: من يحكم عليه، وهو من يُبلَغ بتسليمه (كان صاحبُ المهمّة أوّلًا إن حكم عليه؛ والحكمُ اليومَ لمقعدٍ
-- واحد فلا يفترقان). يبقى اسمًا مستقلًّا لأنّ نداءه يقول ما يعني.
create or replace function public._task_judges(p_assignment uuid)
returns uuid[]
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select _task_markers(p_assignment);
$$;

-- ══ ٢) قراءةُ الغرفة (الخادمُ بمفتاح الخدمة، بمعرّفٍ من الجلسة) ═══════════════════════════════════════════════
-- الشاشةُ لا تنسخ الحكم: تسأل هذه الدوالَّ كما تسأل `task_committees_of`، فلا يفترق ما تُريه عمّا تقبله الكتابة.

-- من يُسند إليهم الفاعل، ودرجتُه على كلٍّ منهم: قائمةُ الإسناد، ومن تُعرض عليهم مهمّتُه المفتوحة.
create or replace function public.task_reach_of(p_actor uuid)
returns table(user_id uuid, degree smallint)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select t.user_id, max(a.lvl)::smallint
  from _task_seat_rows() a
  join _task_seat_rows() t
    on _task_above(a.cls, a.committee_id, a.department_id, t.cls, t.committee_id, t.department_id, t.council)
  where a.user_id = p_actor and t.user_id <> p_actor
    and check_user_permission(p_actor, 'manage_tasks')
  group by t.user_id;
$$;

-- ما يراه الفاعلُ من مهامّ غيره ومن مهامّه هو: كلُّ مهمّةٍ يملكها (بلا إسنادٍ أو بإسناداتها)، وكلُّ إسنادٍ لغيره يراه
-- (`_task_sees`)، وأيُّها يؤشّر عليه، وأيُّ مهمّةٍ يعدّلها. وإسناداتُه هو تُقرأ من جدولها مباشرةً.
create or replace function public.task_scope_of(p_actor uuid)
returns table(task_id uuid, assignment_id uuid, can_mark boolean, can_edit boolean)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with seen as (
    select a.id as aid, a.task_id
    from task_assignments a
    where a.user_id <> p_actor and _task_sees(p_actor, a.id)
  ), tasks_in as (
    -- ما أنشأه، وما يشغل مقعدَ صاحبه اليوم (ولو لم يُسنَد فيه أحدٌ بعد)
    select t.id from tasks t where t.created_by = p_actor or _task_holds(p_actor, t.owner_seat, t.created_by)
    union
    select s.task_id from seen s
  )
  select ti.id, s.aid, coalesce(s.aid is not null and _task_can_mark(p_actor, s.aid), false), _task_editable(p_actor, ti.id)
  from tasks_in ti
  left join seen s on s.task_id = ti.id;
$$;

-- المفتوحةُ للفاعل: يستطيع صاحبُها (شاغلُ مقعده اليوم، `_task_open_eligible`) أن يُسند إليه، وما زالت تقبل التقدّم (أو له فيها طلبٌ
-- ينتظر)، ولم يُسنَد إليه فيها بعد.
create or replace function public.task_open_for(p_actor uuid)
returns setof uuid
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select t.id
  from tasks t
  where t.assign_mode = 'open' and t.status = 'open'
    and t.created_by <> p_actor
    and not exists (select 1 from task_assignments a where a.task_id = t.id and a.user_id = p_actor)
    and (
      exists (select 1 from task_applicants ap where ap.task_id = t.id and ap.user_id = p_actor and ap.state = 'waiting')
      or (t.applying_closed_at is null
          and (t.due_on is null or t.due_on >= (now() at time zone 'Asia/Riyadh')::date)
          and _task_open_eligible(t.id, p_actor))
    );
$$;

-- ══ ٣) مساعداتُ السياسات (تقرأ الفاعلَ من الجلسة، فتُمنح لـ`authenticated`) ══════════════════════════════════
-- سياسةُ `tasks` تسأل الإسنادات، وسياسةُ الإسنادات تسأل المهامّ: فالسؤالُ بدوالَّ مفوَّضةٍ تتخطّى RLS كي لا تدور (42P17،
-- `tasks_04_break_policy_recursion`). ولا تأخذ فاعلًا: «الجلسةُ هي الحقيقة».
create or replace function public.task_visible(p_task uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce((
    select t.created_by = (select auth.uid())
        or _task_holds((select auth.uid()), t.owner_seat, t.created_by)
        or exists (select 1 from task_assignments a where a.task_id = t.id and _task_sees((select auth.uid()), a.id))
        or (t.id in (select task_open_for((select auth.uid()))))
    from tasks t where t.id = p_task
  ), false);
$$;

create or replace function public.task_assignment_visible(p_assignment uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select _task_sees((select auth.uid()), p_assignment);
$$;

create or replace function public.task_is_owner(p_task uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  -- صاحبُها اليوم: شاغلُ مقعد من أنشأها (قرار محمد ٢٠٢٦-١٢-٠٤)
  select _task_editable((select auth.uid()), p_task);
$$;

drop policy if exists tasks_select on public.tasks;
create policy tasks_select on public.tasks
  for select to authenticated
  using (task_visible(id) or check_user_permission((select auth.uid()), 'view_members'));

-- **القراءةُ بالسلّم وحده، بلا `view_members`** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): كانت القدرةُ تفتح لصاحبها بجلسته كلَّ
-- إسنادٍ وكلَّ تسليمٍ وملفّاته، أوسعَ ممّا يراه في الغرفة. ولا شيءَ في الخادم يقرأ الجدولين بجلسة صاحبها إلّا إسنادَه هو
-- (`requestTaskUpload`): الغرفةُ والملفُّ الشخصيّ يقرآن بمفتاح الخدمة بعد أن تقول القاعدةُ من يرى. ومتابعةُ الموارد البشريّة لحال
-- الناس في المهامّ أعدادٌ في الملفّ الشخصيّ (`members/_profile/data.ts`) لا محتوى.
drop policy if exists task_assignments_select on public.task_assignments;
create policy task_assignments_select on public.task_assignments
  for select to authenticated
  using (user_id = (select auth.uid())
         or task_assignment_visible(id));

drop policy if exists task_applicants_select on public.task_applicants;
create policy task_applicants_select on public.task_applicants
  for select to authenticated
  using (user_id = (select auth.uid()) or task_is_owner(task_id));

drop policy if exists task_files_select on public.task_files;
create policy task_files_select on public.task_files
  for select to authenticated
  using (task_assignment_visible(assignment_id));

-- ══ ٤) أدواتُ الكتابة الداخليّة ══════════════════════════════════════════════════════════════════════════════

-- اسمُ الفاعل وجنسُه للإشعار
create or replace function public._task_who(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object(
    'name', (select p.full_name from profiles p where p.id = p_user),
    'female', coalesce((select p.gender = 'female' from profiles p where p.id = p_user), false));
$$;

-- **يُغلق التقدّمَ لمهمّةٍ مفتوحة**: ومن بقي طلبُه ينتظر لم يُختر، فيصله ذلك (`task.not_picked`). `p_full`: اكتمل العدد،
-- وإلّا فصاحبُها أغلقه (أو أغلق المهمّةَ أو ألغاها).
create or replace function public._task_close_applying(p_task uuid, p_full boolean, p_actor uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_task tasks%rowtype; v_to uuid[];
begin
  select * into v_task from tasks where id = p_task;
  if not found or v_task.assign_mode <> 'open' then return; end if;
  update tasks set applying_closed_at = coalesce(applying_closed_at, now()), updated_at = now() where id = p_task;
  with passed as (
    update task_applicants set state = 'passed', decided_at = now()
    where task_id = p_task and state = 'waiting'
    returning user_id
  )
  select array_agg(user_id) into v_to from passed;
  if cardinality(v_to) > 0 then
    perform notify_event('task.not_picked', jsonb_build_object(
      'taskId', p_task, 'title', v_task.title, 'full', p_full, 'to', to_jsonb(v_to)
    ), p_actor);
  end if;
end;
$$;

-- **الإسنادُ نفسُه** — يناديه الإسنادُ المباشر واختيارُ المتقدّم: يحفظ من أسند ودرجتَه ومقعدَه، ويُبلغ صاحبَه، ويُغلق التقدّمَ
-- إن اكتمل عددُ المفتوحة. الأحكامُ قبله في من يناديه.
create or replace function public._task_do_assign(p_actor uuid, p_task uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_task tasks%rowtype; v_id uuid; v_seat jsonb := _task_seat(p_actor, p_user);
  v_applied boolean; v_count integer; v_who jsonb := _task_who(p_actor);
begin
  select * into v_task from tasks where id = p_task for update;
  if v_task.assign_mode = 'open' then
    select count(*) into v_count from task_assignments where task_id = p_task;
    if v_count >= v_task.seats then raise exception 'SEATS_FULL'; end if;
  end if;

  update task_applicants set state = 'picked', decided_at = now()
  where task_id = p_task and user_id = p_user and state = 'waiting';
  v_applied := found;

  insert into task_assignments (task_id, user_id, source, assigned_by, assigned_level, assigned_seat)
  values (p_task, p_user, case when v_applied then 'applied' else 'assigned' end,
          p_actor, _task_degree(p_actor, p_user), v_seat)
  on conflict (task_id, user_id) do nothing
  returning id into v_id;

  if v_id is null then return; end if;

  -- **الاختيارُ إسنادٌ عاديّ**: إشعارُه إشعارُ الإسناد نفسُه
  perform notify_event('task.assigned', jsonb_build_object(
    'taskId', v_task.id, 'assignmentId', v_id, 'userId', p_user,
    'title', v_task.title, 'dueOn', v_task.due_on,
    'by', v_seat, 'byName', v_who ->> 'name', 'byFemale', (v_who ->> 'female')::boolean
  ), p_actor);

  if v_task.assign_mode = 'open' and v_count + 1 >= v_task.seats then
    perform _task_close_applying(p_task, true, p_actor);
  end if;
end;
$$;

-- ══ ٥) دوالُّ الكتابة ══════════════════════════════════════════════════════════════════════════════════════

-- توقيعا الإنشاء والتسليم يتّسعان بمعاملاتٍ لها قيمٌ افتراضيّة، فيُحذف القديمان (وإلّا صار للاسم الواحد دالّتان يحتار بينهما
-- PostgREST). والنداءُ القديمُ بمعاملاته الأربعة أو الاثنين يصل الجديدةَ كما هو.
drop function if exists public.create_task(text, text, integer, date);
drop function if exists public.submit_task(uuid, text);

-- **الإنشاء**: لمن يملك القدرة. واللجنةُ اختياريّةٌ صارت (المهمّةُ تشمل من تحت صاحبها أيًّا كانت لجانُهم)، فإن سُمّيت لزم
-- أن يملك مهامَّها. والمفتوحةُ بعددها، ويصل كلَّ من يحقّ له التقدّمُ إشعارٌ «مهمّ» يبلغ الجوّال لحظةَ النشر،
-- مرّةً واحدة (`task.open_posted`، قرار المجلس الإداريّ).
create or replace function public.create_task(
  p_title text, p_description text, p_committee integer, p_due_on date,
  p_mode text default 'direct', p_seats integer default null, p_deliver text default 'text'
)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_id uuid; v_mode text := coalesce(p_mode, 'direct'); v_seat jsonb; v_to uuid[];
  v_who jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if btrim(coalesce(p_title, '')) = '' then raise exception 'TITLE_REQUIRED'; end if;
  if not check_user_permission(v_actor, 'manage_tasks') then raise exception 'NOT_AUTHORIZED'; end if;
  if p_committee is not null and not can_manage_tasks_of(v_actor, p_committee) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_mode not in ('direct', 'open') then raise exception 'BAD_MODE'; end if;
  if coalesce(p_deliver, 'text') not in ('files', 'text', 'done') then raise exception 'BAD_DELIVER'; end if;
  if v_mode = 'open' and (p_seats is null or p_seats not between 1 and 50) then raise exception 'SEATS_REQUIRED'; end if;

  v_seat := _task_seat(v_actor, null);
  insert into tasks (title, description, committee_id, due_on, created_by, assign_mode, seats, deliver_kind, owner_seat)
  values (btrim(p_title), nullif(btrim(coalesce(p_description, '')), ''), p_committee, p_due_on, v_actor,
          v_mode, case when v_mode = 'open' then p_seats end, coalesce(p_deliver, 'text'), v_seat)
  returning id into v_id;

  if v_mode = 'open' then
    select array_agg(r.user_id) into v_to from task_reach_of(v_actor) r;
    if cardinality(v_to) > 0 then
      v_who := _task_who(v_actor);
      perform notify_event('task.open_posted', jsonb_build_object(
        'taskId', v_id, 'title', btrim(p_title), 'dueOn', p_due_on, 'seats', p_seats,
        'by', v_seat, 'byName', v_who ->> 'name', 'byFemale', (v_who ->> 'female')::boolean,
        'to', to_jsonb(v_to)
      ), v_actor);
    end if;
  end if;
  return v_id;
end;
$$;

-- التعديلُ لصاحبها أو لمن يؤشّر على كلّ من فيها (`TASK_LOCKED`).
create or replace function public.update_task(p_task uuid, p_title text, p_description text, p_due_on date)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype; v_to uuid[];
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if btrim(coalesce(p_title, '')) = '' then raise exception 'TITLE_REQUIRED'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if not _task_editable(v_actor, p_task) then raise exception 'TASK_LOCKED'; end if;

  update tasks
  set title = btrim(p_title),
      description = nullif(btrim(coalesce(p_description, '')), ''),
      due_on = p_due_on, updated_at = now()
  where id = p_task;

  -- **تغيّرُ الموعد يصل من ينتظره** (قرار المجلس الإداريّ): أصحابُ الإسنادات المعلّقة، «مهمّ».
  if v_task.due_on is distinct from p_due_on then
    select array_agg(a.user_id) into v_to from task_assignments a where a.task_id = p_task and a.state = 'pending';
    if cardinality(v_to) > 0 then
      perform notify_event('task.due_changed', jsonb_build_object(
        'taskId', p_task, 'title', btrim(p_title), 'dueOn', p_due_on, 'was', v_task.due_on, 'to', to_jsonb(v_to)
      ), v_actor);
    end if;
  end if;
end;
$$;

-- **الإسنادُ إلى شخصٍ بعينه**: في مهمّةٍ يعدّلها الفاعل، إلى من يعلوه وحده. وفي المفتوحة يُسند صاحبُها بنفسه حين لا يكفي
-- المتقدّمون، فيُحسب في عددها.
create or replace function public.assign_task(p_task uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if p_user = v_actor then raise exception 'NOT_ON_SELF'; end if;
  if not _task_editable(v_actor, p_task) then raise exception 'NOT_AUTHORIZED'; end if;
  if not _task_can_assign(v_actor, p_user) then raise exception 'TARGET_NOT_BELOW'; end if;
  perform _task_do_assign(v_actor, p_task, p_user);
end;
$$;

-- **اختيارُ متقدّم**: لصاحب المهمّة وحده، من طلبٍ ينتظر، وما زال يستطيع الإسنادَ إليه.
create or replace function public.pick_task_applicant(p_task uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if not _task_editable(v_actor, p_task) then raise exception 'NOT_TASK_OWNER'; end if;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if not exists (select 1 from task_applicants where task_id = p_task and user_id = p_user and state = 'waiting') then
    raise exception 'APPLICANT_NOT_FOUND';
  end if;
  if not _task_can_assign(v_actor, p_user) then raise exception 'TARGET_NOT_BELOW'; end if;
  perform _task_do_assign(v_actor, p_task, p_user);
end;
$$;

-- **إغلاقُ التقدّم** لصاحب المفتوحة: من بقي ينتظر يُبلَغ أنّه لم يُختر.
create or replace function public.close_task_applying(p_task uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if not _task_editable(v_actor, p_task) then raise exception 'NOT_TASK_OWNER'; end if;
  if v_task.assign_mode <> 'open' then raise exception 'NOT_OPEN_TASK'; end if;
  perform _task_close_applying(p_task, false, v_actor);
end;
$$;

-- **التقدّمُ لمفتوحة**: لمن يستطيع صاحبُها الإسنادَ إليه، ما دامت تقبل التقدّم ولم يكتمل عددُها ولم يفت موعدُها. ويصل صاحبَها
-- بكلّ متقدّمٍ إشعارٌ «عاديّ» (`task.applied`).
create or replace function public.apply_task(p_task uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype; v_id uuid; v_who jsonb; v_owner uuid;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if v_task.assign_mode <> 'open' then raise exception 'NOT_OPEN_TASK'; end if;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if v_task.created_by = v_actor or v_actor = any(_task_owners(p_task)) then raise exception 'NOT_ON_SELF'; end if;
  if v_task.applying_closed_at is not null
     or (v_task.due_on is not null and v_task.due_on < (now() at time zone 'Asia/Riyadh')::date) then
    raise exception 'APPLYING_CLOSED';
  end if;
  if exists (select 1 from task_assignments where task_id = p_task and user_id = v_actor) then raise exception 'ALREADY_IN'; end if;
  if not _task_open_eligible(p_task, v_actor) then raise exception 'NOT_ELIGIBLE'; end if;
  if (select count(*) from task_assignments where task_id = p_task) >= v_task.seats then raise exception 'SEATS_FULL'; end if;

  insert into task_applicants (task_id, user_id) values (p_task, v_actor)
  on conflict (task_id, user_id) do nothing
  returning id into v_id;

  -- يصل أصحابَها اليوم (شاغلي مقعدها)، كلًّا بإشعاره
  if v_id is not null then
    v_who := _task_who(v_actor);
    foreach v_owner in array _task_owners(p_task) loop
      perform notify_event('task.applied', jsonb_build_object(
        'taskId', v_task.id, 'title', v_task.title, 'userId', v_owner,
        'name', v_who ->> 'name', 'female', (v_who ->> 'female')::boolean
      ), v_actor);
    end loop;
  end if;
end;
$$;

-- **سحبُ التقدّم** قبل الاختيار.
create or replace function public.withdraw_task_application(p_task uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid();
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  delete from task_applicants where task_id = p_task and user_id = v_actor and state = 'waiting';
  if not found then raise exception 'APPLICANT_NOT_FOUND'; end if;
end;
$$;

-- **النزعُ** عمّن يؤشّر عليه وحده، وما دام إسنادُه معلّقًا لم يُسلَّم. ومن اختير من المتقدّمين يسقط طلبُه معه.
--
-- **والقاعدةُ مصدرُ ما يُحذف من الدلو** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): كان الخادمُ يقرأ ملفّاتِ إسنادٍ يسمّيه المتصفّح
-- بمفتاح الخدمة، ثمّ ينادي النزع، والنزعُ يرجع ساكتًا إن لم يجد إسنادًا (قبل أيّ فحصٍ للصلاحيّة)، فيُحذف من الدلو تسليمُ أيّ أحد.
-- فصار: الصلاحيّةُ أوّلًا، والإسنادُ الغائبُ خطأٌ (`ASSIGNMENT_NOT_FOUND`) لا سكوت، والمؤشَّرُ عليه خطأٌ لا نجاحٌ صامت، والدالّةُ
-- **تُرجع مساراتِ ما حذفته من `task_files`**، فلا يحذف الخادمُ من الدلو إلّا إيّاها.
-- **ولا يُنزع تسليمٌ ينتظر الحكم** (`ALREADY_SUBMITTED`): كان النزعُ يمحو تسليمًا وملفّاتِه بلا رجعة؛ ومن سلّم يُحكم عليه.
-- ويتغيّر نوعُ ما تُرجعه (كانت `void`)، و`create or replace` لا يغيّره: فتُحذف أوّلًا، والمنحُ في ٦ يعود عليها.
drop function if exists public.unassign_task(uuid, uuid);
create function public.unassign_task(p_task uuid, p_user uuid)
returns text[]
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_paths text[];
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not exists (select 1 from tasks where id = p_task) then raise exception 'TASK_NOT_FOUND'; end if;
  -- الصلاحيّةُ قبل السؤال عن الإسناد: لا يُعرف من في المهمّة إلّا لمن يحكم فيها على أحدٍ أو يشغل مقعدَ صاحبها
  if not check_user_permission(v_actor, 'manage_tasks')
     or not (_task_editable(v_actor, p_task)
             or exists (select 1 from task_assignments x where x.task_id = p_task and _task_can_mark(v_actor, x.id))) then
    raise exception 'NOT_JUDGE';
  end if;
  select * into v_row from task_assignments where task_id = p_task and user_id = p_user for update;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if not _task_can_mark(v_actor, v_row.id) then raise exception 'NOT_JUDGE'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;
  if v_row.submitted_at is not null then raise exception 'ALREADY_SUBMITTED'; end if;

  -- الملفّاتُ قبل صفّها (كانت تذهب معه بالتتالي فلا يُعرف ما ذهب)، ومساراتُها هي ما يُرجَع
  with gone as (delete from task_files where assignment_id = v_row.id returning path)
  select coalesce(array_agg(path), '{}') into v_paths from gone;
  delete from task_assignments where id = v_row.id;
  delete from task_applicants where task_id = p_task and user_id = p_user;
  -- يعلم صاحبُه أنّها لم تعد عليه (قرار المجلس الإداريّ)، «مهمّ»
  perform notify_event('task.unassigned', jsonb_build_object(
    'taskId', p_task, 'userId', p_user, 'title', (select title from tasks where id = p_task)
  ), v_actor);
  return v_paths;
end;
$$;

-- **التسليمُ بشكل مهمّته** ما دام الإسنادُ معلّقًا والمهمّةُ مفتوحة:
-- - **نصّ**: الكلامُ هو التسليم، ومسحُه رجوعٌ عنه (كما كان).
-- - **ملفّات**: قائمتُها كاملةً (`p_files`: مسارٌ واسمٌ وحجمٌ ونوع، يفحصها الخادمُ في الدلو قبل أن يناديه)، والسطرُ اختياريّ.
-- - **أنجزتها**: الضغطةُ هي التسليم، ولا كلام.
-- و`submitted_at` ساعةُ آخر تغيير: ما يقرؤه من يؤشّر هو ما سُلّم في تلك الساعة، فتعديلٌ بعد الموعد يُعرض «بعد الموعد».
-- وأوّلُ تسليمٍ (أو تسليمٌ بعد رجوع) يُبلغ من يؤشّر عليه، وتعديلُه لا.
create or replace function public.submit_task(p_assignment uuid, p_submission text, p_files jsonb default null)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_task tasks%rowtype;
  v_text text := nullif(btrim(coalesce(p_submission, '')), ''); v_to uuid[]; v_on boolean; v_who jsonb; f jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if v_row.user_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  select * into v_task from tasks where id = v_row.task_id;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;
  -- **لا تسليمَ والاعتذارُ قائم** (محمد ٢٠٢٦-١٢-٠٤، المدير السابع): من اعتذر يسحب اعتذارَه أوّلًا ثمّ يسلّم. كان التسليمُ يطوي
  -- الاعتذارَ وحده، فيرى العضو «أنجزتها» بجانب «اعتذارك ينتظر الحكم»: أمران متناقضان في كرتٍ واحد.
  if v_row.excuse is not null then raise exception 'EXCUSE_PENDING'; end if;
  if v_text is not null and char_length(v_text) > 4000 then raise exception 'SUBMISSION_TOO_LONG'; end if;

  if v_task.deliver_kind = 'files' then
    if p_files is null or jsonb_typeof(p_files) <> 'array' or jsonb_array_length(p_files) = 0 then raise exception 'FILES_REQUIRED'; end if;
    if jsonb_array_length(p_files) > 10 then raise exception 'TOO_MANY_FILES'; end if;
    if v_text is not null and char_length(v_text) > 300 then raise exception 'SUBMISSION_TOO_LONG'; end if;
    delete from task_files where assignment_id = p_assignment;
    for f in select * from jsonb_array_elements(p_files) loop
      begin
        insert into task_files (assignment_id, path, name, size, type)
        values (p_assignment, f ->> 'path', left(btrim(coalesce(f ->> 'name', '')), 200), (f ->> 'size')::integer, f ->> 'type');
      exception when check_violation or not_null_violation or unique_violation or invalid_text_representation then
        raise exception 'BAD_FILE';
      end;
    end loop;
    v_on := true;
  elsif v_task.deliver_kind = 'done' then
    v_text := null;
    v_on := true;
  else
    v_on := v_text is not null;
  end if;

  update task_assignments
  set submission   = v_text,
      submitted_at = case when v_on then now() end
  where id = p_assignment;

  if v_on and v_row.submitted_at is null then
    v_to := _task_markers(p_assignment);
    if cardinality(v_to) > 0 then
      v_who := _task_who(v_actor);
      perform notify_event('task.submitted', jsonb_build_object(
        'taskId', v_task.id, 'assignmentId', p_assignment, 'title', v_task.title,
        'name', v_who ->> 'name', 'female', (v_who ->> 'female')::boolean, 'kind', v_task.deliver_kind,
        'late', v_task.due_on is not null and (now() at time zone 'Asia/Riyadh')::date > v_task.due_on,
        'to', to_jsonb(v_to)
      ), v_actor);
    end if;
  end if;
end;
$$;

-- **الرجوعُ عن التسليم** قبل التأشير (الملفّاتُ و«أنجزتها»؛ والنصُّ يُرجَع عنه بمسحه أيضًا).
create or replace function public.withdraw_task_submission(p_assignment uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_task tasks%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if v_row.user_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  select * into v_task from tasks where id = v_row.task_id;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;

  delete from task_files where assignment_id = p_assignment;
  update task_assignments set submission = null, submitted_at = null where id = p_assignment;
end;
$$;

-- التأشيرُ لمن يؤشّر على الإسناد، في سجلّ النشاط، ثمّ يُبلغ صاحبَه (حين تتغيّر الحالُ أو الملحوظة).
create or replace function public.mark_task(p_assignment uuid, p_state text, p_note text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_task tasks%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), ''); v_seat jsonb; v_who jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_state not in ('pending', 'delivered', 'missed', 'excused') then raise exception 'BAD_STATE'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  select * into v_task from tasks where id = v_row.task_id;
  if v_row.user_id = v_actor then raise exception 'NOT_ON_SELF'; end if;
  if not _task_can_mark(v_actor, p_assignment) then raise exception 'NOT_JUDGE'; end if;
  -- **«معلّقة» تفتح التسليمَ، والتسليمُ لا يُقبل إلّا في مفتوحة** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): كان الإرجاعُ في مغلقةٍ
  -- أو ملغاة يُبلغ صاحبَه «تقدر تسلّمها الحين» ثمّ يردّه `submit_task` بـ`TASK_CLOSED`. والحكمُ بعد الإغلاق يبقى مقبولًا (يُغلق القائدُ
  -- ثمّ يؤشّر)، وفي الملغاة لا (أدناه).
  if p_state = 'pending' and v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  -- **لا حكمَ في الملغاة** (محمد ٢٠٢٦-١٢-٠٥، المدير التاسع، من «الحاليّة» و«البديل» متجاورَين): من أُلغيت مهمّتُه بلغه «ما عليك فيها
  -- شيء»، فلا يُحكم عليه بعدها، والنقاطُ ستُبنى على الحكم. ومن أراد أن يحكم على من سلّم فقبل الإلغاء. (والمغلقةُ يُحكم فيها: يُغلق القائدُ ثمّ يحكم.)
  if v_task.status = 'cancelled' then raise exception 'TASK_CANCELLED'; end if;

  update task_assignments
  set state     = p_state,
      note      = v_note,
      marked_by = case when p_state = 'pending' then null else v_actor end,
      marked_at = case when p_state = 'pending' then null else now() end,
      -- الإرجاعُ إلى «معلّقة» يبدأ من جديد: لا يعود اعتذارٌ حُكم فيه طلبًا منتظرًا
      excuse    = case when p_state = 'pending' and v_row.state <> 'pending' then null else excuse end,
      excuse_at = case when p_state = 'pending' and v_row.state <> 'pending' then null else excuse_at end
  where id = p_assignment;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'mark_task', 'profile', v_row.user_id::text,
          jsonb_build_object('task_id', v_task.id, 'assignment_id', p_assignment, 'title', v_task.title,
                             'from', v_row.state, 'to', p_state, 'note', v_note));

  v_seat := _task_seat(v_actor, v_row.user_id);
  v_who := _task_who(v_actor);
  if p_state <> 'pending' and (v_row.state is distinct from p_state or v_row.note is distinct from v_note) then
    perform notify_event('task.marked', jsonb_build_object(
      'taskId', v_task.id, 'assignmentId', p_assignment, 'userId', v_row.user_id,
      'title', v_task.title, 'state', p_state, 'note', v_note,
      'by', v_seat, 'byName', v_who ->> 'name', 'byFemale', (v_who ->> 'female')::boolean
    ), v_actor);
  end if;

  -- **والرجوعُ إلى «معلّقة» يفتح التسليمَ من جديد**: كان تذكيرُ «فات الموعد» يدفع إلى «لم تُسلَّم» فينغلق التسليمُ المتأخّر
  -- المقبول. فإن أرجعه من يؤشّر عليه عَلِمَ صاحبُه أنّ له أن يسلّم.
  if p_state = 'pending' and v_row.state <> 'pending' then
    perform notify_event('task.reopened', jsonb_build_object(
      'taskId', v_task.id, 'assignmentId', p_assignment, 'userId', v_row.user_id, 'title', v_task.title,
      'by', v_seat, 'byName', v_who ->> 'name', 'byFemale', (v_who ->> 'female')::boolean
    ), v_actor);
  end if;
end;
$$;

-- الإغلاقُ والإلغاءُ وإعادةُ الفتح لمن يعدّل المهمّة (`TASK_LOCKED`). وإغلاقُ المفتوحة أو إلغاؤها يُغلق تقدّمَها.
create or replace function public.set_task_status(p_task uuid, p_status text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_task tasks%rowtype; v_to uuid[];
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_status not in ('open', 'closed', 'cancelled') then raise exception 'BAD_STATUS'; end if;
  select * into v_task from tasks where id = p_task;
  if not found then raise exception 'TASK_NOT_FOUND'; end if;
  if not _task_editable(v_actor, p_task) then raise exception 'TASK_LOCKED'; end if;

  update tasks set status = p_status, updated_at = now() where id = p_task;
  if p_status <> 'open' and v_task.assign_mode = 'open' then
    perform _task_close_applying(p_task, false, v_actor);
  end if;

  -- **الإلغاءُ يصل من كانت عليه** (قرار المجلس الإداريّ): أصحابُ الإسنادات المعلّقة، «مهمّ».
  if p_status = 'cancelled' and v_task.status <> 'cancelled' then
    select array_agg(a.user_id) into v_to from task_assignments a where a.task_id = p_task and a.state = 'pending';
    if cardinality(v_to) > 0 then
      perform notify_event('task.cancelled', jsonb_build_object('taskId', p_task, 'title', v_task.title, 'to', to_jsonb(v_to)), v_actor);
    end if;
  end if;

  -- **والإغلاقُ يصل من لم يسلّم** (محمد ٢٠٢٦-١٢-٠٥، المدير التاسع، من «الحاليّة» و«البديل» متجاورَين): الإغلاقُ يمنع التسليمَ المتأخّر،
  -- وكان صامتًا فلا يعرف صاحبُ الإسناد أنّ بابه أُغلق حتى يفتح البوّابة، وقد يُحكم عليه بعدها «لم تُسلَّم». فيصل كلَّ إسنادٍ معلّقٍ لم
  -- يُسلَّم (ومنه صاحبُ الاعتذار المنتظر)، «مهمّ» كالإلغاء وتغيير الموعد، بلا بريد. ومن سلّم لا يصله: تسليمُه باقٍ ينتظر الحكم.
  if p_status = 'closed' and v_task.status = 'open' then
    select array_agg(a.user_id) into v_to from task_assignments a
    where a.task_id = p_task and a.state = 'pending' and a.submitted_at is null;
    if cardinality(v_to) > 0 then
      perform notify_event('task.closed', jsonb_build_object('taskId', p_task, 'title', v_task.title, 'to', to_jsonb(v_to)), v_actor);
    end if;
  end if;

  -- **ورجوعُ الملغاة يصل من بلغه إلغاؤها** (المدير السابع ٢٠٢٦-١٢-٠٤، المراجعة المستقلّة): كان صامتًا، فيبقى صاحبُ الإسناد على
  -- «ما عليك فيها شيء» ومهمّتُه عادت تنتظره. أصحابُ الإسنادات المعلّقة، «مهمّ» كالإلغاء، بلا بريد. (`task.restored` لا
  -- `task.reopened`: ذاك اسمُ إرجاع التأشير إلى «معلّقة» في `mark_task`.)
  if p_status = 'open' and v_task.status = 'cancelled' then
    select array_agg(a.user_id) into v_to from task_assignments a where a.task_id = p_task and a.state = 'pending';
    if cardinality(v_to) > 0 then
      perform notify_event('task.restored', jsonb_build_object(
        'taskId', p_task, 'title', v_task.title, 'dueOn', v_task.due_on, 'to', to_jsonb(v_to)
      ), v_actor);
    end if;
  end if;
end;
$$;

-- **الاعتذارُ قبل الموعد** (قرار المجلس الإداريّ): لصاحب إسنادٍ معلّقٍ لم يسلّم، في مهمّةٍ مفتوحة لم يمضِ يومُ موعدها، بسببٍ
-- يكتبه. يصل من يحكم عليه «مهمًّا»، وفي سجلّ النشاط، ولا يغيّر الحال.
create or replace function public.request_task_excuse(p_assignment uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_task tasks%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), ''); v_to uuid[]; v_who jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if v_reason is null then raise exception 'REASON_REQUIRED'; end if;
  if char_length(v_reason) > 500 then raise exception 'REASON_TOO_LONG'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if v_row.user_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  select * into v_task from tasks where id = v_row.task_id;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;
  if v_row.submitted_at is not null then raise exception 'ALREADY_SUBMITTED'; end if;
  if v_task.due_on is not null and (now() at time zone 'Asia/Riyadh')::date > v_task.due_on then raise exception 'EXCUSE_LATE'; end if;

  update task_assignments set excuse = v_reason, excuse_at = now() where id = p_assignment;
  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'task_excuse', 'profile', v_actor::text,
          jsonb_build_object('task_id', v_task.id, 'assignment_id', p_assignment, 'title', v_task.title, 'reason', v_reason));

  -- تعديلُ السبب لا يُشعر مرّةً ثانية
  if v_row.excuse is null then
    v_to := _task_judges(p_assignment);
    if cardinality(v_to) > 0 then
      v_who := _task_who(v_actor);
      perform notify_event('task.excuse_requested', jsonb_build_object(
        'taskId', v_task.id, 'assignmentId', p_assignment, 'title', v_task.title, 'reason', v_reason,
        'name', v_who ->> 'name', 'female', (v_who ->> 'female')::boolean, 'to', to_jsonb(v_to)
      ), v_actor);
    end if;
  end if;
end;
$$;

-- **سحبُ الاعتذار** قبل أن يُحكم فيه.
create or replace function public.withdraw_task_excuse(p_assignment uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row task_assignments%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if v_row.user_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;
  if v_row.excuse is null then raise exception 'NO_EXCUSE'; end if;
  -- الاعتذارُ وسحبُه وردُّه في مفتوحةٍ وحدها (المدير السابع ٢٠٢٦-١٢-٠٤): في المغلقة والملغاة لا ينتظر أحدٌ شيئًا يُعتذر عنه
  if (select status from tasks where id = v_row.task_id) <> 'open' then raise exception 'TASK_CLOSED'; end if;

  update task_assignments set excuse = null, excuse_at = null where id = p_assignment;
  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'task_excuse_withdrawn', 'profile', v_actor::text,
          jsonb_build_object('task_id', v_row.task_id, 'assignment_id', p_assignment));
end;
$$;

-- **إبقاؤها عليه**: من يحكم يردّ الاعتذار بملحوظةٍ اختياريّة، فيُطوى الطلبُ وتبقى المهمّةُ «معلّقة» على صاحبها، ويصله ذلك «مهمًّا».
-- (وقبولُه هو تأشيرُ «معذور» نفسُه بـ`mark_task`.)
create or replace function public.decline_task_excuse(p_assignment uuid, p_note text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row task_assignments%rowtype; v_task tasks%rowtype;
  v_note text := nullif(btrim(coalesce(p_note, '')), ''); v_who jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from task_assignments where id = p_assignment;
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;
  if not _task_can_mark(v_actor, p_assignment) then raise exception 'NOT_JUDGE'; end if;
  if v_row.state <> 'pending' then raise exception 'ALREADY_MARKED'; end if;
  if v_row.excuse is null then raise exception 'NO_EXCUSE'; end if;
  select * into v_task from tasks where id = v_row.task_id;
  if v_task.status <> 'open' then raise exception 'TASK_CLOSED'; end if;

  update task_assignments set excuse = null, excuse_at = null where id = p_assignment;
  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'task_excuse_declined', 'profile', v_row.user_id::text,
          jsonb_build_object('task_id', v_task.id, 'assignment_id', p_assignment, 'title', v_task.title,
                             'reason', v_row.excuse, 'note', v_note));
  v_who := _task_who(v_actor);
  perform notify_event('task.excuse_declined', jsonb_build_object(
    'taskId', v_task.id, 'assignmentId', p_assignment, 'userId', v_row.user_id, 'title', v_task.title, 'note', v_note,
    'by', _task_seat(v_actor, v_row.user_id), 'byName', v_who ->> 'name', 'byFemale', (v_who ->> 'female')::boolean
  ), v_actor);
end;
$$;

-- ══ ٦) المنح ══════════════════════════════════════════════════════════════════════════════════════════════

-- دوالُّ الكتابة: للمسجَّل وحده (الفاعلُ من جلسته)، لا للزائر ولا لـPUBLIC. والجديدةُ منها تولد مغلقةً في القاعدة الحيّة،
-- فالمنحُ هنا صريحٌ لأنّ المتصفّح يناديها بجلسة صاحبها (`dashboard/tasks/actions.ts`).
revoke execute on function public.create_task(text, text, integer, date, text, integer, text) from public, anon;
revoke execute on function public.update_task(uuid, text, text, date)                        from public, anon;
revoke execute on function public.assign_task(uuid, uuid)                                    from public, anon;
revoke execute on function public.pick_task_applicant(uuid, uuid)                            from public, anon;
revoke execute on function public.close_task_applying(uuid)                                  from public, anon;
revoke execute on function public.apply_task(uuid)                                           from public, anon;
revoke execute on function public.withdraw_task_application(uuid)                            from public, anon;
revoke execute on function public.unassign_task(uuid, uuid)                                  from public, anon;
revoke execute on function public.submit_task(uuid, text, jsonb)                             from public, anon;
revoke execute on function public.withdraw_task_submission(uuid)                             from public, anon;
revoke execute on function public.mark_task(uuid, text, text)                                from public, anon;
revoke execute on function public.request_task_excuse(uuid, text)                            from public, anon;
revoke execute on function public.withdraw_task_excuse(uuid)                                 from public, anon;
revoke execute on function public.decline_task_excuse(uuid, text)                            from public, anon;
revoke execute on function public.set_task_status(uuid, text)                                from public, anon;
grant  execute on function public.create_task(text, text, integer, date, text, integer, text) to authenticated;
grant  execute on function public.update_task(uuid, text, text, date)                        to authenticated;
grant  execute on function public.assign_task(uuid, uuid)                                    to authenticated;
grant  execute on function public.pick_task_applicant(uuid, uuid)                            to authenticated;
grant  execute on function public.close_task_applying(uuid)                                  to authenticated;
grant  execute on function public.apply_task(uuid)                                           to authenticated;
grant  execute on function public.withdraw_task_application(uuid)                            to authenticated;
grant  execute on function public.unassign_task(uuid, uuid)                                  to authenticated;
grant  execute on function public.submit_task(uuid, text, jsonb)                             to authenticated;
grant  execute on function public.withdraw_task_submission(uuid)                             to authenticated;
grant  execute on function public.mark_task(uuid, text, text)                                to authenticated;
grant  execute on function public.request_task_excuse(uuid, text)                            to authenticated;
grant  execute on function public.withdraw_task_excuse(uuid)                                 to authenticated;
grant  execute on function public.decline_task_excuse(uuid, text)                            to authenticated;
grant  execute on function public.set_task_status(uuid, text)                                to authenticated;

-- مساعداتُ السياسات تقرأ الفاعلَ من الجلسة، وسياساتُها `to authenticated`: فتُمنح له وإلّا سقطت السياسةُ بـ«permission denied».
revoke execute on function public.task_visible(uuid)            from public, anon;
revoke execute on function public.task_assignment_visible(uuid) from public, anon;
revoke execute on function public.task_is_owner(uuid)           from public, anon;
grant  execute on function public.task_visible(uuid)            to authenticated;
grant  execute on function public.task_assignment_visible(uuid) to authenticated;
grant  execute on function public.task_is_owner(uuid)           to authenticated;

-- المساعداتُ التي تأخذ الفاعلَ مُعاملًا: تُنادى من داخل الدوالّ أعلاه، أو من الخادم بمفتاح الخدمة بمعرّفٍ من الجلسة
-- (`dashboard/tasks/data.ts`، كأختها `task_committees_of`). فلا تُمنح لمتصفّح.
revoke execute on function public._task_seat_rows()                              from public, anon, authenticated;
revoke execute on function public._task_above(text, integer, integer, text, integer, integer, text) from public, anon, authenticated;
revoke execute on function public._task_degree(uuid, uuid)                       from public, anon, authenticated;
revoke execute on function public._task_can_assign(uuid, uuid)                   from public, anon, authenticated;
revoke execute on function public._task_seat(uuid, uuid)                         from public, anon, authenticated;
revoke execute on function public._task_can_mark(uuid, uuid)                     from public, anon, authenticated;
revoke execute on function public._task_holders(jsonb, uuid)                     from public, anon, authenticated;
revoke execute on function public._task_holds(uuid, jsonb, uuid)                 from public, anon, authenticated;
revoke execute on function public._task_owners(uuid)                             from public, anon, authenticated;
revoke execute on function public._task_open_eligible(uuid, uuid)                from public, anon, authenticated;
revoke execute on function public._task_sees(uuid, uuid)                         from public, anon, authenticated;
revoke execute on function public._task_editable(uuid, uuid)                     from public, anon, authenticated;
revoke execute on function public._task_markers(uuid)                            from public, anon, authenticated;
revoke execute on function public._task_who(uuid)                                from public, anon, authenticated;
revoke execute on function public._task_judges(uuid)                             from public, anon, authenticated;
revoke execute on function public._task_close_applying(uuid, boolean, uuid)      from public, anon, authenticated;
revoke execute on function public._task_do_assign(uuid, uuid, uuid)              from public, anon, authenticated;
revoke execute on function public.task_reach_of(uuid)                            from public, anon, authenticated;
revoke execute on function public.task_scope_of(uuid)                            from public, anon, authenticated;
revoke execute on function public.task_open_for(uuid)                            from public, anon, authenticated;
grant  execute on function public.task_reach_of(uuid) to service_role;
grant  execute on function public.task_scope_of(uuid) to service_role;
grant  execute on function public.task_open_for(uuid) to service_role;
