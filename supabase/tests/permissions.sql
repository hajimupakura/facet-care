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

-- Time off (0004): a person files and withdraws their own request; only leadership decides it.
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('STNA asks for time off', $q$insert into public.docs (collection, id, data) values ('timeoff', '_o1', '{"sid":"cna","status":"Requested","from":"2026-12-10","to":"2026-12-11"}')$q$, 'ok');
select public._fc_expect('STNA cannot file a request that is already approved', $q$insert into public.docs (collection, id, data) values ('timeoff', '_o2', '{"sid":"cna","status":"Approved","from":"2026-12-10","to":"2026-12-11"}')$q$, 'denied');
select public._fc_expect('STNA cannot file a request for someone else', $q$insert into public.docs (collection, id, data) values ('timeoff', '_o3', '{"sid":"lpn","status":"Requested","from":"2026-12-10","to":"2026-12-11"}')$q$, 'denied');
select public._fc_expect('STNA cannot approve their own request', $q$update public.docs set data = jsonb_set(data, '{status}', '"Approved"') where collection = 'timeoff' and id = '_o1'$q$, 'denied');
reset role;
select public._fc_login('lpn@facet.demo'); set local role authenticated;
select public._fc_expect('another staff member cannot see the request', $q$select 1 from public.docs where collection = 'timeoff' and id = '_o1'$q$, 'denied');
reset role;
select public._fc_login('adon@facet.demo'); set local role authenticated;
select public._fc_expect('ADON approves the request', $q$update public.docs set data = jsonb_set(data, '{status}', '"Approved"') where collection = 'timeoff' and id = '_o1'$q$, 'ok');
reset role;
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('STNA cannot change a decided request', $q$update public.docs set data = jsonb_set(data, '{status}', '"Withdrawn"') where collection = 'timeoff' and id = '_o1'$q$, 'denied');
reset role;

-- Direct messages (0005): only the two people in the conversation.
select public._fc_login('rn@facet.demo'); set local role authenticated;
select public._fc_expect('RN sends a direct message to the DON', $q$insert into public.docs (collection, id, data) values ('msgs', '_m1', '{"ch":"dm:don|rn","sid":"rn","text":"hello","ts":1}')$q$, 'ok');
select public._fc_expect('RN cannot post into someone else''s conversation', $q$insert into public.docs (collection, id, data) values ('msgs', '_m2', '{"ch":"dm:cna|don","sid":"rn","text":"hello","ts":1}')$q$, 'denied');
select public._fc_expect('RN still posts in a channel', $q$insert into public.docs (collection, id, data) values ('msgs', '_m3', '{"ch":"hall-100","sid":"rn","text":"hello","ts":1}')$q$, 'ok');
reset role;
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('a third person cannot read the conversation', $q$select 1 from public.docs where collection = 'msgs' and id = '_m1'$q$, 'denied');
select public._fc_expect('... but reads the channel', $q$select 1 from public.docs where collection = 'msgs' and id = '_m3'$q$, 'ok');
reset role;
select public._fc_login('don@facet.demo'); set local role authenticated;
select public._fc_expect('the DON reads their own conversation', $q$select 1 from public.docs where collection = 'msgs' and id = '_m1'$q$, 'ok');
reset role;
select public._fc_login('adon@facet.demo'); set local role authenticated;
select public._fc_expect('the ADON cannot delete a conversation they are not in', $q$delete from public.docs where collection = 'msgs' and id = '_m1'$q$, 'denied');
reset role;

-- Calendar, goals and snapshots (0006).
select public._fc_login('rn@facet.demo'); set local role authenticated;
select public._fc_expect('RN adds a personal goal', $q$insert into public.docs (collection, id, data) values ('goals', '_g1', '{"sid":"rn","kind":"goal","title":"x"}')$q$, 'ok');
select public._fc_expect('RN cannot add a goal for someone else', $q$insert into public.docs (collection, id, data) values ('goals', '_g2', '{"sid":"lpn","kind":"goal","title":"x"}')$q$, 'denied');
select public._fc_expect('RN cannot put an event on the DON''s calendar', $q$insert into public.docs (collection, id, data) values ('calendar', '_c1', '{"sid":"don","date":"2026-12-01","start":"09:00","end":"10:00","title":"x"}')$q$, 'denied');
select public._fc_expect('RN cannot write a facility snapshot', $q$insert into public.docs (collection, id, data) values ('snapshots', '_s1', '{"date":"2026-12-01"}')$q$, 'denied');
reset role;
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('another staff member cannot read the goal', $q$select 1 from public.docs where collection = 'goals' and id = '_g1'$q$, 'denied');
reset role;
select public._fc_login('admin@facet.demo'); set local role authenticated;
select public._fc_expect('Administrator keeps their own calendar', $q$insert into public.docs (collection, id, data) values ('calendar', '_c2', '{"sid":"admin","date":"2026-12-01","start":"09:00","end":"10:00","title":"x"}')$q$, 'ok');
select public._fc_expect('Administrator saves a snapshot', $q$insert into public.docs (collection, id, data) values ('snapshots', '_s2', '{"date":"2026-12-01"}')$q$, 'ok');
reset role;
select public._fc_login('don@facet.demo'); set local role authenticated;
select public._fc_expect('the DON cannot change the Administrator''s event', $q$update public.docs set data = jsonb_set(data, '{title}', '"y"') where collection = 'calendar' and id = '_c2'$q$, 'denied');
reset role;

-- Concerns from the floor and beginning a shift (0007).
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('STNA reports a concern', $q$insert into public.docs (collection, id, data) values ('concerns', '_k1', '{"sid":"cna","rid":"r001","status":"New","kind":"Skin change","text":"x"}')$q$, 'ok');
select public._fc_expect('STNA cannot resolve the concern', $q$update public.docs set data = jsonb_set(data, '{status}', '"Resolved"') where collection = 'concerns' and id = '_k1'$q$, 'denied');
select public._fc_expect('STNA begins their own shift', $q$insert into public.docs (collection, id, data) values ('shiftstart', '_b1', '{"sid":"cna","shift":"Day"}')$q$, 'ok');
select public._fc_expect('STNA cannot begin a shift for someone else', $q$insert into public.docs (collection, id, data) values ('shiftstart', '_b2', '{"sid":"lpn","shift":"Day"}')$q$, 'denied');
reset role;
select public._fc_login('lpn@facet.demo'); set local role authenticated;
select public._fc_expect('LPN acknowledges the concern', $q$update public.docs set data = jsonb_set(data, '{status}', '"Acknowledged"') where collection = 'concerns' and id = '_k1'$q$, 'ok');
reset role;
select public._fc_login('admin@facet.demo'); set local role authenticated;
select public._fc_expect('Administrator does not see clinical concerns', $q$select 1 from public.docs where collection = 'concerns' and id = '_k1'$q$, 'denied');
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
