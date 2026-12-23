-- **«متصل الآن» في الملفّ الشخصيّ** (محمد ٢٠٢٦-١٢-٢٣).
-- تجديدُ الجلسة يقع كلَّ ساعةٍ تقريبًا فيقول اليومَ ولا يقول «الآن». فالصفحةُ الظاهرةُ أمام العضو تنبض مرّةً في الدقيقة
-- (`_components/PresencePing.tsx`)، ومن نبض قبل أقلَّ من دقيقتين ونصفٍ متّصل (`isOnline`).
-- صفٌّ واحدٌ لكلّ عضوٍ يُكتب فوق نفسه: آخرُ لحظةٍ لا سجلُّ حركة، فلا يُعرف منه متى دخل ولا كم بقي ولا أين كان.
-- تعمل الصفحةُ قبل هذا الملفّ وبعده: قبله يغيب «متصل الآن» وحده.
create table if not exists public.member_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
comment on table public.member_presence is 'آخرُ لحظةٍ ظهرت فيها صفحةٌ من أدِيب أمام العضو. تُكتب بـtouch_presence() وتُقرأ بمفتاح الخدمة من الملفّ الشخصيّ وحده.';

-- لا سياسةَ ولا منح: لا متصفّحَ يقرؤها ولا يكتبها مباشرةً
alter table public.member_presence enable row level security;
revoke all on table public.member_presence from public, anon, authenticated;
grant select, insert, update, delete on table public.member_presence to service_role;

-- النبضة: صاحبُها من الجلسة لا من المتصفّح. تعيد `true` لمن كُتب، و`false` لمن ليس عضوًا (فيكفّ متصفّحُه)،
-- و`null` في «المعاينة كعضو»: الناظرُ بعينه ليس هو، فلا يُكتب متّصلًا.
create or replace function public.touch_presence()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if coalesce((auth.jwt() ->> 'is_preview')::boolean, false) then return null; end if;
  if v_me is null or not coalesce(public.is_adeeb_member(v_me), false) then return false; end if;
  insert into public.member_presence as p (user_id, seen_at) values (v_me, now())
  on conflict (user_id) do update set seen_at = excluded.seen_at
    -- تبويباتٌ كثيرةٌ أو نداءٌ متكرّر: كتابةٌ واحدةٌ في الدقيقة تقريبًا
    where p.seen_at < now() - interval '40 seconds';
  return true;
end
$$;

revoke all on function public.touch_presence() from public, anon;
-- يناديها متصفّحُ العضو بجلسته، ولا تأخذ منه شيئًا
grant execute on function public.touch_presence() to authenticated;

-- و«آخر نشاط» يعرف النبضةَ: من تصفّح اليومَ بجلسةٍ جُدّدت أمس فآخرُ نشاطه اليوم
create or replace function public.member_last_active(p_user uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select greatest(
    u.last_sign_in_at,
    (select max(coalesce(s.refreshed_at at time zone 'utc', s.created_at)) from auth.sessions s where s.user_id = u.id),
    (select p.seen_at from public.member_presence p where p.user_id = u.id)
  )
  from auth.users u
  where u.id = p_user
$$;

revoke all on function public.member_last_active(uuid) from public, anon, authenticated;
grant execute on function public.member_last_active(uuid) to service_role;
