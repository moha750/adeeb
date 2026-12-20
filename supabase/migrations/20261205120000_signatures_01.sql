-- ══ التواقيع (١): يوقّع الإنذارَ شاغلُ المقعد يومَ صدوره (قرار محمد ٢٠٢٦-١٢-٠٥) ════════════════════════════
--
-- كانت ورقةُ الإنذار (`public/templates/warning.png`) صورةً تامّةً محفورٌ فيها اسمان ومسمّيان وتوقيعان بخطّ اليد: قائدةُ
-- الموارد البشريّة السابقة ورئيسُ أدِيب. فكلُّ إنذارٍ يصدر اليوم يحمل اسمَ من غادرت مقعدها وتوقيعَها. والقرار:
--
-- 1. **الورقةُ بلا أسماءٍ ولا تواقيع** (رُسمت من جديد: «التذكرة»، `lib/warnings/sheet.ts`).
-- 2. **يوقّعه من أصدره، وقائدُ إدارة الموارد البشريّة** (القاعدةُ المعتمدة ٢٠٢٦-١٢-٠٥، بعد أن رأتها الموارد البشريّة):
--    - المُصدِرُ (`member_warnings.issued_by`) في جهة البداية، والقائدُ (`hr_committee_leader`) في الطرف الآخر؛
--    - **وإن أصدره القائدُ نفسُه وقّع وحده** (لا يوقّع الورقةَ اسمٌ واحدٌ مرّتين)؛
--    - **ولا يوقّع الرئيسان** (`club_president`، `executive_council_president`) **إلّا ما أصدراه بأنفسهما**: كان رئيسُ أدِيب يوقّع
--      كلَّ إنذارٍ لأنّ اسمه محفورٌ في القالب، لا لأنّه أصدره.
--    ومسمّى المُصدِر من مقعده يومَ الإصدار: مشرفُ الموارد البشريّة (`hr_admin_member`) أو أحدُ الرئيسين، بجنس شاغله وبـ«تكليفًا»
--    للمكلَّف (من التوأم `position_title`، لا وصلًا يدويًّا)، كمسمّى القائد سواءً.
-- 3. **كلُّ شاغلِ مقعدٍ موقِّعٍ يرفع توقيعَه مرّةً من حسابه** (`signature_files`): خاصٌّ به، في دلو R2 المغلق نفسِه الذي لمرفقات
--    الاستبيان، تحت `signatures/<صاحبه>/<uuid>.png`، ولا يظهر إلّا على ورقةٍ وقّعها هو.
-- 4. **الإنذارُ يحفظ من وقّعه يومَ صدر** (`member_warning_signers`): الاسمُ والمسمّى كما قيلا، والتوقيعُ كما كان. فمن نزّل
--    إنذارًا قديمًا بعد عامٍ رأى موقّعي يومه لا موقّعي اليوم.
--
-- **التثبيتُ في القاعدة لا في الخادم**: مشغِّلٌ بعد الإدراج على `member_warnings` (`_freeze_warning_signers`)، فلا يصدر
-- إنذارٌ من أيّ طريقٍ بلا موقّعيه، ولم تُمسّ `issue_warning` (أحدثُ تعريفٍ لها في `20261010123651_security_03…`).
--
-- **لا يصدر إنذارٌ وأحدُ موقّعيه الحاضرين بلا توقيعٍ مرفوع** (قرار محمد ٢٠٢٦-١٢-٠٥، بعد البناء الأوّل): ورقةٌ تحمل اسمَ
-- موقّعٍ بلا توقيعه ورقةٌ ناقصةٌ تخرج إلى العضو. فالمُطلِقُ نفسُه يرفض الإدراجَ برمز `ADSIG` (والمُصدِرُ يرى السببَ قبل أن يضغط:
-- `warning_signing_readiness`)، ومن أيّ طريقٍ جاء الإدراج. ويُنبَّه القائدُ ليرفع توقيعَه إن كان هو الناقص (من الخادم:
-- الرفضُ يطوي ما في المعاملة، فلا يُكتب إشعارٌ من داخلها). وتعثُّرُ التثبيت نفسِه يرفض الإصدارَ كذلك: لا إنذارَ بلا موقّعيه.
--
-- **أمّا المقعدُ الشاغر فلا يمنع**: إن لم يكن في قيادة الموارد البشريّة أحدٌ صدر الإنذار. وكيف يظهر على الورقة لم يُحسم بعد،
-- وموضعُه واحدٌ في `_warning_signers_for`.
--
-- **الإنذاراتُ السابقة لهذا الملفّ بلا صفوف موقّعين**، ولا يُخترع لها موقّعٌ بأثرٍ رجعيّ. فمن رسم ورقتَها سقط إلى ما يقرّره
-- المالكُ لاحقًا (`warning_signers_of` تقول `frozen: false`).
--
-- **ملفُّ التوقيع لا يُحذف ما دام إنذارٌ يشير إليه**: المفتاحُ الأجنبيّ `on delete restrict`، والدوالُّ لا تحذف من القديم إلّا
-- ما لا يشير إليه إنذار، وتعيد مساراتِه ليحذفها الخادمُ من الدلو. فالاستبدالُ لا يُبقي قديمًا إلّا ما وقّع به إنذار.
--
-- **الأمن** (CLAUDE.md §2): الجدولان بلا كتابةٍ ولا قراءةٍ من المتصفّح؛ دوالُّ صاحب التوقيع تقرأ الفاعلَ من `auth.uid()`
-- وتُمنح لـ`authenticated`؛ وقارئُ موقّعي الإنذار يأخذ فاعلًا مُعاملًا فلا يُمنح إلّا لـ`service_role`، ويسأل `can_view_warnings_of`
-- (السياسةُ نفسُها التي تحرس قراءةَ `member_warnings`)، فلا يُصكّ رابطُ توقيعٍ إلّا لمن يرى الإنذار.

