-- ══ شهادات الخبرة: الإبطالُ لمن أصدرها، وللقائدة والرئيسين (محمد ٢٠٢٦-١٢-٠٥) ═══════════════════════════════════════
--
-- كانت سلطةُ الإبطال سلطةَ الإصدار نفسَها، فلمّا صار مشرفو الموارد البشريّة يُصدرون (`20261205164200`) صار كلُّ مشرفٍ يُبطل
-- أيَّ شهادةٍ لمن في نطاقه، ولو أصدرتها القائدةُ أو الرئيسان قبل أشهر. والإبطالُ ليس كالإصدار: الشهادةُ المُبطَلة تقول لكلّ من
-- يتحقّق منها إنّها غيرُ صالحة. فصار: **المُصدِرُ يُبطل ما أصدره هو**، و**قائدُ الموارد البشريّة ورئيسُ أدِيب والرئيسُ التنفيذيّ
-- يُبطلون أيَّ شهادة** في نطاقهم. والنطاقُ شرطٌ في الحالين (`can_issue_certificate`). يُبدأ بالأضيق: توسيعُ الصلاحيّة لاحقًا سهل.
--
-- والشاشةُ تتبع القاعدة بلا تغييرٍ في الكود: `may_manage` في `certificates_for_reader` هو ما يُظهر «إبطال الشهادة».

create or replace function public.can_revoke_certificate(p_actor uuid, p_id uuid)
returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from experience_certificates c
    where c.id = p_id
      and can_issue_certificate(p_actor, c.user_id)
      and (
        c.issued_by = p_actor
        or exists (
          select 1 from user_roles ur
          where ur.user_id = p_actor and ur.is_active and ur.ended_at is null
            and ur.role_name in ('hr_committee_leader', 'club_president', 'executive_council_president')
        )
      )
  );
$$;
-- يأخذ الفاعلَ مُعاملًا: يُنادى من داخل الدوالّ أدناه وحدها، فلا يُمنح لأحد.
revoke all on function public.can_revoke_certificate(uuid, uuid) from public, anon, authenticated;

create or replace function public.revoke_certificate(
  p_actor  uuid,
  p_id     uuid,
  p_reason text
)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_user   uuid;
  v_status text;
begin
  select user_id, status into v_user, v_status from experience_certificates where id = p_id;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'لا وجود لهذه الشهادة.');
  end if;
  if v_status = 'revoked' then
    return jsonb_build_object('ok', false, 'code', 'ALREADY', 'message', 'الشهادة مبطَلةٌ أصلًا.');
  end if;

  -- الإبطالُ لمن أصدرها، وللقائد والرئيسين (٢٠٢٦-١٢-٠٥)؛ كان سلطةَ الإصدار نفسَها
  if not can_revoke_certificate(p_actor, p_id) then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN',
      'message', 'إبطال هذه الشهادة لمن أصدرها أو لقائد الموارد البشرية أو الرئيسين.');
  end if;
  if v_reason is null or char_length(v_reason) < 5 then
    return jsonb_build_object('ok', false, 'code', 'REASON_REQUIRED',
      'message', 'اكتب سبب الإبطال (خمسة أحرف فأكثر).');
  end if;

  update experience_certificates
  set status = 'revoked', revoked_by = p_actor, revoked_at = now(), revoke_reason = v_reason
  where id = p_id;

  insert into activity_log (user_id, action_type, target_type, target_id, details)
  values (p_actor, 'revoke_certificate', 'profile', v_user::text,
          jsonb_build_object('certificate_id', p_id, 'reason', v_reason));

  return jsonb_build_object('ok', true, 'message', 'أُبطلت الشهادة، وبقيت في السجلّ مشطوبة.');
end;
$$;
revoke all on function public.revoke_certificate(uuid, uuid, text) from public, anon, authenticated;

create or replace function public.certificates_for_reader(p_actor uuid)
returns table (
  id uuid,
  user_id uuid,
  member_name text,
  member_avatar text,
  member_gender text,
  member_status text,
  member_phone text,
  serial text,
  holder_name text,
  position_title text,
  period_from date,
  period_to date,
  status text,
  created_at timestamptz,
  issuer_name text,
  revoked_at timestamptz,
  revoke_reason text,
  revoker_name text,
  may_manage boolean
)
language sql stable security definer
set search_path = public, pg_temp
as $$
  select
    c.id, c.user_id,
    m.full_name, m.avatar_url, m.gender, m.account_status, m.phone,
    c.serial, c.holder_name, c.position_title, c.period_from, c.period_to,
    c.status, c.created_at,
    iss.full_name, c.revoked_at, c.revoke_reason, rev.full_name,
    -- «إبطال الشهادة» يظهر لمن يبلغه الإبطالُ وحده (٢٠٢٦-١٢-٠٥)
    can_revoke_certificate(p_actor, c.id)
  from experience_certificates c
  join profiles m on m.id = c.user_id
  left join profiles iss on iss.id = c.issued_by
  left join profiles rev on rev.id = c.revoked_by
  where can_view_certificate_of(p_actor, c.user_id)
  order by c.created_at desc;
$$;
revoke all on function public.certificates_for_reader(uuid) from public, anon;
