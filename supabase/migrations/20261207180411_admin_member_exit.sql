-- ══ خروجُ أعضاء الإدارات (محمد ٢٠٢٦-١٢-٠٧) ═══════════════════════════════════════════════════════════
-- **ما كُسر:** قائدةُ الموارد البشريّة حاولت مرّاتٍ إخراجَ مشرفةٍ من إدارتها فرُفض كلَّ مرّةٍ بـ«هذا مقعدُه الوحيد».
-- **السبب:** `_return_to_member_seat` تسأل أوّلًا «أهذا مقعدُ العضو في وحدته؟» فإن كان، افترضت ألّا مكانَ أدنى منه ولم تبحث.
-- ومقعدُ «مشرف الموارد البشريّة» هو `member_role_name` لإدارة الموارد، كما «عضو لجنة» للّجنة، فعوملت المشرفةُ معاملةَ
-- عضوٍ يُطرد من لجنته، ولم يُبحث عن لجنتها السابقة (التصميم)، ثمّ رفضت `revoke_position` الإزالةَ كلَّها (`SOLE_SEAT`).
-- **الإصلاح:** مقاعدُ الإدارات الثلاث (المجلس الإداريّ) مناصبُ يُرجَع منها: صاحبُها يعود عضوًا في آخر لجنةٍ تنفيذيّةٍ كان فيها،
-- كالقائد. ومن لا لجنةَ سابقةَ له (يضمّه قائدُ إدارته مباشرة) يختار المُخرِجُ لجنتَه بدل أن تُرفض الإزالة (`p_to`).
-- ونافذةُ الإزالة تسأل قبل التأكيد أين سيرجع (`removal_destination`). وما سوى مقاعد الإدارات كما كان حرفًا بحرف.

-- ── أين يرجع من يُزال منصبُه (موضعٌ واحد يقرؤه الإرجاعُ والسؤالُ قبل التأكيد) ──────────────────────────────
create or replace function public._member_seat_after(p_user uuid, p_role_name text, p_committee integer)
returns integer
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_admin boolean;
  v_back  integer;
begin
  -- مقعدُ العضو في إدارةٍ من المجلس الإداريّ منصبٌ لا «عضويّةُ لجنة»: صاحبُه يرجع إلى لجنته التنفيذيّة السابقة
  select (c.council_id = 'administrative' and c.member_role_name = p_role_name) into v_admin
  from committees c where c.id = p_committee;
  v_admin := coalesce(v_admin, false);

  if not v_admin then
    -- مقعدُ عضوٍ في لجنة: لا أدنى منه (كما كان)
    if exists (select 1 from committees c where c.id = p_committee and c.member_role_name = p_role_name) then
      return null;
    end if;
    -- منصبٌ في وحدةٍ نشطة: يرجع عضوًا فيها (كما كان)
    select c.id into v_back from committees c
    where c.id = p_committee and c.is_active and c.member_role_name is not null;
    if v_back is not null then return v_back; end if;
  end if;

  -- آخرُ مقعدِ عضوٍ أُطفئ لصاحبه. ولعضو الإدارة لجنةٌ تنفيذيّةٌ وحدها: فمقعدُه الإداريُّ المُطفأ للتوّ مقعدُ عضوٍ في
  -- وحدته أيضًا، ولولا القيدُ لأُعيد إليه نفسِه
  select ur.committee_id into v_back
  from user_roles ur
  join committees c on c.id = ur.committee_id
  where ur.user_id = p_user and not ur.is_active and not ur.is_acting and ur.frozen_by is null
    and c.is_active and ur.role_name = c.member_role_name
    and (not v_admin or c.council_id = 'executive')
  order by ur.assigned_at desc nulls last
  limit 1;

  return v_back;
end;
$$;
-- مساعدةٌ داخليّة: لا يناديها إلّا ما يجري بمفتاح الخدمة
revoke execute on function public._member_seat_after(uuid, text, integer) from public, anon, authenticated;
grant execute on function public._member_seat_after(uuid, text, integer) to service_role;

