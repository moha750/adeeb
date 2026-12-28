-- **قاعدةٌ محليّة صغيرة على صفة الحيّة** لاختبار الصلاحيات بنطاقها: الجداولُ التي تقرؤها دوالُّها، والدوالُّ التي تنادي ما فيها، والمنحُ القائمة
-- يومَ ٢٠٢٦-١٢-٢٨. الأشخاصُ وهميّون: واحدٌ لكلّ مقعد. لا يمسّ الحيّة (انظر `run.sh`).
create table public.profiles (id uuid primary key, full_name text not null, account_status text not null default 'active', joined_date date);
create table public.departments (id integer primary key, name_ar text not null);
create table public.committees (id integer primary key, committee_name_ar text not null, department_id integer references departments(id));
create table public.roles (role_name text primary key);
create table public.permissions (id serial primary key, permission_key text not null unique, permission_name_ar text not null, category text not null default 'x');
create table public.role_permissions (role_name text not null, permission_id integer not null references permissions(id) on delete cascade,
  created_at timestamptz default now(), primary key (role_name, permission_id));
create table public.user_specific_permissions (user_id uuid, permission_id integer references permissions(id), is_granted boolean, expires_at timestamptz);
create table public.user_roles (id serial primary key, user_id uuid references profiles(id), role_name text not null, committee_id integer, department_id integer,
  is_active boolean not null default true, is_acting boolean not null default false, frozen_by integer);
create table public.position_authority (role_name text primary key, target_roles text[] not null default '{}');
create table public.visions (id bigint primary key, name text, status text);
create table public.vision_team (vision_id bigint, track_id bigint, role text, name text, profile_id uuid);
create table public.vision_tracks (id bigint, name text);

-- ما تنادي الدوالُّ من خارج الموضوع، بأجوبةٍ صغيرة
create function public.is_adeeb_member(p_user uuid) returns boolean language sql stable security definer as
$$ select exists (select 1 from profiles p where p.id = p_user and p.joined_date is not null and p.account_status is distinct from 'suspended') $$;
create function public.is_club_president(p_user uuid) returns boolean language sql stable security definer set search_path to 'public' as
$$ select exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active and ur.role_name = 'club_president') $$;
create function public.adeeb_standing(p_user uuid) returns text language sql stable as $$ select case when is_adeeb_member(p_user) then 'member' else 'visitor' end $$;
create function public.rafa_curator(p uuid) returns boolean language sql as $$ select false $$;
create function public.report_room_user(p uuid) returns boolean language sql as $$ select false $$;
create function public.vision_name_key(p text) returns text language sql as $$ select p $$;
create function public.vision_can_see(p uuid, v bigint) returns boolean language sql as $$ select true $$;
create function public.notify_event(k text, f jsonb, a uuid) returns bigint language sql as $$ select 1::bigint $$;
create function public.exit_decider_roles(p_user uuid) returns text[] language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select case
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active and ur.role_name = 'executive_council_president') then array['club_president']
    when exists (select 1 from user_roles ur where ur.user_id = p_user and ur.is_active
                   and ur.role_name in ('hr_committee_leader', 'qa_committee_leader', 'exec_committee_leader', 'qa_admin_member', 'exec_admin_member'))
      then array['club_president', 'executive_council_president']
    else array['club_president', 'executive_council_president', 'hr_committee_leader'] end $$;
-- الأصلُ الحيّ (20260802124223): الترحيلُ يبدّل متى يُنادى لا ما يفعل
create function public.sync_assign_positions_key() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare v_perm integer;
begin
  select id into v_perm from permissions where permission_key = 'assign_positions';
  if tg_op in ('INSERT', 'UPDATE') then insert into role_permissions (role_name, permission_id) values (new.role_name, v_perm) on conflict do nothing; end if;
  if tg_op in ('DELETE', 'UPDATE') then
    delete from role_permissions rp where rp.permission_id = v_perm and rp.role_name = old.role_name
      and not exists (select 1 from position_authority pa where pa.role_name = old.role_name);
  end if;
  return null;
end $$;

insert into departments values (1,'الإنتاج الإعلامي'), (2,'التواصل المجتمعي'), (3,'صناعة المحتوى'), (4,'نظم المعلومات');
insert into committees values (1,'الفعاليات',2), (4,'السفراء',2), (2,'الرواة',3), (3,'التأليف',3), (5,'التصوير',1), (6,'التصميم',1), (7,'التسويق',1),
  (18,'التقارير والأرشفة',4), (24,'البرمجة',4), (22,'الموارد البشرية',null), (23,'الضمان والجودة',null), (37,'الإدارة التنفيذية',null);
