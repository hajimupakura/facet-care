-- DRY RUN. Paste the whole file into the Supabase SQL Editor and run it.
-- It applies migration 0003, runs every permission check, then undoes everything.
-- Success looks like this error message:  ROLLBACK_OK: all permission checks passed
-- Any other error is a real failure; nothing is changed either way.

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

-- Checks the role and record rules (migrations 0002 + 0003) against the real database engine.
-- Run inside a transaction that is rolled back (the last statement raises on purpose), so nothing is changed:
--   begin;  <any migration not yet applied>  <this file>
-- A run that ends with "ROLLBACK_OK: all permission checks passed" is a pass; any other error is a failure.

create function public._fc_login(p_email text) returns void language plpgsql security definer as $$
declare u uuid;
begin
  select id into u from auth.users where email = p_email;
  if u is null then u := '00000000-0000-0000-0000-00000000dead'; end if;   -- a signed-in account that is not on staff
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated', 'email', p_email)::text, true);
  perform set_config('request.jwt.claim.sub', u::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
end $$;

-- Runs a statement as the current role and compares the outcome with what the rules should give.
create function public._fc_expect(p_name text, p_sql text, p_want text) returns void language plpgsql as $$
declare n bigint; got text;
begin
  begin
    execute p_sql; get diagnostics n = row_count;
    got := case when n > 0 then 'ok' else 'denied' end;
  exception when insufficient_privilege then got := 'denied';
            when integrity_constraint_violation then got := 'invalid';
            when check_violation or unique_violation or foreign_key_violation or not_null_violation then got := 'invalid';
  end;
  if got <> p_want then raise exception 'PERMISSION CHECK FAILED: % (wanted %, got %)', p_name, p_want, got; end if;
end $$;
create function public._fc_count(p_name text, p_collection text, p_want text) returns void language plpgsql as $$
declare n bigint;
begin
  execute format('select count(*) from public.%I', p_collection) into n;
  if (p_want = 'some' and n = 0) or (p_want = 'none' and n > 0) then raise exception 'PERMISSION CHECK FAILED: % (wanted %, saw % rows)', p_name, p_want, n; end if;
end $$;
grant execute on function public._fc_login(text), public._fc_expect(text, text, text), public._fc_count(text, text, text) to authenticated, anon;


-- not signed in: the facility name and the demo accounts on the sign-in screen, nothing else
set local role anon;
select public._fc_count('visitor sees the demo accounts', 'staff_public', 'some');
select public._fc_expect('visitor cannot read the staff table', 'select 1 from public.staff', 'denied');
select public._fc_expect('visitor cannot read residents', 'select 1 from public.residents', 'denied');
select public._fc_expect('sign-in directory carries no password data', $q$select 1 from public.staff_public where data ? 'pw'$q$, 'denied');
reset role;

-- signed in but not on staff
select public._fc_login('nobody@example.com'); set local role authenticated;
select public._fc_count('non-staff account sees no residents', 'residents', 'none');
select public._fc_count('non-staff account sees no staff', 'staff', 'none');
select public._fc_expect('non-staff account cannot add records', $q$insert into public.clinical_events (id, data) values ('_t0', '{"type":"note","ts":1}')$q$, 'denied');
reset role;

-- STNA
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_count('STNA sees residents', 'residents', 'some');
select public._fc_count('STNA does not see the medication record', 'mar_entries', 'none');
select public._fc_expect('STNA records vital signs', $q$update public.residents set data = jsonb_set(data, '{vitals}', coalesce(data->'vitals', '[]') || '[{"hr":72}]') where id = 'r001'$q$, 'ok');
select public._fc_expect('STNA cannot change medications', $q$update public.residents set data = jsonb_set(data, '{meds}', '[]') where id = 'r001'$q$, 'denied');
select public._fc_expect('STNA cannot document a medication', $q$insert into public.mar_entries (id, data) values ('_t1', '{"rid":"r001","status":"Administered","date":"2026-11-29","ts":1}')$q$, 'denied');
select public._fc_expect('STNA cannot change a staff account', $q$update public.staff set data = jsonb_set(data, '{role}', '"DON"') where id = 'cna'$q$, 'denied');
select public._fc_expect('STNA cannot delete a resident', $q$delete from public.residents where id = 'r001'$q$, 'denied');
select public._fc_expect('STNA records that a task was declined', $q$update public.tasks set data = jsonb_set(data, '{done}', '{"x":{"status":"Declined","reason":"Resident declined"}}') where id = (select min(id) from public.tasks)$q$, 'ok');
select public._fc_expect('STNA escalates a task', $q$update public.tasks set data = jsonb_set(data, '{escalated}', '{"x":{"reason":"red heel"}}') where id = (select min(id) from public.tasks)$q$, 'ok');
select public._fc_expect('STNA cannot cancel a task', $q$update public.tasks set data = jsonb_set(data, '{cancelled}', '{"reason":"x"}') where id = (select min(id) from public.tasks)$q$, 'denied');
select public._fc_expect('STNA cannot reassign a task', $q$update public.tasks set data = jsonb_set(data, '{assignee}', '"Someone"') where id = (select min(id) from public.tasks)$q$, 'denied');
select public._fc_expect('STNA writes an audit entry', $q$insert into public.audit_log (id, data) values ('_t4', '{"sid":"don","by":"Somebody Else","action":"x"}')$q$, 'ok');
select public._fc_expect('the audit entry is stamped with the real person', $q$select 1 from public.audit_log where id = '_t4' and actor = 'cna' and data->>'by' <> 'Somebody Else'$q$, 'ok');
select public._fc_expect('nobody edits the audit trail', $q$update public.audit_log set data = '{"action":"edited"}' where id = '_t4'$q$, 'denied');
select public._fc_expect('nobody deletes from the audit trail', $q$delete from public.audit_log where id = '_t4'$q$, 'denied');
reset role;

-- Med Tech
select public._fc_login('medtech@facet.demo'); set local role authenticated;
select public._fc_expect('Med Tech documents a medication', $q$insert into public.mar_entries (id, data) values ('_t5', '{"rid":"r001","medId":"m1","slot":"08:00","status":"Administered","date":"2026-11-29","ts":1795000000000}')$q$, 'ok');
select public._fc_expect('the entry records who documented it', $q$select 1 from public.mar_entries where id = '_t5' and created_by = 'medtech' and recorded_at is not null$q$, 'ok');
select public._fc_expect('a held dose needs a reason', $q$insert into public.mar_entries (id, data) values ('_t5b', '{"rid":"r001","status":"Held","date":"2026-11-29","ts":1}')$q$, 'invalid');
select public._fc_expect('an unknown medication status is rejected', $q$insert into public.mar_entries (id, data) values ('_t5c', '{"rid":"r001","status":"Given by AI","date":"2026-11-29","ts":1}')$q$, 'invalid');
select public._fc_expect('a dose must belong to a real resident', $q$insert into public.mar_entries (id, data) values ('_t5d', '{"rid":"nobody","status":"Administered","date":"2026-11-29","ts":1}')$q$, 'invalid');
select public._fc_expect('a documented dose cannot be moved to another resident', $q$update public.mar_entries set data = jsonb_set(data, '{rid}', '"r002"') where id = '_t5'$q$, 'denied');
select public._fc_expect('Med Tech cannot change orders', $q$update public.residents set data = jsonb_set(data, '{orders}', '[{"id":"x"}]') where id = 'r001'$q$, 'denied');
select public._fc_expect('Med Tech cannot complete an assessment', $q$insert into public.assessments (id, data) values ('_t6', '{"rid":"r001","type":"braden"}')$q$, 'denied');
reset role;

-- LPN
select public._fc_login('lpn@facet.demo'); set local role authenticated;
select public._fc_expect('LPN updates the care plan', $q$update public.residents set data = jsonb_set(data, '{carePlan}', '[]') where id = 'r001'$q$, 'ok');
select public._fc_expect('LPN cannot change alert parameters', $q$update public.residents set data = jsonb_set(data, '{params}', '{"sbpHi":200}') where id = 'r001'$q$, 'denied');
select public._fc_expect('LPN cannot change the facility setup', $q$update public.docs set data = jsonb_set(data, '{name}', '"x"') where collection = 'config' and id = 'facility'$q$, 'denied');
select public._fc_expect('LPN cannot delete clinical history', $q$delete from public.clinical_events where id = (select min(id) from public.clinical_events)$q$, 'denied');
select public._fc_expect('LPN defers a task', $q$update public.tasks set data = jsonb_set(data, '{defer}', '{"x":{"to":"16:00"}}') where id = (select min(id) from public.tasks)$q$, 'ok');
select public._fc_expect('a resident record must be marked fictional', $q$insert into public.residents (id, data) values ('_t7', '{"first":"Real","last":"Person","hall":"100","room":"199","bed":"A"}')$q$, 'invalid');
select public._fc_expect('two residents cannot hold the same bed', $q$insert into public.residents (id, data) select '_t8', jsonb_build_object('first','Second','last','Person','hall',hall,'room',room,'bed',bed,'fictional',true) from public.residents where id = 'r001'$q$, 'invalid');
select public._fc_expect('clinical records cannot be written to the old docs table', $q$insert into public.docs (collection, id, data) values ('residents', '_t9', '{}')$q$, 'invalid');
reset role;

-- RN
select public._fc_login('rn@facet.demo'); set local role authenticated;
select public._fc_expect('RN changes alert parameters', $q$update public.residents set data = jsonb_set(data, '{params}', '{"sbpHi":165}') where id = 'r001'$q$, 'ok');
select public._fc_expect('RN writes a note', $q$insert into public.clinical_events (id, data) values ('_t10', '{"type":"note","rid":"r001","ts":1795000000000,"by":"x"}')$q$, 'ok');
select public._fc_expect('an unknown event type is rejected', $q$insert into public.clinical_events (id, data) values ('_t11', '{"type":"prescription","rid":"r001","ts":1}')$q$, 'invalid');
reset role;

-- Administrator
select public._fc_login('admin@facet.demo'); set local role authenticated;
select public._fc_expect('Administrator cannot change medications', $q$update public.residents set data = jsonb_set(data, '{meds}', '[]') where id = 'r001'$q$, 'denied');
select public._fc_expect('Administrator updates contacts', $q$update public.residents set data = jsonb_set(data, '{contacts}', '[]') where id = 'r001'$q$, 'ok');
select public._fc_expect('Administrator cannot document a medication', $q$insert into public.mar_entries (id, data) values ('_t12', '{"rid":"r001","status":"Administered","date":"2026-11-29","ts":1}')$q$, 'denied');
select public._fc_expect('Administrator manages staff accounts', $q$update public.staff set data = jsonb_set(data, '{hall}', '"100"') where id = 'cna'$q$, 'ok');
reset role;

-- DON
select public._fc_login('don@facet.demo'); set local role authenticated;
select public._fc_expect('DON changes the facility setup', $q$update public.docs set data = jsonb_set(data, '{seededAt}', '1') where collection = 'config' and id = 'facility'$q$, 'ok');
select public._fc_expect('DON cannot delete a resident who still has records', $q$delete from public.residents where id = 'r001'$q$, 'invalid');
select public._fc_expect('a stored password is stripped', $q$update public.staff set data = data || '{"pw":"secret"}' where id = 'cna'$q$, 'ok');
select public._fc_expect('... and is not there afterwards', $q$select 1 from public.staff where data ? 'pw'$q$, 'denied');
reset role;

-- A person holding two roles gets both; a deactivated account gets nothing.
update public.staff set data = data || '{"roles":["CNA","Med Tech"]}' where id = 'cna';
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('STNA who is also a Med Tech documents a medication', $q$insert into public.mar_entries (id, data) values ('_t13', '{"rid":"r001","status":"Administered","date":"2026-11-29","ts":1}')$q$, 'ok');
reset role;
update public.staff set data = data || '{"active":false}' where id = 'cna';
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_count('deactivated account sees no residents', 'residents', 'none');
reset role;

do $$ begin raise exception 'ROLLBACK_OK: all permission checks passed'; end $$;
