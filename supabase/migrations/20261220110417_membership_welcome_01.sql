-- «مبروك قبولك» (محمد ٢٠٢٦-١٢-١٠ / ١٢-١٣، طلبُ الموارد البشريّة)
-- إهداءُ العضويّة لمتطوّعٍ يصنع له صفحةَ تهنئةٍ برمزٍ سرّيّ (`/welcome/<رمز>`): بوستٌ باسمه ولجنته وبالونات، وبابٌ إلى بوّابته
-- (فيأخذه إلى «أكمل سجلّك» إن لم يُكمله). ويصله خبرُها في الجرس وشاشة القفل والبريد (`membership.gifted`)، ويسكت عنه خبرُ
-- إسناد مقعده في اللجنة (`position.assigned` بـ`viaGift`) فلا يصله مرّتين. والرمزُ يبقى، فيعود إليه من أهدى متى شاء.
-- طُبّق بكلمة محمد (٢٠٢٦-١٢-٢٠).

-- ١) الصفحات: صفٌّ لكلّ إهداء. الاسمُ والجنسُ يُقرآن من الحساب ساعةَ الفتح (فيتبعان تصحيحَه)، واللجنةُ تُحفظ باسمها يومَ الإهداء.
create table if not exists public.membership_welcomes (
  token          text primary key default replace(gen_random_uuid()::text, '-', ''),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  committee_id   integer references public.committees(id) on delete set null,
  committee_name text not null,
  granted_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index if not exists membership_welcomes_user_idx on public.membership_welcomes (user_id);
-- يقرؤها الخادمُ بمفتاح الخدمة وحده (الصفحةُ العلنيّة برمزها، ونافذةُ العودة لأهل الإهداء): لا سياسةَ لأحد
alter table public.membership_welcomes enable row level security;
revoke all on table public.membership_welcomes from anon, authenticated;

-- ٢) الإسناد يقول إنّه بإهداء: بابُ الإهداء (`app.gift_gate`) مفتوحٌ ساعتَها، فيُضاف `viaGift` إلى حقائق الإشعار.
--    يُعدَّل التعريفُ الحيّ في موضعٍ واحد بدل نسخ الدالّة كلِّها (١٦ ألف حرف)، ويرفض إن لم يجد موضعه.
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public.assign_position(uuid,uuid,text,integer,integer,boolean,text,boolean)'::regprocedure);
  if position('viaGift' in d) = 0 then
    d := replace(d,
      $a$'viaElection', coalesce(current_setting('adeeb.via_election', true), '') = 'on',$a$,
      $b$'viaElection', coalesce(current_setting('adeeb.via_election', true), '') = 'on',
             -- الإسنادُ بإهداء العضويّة: خبرُه «مبروك قبولك» (`membership.gifted`) بجرسه وبريده، فهذا يسكت (٢٠٢٦-١٢-١٣).
             'viaGift', coalesce(current_setting('app.gift_gate', true), '') = 'open',$b$);
    if position('viaGift' in d) = 0 then
      raise exception 'assign_position: لم يُعثر على موضع viaElection';
    end if;
    execute d;
  end if;
end
$mig$;

-- ٣) الإهداء يصنع الصفحةَ ويُطلق خبرَها، ويردّ رمزَها لنافذة «تواصل / نسخ الرابط».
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
  v_token text;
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
    -- والعضويّةُ السابقةُ تُحفظ في السجلّ أدناه
    perform set_config('app.membership_gate', 'open', true);
    update profiles
    set account_status = 'active', termination_reason = null, joined_date = v_today, updated_at = now()
    where id = p_user;
    perform set_config('app.membership_gate', '', true);

    -- سجلُّ التفاصيل جُمّد على اسم يوم الخروج، فيلحق اسمَه الحاليّ
    update member_details md
    set full_name_triple = p.full_name, updated_at = now()
    from profiles p
    where p.id = p_user and md.user_id = p_user
      and coalesce(btrim(p.full_name), '') <> ''
      and md.full_name_triple is distinct from p.full_name;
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

  -- «مبروك قبولك»: صفحتُه برمزها، وخبرُه لصاحبه (الجرس وشاشة القفل والبريد)
  insert into membership_welcomes (user_id, committee_id, committee_name, granted_by)
  values (p_user, p_committee_id, v_committee, v_actor)
  returning token into v_token;
  perform notify_event('membership.gifted',
    jsonb_build_object('userId', p_user, 'committee', v_committee, 'token', v_token),
    v_actor);

  return jsonb_build_object('ok', true, 'message',
    format('صار عضوًا في %s، وانتهى تطوّعُه.', v_committee),
    'welcome', jsonb_build_object('token', v_token));
end;
$function$;
