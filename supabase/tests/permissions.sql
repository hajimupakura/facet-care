-- Checks the role rules in migrations/0002_role_permissions.sql against the real database engine.
-- Run inside a transaction that is rolled back (the last statement raises on purpose), so nothing is changed:
--   begin;  <0002_role_permissions.sql>  <this file>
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
  end;
  if got <> p_want then raise exception 'PERMISSION CHECK FAILED: % (wanted %, got %)', p_name, p_want, got; end if;
end $$;
create function public._fc_count(p_name text, p_collection text, p_want text) returns void language plpgsql as $$
declare n bigint;
begin
  select count(*) into n from public.docs where collection = p_collection;
  if (p_want = 'some' and n = 0) or (p_want = 'none' and n > 0) then raise exception 'PERMISSION CHECK FAILED: % (wanted %, saw % rows)', p_name, p_want, n; end if;
end $$;
grant execute on function public._fc_login(text), public._fc_expect(text, text, text), public._fc_count(text, text, text) to authenticated, anon;

-- not signed in: the sign-in screen only
set local role anon;
select public._fc_count('visitor sees the staff directory', 'staff', 'some');
select public._fc_count('visitor sees no residents', 'residents', 'none');
reset role;

-- signed in but not on staff
select public._fc_login('nobody@example.com'); set local role authenticated;
select public._fc_count('non-staff account sees no residents', 'residents', 'none');
select public._fc_count('non-staff account sees no staff', 'staff', 'none');
select public._fc_expect('non-staff account cannot add records', $q$insert into public.docs (collection, id, data) values ('events', '_t0', '{}')$q$, 'denied');
reset role;

-- STNA
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_count('STNA sees residents', 'residents', 'some');
select public._fc_count('STNA does not see the medication record', 'mar', 'none');
select public._fc_expect('STNA records vital signs', $q$update public.docs set data = jsonb_set(data, '{vitals}', coalesce(data->'vitals', '[]') || '[{"hr":72}]') where collection = 'residents' and id = 'r001'$q$, 'ok');
select public._fc_expect('STNA cannot change medications', $q$update public.docs set data = jsonb_set(data, '{meds}', '[]') where collection = 'residents' and id = 'r001'$q$, 'denied');
select public._fc_expect('STNA cannot document a medication', $q$insert into public.docs (collection, id, data) values ('mar', '_t1', '{"status":"Administered"}')$q$, 'denied');
select public._fc_expect('STNA cannot change a staff account', $q$update public.docs set data = jsonb_set(data, '{role}', '"DON"') where collection = 'staff' and id = 'cna'$q$, 'denied');
select public._fc_expect('STNA cannot delete a resident', $q$delete from public.docs where collection = 'residents' and id = 'r001'$q$, 'denied');
select public._fc_expect('STNA cannot admit a resident', $q$insert into public.docs (collection, id, data) values ('residents', '_t2', '{}')$q$, 'denied');
select public._fc_expect('STNA completes a task', $q$update public.docs set data = jsonb_set(data, '{done}', '{"x":{"by":"t"}}') where collection = 'tasks' and id = (select min(id) from public.docs where collection = 'tasks')$q$, 'ok');
select public._fc_expect('STNA cannot rewrite a task', $q$update public.docs set data = jsonb_set(data, '{title}', '"changed"') where collection = 'tasks' and id = (select min(id) from public.docs where collection = 'tasks')$q$, 'denied');
select public._fc_expect('STNA cannot write an audit entry in someone else''s name', $q$insert into public.docs (collection, id, data) values ('audit', '_t3', '{"sid":"don","action":"x"}')$q$, 'denied');
select public._fc_expect('STNA writes their own audit entry', $q$insert into public.docs (collection, id, data) values ('audit', '_t4', '{"sid":"cna","action":"x"}')$q$, 'ok');
select public._fc_expect('nobody edits the audit trail', $q$update public.docs set data = '{"sid":"cna","action":"edited"}' where collection = 'audit' and id = '_t4'$q$, 'denied');
reset role;

