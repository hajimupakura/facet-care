-- Facet Care: rules for beginning a shift and for concerns reported from the floor. Rows in public.docs:
--   shiftstart  { sid, shift, day, ts }                         written by the person themselves; read by them and DON/ADON
--   concerns    { rid, kind, urgency, text, sid, status, ... }   filed by any clinical staff member for themselves, starting as New;
--                                                               read by clinical staff; changed only by a licensed nurse
-- RESTRICTIVE policies, so they add to the general rules. Fictional demonstration data only. Not a HIPAA or SOC 2 statement.

drop policy if exists "shiftstart read"   on public.docs;
drop policy if exists "shiftstart insert" on public.docs;
drop policy if exists "shiftstart update" on public.docs;
drop policy if exists "concerns read"     on public.docs;
drop policy if exists "concerns insert"   on public.docs;
drop policy if exists "concerns update"   on public.docs;

create policy "shiftstart read" on public.docs as restrictive for select to authenticated using (
  collection <> 'shiftstart' or data->>'sid' = (select public.fc_sid()) or (select public.fc_roles()) && array['DON','ADON']);
create policy "shiftstart insert" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'shiftstart' or data->>'sid' = (select public.fc_sid()));
create policy "shiftstart update" on public.docs as restrictive for update to authenticated
  using (collection <> 'shiftstart' or data->>'sid' = (select public.fc_sid()))
  with check (collection <> 'shiftstart' or data->>'sid' = (select public.fc_sid()));

create policy "concerns read" on public.docs as restrictive for select to authenticated using (
  collection <> 'concerns' or (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Clinical Staff']);
create policy "concerns insert" on public.docs as restrictive for insert to authenticated with check (
  collection <> 'concerns'
  or (data->>'sid' = (select public.fc_sid()) and data->>'status' = 'New'
      and (select public.fc_roles()) && array['DON','ADON','RN','LPN','Med Tech','CNA','Clinical Staff']));
create policy "concerns update" on public.docs as restrictive for update to authenticated using (
  collection <> 'concerns' or (select public.fc_roles()) && array['DON','ADON','RN','LPN']);
