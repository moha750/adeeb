-- ══ أنواعُ أسئلة الاستبيان الجديدة (محمد ٢٠٢٦-١٢-٠٢) ══════════════════════════════════════════
-- اعتمد محمد أشكالَها في صفحة الاستبيان معايناتٍ على جهاز التطوير (`claude/survey-types-2026-12-02.md`)،
-- ثمّ وافق على الدفعة الواحدة: القاعدةُ تعرفها أنواعًا مستقلّة، والملفّاتُ في دلوٍ مغلقٍ على R2، ودالّةُ الإرسال تفحصها.
--
-- **لماذا أنواعٌ مستقلّة لا أعلامٌ على الأنواع القديمة:** غرفةُ النتائج والتصديرُ يقرّران العرضَ من النوع.
-- فلو بقي «الترتيب» `multiple_choice` بعلَمٍ لعدّته النتائجُ نسبًا كأنّ المجيبَ اختار الخياراتِ كلَّها.
-- أمّا «أخرى» (`options.other`) وصورةُ الخيار فإعداداتٌ على سؤال الخيارات: الإجابةُ من جنسها.
--
-- الأنواعُ وأشكالُ إجاباتها (ما تقبله `submit_survey_response`):
--   rating_group  تقييمُ مجموعة: `options.items = [{id,label}]` و`options.scale` (افتراضُه 1..5).
--                 الإجابةُ كائنٌ {رقمُ البند: درجتُه}. الإلزاميُّ يُقيَّم كلُّه، والاختياريُّ بندًا فأكثر.
--   image_choice  اختيارُ صورة: `options.choices = [{id,label,image}]`، والإجابةُ معرّفُ خيارٍ واحد،
--                 أو مصفوفةُ معرّفاتٍ (واحدٌ فأكثر بلا تكرار) حين يفتح صاحبُ الاستبيان `options.multi` (محمد ٢٠٢٦-١٢-٠٢).
--                 ولا «أخرى» فيه في الحالين.
--   ranking       الترتيب: `options.choices`، والإجابةُ معرّفاتُ الخيارات كلِّها بترتيب المجيب (لا ناقصٌ ولا مكرّر).
--   consent       الموافقة: نصُّها `options.choices[0].label`، والإجابةُ `true` وحدها.
--   file_upload   رفعُ ملفّ: `options.max_files` (1..10، افتراضُه 1)، والإجابةُ مصفوفةُ {path,name,size,type}
--                 لملفّاتٍ في دلو R2 `adeeb-surveys` تحت `surveys/<رقم الاستبيان>/`، لم تُنسب إلى إجابةٍ قبلها.
--   section       فاصلُ الأقسام: ليس سؤالًا، لا إجابةَ له ولا يُعدّ.
-- و`dropdown` يبقى في القيد: سؤالٌ قائمٌ في القاعدة به، والمحرّرُ يُسقطه (الصفحةُ تختار القائمةَ بطول الخيارات).

-- ١) قيدُ النوع
alter table public.survey_questions drop constraint survey_questions_question_type_check;
alter table public.survey_questions add constraint survey_questions_question_type_check
  check (question_type = any (array[
    'short_text','long_text','single_choice','multiple_choice','dropdown','yes_no','rating_stars',
    'linear_scale','number','date','time','datetime','email','phone','url',
    'rating_group','image_choice','ranking','consent','file_upload','section'
  ]::text[]));

-- ٢) الملفّاتُ في Cloudflare R2 لا في مخزن Supabase (محمد ٢٠٢٦-١٢-٠٢): مخزنُ الخطّة المجّانيّة ١ غيغابايت
--    يتقاسمه الموقعُ كلُّه، واستبيانٌ واحدٌ بخمسين مرفقًا يأكل ربعَه. فالدلوُ الخاصّ `adeeb-surveys` مغلق،
--    يُرفع إليه برابطٍ موقَّعٍ يصدره الخادم (`lib/surveys/files.ts`)، والخادمُ يتحقّق من وجود الملفّ فيه
--    ويكتب حجمَه ونوعَه من الدلو قبل أن ينادي هذه الدالّة (ولا ينادِيها غيرُه: لا `grant` إلّا لـservice_role).
--    والقاعدةُ تحفظ المسارَ لا الملفّ.

