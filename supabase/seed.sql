-- Starter data so people can sign in: facility settings and the fictional staff directory.
insert into public.docs (collection, id, data) values
('config','facility','{"name": "Gemstone Gardens Care Center", "short": "Gemstone Gardens", "state": "OH", "halls": [{"id": "100", "name": "Ruby Hall", "unit": "Long-term care", "capacity": 22, "color": "#c8264e"}, {"id": "200", "name": "Diamond Hall", "unit": "Skilled rehab", "capacity": 25, "color": "#6f8fa8"}, {"id": "300", "name": "Emerald Hall", "unit": "Memory care", "capacity": 16, "color": "#0f9d6b"}, {"id": "400", "name": "Sapphire Hall", "unit": "Long-term care", "capacity": 16, "color": "#2d5bd7"}], "shifts": [{"id": "day", "name": "Day", "start": "07:00"}, {"id": "eve", "name": "Evening", "start": "15:00"}, {"id": "night", "name": "Night", "start": "23:00"}], "passTimes": ["06:00", "08:00", "12:00", "17:00", "20:00", "21:00"], "demo": true, "seededAt": 1793808000000, "product": "Facet Care"}'::jsonb),
('staff','admin','{"email": "admin@facet.demo", "name": "Dana Whitfield", "role": "Administrator", "hall": null, "pw": "aa49a04c8e723366bd32eb5c38e8ae772fcb0eefc3ab2ee231cb5f3938eacaa7", "active": true, "demo": true}'::jsonb),
('staff','adon','{"email": "adon@facet.demo", "name": "Peter Okafor, RN", "role": "ADON", "hall": null, "pw": "6e26a2c15393c68d6298a2c4f0335db0e8f1f004dda6529d32b76f880d9658c8", "active": true, "demo": true}'::jsonb),
('staff','cna','{"email": "cna@facet.demo", "name": "Jordan Ellis, STNA", "role": "CNA", "hall": "100", "pw": "03d514989b94fbaf7c89ddf18a8eba316a59ff29dc6862ef798d209722fa54bb", "active": true, "demo": true}'::jsonb),
('staff','don','{"email": "don@facet.demo", "name": "Monique Hargrove, RN", "role": "DON", "hall": null, "pw": "e1f00842729883c3da3a821c2d72ceac1d0febbbe177345df01131353151bc1b", "active": true, "demo": true}'::jsonb),
('staff','lpn','{"email": "lpn@facet.demo", "name": "Tasha Brennan, LPN", "role": "LPN", "hall": "200", "pw": "d90800990f7d7569e68b4eadf38df3009019c5cb397c9c989803829ea4050639", "active": true, "demo": true}'::jsonb),
('staff','lpn2','{"email": "lpn2@facet.demo", "name": "Miguel Arroyo, LPN", "role": "LPN", "hall": "300", "pw": "fd0e229e20a2db21bb6ce4b9d312e25fa534f60e986f7d4286d3cb36e7d449d4", "active": true, "demo": true}'::jsonb),
('staff','medtech','{"email": "medtech@facet.demo", "name": "Corinne Vale, CMT", "role": "Med Tech", "hall": "400", "pw": "344aabef4e4388fc78f46494946cf05d8f7f9e5650356cafbfc361dea81202a3", "active": true, "demo": true}'::jsonb),
('staff','rn','{"email": "rn@facet.demo", "name": "Grace Lindqvist, RN", "role": "RN", "hall": "100", "pw": "d39aeae1e2ab2a424a3a996677e67934a889f2da8fcc94b02429b14ab7fcd1bd", "active": true, "demo": true}'::jsonb),
('staff','therapy','{"email": "therapy@facet.demo", "name": "Renee Castillo, PT", "role": "Clinical Staff", "hall": null, "pw": "0a6a68da01480561c30313ff05e0f0e8a6d1313db95d9b5c6036568156d9c705", "active": true, "demo": true}'::jsonb),
('staff','s-aisha','{"email": "s-aisha@facet.demo", "name": "Aisha Bello, LPN", "role": "LPN", "hall": "200", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-marcus','{"email": "s-marcus@facet.demo", "name": "Marcus Hale, STNA", "role": "CNA", "hall": "100", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-lena','{"email": "s-lena@facet.demo", "name": "Lena Ortiz, STNA", "role": "CNA", "hall": "300", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-devon','{"email": "s-devon@facet.demo", "name": "Devon Price, RN", "role": "RN", "hall": "400", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-keisha','{"email": "s-keisha@facet.demo", "name": "Keisha Tran, CMT", "role": "Med Tech", "hall": "200", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-omar','{"email": "s-omar@facet.demo", "name": "Omar Siddiq, LPN", "role": "LPN", "hall": "300", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-ruth','{"email": "s-ruth@facet.demo", "name": "Ruth Kimani, STNA", "role": "CNA", "hall": "400", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-paul','{"email": "s-paul@facet.demo", "name": "Paul Nguyen, RN", "role": "RN", "hall": "100", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-hannah','{"email": "s-hannah@facet.demo", "name": "Hannah Brooks, STNA", "role": "CNA", "hall": "200", "pw": "", "active": true, "demo": false}'::jsonb),
('staff','s-jade','{"email": "s-jade@facet.demo", "name": "Jade Morrison, LPN", "role": "LPN", "hall": "400", "pw": "", "active": true, "demo": false}'::jsonb)
on conflict (collection, id) do update set data = excluded.data, updated_at = now();

-- Demo sign-in accounts (fictional staff). Password for all: Facet!2026
do $$
declare e text; uid uuid;
begin
  foreach e in array array['admin@facet.demo','adon@facet.demo','cna@facet.demo','don@facet.demo','lpn@facet.demo','lpn2@facet.demo','medtech@facet.demo','rn@facet.demo','therapy@facet.demo'] loop
    if not exists (select 1 from auth.users where email = e) then
      uid := gen_random_uuid();
      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token)
      values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', e, extensions.crypt('Facet!2026', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"demo":true}', now(), now(), '', '', '', '');
      insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
      values (gen_random_uuid(), uid, jsonb_build_object('sub', uid::text, 'email', e, 'email_verified', true), 'email', uid::text, now(), now(), now());
    end if;
  end loop;
end $$;
