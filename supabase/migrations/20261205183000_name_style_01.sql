-- ══ اسمُك في أدِيب: كيف يظهر اسمُك للناس (محمد ٢٠٢٦-١٢-٠٥) ═══════════════════════════════════════════════════════
--
-- كلُّ صاحب حسابٍ يختار كيف يظهر اسمُه للناس: اسمُه واسمُ أبيه (`father`)، أو اسمُه واسمُ عائلته (`family`)، أو الثلاثيّ
-- (`triple`، والرباعيُّ يُختصر إلى الأوّل والأب والعائلة). والفارغُ = لم يختر بعد، فيظهر اسمُه واسمُ عائلته.
-- **والمختارُ لما يراه الناس** (توقيعُ منشور رفة وتغريدتُه في هذه المرحلة)، **والكاملُ (`profiles.full_name`) للأوراق الرسميّة**
-- وسجلِّ الأعضاء في البوّابة. والقسمةُ نفسُها في الكود وحده (`displayNameOf` في `lib/personName.ts`)، والقاعدةُ تحفظ الاختيار.
--
-- **في `profiles` لا في `member_details`:** الاختيارُ لكلّ صاحب حساب (رفة لكلّ من يدخل البوّابة)، و`member_details` للأعضاء وحدهم.
-- و`profiles.full_name` هو مصدرُ الاسم الوحيد: لكلّ حسابٍ صفٌّ فيه، ونسختُه في سجلّ العضويّة حُذفت
-- (`20261206090000_one_name_01.sql`، محمد ٢٠٢٦-١٢-٠٦: اسمٌ في مكانٍ واحد لا يختلف).
--
-- **الأمن** (CLAUDE.md §2): `profiles` بلا كتابةٍ من المتصفّح، فالاختيارُ بدالّةٍ تقرأ الفاعلَ من `auth.uid()` ولا تأخذه مُعاملًا.

alter table public.profiles add column if not exists name_style text;

alter table public.profiles drop constraint if exists profiles_name_style_check;
-- مرآةُ `NAME_STYLES` في `lib/personName.ts`: لا تُزاد قيمةٌ هنا بلا الكود، ولا هناك بلا ترحيل
alter table public.profiles add constraint profiles_name_style_check
  check (name_style is null or name_style in ('father', 'family', 'triple'));

comment on column public.profiles.name_style is
  'اسمُك في أدِيب: father اسمُه واسمُ أبيه، family اسمُه واسمُ عائلته، triple الثلاثيّ. الفارغُ = family. يُقرأ بـdisplayNameOf (lib/personName.ts).';

-- ── اختيارُ صاحب الحساب لنفسه ──────────────────────────────────────────────────────────────────────────────
-- الفاعلُ من الجلسة («الجلسةُ هي الحقيقة»)، ولا معرّفَ يُمرَّر. والفارغُ يُرجع الاختيارَ إلى الافتراضيّ.
-- وفي «المعاينة كعضو» الجلسةُ جلسةُ المُعايَن (`lib/view-as-token.ts`)، فيختار عنه كما يفعل في سائر حسابه.
create or replace function public.set_my_name_style(p_style text)
returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  v_me uuid := (select auth.uid());
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'code', 'NOT_AUTHENTICATED');
  end if;
  if p_style is not null and p_style not in ('father', 'family', 'triple') then
    return jsonb_build_object('ok', false, 'code', 'BAD_STYLE');
  end if;

  update public.profiles
     set name_style = p_style,
         updated_at = now()
   where id = v_me;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NO_PROFILE');
  end if;

  return jsonb_build_object('ok', true, 'style', p_style);
end;
$$;

revoke execute on function public.set_my_name_style(text) from public, anon;
grant  execute on function public.set_my_name_style(text) to authenticated; -- يختار صاحبُ الحساب شكلَ اسمه من جلسته («حسابي»)

-- ── العضويّةُ المنتهية: اختيارُ الاسم ممّا يحرّره صاحبُه ─────────────────────────────────────────────────────
-- العضوُ السابق صديقُ أدِيب، يحرّر اسمَه وجوّالَه ومدينتَه (`saveMyData`)؛ وشكلُ اسمه من اسمه. فيُضاف `name_style` إلى ما يُسمح
-- بتغييره في سجلٍّ منتهٍ، وما سواه كما كان حرفًا.
create or replace function public.guard_terminated_membership_profile()
 returns trigger
 language plpgsql
 set search_path to 'public', 'pg_temp'
as $function$
declare
    allowed constant text[] := array[
      'account_status', 'terminated_at', 'termination_reason', 'updated_at',
      'deletion_requested_at', 'deletion_reason', 'deleted_at', 'accepts_marketing',
      -- ما يحرّره صديقُ أدِيب عن نفسه (saveMyData)، والعضوُ السابقُ منهم (٢٠٢٦-١٠-٠٣)
      'full_name', 'phone', 'city',
      -- اسمُك في أدِيب (٢٠٢٦-١٢-٠٥)
      'name_style'
    ];
begin
    if old.account_status is distinct from 'suspended'
       or new.account_status is distinct from 'suspended' then
        return new;
    end if;

    if (to_jsonb(new) - allowed) is distinct from (to_jsonb(old) - allowed) then
        raise exception 'عضويّة منتهية لا تُحرَّر بياناتها (العضو %). أعِد العضوية أوّلًا ثمّ عدّلها.', old.id
            using errcode = '42501';
    end if;

    return new;
end;
$function$;
