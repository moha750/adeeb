-- أدِيب بالأرقام (اعتمده محمد ٢٠٢٦-١٢-٢٥): الإحصاءاتُ طوابعُ في الصفحة الرئيسية، ولكلٍّ مصدرُ رقمه.
-- إضافةٌ محضة: لا عمودَ يُحذف ولا صفَّ يتغيّر، والأربعةُ القديمةُ تبقى مخفيّةً لأنّ مصدرَ أرقامها غيرُ معروف.

alter table public.achievements
  add column if not exists source text not null default 'typed',
  add column if not exists parts jsonb,
  add column if not exists image_url text,
  add column if not exists image_at text not null default 'top',
  add column if not exists is_visible boolean not null default false,
  add column if not exists counted_at timestamptz;

alter table public.achievements
  add constraint achievements_source_check check (source in ('typed', 'platforms', 'community', 'members', 'attendance')),
  add constraint achievements_image_at_check check (image_at in ('top', 'mid', 'low')),
  add constraint achievements_parts_check check (parts is null or (source = 'platforms' and jsonb_typeof(parts) = 'object'));

-- لكلّ مصدرٍ محسوبٍ إحصائيّةٌ واحدة، والمكتوبُ باليد بلا حدّ
create unique index if not exists achievements_source_once on public.achievements (source) where source <> 'typed';

comment on column public.achievements.source is 'من أين الرقم: typed وplatforms يكتبهما المسؤول، وما سواهما يحسبه club_numbers()';
comment on column public.achievements.parts is 'مشاهداتُ كلّ منصّة، وnull حين يُكتب المجموعُ رقمًا واحدًا';

-- أرقامُ النظام: أعدادٌ مجملةٌ بلا أسماء.
--   community: كلُّ من له حساب، عدا حساب النادي نفسِه
--   members: الأعضاءُ الحاليّون والمتطوّعون
--   attendance: مرّاتُ الحضور المسجَّلة، لا الأشخاص
create or replace function public.club_numbers()
returns table (source text, n integer)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with people as materialized (
    select u.id from auth.users u
    where not exists (select 1 from user_roles a where a.user_id = u.id and a.is_active and a.role_name = 'adeeb_admin')
  )
  select 'community', count(*)::integer from people
  union all
  select 'members', count(*)::integer from people p where adeeb_standing(p.id) in ('member', 'volunteer')
  union all
  select 'attendance', count(*)::integer from activity_reservations r where r.status = 'confirmed' and r.attended_at is not null
$$;
revoke all on function public.club_numbers() from public;
-- الصفحةُ الرئيسيّةُ العلنيّة تقرؤها بعميل الزائر، وهي تعرض هذه الأعدادَ نفسَها للجميع
grant execute on function public.club_numbers() to anon, authenticated, service_role;

-- المشاهداتُ رقمٌ واحدٌ حتى يُكتب تفصيلُ المنصّات (محمد ٢٠٢٦-١٢-٢٥)
insert into public.achievements (label, source, count_number, plus_flag, is_visible, image_url, image_at, counted_at, "order")
select v.label, v.source, v.n, v.plus, true, 'https://nnlhkfeybyhvlinbqqfa.supabase.co/storage/v1/object/public/images/news/' || v.img, v.at, v.counted, v.o
from (values
  ('مشاهدة لمحتوى أدِيب', 'platforms', 2500000, true, '9ee31abf-312a-47ec-8b79-75f2c1947300/gallery/2e156791-4de4-473d-bd2b-7f95304fc68e.webp', 'top', now(), 5),
  ('شخص في مجتمع أدِيب', 'community', 0, false, '1772630543271-vcf376.jpg', 'mid', null, 6),
  ('عضو ومتطوع', 'members', 0, false, 'gallery/1775933122049-x079be.jpg', 'top', null, 7),
  ('حضور في فعالياتنا', 'attendance', 0, false, 'c249cf09-c485-47c9-b8a9-f809afb4f411/gallery/24e0d8e2-dba9-4eb2-b1d5-2d92a5f9f727.webp', 'top', null, 8)
) as v(label, source, n, plus, img, at, counted, o)
where not exists (select 1 from public.achievements a where a.source = v.source);
