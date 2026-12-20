-- **قائدا الموارد والضمان يُديران الاستبيانات** (طلب محمد ٢٠٢٦-١٢-١٨).
-- كانت قدرةُ `manage_surveys` عند الرئيسين والمنسّقين وقادة اللجان ونوّابهم وحساب أَدِيب، وخلا منها
-- قائدا الإدارتين الرقابيّتين وهما فوق قادة اللجان في الهيكل. والقدرةُ للمقعد لا للشخص: من يشغله يُنشئ
-- استبياناته ويرى ما شورك معه، ولا يرى استبيانات غيره إلّا بمشاركة (`survey_access_list`).
insert into role_permissions (role_name, permission_id)
select r, p.id
  from permissions p, unnest(array['hr_committee_leader', 'qa_committee_leader']) r
 where p.permission_key = 'manage_surveys'
on conflict do nothing;
