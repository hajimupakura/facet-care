# Facet Care — project notes

Role-based AI co-pilot and clinical workspace for nursing homes. **Demo only: all residents, staff and records are fictional. Never add real resident data.**

## Stack
- Next.js 15 (App Router), deployed on Vercel (team `zambezi` / `investzambezi`)
- Supabase project `facet-care` (ref `slkoyynxwzhcokqnipcv`, org `hmpakula`, us-east-1): Postgres, Auth, Realtime
- Optional AI drafting via `/api/ai` when `ANTHROPIC_API_KEY` is set (off otherwise; the app hides AI-only features)

## Layout
- `app/page.tsx` — marketing homepage. Markup in `lib/site-markup.ts`, behaviour in `public/site/site.js`, styles in `public/site/site.css`. Demo form inserts into `public.demo_requests`.
- `app/app/page.tsx` + `components/FacetApp.tsx` — the workspace. The interface is the original vanilla-JS app in `public/facet/app.js` / `app.css`, loaded on the client.
- `lib/claude-shim.ts` — data layer. Exposes a document-store API (`doc/collection/where/orderBy/limit/onSnapshot/set/update/delete`) as `window.claude.use("db")` with an in-memory cache and Realtime. Clinical collections map to their own tables (`residents`, `staff`, `tasks`, `events`→`clinical_events`, `mar`→`mar_entries`, `udas`→`assessments`, `wounds`, `audit`→`audit_log`); everything else is a row in `public.docs (collection, id, data jsonb)`. It also runs on a database that has not had migration 0003 (everything in `docs`), so code can be released before the database is migrated.
- `legacy/*.source.html` — the original single-file app and website. **`public/facet/*`, `public/site/*` and `lib/*-markup.ts` are generated** from them by `npm run build:legacy` (`scripts/build-legacy.py`), which also applies the palette, the editorial styling and the Supabase sign-in patches. Change the sources or the script, then regenerate; don't hand-edit generated files.
- `supabase/migrations/0001_init.sql`, `supabase/seed.sql` — schema, RLS, starter data, demo auth users.

## Conventions
- Homepage: the current design is the owner's "premium v3" page (`legacy/site.source.html`; earlier ones are kept beside it). Its interactive samples (day tour, role preview, Facet Intelligence, Facet Live, scenarios, value calculator, assessment) are scripted and labelled as illustrative or proposed; keep those labels. The live-site wiring (links to `/app`, the demo-request dialog, photo fallback) is written in that source. Sections taken from the owner's later "v5" concept (floor plan, morning brief, Facet Teams, availability calendar, performance charts, in the lab, stage cards, founding-facilities form, trust commitments) sit in `<section class="v5">` blocks: their styles are scoped under `.v5` with that concept's colour variables remapped to this site's navy, slate and gold, Georgia and Arial. The owner asked that the live colours and fonts never change when features are brought over. To keep the page short, the samples are grouped into three `.tabset` blocks (See it work, Inside the platform, Plan your start) that show one section at a time; links to a section inside a group open its tab. Photos are the owner's own images in `public/site/img/premium-*.jpg` (about 506 px square each); no third-party stock photos remain.
- Look: editorial. Navy `#172b49`, slate blue `#42658c`, warm beige `#e4d4b9` / `#f5f2ed`, Georgia serif headings, Arial body, squared corners. The homepage design comes from the owner's `legacy/site.source.html`; the app is matched to it in `scripts/build-legacy.py` (`ED`, `ED_CSS`). The owner does not want green/teal accents. Hall gem colours (Ruby, Diamond, Emerald, Sapphire) and semantic status colours are separate from the accent.
- DON and ADON land on the leadership page (`leaderView`, also served at `#dashboard`): six numbered sections (facility at a glance, clinical exceptions, follow-through by hall, compliance due, people, morning meeting) and leadership shortcuts. Their med-pass tools sit in the menu group "Covering the floor". Only the DON account may reload demo data.
- Workspace pages that mirror the homepage samples, all calculated from the records (block "Live workspace additions" before `view()` in the app source): Floor Plan (`#floorplan`, every role; the Administrator sees occupancy only), My Day (`#myday`, floor roles, from `shiftModel()`), Morning Brief (`#brief`, DON/ADON/Administrator; sharing posts counts only, never resident names; e-mail/text delivery is labelled not connected), Availability (`#availability`, time-off requests in the `timeoff` collection; approving can post a cover shift), "Live workload by hall" on the leadership page, incident follow-through steps in the incident dialog, charts on Analytics and My Performance, and `/task @name … by 14:00` and `/escalate …` in Messages (a real task / a high-priority Desk item). Each step is recorded by a person; nothing is marked done automatically.
- The side menu is grouped into drop-downs (My Shift, Halls, My work, Facility, Grow, Admin, Covering the floor). My Shift and the group holding the current page start open; each person's open/closed choices are kept in `localStorage` (`fc_navgrp`), and a closed group shows the total of its badges.
- Each role (DON/ADON, RN, LPN, Med Tech, STNA/CNA, Therapy, Administrator) sees only what fits its job; see `roleKind()`, `ROLE_NAV` and the role views in the app source.
- AI never prescribes, changes doses, discontinues meds, marks doses given, signs notes or codes the MDS. Keep that rule in any new feature.
- Demo sign-in: `<role>@facet.demo` (don, adon, rn, lpn, lpn2, medtech, cna, therapy, admin), password `Facet!2026`. The app checks the staff record, then opens a Supabase Auth session (`window.__fcAuth`).

