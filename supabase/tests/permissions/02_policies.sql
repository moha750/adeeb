-- سياساتُ الكتابة كما هي في الحيّة: `check_user_permission(auth.uid(), <مفتاح الغرفة>)`. (تُنشأ بعد الترحيل الأوّل، فالدالّةُ فيه)
do $$ declare t record; begin
  for t in select * from (values ('faq','manage_faq'), ('works','manage_works'), ('sponsors','manage_sponsors'), ('achievements','manage_achievements'),
    ('radio_shows','manage_radio'), ('announcements','manage_announcements'), ('activities','manage_activities'), ('deebo_knowledge','manage_deebo'),
    ('site_settings','manage_website')) x(tab, k)
  loop
    execute format('create policy w on public.%I for all using (check_user_permission((select auth.uid()), %L)) with check (check_user_permission((select auth.uid()), %L))', t.tab, t.k, t.k);
  end loop;
end $$;
grant execute on function public.check_user_permission(uuid, text) to authenticated;
