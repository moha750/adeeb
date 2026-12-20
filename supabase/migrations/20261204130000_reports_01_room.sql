-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- غرفةُ التقارير (١) — الطلبُ والتصميمُ والإرسالُ والحكمُ والأرشيف
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- قرارُ محمد (٢٠٢٦-١٢-٠٤، بعد نقاش): التقريرُ **يُصمَّم داخل البوّابة لا يُرفع**: صفحاتٌ بهويّة أدِيب (عنوانٌ ونصٌّ وأرقامٌ وصور) تخرج
-- مستندًا يُنزَّل PDF، ويُحفظ في أرشيفٍ مرتّبٍ بالوحدة والتاريخ. يكتبه قادةُ اللجان ومنسّقو الأقسام والإدارات، بصياغةٍ حرّة.
-- **غرفةٌ واحدةٌ للتصميم والإرسال، مربوطةٌ بالمهامّ**: الرئيسةُ التنفيذيّة تطلب التقريرَ من هنا (ممّن، وموعده)، فيصل صاحبَه إشعارًا ويُسجَّل
-- مهمّةً في «مهامّي» بزرّ «افتح التقرير»؛ ويصمّمه ويرسله من الغرفة نفسِها، والإرسالُ يُحسب تسليمًا للمهمّة. وتقريرٌ لم يُطلب يُصمَّم
-- ويُؤرشف وحده. **والحكمُ للرئيسة التنفيذيّة** («سُلّمت» أو «لم تُسلَّم» أو «أُعفي»): الإرسالُ وحده لا يُحسب، فتقريرٌ فارغٌ يُرسَل
-- ليُعَدّ، والنقاطُ ستُبنى على الحكم. **و«أُعفي» لا «معذور»** (محمد ٢٠٢٦-١٢-٠٧): «معذور» تحتمل «أُعطي وقتًا» و«أُعفي من التقرير»،
-- فصار الحكمُ ثلاثةً لا لبس فيها، و«أُعفي» نهائيٌّ يُقفل التقرير ولا يُحسب على اللجنة. **وإعطاءُ الوقت فعلٌ لا حكم**: «مدّد الموعد»
-- (`extend_report`، §٨) يغيّر موعدَ تقريرٍ واحدٍ (`reports.due_on`) ويُبقيه منتظرًا.
--
-- **هذا الترحيلُ لا يمسّ جداولَ المهامّ ولا دوالَّها**: المهامّ (٥) لم تُطبَّق يومَ كُتب. فالربطُ عمودان فارغان هنا (`task_id`،
-- `task_assignment_id`) ونقطتان موسومتان («ربطُ المهامّ») في `request_report` و`send_report` و`judge_report`، وتفصيلُه في تقرير
-- غرفة التقارير لمن يربطها بعد إطلاق المهامّ. والإشعاران هنا «ذكّره» (`report.reminder`، §٧) و«مدّد الموعد» (`report.extended`، §٨)؛
-- ونوعا الإشعار (`report.requested`، `report.judged`) ينتظران الكتالوج.
--
-- **نوعان لا ثالث لهما** (محمد ٢٠٢٦-١٢-٠٧): «تقرير شهري» و«آخر». حُذف «تقرير تفعيل اللجان» (`activation`) قبل تطبيق هذا الترحيل.
--
-- **القراءةُ بمفتاح الخدمة وحده** (الجداولُ بلا سياسات: لا قراءةَ ولا كتابةَ من المتصفّح)، **والكتابةُ بدوالَّ تعرف الفاعلَ من
-- `auth.uid()`** (الجلسةُ هي الحقيقة، `security_02`)، مولودةٌ مغلقةً ثمّ تُمنح لـ`authenticated` وحده.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

-- ══ ١) الجداول ═════════════════════════════════════════════════════════════════════════════════════════════════

-- **الطلب**: ما طلبته الرئيسةُ التنفيذيّة، مرّةً لعدّة وحدات. وكلُّ وحدةٍ تقريرُها صفٌّ في `reports`.
create table if not exists public.report_requests (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('monthly', 'other')),
  title        text not null check (btrim(title) <> '' and char_length(title) <= 120),
  -- الشهرُ الذي يغطّيه (أوّلُ يومٍ منه)، أو لا شهرَ لتقريرٍ لا فترةَ له
  period       date check (period is null or extract(day from period) = 1),
  due_on       date,
  note         text check (note is null or char_length(note) <= 500),
  requested_by uuid not null references public.profiles(id),
  -- ربطُ المهامّ: المهمّةُ التي وُلدت مع الطلب (تُملأ بعد إطلاق المهامّ)
  task_id      uuid references public.tasks(id) on delete set null,
  status       text not null default 'open' check (status in ('open', 'closed', 'cancelled')),
  created_at   timestamptz not null default now()
);

