-- تصحيحُ اسم صاحبة شهادة خبرةٍ صدرت ٢٠٢٦-١٢-٠٥ باسم سجلّ العضويّة («الخويصه») لا باسم حسابها الذي كتبته («الخويصة»)
-- بكلمة محمد ٢٠٢٦-١٢-٠٦. الشهادةُ تحفظ اسمَ يوم صدورها، فلا يصحّحها حذفُ النسخة الثانية للاسم (one_name_01) وحده.
-- طُبّق على القاعدة الحيّة بالنصّ نفسِه (النسخة 20261206012956).
update public.experience_certificates c
set holder_name = btrim(p.full_name)
from public.profiles p
where p.id = c.user_id
  and c.holder_name = 'زهراء علي الخويصه'
  and btrim(p.full_name) = 'زهراء علي الخويصة';
