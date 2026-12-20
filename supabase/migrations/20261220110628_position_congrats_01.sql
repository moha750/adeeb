-- تهنئةُ كلّ منصب (محمد ٢٠٢٦-١٢-١٩ / ١٢-٢٠): كلُّ منصبٍ يتقلّده العضو له بوستُ تهنئةٍ برمزٍ سرّيّ (`/welcome/<رمز>`)،
-- تعيينًا أو تكليفًا أو فوزًا، ولو نزل إليه من منصبٍ أعلى. ولا تهنئةَ لمقعد «عضو» في لجنة، ولا لحساب أدِيب (مؤسّسةٌ لا شخص).
-- يُفتح من «مسيرتي في أدِيب» بزرّ «افتح» على سطر المنصب، ومن جرس الإسناد وبريده.
-- يُطبَّق بعد `20261220110417_membership_welcome_01` (يرقّعان الموضعَ نفسَه في `assign_position`، وكلٌّ يُبقي ما يحتاجه الآخر).
-- طُبّق بكلمة محمد (٢٠٢٦-١٢-٢٠).

-- ١) الصفحات: صفٌّ لكلّ تقلّد. الاسمُ والجنسُ يُقرآن من الحساب ساعةَ الفتح (فيتبعان تصحيحَه)، والرتبةُ والوحدةُ تُحفظان يومَ التقلّد
--    لأنّ صفَّ الإسناد قد يُعاد تفعيلُه لاحقًا فيتغيّر.
create table if not exists public.position_congrats (
  token         text primary key default replace(gen_random_uuid()::text, '-', ''),
  user_role_id  integer references public.user_roles(id) on delete cascade,
  user_id       uuid not null references public.profiles(id) on delete cascade,
  role_name     text not null,
  unit_name     text,
  occasion      text not null check (occasion in ('seat', 'acting', 'win')),
  created_at    timestamptz not null default now()
);
create index if not exists position_congrats_user_idx on public.position_congrats (user_id);
create index if not exists position_congrats_role_idx on public.position_congrats (user_role_id, created_at desc);
-- يقرؤها الخادمُ بمفتاح الخدمة وحده (الصفحةُ العلنيّة برمزها، و«مسيرتي» لصاحبها): لا سياسةَ لأحد
alter table public.position_congrats enable row level security;
revoke all on table public.position_congrats from anon, authenticated;

-- ٢) صانعُ التهنئة لصفّ إسناد: يردّ رمزَها، أو `null` لمقعدٍ لا تهنئةَ له. المناسبةُ من الصفّ نفسِه (التكليف)، ومن ساعة الفوز:
--    بابُ الانتخاب مفتوح (`adeeb.via_election`) وانتخابُ هذا المقعد أُعلن فائزُه الآن وهو صاحبُ الصفّ. فالتعيينُ على مقعدٍ متعثّر
--    (يفتح البابَ نفسَه بلا فائز) تعيين. وإلّا فتعيين. داخليّةٌ لا تُنادى من المتصفّح (لا منحَ لأحد).
create or replace function public._position_congrats(p_user_role_id integer)
 returns text
 language plpgsql
 security definer
 set search_path to 'public', 'pg_temp'
as $function$
declare
  r user_roles%rowtype;
  v_token text;
begin
  select * into r from user_roles where id = p_user_role_id;
  if r.id is null or r.role_name in ('committee_member', 'adeeb_admin') then
    return null;
  end if;
  insert into position_congrats (user_role_id, user_id, role_name, unit_name, occasion)
  values (r.id, r.user_id, r.role_name,
          coalesce((select committee_name_ar from committees where id = r.committee_id),
                   (select name_ar from departments where id = r.department_id)),
          case when r.is_acting then 'acting'
               when coalesce(current_setting('adeeb.via_election', true), '') = 'on'
                and exists (select 1 from elections e join election_candidates c on c.id = e.winner_candidate_id
                            where c.user_id = r.user_id and e.target_role_name = r.role_name
                              and e.target_committee_id is not distinct from r.committee_id
                              and (r.committee_id is not null or e.target_department_id is not distinct from r.department_id)
                              and e.winner_declared_at = now()) then 'win'
               else 'seat' end)
  returning token into v_token;
  return v_token;
end;
$function$;
revoke all on function public._position_congrats(integer) from public, anon, authenticated;