comment on table public.report_requests is
  'طلباتُ التقارير — تطلبها الرئيسةُ التنفيذيّة من القادة والمنسّقين والإدارات (قرار محمد ٢٠٢٦-١٢-٠٤). وكلُّ وحدةٍ تقريرُها صفٌّ في reports.';

-- **التقرير**: صفحاتٌ تُصمَّم في البوّابة. `doc` ما يُرسَم (كتلُه: عنوانٌ ونصٌّ وأرقامٌ وصور) لا الصورةُ المرسومة: الرسمُ والتنزيلُ في
-- المتصفّح (`lib/reports/paper.ts`)، فيُعاد الرسمُ منه مطابقًا متى طُلب.
create table if not exists public.reports (
  id                 uuid primary key default gen_random_uuid(),
  request_id         uuid references public.report_requests(id) on delete set null,
  kind               text not null check (kind in ('monthly', 'other')),
  title              text not null check (btrim(title) <> '' and char_length(title) <= 120),
  period             date check (period is null or extract(day from period) = 1),
  -- الوحدةُ: لجنةٌ أو إدارة (`committee_id`) أو قسم (`department_id`) — واحدةٌ لا غير
  committee_id       integer references public.committees(id) on delete set null,
  department_id      integer references public.departments(id) on delete set null,
  unit_name          text not null,
  author_id          uuid not null references public.profiles(id),
  -- مقعدُ كاتبه يومَ كُتب («قائد لجنة التصوير»): يبقى في الأرشيف ولو تبدّل المقعد
  author_seat        text,
  doc                jsonb not null default '{"blocks": []}'::jsonb,
  pages              smallint check (pages is null or pages between 1 and 60),
  -- مطلوبٌ لم يُفتح ← مسوّدة ← أُرسل (والأرشيفُ ما أُرسل)
  status             text not null default 'draft' check (status in ('requested', 'draft', 'sent')),
  sent_at            timestamptz,
  -- موعدُ هذا التقرير وحده إن مُدّد («مدّد الموعد»، `extend_report`): يُقرأ بدل موعد الطلب، ولا يمسّ موعدَ غيره ممّن طُلب منهم
  due_on             date,
  -- الحكمُ لما طُلب وحده، بيد الرئيسة التنفيذيّة: «سُلّمت» و«لم تُسلَّم» و«أُعفي» (`exempt`، كان `excused` «معذور» حتى ٢٠٢٦-١٢-٠٧)
  verdict            text check (verdict in ('delivered', 'missed', 'exempt')),
  verdict_note       text check (verdict_note is null or char_length(verdict_note) <= 500),
  verdict_by         uuid references public.profiles(id),
  verdict_at         timestamptz,
  -- ربطُ المهامّ: إسنادُ صاحب التقرير في مهمّة الطلب (يُملأ بعد إطلاق المهامّ)
  task_assignment_id uuid references public.task_assignments(id) on delete set null,
  -- آخرُ «ذكّره» من الرئيسة التنفيذيّة (`remind_report`): به يُفرض «مرّةً في اليوم» وتقول الشاشةُ «ذكّرتِه اليوم»
  last_reminded_at   timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint reports_one_unit check ((committee_id is null) <> (department_id is null)),
  constraint reports_sent_shape check ((status = 'sent') = (sent_at is not null)),
  constraint reports_verdict_shape check ((verdict is null) = (verdict_at is null) and (verdict is null or request_id is not null)),
  constraint reports_delivered_sent check (verdict is distinct from 'delivered' or status = 'sent'),
  -- `coalesce` لازم (مِخبرٌ محلّيّ ٢٠٢٦-١٢-٠٥): مستندٌ بلا `blocks` يجعل الشرطَ NULL، والقيدُ يُمرّر NULL، فيُحفظ `{}` ويُرسَل فارغًا
  constraint reports_doc_shape check (coalesce(jsonb_typeof(doc -> 'blocks') = 'array' and jsonb_array_length(doc -> 'blocks') <= 60, false))
);

