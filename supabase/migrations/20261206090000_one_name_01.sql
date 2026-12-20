-- ════════════════════════════════════════════════════════════════════════
-- اسمٌ واحد (قرارُ محمد ٢٠٢٦-١٢-٠٦): الاسمُ الكاملُ في مكانٍ واحد، `profiles.full_name`، وكلُّ من يحتاجه يقرؤه منه.
--
-- كان محفوظًا مرّتين: `profiles.full_name` (الحساب) و`member_details.full_name_triple` (سجلّ العضويّة)،
-- ومعهما نسخةٌ ثالثة في `auth.users.raw_user_meta_data->>'full_name'`. ومنذ `20260507_full_name_sync.sql`
-- يزامنها مشغّلان **عند التغيير فقط**، فما اختلف قبلهما بقي مختلفًا (خمسةُ صفوفٍ منذ أبريل)، وما عُلّق
-- منها لعضويّةٍ منتهية لم يلحق أبدًا. والمزامنةُ لا تُصلَح بمزامنةٍ أدقّ: نسختان تنحرفان يومًا ما.
-- فالحلُّ الجذريّ أن تبقى نسخةٌ واحدة:
--   ١) ما في السجلّ ولا شيءَ في الحساب يُنقل إلى الحساب (احتياطٌ: لم يوجد صفٌّ كهذا يوم كُتب الترحيل).
--   ٢) المشغّلان ودالّتاهما يُحذفان.
--   ٣) النسخةُ الثالثة في `auth.users` تُملأ من الحساب وحده باتّجاهٍ واحد، ولا يقرؤها شيءٌ للعرض.
--   ٤) الدوالُّ الأربع التي كانت تفضّل اسمَ السجلّ تقرأ اسمَ الحساب.
--   ٥) يُسقط العمود، فتسقط معه قيدُه العربيّ، ولا يبقى مكانٌ ثانٍ يُكتب فيه الاسم.
-- والخمسةُ المختلفون يُوحَّدون على اسم الحساب بمجرّد إسقاط العمود (الحسابُ هو المصدر؛ تأكّد محمد منها).
-- وكلُّ خطوةٍ تمرّ مرّتين بلا خطأ (`if exists`، و`create or replace`).
-- ════════════════════════════════════════════════════════════════════════

-- ١) لا يضيع اسمٌ: ما في السجلّ وحسابُه بلا اسمٍ يُنقل إلى الحساب قبل الحذف.
--    (`profiles.full_name` ليس فارغًا في أيّ صفٍّ اليوم — القيدُ NOT NULL والعربيّ يحرسانه — فهذا احتياط
--    لا تصحيح.) والنصُّ ديناميكيٌّ لأنّ العمود قد سقط في المرّة الثانية.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'member_details' and column_name = 'full_name_triple') then
    execute $q$
      update public.profiles p
      set full_name = btrim(md.full_name_triple), updated_at = now()
      from public.member_details md
      where md.user_id = p.id
        and coalesce(btrim(p.full_name), '') = ''
        and coalesce(btrim(md.full_name_triple), '') <> ''
    $q$;
  end if;
end $$;

-- ٢) المشغّلان ودالّتاهما: لا نسخةَ تُزامَن بعد اليوم
drop trigger if exists trg_sync_full_name_from_member_details on public.member_details;
drop trigger if exists trg_sync_full_name_from_profiles on public.profiles;
drop function if exists public.sync_full_name_from_member_details();
drop function if exists public.sync_full_name_from_profiles();

-- ٣) النسخةُ الثالثة (`auth.users` metadata): لا يقرؤها كودُ الموقع ولا دالّةٌ للعرض. قارئُها الوحيد
--    `hook_send_email` احتياطًا لمن لا صفَّ له في `profiles` (يقرأ `profiles.full_name` أوّلًا). فتبقى
--    مرآةً يملؤها الحسابُ وحده، باتّجاهٍ واحد: لا شيءَ يكتب منها إلى الحساب. (ودخولُ Google/Apple قد يكتب
--    فيها اسمَ المزوّد؛ فلا تُعامَل مصدرًا لشيء.)
create or replace function public.sync_auth_name_from_profile()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  if coalesce(btrim(new.full_name), '') = '' then
    return null;
  end if;

  update auth.users
  set raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'::jsonb), '{full_name}', to_jsonb(new.full_name))
  where id = new.id
    and (raw_user_meta_data->>'full_name') is distinct from new.full_name;

  return null;
