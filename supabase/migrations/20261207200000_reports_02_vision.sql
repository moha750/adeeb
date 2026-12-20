-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- غرفةُ التقارير (٢) — رؤيةُ محمد (٢٠٢٦-١٢-٠٧): المقعدُ لا الشخص، والشهريُّ يُفتح وحده، والنائب، وإيصالُ القراءة، وأرشيفُ الوحدة،
-- وسجلُّ التسليم
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
-- **يُطبَّق بعد `reports_01_room`** (ولم يُطبَّق أيٌّ منهما يومَ كُتب). ما يبنيه، بنودُ وثيقة الرؤية التي أقرّها محمد:
--
-- (١) **المستلمُ مقعدٌ لا شخص** (`reports.to_seat`): الرئيسةُ التنفيذيّة (`ceo`)، ورئيسُ أدِيب (`president`)، وقائدُ أيّ لجنةٍ أو إدارة
--     (`c:<id>`)، ومنسّقُ أيّ قسم (`d:<id>`)، أو «لي وحدي» (`self`). والقارئُ من يشغل المقعدَ **الآن**: إن تبدّل شاغلُه رأى الجديدُ ما
--     أُرسل إلى المقعد. وما لم يُطلب يختار كاتبُه مستلمَه عند الإرسال؛ وما طُلب يذهب إلى مقعد من طلبه.
-- (٢) **الشهريُّ يُفتح وحده يوم ٢٥** (`open_monthly_reports`، مؤقّتُ `reports-tick`): لكلّ لجنةٍ وقسمٍ وإدارةٍ لها من يكتب، إلى الرئيسة
--     التنفيذيّة، وتقريرُ الإدارة التنفيذيّة نفسِها إلى رئيس أدِيب. موعدُه آخرُ يومٍ من الشهر ويغطّي الشهرَ كلَّه. وتذكيران وحدهما:
--     قبل الموعد بثلاثة أيّام، ويومَ الموعد (`remind_monthly_reports`). والحكمُ يبقى بيد صاحب المقعد المستلم.
-- (٤) **النائب**: تقريرٌ واحدٌ للّجنة، يفتحه ويكتب فيه قائدُها ونائبُها معًا (`_report_units_of` تعدّ النائبَ الآن، بمقعد `D`)، ويحفظ
--     الإرسالُ من أعدّه (`prepared_by`: شاغلو مقعدَي الوحدة ساعتَها). وإن خلا مقعدُ القائد كتبه النائبُ وحده.
-- (٦) **إيصالُ القراءة لما لم يُطلب** (`read_at`، `read_by`، `mark_report_read`): لا حكمَ عليه، بل يُحفظ متى فتحه شاغلُ المقعد المستلم
--     أوّلَ مرّة، فيراه كاتبُه على كرته.
-- (٧) **الأرشيفُ للوحدة**: الكتابةُ والقراءةُ بشاغلي مقاعدها الآن لا بكاتبٍ ثابت (`_report_can_write`)، فيبقى أرشيفُها لمن يخلفهم.
-- (٨، نصفُه الأوّل) **سجلُّ التسليم** يُقرأ في الخادم من الجداول نفسِها (لا دالّة هنا): حالُ كلّ تقريرٍ شهريّ بحسب موعده وإرساله وحكمه.
--
-- ولم يُبنَ هنا (بقرار المدير): بنودُ الخطّة (٣)، ورابطُ صفحة التقييم (نصفُ ٨ الثاني). ولا يمسّ جداولَ المهامّ ولا دوالَّها.
--
-- **الأمان** (`security_01..03`): القراءةُ بمفتاح الخدمة وحده كما في (١)؛ والدوالُّ الجديدة مولودةٌ مغلقة، والفاعلُ من `auth.uid()`
-- وحده، والمنحُ صريحٌ بسببه في آخر الملفّ.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

-- ══ ١) الأعمدة ═════════════════════════════════════════════════════════════════════════════════════════════════

-- **الطلبُ الآليّ** (الشهريُّ يوم ٢٥) لا طالبَ له من البشر: `auto` يقوله، وطلبٌ آليٌّ واحدٌ لكلّ شهر
alter table public.report_requests alter column requested_by drop not null;
alter table public.report_requests add column if not exists auto boolean not null default false;
alter table public.report_requests drop constraint if exists report_requests_asker;
alter table public.report_requests add constraint report_requests_asker check (auto or requested_by is not null);
create unique index if not exists report_requests_auto_month_key on public.report_requests (period) where auto;

-- **صاحبُ التقرير وحدتُه لا كاتبُه** (البند ٧): `author_id` صار «من فتحه أوّلًا»، والشهريُّ الآليُّ يُولد بلا فاتح
alter table public.reports alter column author_id drop not null;