-- ══ ٠) البنية ══════════════════════════════════════════════════════════════════════════════════════════════

-- **ملفّاتُ التواقيع**: الحاليُّ لكلّ شخص صفٌّ واحد (`retired_at` فارغ)، وما استُبدل يبقى ما دام إنذارٌ يشير إليه.
-- والمسارُ مقيَّدٌ بصاحبه، ولا يُعاد استعمالُه. والصاحبُ يُفرَغ إن حُذف حسابه، ويبقى الملفُّ لما وقّع به من إنذارات.
create table if not exists public.signature_files (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete set null,
  path       text not null unique,
  size       integer not null check (size > 0 and size <= 2097152),
  created_at timestamptz not null default now(),
  retired_at timestamptz,
  constraint signature_files_path_shape check (
    path ~ '^signatures/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$'
    and (user_id is null or split_part(path, '/', 2) = user_id::text)
  )
);
create unique index if not exists signature_files_one_current on public.signature_files (user_id) where retired_at is null;
create index if not exists idx_signature_files_user on public.signature_files (user_id);
comment on table public.signature_files is
  'تواقيعُ شاغلي المقاعد الموقِّعة: الملفُّ في دلو R2 المغلق (signatures/<صاحبه>/<uuid>.png)، يُقرأ برابطٍ موقَّعٍ يصكّه الخادم. الحاليُّ retired_at فارغ.';

