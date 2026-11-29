-- Facet Care: document store for the workspace + demo requests from the website.
-- Fictional demonstration data only. Do not store real resident information without a HIPAA-eligible plan and a BAA.

create table if not exists public.docs (
  collection text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid(),
  primary key (collection, id)
);
create index if not exists docs_collection_updated on public.docs (collection, updated_at desc);

alter table public.docs enable row level security;

-- Before sign-in the app only needs the facility name and the staff directory for the sign-in screen.
create policy "public reads sign-in directory" on public.docs for select to anon
  using (collection in ('config', 'staff'));
-- Signed-in staff read and write the facility's records.
create policy "staff read"   on public.docs for select to authenticated using (true);
create policy "staff insert" on public.docs for insert to authenticated with check (true);
create policy "staff update" on public.docs for update to authenticated using (true) with check (true);
create policy "staff delete" on public.docs for delete to authenticated using (true);

alter publication supabase_realtime add table public.docs;

-- Convenience views for reporting in the Supabase dashboard (respect the caller's permissions).
create or replace view public.residents with (security_invoker = true) as
  select id, data->>'first' as first_name, data->>'last' as last_name, data->>'hall' as hall,
         data->>'room' as room, data->>'bed' as bed, data->>'code' as code_status, data->>'payer' as payer,
         data->>'admit' as admitted, updated_at
  from public.docs where collection = 'residents';
create or replace view public.staff_directory with (security_invoker = true) as
  select id, data->>'name' as name, data->>'role' as role, data->>'hall' as hall, data->>'email' as email, updated_at
  from public.docs where collection = 'staff';

-- Demo requests from the marketing site: anyone can submit, nobody can read through the public API.
create table if not exists public.demo_requests (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 200),
  email       text not null check (char_length(email) between 3 and 320),
  phone       text check (char_length(phone) <= 60),
  role        text check (char_length(role) <= 120),
  facility    text check (char_length(facility) <= 200),
  beds        text check (char_length(beds) <= 60),
  state       text check (char_length(state) <= 60),
  current_ehr text check (char_length(current_ehr) <= 120),
  interests   text[] not null default '{}',
  notes       text check (char_length(notes) <= 2000)
);
alter table public.demo_requests enable row level security;
create policy "anyone can submit a demo request" on public.demo_requests for insert to anon, authenticated with check (true);
