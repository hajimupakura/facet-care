-- Facet Care: rules for time-off requests (the Availability page).
--
-- A request is a row in public.docs with collection = 'timeoff':
--   { sid, by, role, hall, from, to, kind, shift, note, status: Requested | Approved | Declined | Withdrawn, decidedBy, decidedAt }
-- Until this migration is applied the page still works, but the limits below are only applied by the interface.
--
-- These are RESTRICTIVE policies and a separate trigger, so they add to whichever general rules are in place
-- (0002 or 0003) and can be applied before or after 0003.
--
-- Fictional demonstration data only. This is not a HIPAA or SOC 2 control statement.

drop policy if exists "timeoff read"   on public.docs;
drop policy if exists "timeoff insert" on public.docs;
drop policy if exists "timeoff update" on public.docs;

-- A person sees their own requests; nursing leadership and the administrator see all of them.
create policy "timeoff read" on public.docs as restrictive for select to authenticated using (
  collection <> 'timeoff'
  or data->>'sid' = (select public.fc_sid())
  or (select public.fc_roles()) && array['DON','ADON','Administrator']);

-- A person files a request for themselves, and it starts as Requested. (The DON and ADON may add rows when demo data is reloaded.)
create policy "timeoff insert" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'timeoff'
  or (data->>'sid' = (select public.fc_sid()) and data->>'status' = 'Requested')
  or (select public.fc_roles()) && array['DON','ADON']);

create policy "timeoff update" on public.docs as restrictive for update to authenticated using (
  collection <> 'timeoff'
  or data->>'sid' = (select public.fc_sid())
  or (select public.fc_roles()) && array['DON','ADON','Administrator']);

-- Field rules: nobody moves a request to another person; only leadership decides it; the owner may only withdraw.
create or replace function public.fc_guard_timeoff() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r text[];
  changed text[];
begin
  if auth.uid() is null or coalesce(auth.role(), '') <> 'authenticated' then
    return new;
  end if;
  if new.data->>'status' is null or new.data->>'status' not in ('Requested','Approved','Declined','Withdrawn') then
    raise exception 'Unknown time-off status' using errcode = '23514';
  end if;
  if tg_op <> 'UPDATE' then
    return new;
  end if;
  if new.data->>'sid' is distinct from old.data->>'sid' then
    raise exception 'A time-off request cannot be moved to another person' using errcode = '42501';
  end if;
  r := public.fc_roles();
  if r && array['DON','ADON','Administrator'] then
    return new;
  end if;
  select coalesce(array_agg(k), '{}') into changed
  from (select jsonb_object_keys(old.data) union select jsonb_object_keys(new.data)) t(k)
  where old.data->k is distinct from new.data->k;
  if not (changed <@ array['status','note'])
     or old.data->>'status' <> 'Requested'
     or new.data->>'status' not in ('Requested','Withdrawn') then
    raise exception 'Only nursing leadership can decide a time-off request' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists fc_guard_timeoff on public.docs;
create trigger fc_guard_timeoff before insert or update on public.docs
  for each row when (new.collection = 'timeoff') execute function public.fc_guard_timeoff();
revoke all on function public.fc_guard_timeoff() from public, anon, authenticated;