insert into roles values ('exec_committee_leader'), ('club_president'), ('executive_council_president'), ('hr_committee_leader'), ('hr_admin_member'), ('qa_committee_leader'), ('qa_admin_member'), ('exec_admin_member'), ('department_head'), ('committee_leader'), ('deputy_committee_leader'), ('committee_member'), ('adeeb_admin');
insert into permissions (permission_key, permission_name_ar) values
  ('view_members', 'سجلّ الأعضاء'),
  ('view_suspended_members', 'الأعضاء السابقون'),
  ('view_supervised_members', 'من أشرف عليهم'),
  ('manage_member_data', 'بيانات الدخول'),
  ('view_birthdays', 'أعياد الميلاد'),
  ('view_warnings', 'سجلّ الإنذارات'),
  ('manage_warnings', 'إصدار الإنذارات'),
  ('decide_membership_exits', 'طلبات الخروج'),
  ('manage_certificates', 'شهادات الخبرة'),
  ('manage_membership_applications', 'إهداء العضوية'),
  ('view_friends', 'أصدقاء أدِيب'),
  ('view_own_membership', 'عضويتي'),
  ('assign_positions', 'تعيين المناصب'),
  ('assign_unit_members', 'إدارتي'),
  ('manage_department', 'قسمي'),
  ('manage_committee_members', 'لجنتي'),
  ('manage_positions', 'بيانات اللجان والأقسام'),
  ('manage_tasks', 'إسناد المهامّ'),
  ('run_for_election', 'الترشّح'),
  ('view_election_candidates', 'الاطّلاع على الانتخابات'),
  ('manage_elections', 'إدارة الانتخابات'),
  ('view_leader_evaluation_results', 'نتائج تقييم القيادات'),
  ('manage_leader_evaluation', 'إدارة تقييم القيادات'),
  ('view_leader_evaluation_participation', 'من قيّم ومن لم يقيّم'),
  ('view_leader_evaluation_ballots', 'ماذا كتب كل مقيِّم'),
  ('draft_vision', 'إعداد الرؤى'),
  ('manage_vision', 'متابعة الرؤية'),
  ('manage_regulations', 'أنظمة أدِيب'),
  ('issue_statements', 'البيانات الرسمية'),
  ('manage_volunteering', 'التطوّع'),
  ('manage_activities', 'الفعاليات'),
  ('manage_surveys', 'الاستبيانات'),
  ('manage_contact', 'رسائل التواصل'),
  ('manage_sponsors', 'الشركاء'),
  ('write_news', 'كتابة الأخبار'),
  ('manage_news', 'إدارة الأخبار'),
  ('manage_library', 'المكتبة'),
  ('manage_radio', 'الإذاعة'),
  ('manage_works', 'الأعمال'),
  ('manage_faq', 'الأسئلة الشائعة'),
  ('manage_achievements', 'الإحصاءات'),
  ('manage_announcements', 'اللوحة الإعلانية'),
  ('manage_games', 'ألعاب أدِيب'),
  ('manage_deebo', 'ديبو'),
  ('view_site_stats', 'إحصائيات الزوّار'),
  ('use_qr_generator', 'مولّد الباركود'),
  ('oversee_qr', 'إشراف الباركود'),
  ('oversee_irfan', 'إشراف عِرفان'),
  ('manage_website', 'سجلّ البريد'),
  ('manage_permissions', 'الصلاحيات والسلطة'),
  ('use_portal', 'بوّابة أدِيب'), ('work_vision', 'فريق الرؤية');
