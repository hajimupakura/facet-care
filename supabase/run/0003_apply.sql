-- APPLY. Paste the whole file into the Supabase SQL Editor and run it, after the dry run has passed.
-- It applies migration 0003 in one transaction: if any statement fails, nothing is changed.
-- Success looks like:  Success. No rows returned

begin;

-- Facet Care: structured tables for the clinical record.
--
-- Residents, staff, tasks, clinical events, the medication record, assessments, wounds and the audit trail move out
-- of the single "docs" table into their own tables. Each keeps the full record as JSON (so the workspace keeps
-- working unchanged) and adds typed columns derived from it, with constraints, indexes, links between tables and
-- rules of its own. Collaboration content (messages, posts, shifts, training, settings ...) stays in "docs".
--
-- Fictional demonstration data only.

drop view if exists public.residents;
drop view if exists public.staff_directory;

-- 1. Tables ---------------------------------------------------------------------------------------------------------
create table public.staff (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  name   text    generated always as (data->>'name') stored,
  email  text    generated always as (lower(data->>'email')) stored,
  role   text    generated always as (data->>'role') stored,
  hall   text    generated always as (data->>'hall') stored,
  active boolean generated always as (coalesce((data->>'active')::boolean, true)) stored,
  constraint staff_has_name  check (name is not null and name <> ''),
  constraint staff_role_known check (role in ('Administrator','DON','ADON','RN','LPN','Med Tech','CNA','Clinical Staff')),
  constraint staff_no_password check (not (data ? 'pw'))          -- passwords live in Supabase Auth only
);
create unique index staff_email_unique on public.staff (email) where email is not null and email <> '';

create table public.residents (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  first_name  text generated always as (data->>'first') stored,
  last_name   text generated always as (data->>'last') stored,
  hall        text generated always as (data->>'hall') stored,
  room        text generated always as (data->>'room') stored,
  bed         text generated always as (data->>'bed') stored,
  code_status text generated always as (data->>'code') stored,
  payer       text generated always as (data->>'payer') stored,
  admitted    text generated always as (data->>'admit') stored,
  fictional   boolean generated always as (coalesce((data->>'fictional')::boolean, false)) stored,
  constraint residents_named check (first_name <> '' and last_name <> ''),
  constraint residents_placed check (hall <> '' and room <> ''),
  -- Safeguard for this demonstration environment: a resident record must be marked fictional.
  constraint residents_fictional_only check (fictional),
  constraint residents_one_per_bed unique (hall, room, bed)
);

create table public.tasks (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  created_by text,
  resident_id text    generated always as (data->>'rid') stored references public.residents (id),
  hall        text    generated always as (data->>'hall') stored,
  title       text    generated always as (data->>'title') stored,
  task_type   text    generated always as (data->>'type') stored,
  priority    text    generated always as (data->>'priority') stored,
  assignee    text    generated always as (data->>'assignee') stored,
  recurring   boolean generated always as (coalesce((data->>'recurring')::boolean, false)) stored,
  cancelled   boolean generated always as (data ? 'cancelled' and data->'cancelled' <> 'null'::jsonb and data->'cancelled' <> 'false'::jsonb) stored,
  constraint tasks_titled check (title is not null and title <> ''),
  constraint tasks_priority_known check (priority is null or priority in ('Low','Routine','Normal','High','Urgent'))
);
create index tasks_resident on public.tasks (resident_id);
create index tasks_hall on public.tasks (hall);

create table public.clinical_events (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  created_by text,
  event_type  text        generated always as (data->>'type') stored,
  resident_id text        generated always as (data->>'rid') stored references public.residents (id),
  hall        text        generated always as (data->>'hall') stored,
  author      text        generated always as (data->>'by') stored,
  occurred_at timestamptz generated always as (to_timestamp((data->>'ts')::double precision / 1000)) stored,
  constraint events_type_known check (event_type in ('note','incident','notify','handoff','careplan')),
  constraint events_timed check (occurred_at is not null)
);
create index clinical_events_resident on public.clinical_events (resident_id, occurred_at desc);
create index clinical_events_type on public.clinical_events (event_type, occurred_at desc);