comment on table public.reports is
  'التقارير — تُصمَّم في البوّابة وتُرسل وتُؤرشف بوحدتها وتاريخها. والحكمُ (verdict) للرئيسة التنفيذيّة على ما طُلب وحده.';

create index if not exists reports_request_idx on public.reports (request_id);
create index if not exists reports_author_idx  on public.reports (author_id);
create index if not exists reports_unit_idx    on public.reports (committee_id, department_id, sent_at desc);
-- وحدةٌ واحدةٌ لا يُطلب منها التقريرُ نفسُه مرّتين
create unique index if not exists reports_request_unit_key on public.reports (request_id, coalesce(committee_id, 0), coalesce(department_id, 0)) where request_id is not null;

-- لا سياسات: القراءةُ بمفتاح الخدمة في الخادم، والكتابةُ بالدوالّ وحدها
alter table public.report_requests enable row level security;
alter table public.reports         enable row level security;
revoke all on public.report_requests from anon, authenticated;
revoke all on public.reports         from anon, authenticated;

-- ══ ٢) المساعدات ═══════════════════════════════════════════════════════════════════════════════════════════════

-- **الوحداتُ التي يكتب صاحبُها تقريرَها**: قائدُ الإدارة (المجلسُ الإداريّ)، وقائدُ اللجنة (المجلسُ التشغيليّ؛ لا النائب)، ومنسّقُ القسم.
-- والمقعدُ بالتكليف يُحسب كالأصيل: من يشغل المقعدَ يكتب تقريرَه.
create or replace function public._report_units_of(p_user uuid)
returns table (unit_key text, committee_id integer, department_id integer, unit_name text, seat text)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select 'c:' || c.id, c.id, null::integer, c.committee_name_ar,
         case when c.council_id = 'administrative' then 'A' else 'L' end
  from user_roles ur
  join committees c on c.id = ur.committee_id and ur.role_name = c.leader_role_name
  where ur.user_id = p_user and ur.is_active and c.is_active and c.council_id in ('administrative', 'executive')
  union
  select 'd:' || d.id, null::integer, d.id, d.name_ar, 'H'
  from user_roles ur
  join departments d on d.id = ur.department_id
  where ur.user_id = p_user and ur.is_active and ur.role_name = 'department_head' and coalesce(d.is_active, true);
$$;

-- **الرئيسةُ التنفيذيّة** (أصيلةً أو مكلَّفة): من تطلب وتحكم
create or replace function public._report_is_ceo(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (select 1 from user_roles where user_id = p_user and is_active and role_name = 'executive_council_president');
$$;

-- ══ ٣) الطلب ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- يُنشئ الطلبَ وتقريرًا مطلوبًا لكلّ وحدةٍ يكتبها من سُمّي (من له وحدتان يصله طلبان). ومن لا وحدةَ له يُردّ.
create or replace function public.request_report(
  p_kind text, p_title text, p_period date, p_due_on date, p_note text, p_to uuid[]
)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_id uuid; v_user uuid; u record; v_n integer := 0;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not _report_is_ceo(v_actor) then raise exception 'NOT_AUTHORIZED'; end if;
  if btrim(coalesce(p_title, '')) = '' then raise exception 'TITLE_REQUIRED'; end if;
  if char_length(btrim(p_title)) > 120 then raise exception 'TITLE_TOO_LONG'; end if;
  if p_to is null or cardinality(p_to) = 0 then raise exception 'NO_RECIPIENTS'; end if;
  if p_due_on is not null and p_due_on < (now() at time zone 'Asia/Riyadh')::date then raise exception 'DUE_IN_PAST'; end if;

  insert into report_requests (kind, title, period, due_on, note, requested_by)
  values (p_kind, btrim(p_title), date_trunc('month', p_period)::date, p_due_on, nullif(btrim(coalesce(p_note, '')), ''), v_actor)
  returning id into v_id;

  foreach v_user in array p_to loop
    for u in select * from _report_units_of(v_user) loop
      -- `author_seat` من الوحدة (مِخبرٌ محلّيّ ٢٠٢٦-١٢-٠٥): كان يبقى فارغًا في كلّ تقريرٍ مطلوب، فلا يحفظ الأرشيفُ مقعدَ كاتبه
      insert into reports (request_id, kind, title, period, committee_id, department_id, unit_name, author_id, author_seat, status)
      values (v_id, p_kind, btrim(p_title), date_trunc('month', p_period)::date, u.committee_id, u.department_id, u.unit_name, v_user, u.seat, 'requested')
      on conflict do nothing;
      v_n := v_n + 1;
    end loop;
  end loop;
  if v_n = 0 then raise exception 'NO_UNITS'; end if;

  -- ربطُ المهامّ (بعد إطلاقها): مهمّةٌ واحدةٌ للطلب بإسنادٍ لكلّ صاحب تقرير، ثمّ `tasks.id` في `report_requests.task_id`
  -- و`task_assignments.id` في `reports.task_assignment_id`. والإسنادُ نفسُه يُبلغ صاحبَه (`task.assigned`)، فلا إشعارَ ثانٍ هنا.
  return v_id;