-- ── الإرجاعُ عضوًا: التوقيعُ نفسُه (تناديه `_evaluation_remove` أيضًا)، والوجهةُ من الموضع الواحد أعلاه ──────────────
create or replace function public._return_to_member_seat(p_user uuid, p_role_name text, p_committee integer, p_actor uuid, p_note text, p_to integer default null::integer)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_back integer;
  v_seat text;
  v_row  integer;
begin
  if p_to is not null then
    select c.id, c.member_role_name into v_back, v_seat
    from committees c
    where c.id = p_to and c.is_active and c.council_id = 'executive';
  else
    v_back := public._member_seat_after(p_user, p_role_name, p_committee);
    if v_back is not null then
      select c.member_role_name into v_seat from committees c where c.id = v_back;
    end if;
  end if;

  if v_back is null or v_seat is null then
    return null;
  end if;

  select id into v_row from user_roles
  where user_id = p_user and role_name = v_seat and committee_id = v_back and not is_acting
  limit 1;

  if v_row is not null then
    update user_roles set is_active = true, assigned_by = p_actor, assigned_at = now(), notes = p_note
    where id = v_row;
  else
    insert into user_roles (user_id, role_name, committee_id, department_id, is_active, assigned_by, notes)
    values (p_user, v_seat, v_back, null, true, p_actor, p_note);
  end if;

  return v_back;
end;
$$;
revoke execute on function public._return_to_member_seat(uuid, text, integer, uuid, text, integer) from public, anon, authenticated;
grant execute on function public._return_to_member_seat(uuid, text, integer, uuid, text, integer) to service_role;

-- ── السؤالُ قبل التأكيد: أين سيرجع، أم يُختار له؟ ───────────────────────────────────────────────────────
-- بمفتاح الخدمة وحده (لا منحَ لأحد): المنفّذُ من الجلسة في الخادم، كأخيها `revoke_position`
create or replace function public.removal_destination(p_actor uuid, p_user uuid, p_role_name text, p_committee integer default null::integer)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_admin boolean;
  v_back  integer;
  v_name  text;
  v_live  boolean;
  v_other boolean;
begin
  select (c.council_id = 'administrative' and c.member_role_name = p_role_name) into v_admin
  from committees c where c.id = p_committee;
  v_admin := coalesce(v_admin, false);

  v_back := public._member_seat_after(p_user, p_role_name, p_committee);
  select committee_name_ar into v_name from committees where id = v_back;

  select (p.joined_date is not null and p.account_status = 'active') into v_live from profiles p where p.id = p_user;
  select exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active and not ur.is_acting
                   and not (ur.role_name = p_role_name and ur.committee_id is not distinct from p_committee))
    into v_other;

  return jsonb_build_object(
    'back_id', v_back,
    'back_name', v_name,
    -- يُختار له حين يكون عضوَ إدارةٍ بلا لجنةٍ سابقة وهذا مقعدُه الوحيد، وإلّا فلا اختيار
    'needs_pick', v_admin and v_back is null and coalesce(v_live, false) and not v_other,
    -- لجانُ الإرجاع لعضو الإدارة دائمًا: يختار منها من لا سابقةَ له، ويغيّر بها من له سابقة («غيّر اللجنة»، محمد ٢٠٢٦-١٢-٠٧)
    'options', case when v_admin then coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.committee_name_ar) order by c.committee_name_ar)
      from committees c
      where c.is_active and c.council_id = 'executive' and c.member_role_name is not null
        and public.can_assign_role(p_actor, c.member_role_name, c.id)
    ), '[]'::jsonb) else '[]'::jsonb end
  );
