-- مقعدُ قائدٍ اختياريّ للإدارة التنفيذيّة (محمد ٢٠٢٦-١٢-٢١).
--
-- الإدارةُ التنفيذيّة ذراعُ الرئيس التنفيذيّ المباشرة في الحالين. فإن كان لها قائدٌ فحالُه حالُ قائدَي الموارد البشريّة والضمان
-- والجودة: مقعدٌ في المجلس الإداريّ بوزنه، يضمّ أعضاءَ إدارته، ويُرفع تقريرُها إلى الرئيس التنفيذيّ. وإن خلا مقعدُه فقائدُها المباشر
-- الرئيسُ التنفيذيّ كما كانت منذ ٢٠٢٦-١٠-١٠.
--
-- البناء:
-- ١) `committees.fallback_leader_role_name`: مقعدٌ يقود الوحدةَ ما دام مقعدُ قائدها (`leader_role_name`) خاليًا. عمودٌ مصرَّحٌ لا
--    اسمٌ محفور، فلا يُعرف «أيّ الإدارات تلك» بمطابقة اسم. و`unit_leader_role(id)` تقول من يقودها الآن.
-- ٢) دورٌ جديد `exec_committee_leader` «قائد» وحدتُه الأمّ الإدارةُ التنفيذيّة، على صفة قائدَي الإدارتين في كلّ عمود.
-- ٣) الوحدةُ تُصرّح به قائدًا، والرئيسُ التنفيذيّ مقعدُها البديل.
-- ٤) جدولا السلطة: يُعيّنه الرئيسان، ولا يعزله إلّا رئيسُ أدِيب، ويعيّن هو أعضاءَ إدارته، ولا يطول قائدُ إدارةٍ قائدَ أخرى.
-- ٥) الدوالُّ التي تعدّ قادةَ الإدارات بأسمائهم تعدّه معهم.
--
-- لا يغيّر شيئًا في يومه: المقعدُ فارغ، فالرئيسُ التنفيذيّ قائدُ الإدارة كما كان.

-- ══ ١) المقعدُ البديل ════════════════════════════════════════════════════════════════════════════════════════
alter table public.committees
  add column if not exists fallback_leader_role_name text references public.roles(role_name) on update cascade;

comment on column public.committees.fallback_leader_role_name is
  'مقعدٌ يقود الوحدةَ ما دام مقعدُ قائدها (leader_role_name) خاليًا. للإدارة التنفيذيّة: الرئيس التنفيذيّ (محمد ٢٠٢٦-١٢-٢١).';

-- **من يقود الوحدةَ الآن**: مقعدُ قائدها إن شغله أحدٌ فيها (أصالةً أو تكليفًا)، وإلّا مقعدُها البديل إن كان لها. داخليّةٌ تُنادى من
-- دوالّ SECURITY DEFINER وحدها، فلا منحَ لأحد.
create or replace function public.unit_leader_role(p_committee integer)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when c.fallback_leader_role_name is not null
     and not exists (select 1 from user_roles ur
                     where ur.is_active and ur.role_name = c.leader_role_name and ur.committee_id = c.id)
    then c.fallback_leader_role_name
    else c.leader_role_name
  end
  from committees c
  where c.id = p_committee;
$$;

-- ══ ٢) الدور ════════════════════════════════════════════════════════════════════════════════════════════════
-- على صفة `hr_committee_leader` و`qa_committee_leader`: «قائد» مجرّدًا (اسمُ المقعد يُركَّب مع وحدته الأمّ)، معيَّنٌ لا منتخَب،
-- عضوٌ في المجلس الإداريّ بوزن 3.5 ويصوّت في كلّ انتخاب، شاغلٌ واحد، ولا يعزله إلّا رئيسُ أدِيب.
insert into public.roles (role_name, role_name_ar, role_level, description, council_type, is_elected, membership_kind,
                          vote_weight, votes_in_all_elections, holder_uniqueness, home_committee_id,
                          prerequisite_role_name, requires_membership, removal_needs_club_president)
select 'exec_committee_leader', 'قائد', 8,
       'قائد الإدارة التنفيذية: يقودها ذراعًا مباشرةً للرئيس التنفيذي، وإن خلا مقعدُه قادها الرئيس التنفيذي',
       'administrative', false, 'member', 3.5, true, 'global', c.id, null, false, true
from public.committees c
where c.council_id = 'administrative' and c.leader_role_name = 'executive_council_president'
on conflict (role_name) do nothing;

-- ══ ٣) الوحدة تُصرّح به ═════════════════════════════════════════════════════════════════════════════════════
update public.committees
set leader_role_name = 'exec_committee_leader',
    fallback_leader_role_name = 'executive_council_president'
where council_id = 'administrative' and leader_role_name = 'executive_council_president';

update public.roles
set description = 'الرئيس التنفيذي: تتبعه الإدارات الثلاث، والإدارة التنفيذية ذراعُه المباشرة يقودها ما خلا مقعدُ قائدها، ويقوم مقام رئيس أدِيب عند غيابه'
where role_name = 'executive_council_president';

-- ══ ٤) القدرات ═════════════════════════════════════════════════════════════════════════════════════════════
-- ما يجمع قائدَي الإدارتين (التعيين في إدارته، والمهامّ، والاستبيانات، والإشعارات، والنشرة، والاطّلاع)، وعملُ الإدارة التنفيذيّة نفسِها
-- كما يحمله أعضاؤها (الإعلانات، والتواصل، وطلبات العضويّة، والتطوّع).
insert into public.role_permissions (role_name, permission_id)
select 'exec_committee_leader', p.id
from public.permissions p
where p.permission_key in (
  'assign_positions', 'assign_unit_members', 'manage_notifications', 'manage_newsletter', 'manage_surveys', 'manage_tasks',
  'view_department_reports', 'view_election_candidates', 'view_leader_evaluation_participation', 'view_leader_evaluation_results',
  'view_members', 'view_own_membership', 'view_site_stats', 'view_watchtower',
  'manage_announcements', 'manage_contact', 'manage_membership_applications', 'manage_volunteering'
)
and not exists (select 1 from public.role_permissions rp where rp.role_name = 'exec_committee_leader' and rp.permission_id = p.id);