create table public.mar_entries (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  created_by text,
  resident_id text        generated always as (data->>'rid') stored references public.residents (id),
  med_id      text        generated always as (data->>'medId') stored,
  medication  text        generated always as (data->>'med') stored,
  entry_date  text        generated always as (data->>'date') stored,
  slot        text        generated always as (data->>'slot') stored,
  status      text        generated always as (data->>'status') stored,
  prn         boolean     generated always as (coalesce((data->>'prn')::boolean, false)) stored,
  recorded_at timestamptz generated always as (to_timestamp((data->>'ts')::double precision / 1000)) stored,
  constraint mar_for_a_resident check (resident_id is not null),
  constraint mar_status_known check (status in ('Administered','Refused','Held','Not available','Omitted')),
  constraint mar_date_format check (entry_date ~ '^\d{4}-\d{2}-\d{2}$'),
  -- A dose that was not given must say why.
  constraint mar_reason_when_not_given check (status = 'Administered' or coalesce(data->>'reason', '') <> '')
);
create index mar_entries_resident_date on public.mar_entries (resident_id, entry_date);

create table public.assessments (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  created_by text,
  resident_id text generated always as (data->>'rid') stored references public.residents (id),
  tool        text generated always as (data->>'type') stored
);
create index assessments_resident on public.assessments (resident_id);

create table public.wounds (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid,
  created_by text,
  resident_id text generated always as (data->>'rid') stored references public.residents (id)
);
create index wounds_resident on public.wounds (resident_id);

create table public.audit_log (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),      -- when it was written; rows are never changed
  actor_uid  uuid,
  actor      text    generated always as (data->>'sid') stored,
  action     text    generated always as (data->>'action') stored,
  target     text    generated always as (data->>'target') stored,
  constraint audit_has_action check (action is not null and action <> '')
);
create index audit_log_time on public.audit_log (updated_at desc);

-- 2. Move the existing records ---------------------------------------------------------------------------------------
insert into public.staff (id, data, updated_at, updated_by)            select id, data - 'pw', updated_at, updated_by from public.docs where collection = 'staff';
insert into public.residents (id, data, updated_at, updated_by)        select id, data, updated_at, updated_by from public.docs where collection = 'residents';
insert into public.tasks (id, data, updated_at, updated_by)            select id, data, updated_at, updated_by from public.docs where collection = 'tasks';
insert into public.clinical_events (id, data, updated_at, updated_by)  select id, data, updated_at, updated_by from public.docs where collection = 'events';
insert into public.mar_entries (id, data, updated_at, updated_by)      select id, data, updated_at, updated_by from public.docs where collection = 'mar';
insert into public.assessments (id, data, updated_at, updated_by)      select id, data, updated_at, updated_by from public.docs where collection = 'udas';
insert into public.wounds (id, data, updated_at, updated_by)           select id, data, updated_at, updated_by from public.docs where collection = 'wounds';
insert into public.audit_log (id, data, updated_at, actor_uid)         select id, data, updated_at, updated_by from public.docs where collection = 'audit';
delete from public.docs where collection in ('staff','residents','tasks','events','mar','udas','wounds','audit');
alter table public.docs add constraint docs_not_clinical
  check (collection not in ('staff','residents','tasks','events','mar','udas','wounds','audit'));

alter table public.staff_auth add constraint staff_auth_staff_fk foreign key (staff_id) references public.staff (id) on delete cascade;

-- 3. Who is asking (now read from the staff table) ------------------------------------------------------------------
create or replace function public.fc_me() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select s.data || jsonb_build_object('id', s.id)
  from public.staff_auth a join public.staff s on s.id = a.staff_id
  where a.user_id = auth.uid() and s.active
$$;

-- The sign-in screen lists the demo accounts. It sees names and roles of demo accounts only: no other staff, no secrets.
create view public.staff_public as
  select id, jsonb_build_object('name', name, 'role', role, 'hall', hall, 'email', data->>'email', 'active', active, 'demo', true) as data, updated_at
  from public.staff where active and coalesce((data->>'demo')::boolean, false);
revoke all on public.staff_public from anon, authenticated;
grant select on public.staff_public to anon, authenticated;

-- 4. Stamps and field-level rules -------------------------------------------------------------------------------------
create or replace function public.fc_stamp() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me jsonb;
  r text[];
  changed text[];
  clinical constant text[] := array['meds','orders','labs','params','vitals','carePlan','treatments','allergies','dx','code','diet','baseline','hospital'];
