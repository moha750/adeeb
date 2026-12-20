-- حذفُ أحد عشر حسابَ تجربةٍ آخر ببريدٍ مؤقّت (emailax.pro، webxio.pro، فبراير وأبريل ٢٠٢٦)، بكلمة محمد ٢٠٢٦-١٢-٠٦: تسعةٌ بلا ملفّ،
-- واثنان باسمٍ عشوائيٍّ من لوحة المفاتيح؛ ولا منصبَ ولا عضويّةَ ولا حجزَ ولا إنذارَ ولا شهادة لأيٍّ منها.
-- `profiles` لا مفتاحَ أجنبيَّ له إلى `auth.users`، فيُحذف الملفُّ أوّلًا (ويسقط معه صفُّ `visitors` بالتتابع)، ثمّ الحساب.
-- طُبّق على القاعدة الحيّة بالنصّ نفسِه.
delete from public.profiles p
using auth.users u
where u.id = p.id
  and (u.email ilike '%@emailax.pro' or u.email ilike '%@webxio.pro')
  and not exists (select 1 from public.user_roles r where r.user_id = u.id)
  and not exists (select 1 from public.member_details md where md.user_id = u.id);

delete from auth.users u
where (u.email ilike '%@emailax.pro' or u.email ilike '%@webxio.pro')
  and not exists (select 1 from public.profiles p where p.id = u.id)
  and not exists (select 1 from public.user_roles r where r.user_id = u.id)
  and not exists (select 1 from public.member_details md where md.user_id = u.id);
