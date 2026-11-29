-- Facet Care: role-based permissions enforced in the database.
--
-- Before this migration every signed-in user could read and write every record, and role limits lived only in the
-- interface. From here on the database decides, from the signed-in account's staff record, what that person may
-- read and change. Hiding a button is no longer the only protection.
--
-- Fictional demonstration data only. This is not a HIPAA or SOC 2 control statement.

-- 1. Which sign-in belongs to which staff record -------------------------------------------------------------------
-- Kept in its own table that the public API cannot write to, so nobody can attach their sign-in to a different
-- staff record (for example by changing their e-mail address).
create table if not exists public.staff_auth (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  staff_id text not null unique,
  linked_at timestamptz not null default now()
);
alter table public.staff_auth enable row level security;
revoke all on public.staff_auth from anon, authenticated;
-- (no policies: only the database owner and the service role can read or change the links)

-- Link the demo sign-ins to their staff records.
insert into public.staff_auth (user_id, staff_id)
select u.id, d.id
from auth.users u
join public.docs d on d.collection = 'staff' and lower(d.data->>'email') = lower(u.email)
where (d.data->>'demo')::boolean is true
on conflict (user_id) do nothing;

-- 2. Who is asking --------------------------------------------------------------------------------------------------
create or replace function public.fc_me() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select d.data || jsonb_build_object('id', d.id)
  from public.staff_auth a
  join public.docs d on d.collection = 'staff' and d.id = a.staff_id
  where a.user_id = auth.uid() and coalesce((d.data->>'active')::boolean, true)
$$;

-- A person can hold more than one role ("roles": ["RN", "ADON"]); their permissions are the roles they were given.
create or replace function public.fc_roles() returns text[]
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select case when jsonb_typeof(m->'roles') = 'array' and jsonb_array_length(m->'roles') > 0
                then array(select jsonb_array_elements_text(m->'roles'))
                else array[m->>'role'] end
    from (select public.fc_me() as m) x where m is not null), '{}'::text[])
$$;

create or replace function public.fc_sid() returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select public.fc_me()->>'id'
$$;

revoke all on function public.fc_me(), public.fc_roles(), public.fc_sid() from public, anon;
grant execute on function public.fc_me(), public.fc_roles(), public.fc_sid() to authenticated;

-- 3. Row-level rules ------------------------------------------------------------------------------------------------
drop policy if exists "staff read"   on public.docs;
drop policy if exists "staff insert" on public.docs;
drop policy if exists "staff update" on public.docs;
drop policy if exists "staff delete" on public.docs;
drop policy if exists "read by role"   on public.docs;
drop policy if exists "insert by role" on public.docs;
drop policy if exists "update by role" on public.docs;
drop policy if exists "delete by role" on public.docs;

-- Role groups used below
--   leaders   DON, ADON                      licensed  DON, ADON, RN, LPN
--   managers  DON, Administrator             med pass  licensed + Med Tech

create policy "read by role" on public.docs for select to authenticated using (
  case
    when cardinality((select public.fc_roles())) = 0 then collection = 'config'            -- signed in but not on staff
    when collection = 'mar'          then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Administrator']
    when collection = 'audit'        then (select public.fc_roles()) && array['DON','ADON','Administrator'] or data->>'sid' = (select public.fc_sid())
    when collection = 'reminders'    then data->>'sid' = (select public.fc_sid())
    when collection = 'shiftreviews' then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'desk'         then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true
  end);

