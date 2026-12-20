-- شهادةُ الخبرة: فترتُها تُضبط قبل الإصدار (محمد ٢٠٢٦-١٢-٢٠، سؤالُ الموارد البشريّة)
--
-- كانت الفترةُ لا تُحرَّر: من تاريخ الانضمام إلى يوم الإصدار، للحيّ والخارج سواءً (قرارٌ سابق: «لا نقف عند terminated_at»).
-- فانكشف خللان:
--   ١) الخارجُ من أدِيب تمتدّ شهادتُه إلى يوم طلبها، فتشهد بأشهرٍ لم يكن فيها في النادي.
--      ⇐ لمن انتهت عضويّتُه تنتهي الفترةُ تلقائيًّا يومَ خروجه المسجَّل (`terminated_at` بتوقيت الرياض).
--   ٢) خروجٌ يُسجَّل متأخّرًا عن وقوعه (عضوٌ خرج قبل يومين وسُجّل خروجُه اليوم).
--      ⇐ «من» و«إلى» يُمرَّران تصحيحًا قبل الإصدار، بحدّين: «من» لا تجاوز «إلى»، و«إلى» لا يجاوز يومَ الإصدار.
-- وكلُّ تصحيحٍ يُقيَّد في سجلّ النشاط بالفترة المقترحة بجانب المطبوعة، فيُعرف بعد سنةٍ لماذا اختلفت.
--
-- مبنيّةٌ على التعريف الحيّ كما قُرئ ٢٠٢٦-١٢-٢٠ (لا على `20261206090000_one_name_01` غير المطبّق). والمعاملان الجديدان في آخر
-- القائمة بقيمةٍ افتراضيّة، فمن نادى الدالّة بأربعة بقي على حاله. والدالّةُ مغلقةٌ كما كانت: مفتاحُ الخدمة وحده.

drop function if exists public.issue_certificate(uuid, uuid, text, text);

create function public.issue_certificate(
  p_actor uuid,
  p_user uuid,
  p_name text default null::text,
  p_position text default null::text,
  p_from date default null::date,
  p_to date default null::date
)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_today    date := (now() at time zone 'Asia/Riyadh')::date;
  v_joined   date;
  v_ended    date;
  v_name     text;
  v_title    text;
  v_role     text;
  v_committee integer;
  v_serial   text;
  v_id       uuid;
  v_sfrom    date;  -- الفترةُ المقترحة كما تحسبها القاعدة
  v_sto      date;
  v_from     date;  -- الفترةُ المطبوعة
  v_to       date;
begin
  select p.joined_date,
         case when p.account_status <> 'active' and p.terminated_at is not null
              then (p.terminated_at at time zone 'Asia/Riyadh')::date end,
         coalesce(nullif(btrim(coalesce(p_name, '')), ''),
                  nullif(btrim(md.full_name_triple), ''),
                  btrim(p.full_name))
  into v_joined, v_ended, v_name
  from profiles p
  left join member_details md on md.user_id = p.id
  where p.id = p_user;

  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'لا وجود لهذا العضو.');
  end if;

  if not can_issue_certificate(p_actor, p_user) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN',
      'message', 'صلاحيتك لا تبلغ إصدار شهادةٍ لهذا العضو.');
  end if;

  v_sfrom := v_joined;
  v_sto   := least(coalesce(v_ended, v_today), v_today);
  v_from  := coalesce(p_from, v_sfrom);
  v_to    := coalesce(p_to, v_sto);

  if v_from is null then
    return jsonb_build_object('ok', false, 'code', 'NO_JOIN_DATE',
      'message', 'لا تاريخَ انضمامٍ مسجَّلٌ لهذا العضو: سجّله أوّلًا، أو اكتب بداية الفترة في النافذة.');
  end if;

  if v_to > v_today then
    return jsonb_build_object('ok', false, 'code', 'PERIOD_FUTURE',
      'message', 'نهايةُ الفترة لا تجاوز يومَ الإصدار.');
  end if;

  if v_from > v_to then
    return jsonb_build_object('ok', false, 'code', 'PERIOD_ORDER',
      'message', 'بدايةُ الفترة بعد نهايتها.');
  end if;

  v_title := coalesce(nullif(btrim(coalesce(p_position, '')), ''), position_title_of(p_user));
  if v_title is null or v_title = '' then
    return jsonb_build_object('ok', false, 'code', 'NO_POSITION',
      'message', 'لا منصبَ مسجَّلٌ لهذا العضو: اكتب المسمّى في النافذة.');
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
    (p_user, p_actor, v_serial, v_name, v_title, v_from, v_to, v_role, v_committee)
  returning id into v_id;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (p_actor, 'issue_certificate', 'profile', p_user::text,
          jsonb_build_object('certificate_id', v_id, 'serial', v_serial,
                             'position', v_title, 'from', v_from, 'to', v_to,
                             'suggested_from', v_sfrom, 'suggested_to', v_sto,
                             'period_edited', (v_from is distinct from v_sfrom) or (v_to is distinct from v_sto)));

  return jsonb_build_object(
    'ok', true, 'id', v_id, 'serial', v_serial,
    'holder_name', v_name, 'position_title', v_title,
    'period_from', v_from, 'period_to', v_to,
    'message', format('صدرت الشهادة برقم %s.', v_serial)
  );
end;
$function$;

-- مغلقةٌ كما كانت: يناديها الخادمُ بمفتاح الخدمة وحده، والحكمُ فيها (`can_issue_certificate`)
revoke all on function public.issue_certificate(uuid, uuid, text, text, date, date) from public, anon, authenticated;
grant execute on function public.issue_certificate(uuid, uuid, text, text, date, date) to service_role;
