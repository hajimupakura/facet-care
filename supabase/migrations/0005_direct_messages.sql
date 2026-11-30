-- Facet Care: direct messages are private to the two people in them.
--
-- A message is a row in public.docs with collection = 'msgs'. Channel messages have ch = 'all-staff', 'nursing' or
-- 'hall-<id>'. A direct message has ch = 'dm:<staff id>|<staff id>' (the two ids in alphabetical order).
-- Until this migration is applied, direct messages are only hidden by the interface.
--
-- RESTRICTIVE policies, so they add to the general rules and do not depend on which of those is in place.
-- Fictional demonstration data only. This is not a HIPAA or SOC 2 control statement.

drop policy if exists "dm read"   on public.docs;
drop policy if exists "dm insert" on public.docs;
drop policy if exists "dm update" on public.docs;
drop policy if exists "dm delete" on public.docs;

create policy "dm read" on public.docs as restrictive for select to authenticated using (
  collection <> 'msgs' or coalesce(data->>'ch', '') not like 'dm:%'
  or (select public.fc_sid()) = any(string_to_array(substr(data->>'ch', 4), '|')));

create policy "dm insert" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'msgs' or coalesce(data->>'ch', '') not like 'dm:%'
  or ((select public.fc_sid()) = any(string_to_array(substr(data->>'ch', 4), '|')) and data->>'sid' = (select public.fc_sid())));

create policy "dm update" on public.docs as restrictive for update to authenticated using (
  collection <> 'msgs' or coalesce(data->>'ch', '') not like 'dm:%'
  or (select public.fc_sid()) = any(string_to_array(substr(data->>'ch', 4), '|')))
  with check (
  collection <> 'msgs' or coalesce(data->>'ch', '') not like 'dm:%'
  or (select public.fc_sid()) = any(string_to_array(substr(data->>'ch', 4), '|')));

-- Nobody else can delete them either (the general rule lets the DON and ADON delete collaboration content).
create policy "dm delete" on public.docs as restrictive for delete to authenticated using (
  collection <> 'msgs' or coalesce(data->>'ch', '') not like 'dm:%'
  or (select public.fc_sid()) = any(string_to_array(substr(data->>'ch', 4), '|')));