end;
$function$;
-- دالّةُ مشغّلٍ لا تُستدعى من الخارج: لا منحَ لأحد (CLAUDE.md §2 «New functions are born closed»)
revoke all on function public.sync_auth_name_from_profile() from public, anon, authenticated;

drop trigger if exists trg_sync_auth_name_from_profile on public.profiles;
create trigger trg_sync_auth_name_from_profile
  after insert or update of full_name on public.profiles
  for each row execute function public.sync_auth_name_from_profile();

-- والمرآةُ تُسوّى اليوم مرّةً واحدة (خمسةٌ وثلاثون حسابًا اختلفت فيها عن الحساب)
update auth.users u
set raw_user_meta_data = jsonb_set(coalesce(u.raw_user_meta_data, '{}'::jsonb), '{full_name}', to_jsonb(p.full_name))
from public.profiles p
where p.id = u.id
  and coalesce(btrim(p.full_name), '') <> ''
  and (u.raw_user_meta_data->>'full_name') is distinct from p.full_name;

-- ٤) القرّاء الأربعة: منسوخةٌ من تعريفاتها الحيّة (pg_get_functiondef، ٢٠٢٦-١٢-٠٦) والتغييرُ قراءةُ الاسم وحدها.
--    `create or replace` يحفظ المنحَ والمالكَ كما هي.

-- ٤أ) أهدافُ شهادة الخبرة: «الاسمُ المقترح» هو اسمُ الحساب (كان اسمَ السجلّ إن وُجد)، فلا حاجةَ إلى ربط السجلّ
create or replace function public.certificate_targets(p_actor uuid)
 returns table(user_id uuid, name text, suggested_name text, avatar text, gender text, phone text, account_status text, position_title text, joined_date date, issued_count integer)
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select
    p.id,
    p.full_name,
    btrim(p.full_name),
    p.avatar_url,
    p.gender,
    p.phone,
    p.account_status,
    position_title_of(p.id),
    p.joined_date,
    (select count(*)::int from experience_certificates c where c.user_id = p.id and c.status = 'valid')
  from profiles p
  where can_issue_certificate(p_actor, p.id)
  order by p.full_name;
$function$;

-- ٤ب) الصفحةُ العلنيّة: الاسمُ من الحساب (والسجلُّ باقٍ للدراسة والحسابات)
create or replace function public.get_public_profile(p_slug text)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with who as (
    select p.*,
           exists (select 1 from public.user_roles ur where ur.user_id = p.id and ur.is_active) as has_role
    from public.profiles p
    where p.public_slug = p_slug
  )
  select jsonb_build_object(
    'slug',       p.public_slug,
    'standing',   case when p.has_role then 'member' else 'volunteer' end,
    'name',       p.full_name,
    'avatar',     nullif(btrim(coalesce(p.avatar_url, '')), ''),
    'gender',     p.gender,
    'bio',        nullif(btrim(coalesce(p.bio, '')), ''),
    'joinedDate', p.joined_date,
    'volunteer',  case when not p.has_role then (
      select jsonb_build_object(
        'since',  coalesce(v.returned_at, v.applied_at)::date,
        'joined', (select count(*) from public.volunteer_applications a where a.user_id = p.id and a.attendance = 'attended'),
        'hours',  (select coalesce(sum(c.hours), 0) from public.participation_certificates c where c.user_id = p.id and c.status = 'active')
      )
      from public.volunteers v where v.user_id = p.id
    ) end,
    'positions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'roleAr',   r.role_name_ar,
               'unitName', coalesce(c.committee_name_ar, d.name_ar),
               'since',    ur.assigned_at,
               'acting',   ur.is_acting,
               'until',    ur.acting_until
             ) order by ur.is_acting, (r.holder_uniqueness = 'multi'), ur.assigned_at)
      from public.user_roles ur
      join public.roles r             on r.role_name = ur.role_name
      left join public.committees c   on c.id = ur.committee_id
      left join public.departments d  on d.id = ur.department_id
      where ur.user_id = p.id and ur.is_active
    ), '[]'::jsonb),
    'badges', coalesce((
      select jsonb_agg(x order by (x->>'earnedAt') is null, (x->>'sortOrder')::int)
      from (
        select jsonb_build_object(
                 'key', b.badge_key, 'name', b.name_ar, 'how', b.description_ar,
                 'icon', b.icon, 'sortOrder', b.sort_order,
                 'earnedAt', mb.earned_at, 'evidence', mb.evidence,
                 'current', case
                              when mb.id is not null then null
                              when b.rule_key = 'events_attended' then
                                (select count(*) from public.activity_reservations ar
                                 where ar.user_id = p.id and ar.attendance_status = 'attended')
                              when b.rule_key = 'tenure_days' and p.joined_date is not null then
                                (current_date - p.joined_date)
                            end,
                 'threshold', case when mb.id is null then b.threshold end
               ) as x
        from public.badges b
        left join public.member_badges mb on mb.badge_id = b.id and mb.user_id = p.id
        where b.is_active
          and (mb.id is not null or (b.show_locked and (p.has_role or b.rule_key is distinct from 'tenure_days')))
      ) s
    ), '[]'::jsonb),
    'college', nullif(btrim(coalesce(md.college, '')), ''),
    'major',   nullif(btrim(coalesce(md.major, '')), ''),
    'degree',  nullif(btrim(coalesce(md.academic_degree, '')), ''),
    'links', jsonb_strip_nulls(jsonb_build_object(
      'twitter',   nullif(btrim(coalesce(md.twitter_account, '')), ''),
      'instagram', nullif(btrim(coalesce(md.instagram_account, '')), ''),
      'tiktok',    nullif(btrim(coalesce(md.tiktok_account, '')), ''),
      'linkedin',  nullif(btrim(coalesce(md.linkedin_account, '')), '')
    ))
  )
  from who p
  left join public.member_details md on md.user_id = p.id
  where p.account_status = 'active'
    and p.deleted_at is null
    and p.deletion_requested_at is null
    and p.full_name is not null
    and (p.has_role or public.is_active_volunteer(p.id));
