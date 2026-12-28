-- **اختياراتُ محمد في الصلاحيات** (٢٠٢٦-١٢-٢٨): راجع الخمسين واحدةً واحدة، فتغيّر منها ثلاثٌ وعشرون وبقي سائرُها كما هو.
--
-- **يغيّر من يصل إلى ماذا في الموقع الحيّ، فلا يُطبَّق إلّا بكلمته.** ويُطبَّق بعد `permissions_01_range` ونشر الكود معه، لأنّ
-- «بيانات الدخول» هنا تتّسع، وحمايتُها في ذاك الترحيل وفي `updateCredentials`.
--
-- ومقعدُ قائد الإدارة التنفيذية (`exec_leader_01_seat`) قبله: يُطبَّق بعد النشر (محمد ٢٠٢٦-١٢-٢١) ثمّ هذا.
--
-- يمرّ من الباب نفسِه (`set_permission_grants`) فيُكتب كلُّ تغييرٍ في السجلّ باسم رئيس أدِيب: القرارُ قرارُه. وتكرارُه لا يغيّر شيئًا.
-- وقائدُ الإدارة التنفيذية (مقعدٌ لم يكن في صفحة الاختيار) يبقى على ما أعطاه ترحيلُه، ويُضاف حيث أُعطي كلُّ أعضاء أدِيب.
-- وما نُزّل (`@c4` لجنة، `@d4` قسم) أرقامُ `committees` و`departments`.
do $$
declare
  v_actor uuid := (select user_id from public.user_roles where role_name = 'club_president' and is_active and not is_acting limit 1);
  v record;
  v_before text[];
  v_res jsonb;
begin
  if not exists (select 1 from public.roles where role_name = 'exec_committee_leader') then raise exception 'طبِّق مقعد قائد الإدارة التنفيذية أوّلًا'; end if;
  if v_actor is null then raise exception 'لا رئيسَ لأدِيب في القاعدة'; end if;
  for v in select * from (values
    -- سجلّ الأعضاء
    ('view_members', array['club_president', 'executive_council_president', 'hr_committee_leader', 'qa_committee_leader', 'exec_admin_member']),
    -- بيانات الدخول
    ('manage_member_data', array['club_president', 'executive_council_president', 'hr_committee_leader', 'department_head@d4', 'committee_leader@c24', 'deputy_committee_leader@c24']),
    -- إهداء العضوية
    ('manage_membership_applications', array['club_president', 'executive_council_president', 'hr_committee_leader', 'hr_admin_member']),
    -- أصدقاء أدِيب
    ('view_friends', array['club_president', 'executive_council_president', 'hr_committee_leader', 'hr_admin_member']),
    -- تعيين المناصب
    ('assign_positions', array['club_president', 'executive_council_president', 'hr_committee_leader']),
    -- قسمي
    ('manage_department', array['club_president', 'executive_council_president', 'hr_committee_leader', 'hr_admin_member', 'department_head']),
    -- متابعة الرؤية
    ('manage_vision', array['club_president', 'executive_council_president', 'qa_committee_leader']),
    -- الفعاليات
    ('manage_activities', array['club_president', 'executive_council_president', 'department_head@d2', 'committee_leader@c1', 'deputy_committee_leader@c1']),
    -- الاستبيانات
    ('manage_surveys', array['club_president', 'executive_council_president', 'hr_committee_leader', 'hr_admin_member', 'qa_committee_leader', 'qa_admin_member', 'exec_committee_leader', 'exec_admin_member', 'department_head', 'committee_leader', 'deputy_committee_leader', 'committee_member', 'adeeb_admin']),
    -- الشركاء
    ('manage_sponsors', array['club_president', 'executive_council_president', 'department_head@d2', 'department_head@d4', 'committee_leader@c4', 'deputy_committee_leader@c4']),
    -- كتابة الأخبار
    ('write_news', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18', 'committee_member@c18']),
    -- إدارة الأخبار
    ('manage_news', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18']),
    -- المكتبة
    ('manage_library', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18']),
    -- الإذاعة
    ('manage_radio', array['club_president', 'executive_council_president', 'department_head@d3', 'committee_leader@c2', 'committee_leader@c3', 'deputy_committee_leader@d3']),
    -- الأعمال
    ('manage_works', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18']),
    -- الأسئلة الشائعة
    ('manage_faq', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18']),
    -- الإحصاءات
    ('manage_achievements', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c18', 'deputy_committee_leader@c18']),
    -- اللوحة الإعلانية
    ('manage_announcements', array['club_president', 'executive_council_president', 'exec_admin_member']),
    -- ألعاب أدِيب
    ('manage_games', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c24', 'deputy_committee_leader@c24']),
    -- ديبو
    ('manage_deebo', array['club_president', 'executive_council_president']),
    -- إحصائيات الزوّار
    ('view_site_stats', array['club_president', 'executive_council_president', 'hr_committee_leader', 'qa_committee_leader', 'exec_admin_member', 'department_head@d4', 'committee_leader@c18', 'committee_leader@c24', 'deputy_committee_leader@d4', 'adeeb_admin']),
    -- مولّد الباركود
    ('use_qr_generator', array['club_president', 'executive_council_president', 'hr_committee_leader', 'hr_admin_member', 'qa_committee_leader', 'qa_admin_member', 'exec_committee_leader', 'exec_admin_member', 'department_head', 'committee_leader', 'deputy_committee_leader', 'committee_member', 'adeeb_admin']),
    -- سجلّ البريد
    ('manage_website', array['club_president', 'executive_council_president', 'department_head@d4', 'committee_leader@c24', 'deputy_committee_leader@c24'])
  ) as t(permission_key, grants)
  loop
    select coalesce(array_agg(public.grant_text(rp.role_name, rp.committee_id, rp.department_id)), '{}') into v_before
      from public.role_permissions rp join public.permissions p on p.id = rp.permission_id
     where p.permission_key = v.permission_key;
    v_res := public.set_permission_grants(v_actor, v.permission_key, v_before,
      v.grants || case when 'exec_committee_leader' = any (v_before) then array['exec_committee_leader'] else '{}'::text[] end);
    if not (v_res->>'ok')::boolean then raise exception '%: %', v.permission_key, v_res->>'message'; end if;
  end loop;
end $$;
