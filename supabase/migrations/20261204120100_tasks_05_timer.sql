-- ══ المهامّ (٥ب): مؤقّتُ التذكيرات (محمد ٢٠٢٦-١٢-٠٤) ═══════════════════════════════════════════════════════
--
-- ثلاثةُ تذكيرات بلا بريد، يطلقها مؤقّتٌ كلَّ ساعة (`tasks-tick`) على نمط `evaluation_tick`، ودرجاتُها في الدليل
-- (`lib/notifications/catalog.ts`):
--
-- 1. **قبل الموعد بيوم** (`task.due_soon`، «مهمّ» يبلغ الجوّال): لصاحب إسنادٍ معلّقٍ لم يسلّم ولا اعتذارَ له ينتظر، في مهمّةٍ مفتوحة، يومَ يكون
--    الموعدُ غدًا بتوقيت الرياض. ولا يُذكَّر من أُسند إليه في ذلك اليوم نفسِه: إشعارُ الإسناد قال له الموعد قبل ساعات.
-- 2. **بعد الموعد** (`task.overdue`، «عاديّ»): **لا يحكم النظامُ وحده بعد الموعد** — الإسنادُ يبقى «معلّقة» ويُعرض «متأخّرة» —
--    فيصل من يؤشّر (`_task_markers`) تذكيرٌ واحدٌ للمهمّة ليحكم: يومَ يمضي الموعدُ كلُّه وفيها إسنادٌ لم يُؤشَّر عليه.
-- 3. **مفتوحةٌ لم يكتمل عددُها والموعدُ غدًا** (`task.open_unfilled`، «مهمّ»): يصل صاحبَها مرّةً واحدة ليُسند بنفسه من بقي.
--    ولا يصل من طرحها في ذلك اليوم نفسِه. و«صاحبُها» شاغلُ مقعد من طرحها اليوم (`_task_owners`)، و«من يؤشّر» في ٢ شاغلُ المقعد
--    الذي أُسند منه (`_task_markers`): الحكمُ للمقعد لا للدرجة (قرار محمد ٢٠٢٦-١٢-٠٤، المدير السابع)، والشاغرُ لا يُذكَّر فيه أحد.
--
-- **ولا عمودَ ليُعرف ما ذُكِّر به**: الواقعةُ نفسُها في `notification_events` هي السجلّ، تُعرف بنوعها ومعرّف إسنادها (أو
-- مهمّتها) وموعدها. فإن عُدّل الموعدُ ذُكِّر بالموعد الجديد مرّةً أخرى.
-- **ولا يوقظ أحدًا:** لا يُطلق شيئًا قبل التاسعة صباحًا بالرياض، فأوّلُ دورةٍ بعدها تذكّر بما حلّ في الليل.
-- والمهامُّ التي فات موعدُها قبل أكثرَ من شهرٍ لا يُذكَّر بها (مهمّةٌ نُسيت مفتوحةً لا توقظ أحدًا بعد زمن).

create or replace function public.tasks_tick()
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_now   timestamp := now() at time zone 'Asia/Riyadh';
  v_today date := (now() at time zone 'Asia/Riyadh')::date;
  r record;
  v_to uuid[];
  v_owner uuid;
begin
  if extract(hour from v_now) < 9 then return; end if;

  -- ١) غدًا موعدُ مهمّتك
  for r in
    select a.id as assignment_id, a.user_id, t.id as task_id, t.title, t.due_on
    from task_assignments a
    join tasks t on t.id = a.task_id
    where t.status = 'open'
      and a.state = 'pending'
      and a.submitted_at is null
      -- ومن اعتذر واعتذارُه ينتظر لا يُذكَّر (المدير التاسع ٢٠٢٦-١٢-٠٥): لا يسلّم والاعتذارُ قائم (قرار محمد ١٢-٠٤)، فـ«غدًا موعدُ
      -- مهمّتك» يدعوه إلى ما لا يقدر عليه. يعود إليه التذكيرُ إن سحب اعتذارَه أو رُدّ عليه.
      and a.excuse is null
      and t.due_on = v_today + 1
      and (a.created_at at time zone 'Asia/Riyadh')::date < v_today
      and not exists (
        select 1 from notification_events e
        where e.kind = 'task.due_soon'
          and e.created_at > now() - interval '60 days'
          and e.facts ->> 'assignmentId' = a.id::text
          and e.facts ->> 'dueOn' = t.due_on::text
      )
  loop
    perform notify_event('task.due_soon', jsonb_build_object(
      'taskId', r.task_id, 'assignmentId', r.assignment_id, 'userId', r.user_id,
      'title', r.title, 'dueOn', r.due_on
    ), null);
  end loop;

  -- ٢) فات الموعد: أشِّر
  for r in
    select t.id as task_id, t.title, t.due_on
    from tasks t
    where t.status = 'open'
      and t.due_on < v_today
      and t.due_on >= v_today - 30
      and exists (select 1 from task_assignments a where a.task_id = t.id and a.state = 'pending')
      and not exists (
        select 1 from notification_events e
        where e.kind = 'task.overdue'
          and e.created_at > now() - interval '60 days'
          and e.facts ->> 'taskId' = t.id::text
          and e.facts ->> 'dueOn' = t.due_on::text
      )
  loop
    select array(
      select distinct m
      from task_assignments a, unnest(_task_markers(a.id)) as m
      where a.task_id = r.task_id and a.state = 'pending'
    ) into v_to;
    if cardinality(v_to) > 0 then
      perform notify_event('task.overdue', jsonb_build_object(
        'taskId', r.task_id, 'title', r.title, 'dueOn', r.due_on, 'to', to_jsonb(v_to)
      ), null);
    end if;
  end loop;

  -- ٣) مفتوحةٌ لم يكتمل عددُها والموعدُ غدًا: أسنِد بنفسك
  for r in
    select t.id as task_id, t.title, t.due_on, t.seats, t.created_by,
           (select count(*) from task_assignments a where a.task_id = t.id)::integer as taken
    from tasks t
    where t.assign_mode = 'open'
      and t.status = 'open'
      and t.due_on = v_today + 1
      and (t.created_at at time zone 'Asia/Riyadh')::date < v_today
      and (select count(*) from task_assignments a where a.task_id = t.id) < t.seats
      and not exists (
        select 1 from notification_events e
        where e.kind = 'task.open_unfilled'
          and e.created_at > now() - interval '60 days'
          and e.facts ->> 'taskId' = t.id::text
          and e.facts ->> 'dueOn' = t.due_on::text
      )
  loop
    foreach v_owner in array _task_owners(r.task_id) loop
      perform notify_event('task.open_unfilled', jsonb_build_object(
        'taskId', r.task_id, 'title', r.title, 'dueOn', r.due_on, 'seats', r.seats, 'taken', r.taken,
        'userId', v_owner
      ), null);
    end loop;
  end loop;
end;
$$;

-- يناديه المؤقّتُ وحده (يعمل بصلاحيّة المالك)، فلا يُمنح لأحد.
revoke execute on function public.tasks_tick() from public, anon, authenticated;

-- كلَّ ساعةٍ في دقيقتها التاسعة (دقائقُ المؤقّتات الأخرى ٣ و٤ و٧ و١٣، فلا تتزاحم).
select cron.unschedule('tasks-tick')
where exists (select 1 from cron.job where jobname = 'tasks-tick');

select cron.schedule('tasks-tick', '9 * * * *', $cron$select public.tasks_tick();$cron$);