$function$;

-- ٤ج) إهداءُ العضويّة: كان العائدُ يُلحق اسمَ سجلّه المجمَّد يومَ خروجه باسم حسابه. لا نسخةَ تُلحق بعد اليوم،
--     فسقطت تلك الخطوةُ وبقي كلُّ ما سواها كما هو
create or replace function public.grant_membership_to_volunteer(p_user uuid, p_committee_id integer)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  v_actor uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Riyadh')::date;
  v_role  text;
  v_committee text;
  v_assign jsonb;
  v_prev  profiles%rowtype;
  v_returning boolean;
begin
  if v_actor is null or not check_user_permission(v_actor, 'manage_membership_applications') then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'صلاحيتك لا تبلغ منحَ العضويّة.');
  end if;
  if not exists (select 1 from volunteers where user_id = p_user and status = 'active') then
    return jsonb_build_object('ok', false, 'code', 'NOT_VOLUNTEER', 'message', 'العضويّةُ تُهدى لمتطوّعٍ نشط.');
  end if;
  if is_adeeb_member(p_user) then
    return jsonb_build_object('ok', false, 'code', 'ALREADY_MEMBER', 'message', 'هو عضوٌ أصلًا.');
  end if;

  select member_role_name, committee_name_ar into v_role, v_committee
  from committees where id = p_committee_id and is_active;
  if v_role is null then
    return jsonb_build_object('ok', false, 'code', 'NO_COMMITTEE', 'message', 'لا لجنةَ نشطةً بهذا المعرّف.');
  end if;

  select * into v_prev from profiles where id = p_user;
  v_returning := v_prev.account_status = 'suspended';

  -- الإسنادُ أوّلًا: لو ردّته سلطةُ الهيكلة لم يُكتب شيءٌ بعدُ.
  -- قدرةُ الإهداء هي سلطةُ هذا الإسناد وحدَه، فيُفتح لها بابٌ محلّيّ ثمّ يُغلق (20261107140000).
  perform set_config('app.gift_gate', 'open', true);
  v_assign := assign_position(v_actor, p_user, v_role, p_committee_id, null, false,
                              'إهداءُ عضويّةٍ لمتطوّع');
  perform set_config('app.gift_gate', '', true);
  if not coalesce((v_assign->>'ok')::boolean, false) then
    return v_assign;
  end if;

  if v_returning then
    -- عضوٌ سابقٌ يعود: الحالُ والتاريخُ في كتابةٍ واحدة (حارسُ المنتهية يردّ تعديلَ التاريخ وحده)،
    -- والعضويّةُ السابقةُ تُحفظ في السجلّ أدناه. (والاسمُ لا يُلحق بشيء: مكانُه الحسابُ وحده، ٢٠٢٦-١٢-٠٦)
    perform set_config('app.membership_gate', 'open', true);
    update profiles
    set account_status = 'active', termination_reason = null, joined_date = v_today, updated_at = now()
    where id = p_user;
    perform set_config('app.membership_gate', '', true);
  else
    update profiles set joined_date = coalesce(joined_date, v_today) where id = p_user;
  end if;

  update volunteers
  set status = 'former', ended_at = now(), ended_by = v_actor, end_reason = 'نال العضويّة'
  where user_id = p_user;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (v_actor, 'grant_membership', 'profile', p_user::text,
          jsonb_build_object('committee_id', p_committee_id, 'role', v_role, 'joined_date', v_today)
          || case when v_returning then jsonb_build_object(
               'returning', true,
               'previous_joined_date', v_prev.joined_date,
               'previous_terminated_at', v_prev.terminated_at,
               'previous_termination_reason', v_prev.termination_reason)
             else '{}'::jsonb end);

  return jsonb_build_object('ok', true, 'message',
    format('صار عضوًا في %s، وانتهى تطوّعُه.', v_committee));