end;
$$;

-- ══ ٤) التصميم ═════════════════════════════════════════════════════════════════════════════════════════════════

-- **الحفظ**: تقريرٌ جديدٌ لم يُطلب (`p_report` فارغ، ووحدتُه من وحدات كاتبه)، أو مسوّدةُ تقريرٍ لصاحبه لم يُرسَل بعد.
-- وفي المطلوب يبقى نوعُه وفترتُه كما طُلبا، ويتبدّل العنوانُ وحده.
create or replace function public.save_report(
  p_report uuid, p_unit text, p_kind text, p_title text, p_period date, p_doc jsonb
)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_unit record; v_id uuid;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if btrim(coalesce(p_title, '')) = '' then raise exception 'TITLE_REQUIRED'; end if;
  if char_length(btrim(p_title)) > 120 then raise exception 'TITLE_TOO_LONG'; end if;
  -- `is distinct from` لا `<>` (مِخبرٌ محلّيّ ٢٠٢٦-١٢-٠٥): مستندٌ بلا `blocks` (`{}`) كان يمرّ لأنّ `NULL <> 'array'` ليس صوابًا
  if p_doc is null or jsonb_typeof(p_doc -> 'blocks') is distinct from 'array' then raise exception 'BAD_DOC'; end if;
  if octet_length(p_doc::text) > 400000 then raise exception 'DOC_TOO_LARGE'; end if;
  -- **الصورةُ مسارٌ في دلو المرفقات لا بايتاتُها** (٢٠٢٦-١٢-٠٥): `reports/<الكاتب>/<uuid>.<امتداد>`، يصكّه الخادمُ لكاتبه ساعةَ الرفع
  -- (`requestReportImageUpload`). فلا يُحفظ عنوانُ بياناتٍ ولا رابطٌ ولا مسارٌ في مجلّد غيره: الكاتبُ هنا `auth.uid()`، والجلسةُ هي الحقيقة.
  if exists (
    select 1 from jsonb_array_elements(p_doc -> 'blocks') b
    where b ->> 'kind' = 'image' and b ->> 'src' is not null
      and (b ->> 'src') !~ ('^reports/' || v_actor::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$')
  ) then raise exception 'BAD_IMAGE'; end if;

  if p_report is null then
    select * into v_unit from _report_units_of(v_actor) where unit_key = p_unit;
    if not found then raise exception 'NOT_YOUR_UNIT'; end if;
    insert into reports (kind, title, period, committee_id, department_id, unit_name, author_id, author_seat, doc, status)
    values (p_kind, btrim(p_title), date_trunc('month', p_period)::date, v_unit.committee_id, v_unit.department_id, v_unit.unit_name,
            v_actor, v_unit.seat, p_doc, 'draft')
    returning id into v_id;
    return v_id;
  end if;

  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if v_row.author_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;

  update reports
  set title = btrim(p_title),
      kind = case when v_row.request_id is null then p_kind else kind end,
      period = case when v_row.request_id is null then date_trunc('month', p_period)::date else period end,
      doc = p_doc, status = 'draft', updated_at = now()
  where id = p_report;
  return p_report;
end;
$$;

-- ══ ٥) الإرسال ═════════════════════════════════════════════════════════════════════════════════════════════════