## Data and permissions
- Demo facility: `npm run seed` runs `scripts/seed/generate.py` (100 fictional residents, 25 per hall: Ruby 101–125 long-term care, Emerald 201–225 memory care, Sapphire 301–325 long-term care, Diamond 401–425 skilled rehab), embeds the result in `legacy/app.source.html` and regenerates `public/facet/seed.json`. Hall ids (`100`–`400`) are keys only; behaviour keys off the hall's `kind` / `unit`, never the id or the facility name.
- Structured tables (`0003_structured_tables.sql`) keep each record as `data jsonb` plus typed generated columns with constraints (known medication statuses, a reason when a dose is not given, one resident per bed, residents must be marked fictional, links to residents). `audit_log` is insert-only and stamps the real actor and time.
- Permissions are enforced in the database (`0002`, `0003`): row rules per table plus the `fc_stamp` / `fc_guard_docs` triggers for field-level rules. `PERMS` in the app source only decides what to show. Change both together, and keep `tests/permissions.js` (the test mirror) in step.
- Time-off rules are in `0004_time_off.sql` (restrictive policies plus the `fc_guard_timeoff` trigger, independent of 0003): a person sees and files only their own request and may withdraw it; DON/ADON/Administrator decide. Applied to the live database on 2026-11-30, together with 0003; `supabase/tests/permissions.sql` passed against it.
- A sign-in is tied to its staff record through `public.staff_auth`, which the public API cannot write. New demo accounts need a row there.
- The data layer (`lib/claude-shim.ts`) changes existing records with UPDATE and adds new ones with INSERT so the right rule applies to each.

## Testing and release
- `npm run build && npx next start -p 3111`, then `npm run test:e2e` (Playwright against an in-browser fake database that applies the same role rules).
- `supabase/tests/permissions.sql` checks the real rules: run `begin;` + the migration + the test file; it ends by raising `ROLLBACK_OK`, so nothing is kept.
- Work on a branch, share the Vercel preview, and merge to `main` (production) only when the owner approves. Preview and production share one database, so database migrations and demo-data reloads are part of the go-live step, not the preview.

## Known gaps / next steps
- Task engine: outcomes live on the task per day (`done[day] = {status, reason, by, ts, doc, review}`, plus `started`, `escalated`, `defer`, `history`, `cancelled`). Frontline roles may set `done`, `started`, `escalated`; defer/transfer/cancel need a licensed nurse or therapist (UI `canManageTask`, database `fc_stamp`).
- Staff added in the app do not get a sign-in yet (needs a server-side function). Before sign-in only demo accounts' names and roles are readable (`staff_public`); password hashes are no longer stored.
- Collaboration areas (messages, recognition, checklists, templates, quality projects) are writable by any active staff member; leadership-only actions there are still enforced in the interface only.
- Vital signs, medications, orders and care plans still live inside the resident record (guarded field by field); splitting them into their own tables is future work.
- Frontline additions still to build: treatment record, STNA intake/output and meals, two-person assist, charge-nurse mode.
- Only 8 of the 39 roles in `docs/UPGRADE_SPEC.md` exist. See `docs/GAP_ANALYSIS.md`.
- UI is not yet rewritten as React components.
- PointClickCare integration, HIPAA-eligible hosting and BAAs are prerequisites for real data.