alter table public.reports
  -- (١) المقعدُ المستلم. `ceo` افتراضًا: ما طلبته الرئيسةُ التنفيذيّة يذهب إليها (`request_report` في (١) لا يكتبه)
  add column if not exists to_seat     text not null default 'ceo',
  -- (٤) من أعدّه ساعةَ الإرسال: `[{"id": uuid, "seat": "L|D|A|E|H"}]`، فيبقى «بإعداد» كما كان ولو تبدّل الشاغلون
  add column if not exists prepared_by jsonb,
  -- كلُّ من حفظه ولو مرّة: صورُه في مجلّده (`reports/<كاتب>/…`)، فلا يكنسها كانسُه وهي في تقريرٍ كتب فيه ثمّ ترك مقعدَه
  add column if not exists writers     uuid[] not null default '{}',
  -- (٦) إيصالُ القراءة لما لم يُطلب: أوّلُ فتحٍ من شاغل المقعد المستلم
  add column if not exists read_at     timestamptz,
  add column if not exists read_by     uuid references public.profiles(id);

alter table public.reports drop constraint if exists reports_to_seat_shape;
alter table public.reports add constraint reports_to_seat_shape check (to_seat ~ '^(ceo|president|self|c:[0-9]+|d:[0-9]+)$');
-- «لي وحدي» لما لم يُطلب وحده، ولصاحبٍ معروف
alter table public.reports drop constraint if exists reports_self_shape;
alter table public.reports add constraint reports_self_shape check (to_seat <> 'self' or (request_id is null and author_id is not null));
-- القراءةُ تُحفظ لما أُرسل ولم يُطلب وحده (المطلوبُ له الحكم)
alter table public.reports drop constraint if exists reports_read_shape;
alter table public.reports add constraint reports_read_shape check (
  (read_at is null) = (read_by is null) and (read_at is null or (request_id is null and status = 'sent'))
);
alter table public.reports drop constraint if exists reports_prepared_shape;
alter table public.reports add constraint reports_prepared_shape check (prepared_by is null or jsonb_typeof(prepared_by) = 'array');

create index if not exists reports_to_seat_idx on public.reports (to_seat, sent_at desc);
create index if not exists reports_writers_idx on public.reports using gin (writers);

comment on column public.reports.to_seat is
  'المقعدُ المستلم (محمد ٢٠٢٦-١٢-٠٧): ceo، president، c:<لجنة أو إدارة>، d:<قسم>، أو self «لي وحدي». يقرؤه شاغلُه الآن.';

-- ══ ٢) المساعدات ═══════════════════════════════════════════════════════════════════════════════════════════════

-- **الوحداتُ التي يكتب صاحبُها تقريرَها** — يحلّ محلّ نسخة (١). الجديدُ فيه:
-- - **النائب** (`deputy_committee_leader`) يكتب تقريرَ لجنته مع قائدها (البند ٤)، بمقعد `D`.
-- - **قادةُ الإدارات بأدوارهم لا بلجنة الدور**: الرئيسةُ التنفيذيّة (`executive_council_president`) دورُها بلا `committee_id` في القاعدة
--   الحيّة، فلم تكن نسخةُ (١) تعدّ لها وحدة. وأدوارُ قادة الإدارات لا يتشاركها مجلسٌ آخر، فالدورُ وحده يكفي. ومقعدُها `E`: تقريرُ
--   الإدارة التنفيذيّة «بإعداد الرئيسة التنفيذيّة» لا «قائدة الإدارة التنفيذيّة»، ويذهب إلى رئيس أدِيب.
create or replace function public._report_units_of(p_user uuid)
returns table (unit_key text, committee_id integer, department_id integer, unit_name text, seat text)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select 'c:' || c.id, c.id, null::integer, c.committee_name_ar,
         case when c.leader_role_name = 'executive_council_president' then 'E'
              when c.council_id = 'administrative' then 'A' else 'L' end
  from user_roles ur
  join committees c on ur.role_name = c.leader_role_name and (ur.committee_id = c.id or c.council_id = 'administrative')
  where ur.user_id = p_user and ur.is_active and c.is_active and c.council_id in ('administrative', 'executive')
  union
  select 'c:' || c.id, c.id, null::integer, c.committee_name_ar, 'D'
  from user_roles ur
  join committees c on c.id = ur.committee_id
  where ur.user_id = p_user and ur.is_active and ur.role_name = 'deputy_committee_leader' and c.is_active and c.council_id = 'executive'
  union
  select 'd:' || d.id, null::integer, d.id, d.name_ar, 'H'
  from user_roles ur
  join departments d on d.id = ur.department_id
  where ur.user_id = p_user and ur.is_active and ur.role_name = 'department_head' and coalesce(d.is_active, true);
$$;

-- **من يكتب تقريرَ وحدةٍ الآن**: قائدُها (أو قائدُ الإدارة، أو الرئيسةُ للإدارة التنفيذيّة) ونائبُها، أو منسّقُ القسم. والترتيبُ: القائدُ
-- قبل النائب، فأوّلُ الصفوف «فاتحُ» الشهريّ وأوّلُ اسمٍ في «بإعداد»
create or replace function public._report_unit_writers(p_committee integer, p_department integer)
returns table (user_id uuid, seat text)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select distinct on (x.user_id) x.user_id, x.seat
  from (
    select ur.user_id,
           case when c.leader_role_name = 'executive_council_president' then 'E'
                when c.council_id = 'administrative' then 'A' else 'L' end as seat, 0 as rank
    from committees c
    join user_roles ur on ur.is_active and ur.role_name = c.leader_role_name and (ur.committee_id = c.id or c.council_id = 'administrative')
    where c.id = p_committee and c.is_active and c.council_id in ('administrative', 'executive')
    union all
    select ur.user_id, 'D', 1
    from committees c
    join user_roles ur on ur.is_active and ur.role_name = 'deputy_committee_leader' and ur.committee_id = c.id
    where c.id = p_committee and c.is_active and c.council_id = 'executive'
    union all
    select ur.user_id, 'H', 0
    from user_roles ur
    where ur.is_active and ur.role_name = 'department_head' and ur.department_id = p_department
  ) x
  order by x.user_id, x.rank;