-- يُرسل ما حُفظ (يُحفظ قبله بـ`save_report`). لا يُرسَل تقريرٌ بلا كتلة. وبعده لا يُعدَّل: ما يُحكم عليه هو ما أُرسل.
create or replace function public.send_report(p_report uuid, p_pages integer)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if v_row.author_id <> v_actor then raise exception 'NOT_OWNER'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  -- `coalesce` (مِخبرٌ محلّيّ ٢٠٢٦-١٢-٠٥): مستندٌ بلا `blocks` طولُه NULL لا صفر، فكان يُرسَل فارغًا
  if coalesce(jsonb_array_length(v_row.doc -> 'blocks'), 0) = 0 then raise exception 'EMPTY_REPORT'; end if;
  -- من حُكم عليه قبل الإرسال («لم تُسلَّم» بعد فوات الموعد) لا يرسل إلّا إن أرجعت الرئيسةُ حكمَه
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;

  update reports
  set status = 'sent', sent_at = now(), pages = greatest(1, least(60, coalesce(p_pages, 1))), updated_at = now()
  where id = p_report;

  -- ربطُ المهامّ (بعد إطلاقها): الإرسالُ تسليمُ الإسناد — `submit_task(v_row.task_assignment_id, …)` بجلسة صاحبه نفسِه
  -- (`auth.uid()` هو صاحبُ الإسناد)، فيصل من يحكم إشعارُ `task.submitted` كما يصله من كلّ تسليم.
end;
$$;

-- ══ ٦) الحكم ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- للرئيسة التنفيذيّة على ما طُلب: «سُلّمت» لما أُرسل وحده، و«لم تُسلَّم» و«أُعفي» لما أُرسل أو لم يُرسَل. و`null` يرفع الحكم.
create or replace function public.judge_report(p_report uuid, p_verdict text, p_note text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not _report_is_ceo(v_actor) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_verdict is not null and p_verdict not in ('delivered', 'missed', 'exempt') then raise exception 'BAD_VERDICT'; end if;
  if v_note is not null and char_length(v_note) > 500 then raise exception 'NOTE_TOO_LONG'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if v_row.author_id = v_actor then raise exception 'NOT_ON_SELF'; end if;
  if p_verdict = 'delivered' and v_row.status <> 'sent' then raise exception 'NOT_SENT'; end if;

  update reports
  set verdict = p_verdict,
      verdict_note = case when p_verdict is null then null else v_note end,
      verdict_by = case when p_verdict is null then null else v_actor end,
      verdict_at = case when p_verdict is null then null else now() end,
      updated_at = now()
  where id = p_report;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'judge_report', 'profile', v_row.author_id::text,
          jsonb_build_object('report_id', p_report, 'title', v_row.title, 'unit', v_row.unit_name,
                             'from', v_row.verdict, 'to', p_verdict, 'note', v_note));

  -- ربطُ المهامّ (بعد إطلاقها): الحكمُ حكمُ الإسناد — `mark_task(v_row.task_assignment_id, coalesce(p_verdict, 'pending'), v_note)`
  -- بجلسة الرئيسة (`_task_can_mark`: الرئيسان فوق كلّ مقعد)، فيصل صاحبَه `task.marked` ولا حاجةَ إلى إشعارٍ ثانٍ. **و`exempt` هنا
  -- يقابله `excused` في المهامّ** (`task_assignments.state`): يُترجَم عند الربط، فكلمةُ التقرير غيّرها محمد وحالُ المهمّة باقٍ.
end;
$$;

-- ══ ٧) التذكير ═════════════════════════════════════════════════════════════════════════════════════════════════

-- **«ذكّره»** (محمد ٢٠٢٦-١٢-٠٧): للرئيسة التنفيذيّة وحدها، على تقريرٍ طلبته ولم يُرسَل ولم يُحكم عليه (المحكومُ لا يُرسَل أصلًا،
-- `ALREADY_JUDGED` في `send_report`، فتذكيرُه بلا معنى). يصل صاحبَه إشعارًا في الجرس (`report.reminder`، «عاديّ» بلا بريد)، و**مرّةً في
-- اليوم للتقرير الواحد** بيوم الرياض: يُقفل الصفُّ ثمّ يُقرأ آخرُ تذكير، فلا يمرّ ضغطان متزامنان. ولا يمسّ `updated_at`: التذكيرُ لا يبدّل التقرير.
create or replace function public.remind_report(p_report uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_due date; v_today date := (now() at time zone 'Asia/Riyadh')::date;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not _report_is_ceo(v_actor) then raise exception 'NOT_AUTHORIZED'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if v_row.author_id = v_actor then raise exception 'NOT_ON_SELF'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;
  if v_row.last_reminded_at is not null and (v_row.last_reminded_at at time zone 'Asia/Riyadh')::date = v_today then
    raise exception 'REMINDED_TODAY';
  end if;

  update reports set last_reminded_at = now() where id = p_report;
  -- موعدُه هو الممدَّدُ إن مُدّد، وإلّا موعدُ الطلب
  v_due := coalesce(v_row.due_on, (select due_on from report_requests where id = v_row.request_id));

  -- النصُّ يُرسَم من الكتالوج: «الرئيسة التنفيذية تذكّرك بتقرير «…»، موعده كان 9 ديسمبر»؛ و`late` يختار «كان»
  perform notify_event('report.reminder', jsonb_build_object(
    'reportId', p_report, 'userId', v_row.author_id, 'title', v_row.title, 'dueOn', v_due,
    'late', v_due is not null and v_due < v_today,
    'byFemale', coalesce((select gender = 'female' from profiles where id = v_actor), true)
  ), v_actor);
end;
$$;

-- ══ ٨) «مدّد الموعد» ══════════════════════════════════════════════════════════════════════════════════════════