-- **موقّعو الإنذار يومَ صدر**: صفّان (المُصدِرُ ثمّ القائد) أو صفٌّ واحد (أصدره القائد)، يُكتبان في المشغِّل ولا يُعدَّلان.
-- `seat` موضعُ التوقيع على الورقة لا الدور: `issuer` من أصدره، و`hr_leader` القائد (ولو كان هو المُصدِر). و`ord` جهتُه:
-- ١ جهةُ البداية، ٢ الطرفُ الآخر. و`role_name` الدورُ الذي وقّع به، فارغٌ لمُصدِرٍ لا يشغل مقعدًا موقِّعًا (صلاحيةٌ خاصّة).
-- و`title` لا يفرغ. و`user_id` و`name` و`signature_id` تقبل الفراغ لما لم يُحسم (المقعدُ الشاغر، «قرارُ محمد معلّق» في
-- `_warning_signers_for`)؛ واليومَ لا يُكتب صفٌّ إلّا لحاضرٍ بتوقيعه، فالمُطلِقُ يرفض الإنذارَ إن نقص توقيع.
create table if not exists public.member_warning_signers (
  warning_id   uuid not null references public.member_warnings(id) on delete cascade,
  seat         text not null check (seat in ('issuer', 'hr_leader')),
  ord          smallint not null check (ord in (1, 2)),
  role_name    text,
  user_id      uuid references public.profiles(id) on delete set null,
  name         text,
  title        text not null,
  acting       boolean not null default false,
  signature_id uuid references public.signature_files(id) on delete restrict,
  signed_at    timestamptz not null default now(),
  primary key (warning_id, seat),
  -- جهةٌ واحدةٌ لكلّ موقّع: لا يقف اثنان في جهة البداية
  constraint member_warning_signers_one_side unique (warning_id, ord)
);
create index if not exists idx_member_warning_signers_signature on public.member_warning_signers (signature_id);
create index if not exists idx_member_warning_signers_user on public.member_warning_signers (user_id);
comment on table public.member_warning_signers is
  'من وقّع كلَّ إنذارٍ يومَ صدر (يُثبَّت في مشغِّل الإدراج). الإنذاراتُ قبل 2026-12-05 بلا صفوف، ويسقط راسمُها إلى ما يقرّره المالك.';

alter table public.signature_files        enable row level security;
alter table public.member_warning_signers enable row level security;
-- لا قراءةَ ولا كتابةَ من المتصفّح البتّة: كلُّ شيءٍ بالدوالّ المفوَّضة أدناه أو بمفتاح الخدمة من الخادم.
-- والمنحُ يُنزع كلُّه لا بعضُه (كما في `tasks_05`): لا يبقى `truncate` ولا `references` ولا `trigger`.
revoke all on public.signature_files        from anon, authenticated;
revoke all on public.member_warning_signers from anon, authenticated;

-- **صفُّ الموقّعين لا يُعدَّل**: هو شهادةُ يومٍ مضى. إلّا أن يُفرَغ صاحبُه حين يُحذف حسابُه (`on delete set null`)، فذلك
-- تعديلٌ يُجريه المفتاحُ الأجنبيّ نفسُه، والاسمُ والمسمّى باقيان.
create or replace function public._warning_signers_immutable()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  if (new.warning_id, new.seat, new.ord, new.role_name, new.name, new.title, new.acting, new.signature_id, new.signed_at)
     is distinct from
     (old.warning_id, old.seat, old.ord, old.role_name, old.name, old.title, old.acting, old.signature_id, old.signed_at)
     or (new.user_id is distinct from old.user_id and new.user_id is not null) then
    raise exception 'موقّعو الإنذار يُثبَّتون يومَ صدوره ولا يُعدَّلون.';
  end if;
  return new;
end;
$$;
drop trigger if exists member_warning_signers_immutable on public.member_warning_signers;
create trigger member_warning_signers_immutable
  before update on public.member_warning_signers
  for each row execute function public._warning_signers_immutable();

-- ══ ١) المقاعدُ الموقِّعة وشاغلوها ════════════════════════════════════════════════════════════════════════