$$;

-- **شاغلو مقعدٍ مستلمٍ الآن** (البند ١). `case` تحمي التحويلَ إلى رقم: لا يُقرأ رقمٌ من «ceo»
create or replace function public._report_seat_holders(p_seat text)
returns setof uuid
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select distinct ur.user_id
  from user_roles ur
  where ur.is_active and (
    (p_seat = 'ceo' and ur.role_name = 'executive_council_president')
    or (p_seat = 'president' and ur.role_name = 'club_president')
    or (p_seat ~ '^c:[0-9]+$' and exists (
          select 1 from committees c
          where c.id = (case when p_seat ~ '^c:[0-9]+$' then substr(p_seat, 3)::integer end)
            and c.is_active and ur.role_name = c.leader_role_name and (ur.committee_id = c.id or c.council_id = 'administrative')))
    or (p_seat ~ '^d:[0-9]+$' and ur.role_name = 'department_head'
          and ur.department_id = (case when p_seat ~ '^d:[0-9]+$' then substr(p_seat, 3)::integer end))
  );
$$;

create or replace function public._report_holds_seat(p_user uuid, p_seat text)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null and exists (select 1 from _report_seat_holders(p_seat) h where h = p_user);
$$;

-- **يكتب في هذا التقرير؟** «لي وحدي» لصاحبه وحده، وغيرُه لشاغلي مقاعد وحدته الآن (القائدُ ونائبُه معًا، البند ٤)
create or replace function public._report_can_write(p_user uuid, p_report uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1 from reports r
    where r.id = p_report and (
      case when r.to_seat = 'self' then r.author_id = p_user
           else exists (select 1 from _report_unit_writers(r.committee_id, r.department_id) w where w.user_id = p_user) end)
  );
$$;

-- **المقعدُ بجنس من يُذكر** — «الرئيسة التنفيذية»، «رئيس أدِيب»، «قائدة لجنة الفعاليات»، «منسّق قسم الإنتاج الإعلامي». توأمُ `seatLabel`
-- في `dashboard/reports/data.ts`، والتأنيثُ من `rank_for` (توأمِ `rankFor`)
create or replace function public._report_seat_title(p_seat text, p_gender text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when p_seat = 'ceo' then rank_for('الرئيس التنفيذي', p_gender)
    when p_seat = 'president' then rank_for('رئيس أدِيب', p_gender)
    when p_seat ~ '^c:[0-9]+$' then (
      select case when c.leader_role_name = 'executive_council_president' then rank_for('الرئيس التنفيذي', p_gender)
                  else rank_for('قائد', p_gender) || ' ' || c.committee_name_ar end
      from committees c where c.id = (case when p_seat ~ '^c:[0-9]+$' then substr(p_seat, 3)::integer end))
    when p_seat ~ '^d:[0-9]+$' then (
      select rank_for('منسّق', p_gender) || ' ' || d.name_ar
      from departments d where d.id = (case when p_seat ~ '^d:[0-9]+$' then substr(p_seat, 3)::integer end))
  end;
$$;

-- **مقعدٌ يصحّ أن يُرسَل إليه من هذه الوحدة**: لا إلى مقعدها نفسِه، ولا إلى وحدةٍ معطّلة. والإدارةُ التنفيذيّة مقعدُها `ceo` لا `c:<id>`،
-- فمنها لا يُرسَل إلى `ceo` (هي هو)، ولا يُكتب مقعدُها بالرقم
create or replace function public._report_check_seat(p_seat text, p_committee integer, p_department integer)
returns void
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_exec integer := (select id from committees where leader_role_name = 'executive_council_president' limit 1);
begin
  if p_seat is null or p_seat !~ '^(ceo|president|self|c:[0-9]+|d:[0-9]+)$' then raise exception 'BAD_SEAT'; end if;
  if p_seat = 'c:' || p_committee or p_seat = 'd:' || p_department then raise exception 'SEAT_IS_YOURS'; end if;
  if p_seat = 'ceo' and p_committee is not distinct from v_exec then raise exception 'SEAT_IS_YOURS'; end if;
  -- شروطٌ متداخلةٌ لا `and` واحدة: القاعدةُ لا تَعِدُ بترتيب `and`، فلا يُحوَّل «ceo» إلى رقم
  if p_seat ~ '^c:[0-9]+$' then
    if substr(p_seat, 3)::integer is not distinct from v_exec
       or not exists (select 1 from committees c where c.id = substr(p_seat, 3)::integer and c.is_active and c.council_id in ('administrative', 'executive'))
    then raise exception 'BAD_SEAT'; end if;
  end if;
  if p_seat ~ '^d:[0-9]+$' then
    if not exists (select 1 from departments d where d.id = substr(p_seat, 3)::integer and coalesce(d.is_active, true)) then
      raise exception 'BAD_SEAT';
    end if;
  end if;
end;
$$;

-- **الشهرُ بالعربيّة** («ديسمبر 2026»): توأمُ `fmtMonthYear` (`@adeeb/core/dates`) بأسماء شهوره نفسِها، لعنوان الشهريّ الآليّ
create or replace function public._report_month_label(p_month date)
returns text
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  select (array['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'])[extract(month from p_month)::integer]
         || ' ' || extract(year from p_month)::integer;
$$;

-- ══ ٣) الحفظ — يحلّ محلّ نسخة (١) بوسيطٍ سابع: المقعدُ المستلم ═════════════════════════════════════════════════

