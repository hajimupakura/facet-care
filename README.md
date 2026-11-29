# Facet Care

A role-based AI co-pilot and clinical workspace for nursing homes. **Demonstration product: every resident, staff member and record is fictional.**

- **Next.js 15** (App Router) on **Vercel**
- **Supabase** for the database, sign-in and live updates
- Optional AI drafting through a server route (`/api/ai`) when `ANTHROPIC_API_KEY` is set

## Pages

| Path | What it is |
|---|---|
| `/` | Marketing homepage with a working demo-request form (`demo_requests` table) |
| `/app` | The workspace: role-based Command Center, eMAR, assessments, admissions, messages, open shifts, training and more |
| `/api/ai` | Server route for AI drafting. Requires a signed-in user. Disabled until a key is configured |

## How it's put together

- `components/FacetApp.tsx` starts the workspace and connects it to Supabase.
- `lib/claude-shim.ts` is the data layer: a document-style API on top of the `public.docs` table, cached in memory and kept live with Supabase Realtime.
- `public/facet/app.js` and `app.css` are the workspace interface. They are generated from `legacy/app.source.html` by `npm run build:legacy`, which also applies the colour palette. Edit the palette in `scripts/build-legacy.py`.
- `supabase/migrations/0001_init.sql` creates the tables and row-level security. `supabase/seed.sql` adds the facility settings, the fictional staff directory and the demo sign-in accounts.

## Run locally

```bash
cp .env.example .env.local   # add your Supabase URL and publishable key
npm install
npm run dev
```

Demo accounts: `don@facet.demo`, `adon@facet.demo`, `rn@facet.demo`, `lpn@facet.demo`, `medtech@facet.demo`, `cna@facet.demo`, `therapy@facet.demo`, `admin@facet.demo`. Password for all: `Facet!2026`.

On first sign-in the app offers to load the fictional facility (100 residents, 25 on each of four halls). Only the Director of Nursing demo account can load or refresh it.

## Security notes

- Before sign-in, only the facility settings and the staff directory are readable. Everything else requires a Supabase session.
- All signed-in staff share the same database permissions; role differences are enforced in the interface. Per-role database rules are the next hardening step.
- Do not store real resident information. That requires HIPAA-eligible plans and signed business associate agreements with every vendor.