end;
$function$;

-- ٤د) إصدارُ شهادة الخبرة: ما كتبه المُصدِرُ في النافذة، وإلّا اسمُ الحساب (كان اسمُ السجلّ بينهما)
create or replace function public.issue_certificate(p_actor uuid, p_user uuid, p_name text default null::text, p_position text default null::text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_today    date := (now() at time zone 'Asia/Riyadh')::date;
  v_joined   date;
  v_name     text;
  v_title    text;
  v_role     text;
  v_committee integer;
  v_serial   text;
  v_id       uuid;
begin
  select p.joined_date,
         coalesce(nullif(btrim(coalesce(p_name, '')), ''),
                  btrim(p.full_name))
  into v_joined, v_name
  from profiles p
  where p.id = p_user;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'لا وجود لهذا العضو.');
  end if;

  if not can_issue_certificate(p_actor, p_user) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN',
      'message', 'صلاحيتك لا تبلغ إصدار شهادةٍ لهذا العضو.');
  end if;

  if v_joined is null then
    return jsonb_build_object('ok', false, 'code', 'NO_JOIN_DATE',
      'message', 'لا تاريخَ انضمامٍ مسجَّلٌ لهذا العضو — سجّله أوّلًا فالشهادة تبدأ منه.');
  end if;

  v_title := coalesce(nullif(btrim(coalesce(p_position, '')), ''), position_title_of(p_user));
  if v_title is null or v_title = '' then
    return jsonb_build_object('ok', false, 'code', 'NO_POSITION',
      'message', 'لا منصبَ مسجَّلٌ لهذا العضو — اكتب المسمّى في النافذة.');
  end if;

  if v_name is null or char_length(v_name) < 3 then
    return jsonb_build_object('ok', false, 'code', 'NO_NAME', 'message', 'اسمُ العضو ناقص.');
  end if;

  select ur.role_name, ur.committee_id into v_role, v_committee
  from user_roles ur
  where ur.user_id = p_user
  order by ur.is_active desc, ur.is_acting, ur.assigned_at desc
  limit 1;

  v_serial := 'ADEEB-EXP-' || extract(year from v_today)::text || '-'
              || lpad(nextval('experience_certificate_serial_seq')::text, 4, '0') || '-'
              || upper(encode(gen_random_bytes(3), 'hex'));

  insert into experience_certificates
    (user_id, issued_by, serial, holder_name, position_title, period_from, period_to, role_at_issue, committee_id)
  values
    (p_user, p_actor, v_serial, v_name, v_title, v_joined, v_today, v_role, v_committee)
  returning id into v_id;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (p_actor, 'issue_certificate', 'profile', p_user::text,
          jsonb_build_object('certificate_id', v_id, 'serial', v_serial,
                             'position', v_title, 'from', v_joined, 'to', v_today));

  return jsonb_build_object(
    'ok', true, 'id', v_id, 'serial', v_serial,
    'holder_name', v_name, 'position_title', v_title,
    'period_from', v_joined, 'period_to', v_today,
    'message', format('صدرت الشهادة برقم %s.', v_serial)
  );
end;
$function$;

-- ٥) العمودُ يسقط بعد أن لم يبقَ من يقرؤه (ويسقط معه `member_details_full_name_triple_arabic_check`)
alter table public.member_details drop column if exists full_name_triple;