-- **الأدوارُ الموقِّعة** — موضعٌ واحد: من زاد دورًا زاده هنا (وفي `SIGNING_ROLES` في `lib/signatures/rules.ts`).
-- مَن شغل واحدًا منها رفع توقيعَه. والقائدُ يوقّع كلَّ إنذار، والثلاثةُ الباقون ما أصدروه وحده.
-- و`rank` يحسم من يشغل دورين يومَ الإصدار: القائدُ أوّلًا (فيوقّع وحده)، ثمّ المشرفُ لأنّ الإنذارَ عملُ إدارته، ثمّ الرئيسان.
-- والمسمّى الاحتياطيّ لا يُقال إلّا إن غاب صفُّ الدور من `roles`.
create or replace function public._signing_roles()
returns table(role_name text, rank smallint, fallback_title text)
language sql
immutable
set search_path to 'public', 'pg_temp'
as $$
  values ('hr_committee_leader'::text,       1::smallint, 'قائد إدارة الموارد البشرية'::text),
         ('hr_admin_member',                 2::smallint, 'مشرف الموارد البشرية'),
         ('executive_council_president',     3::smallint, 'الرئيس التنفيذي'),
         ('club_president',                  4::smallint, 'رئيس أدِيب');
$$;

-- **شاغلُ دورٍ موقِّعٍ الآن** (أو هذا الشخصُ فيه بعينه) — بطريقة `_task_holders` (`20261204120000_tasks_05_rules`): صفٌّ حيٌّ في
-- `user_roles` بالدور، والمكلَّفُ شاغل. ولا يُكلَّف على مقعدٍ مشغول (`20261010062323_acting_assignments`)، فالشاغلُ واحد؛ ولو
-- وُجد اثنان قُدِّم المكلَّفُ ثمّ الأحدثُ إسنادًا. والمسمّى من التوأم `position_title` بجنس الشاغل ووحدةِ إسناده، ثمّ توقيعُه الحاليّ.
-- لا صفَّ إن شغر الدور: المُنادي يقول مسمّى المقعد بنفسه.
create or replace function public._signing_holder(p_role text, p_user uuid default null)
returns table(user_id uuid, name text, title text, acting boolean, signature_id uuid)
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select ur.user_id,
         nullif(btrim(coalesce(p.full_name, '')), ''),
         public.position_title(r.role_name_ar, coalesce(c.committee_name_ar, d.name_ar), p.gender, ur.is_acting),
         coalesce(ur.is_acting, false),
         sf.id
  from public.user_roles ur
  join public.roles r            on r.role_name = ur.role_name
  join public.profiles p         on p.id = ur.user_id
  left join public.committees c  on c.id = ur.committee_id
  left join public.departments d on d.id = ur.department_id
  left join public.signature_files sf on sf.user_id = ur.user_id and sf.retired_at is null
  where ur.is_active and ur.role_name = p_role and (p_user is null or ur.user_id = p_user)
  order by ur.is_acting desc, ur.assigned_at desc nulls last
  limit 1;
$$;

-- **مسمّى الدور حين لا شاغلَ له** (مقعدُ القائد الشاغر): رتبتُه ووحدتُه البيتيّة بلا جنس، أو الاحتياطيّ.
create or replace function public._signing_seat_title(p_role text)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select coalesce(
    (select public.position_title(r.role_name_ar, hc.committee_name_ar, null, false)
     from public.roles r left join public.committees hc on hc.id = r.home_committee_id
     where r.role_name = p_role),
    (select s.fallback_title from public._signing_roles() s where s.role_name = p_role),
    p_role);
$$;

-- **أيّ دورٍ موقِّعٍ يشغله هذا الشخص الآن؟** — أعلاها رتبةً، أو فارغٌ إن لم يشغل شيئًا. منه يُعرف من يرفع توقيعًا، وبأيّ مسمّى
-- يوقّع ما أصدره.
create or replace function public._signing_role_of(p_user uuid)
returns text
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select s.role_name
  from public._signing_roles() s
  where p_user is not null
    and exists (select 1 from public.user_roles ur where ur.user_id = p_user and ur.is_active and ur.role_name = s.role_name)
  order by s.rank
  limit 1;
$$;