-- ══ ٥) جدولا السلطة ════════════════════════════════════════════════════════════════════════════════════════
-- يعيّن أعضاءَ إدارته وحدها، ولا يطول الرئيسين ولا قائدَي الإدارتين.
insert into public.position_authority (role_name, target_roles, own_unit_roles, blocked_roles, note)
values ('exec_committee_leader', array['exec_admin_member'], array['exec_admin_member'],
        array['club_president', 'executive_council_president', 'hr_committee_leader', 'qa_committee_leader'],
        'قائد الإدارة التنفيذيّة: أعضاءُ إدارته وحدها (٢٠٢٦-١٢-٢١).')
on conflict (role_name) do nothing;

-- والرئيسان يعيّنانه كما يعيّنان قائدَي الإدارتين.
update public.position_authority
set target_roles = target_roles || array['exec_committee_leader']
where role_name in ('club_president', 'executive_council_president') and not ('exec_committee_leader' = any (target_roles));

-- ولا يطول قائدُ إدارةٍ قائدَ أخرى: يُضاف إلى الممنوع عند قائدَي الإدارتين كما يمنع كلٌّ منهما الآخر.
update public.position_authority
set blocked_roles = blocked_roles || array['exec_committee_leader']
where role_name in ('hr_committee_leader', 'qa_committee_leader') and not ('exec_committee_leader' = any (blocked_roles));

update public.membership_authority
set blocked_roles = blocked_roles || array['exec_committee_leader']
where role_name = 'hr_committee_leader' and not ('exec_committee_leader' = any (blocked_roles));

-- ══ ٦) الدوالّ التي تعدّ قادةَ الإدارات بأسمائهم ═══════════════════════════════════════════════════════════
-- نصُّها من القاعدة الحيّة (٢٠٢٦-١٢-٢١) لا يتغيّر فيه إلّا أنّ القائدَ الثالث يُعدّ مع الاثنين:
-- المجلس الإداريّ، ومقيّمو التقييم ومجلسُه، ونطاقُ المقعد في الإسناد والتكليف، والمهامّ، ومن يقرّر خروجَه، وصفحةُ القيادة،
-- والمنصبُ الأوّل. و`get_public_structure` يُخرج المقعدَ البديل للصفحة العلنيّة.

create or replace function public._council_members()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select distinct ur.user_id from user_roles ur
  where ur.is_active
    and ur.role_name in ('club_president', 'executive_council_president', 'hr_committee_leader', 'qa_committee_leader',
                         -- قائدُ الإدارة التنفيذيّة إن شُغل مقعدُه (٢٠٢٦-١٢-٢١)
                         'exec_committee_leader');
$function$;

