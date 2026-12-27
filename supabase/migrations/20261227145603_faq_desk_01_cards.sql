-- «اسأل ديبو» في الرئيسيّة: ستُّ بطاقاتٍ على المكتب، وما سواها يعرفه ديبو وحده (اعتمده محمد 2026-12-27).
alter table public.faq
  add column if not exists on_desk boolean not null default false,
  add column if not exists card jsonb;
comment on column public.faq.on_desk is 'هل السؤالُ على مكتب ديبو في الرئيسيّة؟ وما ليس عليه يعرفه ديبو ولا يظهر';
comment on column public.faq.card is 'بطاقةُ المكتب: lead أو steps، وtext، وhref، وlabel، وface (شكلُها في deskQuestions.ts)';

with v(old, question, answer, card) as (values
  ('f9e71694-5889-4b02-a630-a24cc8c759de'::uuid, 'كيف أنضم إلى أدِيب؟', 'افتح حسابك، ثم تطوّع معنا. ومن المتطوعين تُهدى العضوية وفق معايير النادي.', '{"lead":null,"steps":["افتح حسابك","تطوّع معنا"],"text":"ومن المتطوعين تُهدى العضوية وفق معايير النادي.","href":"/join","label":"ابدأ من هنا","face":"idea"}'::jsonb),
  ('4d829e08-7e97-4c1e-9cf1-5c2a999041ba', 'لازم أكون طالب في الجامعة؟', 'لا، أبوابنا مفتوحة للجميع: طلاب المدارس والجامعات والموظفين.', '{"lead":"لا","steps":null,"text":"أبوابنا مفتوحة للجميع: طلاب المدارس والجامعات والموظفين.","href":"/join","label":"انضم إلينا","face":"welcome"}'),
  ('600b71ef-6579-444b-8b89-097e53c5f42a', 'المشاركة معكم برسوم؟', 'لا، الفعاليات والتطوع والعضوية كلها مجانية.', '{"lead":"لا","steps":null,"text":"الفعاليات والتطوع والعضوية كلها مجانية.","href":"/activities","label":"شاهد الفعاليات","face":"thumbs-up"}'),
  ('a47ed705-58df-4793-ae2f-b085ec519c3f', 'أنا مبتدئ، لي مكان معكم؟', 'نعم، تبدأ من مستواك، وتتعلم معنا في اللجان والورش.', '{"lead":"نعم","steps":null,"text":"تبدأ من مستواك، وتتعلم معنا في اللجان والورش.","href":"/join","label":"ابدأ من هنا","face":"waving"}'),
  ('cc454faf-9ef9-42d1-a26e-ce2dd4e239e7', 'آخذ شهادة على تطوعي؟', 'نعم، كل من حضر فرصة تطوع يأخذ شهادة بساعاته، ولها رقم يتحقق منه أي أحد.', '{"lead":"نعم","steps":null,"text":"كل من حضر فرصة تطوع يأخذ شهادة بساعاته، ولها رقم يتحقق منه أي أحد.","href":"/join","label":"تطوّع معنا","face":"congratulations"}'))
update public.faq f set question = v.question, answer = v.answer, card = v.card, on_desk = true, updated_at = now() from v where f.id = v.old;

insert into public.faq (question, answer, "order", on_desk, card)
select 'أحضر الفعاليات بدون عضوية؟', 'نعم، افتح حسابًا في الموقع، واحجز مقعدك في الفعالية التي تعجبك.', 0, true,
  '{"lead":"نعم","steps":null,"text":"افتح حسابًا في الموقع، واحجز مقعدك في الفعالية التي تعجبك.","href":"/activities","label":"شاهد الفعاليات","face":"good-morning"}'::jsonb
where not exists (select 1 from public.faq where question = 'أحضر الفعاليات بدون عضوية؟');

-- المكرّرُ عن الانضمام، وسؤالُ نشر الإبداعات (النشرُ على حسب العمل، فلا جوابَ عامًّا له)
delete from public.faq where id in ('bf0726af-4aba-4cb6-a66b-c740a6b03d1b', '3d128b62-717c-44c1-a303-b427f1365381');

update public.faq f set "order" = o.n from (
  select id, row_number() over (order by coalesce(array_position(array['كيف أنضم إلى أدِيب؟','لازم أكون طالب في الجامعة؟','أحضر الفعاليات بدون عضوية؟','المشاركة معكم برسوم؟','أنا مبتدئ، لي مكان معكم؟','آخذ شهادة على تطوعي؟'], question), 50), "order") as n
  from public.faq) o where f.id = o.id;

alter table public.faq
  add constraint faq_card_object check (card is null or jsonb_typeof(card) = 'object'),
  add constraint faq_desk_has_card check (not on_desk or card is not null);