-- **موقّعو إنذارٍ يُصدره هذا الشخص الآن** — القاعدةُ كلُّها في موضعٍ واحد:
--   - أصدره القائد ⇒ صفٌّ واحد: القائدُ في جهة البداية (`hr_leader`، ١).
--   - أصدره مشرفٌ أو أحدُ الرئيسين ⇒ هو في جهة البداية (`issuer`، ١) بمسمّى دوره، والقائدُ في الطرف الآخر (`hr_leader`، ٢).
--   - مقعدُ القائد شاغرٌ ⇒ لا يتوقّف الإنذار، ويوقّعه المُصدِرُ وحده (مبدئيًّا: انظر «قرارُ محمد معلّق» أدناه).
--   - **مُصدِرٌ لا يشغل دورًا موقِّعًا** (صلاحيةُ إصدارٍ خاصّة، لا يمنحها النظامُ اليوم لغير الموارد البشريّة) ⇒ يوقّع باسمه ومسمّاه
--     العامّ (`position_title_of`) لأنّ القاعدةَ «من أصدره يوقّع»، لا لأنّ له مقعدًا؛ فإن لم يكن له مسمّى أصلًا لم يُخترع له،
--     ووقّع القائدُ وحده في جهة البداية.
create or replace function public._warning_signers_for(p_issuer uuid)
returns table(seat text, ord smallint, role_name text, user_id uuid, name text, title text, acting boolean, signature_id uuid)
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_role text := public._signing_role_of(p_issuer);
  v_lead_ord smallint := 1;
begin
  if v_role = 'hr_committee_leader' then
    return query
      select 'hr_leader'::text, 1::smallint, v_role, h.user_id, h.name,
             coalesce(h.title, public._signing_seat_title(v_role)), h.acting, h.signature_id
      from public._signing_holder(v_role, p_issuer) h;
    return;
  end if;

  if v_role is not null then
    return query
      select 'issuer'::text, 1::smallint, v_role, h.user_id, h.name,
             coalesce(h.title, public._signing_seat_title(v_role)), h.acting, h.signature_id
      from public._signing_holder(v_role, p_issuer) h;
  else
    return query
      select 'issuer'::text, 1::smallint, null::text, p.id, nullif(btrim(coalesce(p.full_name, '')), ''),
             public.position_title_of(p.id), false, sf.id
      from public.profiles p
      left join public.signature_files sf on sf.user_id = p.id and sf.retired_at is null
      where p.id = p_issuer and public.position_title_of(p.id) is not null;
  end if;
  if found then v_lead_ord := 2; end if;

  -- القائدُ في الطرف الآخر: شاغلُه.
  -- قرارُ محمد معلّق (٢٠٢٦-١٢-٠٥): **المقعدُ الشاغر** — منصبٌ بلا اسمٍ في الطرف الآخر، أم المُصدِرُ وحده؟ بُني مبدئيًّا على أنّ
  -- المُصدِرَ يوقّع وحده بلا كتلةٍ فارغة: الربطُ الداخليّ لا يُخرج صفًّا إن شغر المقعد. ومن حسم «منصبًا بلا اسم» جعله `left join`
  -- على `(select 1)` ومسمّاه `_signing_seat_title('hr_committee_leader')`، والراسمُ يرسم المنصبَ وحده (`lib/warnings/sheet.ts`).
  return query
    select 'hr_leader'::text, v_lead_ord, 'hr_committee_leader'::text, h.user_id, h.name,
           coalesce(h.title, public._signing_seat_title('hr_committee_leader')), h.acting, h.signature_id
    from public._signing_holder('hr_committee_leader') h;
end;
$$;