end;
$$;
revoke execute on function public.removal_destination(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.removal_destination(uuid, uuid, text, integer) to service_role;

-- ── الإزالة: يُضاف `p_to` (اللجنةُ التي يرجع إليها عضوُ الإدارة إن لم تكن له سابقة)، والرسائلُ بجنس صاحبها ──────────
drop function if exists public.revoke_position(uuid, uuid, text, integer, boolean);
create or replace function public.revoke_position(p_actor uuid, p_user uuid, p_role_name text, p_committee integer default null::integer, p_on_request boolean default null::boolean, p_to integer default null::integer)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_removed integer;
  v_back    integer;
  v_seat    text;
  v_name    text;
  v_live    boolean;
  v_dept    integer;
  v_admin   boolean;
  v_she     boolean;
  v_to_seat text;
begin
  perform public._note_move_cause(p_user, p_on_request);  -- إقرار المنفّذ (المادة 17)
  -- المنصبان الرئيسان ثابتان: رئيس أدِيب، والرئيس التنفيذيّ مثله (قرار محمد 2026-10-10).
  if p_role_name in ('club_president', 'executive_council_president') then
    return jsonb_build_object('ok', false, 'code', 'PROTECTED', 'message',
      case p_role_name when 'club_president' then 'لا يمكن إزالة رئيس أدِيب من هنا.'
                       else 'لا يمكن إزالة الرئيس التنفيذي من هنا.' end);
  end if;

  -- عزلُ قائد الإدارة لا يكون إلّا بيد رئيس أدِيب (قرار محمد 20261010).
  if exists (select 1 from roles r where r.role_name = p_role_name and r.removal_needs_club_president)
     and not is_club_president(p_actor) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_CLUB_PRESIDENT',
      'message', 'لا يعزل قائدَ الإدارة إلّا رئيسُ أدِيب.');
  end if;

  if not can_assign_role(p_actor, p_role_name, p_committee) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN',
      'message', 'صلاحيتك لا تبلغ هذا المنصب.');
  end if;

  select (p.joined_date is not null and p.account_status = 'active'), coalesce(p.gender = 'female', false)
    into v_live, v_she
  from profiles p where p.id = p_user;
  v_she := coalesce(v_she, false);

  select (c.council_id = 'administrative' and c.member_role_name = p_role_name) into v_admin
  from committees c where c.id = p_committee;
  v_admin := coalesce(v_admin, false);

  -- اللجنةُ المختارة (`p_to`): لعضو الإدارة وحده، لجنةٌ تنفيذيّةٌ نشطة، ويبلغ المُخرِجُ تعيينَ عضوٍ فيها، فالإرجاعُ إليها تعيين
  if p_to is not null then
    select c.member_role_name into v_to_seat from committees c
    where c.id = p_to and c.is_active and c.council_id = 'executive' and c.member_role_name is not null;
    if not v_admin or v_to_seat is null then
      return jsonb_build_object('ok', false, 'code', 'BAD_DESTINATION', 'message', 'هذه اللجنة لا يُرجَع إليها.');
    end if;
    if not can_assign_role(p_actor, v_to_seat, p_to) then
      return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'صلاحيتك لا تبلغ التعيين في هذه اللجنة.');
    end if;
  end if;

  -- المجمَّد لا يُنزع حتّى ينتهي تكليف صاحبه، والتكليف يُنهى من بابه (2026-10-10).
  if exists (select 1 from user_roles where user_id = p_user and role_name = p_role_name
               and frozen_by is not null and committee_id is not distinct from p_committee) then
    return jsonb_build_object('ok', false, 'code', 'FROZEN',
      'message', case when v_she then 'منصبها هذا مجمَّدٌ بتكليف: أنهِ التكليف أوّلًا.' else 'منصبه هذا مجمَّدٌ بتكليف: أنهِ التكليف أوّلًا.' end);
  end if;
  if exists (select 1 from user_roles where user_id = p_user and role_name = p_role_name
               and is_active and is_acting and committee_id is not distinct from p_committee)
     and not exists (select 1 from user_roles where user_id = p_user and role_name = p_role_name
               and is_active and not is_acting and committee_id is not distinct from p_committee) then
    return jsonb_build_object('ok', false, 'code', 'ACTING',
      'message', 'هذا تكليف، ويُنهى من باب التكليف.');
  end if;

  -- عضوُ الإدارة بلا لجنةٍ سابقة وهذا مقعدُه الوحيد: تُختار له لجنةٌ قبل الإزالة، لا تُرفض الإزالة (النافذةُ تسأل)
  if v_admin and p_to is null and coalesce(v_live, false)
     and public._member_seat_after(p_user, p_role_name, p_committee) is null
     and not exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active and not ur.is_acting
                       and not (ur.role_name = p_role_name and ur.committee_id is not distinct from p_committee)) then
    return jsonb_build_object('ok', false, 'code', 'NEEDS_DESTINATION', 'message',
      case when v_she then 'لم تكن عضوة في لجنة قبل هذا المنصب، فاختر اللجنة التي ترجع إليها.'
           else 'لم يكن عضوًا في لجنة قبل هذا المنصب، فاختر اللجنة التي يرجع إليها.' end);
  end if;

  -- قسمُ المقعد يُحفظ قبل إطفائه: «منسّق القسم» لا لجنةَ له، فاسمُ وحدته من قسمه (للإشعار).
  select ur.department_id into v_dept from user_roles ur
  where ur.user_id = p_user and ur.role_name = p_role_name and ur.is_active and not ur.is_acting
    and ur.committee_id is not distinct from p_committee
  limit 1;

  update user_roles
  set is_active = false
  where user_id = p_user and role_name = p_role_name and is_active and not is_acting
    and committee_id is not distinct from p_committee;
  get diagnostics v_removed = row_count;

  if v_removed = 0 then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'لا تعيين نشطًا بهذه الصفة.');
  end if;

  -- العودةُ عضوًا: منطقُها في `_return_to_member_seat` (٢٠٢٦-١٠-٢٠)، يناديها هذا البابُ وتنفيذُ تقييم القيادات معًا
  v_back := _return_to_member_seat(p_user, p_role_name, p_committee, p_actor,
    case when v_she then 'عادت عضوة بعد نزع منصبها.' else 'عاد عضوًا بعد نزع منصبه.' end,
    case when v_admin then p_to else null end);
  if v_back is not null then
    select c.member_role_name, c.committee_name_ar into v_seat, v_name from committees c where c.id = v_back;

    -- إشعارُ الإزالة (٢٠٢٦-١٠-١٧)، ومعه المقعدُ الذي عاد إليه.
    perform notify_event('position.removed',
      _position_facts(p_role_name, p_committee, v_dept)
        || jsonb_build_object('userId', p_user, 'how', 'removed',
                              'back', _position_facts(v_seat, v_back, null)),
      p_actor);
    return jsonb_build_object('ok', true, 'code', 'RETURNED',
      'message', case when v_she then 'أُزيلت من المنصب، وعادت عضوة في ' else 'أُزيل من المنصب، وعاد عضوًا في ' end
                 || coalesce(v_name, case when v_she then 'لجنتها السابقة' else 'لجنته السابقة' end) || '.',
      'removed', v_removed, 'returned_committee_id', v_back);
  end if;

  if v_live and not exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active and not ur.is_acting) then
    raise exception using errcode = 'ADEEB', message = 'SOLE_SEAT';
  end if;

  perform notify_event('position.removed',
    _position_facts(p_role_name, p_committee, v_dept)
      || jsonb_build_object('userId', p_user, 'how', 'removed'),
    p_actor);

  return jsonb_build_object('ok', true, 'message', 'تمّت الإزالة.', 'removed', v_removed);
exception when sqlstate 'ADEEB' then
  return jsonb_build_object('ok', false, 'code', 'SOLE_SEAT',
    'message', case when v_she
      then 'هذا مقعدها الوحيد، ولا عضوية في أدِيب بلا مقعد: انقلها إلى مقعد آخر بالإسناد، أو أنهِ عضويتها من تبويب الأعضاء.'
      else 'هذا مقعده الوحيد، ولا عضوية في أدِيب بلا مقعد: انقله إلى مقعد آخر بالإسناد، أو أنهِ عضويته من تبويب الأعضاء.' end);
end;
$$;
-- بمفتاح الخدمة وحده كما كانت: المنفّذُ (`p_actor`) من الجلسة في الخادم، فلا منحَ لأحد
revoke execute on function public.revoke_position(uuid, uuid, text, integer, boolean, integer) from public, anon, authenticated;
grant execute on function public.revoke_position(uuid, uuid, text, integer, boolean, integer) to service_role;
