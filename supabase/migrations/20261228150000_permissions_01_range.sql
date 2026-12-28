-- **الصلاحيةُ تُمنح لمنصبٍ في نطاق** (محمد ٢٠٢٦-١٢-٢٨): كلّ أدِيب، أو قسم، أو لجنة. كانت تُمنح للدور كلِّه، و«قائد لجنة» دورٌ
-- واحدٌ عند كلّ القادة، فلا يُعطى قائدُ السفراء شيئًا لا يأخذه قائدُ التصوير.
--
-- ١) `role_permissions` لها نطاق: لجنةٌ أو قسم، وفراغُهما كلُّ من يشغل المنصب (وهو حالُ كلّ منحةٍ قائمة، فلا يتغيّر شيءٌ في يومه).
-- ٢) `grant_reaches` القاعدةُ الواحدة: أتبلغ هذه المنحةُ هذا المقعد؟ وكلُّ دالّةٍ تقرأ الجدولَ تسألها.
-- ٣) `permission_changes` سجلُّ كلّ تغيير: من، وماذا، ومتى.
-- ٤) `set_permission_grants` البابُ الواحد للكتابة: يبدّل حاملي الصلاحية ويكتب السجلَّ معًا.
-- ٥) `can_change_credentials` حمايةُ بيانات الدخول.
-- ٦) تبويبُ التعيينات وطلباتُ الخروج يتبعان الصلاحيةَ لا اسمًا محفورًا.
--
-- **الترتيب:** بعد `rafa_01` و`reports_02_vision`، لأنّ `get_user_permissions` هنا تنادي ما فيهما.
-- ولوحةُ الصلاحيات القديمة لا تكتب بعد هذا الترحيل (تعتمد على القيد القديم) فتردّ بخطأٍ حتى يُنشر الكود الجديد؛ والقراءةُ سليمة.
do $$
begin
  if to_regprocedure('public.rafa_curator(uuid)') is null or to_regprocedure('public.report_room_user(uuid)') is null then
    raise exception 'طبِّق ترحيلات رفة والتقارير أوّلًا';
  end if;
end $$;

-- ══ ١) النطاق ═══════════════════════════════════════════════════════════════════════════════════════════════
alter table public.role_permissions
  add column committee_id integer references public.committees(id) on delete cascade,
  add column department_id integer references public.departments(id) on delete cascade;

alter table public.role_permissions drop constraint role_permissions_pkey;
alter table public.role_permissions add column id bigint generated always as identity primary key;
alter table public.role_permissions
  add constraint role_permissions_one_grant unique nulls not distinct (role_name, permission_id, committee_id, department_id),
  -- النطاقُ لمن يتكرّر مقعدُه: القائدُ والنائبُ والعضوُ بلجنةٍ أو قسم، والمنسّقُ بقسم. وما سواهم منصبٌ في مكانٍ واحد
  add constraint role_permissions_range_check check (
    (committee_id is null and department_id is null)
    or (committee_id is not null and department_id is null
        and role_name in ('committee_leader', 'deputy_committee_leader', 'committee_member'))
    or (committee_id is null and department_id is not null
        and role_name in ('committee_leader', 'deputy_committee_leader', 'committee_member', 'department_head'))
  );

comment on column public.role_permissions.committee_id is 'نطاقُ المنحة: مقاعدُ هذه اللجنة وحدها. وفراغُه مع department_id كلُّ من يشغل المنصب';
comment on column public.role_permissions.department_id is 'نطاقُ المنحة: مقاعدُ لجان هذا القسم، ومنسّقُه';

-- ══ ٢) القاعدةُ الواحدة ═════════════════════════════════════════════════════════════════════════════════════
-- داخليّةٌ تُنادى من دوالّ SECURITY DEFINER وحدها، فلا منحَ لأحد.
create or replace function public.grant_reaches(p_grant_committee integer, p_grant_department integer, p_seat_committee integer, p_seat_department integer)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when p_grant_committee is null and p_grant_department is null then true
    when p_grant_committee is not null then coalesce(p_grant_committee = p_seat_committee, false)
    -- مقعدُ اللجنة قسمُه قسمُ لجنته الآن، لا ما كُتب في صفّه يومَ الإسناد
    when p_seat_committee is not null then exists (
      select 1 from committees c where c.id = p_seat_committee and c.department_id = p_grant_department)
    else coalesce(p_grant_department = p_seat_department, false)
  end;