drop function if exists public.save_report(uuid, text, text, text, date, jsonb);

-- الجديدُ فيه عن (١):
-- - **الكتابةُ لشاغلي مقاعد الوحدة** (`_report_can_write`) لا لكاتبٍ واحد: القائدُ ونائبُه في التقرير نفسِه.
-- - **الصورةُ من مجلّد الحافظ، أو صورةٌ في المستند المحفوظ**: ما رفعه النائبُ وحفظه يبقى صالحًا حين يحفظ القائدُ بعده.
-- - **المستلمُ لما لم يُطلب** (`p_to_seat`): يُختار ويُبدَّل ما لم يُرسَل؛ و«لي وحدي» لمن فتحه وحده. والمطلوبُ مستلمُه مقعدُ طالبه لا يتبدّل.
-- - **الفاتحُ الأوّل** يصير `author_id` في الشهريّ الآليّ، وكلُّ حافظٍ يُضاف إلى `writers`.
create or replace function public.save_report(
  p_report uuid, p_unit text, p_kind text, p_title text, p_period date, p_doc jsonb, p_to_seat text
)
returns uuid
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row reports%rowtype; v_unit record; v_id uuid;
  v_seat text := nullif(btrim(coalesce(p_to_seat, '')), '');
  v_mine text;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if btrim(coalesce(p_title, '')) = '' then raise exception 'TITLE_REQUIRED'; end if;
  if char_length(btrim(p_title)) > 120 then raise exception 'TITLE_TOO_LONG'; end if;
  if p_doc is null or jsonb_typeof(p_doc -> 'blocks') is distinct from 'array' then raise exception 'BAD_DOC'; end if;
  if octet_length(p_doc::text) > 400000 then raise exception 'DOC_TOO_LARGE'; end if;
  v_mine := '^reports/' || v_actor::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$';

  if p_report is null then
    if exists (
      select 1 from jsonb_array_elements(p_doc -> 'blocks') b
      where b ->> 'kind' = 'image' and b ->> 'src' is not null and (b ->> 'src') !~ v_mine
    ) then raise exception 'BAD_IMAGE'; end if;
    select * into v_unit from _report_units_of(v_actor) where unit_key = p_unit;
    if not found then raise exception 'NOT_YOUR_UNIT'; end if;
    -- بلا اختيارٍ: الإدارةُ التنفيذيّة إلى رئيس أدِيب، وغيرُها إلى الرئيسة التنفيذيّة
    v_seat := coalesce(v_seat, case when v_unit.seat = 'E' then 'president' else 'ceo' end);
    perform _report_check_seat(v_seat, v_unit.committee_id, v_unit.department_id);
    insert into reports (kind, title, period, committee_id, department_id, unit_name, author_id, author_seat, doc, status, to_seat, writers)
    values (p_kind, btrim(p_title), date_trunc('month', p_period)::date, v_unit.committee_id, v_unit.department_id, v_unit.unit_name,
            v_actor, v_unit.seat, p_doc, 'draft', v_seat, array[v_actor])
    returning id into v_id;
    return v_id;
  end if;

  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if not _report_can_write(v_actor, p_report) then raise exception 'NOT_OWNER'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_doc -> 'blocks') b
    where b ->> 'kind' = 'image' and b ->> 'src' is not null and (b ->> 'src') !~ v_mine
      and not exists (select 1 from jsonb_array_elements(v_row.doc -> 'blocks') o where o ->> 'kind' = 'image' and o ->> 'src' = b ->> 'src')
  ) then raise exception 'BAD_IMAGE'; end if;

  if v_row.request_id is null and v_seat is not null and v_seat is distinct from v_row.to_seat then
    -- «لي وحدي» يُخفيه عن شريك الوحدة، فلا يختاره إلّا من فتحه
    if v_seat = 'self' and v_row.author_id is distinct from v_actor then raise exception 'PRIVATE_IS_AUTHORS'; end if;
    perform _report_check_seat(v_seat, v_row.committee_id, v_row.department_id);
  end if;

  update reports
  set title = btrim(p_title),
      kind = case when v_row.request_id is null then p_kind else kind end,
      period = case when v_row.request_id is null then date_trunc('month', p_period)::date else period end,
      to_seat = case when v_row.request_id is null then coalesce(v_seat, to_seat) else to_seat end,
      doc = p_doc, status = 'draft',
      author_id = coalesce(author_id, v_actor),
      author_seat = coalesce(author_seat, (
        select u.seat from _report_units_of(v_actor) u
        where u.committee_id is not distinct from v_row.committee_id and u.department_id is not distinct from v_row.department_id limit 1)),
      writers = case when v_actor = any(writers) then writers else writers || v_actor end,
      updated_at = now()
  where id = p_report;
  return p_report;