create or replace function public._evaluation_raters(p_user uuid, p_role text, p_committee integer, p_department integer)
 RETURNS TABLE(rater_id uuid, part text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with council as (
    select ur.user_id
    from user_roles ur
    where ur.is_active
      and ur.role_name in ('club_president', 'executive_council_president', 'hr_committee_leader', 'qa_committee_leader', 'exec_committee_leader',
                           -- م٤ المعدّلة (٢٠٢٦-١١-٢٢): إداريّو الإدارة التنفيذيّة يقيّمون الجميع
                           'exec_admin_member')
    union
    select cs.supervisor_id
    from committee_supervision cs
    join committees u on u.id = cs.unit_id
    where p_role <> 'department_head'
      and cs.committee_id = p_committee
      and u.supervises
      and exists (select 1 from user_roles s
                  where s.user_id = cs.supervisor_id and s.is_active and s.committee_id = u.id)
  ),
  members as (
    select ur.user_id
    from user_roles ur
    where p_role <> 'department_head' and ur.is_active and ur.committee_id = p_committee
    union
    select ur.user_id
    from user_roles ur
    join committees c on c.id = p_committee
    where p_role <> 'department_head' and ur.is_active
      and ur.role_name = 'department_head' and ur.department_id = c.department_id
    union
    select ur.user_id
    from user_roles ur
    join committees c on c.id = ur.committee_id
    where p_role = 'department_head' and ur.is_active
      and c.department_id = p_department and c.is_active and c.council_id = 'executive'
  ),
  everyone as (
    select user_id, 'council'::text as part from council
    union all
    select user_id, 'members' from members where user_id not in (select user_id from council)
  )
  select e.user_id, e.part
  from everyone e
  where e.user_id <> p_user
    and public.is_adeeb_member(e.user_id)
    and not exists (select 1 from user_roles a where a.user_id = e.user_id and a.is_active and a.role_name = 'adeeb_admin');
$function$;

create or replace function public.assign_acting(p_actor uuid, p_user uuid, p_role_name text, p_committee integer, p_department integer, p_until date, p_freeze boolean, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_role    roles%rowtype;
  v_today   date := (now() at time zone 'Asia/Riyadh')::date;
  v_reason  text := nullif(btrim(coalesce(p_reason, '')), '');
  v_base    user_roles%rowtype;
  v_acting  text;
  v_parent  integer;
  v_owner   text;
  v_prereq  text;
  v_new     integer;
begin
  if not exists (
    select 1 from user_roles ur
    join position_authority pa on pa.role_name = ur.role_name
    where ur.user_id = p_actor and ur.is_active
  ) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'لا تملك صلاحية إدارة الهيكلة.');
  end if;

  if p_actor = p_user then
    return jsonb_build_object('ok', false, 'code', 'SELF', 'message', 'لا يُكلِّف أحدٌ نفسَه.');
  end if;

  if not is_adeeb_member(p_user) then
    return jsonb_build_object('ok', false, 'code', 'NOT_MEMBER',
      'message', 'التكليف لا يكون إلّا لعضوٍ في أدِيب الآن.');
  end if;

  select * into v_role from roles where role_name = p_role_name;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_ROLE', 'message', 'المنصب غير موجود.');
  end if;
  if v_role.role_name = 'adeeb_admin' then
    return jsonb_build_object('ok', false, 'code', 'NOT_ACTABLE', 'message', 'هذا المقعد لا يُكلَّف به.');
  end if;
  -- الموارد والضمان جهتا رقابة تحتاجان أعضاءً ثابتين مستقلّين، فلا يُكلَّف فيهما عضو (قرار محمد، 2026-10-10).
  -- والتكليف في مقاعد أعضاء الإدارات للإدارة التنفيذيّة وحدها، حين تُنشأ.
  if v_role.role_name in ('hr_admin_member', 'qa_admin_member') then
    return jsonb_build_object('ok', false, 'code', 'NOT_ACTABLE',
      'message', 'لا يُكلَّف أحدٌ عضوًا في الموارد البشريّة ولا في الضمان والجودة.');
  end if;

  -- النطاق كما يقرؤه `assign_position`.
  if v_role.role_name in ('club_president', 'executive_council_president') then
    p_committee  := null;
    p_department := null;
  end if;
  if v_role.role_name in ('committee_leader','deputy_committee_leader','committee_member',
                          'hr_admin_member','qa_admin_member','exec_admin_member',
                          'hr_committee_leader','qa_committee_leader','exec_committee_leader')
     and p_committee is null then
    return jsonb_build_object('ok', false, 'code', 'NEED_COMMITTEE', 'message', 'هذا المنصب يتطلّب تحديد لجنة.');
  end if;
  if v_role.role_name = 'department_head' and p_department is null then
    return jsonb_build_object('ok', false, 'code', 'NEED_DEPARTMENT', 'message', 'هذا المنصب يتطلّب تحديد قسم.');
  end if;
  if p_committee is not null and not exists (select 1 from committees where id = p_committee) then
    return jsonb_build_object('ok', false, 'code', 'NO_COMMITTEE', 'message', 'اللجنة غير موجودة.');
  end if;
  if p_department is not null and not exists (select 1 from departments where id = p_department) then
    return jsonb_build_object('ok', false, 'code', 'NO_DEPARTMENT', 'message', 'القسم غير موجود.');
  end if;
  if (p_committee is not null and v_role.home_committee_id is not null and p_committee <> v_role.home_committee_id)
     or not seat_declared_by_unit(v_role.role_name, p_committee) then
    return jsonb_build_object('ok', false, 'code', 'WRONG_UNIT', 'message', 'هذه الوحدة لا تُصرّح بهذا المنصب.');
  end if;

  if not can_assign_role(p_actor, v_role.role_name, p_committee) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'صلاحيتك لا تبلغ هذا المنصب.');
  end if;
  if not can_take_position_from(p_actor, p_user) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN_HOLDER',
      'message', 'هذا العضو في موضعٍ لا تطوله يدُك.');
  end if;

  -- المكلَّف: تكليفٌ واحدٌ في المرّة، وأصيلٌ حيٌّ لا يكون هو المقعد نفسه.
  select coalesce(ro.role_name_ar, ur.role_name) into v_acting
  from user_roles ur left join roles ro on ro.role_name = ur.role_name
  where ur.user_id = p_user and ur.is_active and ur.is_acting
  limit 1;
  if v_acting is not null then
    return jsonb_build_object('ok', false, 'code', 'ALREADY_ACTING',
      'message', 'هذا العضو مكلَّفٌ الآن بـ«' || v_acting || '»، فأنهِ تكليفه قبل تكليفٍ آخر.');
  end if;

  select * into v_base from user_roles
  where user_id = p_user and is_active and not is_acting
  limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_BASE', 'message', 'لا منصبَ أصيلًا لهذا العضو.');
  end if;
  if v_base.role_name = v_role.role_name
     and v_base.committee_id is not distinct from p_committee
     and (p_committee is not null or v_base.department_id is not distinct from p_department) then
    return jsonb_build_object('ok', false, 'code', 'SAME_SEAT', 'message', 'هذا مقعده الأصيل.');
  end if;

  if v_role.prerequisite_role_name is not null and v_base.role_name <> v_role.prerequisite_role_name then
    select coalesce(role_name_ar, v_role.prerequisite_role_name) into v_prereq
    from roles where role_name = v_role.prerequisite_role_name;
    return jsonb_build_object('ok', false, 'code', 'NEEDS_PREREQUISITE',
      'message', 'هذا المنصب لا يُسنَد إلّا لمن هو «' || v_prereq || '» الآن.');
  end if;

  -- عضو الإدارة لا يُكلَّف بمقعدٍ تشغيليّ (قرار محمد في نقاش الهيكلة، 2026-10-10): المشرف إن قاد ما يشرف
  -- عليه صار يراقب نفسه، والبديل الطبيعيّ للقائد الغائب نائبُه.
  if v_base.role_name in ('hr_admin_member', 'qa_admin_member', 'exec_admin_member')
     and v_role.role_name in ('department_head', 'committee_leader', 'deputy_committee_leader') then
    return jsonb_build_object('ok', false, 'code', 'ADMIN_NOT_OPERATIONAL',
      'message', 'عضو الإدارة لا يُكلَّف بمقعدٍ تشغيليّ.');
  end if;

  -- والتجميد إخلاءٌ مؤقّتٌ لمقعده، فلا يجمّده إلّا من يملك التعيين فيه، ما لم يكن عضو لجنة (المبدأ نفسه في
  -- `assign_position`: من يملك التعيين في المقعد يملك إخلاءه، 2026-10-10).
  if coalesce(p_freeze, false) and v_base.role_name <> 'committee_member'
     and not can_assign_role(p_actor, v_base.role_name, v_base.committee_id) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN_SEAT',
      'message', 'لا يجمّد منصبَه إلّا من يملك التعيين فيه.');
  end if;

  if coalesce(p_freeze, false)
     and exists (select 1 from roles r where r.role_name = v_base.role_name and r.removal_needs_club_president)
     and not is_club_president(p_actor) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_CLUB_PRESIDENT',
      'message', 'لا يُجمَّد منصب قائد إدارةٍ إلّا بيد رئيس أدِيب.');
  end if;

  if coalesce(p_freeze, false) and v_base.role_name in ('club_president', 'executive_council_president', 'adeeb_admin') then
    return jsonb_build_object('ok', false, 'code', 'PROTECTED', 'message', 'هذا المنصب لا يُجمَّد.');
  end if;

  -- المقعد: فارغٌ، أو محجوزٌ لصاحبه المجمَّد فيتبع هذا التكليفُ تكليفَه.
  if v_role.holder_uniqueness is distinct from 'multi' and v_role.holder_uniqueness is not null then
    if exists (
      select 1 from user_roles ur
      where ur.role_name = v_role.role_name and ur.is_active and ur.user_id <> p_user
        and (v_role.holder_uniqueness <> 'per_committee'  or ur.committee_id  is not distinct from p_committee)
        and (v_role.holder_uniqueness <> 'per_department' or ur.department_id is not distinct from p_department)
    ) then
      return jsonb_build_object('ok', false, 'code', 'OCCUPIED',
        'message', 'المقعد مشغول، والتكليف لا يقع إلّا على مقعدٍ فارغ.');
    end if;

    select ur.frozen_by, pr.full_name into v_parent, v_owner
    from user_roles ur
    join profiles pr on pr.id = ur.user_id
    where ur.role_name = v_role.role_name and ur.frozen_by is not null and ur.user_id <> p_user
      and (v_role.holder_uniqueness <> 'per_committee'  or ur.committee_id  is not distinct from p_committee)
      and (v_role.holder_uniqueness <> 'per_department' or ur.department_id is not distinct from p_department)
    limit 1;
  end if;

  if v_parent is null then
    if p_until is null then
      return jsonb_build_object('ok', false, 'code', 'NEED_UNTIL', 'message', 'حدِّد آخر يومٍ في التكليف.');
    end if;
    if p_until < v_today then
      return jsonb_build_object('ok', false, 'code', 'PAST_UNTIL', 'message', 'آخر يومٍ في التكليف لا يسبق اليوم.');
    end if;
  end if;

  if v_reason is null or char_length(v_reason) < 5 then
    return jsonb_build_object('ok', false, 'code', 'NEED_REASON', 'message', 'اكتب سبب التكليف، خمسة أحرفٍ فأكثر.');
  end if;

  insert into user_roles (user_id, role_name, committee_id, department_id, is_active, assigned_by, notes,
                          is_acting, acting_until, acting_parent_id)
  values (p_user, v_role.role_name, p_committee, p_department, true, p_actor, v_reason,
          true, case when v_parent is null then p_until end, v_parent)
  returning id into v_new;

  if coalesce(p_freeze, false) then
    update user_roles set is_active = false, frozen_by = v_new where id = v_base.id;
  end if;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (p_actor, 'assign_acting', 'user_role', v_new::text,
          jsonb_build_object('user_id', p_user, 'role_name', v_role.role_name,
                             'committee_id', p_committee, 'department_id', p_department,
                             'until', case when v_parent is null then p_until end, 'parent_id', v_parent,
                             'frozen_role_id', case when coalesce(p_freeze, false) then v_base.id end,
                             'reason', v_reason));

  -- إشعارُ التكليف (٢٠٢٦-١٠-١٧): أجلُه تاريخٌ أو عودةُ صاحب المقعد، ومعه منصبُه المجمَّد إن جُمِّد.
  perform notify_event('acting.assigned',
    _position_facts(v_role.role_name, p_committee, p_department)
      || jsonb_build_object(
           'userId', p_user,
           -- تهنئةُ التكليف: رمزُ بوستها (٢٠٢٦-١٢-٢٠)
           'congrats', _position_congrats(v_new),
           'until', case when v_parent is null then p_until end,
           'owner', case when v_parent is not null then v_owner end,
           'frozen', case when coalesce(p_freeze, false)
                          then _position_facts(v_base.role_name, v_base.committee_id, v_base.department_id) end),
    p_actor);

  return jsonb_build_object(
    'ok', true, 'code', 'ACTING',
    'message', case when v_parent is not null then 'كُلِّف حتّى يعود ' || coalesce(v_owner, 'صاحب المقعد') || ' إلى مقعده.'
                    else 'كُلِّف حتّى ' || to_char(p_until, 'YYYY-MM-DD') || '.' end
               || case when coalesce(p_freeze, false) then ' وجُمِّد منصبه الأصيل حتّى ينتهي التكليف.' else '' end,
    'user_role_id', v_new,
    'until', case when v_parent is null then p_until end,
    'parent_id', v_parent,
    'frozen_role_id', case when coalesce(p_freeze, false) then v_base.id end
  );
