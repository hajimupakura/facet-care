-- Facet Care: rules for the leadership calendar, painted availability, personal goals and daily snapshots.
-- All four are rows in public.docs:
--   calendar   { sid, date, start, end, kind, title, with: [staff ids], cancelled }   read by staff, written by the owner
--   avail      { sid, week, slots }                                                 read by staff, written by the owner
--   goals      { sid, kind: goal | path, ... }                                      read by the owner and DON/ADON, written by the owner
--   snapshots  { date, census, medDue, ... }                                        read by staff, written by leadership
-- RESTRICTIVE policies, so they add to the general rules. The DON and ADON may add calendar rows for others when
-- demo data is reloaded. Fictional demonstration data only. This is not a HIPAA or SOC 2 control statement.

drop policy if exists "own calendar insert" on public.docs;
drop policy if exists "own calendar update" on public.docs;
drop policy if exists "goals read"          on public.docs;
drop policy if exists "goals write"         on public.docs;
drop policy if exists "goals update"        on public.docs;
drop policy if exists "snapshots insert"    on public.docs;
drop policy if exists "snapshots update"    on public.docs;

create policy "own calendar insert" on public.docs as restrictive for insert to authenticated with check (
  collection not in ('calendar', 'avail')
  or data->>'sid' = (select public.fc_sid())
  or (select public.fc_roles()) && array['DON','ADON']);
create policy "own calendar update" on public.docs as restrictive for update to authenticated
  using (collection not in ('calendar', 'avail') or data->>'sid' = (select public.fc_sid()))
  with check (collection not in ('calendar', 'avail') or data->>'sid' = (select public.fc_sid()));

create policy "goals read" on public.docs as restrictive for select to authenticated using (
  collection <> 'goals' or data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON']);
create policy "goals write" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'goals' or data->>'sid' = (select public.fc_sid()));
create policy "goals update" on public.docs as restrictive for update to authenticated
  using (collection <> 'goals' or data->>'sid' = (select public.fc_sid()))
  with check (collection <> 'goals' or data->>'sid' = (select public.fc_sid()));

create policy "snapshots insert" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'snapshots' or (select public.fc_roles()) && array['DON','ADON','Administrator']);
create policy "snapshots update" on public.docs as restrictive for update to authenticated using (
  collection <> 'snapshots' or (select public.fc_roles()) && array['DON','ADON','Administrator']);