$$;

create or replace function public.check_user_permission(p_user_id uuid, p_permission_key text)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select
    -- المنح: من المنصب في نطاقه، أو فرديًّا
    (
      exists (
        select 1 from user_roles ur
        join role_permissions rp on rp.role_name = ur.role_name
         and grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
        join permissions p on p.id = rp.permission_id
        where ur.user_id = p_user_id and ur.is_active
          and p.permission_key = p_permission_key
      )
      or exists (
        select 1 from user_specific_permissions usp
        join permissions p on p.id = usp.permission_id
        where usp.user_id = p_user_id and usp.is_granted
          and (usp.expires_at is null or usp.expires_at > now())
          and p.permission_key = p_permission_key
      )
    )
    -- والحظر الفرديّ يعلو على المنح، كما في `get_user_permissions` (EXCEPT)
    and not exists (
      select 1 from user_specific_permissions usp
      join permissions p on p.id = usp.permission_id
      where usp.user_id = p_user_id and usp.is_granted = false
        and (usp.expires_at is null or usp.expires_at > now())
        and p.permission_key = p_permission_key
    );
$$;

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
     and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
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

-- سائرُ من يقرأ الجدول. و`check_permission` و`check_user_permission(uuid, text, text)` تسألان أعمدةً لا وجود لها منذ V1، فلا تعملان أصلًا.
create or replace function public.can_manage_site_visits(p_user_id uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$ select public.check_user_permission(p_user_id, 'manage_site_visits'); $$;

create or replace function public.can_view_site_visits(p_user_id uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$ select public.check_user_permission(p_user_id, 'view_site_visits'); $$;

create or replace function public.get_user_all_permissions(p_user_id uuid)
returns table(permission_key text, permission_name_ar text, category text, source text)
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
    return query
    select distinct perm.permission_key, perm.permission_name_ar, perm.category, 'role'::text as source
    from user_roles ur
    join role_permissions rp on rp.role_name = ur.role_name
     and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
    join permissions perm    on perm.id = rp.permission_id
    where ur.user_id  = p_user_id
      and ur.is_active = true

    union

    select distinct perm.permission_key, perm.permission_name_ar, perm.category, 'user'::text as source
    from user_specific_permissions usp
    join permissions perm on perm.id = usp.permission_id
    where usp.user_id   = p_user_id
      and usp.is_granted = true
      and (usp.expires_at is null or usp.expires_at > now());
end;
$function$;

create or replace function public.is_adeeb_staff(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(public.is_adeeb_member(p_user), false)
      or exists (
        select 1 from public.user_roles ur
        join public.role_permissions rp on rp.role_name = ur.role_name
         and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
        where ur.user_id = p_user and ur.is_active
      )
      or exists (
        select 1 from public.user_specific_permissions usp
        where usp.user_id = p_user and usp.is_granted
          and (usp.expires_at is null or usp.expires_at > now())
      );
$$;

create or replace function public.notification_capability_holders(p_key text)
returns setof uuid
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_perm integer;
begin
  select id into v_perm from public.permissions where permission_key = p_key;
  if v_perm is null then
    raise exception 'notification address: unknown capability %', p_key;
  end if;
  return query
    select ur.user_id
      from public.user_roles ur
      join public.role_permissions rp on rp.role_name = ur.role_name
       and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
     where ur.is_active and rp.permission_id = v_perm
    union
    select usp.user_id
      from public.user_specific_permissions usp
     where usp.permission_id = v_perm and usp.is_granted
       and (usp.expires_at is null or usp.expires_at > now())
    except
    select usp.user_id
      from public.user_specific_permissions usp
     where usp.permission_id = v_perm and not usp.is_granted
       and (usp.expires_at is null or usp.expires_at > now());
end;
$function$;

create or replace function public.vision_qa_members()
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce(jsonb_agg(distinct ur.user_id), '[]'::jsonb)
    from public.user_roles ur
    join public.role_permissions rp on rp.role_name = ur.role_name
     and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
    join public.permissions p on p.id = rp.permission_id
   where p.permission_key = 'draft_vision' and ur.is_active and ur.frozen_by is null
     and ur.role_name not in ('club_president', 'executive_council_president');
$$;

create or replace function public.vision_qa_staffed()
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$ select jsonb_array_length(public.vision_qa_members()) > 0; $$;

create or replace function public.vision_seat_match_on_profile()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare k text; r record; v_to jsonb;
begin
  if not (new.account_status = 'active' and new.joined_date is not null) then return new; end if;
  if tg_op = 'UPDATE' and old.account_status = 'active' and old.joined_date is not null and old.full_name is not distinct from new.full_name then return new; end if;
  k := public.vision_name_key(new.full_name);
  if k is null then return new; end if;
  for r in
    select m.role, m.name, t.name as track_name, v.id as vid, v.name as vname
      from public.vision_team m
      join public.visions v on v.id = m.vision_id
      left join public.vision_tracks t on t.id = m.track_id
     where m.profile_id is null and v.status in ('draft', 'review', 'active') and public.vision_name_key(m.name) = k
  loop
    select coalesce(jsonb_agg(distinct ur.user_id), '[]'::jsonb) into v_to
      from public.user_roles ur
      join public.role_permissions rp on rp.role_name = ur.role_name
       and public.grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
      join public.permissions p on p.id = rp.permission_id
     where p.permission_key = 'draft_vision' and ur.is_active and ur.frozen_by is null and ur.user_id <> new.id
       and public.vision_can_see(ur.user_id, r.vid);
    if jsonb_array_length(v_to) > 0 then
      perform public.notify_event('vision.seat_match', jsonb_build_object(
        'planId', r.vid, 'vision', r.vname, 'seat', r.role, 'track', r.track_name, 'written', r.name, 'person', new.full_name, 'to', v_to), null);
    end if;
  end loop;
  return new;
exception when others then
  return new;
end;
$function$;

-- ══ ٣) السجل ════════════════════════════════════════════════════════════════════════════════════════════════
create table public.permission_changes (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  changed_by uuid references public.profiles(id) on delete set null,
  permission_key text not null,
  -- المنحُ نصوصًا كما تقرؤها الغرفة: `committee_leader` أو `committee_leader@c4` أو `department_head@d2`
  added text[] not null default '{}',
  removed text[] not null default '{}',
  check (cardinality(added) + cardinality(removed) > 0)
);
create index permission_changes_recent on public.permission_changes (changed_at desc);
comment on table public.permission_changes is 'سجلُّ تغييرات الصلاحيات. تكتبه set_permission_grants وحدها، وتقرؤه غرفةُ الصلاحيات من الخادم';
-- لا يُقرأ ولا يُكتب من المتصفّح
alter table public.permission_changes enable row level security;
revoke all on table public.permission_changes from public, anon, authenticated;

-- ══ ٤) بابُ الكتابة ═════════════════════════════════════════════════════════════════════════════════════════
create or replace function public.grant_text(p_role text, p_committee integer, p_department integer)
returns text language sql immutable
set search_path to 'public', 'pg_temp'
as $$ select p_role || coalesce('@c' || p_committee, '@d' || p_department, ''); $$;

-- تبديلُ حاملي صلاحيةٍ واحدة دفعةً، ومعه سطرُ السجلّ. و`p_before` ما رآه صاحبُه حين فتح النافذة: إن غيّره غيرُه بعدُ رُدّ ولم يُكتب فوقه.
-- للخادم وحده (`service_role`): هو الذي يمرّر المنفّذَ من جلسته، والدالّةُ تتحقّق من صلاحيته فوق ذلك.
create or replace function public.set_permission_grants(p_actor uuid, p_key text, p_before text[], p_after text[])
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_perm integer;
  v_now text[];
  v_after text[];
  v_added text[];
  v_removed text[];
begin
  if p_actor is null or not check_user_permission(p_actor, 'manage_permissions') then
    return jsonb_build_object('ok', false, 'message', 'لا تملك صلاحية إدارة الصلاحيات.');
  end if;

  -- قفلُ صفّ الصلاحية: حفظان في لحظةٍ واحدة يتتابعان
  select id into v_perm from permissions where permission_key = p_key for update;
  if v_perm is null then return jsonb_build_object('ok', false, 'message', 'الصلاحية غير موجودة.'); end if;

  select coalesce(array_agg(grant_text(role_name, committee_id, department_id)), '{}') into v_now
    from role_permissions where permission_id = v_perm;
  if not (v_now @> coalesce(p_before, '{}') and v_now <@ coalesce(p_before, '{}')) then
    return jsonb_build_object('ok', false, 'message', 'تغيّرت هذه الصلاحية بعد أن فتحتها. حدّث الصفحة ثم عدّل.');
  end if;

  select coalesce(array_agg(distinct g), '{}') into v_after from unnest(coalesce(p_after, '{}')) g;
  if exists (select 1 from unnest(v_after) g
             where g !~ '^[a-z_]+(@[cd][0-9]{1,9})?$'
                or not exists (select 1 from roles where role_name = split_part(g, '@', 1))
                or (g like '%@c%' and not exists (select 1 from committees where id = nullif(regexp_replace(g, '^.*@c', ''), '')::integer))
                or (g like '%@d%' and not exists (select 1 from departments where id = nullif(regexp_replace(g, '^.*@d', ''), '')::integer))) then
    return jsonb_build_object('ok', false, 'message', 'في الاختيار منصب أو نطاق غير موجود.');
  end if;

  -- من يوزّع الصلاحيات لا يُسحب مفتاحُه من رئيس أدِيب، وإلّا أُقفلت الغرفةُ عن الجميع
  if p_key = 'manage_permissions' and not ('club_president' = any (v_after)) then
    return jsonb_build_object('ok', false, 'message', 'لا تُسحب «الصلاحيات والسلطة» من رئيس أدِيب. ستُقفَل الغرفة عن الجميع.');
  end if;

  select coalesce(array_agg(g order by g), '{}') into v_added from unnest(v_after) g where not (g = any (v_now));
  select coalesce(array_agg(g order by g), '{}') into v_removed from unnest(v_now) g where not (g = any (v_after));
  if cardinality(v_added) + cardinality(v_removed) = 0 then
    return jsonb_build_object('ok', true, 'message', 'لا تغيير.', 'added', v_added, 'removed', v_removed);
  end if;

  delete from role_permissions
   where permission_id = v_perm and grant_text(role_name, committee_id, department_id) = any (v_removed);
  insert into role_permissions (role_name, permission_id, committee_id, department_id)
  select split_part(g, '@', 1), v_perm,
         case when g like '%@c%' then regexp_replace(g, '^.*@c', '')::integer end,
         case when g like '%@d%' then regexp_replace(g, '^.*@d', '')::integer end
    from unnest(v_added) g;

  insert into permission_changes (changed_by, permission_key, added, removed) values (p_actor, p_key, v_added, v_removed);
  return jsonb_build_object('ok', true, 'message', 'حُفظت الصلاحية.', 'added', v_added, 'removed', v_removed);
exception when check_violation then
  return jsonb_build_object('ok', false, 'message', 'هذا المنصب لا يُحدَّد له هذا النطاق.');
end;
$function$;

-- ══ ٥) حمايةُ بيانات الدخول ═════════════════════════════════════════════════════════════════════════════════
-- من يغيّر بريدَ دخولٍ وكلمةَ مرورٍ يدخل بهما. فقرّر محمد (٢٠٢٦-١٢-٢٨):
-- - حسابُ رئيس أدِيب لا يغيّره إلّا هو، وحسابُ الرئيس التنفيذيّ لا يغيّره إلّا هو ورئيسُ أدِيب.
-- - المنسّقُ وقائدُ اللجنة ونائبُه (ومن دونهم) يغيّرون للعضو العاديّ وحده: عضوٌ لا مقعدَ له فوق «عضو لجنة»، حيًّا ولا مجمَّدًا.
-- - وما سواهم (الرئيسُ التنفيذيّ وقائدُ الموارد) لغير الرئيسين.
create or replace function public.can_change_credentials(p_actor uuid, p_target uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_actor is not null and p_target is not null
     and check_user_permission(p_actor, 'manage_member_data')
     and (p_actor = p_target
       or (not exists (select 1 from user_roles v where v.user_id = p_target and (v.is_active or v.frozen_by is not null)
                         and v.role_name = 'club_president')
           and (is_club_president(p_actor)
             or not exists (select 1 from user_roles v where v.user_id = p_target and (v.is_active or v.frozen_by is not null)
                              and v.role_name = 'executive_council_president'))
           and (
             -- يحملها من مقعدٍ واسع
             exists (select 1 from user_roles ur
                       join role_permissions rp on rp.role_name = ur.role_name
                        and grant_reaches(rp.committee_id, rp.department_id, ur.committee_id, ur.department_id)
                       join permissions p on p.id = rp.permission_id and p.permission_key = 'manage_member_data'
                      where ur.user_id = p_actor and ur.is_active
                        and ur.role_name not in ('department_head', 'committee_leader', 'deputy_committee_leader', 'committee_member'))
             -- أو صاحبُه عضوٌ عاديّ، ولا يحمل صلاحيةً فرديّةً يُدخَل إليها من حسابه
             or (is_adeeb_member(p_target)
                 and not exists (select 1 from user_roles v where v.user_id = p_target and (v.is_active or v.frozen_by is not null)
                                   and v.role_name <> 'committee_member')
                 and not exists (select 1 from user_specific_permissions u where u.user_id = p_target and u.is_granted
                                   and (u.expires_at is null or u.expires_at > now())))
           )));
$$;

-- من يبلغهم حاملُها، لتعرض الغرفةُ من يقدر عليهم وحدهم
create or replace function public.credential_targets(p_actor uuid)
returns setof uuid
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$ select p.id from profiles p where can_change_credentials(p_actor, p.id); $$;

-- ══ ٦) ما كان اسمًا محفورًا ═════════════════════════════════════════════════════════════════════════════════
-- **تعيينُ المناصب:** كان المفتاحُ يُزرع كلّما لُمس صفُّ السلطة، فلا يثبت سحبُه من قائد الضمان (وله أن يضمّ أعضاءَ إدارته من «إدارتي»).
-- فصار يُزرع مرّةً يومَ تولد السلطة، ويُقلع يومَ تُحذف، وما بينهما لغرفة الصلاحيات.
drop trigger trg_sync_assign_positions_key on public.position_authority;
create trigger trg_sync_assign_positions_key after insert or delete on public.position_authority
  for each row execute function public.sync_assign_positions_key();