end;
$function$;

create or replace function public.assign_position(p_actor uuid, p_user uuid, p_role_name text DEFAULT NULL::text, p_committee integer DEFAULT NULL::integer, p_department integer DEFAULT NULL::integer, p_replace boolean DEFAULT false, p_notes text DEFAULT NULL::text, p_on_request boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_role_name            text;
  v_uniq                 text;
  v_home                 integer;
  v_prereq               text;
  v_prereq_ar            text;
  v_needs_member         boolean;
  v_held_role            text;
  v_held_label           text;
  v_held_needs_cp        boolean;
  v_needs_cp             boolean;
  v_needs_committee      boolean;
  v_needs_department     boolean;
  v_no_scope             boolean;
  v_existing_id          integer;
  v_existing_user        uuid;
  v_row_id               integer;
  v_new_id               integer;
  v_vacated              jsonb;
  v_vacated_label        text;
  v_took                 integer;
  v_was_live             boolean;
  -- إسنادٌ بحكم النظام: فائزٌ تعلنه المنصّة (نظام الانتخابات، المادة 28). فاعله فارغ.
  v_sys                  boolean := p_actor is null and coalesce(current_setting('app.election_gate', true), '') = 'open';
begin
  perform public._note_move_cause(p_user, p_on_request);  -- إقرار المنفّذ (المادة 17)
  -- (1) بوّابة أوّليّة: من لا صفَّ له في جدول السلطة لا يُسنِد شيئًا.
  -- بابُ الإهداء (20261107141500): يفتحه `grant_membership_to_volunteer` وحدَه.
  if not v_sys and coalesce(current_setting('app.gift_gate', true), '') <> 'open' and not exists (
    select 1 from user_roles ur
    join position_authority pa on pa.role_name = ur.role_name
    where ur.user_id = p_actor and ur.is_active
  ) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'لا تملك صلاحية إدارة الهيكلة.');
  end if;

  if not exists (select 1 from profiles where id = p_user) then
    return jsonb_build_object('ok', false, 'code', 'NO_USER', 'message', 'العضو غير موجود.');
  end if;

  if p_role_name is null then
    return jsonb_build_object('ok', false, 'code', 'NO_ROLE', 'message', 'المنصب غير موجود.');
  end if;

  select role_name, holder_uniqueness, home_committee_id, prerequisite_role_name, requires_membership,
         removal_needs_club_president
  into v_role_name, v_uniq, v_home, v_prereq, v_needs_member, v_needs_cp
  from roles where role_name = p_role_name;

  if v_role_name is null then
    return jsonb_build_object('ok', false, 'code', 'NO_ROLE', 'message', 'المنصب غير موجود.');
  end if;

  -- (2) النطاق حسب اسم الدور. أمّا التفرّد فتقوله `roles.holder_uniqueness` ويحرسه التريغر.
  v_needs_committee   := v_role_name in ('committee_leader','deputy_committee_leader','committee_member',
                                         'hr_admin_member','qa_admin_member','exec_admin_member',
                                         'hr_committee_leader','qa_committee_leader','exec_committee_leader');
  v_needs_department  := v_role_name in ('department_head');
  v_no_scope          := v_role_name in ('club_president','executive_council_president');

  if v_no_scope then
    p_committee := null;
    p_department := null;
  end if;

  -- المنصبان الرئيسان ثابتان: لا يُسنَدان ولا يُستبدَلان من شاشات المناصب، رئيس أدِيب والرئيس
  -- التنفيذيّ مثله (قرار محمد 2026-10-10). يُقال قبل فحص السلطة، فتصل الرسالةُ الصادقة لا «لا تملك».
  if v_role_name in ('club_president', 'executive_council_president') then
    return jsonb_build_object('ok', false, 'code', 'PROTECTED',
      'message', 'هذا المنصب ثابت: لا يُسنَد ولا يُستبدَل من هنا.');
  end if;

  if v_needs_committee and p_committee is null then
    return jsonb_build_object('ok', false, 'code', 'NEED_COMMITTEE', 'message', 'هذا المنصب يتطلّب تحديد لجنة.');
  end if;
  if v_needs_department and p_department is null then
    return jsonb_build_object('ok', false, 'code', 'NEED_DEPARTMENT', 'message', 'هذا المنصب يتطلّب تحديد قسم.');
  end if;
  if p_committee is not null and not exists (select 1 from committees where id = p_committee) then
    return jsonb_build_object('ok', false, 'code', 'NO_COMMITTEE', 'message', 'اللجنة غير موجودة.');
  end if;
  if p_department is not null and not exists (select 1 from departments where id = p_department) then
    return jsonb_build_object('ok', false, 'code', 'NO_DEPARTMENT', 'message', 'القسم غير موجود.');
  end if;

  -- (2أ) الدور الذي يُصرّح بإدارته الأمّ لا يُسنَد خارجها. وإشراف عضو الإدارة على لجان
  --      التنفيذيّ بابُه `assign_supervision` لا هذا الباب.
  if p_committee is not null and v_home is not null and p_committee <> v_home then
    return jsonb_build_object('ok', false, 'code', 'WRONG_UNIT',
      'message', 'هذا المنصب لا يُسنَد خارج وحدته الأمّ.');
  end if;

  -- (2ب) والوحدة يجب أن تُصرّح بالمقعد: قائدَها أو عضوَها، أو نائبَ قائدٍ حيث للقيادة نائب.
  --      (بهذا لا يُجلَس «عضو لجنة» في إدارةٍ إداريّة — وهو الخطأ الذي قُبل به أعضاءٌ سابقًا.)
  if not seat_declared_by_unit(v_role_name, p_committee) then
    return jsonb_build_object('ok', false, 'code', 'WRONG_UNIT',
      'message', 'هذه الوحدة لا تُصرّح بهذا المنصب.');
  end if;

  -- (1ج) أيبلغ المُنفّذ **هذا المقعد** في **هذا النطاق**؟ — من الجدول.
  if not v_sys and not can_assign_role(p_actor, v_role_name, p_committee) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN',
      'message', 'صلاحيتك لا تبلغ هذا المنصب.');
  end if;

  -- (3) شرطُ المقعد: منصبٌ سابقٌ بعينه يجب أن يشغله المرشّح (لا مقعدَ يشترطه منذ 20261010).
  if v_prereq is not null and not exists (
    select 1 from user_roles ur
    where ur.user_id = p_user and ur.is_active and not ur.is_acting and ur.role_name = v_prereq
  ) then
    select coalesce(role_name_ar, v_prereq) into v_prereq_ar from roles where role_name = v_prereq;
    return jsonb_build_object('ok', false, 'code', 'NEEDS_PREREQUISITE',
      'message', 'هذا المنصب لا يُسنَد إلّا لمن هو «' || v_prereq_ar || '» الآن.',
      'prerequisite_role_name', v_prereq);
  end if;

  -- (3ب) شرطُ العضويّة: عضو الإدارة لا يُسنَد إلّا لعضوٍ في أدِيب الآن، أيًّا كان مقعده
  --      (عضو لجنة، نائب قائد، منسّق قسم، عضو إدارةٍ أخرى…) — لا لمتطوّعٍ ولا لزائر.
  if v_needs_member and not is_adeeb_member(p_user) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_MEMBERSHIP',
      'message', 'هذا المنصب لا يُسنَد إلّا لعضوٍ في أدِيب الآن، لا لمتطوّعٍ ولا لزائر.');
  end if;

  -- (4) السحب: من بلغ المقعد أخذ شاغلَه من حيث كان — إلّا ما سُمّي ممنوعًا (`blocked_roles`)
  --     ورئيسَ النادي. ولكلّ عضوٍ منصبٌ واحد، فالإسناد الثاني نقلٌ لا جمع.
  if not v_sys and not can_take_position_from(p_actor, p_user)
     and exists (
       select 1 from user_roles ur
       where ur.user_id = p_user and ur.is_active
         and not (ur.role_name = v_role_name
                  and ur.committee_id is not distinct from p_committee
                  and (p_committee is not null or ur.department_id is not distinct from p_department))
     ) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN_HOLDER',
      'message', 'هذا العضو في موضعٍ لا تطوله يدُك — لا يُنقل إلّا بيد من يملك نزعه.',
      'held_role_name', (select ur.role_name from user_roles ur where ur.user_id = p_user and ur.is_active order by ur.is_acting limit 1));
  end if;

  -- (4أ) ومن يملك التعيين في المقعد يملك إخلاءه (قرار محمد 20261010): نقلُ صاحبِ مقعدٍ غيرِ
  --      «عضو لجنة» لا يكون إلّا بيد من يملك التعيين في ذلك المقعد (`can_assign_role`). فقائد
  --      الموارد ينقل المنسّق والقائد والنائب لأنّه يملك مقاعدهم، وقائد الضمان لا يملكها، ولا يأخذ
  --      قائدُ إدارةٍ أعضاءَ الأخرى؛ والرئيسان يملكان كلّ شيء. وعضو اللجنة يُنقل بلا شرط: مقعدٌ
  --      متعدّد لا يخلو بنقله. (الانتخاب لا يصطدم به: لا يترشّح إلّا أهلُ اللجنة المستهدفة،
  --      ومُعلِنُ الفائز يملك مقاعدهم.)
  select ur.role_name,
         public.position_title(coalesce(r.role_name_ar, ur.role_name), coalesce(c.committee_name_ar, d.name_ar), (select pf.gender from profiles pf where pf.id = ur.user_id)),
         coalesce(r.removal_needs_club_president, false)
  into v_held_role, v_held_label, v_held_needs_cp
  from user_roles ur
  left join roles r       on r.role_name = ur.role_name
  left join committees c  on c.id = ur.committee_id
  left join departments d on d.id = ur.department_id
  where not v_sys and ur.user_id = p_user and ur.is_active and not ur.is_acting
    and ur.role_name <> 'committee_member'
    and not (ur.role_name = v_role_name
             and ur.committee_id is not distinct from p_committee
             and (p_committee is not null or ur.department_id is not distinct from p_department))
    and (not can_assign_role(p_actor, ur.role_name, ur.committee_id)
         -- وقائد الإدارة لا يُخلي مقعدَه إلّا رئيسُ أدِيب (20261010): نقلُه عزلٌ له.
         or (coalesce(r.removal_needs_club_president, false) and not is_club_president(p_actor)))
  limit 1;

  if v_held_role is not null and v_held_needs_cp and not is_club_president(p_actor) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_CLUB_PRESIDENT',
      'message', 'هذا العضو «' || v_held_label || '»، ولا يعزل قائدَ الإدارة إلّا رئيسُ أدِيب.',
      'held_role_name', v_held_role);
  end if;

  if v_held_role is not null then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN_SEAT',
      'message', 'هذا العضو يشغل «' || v_held_label || '»، ولا يُخلي مقعدَه إلّا من يملك التعيين فيه.',
      'held_role_name', v_held_role);
  end if;

  -- (4ب) التكليف (2026-10-10): من أُسنِد إليه المقعدُ المكلَّفُ به انتهى تكليفه أوّلًا فعاد أصيله، ثمّ
  --      يُنقل كما يُنقل كلُّ أحد. ومن جُمِّد منصبه بتكليفٍ على غير هذا المقعد لا يُنقل حتّى ينتهي تكليفه.
  select ur.id into v_took
  from user_roles ur
  where ur.user_id = p_user and ur.is_active and ur.is_acting
    and ur.role_name = v_role_name
    and ur.committee_id is not distinct from p_committee
    and (p_committee is not null or ur.department_id is not distinct from p_department)
  limit 1;

  if v_took is null and exists (select 1 from user_roles ur where ur.user_id = p_user and ur.frozen_by is not null) then
    return jsonb_build_object('ok', false, 'code', 'FROZEN',
      'message', 'منصب هذا العضو مجمَّدٌ بتكليف: أنهِ التكليف أوّلًا ثمّ أسنِد له.');
  end if;

  -- الشاغل المزاحِم — بنطاق التفرّد الذي يقوله الكتالوج. 'multi' لا يزاحم أحدًا.
  if v_uniq is distinct from 'multi' and v_uniq is not null then
    select ur.id, ur.user_id into v_existing_id, v_existing_user
    from user_roles ur
    where ur.role_name = v_role_name and ur.is_active and ur.user_id <> p_user
      and (v_uniq <> 'per_committee'  or ur.committee_id  is not distinct from p_committee)
      and (v_uniq <> 'per_department' or ur.department_id is not distinct from p_department)
    limit 1;
  end if;

  -- والمقعد المجمَّد محجوزٌ لصاحبه حتّى يعود (2026-10-10)، ولو جلس فيه مكلَّفٌ تابع: لا يُسنَد دائمًا لغيره.
  if v_uniq is distinct from 'multi' and v_uniq is not null and exists (
    select 1 from user_roles ur
    where ur.role_name = v_role_name and ur.frozen_by is not null and ur.user_id <> p_user
      and (v_uniq <> 'per_committee'  or ur.committee_id  is not distinct from p_committee)
      and (v_uniq <> 'per_department' or ur.department_id is not distinct from p_department)
  ) then
    return jsonb_build_object('ok', false, 'code', 'RESERVED',
      'message', 'هذا المقعد محجوزٌ لصاحبه المجمَّد بالتكليف حتّى يعود إليه.');
  end if;

  if v_existing_id is not null and not p_replace then
    return jsonb_build_object(
      'ok', false, 'code', 'OCCUPIED',
      'message', 'هذا المنصب مشغول حاليًّا. فعّل الاستبدال لإحلال شخص جديد.',
      'current_user_id', v_existing_user
    );
  end if;

  -- (4ب) والاستبدال عزلٌ للشاغل: قائد الإدارة لا يُستبدَل إلّا بيد رئيس أدِيب (20261010).
  if not v_sys and v_existing_id is not null and p_replace and coalesce(v_needs_cp, false) and not is_club_president(p_actor) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_CLUB_PRESIDENT',
      'message', 'استبدالُ قائد الإدارة عزلٌ له، ولا يعزله إلّا رئيسُ أدِيب.',
      'current_user_id', v_existing_user);
  end if;

  if v_existing_id is not null and p_replace then
    -- المكلَّف يُستبدَل بإنهاء تكليفه من بابه، فيعود أصيله المجمَّد وينتهي التابعون (2026-10-10).
    if exists (select 1 from user_roles where id = v_existing_id and is_acting) then
      perform _end_acting(v_existing_id, p_actor, 'replaced', p_notes);
    else
      update user_roles set is_active = false where id = v_existing_id;
      -- ومن استُبدل يُبلَّغ بإزالته (٢٠٢٦-١٠-١٧). والمكلَّفُ يبلغه خبرُه من `_end_acting`.
      perform notify_event('position.removed',
        _position_facts(v_role_name, p_committee, p_department)
          || jsonb_build_object('userId', v_existing_user, 'how', 'replaced'),
        p_actor);
    end if;
  end if;

  if v_took is not null then
    perform _end_acting(v_took, p_actor, 'took_seat', p_notes);
  end if;

  -- (5) الإخلاء: يُطفأ ما كان قبل أن يُكتَب ما صار — في المعاملة نفسها.
  with vac as (
    update user_roles ur set is_active = false
    where ur.user_id = p_user and ur.is_active and not ur.is_acting
      and not (ur.role_name = v_role_name
               and ur.committee_id is not distinct from p_committee
               and (p_committee is not null or ur.department_id is not distinct from p_department))
    returning ur.role_name, ur.committee_id, ur.department_id
  )
  select jsonb_agg(jsonb_build_object(
           'role_name', vac.role_name,
           'committee_id', vac.committee_id,
           'department_id', vac.department_id)),
         string_agg(
           public.position_title(coalesce(r.role_name_ar, vac.role_name), coalesce(c.committee_name_ar, d.name_ar), (select pf.gender from profiles pf where pf.id = p_user)),
           '، ')
  into v_vacated, v_vacated_label
  from vac
  left join roles r       on r.role_name = vac.role_name
  left join committees c  on c.id = vac.committee_id
  left join departments d on d.id = vac.department_id;

  select id, is_active into v_row_id, v_was_live
  from user_roles
  where user_id = p_user and role_name = v_role_name and not is_acting
    and committee_id is not distinct from p_committee
    and (p_committee is not null or department_id is not distinct from p_department)
  limit 1;

  if v_row_id is not null then
    update user_roles
    set is_active = true, department_id = p_department, assigned_by = p_actor, assigned_at = now(),
        notes = coalesce(p_notes, notes)
    where id = v_row_id;
    v_new_id := v_row_id;
  else
    insert into user_roles (user_id, role_name, committee_id, department_id, is_active, assigned_by, notes)
    values (p_user, v_role_name, p_committee, p_department, true, p_actor, p_notes)
    returning id into v_new_id;
  end if;

  -- إشعارُ الإسناد (٢٠٢٦-١٠-١٧): لصاحبه، ومعه المقعدُ الذي نُقل منه إن كان. ومن كان في المقعد
  -- أصلًا لا يُبلَّغ بما لم يتغيّر.
  if not coalesce(v_was_live, false) then
    perform notify_event('position.assigned',
      _position_facts(v_role_name, p_committee, p_department)
        || jsonb_build_object(
             'userId', p_user,
             -- الإسنادُ بالفوز أو بالتعيين على مقعدٍ متعثّر: إشعارُه في الجرس من الانتخاب، فهذا بريدٌ وحده.
             'viaElection', coalesce(current_setting('adeeb.via_election', true), '') = 'on',
             -- تهنئةُ المنصب: رمزُ بوستها (٢٠٢٦-١٢-٢٠)
             'congrats', _position_congrats(v_new_id),
             -- الإسنادُ بإهداء العضويّة: خبرُه «مبروك قبولك» (`membership.gifted`) بجرسه وبريده، فهذا يسكت (٢٠٢٦-١٢-١٣).
             'viaGift', coalesce(current_setting('app.gift_gate', true), '') = 'open',
             'from', case when v_vacated is not null then
                       _position_facts(v_vacated->0->>'role_name',
                                       (v_vacated->0->>'committee_id')::integer,
                                       (v_vacated->0->>'department_id')::integer) end,
             -- المقعدُ الجديد أدنى ممّا نُقل منه: يُبلَّغ بصيغةٍ محايدة لا تهنئة (٢٠٢٦-١٠-٢٣).
             'down', coalesce((select max(r.role_level) from jsonb_array_elements(v_vacated) e
                                 join roles r on r.role_name = e->>'role_name'), 0)
                     > coalesce((select r.role_level from roles r where r.role_name = v_role_name), 0)),
      p_actor);
  end if;

  return jsonb_build_object(
    'ok', true,
    'message', case when v_vacated_label is null then 'تمّ الإسناد بنجاح.'
                    else 'تمّ الإسناد — ونُقل من: ' || v_vacated_label || '.' end,
    'user_role_id', v_new_id,
    'replaced_user_id', v_existing_user,
    'vacated', v_vacated
  );
