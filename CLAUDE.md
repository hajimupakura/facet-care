# Facet Care — project notes

Role-based AI co-pilot and clinical workspace for nursing homes. **Demo only: all residents, staff and records are fictional. Never add real resident data.**

## Stack
- Next.js 15 (App Router), deployed on Vercel (team `zambezi` / `investzambezi`)
- Supabase project `facet-care` (ref `slkoyynxwzhcokqnipcv`, org `hmpakula`, us-east-1): Postgres, Auth, Realtime
- Optional AI drafting via `/api/ai` when `ANTHROPIC_API_KEY` is set (off otherwise; the app hides AI-only features)

## Layout
- `app/page.tsx` — marketing homepage. Markup in `lib/site-markup.ts`, behaviour in `public/site/site.js`, styles in `public/site/site.css`. Demo form inserts into `public.demo_requests`.
- `app/app/page.tsx` + `components/FacetApp.tsx` — the workspace. The interface is the original vanilla-JS app in `public/facet/app.js` / `app.css`, loaded on the client.
- `lib/claude-shim.ts` — data layer. Exposes a document-store API (`doc/collection/where/orderBy/limit/onSnapshot/set/update/delete`) as `window.claude.use("db")`, backed by `public.docs (collection, id, data jsonb)` with an in-memory cache and Realtime.
- `legacy/*.source.html` — the original single-file app and website. **`public/facet/*`, `public/site/*` and `lib/*-markup.ts` are generated** from them by `npm run build:legacy` (`scripts/build-legacy.py`), which also applies the palette, the editorial styling and the Supabase sign-in patches. Change the sources or the script, then regenerate; don't hand-edit generated files.
- `supabase/migrations/0001_init.sql`, `supabase/seed.sql` — schema, RLS, starter data, demo auth users.

## Conventions
- Look: editorial. Navy `#172b49`, slate blue `#42658c`, warm beige `#e4d4b9` / `#f5f2ed`, Georgia serif headings, Arial body, squared corners. The homepage design comes from the owner's `legacy/site.source.html`; the app is matched to it in `scripts/build-legacy.py` (`ED`, `ED_CSS`). The owner does not want green/teal accents. Hall gem colours (Ruby, Diamond, Emerald, Sapphire) and semantic status colours are separate from the accent.
- Each role (DON/ADON, RN, LPN, Med Tech, STNA/CNA, Therapy, Administrator) sees only what fits its job; see `roleKind()`, `ROLE_NAV` and the role views in the app source.
- AI never prescribes, changes doses, discontinues meds, marks doses given, signs notes or codes the MDS. Keep that rule in any new feature.
- Demo sign-in: `<role>@facet.demo` (don, adon, rn, lpn, lpn2, medtech, cna, therapy, admin), password `Facet!2026`. The app checks the staff record, then opens a Supabase Auth session (`window.__fcAuth`).

## Known gaps / next steps
- All authenticated users share the same RLS permissions; role limits are UI-only. Next: per-role policies.
- Data is one JSONB document table; normalising into typed tables is future work.
- UI is not yet rewritten as React components.
- PointClickCare integration, HIPAA-eligible hosting and BAAs are prerequisites for real data.