-- Med Tech
select public._fc_login('medtech@facet.demo'); set local role authenticated;
select public._fc_expect('Med Tech documents a medication', $q$insert into public.docs (collection, id, data) values ('mar', '_t5', '{"status":"Administered"}')$q$, 'ok');
select public._fc_expect('Med Tech cannot change orders', $q$update public.docs set data = jsonb_set(data, '{orders}', '[{"id":"x"}]') where collection = 'residents' and id = 'r001'$q$, 'denied');
select public._fc_expect('Med Tech cannot complete an assessment', $q$insert into public.docs (collection, id, data) values ('udas', '_t6', '{}')$q$, 'denied');
reset role;

-- LPN
select public._fc_login('lpn@facet.demo'); set local role authenticated;
select public._fc_expect('LPN updates the care plan', $q$update public.docs set data = jsonb_set(data, '{carePlan}', '[]') where collection = 'residents' and id = 'r001'$q$, 'ok');
select public._fc_expect('LPN cannot change alert parameters', $q$update public.docs set data = jsonb_set(data, '{params}', '{"sbpHi":200}') where collection = 'residents' and id = 'r001'$q$, 'denied');
select public._fc_expect('LPN cannot change the facility setup', $q$update public.docs set data = jsonb_set(data, '{name}', '"x"') where collection = 'config' and id = 'facility'$q$, 'denied');
select public._fc_expect('LPN cannot delete clinical history', $q$delete from public.docs where collection = 'events' and id = (select min(id) from public.docs where collection = 'events')$q$, 'denied');
reset role;

-- RN
select public._fc_login('rn@facet.demo'); set local role authenticated;
select public._fc_expect('RN changes alert parameters', $q$update public.docs set data = jsonb_set(data, '{params}', '{"sbpHi":165}') where collection = 'residents' and id = 'r001'$q$, 'ok');
select public._fc_expect('RN cannot move a record to another collection', $q$update public.docs set collection = 'config' where collection = 'residents' and id = 'r001'$q$, 'denied');
reset role;

-- Administrator
select public._fc_login('admin@facet.demo'); set local role authenticated;
select public._fc_expect('Administrator cannot change medications', $q$update public.docs set data = jsonb_set(data, '{meds}', '[]') where collection = 'residents' and id = 'r001'$q$, 'denied');
select public._fc_expect('Administrator updates contacts', $q$update public.docs set data = jsonb_set(data, '{contacts}', '[]') where collection = 'residents' and id = 'r001'$q$, 'ok');
select public._fc_expect('Administrator cannot document a medication', $q$insert into public.docs (collection, id, data) values ('mar', '_t7', '{}')$q$, 'denied');
select public._fc_expect('Administrator manages staff accounts', $q$update public.docs set data = jsonb_set(data, '{hall}', '"100"') where collection = 'staff' and id = 'cna'$q$, 'ok');
reset role;

-- DON
select public._fc_login('don@facet.demo'); set local role authenticated;
select public._fc_expect('DON changes the facility setup', $q$update public.docs set data = jsonb_set(data, '{seededAt}', '1') where collection = 'config' and id = 'facility'$q$, 'ok');
select public._fc_expect('DON cannot delete the audit trail', $q$delete from public.docs where collection = 'audit'$q$, 'denied');
reset role;

-- A person holding two roles gets both; a deactivated account gets nothing.
update public.docs set data = data || '{"roles":["CNA","Med Tech"]}' where collection = 'staff' and id = 'cna';
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_expect('STNA who is also a Med Tech documents a medication', $q$insert into public.docs (collection, id, data) values ('mar', '_t8', '{}')$q$, 'ok');
reset role;
update public.docs set data = data || '{"active":false}' where collection = 'staff' and id = 'cna';
select public._fc_login('cna@facet.demo'); set local role authenticated;
select public._fc_count('deactivated account sees no residents', 'residents', 'none');
reset role;

do $$ begin raise exception 'ROLLBACK_OK: all permission checks passed'; end $$;
