-- مشرفو الموارد البشرية يصدرون شهادات الخبرة (محمد ٢٠٢٦-١٢-٠٥): كانت لرئيس أدِيب والرئيس التنفيذي وقائد الموارد وحدهم.
-- والنطاقُ لا يتّسع بهذا: `can_issue_certificate` تشترط `member_within_reach`، فيصدر المشرفُ لمن في نطاقه وحده، كالإنذارات.
-- طُبّق على الحيّة بكلمته في اليوم نفسِه.
insert into public.role_permissions (role_name, permission_id)
select 'hr_admin_member', p.id from public.permissions p
where p.permission_key = 'manage_certificates'
  and not exists (select 1 from public.role_permissions rp where rp.role_name = 'hr_admin_member' and rp.permission_id = p.id);
