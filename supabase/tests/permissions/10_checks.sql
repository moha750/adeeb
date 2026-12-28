-- **الترحيلُ وحده**: لا يتغيّر شيءٌ في يومه، ثمّ يعمل النطاقُ والبابُ والحمايةُ والسجلّ.
\set QUIET on
create function ok(p boolean, p_what text) returns void language plpgsql as $$
begin if p is not true then raise exception 'سقط: %', p_what; end if; raise notice 'نجح: %', p_what; end $$;
create function who(p text) returns uuid language plpgsql stable as $$
declare v uuid := (select id from profiles where full_name = p);
begin if v is null then raise exception 'لا حساب باسم %', p; end if; return v; end $$;
create function put(p_key text, p_after text[], p_actor text default 'club_president') returns jsonb language sql as $$
  select set_permission_grants(who(p_actor), p_key, (select coalesce(array_agg(grant_text(role_name, committee_id, department_id)), '{}')
    from role_permissions rp join permissions p on p.id = rp.permission_id where permission_key = p_key), p_after) $$;
begin;
-- ١) المنحُ القائمة كلُّها بلا نطاق، فمن حملها بقي يحملها
select ok(not exists (select 1 from user_roles ur join role_permissions rp using (role_name) join permissions p on p.id = rp.permission_id
  where not check_user_permission(ur.user_id, p.permission_key)), 'لا أحد يفقد شيئًا بالترحيل');
select ok(not exists (select 1 from user_roles ur cross join permissions p where permission_key not in ('use_portal', 'work_vision')
  and check_user_permission(ur.user_id, p.permission_key) and not exists (select 1 from role_permissions rp where rp.role_name = ur.role_name and rp.permission_id = p.id)), 'ولا يكسب أحد');
-- ٢) النطاق
select ok((put('manage_sponsors', array['club_president', 'committee_leader@c4', 'deputy_committee_leader@d2'])->>'ok')::boolean, 'حفظ منحة بنطاق');
select ok(check_user_permission(who('committee_leader@c4'), 'manage_sponsors') and not check_user_permission(who('committee_leader@c5'), 'manage_sponsors'), 'قائد السفراء يحملها، وقائد التصوير لا');
select ok(check_user_permission(who('deputy_committee_leader@c1'), 'manage_sponsors') and not check_user_permission(who('deputy_committee_leader@c2'), 'manage_sponsors'), 'نطاق القسم يشمل لجانه وحدها');
select ok((select count(*) = 4 from notification_capability_holders('manage_sponsors')), 'الإشعار يصل إلى حامليها وحدهم');
update user_roles set is_active = false where user_id = who('committee_leader@c4');
select ok(not check_user_permission(who('committee_leader@c4'), 'manage_sponsors'), 'من ترك مقعده فقدها');
-- ٣) البابُ وحرّاسُه
select ok(not (put('manage_faq', array['club_president', 'committee_member'], 'committee_leader@c5')->>'ok')::boolean, 'من لا يدير الصلاحيات لا يغيّرها');
select ok(not (put('manage_permissions', array['executive_council_president'])->>'ok')::boolean, 'لا تُسحب إدارة الصلاحيات من الرئيس');
select ok(not (put('manage_faq', array['club_president', 'hr_committee_leader@c22'])->>'ok')::boolean, 'منصب في مكان واحد لا نطاق له');
select ok(not (put('manage_faq', array['department_head@c4'])->>'ok')::boolean, 'المنسّق نطاقه قسم لا لجنة');
select ok(not (put('manage_faq', array['committee_leader@c999'])->>'ok')::boolean and not (put('manage_faq', array['x''; drop'])->>'ok')::boolean, 'لجنة أو منصب غير موجود يُردّ');
select ok(not (set_permission_grants(who('club_president'), 'manage_faq', array['committee_member'], array['club_president'])->>'ok')::boolean, 'من فتح النافذة على حال قديمة لا يكتب فوق غيره');
select ok((select count(*) = 1 and bool_and(changed_by = who('club_president') and added = array['committee_leader@c4', 'deputy_committee_leader@d2'] and removed = '{}') from permission_changes), 'السجل كتب ما نجح وحده');
-- ٤) ما كان محفورًا
delete from role_permissions using permissions p where p.id = permission_id and permission_key = 'assign_positions' and role_name = 'qa_committee_leader';
update position_authority set target_roles = '{x}' where role_name = 'qa_committee_leader';
select ok(not check_user_permission(who('qa_committee_leader@c23'), 'assign_positions'), 'سحب «تعيين المناصب» يثبت ولو عُدّلت السلطة');
select ok(can_decide_membership_exit(who('hr_committee_leader@c22'), who('committee_member@c5')) and not can_decide_membership_exit(who('hr_committee_leader@c22'), who('executive_council_president'))
  and not can_decide_membership_exit(who('committee_leader@c5'), who('committee_member@c5')), 'طلبات الخروج كما كانت');
-- ٥) المتصفّح لا يبلغ شيئًا من ذلك
select ok(not has_table_privilege('authenticated', 'permission_changes', 'select') and not has_table_privilege('anon', 'permission_changes', 'select')
  and not has_function_privilege('authenticated', 'set_permission_grants(uuid,text,text[],text[])', 'execute')
  and not has_function_privilege('authenticated', 'can_change_credentials(uuid,uuid)', 'execute')
  and not has_function_privilege('anon', 'credential_targets(uuid)', 'execute'), 'السجل والحفظ والحماية للخادم وحده');
rollback;