-- ٣) الإسنادُ والتكليفُ يصنعان التهنئةَ ساعةَ إشعارهما، ويحملان رمزَها في حقائقه (`congrats`) فيفتحها الجرسُ والبريد.
--    يُعدَّل التعريفُ الحيّ في موضعٍ واحد بدل نسخ الدالّتين كلّهما، ويرفض إن لم يجد موضعه.
do $mig$
declare d text;
begin
  -- الإسناد: إشعارُه لا يقع إلّا لمن لم يكن في المقعد، فلا تهنئةَ لما لم يتغيّر
  d := pg_get_functiondef('public.assign_position(uuid,uuid,text,integer,integer,boolean,text,boolean)'::regprocedure);
  if position('_position_congrats' in d) = 0 then
    d := replace(d,
      $a$'viaElection', coalesce(current_setting('adeeb.via_election', true), '') = 'on',$a$,
      $b$'viaElection', coalesce(current_setting('adeeb.via_election', true), '') = 'on',
             -- تهنئةُ المنصب: رمزُ بوستها (٢٠٢٦-١٢-٢٠)
             'congrats', _position_congrats(v_new_id),$b$);
    if position('_position_congrats' in d) = 0 then
      raise exception 'assign_position: لم يُعثر على موضع viaElection';
    end if;
    execute d;
  end if;

  -- التكليف
  d := pg_get_functiondef('public.assign_acting(uuid,uuid,text,integer,integer,date,boolean,text)'::regprocedure);
  if position('_position_congrats' in d) = 0 then
    d := replace(d,
      $a$'userId', p_user,$a$,
      $b$'userId', p_user,
           -- تهنئةُ التكليف: رمزُ بوستها (٢٠٢٦-١٢-٢٠)
           'congrats', _position_congrats(v_new),$b$);
    if position('_position_congrats' in d) = 0 then
      raise exception 'assign_acting: لم يُعثر على موضع userId';
    end if;
    execute d;
  end if;

  -- الفوز: جرسُه «فزتَ بمقعد …» من سجلّ الانتخاب، لا من الإسناد. والإسنادُ (ومعه التهنئة) يقع قبل قيد الإعلان في المعاملة نفسِها،
  -- فيُقرأ رمزُها هنا بساعتها
  d := pg_get_functiondef('public.election_audit_notify()'::regprocedure);
  if position('congrats' in d) = 0 then
    d := replace(d,
      $a$  if k = 'votes_voided' then$a$,
      $b$  -- تهنئةُ الفوز: رمزُ بوستها (٢٠٢٦-١٢-٢٠)
  if k = 'winner_declared' and v_u is not null then
    f := f || jsonb_build_object('congrats',
      (select pc.token from position_congrats pc
        where pc.user_id = v_u and pc.occasion = 'win' and pc.created_at = now()
        order by pc.token limit 1));
  end if;

  if k = 'votes_voided' then$b$);
    if position('congrats' in d) = 0 then
      raise exception 'election_audit_notify: لم يُعثر على موضع votes_voided';
    end if;
    execute d;
  end if;
end
$mig$;

-- ٤) المناصبُ القائمةُ والماضية قبل الميزة تأخذ تهنئاتِها بلا جرس، بيوم تقلّدها، فلا يبقى في «مسيرتي» منصبٌ بلا «افتح».
--    والفوزُ يُعرف من الانتخاب: فائزُه صاحبُ الصفّ بمقعده، وإسنادُه وقع ساعةَ الإعلان.
insert into public.position_congrats (user_role_id, user_id, role_name, unit_name, occasion, created_at)
select ur.id, ur.user_id, ur.role_name,
       coalesce(c.committee_name_ar, d.name_ar),
       case when ur.is_acting then 'acting'
            when exists (select 1 from public.elections e join public.election_candidates ec on ec.id = e.winner_candidate_id
                         where ec.user_id = ur.user_id and e.target_role_name = ur.role_name
                           and e.target_committee_id is not distinct from ur.committee_id
                           and (ur.committee_id is not null or e.target_department_id is not distinct from ur.department_id)
                           and e.winner_declared_at = ur.assigned_at) then 'win'
            else 'seat' end,
       coalesce(ur.assigned_at, now())
from public.user_roles ur
left join public.committees c  on c.id = ur.committee_id
left join public.departments d on d.id = ur.department_id
where ur.role_name not in ('committee_member', 'adeeb_admin')
  and not exists (select 1 from public.position_congrats pc where pc.user_role_id = ur.id);