end;
$function$;

create or replace function public.can_manage_tasks_of(p_actor uuid, p_committee integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select p_actor is not null
     and check_user_permission(p_actor, 'manage_tasks')
     and (
       exists (
         select 1 from user_roles ur
         where ur.user_id = p_actor and ur.is_active
           and ur.role_name in ('club_president', 'executive_council_president')
       )
       or (
         p_committee is not null and (
           exists (
             select 1 from user_roles ur
             where ur.user_id = p_actor and ur.is_active
               and ur.committee_id = p_committee
               and ur.role_name in ('committee_leader', 'deputy_committee_leader',
                                    'hr_committee_leader', 'qa_committee_leader',
                                    'exec_committee_leader')
           )
           or exists (
             select 1
             from user_roles ur
             join committees c on c.id = p_committee
             where ur.user_id = p_actor and ur.is_active
               and ur.role_name = 'department_head'
               and ur.department_id = c.department_id
           )
         )
       )
     );
$function$;

create or replace function public.evaluation_admin_electorate(p_target integer)
 RETURNS TABLE(rater_id uuid, full_name text, part text, added_by_correction boolean, removed boolean, supervisor boolean, seat_title text, gender text, executive boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with x as (
    select e.*, t.committee_id as t_committee,
           exists (select 1 from user_roles ur
                   where ur.user_id = e.rater_id and ur.is_active
                     and ur.role_name in ('club_president', 'executive_council_president',
                                          'hr_committee_leader', 'qa_committee_leader',
                                          'exec_committee_leader')) as in_board
    from evaluation_electorate e
    join evaluation_targets t on t.id = e.target_id
    where e.target_id = p_target
  )
  select x.rater_id, p.full_name, x.part, x.added_by_correction, x.removed_at is not null,
         x.part = 'council' and not x.in_board
           and x.t_committee is not null
           and exists (select 1 from committee_supervision cs
                       where cs.supervisor_id = x.rater_id and cs.committee_id = x.t_committee),
         case when x.rater_id is not null then public.position_title_of(x.rater_id) end,
         p.gender,
         x.part = 'council' and not x.in_board
           and exists (select 1 from user_roles ur
                       where ur.user_id = x.rater_id and ur.is_active and ur.role_name = 'exec_admin_member')
  from x
  left join profiles p on p.id = x.rater_id
  order by x.part desc, p.full_name;
$function$;

create or replace function public.exit_decider_roles(p_user uuid)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active
                   and ur.role_name = 'executive_council_president')
      then array['club_president']
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active
                   and ur.role_name in ('hr_committee_leader', 'qa_committee_leader', 'exec_committee_leader'))
      then array['club_president', 'executive_council_president']
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active
                   and ur.role_name = 'qa_admin_member')
      then array['club_president', 'executive_council_president']
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active
                   and ur.role_name = 'exec_admin_member')
      then array['club_president', 'executive_council_president']
    else array['club_president', 'executive_council_president', 'hr_committee_leader']
  end;