insert into role_permissions (role_name, permission_id)
select v.r, p.id from (values
  ('club_president','view_members'), ('executive_council_president','view_members'), ('hr_committee_leader','view_members'), ('qa_committee_leader','view_members'),
  ('club_president','view_suspended_members'), ('executive_council_president','view_suspended_members'), ('hr_committee_leader','view_suspended_members'), ('hr_admin_member','view_supervised_members'),
  ('qa_admin_member','view_supervised_members'), ('club_president','manage_member_data'), ('club_president','view_birthdays'), ('executive_council_president','view_birthdays'),
  ('hr_committee_leader','view_birthdays'), ('hr_admin_member','view_birthdays'), ('club_president','view_warnings'), ('executive_council_president','view_warnings'),
  ('hr_committee_leader','view_warnings'), ('hr_admin_member','view_warnings'), ('club_president','manage_warnings'), ('executive_council_president','manage_warnings'),
  ('hr_committee_leader','manage_warnings'), ('hr_admin_member','manage_warnings'), ('club_president','decide_membership_exits'), ('executive_council_president','decide_membership_exits'),
  ('hr_committee_leader','decide_membership_exits'), ('club_president','manage_certificates'), ('executive_council_president','manage_certificates'), ('hr_committee_leader','manage_certificates'),
  ('hr_admin_member','manage_certificates'), ('club_president','manage_membership_applications'), ('executive_council_president','manage_membership_applications'), ('hr_committee_leader','manage_membership_applications'),
  ('hr_admin_member','manage_membership_applications'), ('exec_admin_member','manage_membership_applications'), ('club_president','view_friends'), ('executive_council_president','view_friends'),
  ('club_president','view_own_membership'), ('executive_council_president','view_own_membership'), ('hr_committee_leader','view_own_membership'), ('hr_admin_member','view_own_membership'),
  ('qa_committee_leader','view_own_membership'), ('qa_admin_member','view_own_membership'), ('exec_admin_member','view_own_membership'), ('committee_leader','view_own_membership'),
  ('department_head','view_own_membership'), ('deputy_committee_leader','view_own_membership'), ('committee_member','view_own_membership'), ('club_president','assign_positions'),
  ('executive_council_president','assign_positions'), ('hr_committee_leader','assign_positions'), ('qa_committee_leader','assign_positions'), ('club_president','assign_unit_members'),
  ('executive_council_president','assign_unit_members'), ('hr_committee_leader','assign_unit_members'), ('qa_committee_leader','assign_unit_members'), ('club_president','manage_department'),
  ('executive_council_president','manage_department'), ('hr_committee_leader','manage_department'), ('department_head','manage_department'), ('club_president','manage_committee_members'),
  ('executive_council_president','manage_committee_members'), ('hr_committee_leader','manage_committee_members'), ('hr_admin_member','manage_committee_members'), ('committee_leader','manage_committee_members'),
  ('department_head','manage_committee_members'), ('deputy_committee_leader','manage_committee_members'), ('club_president','manage_positions'), ('executive_council_president','manage_positions'),
  ('hr_committee_leader','manage_positions'), ('club_president','manage_tasks'), ('executive_council_president','manage_tasks'), ('hr_committee_leader','manage_tasks'),
  ('qa_committee_leader','manage_tasks'), ('committee_leader','manage_tasks'), ('department_head','manage_tasks'), ('deputy_committee_leader','manage_tasks'),
  ('committee_leader','run_for_election'), ('department_head','run_for_election'), ('deputy_committee_leader','run_for_election'), ('committee_member','run_for_election'),
  ('club_president','view_election_candidates'), ('executive_council_president','view_election_candidates'), ('hr_committee_leader','view_election_candidates'), ('hr_admin_member','view_election_candidates'),
  ('qa_committee_leader','view_election_candidates'), ('club_president','manage_elections'), ('executive_council_president','manage_elections'), ('hr_committee_leader','manage_elections'),
  ('club_president','view_leader_evaluation_results'), ('executive_council_president','view_leader_evaluation_results'), ('hr_committee_leader','view_leader_evaluation_results'), ('qa_committee_leader','view_leader_evaluation_results'),
  ('club_president','manage_leader_evaluation'), ('executive_council_president','manage_leader_evaluation'), ('hr_committee_leader','manage_leader_evaluation'), ('club_president','view_leader_evaluation_participation'),
  ('executive_council_president','view_leader_evaluation_participation'), ('hr_committee_leader','view_leader_evaluation_participation'), ('qa_committee_leader','view_leader_evaluation_participation'), ('club_president','view_leader_evaluation_ballots'),
  ('executive_council_president','view_leader_evaluation_ballots'), ('club_president','draft_vision'), ('executive_council_president','draft_vision'), ('qa_committee_leader','draft_vision'),
  ('qa_admin_member','draft_vision'), ('club_president','manage_vision'), ('executive_council_president','manage_vision'), ('club_president','manage_regulations'),
  ('executive_council_president','manage_regulations'), ('club_president','issue_statements'), ('executive_council_president','issue_statements'), ('club_president','manage_volunteering'),
  ('executive_council_president','manage_volunteering'), ('hr_committee_leader','manage_volunteering'), ('hr_admin_member','manage_volunteering'), ('exec_admin_member','manage_volunteering'),
  ('club_president','manage_activities'), ('club_president','manage_surveys'), ('executive_council_president','manage_surveys'), ('hr_committee_leader','manage_surveys'),
  ('qa_committee_leader','manage_surveys'), ('committee_leader','manage_surveys'), ('department_head','manage_surveys'), ('deputy_committee_leader','manage_surveys'),
  ('adeeb_admin','manage_surveys'), ('club_president','manage_contact'), ('executive_council_president','manage_contact'), ('exec_admin_member','manage_contact'),
  ('adeeb_admin','manage_contact'), ('club_president','manage_sponsors'), ('club_president','write_news'), ('club_president','manage_news'),
  ('club_president','manage_library'), ('club_president','manage_radio'), ('club_president','manage_works'), ('club_president','manage_faq'),
  ('club_president','manage_achievements'), ('club_president','manage_announcements'), ('exec_admin_member','manage_announcements'), ('club_president','manage_games'),
  ('executive_council_president','manage_games'), ('club_president','manage_deebo'), ('club_president','view_site_stats'), ('executive_council_president','view_site_stats'),
  ('hr_committee_leader','view_site_stats'), ('qa_committee_leader','view_site_stats'), ('adeeb_admin','view_site_stats'), ('club_president','use_qr_generator'),
  ('executive_council_president','use_qr_generator'), ('adeeb_admin','use_qr_generator'), ('adeeb_admin','oversee_qr'), ('adeeb_admin','oversee_irfan'),
  ('club_president','manage_website'), ('club_president','manage_permissions')
) v(r, k) join permissions p on p.permission_key = v.k;
insert into role_permissions (role_name, permission_id) select 'exec_committee_leader', id from permissions
 where permission_key in ('assign_positions','assign_unit_members','manage_surveys','manage_tasks','view_election_candidates','view_leader_evaluation_participation',
  'view_leader_evaluation_results','view_members','view_own_membership','view_site_stats','manage_announcements','manage_contact','manage_membership_applications','manage_volunteering');