-- **طلباتُ الخروج:** القاضي من يحمل الصلاحية. وتبقى الدرجات: طلبُ الرئيس التنفيذيّ وقادةِ الإدارات وأعضائها يقضي فيه من فوقهم.
create or replace function public.can_decide_membership_exit(p_actor uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$ select p_actor is not null and public.check_user_permission(p_actor, 'decide_membership_exits'); $$;

create or replace function public.can_decide_membership_exit(p_actor uuid, p_target uuid)
returns boolean language sql stable security definer set search_path to 'public', 'pg_temp'
as $$
  select p_actor is not null and p_actor is distinct from p_target
     and public.check_user_permission(p_actor, 'decide_membership_exits')
     and ('hr_committee_leader' = any (public.exit_decider_roles(p_target))
       or exists (select 1 from user_roles ur where ur.user_id = p_actor and ur.is_active
                    and ur.role_name = any (public.exit_decider_roles(p_target))));
$$;

-- ══ المنح ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- الدوالُّ الجديدة تُولد مغلقة، والخادمُ وحده يناديها. (`grant_reaches` و`grant_text` داخليّتان)
revoke all on function public.grant_reaches(integer, integer, integer, integer), public.grant_text(text, integer, integer),
  public.set_permission_grants(uuid, text, text[], text[]), public.can_change_credentials(uuid, uuid), public.credential_targets(uuid)
  from public, anon, authenticated;
grant execute on function public.set_permission_grants(uuid, text, text[], text[]), public.can_change_credentials(uuid, uuid),
  public.credential_targets(uuid) to service_role;
grant select on table public.permission_changes to service_role;