-- **من يحقّ له رفعُ توقيع**: شاغلُ دورٍ موقِّع، أو من يملك إصدارَ الإنذار ولو بلا مقعد (من أصدر وقّع، ولا يُردّ عن الإصدار لتوقيعٍ
-- لا بابَ له إليه).
create or replace function public._may_sign(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select p_user is not null
     and (public._signing_role_of(p_user) is not null or public.check_user_permission(p_user, 'manage_warnings'));
$$;

-- **أوّلُ موقّعٍ حاضرٍ بلا توقيع** لإنذارٍ يُصدره هذا الشخصُ الآن (المُصدِرُ قبل القائد)، أو فارغ: الإصدارُ جاهز.
-- «حاضرٌ» من له شاغل (`user_id`)؛ والمقعدُ الشاغر لا صفَّ له أصلًا فلا يُحسب ناقصًا.
create or replace function public._signers_missing(p_issuer uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select jsonb_build_object('seat', s.seat, 'user_id', s.user_id, 'title', s.title,
                            'female', coalesce((select p.gender = 'female' from public.profiles p where p.id = s.user_id), false))
  from public._warning_signers_for(p_issuer) s
  where s.user_id is not null and s.signature_id is null
  order by s.ord
  limit 1;
$$;

-- ══ ٢) التثبيتُ ساعةَ الإصدار ════════════════════════════════════════════════════════════════════════════

-- يُنادى بعد إدراج كلّ إنذار، فـ«يومُ الإصدار» هو هذه اللحظة: مقعدُ المُصدِر وشاغلُ القيادة الآن.
-- **يرفض الإدراجَ إن نقص توقيعُ موقّعٍ حاضر** (`ADSIG`، والتفصيلُ موضعُه: `issuer` أو `hr_leader`)، فيُطوى الإنذارُ كلُّه وما تبعه
-- في `issue_warning` (العدُّ وسحبُ العضويّة والسجلّ)، ويقرأ الخادمُ الرمزَ فيقول السببَ بلغة الشاشة. ولا يبتلع خطأً بعد اليوم:
-- كان التثبيتُ يتعثّر صامتًا فيصدر الإنذارُ بلا موقّعين، وذلك ما يمنعه القرارُ الآن.
create or replace function public._freeze_warning_signers()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_missing jsonb := public._signers_missing(new.issued_by);
begin
  if v_missing is not null then
    raise exception using errcode = 'ADSIG', message = 'SIGNATURE_MISSING', detail = v_missing->>'seat',
      hint = 'لا يصدر إنذارٌ وأحدُ موقّعيه بلا توقيعٍ مرفوع.';
  end if;
  insert into public.member_warning_signers (warning_id, seat, ord, role_name, user_id, name, title, acting, signature_id)
  select new.id, s.seat, s.ord, s.role_name, s.user_id, s.name, s.title, s.acting, s.signature_id
  from public._warning_signers_for(new.issued_by) s;
  return null;
end;
$$;
drop trigger if exists member_warnings_freeze_signers on public.member_warnings;
create trigger member_warnings_freeze_signers
  after insert on public.member_warnings
  for each row execute function public._freeze_warning_signers();

-- ══ ٣) توقيعي: يقرؤه صاحبُه ويحفظه ويزيله بجلسته ══════════════════════════════════════════════════════════

-- **توقيعي الآن، ودوري الموقِّع، وكلُّ مساراتي** (`kept`: ما لا يُكنس من مجلّدي في الدلو). و`role` الدورُ الذي يوقّع به اليوم
-- (`_signing_roles`)، أو فارغٌ: لا يرفع توقيعًا، وله أن يزيل ما رفعه من قبل.
create or replace function public.my_signature()
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  with me as (select (select auth.uid()) as id)
  select case when me.id is null then jsonb_build_object('ok', false, 'code', 'NOT_AUTHENTICATED')
  else jsonb_build_object(
    'ok', true,
    'role', public._signing_role_of(me.id),
    'may_sign', public._may_sign(me.id),
    'current', (select jsonb_build_object('path', f.path, 'size', f.size, 'created_at', f.created_at)
                from public.signature_files f where f.user_id = me.id and f.retired_at is null),
    'kept', coalesce((select jsonb_agg(f.path) from public.signature_files f where f.user_id = me.id), '[]'::jsonb)
  ) end
  from me;
$$;