$function$;

create or replace function public.get_board_members()
 RETURNS TABLE(id uuid, full_name text, avatar_url text, gender text, role_ar text, unit_name text, twitter_account text, linkedin_account text, public_slug text, is_acting boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with board_roles as (
    select u.role_key, u.ord::int as ord
    from unnest(array[
      'club_president','executive_council_president',
      'hr_committee_leader','qa_committee_leader','exec_committee_leader','department_head',
      'committee_leader','deputy_committee_leader'
    ]) with ordinality as u(role_key, ord)
  ),
  picked as (
    select distinct on (p.id)
      p.id, p.full_name, p.avatar_url, p.gender,
      r.role_name_ar as role_ar,
      coalesce(c.committee_name_ar, d.name_ar) as unit_name,
      b.ord,
      coalesce('c' || ur.committee_id::text, 'u' || p.id::text) as cluster,
      md.twitter_account, md.linkedin_account,
      p.public_slug,
      ur.is_acting
    from profiles p
    join user_roles ur on ur.user_id = p.id and ur.is_active = true
    join roles r       on r.role_name = ur.role_name
    join board_roles b on b.role_key = r.role_name
    left join committees  c on c.id = ur.committee_id
    left join departments d on d.id = ur.department_id
    left join member_details md on md.user_id = p.id
    where p.account_status = 'active'
    order by p.id, b.ord, ur.is_acting, ur.committee_id
  ),
  clustered as (
    select k.*,
      min(k.ord) over (partition by k.cluster) as cluster_ord,
      first_value(k.full_name) over (partition by k.cluster order by k.ord, k.full_name) as cluster_lead
    from picked k
  )
  select c.id, c.full_name, c.avatar_url, c.gender, c.role_ar, c.unit_name,
         c.twitter_account, c.linkedin_account, c.public_slug, c.is_acting
  from clustered c
  order by c.cluster_ord, c.cluster_lead, c.ord, c.full_name;
$function$;

create or replace function public.get_user_primary_role(p_user uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.role_name
  from user_roles ur join roles r on r.role_name = ur.role_name
  where ur.user_id = p_user and ur.is_active = true
  order by ur.is_acting, case r.role_name
    when 'club_president' then 1
    when 'executive_council_president' then 2 when 'hr_committee_leader' then 3
    when 'qa_committee_leader' then 4 when 'exec_committee_leader' then 5
    when 'department_head' then 6
    when 'hr_admin_member' then 7 when 'qa_admin_member' then 8
    when 'exec_admin_member' then 9
    when 'committee_leader' then 10 when 'deputy_committee_leader' then 11
    when 'committee_member' then 12
    else 99 end
  limit 1;
$function$;

create or replace function public.get_public_structure()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with serving as (
    select p.id, p.full_name, p.avatar_url, p.gender, p.account_status, p.public_slug
    from profiles p
    where p.account_status = 'active' and p.joined_date is not null
  ),
  ur as (
    select u.user_id, u.role_name, u.committee_id, u.department_id, u.is_acting
    from user_roles u
    join serving s on s.id = u.user_id
    where u.is_active = true and u.role_name <> 'adeeb_admin'
  )
  select jsonb_build_object(
    'councils', coalesce((select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name_ar', c.name_ar, 'head_role_name', c.head_role_name, 'description', c.description)) from councils c), '[]'::jsonb),
    'departments', coalesce((select jsonb_agg(jsonb_build_object(
        'id', d.id, 'name_ar', d.name_ar, 'display_order', d.display_order, 'description', d.description, 'icon', d.icon)) from departments d where d.is_active), '[]'::jsonb),
    'committees', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'committee_name_ar', m.committee_name_ar, 'department_id', m.department_id, 'council_id', m.council_id,
        'leader_role_name', m.leader_role_name, 'fallback_leader_role_name', m.fallback_leader_role_name, 'member_role_name', m.member_role_name, 'description', m.description, 'icon', m.icon)) from committees m where m.is_active), '[]'::jsonb),
    'roles', coalesce((select jsonb_agg(jsonb_build_object(
        'id', r.id, 'role_name', r.role_name, 'role_name_ar', r.role_name_ar, 'council_type', r.council_type,
        'is_elected', r.is_elected, 'membership_kind', r.membership_kind, 'vote_weight', r.vote_weight,
        'holder_uniqueness', r.holder_uniqueness, 'home_committee_id', r.home_committee_id,
        'prerequisite_role_name', r.prerequisite_role_name, 'requires_membership', r.requires_membership)) from roles r), '[]'::jsonb),
    'user_roles', coalesce((select jsonb_agg(to_jsonb(ur)) from ur), '[]'::jsonb),
    'profiles', coalesce((select jsonb_agg(to_jsonb(s)) from serving s), '[]'::jsonb),
    'supervision', coalesce((select jsonb_agg(jsonb_build_object(
        'committee_id', cs.committee_id, 'unit_id', cs.unit_id, 'supervisor_id', cs.supervisor_id))
      from committee_supervision cs join serving s on s.id = cs.supervisor_id), '[]'::jsonb)
  );
$function$;