begin
  if tg_table_name = 'staff' then new.data := new.data - 'pw'; end if;
  if auth.uid() is null or coalesce(auth.role(), '') <> 'authenticated' then
    return new;                                  -- migrations and the dashboard pass through
  end if;
  me := public.fc_me();
  r := public.fc_roles();
  new.updated_at := now();

  if tg_table_name = 'audit_log' then
    -- The audit trail records who really did it and when, whatever the browser sent.
    new.actor_uid := auth.uid();
    new.data := new.data || jsonb_build_object('sid', me->>'id', 'by', me->>'name', 'ts', floor(extract(epoch from clock_timestamp()) * 1000));
    return new;
  end if;

  new.updated_by := auth.uid();
  if tg_op = 'INSERT' then
    if tg_table_name in ('tasks','clinical_events','mar_entries','assessments','wounds') then new.created_by := me->>'id'; end if;
    return new;
  end if;

  if new.id <> old.id then raise exception 'Records cannot be renamed' using errcode = '42501'; end if;
  if tg_table_name in ('tasks','clinical_events','mar_entries','assessments','wounds') then new.created_by := old.created_by; end if;

  select coalesce(array_agg(k), '{}') into changed
  from (select jsonb_object_keys(old.data) union select jsonb_object_keys(new.data)) t(k)
  where old.data->k is distinct from new.data->k;

  if tg_table_name = 'residents' then
    if r && array['DON','ADON','RN','LPN'] then
      if 'params' = any(changed) and not (r && array['DON','ADON','RN']) then
        raise exception 'Only an RN or nurse leader can change alert parameters' using errcode = '42501';
      end if;
    elsif r && array['Med Tech','CNA'] then
      if not (changed <@ array['vitals']) then
        raise exception 'This role can record vital signs but cannot change other parts of a resident record' using errcode = '42501';
      end if;
    elsif changed && clinical then
      raise exception 'This role cannot change the clinical record' using errcode = '42501';
    end if;

  elsif tg_table_name = 'tasks' then
    -- Frontline staff record what happened to a task (start it, complete it, say it was declined or could not be
    -- done, escalate it). Deferring, transferring, cancelling or rewriting a task takes a licensed nurse or therapist.
    if not (r && array['DON','ADON','RN','LPN','Clinical Staff']) and not (changed <@ array['done','started','escalated']) then
      raise exception 'This role can work a task but cannot defer, transfer, cancel or change it' using errcode = '42501';
    end if;

  elsif tg_table_name = 'mar_entries' then
    -- A documented dose keeps its resident, medication, date and time slot; corrections change the status and say why.
    if changed && array['rid','medId','date','slot'] then
      raise exception 'A medication entry cannot be moved to another resident, medication or time' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.fc_stamp() from public, anon, authenticated;

create trigger fc_stamp before insert or update on public.staff           for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.residents       for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.tasks           for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.clinical_events for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.mar_entries     for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.assessments     for each row execute function public.fc_stamp();
create trigger fc_stamp before insert or update on public.wounds          for each row execute function public.fc_stamp();
create trigger fc_stamp before insert on public.audit_log                 for each row execute function public.fc_stamp();

-- 5. Row-level rules ----------------------------------------------------------------------------------------------------
alter table public.staff           enable row level security;
alter table public.residents       enable row level security;
alter table public.tasks           enable row level security;
alter table public.clinical_events enable row level security;
alter table public.mar_entries     enable row level security;
alter table public.assessments     enable row level security;
alter table public.wounds          enable row level security;
alter table public.audit_log       enable row level security;

-- Nothing here is reachable without signing in (no rule admits a visitor, and visitors cannot write at all),
-- and the audit trail can only ever be read and added to.
revoke insert, update, delete, truncate on public.staff, public.residents, public.tasks, public.clinical_events, public.mar_entries, public.assessments, public.wounds, public.audit_log from anon;
revoke update, delete, truncate on public.audit_log from authenticated;

-- staff: every active staff member can read the directory; DON and Administrator manage accounts
create policy "staff read"   on public.staff for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "staff insert" on public.staff for insert to authenticated with check ((select public.fc_roles()) && array['DON','Administrator']);
create policy "staff update" on public.staff for update to authenticated using ((select public.fc_roles()) && array['DON','Administrator']);
create policy "staff delete" on public.staff for delete to authenticated using ((select public.fc_roles()) && array['DON','Administrator']);

-- residents: all active staff read; admissions by nurses and the Administrator; who may change which part is in fc_stamp
create policy "residents read"   on public.residents for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "residents insert" on public.residents for insert to authenticated with check ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Administrator']);
create policy "residents update" on public.residents for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Administrator']);
create policy "residents delete" on public.residents for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

create policy "tasks read"   on public.tasks for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "tasks insert" on public.tasks for insert to authenticated with check ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Clinical Staff','Administrator']);
create policy "tasks update" on public.tasks for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Clinical Staff']);
create policy "tasks delete" on public.tasks for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

create policy "events read"   on public.clinical_events for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "events insert" on public.clinical_events for insert to authenticated with check (cardinality((select public.fc_roles())) > 0);
create policy "events update" on public.clinical_events for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Clinical Staff']);
create policy "events delete" on public.clinical_events for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