-- **حذفُ ما استُبدل ولا يشير إليه إنذار** — داخليّة، تعيد المساراتِ ليحذفها الخادمُ من الدلو.
create or replace function public._prune_signatures(p_user uuid)
returns text[]
language sql
security definer
set search_path to 'public', 'pg_temp'
as $$
  with gone as (
    delete from public.signature_files f
    where f.user_id = p_user and f.retired_at is not null
      and not exists (select 1 from public.member_warning_signers s where s.signature_id = f.id)
    returning f.path
  )
  select coalesce(array_agg(path), '{}'::text[]) from gone;
$$;

-- **حفظُ توقيعٍ رُفع إلى الدلو**: لمن يوقّع (`_may_sign`)، بمسارٍ في مجلّده لم يُحفظ قبل، وحجمٍ في الحدّ (الخادمُ قرأ الحجمَ
-- والنوعَ ورأسَ الصورة من الدلو نفسِه قبل أن ينادي). يُطفئ الحاليَّ ويحفظ الجديد، ثمّ يحذف من القديم ما لا يشير إليه إنذار.
create or replace function public.save_my_signature(p_path text, p_size integer)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := (select auth.uid());
  v_drop text[];
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_AUTHENTICATED');
  end if;
  if not public._may_sign(v_me) then
    return jsonb_build_object('ok', false, 'code', 'NOT_A_SIGNER');
  end if;
  if p_path is null or p_path !~ ('^signatures/' || v_me::text
       || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$') then
    return jsonb_build_object('ok', false, 'code', 'BAD_PATH');
  end if;
  if p_size is null or p_size <= 0 or p_size > 2097152 then
    return jsonb_build_object('ok', false, 'code', 'TOO_LARGE');
  end if;

  -- حفظان متزامنان لصاحبٍ واحد يتتابعان ولا يتصادمان على «حاليٍّ واحد»
  perform 1 from public.profiles where id = v_me for update;

  if exists (select 1 from public.signature_files where path = p_path) then
    return jsonb_build_object('ok', false, 'code', 'ALREADY_SAVED');
  end if;

  update public.signature_files set retired_at = now() where user_id = v_me and retired_at is null;
  insert into public.signature_files (user_id, path, size) values (v_me, p_path, p_size);
  v_drop := public._prune_signatures(v_me);

  return jsonb_build_object('ok', true, 'drop', to_jsonb(v_drop));
end;
$$;

-- **إزالةُ توقيعي**: يُطفأ الحاليّ، فلا يوقّع به إنذارٌ بعد اليوم، ويبقى ما وقّع به من قبل. تجوز لمن غادر مقعدَه أيضًا.
create or replace function public.remove_my_signature()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_me uuid := (select auth.uid());
  v_drop text[];
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_AUTHENTICATED');
  end if;
  perform 1 from public.profiles where id = v_me for update;
  update public.signature_files set retired_at = now() where user_id = v_me and retired_at is null;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOTHING');
  end if;
  v_drop := public._prune_signatures(v_me);
  return jsonb_build_object('ok', true, 'drop', to_jsonb(v_drop));
end;
$$;

-- ══ ٤) موقّعو إنذارٍ لمن يراه ═════════════════════════════════════════════════════════════════════════════

-- يأخذ الفاعلَ مُعاملًا (الخادمُ يمرّره من الجلسة، كأخته `warnings_for_reader`)، فلا يُمنح إلّا لـ`service_role`.
-- `frozen: false` إنذارٌ صدر قبل هذا الملفّ (أو تعثّر تثبيتُه): لا موقّعين محفوظين، ويسقط الراسمُ إلى ما يقرّره المالك.
create or replace function public.warning_signers_of(p_actor uuid, p_warning uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when not exists (
      select 1 from public.member_warnings w
      where w.id = p_warning and public.can_view_warnings_of(p_actor, w.user_id)
    ) then jsonb_build_object('ok', false, 'code', 'NOT_FOUND')
    else jsonb_build_object(
      'ok', true,
      'frozen', exists (select 1 from public.member_warning_signers s where s.warning_id = p_warning),
      'signers', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'seat', s.seat, 'ord', s.ord, 'name', s.name, 'title', s.title, 'acting', s.acting,
                 'signature_path', f.path, 'signed_at', s.signed_at
               ) order by s.ord)
        from public.member_warning_signers s
        left join public.signature_files f on f.id = s.signature_id
        where s.warning_id = p_warning
      ), '[]'::jsonb)
    )
  end;