end;
$$;

-- ══ ٤) الإرسال — يحلّ محلّ نسخة (١) ═══════════════════════════════════════════════════════════════════════════

-- الجديدُ فيه: يرسله من يكتب فيه (القائدُ أو نائبُه)، ويُحفظ معه **من أعدّه** (شاغلو مقاعد الوحدة ساعتَها، القائدُ أوّلًا)، ويصل
-- **شاغلي المقعد المستلم** إشعارًا (`report.received`) — إلّا «لي وحدي». وكان إشعارُ ما طُلب ينتظر ربطَ المهامّ، والشهريُّ الآليُّ لا
-- مهمّةَ له، فلولا هذا لم يعلم رئيسُ أدِيب أنّ تقرير الإدارة التنفيذيّة وصله.
create or replace function public.send_report(p_report uuid, p_pages integer)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_prep jsonb; v_to jsonb;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if not _report_can_write(v_actor, p_report) then raise exception 'NOT_OWNER'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if coalesce(jsonb_array_length(v_row.doc -> 'blocks'), 0) = 0 then raise exception 'EMPTY_REPORT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;

  if v_row.to_seat = 'self' then
    v_prep := jsonb_build_array(jsonb_build_object('id', v_row.author_id, 'seat', coalesce(v_row.author_seat, 'L')));
  else
    select jsonb_agg(jsonb_build_object('id', w.user_id, 'seat', w.seat) order by (w.seat = 'D'), w.user_id) into v_prep
    from _report_unit_writers(v_row.committee_id, v_row.department_id) w;
  end if;

  update reports
  set status = 'sent', sent_at = now(), pages = greatest(1, least(60, coalesce(p_pages, 1))),
      prepared_by = coalesce(v_prep, jsonb_build_array(jsonb_build_object('id', v_actor, 'seat', coalesce(v_row.author_seat, 'L')))),
      writers = case when v_actor = any(writers) then writers else writers || v_actor end,
      updated_at = now()
  where id = p_report;

  if v_row.to_seat <> 'self' then
    select coalesce(jsonb_agg(h), '[]'::jsonb) into v_to from _report_seat_holders(v_row.to_seat) h where h <> v_actor;
    if jsonb_array_length(v_to) > 0 then
      perform notify_event('report.received', jsonb_build_object(
        'reportId', p_report, 'title', v_row.title, 'unit', v_row.unit_name, 'requested', v_row.request_id is not null, 'to', v_to
      ), v_actor);
    end if;
  end if;

  -- ربطُ المهامّ (بعد إطلاقها): كما في (١)، لما طلبته الرئيسةُ بيدها وحده (الآليُّ لا مهمّةَ له)
end;
$$;

-- ══ ٥) الحكمُ والتذكيرُ والتمديد — بيد شاغل المقعد المستلم ══════════════════════════════════════════════════════
-- كانت للرئيسة التنفيذيّة وحدها (`_report_is_ceo`). صارت لمن يشغل المقعدَ الذي يصله التقرير (البند ٢: الرئيسةُ تحكم على ما وصلها،
-- ورئيسُ أدِيب على تقرير الإدارة التنفيذيّة). و«لا على نفسه» صار «لا على وحدته»: من يكتب في التقرير لا يحكم عليه.

create or replace function public._report_writes_unit(p_user uuid, p_row reports)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_row.author_id = p_user
      or exists (select 1 from _report_unit_writers(p_row.committee_id, p_row.department_id) w where w.user_id = p_user);
$$;

create or replace function public.judge_report(p_report uuid, p_verdict text, p_note text)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_verdict is not null and p_verdict not in ('delivered', 'missed', 'exempt') then raise exception 'BAD_VERDICT'; end if;
  if v_note is not null and char_length(v_note) > 500 then raise exception 'NOTE_TOO_LONG'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if not _report_holds_seat(v_actor, v_row.to_seat) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if _report_writes_unit(v_actor, v_row) then raise exception 'NOT_ON_SELF'; end if;
  if p_verdict = 'delivered' and v_row.status <> 'sent' then raise exception 'NOT_SENT'; end if;

  update reports
  set verdict = p_verdict,
      verdict_note = case when p_verdict is null then null else v_note end,
      verdict_by = case when p_verdict is null then null else v_actor end,
      verdict_at = case when p_verdict is null then null else now() end,
      updated_at = now()
  where id = p_report;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'judge_report', 'profile', coalesce(v_row.author_id, v_actor)::text,
          jsonb_build_object('report_id', p_report, 'title', v_row.title, 'unit', v_row.unit_name,
                             'from', v_row.verdict, 'to', p_verdict, 'note', v_note));
  -- ربطُ المهامّ: كما في (١)