create policy "mar read"   on public.mar_entries for select to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Administrator']);
create policy "mar insert" on public.mar_entries for insert to authenticated with check ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech']);
create policy "mar update" on public.mar_entries for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech']);
create policy "mar delete" on public.mar_entries for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

create policy "assessments read"   on public.assessments for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "assessments insert" on public.assessments for insert to authenticated with check ((select public.fc_roles()) && array['DON','ADON','RN','LPN']);
create policy "assessments update" on public.assessments for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN']);
create policy "assessments delete" on public.assessments for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

create policy "wounds read"   on public.wounds for select to authenticated using (cardinality((select public.fc_roles())) > 0);
create policy "wounds insert" on public.wounds for insert to authenticated with check ((select public.fc_roles()) && array['DON','ADON','RN','LPN']);
create policy "wounds update" on public.wounds for update to authenticated using ((select public.fc_roles()) && array['DON','ADON','RN','LPN']);
create policy "wounds delete" on public.wounds for delete to authenticated using ((select public.fc_roles()) && array['DON','ADON']);

-- audit trail: leaders and the Administrator read all of it, everyone reads their own entries, any active staff adds
create policy "audit read"   on public.audit_log for select to authenticated using ((select public.fc_roles()) && array['DON','ADON','Administrator'] or actor = (select public.fc_sid()));
create policy "audit insert" on public.audit_log for insert to authenticated with check (cardinality((select public.fc_roles())) > 0);

-- docs: what remains is settings and collaboration content
drop policy if exists "public reads sign-in directory" on public.docs;
create policy "public reads facility name" on public.docs for select to anon using (collection = 'config');
drop policy "read by role"   on public.docs;
drop policy "insert by role" on public.docs;
drop policy "update by role" on public.docs;
drop policy "delete by role" on public.docs;

create policy "read by role" on public.docs for select to authenticated using (
  case
    when cardinality((select public.fc_roles())) = 0 then collection = 'config'
    when collection = 'reminders'    then data->>'sid' = (select public.fc_sid())
    when collection = 'shiftreviews' then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'desk'         then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true
  end);
create policy "insert by role" on public.docs for insert to authenticated with check (
  case
    when cardinality((select public.fc_roles())) = 0 then false
    when collection = 'config'       then (select public.fc_roles()) && array['DON','Administrator']
    when collection = 'hub'          then (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection = 'reminders'    then data->>'sid' = (select public.fc_sid())
    when collection in ('shiftreviews', 'desk') then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON']
    when collection = 'training'     then id like (select public.fc_sid()) || '\_%' or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'orientation'  then id = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true
  end);
create policy "update by role" on public.docs for update to authenticated using (
  case
    when cardinality((select public.fc_roles())) = 0 then false
    when collection = 'config'       then (select public.fc_roles()) && array['DON','Administrator']
    when collection = 'hub'          then (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection in ('reminders', 'shiftreviews') then data->>'sid' = (select public.fc_sid())
    when collection = 'desk'         then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection = 'training'     then id like (select public.fc_sid()) || '\_%' or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'orientation'  then id = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true
  end) with check (true);
create policy "delete by role" on public.docs for delete to authenticated using (
  case
    when collection = 'config'    then (select public.fc_roles()) && array['DON','Administrator']
    when collection = 'reminders' then data->>'sid' = (select public.fc_sid())
    else (select public.fc_roles()) && array['DON','ADON']
  end);

-- The docs guard keeps only the rules for what is still in docs.
create or replace function public.fc_guard_docs() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r text[];
  changed text[];
begin
  if auth.uid() is null or coalesce(auth.role(), '') <> 'authenticated' then return new; end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op <> 'UPDATE' then return new; end if;
  if new.collection <> old.collection or new.id <> old.id then
    raise exception 'Records cannot be moved or renamed' using errcode = '42501';
  end if;
  r := public.fc_roles();
  select coalesce(array_agg(k), '{}') into changed
  from (select jsonb_object_keys(old.data) union select jsonb_object_keys(new.data)) t(k)
  where old.data->k is distinct from new.data->k;
  if new.collection = 'posts' and not (r && array['DON','ADON','Administrator']) and not (changed <@ array['acks']) then
    raise exception 'Only leadership can change an announcement' using errcode = '42501';
  elsif new.collection = 'shifts' and not (r && array['DON','ADON','Administrator']) and not (changed <@ array['requests']) then
    raise exception 'Only leadership can approve or change a posted shift' using errcode = '42501';
  end if;
  return new;
end $$;

-- 6. Live updates ---------------------------------------------------------------------------------------------------------
alter publication supabase_realtime add table public.staff, public.residents, public.tasks, public.clinical_events,
  public.mar_entries, public.assessments, public.wounds, public.audit_log;

commit;
