-- تتمّةُ حذف حسابات التجربة الخمسة (20261206013607): سجلُّ العضويّة مربوطٌ بـ`profiles` لا بـ`auth.users`، فلم يسقط بالتتابع.
-- يُحذف هنا كلُّ سجلّ عضويّةٍ لا حسابَ له ولا ملفّ (بكلمة محمد ٢٠٢٦-١٢-٠٦). طُبّق على القاعدة الحيّة بالنصّ نفسِه.
delete from public.member_details md
where not exists (select 1 from public.profiles p where p.id = md.user_id)
  and not exists (select 1 from auth.users u where u.id = md.user_id);