end;
$$;

-- «ذكّره»: إلى من يكتب التقرير الآن (القائدُ ونائبُه)، لا إلى فاتحه وحده. و`byTitle` مقعدُ المذكِّر بجنسه («رئيس أدِيب يذكّرك»)
create or replace function public.remind_report(p_report uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_actor uuid := auth.uid(); v_row reports%rowtype; v_due date; v_today date := (now() at time zone 'Asia/Riyadh')::date;
  v_gender text := (select gender from profiles where id = auth.uid()); w record;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if not _report_holds_seat(v_actor, v_row.to_seat) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if _report_writes_unit(v_actor, v_row) then raise exception 'NOT_ON_SELF'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;
  if v_row.last_reminded_at is not null and (v_row.last_reminded_at at time zone 'Asia/Riyadh')::date = v_today then
    raise exception 'REMINDED_TODAY';
  end if;

  update reports set last_reminded_at = now() where id = p_report;
  v_due := coalesce(v_row.due_on, (select due_on from report_requests where id = v_row.request_id));

  for w in select user_id from _report_unit_writers(v_row.committee_id, v_row.department_id) loop
    perform notify_event('report.reminder', jsonb_build_object(
      'reportId', p_report, 'userId', w.user_id, 'title', v_row.title, 'dueOn', v_due,
      'late', v_due is not null and v_due < v_today,
      'byFemale', coalesce(v_gender = 'female', true),
      'byTitle', _report_seat_title(v_row.to_seat, v_gender)
    ), v_actor);
  end loop;
end;
$$;

create or replace function public.extend_report(p_report uuid, p_due_on date)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype; v_due date; v_gender text := (select gender from profiles where id = auth.uid()); w record;
begin
  if v_actor is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_due_on is null then raise exception 'DUE_REQUIRED'; end if;
  if p_due_on < (now() at time zone 'Asia/Riyadh')::date then raise exception 'DUE_IN_PAST'; end if;
  select * into v_row from reports where id = p_report for update;
  if not found then raise exception 'REPORT_NOT_FOUND'; end if;
  if not _report_holds_seat(v_actor, v_row.to_seat) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_row.request_id is null then raise exception 'NOT_REQUESTED'; end if;
  if _report_writes_unit(v_actor, v_row) then raise exception 'NOT_ON_SELF'; end if;
  if v_row.status = 'sent' then raise exception 'ALREADY_SENT'; end if;
  if v_row.verdict is not null then raise exception 'ALREADY_JUDGED'; end if;
  v_due := coalesce(v_row.due_on, (select due_on from report_requests where id = v_row.request_id));
  if v_due is not null and p_due_on <= v_due then raise exception 'NOT_LATER'; end if;

  update reports set due_on = p_due_on where id = p_report;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'extend_report', 'profile', coalesce(v_row.author_id, v_actor)::text,
          jsonb_build_object('report_id', p_report, 'title', v_row.title, 'unit', v_row.unit_name, 'from', v_due, 'to', p_due_on));

  for w in select user_id from _report_unit_writers(v_row.committee_id, v_row.department_id) loop
    perform notify_event('report.extended', jsonb_build_object(
      'reportId', p_report, 'userId', w.user_id, 'title', v_row.title, 'dueOn', p_due_on,
      'byFemale', coalesce(v_gender = 'female', true),
      'byTitle', _report_seat_title(v_row.to_seat, v_gender)
    ), v_actor);
  end loop;
end;
$$;

-- ══ ٦) إيصالُ القراءة (البند ٦) ══════════════════════════════════════════════════════════════════════════════

-- يُنادى من صفحة التقرير بجلسة قارئه. يُحفظ **أوّلُ** فتحٍ وحده، ومن شاغل المقعد المستلم وحده، ولما أُرسل ولم يُطلب وحده (المطلوبُ
-- له الحكم). **والمعاينةُ لا تترك إيصالًا** (`is_preview` في رمز «المعاينة كعضو»، `lib/view-as-token.ts`): من يعاين بعين الرئيسة لم
-- يقرأه هو، والكاتبُ لا يُخدع بـ«قرأته». ولا خطأَ في غير ذلك: فتحُ الصفحة لا يفشل بسببه.
create or replace function public.mark_report_read(p_report uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_actor uuid := auth.uid(); v_row reports%rowtype;
begin
  if v_actor is null then return; end if;
  if coalesce((auth.jwt() ->> 'is_preview')::boolean, false) then return; end if;
  select * into v_row from reports where id = p_report for update;
  if not found or v_row.request_id is not null or v_row.status <> 'sent' or v_row.read_at is not null or v_row.to_seat = 'self' then return; end if;
  if not _report_holds_seat(v_actor, v_row.to_seat) or _report_writes_unit(v_actor, v_row) then return; end if;
  update reports set read_at = now(), read_by = v_actor where id = p_report;
end;
$$;

-- ══ ٧) الشهريُّ يُفتح وحده، وتذكيراه (البند ٢) ══════════════════════════════════════════════════════════════════