$$;

-- **هل يصدر إنذارٌ من هذا الشخص الآن؟** — تسألها نافذةُ الإصدار حين تُفتح، فيُرى السببُ قبل الضغط لا بعده. والحكمُ نفسُه الذي
-- يرفض به المُطلِق (`_signers_missing`). تأخذ الفاعلَ مُعاملًا (الخادمُ يمرّره من الجلسة) فلا تُمنح إلّا لـ`service_role`، ولا
-- تجيب إلّا من يملك الإصدار. و`missing` فيه معرّفُ القائد إن كان هو الناقص، ليُنبَّه من الخادم.
create or replace function public.warning_signing_readiness(p_actor uuid)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select case
    when p_actor is null or not public.check_user_permission(p_actor, 'manage_warnings')
      then jsonb_build_object('ok', false, 'code', 'FORBIDDEN')
    else jsonb_build_object(
      'ok', true,
      'missing', public._signers_missing(p_actor),
      'issuer', (select jsonb_build_object('name', p.full_name, 'female', p.gender = 'female') from public.profiles p where p.id = p_actor)
    )
  end;
$$;

-- ══ ٥) المنح ══════════════════════════════════════════════════════════════════════════════════════════════

-- الداخليّاتُ ودوالُّ المشغِّل: لا يناديها أحدٌ من خارج القاعدة (المشغِّلُ لا يحتاج منحًا).
revoke execute on function public._signing_roles()               from public, anon, authenticated;
revoke execute on function public._signing_holder(text, uuid)     from public, anon, authenticated;
revoke execute on function public._signing_seat_title(text)       from public, anon, authenticated;
revoke execute on function public._signing_role_of(uuid)          from public, anon, authenticated;
revoke execute on function public._warning_signers_for(uuid)      from public, anon, authenticated;
revoke execute on function public._may_sign(uuid)                 from public, anon, authenticated;
revoke execute on function public._signers_missing(uuid)          from public, anon, authenticated;
revoke execute on function public._prune_signatures(uuid)        from public, anon, authenticated;
revoke execute on function public._freeze_warning_signers()      from public, anon, authenticated;
revoke execute on function public._warning_signers_immutable()   from public, anon, authenticated;

-- قارئُ موقّعي الإنذار يثق بالفاعل المُمرَّر: للخادم وحده (`app/dashboard/members/warnings/signers.ts`).
revoke execute on function public.warning_signers_of(uuid, uuid) from public, anon, authenticated;
grant  execute on function public.warning_signers_of(uuid, uuid) to service_role;
revoke execute on function public.warning_signing_readiness(uuid) from public, anon, authenticated;
grant  execute on function public.warning_signing_readiness(uuid) to service_role;

-- دوالُّ صاحب التوقيع تقرأ الفاعلَ من `auth.uid()`، وتُنادى من أفعال الخادم بجلسة صاحبها (`lib/signatures/actions.ts`):
-- فتُمنح للداخلين وحدهم، ولا يبلغ أحدٌ بها توقيعَ غيره.
revoke execute on function public.my_signature()                   from public, anon;
revoke execute on function public.save_my_signature(text, integer) from public, anon;
revoke execute on function public.remove_my_signature()            from public, anon;
grant  execute on function public.my_signature()                   to authenticated; -- قراءةُ توقيعي من جلستي
grant  execute on function public.save_my_signature(text, integer) to authenticated; -- حفظُه من جلستي
grant  execute on function public.remove_my_signature()            to authenticated; -- وإزالتُه من جلستي
