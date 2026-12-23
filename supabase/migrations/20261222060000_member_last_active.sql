-- **آخرُ نشاط العضو في الملفّ الشخصيّ** (٢٠٢٦-١٢-٢٢).
-- كانت الصفحةُ تقرأ `auth.users.last_sign_in_at`، وهو يومُ كتابة كلمة المرور لا يومُ الحضور: من بقي داخلًا أسبوعين يُقال عنه
-- «آخر دخول قبل أسبوعين» وهو يتصفّح الآن. والجلسةُ تُجدَّد كلّما عمل صاحبُها (`auth.sessions.refreshed_at`)، فهي أصدقُ شاهد.
-- ومن خرج من حسابه حُذفت جلستُه فيبقى تاريخُ دخوله. و`refreshed_at` بلا منطقةٍ زمنيّة وهو بالتوقيت العالميّ.
-- «المعاينة كعضو» لا تجدّد جلسةَ أحد (رمزُها مصنوعٌ في الخادم)، فلا تُحسب نشاطًا للمُعايَن.
--
-- لمفتاح الخدمة وحده بلا منح: تقرؤها `_profile/data.ts` بعد حارس الغرفة ونطاقها، ولا يناديها متصفّح.
create or replace function public.member_last_active(p_user uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    u.last_sign_in_at,
    (select max(coalesce(s.refreshed_at at time zone 'utc', s.created_at)) from auth.sessions s where s.user_id = u.id)
  )
  from auth.users u
  where u.id = p_user
$$;

revoke all on function public.member_last_active(uuid) from public, anon, authenticated;
grant execute on function public.member_last_active(uuid) to service_role;