-- **يوم ٢٥ من كلّ شهر** (بيوم الرياض): طلبٌ آليٌّ واحدٌ للشهر (موعدُه آخرُ يومٍ فيه، ويغطّيه كلَّه)، وتقريرٌ لكلّ لجنةٍ وإدارةٍ وقسمٍ له
-- من يكتبه الآن، يصل كاتبيه إشعارًا (`report.opened`). والإداراتُ واللجانُ والأقسامُ إلى الرئيسة التنفيذيّة، والإدارةُ التنفيذيّة إلى
-- رئيس أدِيب. **ويُعاد كلَّ يومٍ بعد ٢٥ حتى آخر الشهر بلا تكرار** (`on conflict do nothing`): وحدةٌ خلت مقاعدُها يوم ٢٥ ثمّ شُغلت
-- تنال تقريرَها يومَ تُشغل، ويومٌ فات فيه المؤقّتُ لا يُسقط الشهر. ووحدةٌ بلا كاتبٍ لا تُفتح لها ورقةٌ لا يكتبها أحد.
create or replace function public.open_monthly_reports(p_today date default null)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_today date := coalesce(p_today, (now() at time zone 'Asia/Riyadh')::date);
  v_month date := date_trunc('month', v_today)::date;
  v_due date := (date_trunc('month', v_today) + interval '1 month - 1 day')::date;
  v_title text; v_req uuid; u record; v_id uuid; v_to jsonb; v_n integer := 0;
begin
  if extract(day from v_today) < 25 then return 0; end if;
  v_title := 'التقرير الشهري ل' || _report_month_label(v_month);

  insert into report_requests (kind, title, period, due_on, note, requested_by, auto)
  values ('monthly', v_title, v_month, v_due, null, null, true)
  on conflict (period) where auto do nothing;
  select id into v_req from report_requests where auto and period = v_month;

  for u in
    select c.id as cid, null::integer as did, c.committee_name_ar as nm,
           case when c.leader_role_name = 'executive_council_president' then 'president' else 'ceo' end as to_seat
    from committees c where c.is_active and c.council_id in ('administrative', 'executive')
    union all
    select null::integer, d.id, d.name_ar, 'ceo' from departments d where coalesce(d.is_active, true)
  loop
    select coalesce(jsonb_agg(w.user_id), '[]'::jsonb) into v_to from _report_unit_writers(u.cid, u.did) w;
    continue when jsonb_array_length(v_to) = 0;
    v_id := null;
    insert into reports (request_id, kind, title, period, committee_id, department_id, unit_name, status, to_seat)
    values (v_req, 'monthly', v_title, v_month, u.cid, u.did, u.nm, 'requested', u.to_seat)
    on conflict do nothing
    returning id into v_id;
    if v_id is not null then
      v_n := v_n + 1;
      perform notify_event('report.opened', jsonb_build_object('reportId', v_id, 'title', v_title, 'dueOn', v_due, 'to', v_to), null);
    end if;
  end loop;
  return v_n;
end;
$$;

-- **تذكيران آليّان لا غير**: قبل الموعد بثلاثة أيّام، ويومَ الموعد — للشهريّ الآليّ الذي لم يُرسَل ولم يُحكم عليه، إلى من يكتبه الآن
-- (`report.due`). والموعدُ الممدَّدُ يُقرأ بدل موعد الطلب، فمن مُدّد له يُذكَّر بموعده الجديد. ولا يتكرّر التذكيرُ نفسُه: الواقعةُ
-- بتقريرها وموعدها وبُعدها تُفحص قبل أن تُطلق (كمؤقّت المهامّ `tasks_tick`).
create or replace function public.remind_monthly_reports(p_today date default null)
returns integer
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_today date := coalesce(p_today, (now() at time zone 'Asia/Riyadh')::date); r record; v_to jsonb; v_n integer := 0;
begin
  for r in
    select x.id, x.title, x.committee_id, x.department_id, coalesce(x.due_on, q.due_on) as due
    from reports x join report_requests q on q.id = x.request_id
    where q.auto and x.status <> 'sent' and x.verdict is null
      and coalesce(x.due_on, q.due_on) - v_today in (3, 0)
  loop
    continue when exists (
      select 1 from notification_events e
      where e.kind = 'report.due' and e.facts ->> 'reportId' = r.id::text and e.facts ->> 'dueOn' = r.due::text
        and (e.facts ->> 'daysLeft')::integer = r.due - v_today
    );
    select coalesce(jsonb_agg(w.user_id), '[]'::jsonb) into v_to from _report_unit_writers(r.committee_id, r.department_id) w;
    continue when jsonb_array_length(v_to) = 0;
    perform notify_event('report.due', jsonb_build_object(
      'reportId', r.id, 'title', r.title, 'dueOn', r.due, 'daysLeft', r.due - v_today, 'to', v_to
    ), null);
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

create or replace function public.reports_tick()
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
begin
  perform open_monthly_reports();
  perform remind_monthly_reports();
end;
$$;