-- **فعلٌ لا حكم** (محمد ٢٠٢٦-١٢-٠٧): للرئيسة التنفيذيّة وحدها، على تقريرٍ طلبته ولم يُرسَل ولم يُحكم عليه. يُكتب الموعدُ الجديد على
-- **هذا التقرير وحده** (`reports.due_on`، يُقرأ بدل موعد الطلب) فيبقى منتظرًا بموعده الجديد، ولا يتغيّر موعدُ الطلب لغيره. والموعدُ
-- لا ماضٍ (يومُ الرياض)، وبعد موعده القائم: التمديدُ لا يُقصّر. ويصل صاحبَه إشعارًا (`report.extended`، «عاديّ» بلا بريد).
-- ولا يمسّ `updated_at`: التمديدُ لا يبدّل التقرير.
create or replace function public.extend_report(p_report uuid, p_due_on date)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_due date;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not _report_is_ceo(v_actor) then raise exception 'NOT_AUTHORIZED'; end if;
  if p_due_on is null then raise exception 'DUE_REQUIRED'; end if;
  if p_due_on < (now() at time zone 'Asia/Riyadh')::date then raise exception 'DUE_IN_PAST'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if v_row.author_id = v_actor then raise exception 'NOT_ON_SELF'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;
  v_due := coalesce(v_row.due_on, (select due_on from report_requests where id = v_row.request_id));
  if v_due is not null and p_due_on <= v_due then raise exception 'NOT_LATER'; end if;

  update reports set due_on = p_due_on where id = p_report;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'extend_report', 'profile', v_row.author_id::text,
          jsonb_build_object('report_id', p_report, 'title', v_row.title, 'unit', v_row.unit_name, 'from', v_due, 'to', p_due_on));

  -- النصُّ من الكتالوج: «مُدّد موعد تقريرك «…» إلى 15 ديسمبر»
  perform notify_event('report.extended', jsonb_build_object(
    'reportId', p_report, 'userId', v_row.author_id, 'title', v_row.title, 'dueOn', p_due_on,
    'byFemale', coalesce((select gender = 'female' from profiles where id = v_actor), true)
  ), v_actor);
end;
$$;

-- ══ ٩) المنح ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- المساعدتان للدوالّ وحدها (لا منح). والستُّ لجلسة المتصفّح عبر أفعال الخادم بجلسة صاحبها، والقاعدةُ تحكم بـ`auth.uid()`.
revoke execute on function public._report_units_of(uuid)                                 from public, anon, authenticated;
revoke execute on function public._report_is_ceo(uuid)                                   from public, anon, authenticated;
revoke execute on function public.request_report(text, text, date, date, text, uuid[])   from public, anon;
revoke execute on function public.save_report(uuid, text, text, text, date, jsonb)       from public, anon;
revoke execute on function public.send_report(uuid, integer)                             from public, anon;
revoke execute on function public.judge_report(uuid, text, text)                         from public, anon;
revoke execute on function public.remind_report(uuid)                                    from public, anon;
revoke execute on function public.extend_report(uuid, date)                              from public, anon;
grant  execute on function public.request_report(text, text, date, date, text, uuid[])   to authenticated;
grant  execute on function public.save_report(uuid, text, text, text, date, jsonb)       to authenticated;
grant  execute on function public.send_report(uuid, integer)                             to authenticated;
grant  execute on function public.judge_report(uuid, text, text)                         to authenticated;
grant  execute on function public.remind_report(uuid)                                    to authenticated;
grant  execute on function public.extend_report(uuid, date)                              to authenticated;
