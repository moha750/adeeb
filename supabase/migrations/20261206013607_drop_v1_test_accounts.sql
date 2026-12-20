-- حذفُ خمسة حساباتِ تجربةٍ من أيّام النسخة الأولى (فبراير وأبريل ٢٠٢٦)، بكلمة محمد ٢٠٢٦-١٢-٠٦: بريدُها من مواقع البريد المؤقّت
-- (emailax.pro، webxio.pro)، ولها سجلُّ عضويّةٍ بلا صفٍّ في `profiles`، ولا منصب ولا إنذار ولا شهادة، ولم تدخل بعد أبريل.
-- حذفُ الحساب يسقط معه بالتتابع الهويّاتُ والجلسات. (سجلُّ العضويّة لم يسقط: انظر 20261206013632.)
-- طُبّق على القاعدة الحيّة بالنصّ نفسِه.
delete from auth.users u
where (u.email ilike '%@emailax.pro' or u.email ilike '%@webxio.pro')
  and not exists (select 1 from public.profiles p where p.id = u.id)
  and exists (select 1 from public.member_details md where md.user_id = u.id)
  and not exists (select 1 from public.user_roles r where r.user_id = u.id);