-- كلَّ يومٍ 05:23 بغرينتش = 8:23 صباحًا بالرياض. ودقيقةُ ٢٣ لا يشغلها مؤقّتٌ آخر (٣ و٤ و٧ و٩ و١٣ و١٧ و٢٠ و٤٠)، والموزّعُ
-- (`notifications-drain`) يلتقط الوقائعَ في دقيقتها
select cron.unschedule('reports-tick')
where exists (select 1 from cron.job where jobname = 'reports-tick');
select cron.schedule('reports-tick', '23 5 * * *', $cron$select public.reports_tick();$cron$);

-- ══ ٨) المنح ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- المساعداتُ والمؤقّتُ للدوالّ وحدها ولمالكها: لا منح.
revoke execute on function public._report_units_of(uuid)                          from public, anon, authenticated;
revoke execute on function public._report_unit_writers(integer, integer)          from public, anon, authenticated;
revoke execute on function public._report_seat_holders(text)                      from public, anon, authenticated;
revoke execute on function public._report_holds_seat(uuid, text)                  from public, anon, authenticated;
revoke execute on function public._report_can_write(uuid, uuid)                   from public, anon, authenticated;
revoke execute on function public._report_seat_title(text, text)                  from public, anon, authenticated;
revoke execute on function public._report_check_seat(text, integer, integer)      from public, anon, authenticated;
revoke execute on function public._report_month_label(date)                       from public, anon, authenticated;
revoke execute on function public._report_writes_unit(uuid, public.reports)       from public, anon, authenticated;
revoke execute on function public.open_monthly_reports(date)                      from public, anon, authenticated;
revoke execute on function public.remind_monthly_reports(date)                    from public, anon, authenticated;
revoke execute on function public.reports_tick()                                  from public, anon, authenticated;

-- الحفظُ بتوقيعه الجديد، وإيصالُ القراءة: تناديهما أفعالُ الخادم وصفحةُ التقرير بجلسة صاحبها، والقاعدةُ تحكم بـ`auth.uid()`.
-- (`send_report` و`judge_report` و`remind_report` و`extend_report` استُبدلت أجسامُها بتوقيعها نفسِه، فبقي منحُها من (١).)
revoke execute on function public.save_report(uuid, text, text, text, date, jsonb, text) from public, anon;
revoke execute on function public.mark_report_read(uuid)                                  from public, anon;
grant  execute on function public.save_report(uuid, text, text, text, date, jsonb, text) to authenticated;
grant  execute on function public.mark_report_read(uuid)                                  to authenticated;

-- ══ ٩) بابُ الغرفة مشتقٌّ من المقعد (محمد ٢٠٢٦-١٢-٠٨) ═══════════════════════════════════════════════════════════
-- كان قفلُ `/dashboard/reports` القدرةَ `manage_tasks`، فمشرفو الضمان والجودة لا يدخلون الغرفةَ ولا يرون سجلَّ التسليم المعتمدَ لهم
-- (البند ٨). **فصار البابُ لمن له في الغرفة عمل**، مفتاحًا مشتقًّا `use_reports` على نمط `curate_rafa` (رفة) و`work_vision`:
-- من يكتب تقريرَ وحدة (`_report_units_of`: القادةُ والنوّابُ والمنسّقون وقادةُ الإدارات والرئيسةُ التنفيذيّة)، والرئيسان، وقائدُ
-- الضمان والجودة ومشرفوه (للسجلّ). ومن ترك مقعدَه سقط مفتاحُه، ولا يُمنح باليد.
insert into public.permissions (permission_key, permission_name_ar, description, category)
values ('use_reports', 'التقارير',
        'مشتقّة: لمن يكتب تقريرَ وحدة، والرئيسين، وقائد الضمان والجودة ومشرفيه — بابُ /dashboard/reports. لا تُمنح بدور.',
        'portal')
on conflict (permission_key) do nothing;

create or replace function public.report_room_user(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null and (
    exists (select 1 from public._report_units_of(p_user))
    or exists (select 1 from user_roles ur
               where ur.user_id = p_user and ur.is_active and ur.frozen_by is null
                 and ur.role_name in ('club_president', 'executive_council_president', 'qa_committee_leader', 'qa_admin_member'))
  );
$$;
revoke execute on function public.report_room_user(uuid) from public, anon, authenticated;

-- **`get_user_permissions` بسطر `use_reports`**: الدالّةُ كما كتبها `20261204150000_rafa_01` (ومعها سطرُ `curate_rafa`) وسطرٌ زائد.
-- فهذا الترحيلُ يُطبَّق بعد `rafa_01` (يقرأ `rafa_curator`)، **وإن عدّلها ترحيلٌ آخرُ بينهما فليُدمج السطرُ فيه**: هذه تحلّ محلَّ الدالّة كلِّها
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
       or (perm.permission_key = 'use_reports'
           and public.report_room_user(p_user_id))

    except

    select distinct perm.permission_key, perm.permission_name_ar, perm.category
    from user_specific_permissions usp
    join permissions perm on perm.id = usp.permission_id
    where usp.user_id   = p_user_id
      and usp.is_granted = false
      and (usp.expires_at is null or usp.expires_at > now());
end;
$function$;
