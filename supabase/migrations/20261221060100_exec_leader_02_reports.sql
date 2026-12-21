-- التقاريرُ تقرأ قائدَ الوحدة الآن لا مقعدَها المصرَّح (محمد ٢٠٢٦-١٢-٢١، بعد `20261221060000_exec_leader_01_seat`).
--
-- كانت `reports_02_vision` تعرف الإدارةَ التنفيذيّة بأنّ مقعدَ قائدها مقعدُ الرئيس التنفيذيّ. وصار لها مقعدُ قائدٍ اختياريّ، فمن يقودها
-- يُقرأ من `unit_leader_role(id)`:
-- - **مقعدُها فارغ**: يكتب تقريرَها الرئيسُ التنفيذيّ بمقعد `E` ويُرفع إلى رئيس أدِيب، كما كان.
-- - **مقعدُها مشغول**: يكتبه قائدُها بمقعد `A` كقائدَي الإدارتين ويُرفع إلى الرئيس التنفيذيّ، ويصحّ أن يُرسَل إليها (`c:<id>`).
-- النصوصُ من `reports_02_vision` لا يتغيّر فيها إلّا هذا. يُطبَّق بعد `reports_02_vision` وبعد `exec_leader_01_seat`.

create or replace function public._report_units_of(p_user uuid)
returns table (unit_key text, committee_id integer, department_id integer, unit_name text, seat text)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select 'c:' || c.id, c.id, null::integer, c.committee_name_ar,
         case when unit_leader_role(c.id) = 'executive_council_president' then 'E'
              when c.council_id = 'administrative' then 'A' else 'L' end
  from user_roles ur
  join committees c on ur.role_name = unit_leader_role(c.id) and (ur.committee_id = c.id or c.council_id = 'administrative')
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
           case when unit_leader_role(c.id) = 'executive_council_president' then 'E'
                when c.council_id = 'administrative' then 'A' else 'L' end as seat, 0 as rank
    from committees c
    join user_roles ur on ur.is_active and ur.role_name = unit_leader_role(c.id) and (ur.committee_id = c.id or c.council_id = 'administrative')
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
            and c.is_active and ur.role_name = unit_leader_role(c.id) and (ur.committee_id = c.id or c.council_id = 'administrative')))
    or (p_seat ~ '^d:[0-9]+$' and ur.role_name = 'department_head'
          and ur.department_id = (case when p_seat ~ '^d:[0-9]+$' then substr(p_seat, 3)::integer end))
  );
$$;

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
      select case when unit_leader_role(c.id) = 'executive_council_president' then rank_for('الرئيس التنفيذي', p_gender)
                  else rank_for('قائد', p_gender) || ' ' || c.committee_name_ar end
      from committees c where c.id = (case when p_seat ~ '^c:[0-9]+$' then substr(p_seat, 3)::integer end))
    when p_seat ~ '^d:[0-9]+$' then (
      select rank_for('منسّق', p_gender) || ' ' || d.name_ar
      from departments d where d.id = (case when p_seat ~ '^d:[0-9]+$' then substr(p_seat, 3)::integer end))
  end;
$$;

create or replace function public._report_check_seat(p_seat text, p_committee integer, p_department integer)
returns void
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare v_exec integer := (select id from committees where unit_leader_role(id) = 'executive_council_president' limit 1);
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
           case when unit_leader_role(c.id) = 'executive_council_president' then 'president' else 'ceo' end as to_seat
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