create policy "insert by role" on public.docs for insert to authenticated with check (
  case
    when cardinality((select public.fc_roles())) = 0 then false
    when collection in ('config', 'staff')  then (select public.fc_roles()) && array['DON','Administrator']
    when collection = 'hub'                 then (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection = 'residents'           then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Administrator']   -- admissions
    when collection = 'tasks'               then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Clinical Staff','Administrator']
    when collection = 'mar'                 then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech']
    when collection in ('udas', 'wounds')   then (select public.fc_roles()) && array['DON','ADON','RN','LPN']
    when collection in ('audit', 'reminders') then data->>'sid' = (select public.fc_sid())
    when collection in ('shiftreviews', 'desk') then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON']   -- DON reloads demo data
    when collection = 'training'            then id like (select public.fc_sid()) || '\_%' or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'orientation'         then id = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true    -- events, messages, posts, shifts, recognition, checklists, templates, quality projects
  end);

create policy "update by role" on public.docs for update to authenticated
using (
  case
    when cardinality((select public.fc_roles())) = 0 then false
    when collection = 'audit'               then false                                     -- the audit trail is append-only
    when collection in ('config', 'staff')  then (select public.fc_roles()) && array['DON','Administrator']
    when collection = 'hub'                 then (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection = 'residents'           then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Administrator']   -- field rules in fc_guard_docs
    when collection = 'tasks'               then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Clinical Staff']
    when collection = 'events'              then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','Clinical Staff']
    when collection = 'mar'                 then (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech']
    when collection in ('udas', 'wounds')   then (select public.fc_roles()) && array['DON','ADON','RN','LPN']
    when collection in ('reminders', 'shiftreviews') then data->>'sid' = (select public.fc_sid())
    when collection = 'desk'                then data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    when collection = 'training'            then id like (select public.fc_sid()) || '\_%' or (select public.fc_roles()) && array['DON','ADON']
    when collection = 'orientation'         then id = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON','Administrator']
    else true
  end)
with check (true);   -- the row was already allowed by USING; field-level rules are enforced by fc_guard_docs

create policy "delete by role" on public.docs for delete to authenticated using (
  case
    when collection = 'audit'               then false
    when collection in ('config', 'staff')  then (select public.fc_roles()) && array['DON','Administrator']
    when collection in ('reminders')        then data->>'sid' = (select public.fc_sid())
    else (select public.fc_roles()) && array['DON','ADON']
  end);

-- 4. Field-level rules ----------------------------------------------------------------------------------------------
-- One resident is one JSON document, so "who may change which part" is checked here until the record is split
-- into typed tables. Requests that do not come from a signed-in app user (migrations, the dashboard) pass through.
create or replace function public.fc_guard_docs() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r text[];
  changed text[];
  clinical constant text[] := array['meds','orders','labs','params','vitals','carePlan','treatments','allergies','dx','code','diet','baseline','hospital'];
begin
  if auth.uid() is null or coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  if tg_op <> 'UPDATE' then
    return new;
  end if;
  if new.collection <> old.collection or new.id <> old.id then
    raise exception 'Records cannot be moved or renamed' using errcode = '42501';
  end if;

  r := public.fc_roles();
  select coalesce(array_agg(k), '{}') into changed
  from (select jsonb_object_keys(old.data) union select jsonb_object_keys(new.data)) t(k)
  where old.data->k is distinct from new.data->k;

  if new.collection = 'residents' then
    if r && array['DON','ADON','RN','LPN'] then
      if 'params' = any(changed) and not (r && array['DON','ADON','RN']) then
        raise exception 'Only an RN or nurse leader can change alert parameters' using errcode = '42501';
      end if;
    elsif r && array['Med Tech','CNA'] then
      if not (changed <@ array['vitals']) then
        raise exception 'This role can record vital signs but cannot change other parts of a resident record' using errcode = '42501';
      end if;
    else   -- Administrator: demographics and contacts, never the clinical record
      if changed && clinical then
        raise exception 'This role cannot change the clinical record' using errcode = '42501';
      end if;
    end if;

  elsif new.collection = 'tasks' then
    if not (r && array['DON','ADON','RN','LPN','Clinical Staff']) and not (changed <@ array['done']) then
      raise exception 'This role can complete tasks but cannot change them' using errcode = '42501';
    end if;

  elsif new.collection = 'posts' then
    if not (r && array['DON','ADON','Administrator']) and not (changed <@ array['acks']) then
      raise exception 'Only leadership can change an announcement' using errcode = '42501';
    end if;

  elsif new.collection = 'shifts' then
    if not (r && array['DON','ADON','Administrator']) and not (changed <@ array['requests']) then
      raise exception 'Only leadership can approve or change a posted shift' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists fc_guard_docs on public.docs;
create trigger fc_guard_docs before insert or update on public.docs
  for each row execute function public.fc_guard_docs();
revoke all on function public.fc_guard_docs() from public, anon, authenticated;
