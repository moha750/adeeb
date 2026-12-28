-- **اختياراتُ محمد مجرَّبةً بعين كلّ مقعد**: المتوقَّعُ أسماءٌ مكتوبةٌ من صفحة اختياره لا من الدالّة، ويُسأل كلُّ مقعدٍ عن كلّ صلاحية.
\set QUIET on
\pset footer off
\o /dev/null
create temp table want (k text, changed boolean, who text[]);
insert into want values
  ('view_members', true, array['club_president', 'exec_admin_member@c37', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('view_suspended_members', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22']),
  ('view_supervised_members', false, array['hr_admin_member@c22', 'qa_admin_member@c23']),
  ('manage_member_data', true, array['club_president', 'committee_leader@c24', 'department_head@d4', 'deputy_committee_leader@c24', 'executive_council_president', 'hr_committee_leader@c22']),
  ('view_birthdays', false, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('view_warnings', false, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('manage_warnings', false, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('decide_membership_exits', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22']),
  ('manage_certificates', false, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('manage_membership_applications', true, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'exec_committee_leader@c37']),
  ('view_friends', true, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('view_own_membership', false, array['club_president', 'committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'committee_member@c1', 'committee_member@c18', 'committee_member@c2', 'committee_member@c24', 'committee_member@c3', 'committee_member@c4', 'committee_member@c5', 'committee_member@c6', 'committee_member@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7', 'exec_admin_member@c37', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'qa_admin_member@c23', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('assign_positions', true, array['club_president', 'executive_council_president', 'hr_committee_leader@c22', 'exec_committee_leader@c37']),
  ('assign_unit_members', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('manage_department', true, array['club_president', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('manage_committee_members', false, array['club_president', 'committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22']),
  ('manage_positions', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22']),
  ('manage_tasks', false, array['club_president', 'committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('run_for_election', false, array['committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'committee_member@c1', 'committee_member@c18', 'committee_member@c2', 'committee_member@c24', 'committee_member@c3', 'committee_member@c4', 'committee_member@c5', 'committee_member@c6', 'committee_member@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7']),
  ('view_election_candidates', false, array['club_president', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('manage_elections', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22']),
  ('view_leader_evaluation_results', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('manage_leader_evaluation', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22']),
  ('view_leader_evaluation_participation', false, array['club_president', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('view_leader_evaluation_ballots', false, array['club_president', 'executive_council_president']),
  ('draft_vision', false, array['club_president', 'executive_council_president', 'qa_admin_member@c23', 'qa_committee_leader@c23']),
  ('manage_vision', true, array['club_president', 'executive_council_president', 'qa_committee_leader@c23']),
  ('manage_regulations', false, array['club_president', 'executive_council_president']),
  ('issue_statements', false, array['club_president', 'executive_council_president']),
  ('manage_volunteering', false, array['club_president', 'exec_admin_member@c37', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'exec_committee_leader@c37']),
  ('manage_activities', true, array['club_president', 'committee_leader@c1', 'department_head@d2', 'deputy_committee_leader@c1', 'executive_council_president']),
  ('manage_surveys', true, array['adeeb_admin', 'club_president', 'committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'committee_member@c1', 'committee_member@c18', 'committee_member@c2', 'committee_member@c24', 'committee_member@c3', 'committee_member@c4', 'committee_member@c5', 'committee_member@c6', 'committee_member@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7', 'exec_admin_member@c37', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'qa_admin_member@c23', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('manage_contact', false, array['adeeb_admin', 'club_president', 'exec_admin_member@c37', 'executive_council_president', 'exec_committee_leader@c37']),
  ('manage_sponsors', true, array['club_president', 'committee_leader@c4', 'department_head@d2', 'department_head@d4', 'deputy_committee_leader@c4', 'executive_council_president']),
  ('write_news', true, array['club_president', 'committee_leader@c18', 'committee_member@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_news', true, array['club_president', 'committee_leader@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_library', true, array['club_president', 'committee_leader@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_radio', true, array['club_president', 'committee_leader@c2', 'committee_leader@c3', 'department_head@d3', 'deputy_committee_leader@c2', 'deputy_committee_leader@c3', 'executive_council_president']),
  ('manage_works', true, array['club_president', 'committee_leader@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_faq', true, array['club_president', 'committee_leader@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_achievements', true, array['club_president', 'committee_leader@c18', 'department_head@d4', 'deputy_committee_leader@c18', 'executive_council_president']),
  ('manage_announcements', true, array['club_president', 'exec_admin_member@c37', 'executive_council_president', 'exec_committee_leader@c37']),
  ('manage_games', true, array['club_president', 'committee_leader@c24', 'department_head@d4', 'deputy_committee_leader@c24', 'executive_council_president']),
  ('manage_deebo', true, array['club_president', 'executive_council_president']),
  ('view_site_stats', true, array['adeeb_admin', 'club_president', 'committee_leader@c18', 'committee_leader@c24', 'department_head@d4', 'deputy_committee_leader@c18', 'deputy_committee_leader@c24', 'exec_admin_member@c37', 'executive_council_president', 'hr_committee_leader@c22', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('use_qr_generator', true, array['adeeb_admin', 'club_president', 'committee_leader@c1', 'committee_leader@c18', 'committee_leader@c2', 'committee_leader@c24', 'committee_leader@c3', 'committee_leader@c4', 'committee_leader@c5', 'committee_leader@c6', 'committee_leader@c7', 'committee_member@c1', 'committee_member@c18', 'committee_member@c2', 'committee_member@c24', 'committee_member@c3', 'committee_member@c4', 'committee_member@c5', 'committee_member@c6', 'committee_member@c7', 'department_head@d1', 'department_head@d2', 'department_head@d3', 'department_head@d4', 'deputy_committee_leader@c1', 'deputy_committee_leader@c18', 'deputy_committee_leader@c2', 'deputy_committee_leader@c24', 'deputy_committee_leader@c3', 'deputy_committee_leader@c4', 'deputy_committee_leader@c5', 'deputy_committee_leader@c6', 'deputy_committee_leader@c7', 'exec_admin_member@c37', 'executive_council_president', 'hr_admin_member@c22', 'hr_committee_leader@c22', 'qa_admin_member@c23', 'qa_committee_leader@c23', 'exec_committee_leader@c37']),
  ('oversee_qr', false, array['adeeb_admin']),
  ('oversee_irfan', false, array['adeeb_admin']),
  ('manage_website', true, array['club_president', 'committee_leader@c24', 'department_head@d4', 'deputy_committee_leader@c24', 'executive_council_president']),
  ('manage_permissions', false, array['club_president']);
create temp table seen as
select w.k, w.changed, p.full_name as seat, p.full_name = any (w.who) as expected,
       exists (select 1 from get_user_permissions(p.id) g where g.permission_key = w.k) as door, check_user_permission(p.id, w.k) as act
  from want w cross join profiles p;
select ok((select count(*) = 50 and bool_and((select bool_and(who(x) is not null) from unnest(w.who) x)) from want w), 'خمسون صلاحية ولكل اسم متوقَّع حساب');
select ok(not exists (select 1 from seen where expected <> door), 'الباب يُفتح لمن اخترته وحده');
select ok(not exists (select 1 from seen where expected <> act), 'والقاعدة تقبل فعله هو وحده');
select ok((select count(*) = 23 from permission_changes), 'ثلاثة وعشرون سطرًا في السجل، والتكرار لا يزيدها');

-- الكتابةُ الفعليّة في جداول الغرف بهويّة كلّ حساب
create temp table wrote (k text, seat text, expected boolean, done boolean);
grant all on wrote to authenticated;
do $$
declare t record; p record; v boolean;
begin
  for t in select * from (values ('faq','manage_faq'), ('works','manage_works'), ('sponsors','manage_sponsors'), ('achievements','manage_achievements'),
    ('radio_shows','manage_radio'), ('announcements','manage_announcements'), ('activities','manage_activities'), ('deebo_knowledge','manage_deebo'),
    ('site_settings','manage_website')) x(tab, k)
  loop
    for p in select id, full_name from profiles loop
      perform set_config('test.uid', p.id::text, true);
      set local role authenticated;
      begin execute format('insert into public.%I (body) values (''تجربة'')', t.tab); v := true;
      exception when insufficient_privilege then v := false; end;
      reset role;
      insert into wrote select t.k, p.full_name, (select p.full_name = any (w.who) from want w where w.k = t.k), v;
    end loop;
  end loop;
end $$;
select ok(not exists (select 1 from wrote where expected <> done), 'الكتابة في تسع غرف: يكتب حاملها ويُردّ غيره');

-- بياناتُ الدخول
select ok(not exists (select 1 from profiles a where a.full_name <> 'club_president' and can_change_credentials(a.id, who('club_president')))
  and can_change_credentials(who('club_president'), who('club_president')), 'حساب رئيس أدِيب لا يغيّره إلا هو');
select ok((select array_agg(a.full_name order by a.full_name) = array['club_president', 'executive_council_president'] from profiles a where can_change_credentials(a.id, who('executive_council_president'))),
  'وحساب الرئيس التنفيذي لا يغيّره إلا هو ورئيس أدِيب');
select ok(can_change_credentials(who('hr_committee_leader@c22'), who('committee_leader@c5')) and can_change_credentials(who('executive_council_president'), who('hr_committee_leader@c22')),
  'وقائد الموارد والرئيس التنفيذي يغيّران لمن سواهما');
select ok((select bool_and(t.full_name like 'committee_member@%' or t.full_name = 'بلا مقعد' or t.full_name = a) and count(*) = 11
  from unnest(array['department_head@d4', 'committee_leader@c24', 'deputy_committee_leader@c24']) a cross join lateral credential_targets(who(a)) c join profiles t on t.id = c group by a limit 1),
  'المنسّق وقائد البرمجة ونائبه: للأعضاء العاديين ولأنفسهم فقط');
select ok(not exists (select 1 from unnest(array['department_head@d4', 'committee_leader@c24', 'deputy_committee_leader@c24']) a cross join lateral credential_targets(who(a)) c join profiles t on t.id = c
  where t.full_name <> a and t.full_name !~ '^committee_member@' and t.full_name <> 'بلا مقعد'), 'ولا يبلغون قائدًا ولا إداريًّا ولا حساب أدِيب');
select ok((select count(*) = 0 from credential_targets(who('committee_leader@c18'))) and (select count(*) = 0 from credential_targets(who('committee_member@c24'))), 'ومن لا يحملها لا يبلغ أحدًا');
begin;
update user_roles set is_active = false, frozen_by = 1 where user_id = who('committee_leader@c5');
select ok(not can_change_credentials(who('committee_leader@c24'), who('committee_leader@c5')), 'والقائد المجمَّد منصبه يبقى محميًّا');
insert into user_roles (user_id, role_name, is_acting) values (who('committee_member@c5'), 'executive_council_president', true);
select ok(not can_change_credentials(who('committee_leader@c24'), who('committee_member@c5')), 'والعضو المكلَّف بمنصب محميّ كذلك');
rollback;

\o
\echo
\echo 'لكل صلاحية تغيّرت: كم حسابًا يحملها وفُتح له، وكم حسابًا لا يحملها ورُدّ'
select k as "الصلاحية", count(*) filter (where expected and door and act) || ' من ' || count(*) filter (where expected) as "دخلوا",
       count(*) filter (where not expected and not door and not act) || ' من ' || count(*) filter (where not expected) as "رُدّوا"
  from seen where changed group by k order by k;