-- ٢ب) دالّةُ الإرسال: كما كانت، ومعها الأنواعُ الجديدة و«أخرى»
create or replace function public.submit_survey_response(
  p_survey_id integer, p_user_id uuid, p_answers jsonb,
  p_time_spent_seconds integer default null, p_device_type text default null)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_survey surveys%rowtype;
  v_user uuid;
  v_response_id integer;
  v_q record;
  v_val jsonb;
  v_text text;
  v_choice_ids text[];
  v_ids text[];
  v_answered integer := 0;
  v_min numeric;
  v_max numeric;
  v_other boolean;
  v_kind text;
  v_max_files integer;
  v_f jsonb;
  v_path text;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'invalid_answers';
  end if;

  select * into v_survey from surveys where id = p_survey_id for update;
  if not found then raise exception 'not_found'; end if;
  if v_survey.status <> 'active' then raise exception 'not_active'; end if;
  -- الأرشفة/الحذف صارا عَلَمين متعامدين يُبقيان status='active'؛ فبوّابة الحالة وحدها لم تعد تكفي
  if v_survey.archived_at is not null or v_survey.deleted_at is not null then raise exception 'not_active'; end if;
  if v_survey.start_date is not null and v_survey.start_date > now() then raise exception 'not_started'; end if;
  if v_survey.end_date is not null and v_survey.end_date < now() then raise exception 'ended'; end if;

  if v_survey.access_type = 'members_only'
     and (p_user_id is null or not is_adeeb_member(p_user_id)) then
    raise exception 'members_only';
  end if;

  v_user := case when v_survey.allow_anonymous then null else p_user_id end;

  if not v_survey.allow_multiple_responses and v_user is not null and exists (
    select 1 from survey_responses r
    where r.survey_id = p_survey_id and r.user_id = v_user and r.status = 'completed'
  ) then
    raise exception 'already_answered';
  end if;

  -- مفتاحٌ لا يخصّ سؤالًا في هذا الاستبيان، أو يخصّ فاصلَ قسم (لا إجابةَ له)
  if exists (
    select 1 from jsonb_object_keys(p_answers) k
    where not exists (
      select 1 from survey_questions q
      where q.survey_id = p_survey_id and q.id::text = k and q.question_type <> 'section'
    )
  ) then
    raise exception 'foreign_question';
  end if;

  insert into survey_responses (survey_id, user_id, status, completed_at, time_spent_seconds, device_type)
  values (p_survey_id, v_user, 'completed', now(),
          greatest(p_time_spent_seconds, 0), nullif(p_device_type, ''))
  returning id into v_response_id;

  for v_q in
    select id, question_type, is_required, options
    from survey_questions
    where survey_id = p_survey_id and question_type <> 'section'
  loop
    v_val := p_answers -> (v_q.id::text);
    if v_val is null or jsonb_typeof(v_val) = 'null' then
      if v_q.is_required then raise exception 'required_missing:%', v_q.id; end if;
      continue;
    end if;

    -- الخياراتُ الحيّة (المتقاعدُ لا يُجاب به)، و«أخرى» إن فتحها صاحبُ الاستبيان
    select array_agg(c ->> 'id') into v_choice_ids
    from jsonb_array_elements(case when jsonb_typeof(v_q.options -> 'choices') = 'array'
                                   then v_q.options -> 'choices' else '[]'::jsonb end) c
    where coalesce((c ->> 'retired')::boolean, false) = false;
    v_other := coalesce((v_q.options ->> 'other')::boolean, false);

    -- «اختيارُ صورة» متعدّدُ الاختيار يُفحص فحصَ الاختيارات المتعدّدة، وبلا «أخرى»
    v_kind := case when v_q.question_type = 'image_choice' and coalesce((v_q.options ->> 'multi')::boolean, false)
                   then 'multiple_choice' else v_q.question_type end;
    if v_q.question_type = 'image_choice' then v_other := false; end if;
    case v_kind
      when 'short_text', 'long_text', 'email', 'phone', 'url' then
        if jsonb_typeof(v_val) <> 'string'
           or length(btrim(v_val #>> '{}')) = 0
           or length(v_val #>> '{}') > 10000 then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        -- صيغةُ البريد والجوّال: طبقةٌ ثانية تحت المتصفّح، لا نسخةٌ منه تفترق عنه
        v_text := btrim(v_val #>> '{}');
        if v_q.question_type = 'email'
           and v_text !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
          raise exception 'bad_email:%', v_q.id;
        end if;
        if v_q.question_type = 'phone' and v_text !~ '^05[0-9]{8}$' then
          raise exception 'bad_phone:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_text)
        values (v_response_id, v_q.id, v_val #>> '{}');

      when 'number' then
        if jsonb_typeof(v_val) <> 'number' then raise exception 'bad_answer:%', v_q.id; end if;
        insert into survey_answers (response_id, question_id, answer_number)
        values (v_response_id, v_q.id, (v_val #>> '{}')::numeric);

      when 'rating_stars', 'linear_scale' then
        if jsonb_typeof(v_val) <> 'number'
           or (v_val #>> '{}')::numeric < coalesce((v_q.options #>> '{scale,min}')::numeric, 1)
           or (v_val #>> '{}')::numeric > coalesce((v_q.options #>> '{scale,max}')::numeric, 5) then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_number)
        values (v_response_id, v_q.id, (v_val #>> '{}')::numeric);

      when 'yes_no' then
        if jsonb_typeof(v_val) <> 'boolean' then raise exception 'bad_answer:%', v_q.id; end if;
        insert into survey_answers (response_id, question_id, answer_boolean)
        values (v_response_id, v_q.id, (v_val #>> '{}')::boolean);

      -- التاريخ/الوقت/التاريخ‑والوقت: كبقيّة الأنواع — نصٌّ أوّلًا ثمّ تحويلٌ محروسٌ يرفع bad_answer النظيف
      -- (بدل انهيار cast خامٍّ «invalid input syntax» يصل المستخدمَ رسالةً مبهمة)
      when 'date' then
        if jsonb_typeof(v_val) <> 'string' then raise exception 'bad_answer:%', v_q.id; end if;
        begin
          insert into survey_answers (response_id, question_id, answer_date)
          values (v_response_id, v_q.id, (v_val #>> '{}')::date);
        exception when others then raise exception 'bad_answer:%', v_q.id;
        end;

      when 'time' then
        if jsonb_typeof(v_val) <> 'string' then raise exception 'bad_answer:%', v_q.id; end if;
        begin
          insert into survey_answers (response_id, question_id, answer_time)
          values (v_response_id, v_q.id, (v_val #>> '{}')::time);
        exception when others then raise exception 'bad_answer:%', v_q.id;
        end;

      when 'datetime' then
        if jsonb_typeof(v_val) <> 'string' then raise exception 'bad_answer:%', v_q.id; end if;
        begin
          insert into survey_answers (response_id, question_id, answer_datetime)
          values (v_response_id, v_q.id, (v_val #>> '{}')::timestamptz);
        exception when others then raise exception 'bad_answer:%', v_q.id;
        end;

      -- «أخرى»: `__other:` ثمّ ما كتبه المجيب (١..٥٠٠ حرف بعد التشذيب)، ولا تُقبل إلّا حيث فتحها صاحبُ الاستبيان
      when 'single_choice', 'dropdown', 'image_choice' then
        if jsonb_typeof(v_val) <> 'string' then raise exception 'bad_answer:%', v_q.id; end if;
        v_text := v_val #>> '{}';
        if v_text like '\_\_other:%' then
          if not v_other
             or length(btrim(substr(v_text, 9))) = 0 or length(substr(v_text, 9)) > 500 then
            raise exception 'bad_answer:%', v_q.id;
          end if;
        elsif v_choice_ids is null or not (v_text = any (v_choice_ids)) then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_json)
        values (v_response_id, v_q.id, v_val);

      when 'multiple_choice' then
        if jsonb_typeof(v_val) <> 'array'
           or jsonb_array_length(v_val) = 0
           or exists (
             select 1 from jsonb_array_elements(v_val) e
             where jsonb_typeof(e.value) <> 'string'
                or case when (e.value #>> '{}') like '\_\_other:%'
                        then not v_other
                             or length(btrim(substr(e.value #>> '{}', 9))) = 0
                             or length(substr(e.value #>> '{}', 9)) > 500
                        else v_choice_ids is null or not ((e.value #>> '{}') = any (v_choice_ids))
                   end
           )
           or (select count(*) from jsonb_array_elements(v_val) e
               where (e.value #>> '{}') like '\_\_other:%') > 1
           or (select count(distinct e.value #>> '{}') from jsonb_array_elements(v_val) e)
              <> jsonb_array_length(v_val) then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_json)
        values (v_response_id, v_q.id, v_val);

      -- الترتيبُ: الخياراتُ الحيّة كلُّها مرّةً واحدة بترتيب المجيب
      when 'ranking' then
        if jsonb_typeof(v_val) <> 'array' or v_choice_ids is null
           or exists (select 1 from jsonb_array_elements(v_val) e where jsonb_typeof(e.value) <> 'string') then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        select array_agg(e.value #>> '{}') into v_ids from jsonb_array_elements(v_val) e;
        if coalesce(array_length(v_ids, 1), 0) <> array_length(v_choice_ids, 1)
           or (select count(distinct x) from unnest(v_ids) x) <> array_length(v_ids, 1)
           or not (v_ids <@ v_choice_ids) then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_json)
        values (v_response_id, v_q.id, v_val);

      -- الموافقةُ: `true` وحدها (عدمُ الموافقة غيابُ الإجابة، والإلزاميُّ يُرفض بلا موافقة فوق)
      when 'consent' then
        if v_val <> 'true'::jsonb then raise exception 'bad_answer:%', v_q.id; end if;
        insert into survey_answers (response_id, question_id, answer_boolean)
        values (v_response_id, v_q.id, true);

      -- تقييمُ مجموعة: {رقمُ البند: درجةٌ صحيحةٌ ضمن المقياس}
      when 'rating_group' then
        v_min := coalesce((v_q.options #>> '{scale,min}')::numeric, 1);
        v_max := coalesce((v_q.options #>> '{scale,max}')::numeric, 5);
        select array_agg(i ->> 'id') into v_ids
        from jsonb_array_elements(case when jsonb_typeof(v_q.options -> 'items') = 'array'
                                       then v_q.options -> 'items' else '[]'::jsonb end) i
        where coalesce((i ->> 'retired')::boolean, false) = false;
        if jsonb_typeof(v_val) <> 'object' or v_ids is null
           or not exists (select 1 from jsonb_object_keys(v_val))
           or exists (
             select 1 from jsonb_each(v_val) kv
             where not (kv.key = any (v_ids))
                or jsonb_typeof(kv.value) <> 'number'
                or (kv.value #>> '{}')::numeric <> trunc((kv.value #>> '{}')::numeric)
                or (kv.value #>> '{}')::numeric < v_min
                or (kv.value #>> '{}')::numeric > v_max
           ) then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        if v_q.is_required and exists (select 1 from unnest(v_ids) x where not (v_val ? x)) then
          raise exception 'required_missing:%', v_q.id;
        end if;
        insert into survey_answers (response_id, question_id, answer_json)
        values (v_response_id, v_q.id, v_val);

      -- رفعُ ملفّ: مساراتٌ في دلو الاستبيانات تحت رقم هذا الاستبيان، لم تُنسب إلى إجابةٍ قبلها.
      -- وجودُها في الدلو وحجمُها ونوعُها يتحقّق منها الخادمُ قبل النداء (الدلوُ خارج القاعدة).
      when 'file_upload' then
        v_max_files := least(greatest(coalesce((v_q.options ->> 'max_files')::integer, 1), 1), 10);
        if jsonb_typeof(v_val) <> 'array' or jsonb_array_length(v_val) = 0
           or jsonb_array_length(v_val) > v_max_files then
          raise exception 'bad_answer:%', v_q.id;
        end if;
        for v_f in select value from jsonb_array_elements(v_val) loop
          v_path := v_f ->> 'path';
          if jsonb_typeof(v_f) <> 'object'
             or v_path is null
             or v_path !~ ('^surveys/' || p_survey_id || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|png|webp)$')
             or jsonb_typeof(v_f -> 'name') <> 'string'
             or length(v_f ->> 'name') not between 1 and 200
             or jsonb_typeof(v_f -> 'size') <> 'number'
             or (v_f ->> 'size')::numeric not between 1 and 10485760
             or coalesce(v_f ->> 'type', '') not in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
             or exists (select 1 from survey_answers sa
                        where sa.answer_json @> jsonb_build_array(jsonb_build_object('path', v_path))) then
            raise exception 'bad_file:%', v_q.id;
          end if;
        end loop;
        if (select count(distinct e.value ->> 'path') from jsonb_array_elements(v_val) e)
           <> jsonb_array_length(v_val) then
          raise exception 'bad_file:%', v_q.id;
        end if;
        -- يُحفظ ما يلزم وحده، لا ما زاده المتصفّح
        insert into survey_answers (response_id, question_id, answer_json)
        select v_response_id, v_q.id, jsonb_agg(jsonb_build_object(
                 'path', e.value ->> 'path', 'name', e.value ->> 'name',
                 'size', (e.value ->> 'size')::bigint, 'type', e.value ->> 'type') order by e.ordinality)
        from jsonb_array_elements(v_val) with ordinality e;

      else
        raise exception 'unknown_type:%', v_q.question_type;
    end case;

    v_answered := v_answered + 1;
  end loop;

  if v_answered = 0 then raise exception 'empty_response'; end if;

  return v_response_id;
end $function$;

-- ٤) صورةُ رابط الاستبيان (محمد ٢٠٢٦-١٢-٠٣): يرسمها المحرّرُ عند كلّ حفظ ويرفعها إلى دلو الصور العامّ
--    (`images/surveys/share/<رقم الاستبيان>.jpg`، وكانت PNG يومَ طُبّق الترحيل)، ويُحفظ رابطُها هنا بعلامة وقتٍ تُجدّد نسخةَ المحادثات.
--    فارغًا ينال الرابطُ صورةَ أدِيب العامّة. يكتبها الخادمُ وحده بمفتاح الخدمة (`setSurveyShareImage`).
alter table public.surveys add column if not exists share_image text;