insert into position_authority (role_name) values ('club_president'), ('executive_council_president'), ('hr_committee_leader'), ('qa_committee_leader'), ('exec_committee_leader');
create trigger trg_sync_assign_positions_key after insert or delete or update on position_authority for each row execute function sync_assign_positions_key();

-- شخصٌ لكلّ مقعد: اسمُه مقعدُه (`committee_leader@c4`)، ومعهم عضوٌ بلا مقعد ومن انتهت عضويّتُه
create function public.seat(p_role text, p_c integer default null, p_d integer default null, p_name text default null) returns uuid language plpgsql as $$
declare v uuid := gen_random_uuid();
begin
  insert into auth.users values (v);
  insert into profiles (id, full_name, joined_date) values (v, coalesce(p_name, p_role || coalesce('@c' || p_c, '@d' || p_d, '')), '2025-09-01');
  if p_role <> '' then insert into user_roles (user_id, role_name, committee_id, department_id) values (v, p_role, p_c, p_d); end if;
  return v;
end $$;
select seat('club_president'), seat('executive_council_president'), seat('hr_committee_leader', 22), seat('hr_admin_member', 22), seat('qa_committee_leader', 23),
  seat('qa_admin_member', 23), seat('exec_committee_leader', 37), seat('exec_admin_member', 37), seat('adeeb_admin'), seat('', null, null, 'بلا مقعد');
select seat('department_head', null, d.id) from departments d;
select seat(r, c.id) from committees c, unnest(array['committee_leader', 'deputy_committee_leader', 'committee_member']) r where c.department_id is not null;

-- جداولُ الغرف التي يكتب فيها المتصفّح مباشرةً، بسياساتها الحيّة: الكتابةُ لا يردّها إلّا القاعدة
do $$ declare t record; begin
  for t in select * from (values ('faq','manage_faq'), ('works','manage_works'), ('sponsors','manage_sponsors'), ('achievements','manage_achievements'),
    ('radio_shows','manage_radio'), ('announcements','manage_announcements'), ('activities','manage_activities'), ('deebo_knowledge','manage_deebo'),
    ('site_settings','manage_website')) x(tab, k)
  loop
    execute format('create table public.%I (id serial primary key, body text)', t.tab);
    execute format('alter table public.%I enable row level security', t.tab);
    execute format('grant all on public.%I to authenticated; grant usage on sequence public.%I to authenticated', t.tab, t.tab || '_id_seq');
  end loop;
end $$;
