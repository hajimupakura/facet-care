# Facet Care — gap analysis against the upgrade specification

Audit date: 2026-11-29. Audited: the deployed app at facet-care.vercel.app (commit `5ad8c25`), its Supabase project and this repository. The specification is saved alongside this file as `UPGRADE_SPEC.md`; section numbers below refer to it.

**Status key**

| Status | Meaning |
|---|---|
| Working (demo) | Functional on fictional data with saved records. Not validated for clinical use. |
| Partial | Some of the section works; the listed items are missing. |
| Missing | Not built. |
| Not code alone | Needs contracts, audits, clinical validation or third-party approval as well as development. |

## 1. Summary

- The app already covers a large share of the frontline nursing and nursing-leadership sections (7–9, 11–12) and parts of workforce, wound, MDS, infection, compliance, academy and engagement.
- The three biggest structural gaps are **backend-enforced permissions** (§5, §39), a **structured database** (§43) and the **demonstration facility size and layout** (§4). Most other sections depend on these.
- About 31 of the 39 roles and most non-nursing departments (§18–24, §32) do not exist yet.
- Several requirements cannot be met by code alone: HIPAA readiness and BAAs, multifactor and identity-provider setup, real EHR/pharmacy/lab integrations, validated clinical alerts and any use with real resident data.

## 2. Section-by-section status

| § | Area | Status | What exists | What is missing |
|---|---|---|---|---|
| 2 | Preserve existing app | Working | Repo, Supabase data and auth preserved; this work is on branch `upgrade/phase-1` | Automated test suite in the repo; preview-then-approve release flow (pushes to `main` currently go straight to production) |
| 3 | Branding and UI | Working | Navy, slate blue, ivory, champagne accents, serif headings, photography on the public page, responsive layouts | Tagline and philosophy line in the app shell; contrast audit; consistent icon set review |
| 4 | Demonstration facility | Partial | Gemstone Gardens, 79 fictional residents, 4 halls, meds, vitals, care plans, treatments, orders, scenarios; all roles read the same records | 100 residents (25 per hall); new room numbering (Ruby 101–125, Emerald 201–225, Sapphire 301–325, Diamond 401–425); name "Gemstone Gardens Senior Care"; emergency contacts, appointments, therapy schedules and preferences on every profile; hospital-return scenarios; configurable STNA subsets |
| 5 | Authentication and roles | Partial | Supabase sign-in; 8 roles (DON, ADON, RN, LPN, med tech, STNA, therapy, administrator); role-specific menus and dashboards; demo role switcher | **Permissions are enforced in the interface only. Every signed-in account can read and write every record at the database level.** 31 further roles; multi-role users; assignment-based access; restricted HR/financial data; limited super-admin |
| 6 | Personalized login | Working (demo) | Greeting, shift, hall, residents, priorities, announcements, unread messages, open shifts, training, kudos | "What happened while I was away", "who can help me", required-acknowledgment list on every role |
| 7 | LPN workspace | Partial | Shift-start checklist, handoff acknowledgment, new-order tasks, Pass Planner, barcode med pass with five rights and witness, PRN follow-up, refusals/holds, UDAs, note templates, documentation checker, shift timeline, end-of-shift review, handoff | Accept assignment; treatment record (TAR) with sign-off; medication availability; missed-dose workflow; controlled-count record; workload monitor with assistance request; pending provider responses |
| 8 | RN workspace | Partial | RN responsibilities panel, change-in-condition list, guided admission with med reconciliation, care-plan suggestions, resident summaries, LPN escalation tasks | Delegation tracking; hospital transfer and return workflows; multi-hall charge mode with acuity; review queue for LPN/STNA reports |
| 9 | STNA workspace | Partial | Resident care cards, AM care, showers, turns, care tasks, one-tap report to nurse, voice questions | Intake and output; meal assistance and intake %; toileting schedule; declined / unable statuses; two-person assist request; supply request; resident preferences |
| 10 | Unit manager | Missing | (ADON view covers some of it) | Hall-level manager role and dashboard |
| 11 | ADON | Partial | Facility view, hall-by-hall table, decisions list, staffing, desk requests, team pulse, predicted risk, Morning Meeting | Action board with owners and deadlines; competency tracking; drill-down by responsibility; handoff completion view |
| 12 | DON | Partial | As ADON plus Survey Ready, QAPI, analytics, co-pilot questions (which hall, staffing, survey risk) | Trends over time (falls, wounds, readmissions); policy management; daily executive briefing draft; answers that cite sources, period and limits |
| 13 | Administrator | Partial | Occupancy, census by hall, payer mix, admissions, open shifts, survey findings, training | Finance, labor, overtime, agency use, budget, satisfaction, vendors, maintenance, emergency preparedness; regional/multi-facility view |
| 14 | Workforce | Partial | Open shifts, pickup requests, swap offers, approval, 14-day coverage | Scheduling, time off, call-offs, attendance, credentials and license expiry, skill mix, staffing recommendations |
| 15 | Wound care | Partial | Wound list, measurements, healing trend, worsening flags, signed notes | Dedicated wound-nurse role; photos with consent; supplies; follow-up appointments |
| 16 | MDS and care plans | Partial | Assessment calendar, documentation-readiness check, care-plan suggestions | MDS coordinator role; interdisciplinary contribution tracking; quality measures |
| 17 | Infection prevention | Partial | Line list, cluster flag, antibiotic monitoring tasks | Preventionist role; isolation, exposure, vaccination, audits, outbreak workflow; validated criteria |
| 18 | Providers and pharmacy | Missing | — | All |
| 19 | Admissions and discharge | Partial | Guided admission, bed selection, admission tasks | Referral pipeline, authorizations, room/equipment readiness, department notifications, discharge planning |
| 20 | Business office | Missing | — | All |
| 21 | Dietary | Missing | Diet shown on care cards | Dietitian and kitchen workspaces |
| 22 | Therapy | Partial | Rehab caseload list, therapy notes | Schedules, goals, progress, mobility recommendations pushed to nursing |
| 23 | Social services, activities | Missing | — | All |
| 24 | Housekeeping, maintenance, supply | Missing | — | All |
| 25 | Facet Intelligence | Partial | Role-aware co-pilot answering from live data without an AI service; optional AI drafting route (off until a key is set); AI never orders or signs | Source, time-period and freshness shown on every answer; permission-scoped AI context; audit log of AI use |
| 26 | Voice | Partial | Spoken briefings and alerts, voice questions, dictated note drafts reviewed before saving | Privacy mode for public areas; voice navigation; microphone settings screen |
| 27 | Communication | Partial | Announcements with acknowledgment, hall/nursing/all-staff channels, DON & ADON Desk with status | Direct messages; resident-linked threads; owner, due date, escalation and sent/received/acknowledged/resolved states on every actionable message |
| 28 | Morning meeting | Partial | Auto-built 24-hour report, download, optional AI summary | Action items with owners and deadlines; notes; approval; carry-forward to the next meeting |
| 29 | Compliance | Partial | Survey Ready F-tag checks, QAPI projects, training compliance | Regulatory calendar, audits, policy acknowledgments, evidence binder |
| 30 | Academy | Partial | 8 in-services with quizzes, contact hours, compliance grid, orientation checklist, duties guides | Competency sign-offs, license/certification tracking, mentorship, Guided/Professional/Leadership modes |
| 31 | Engagement | Working (demo) | Kudos, spotlight, desk with anonymous option, shift reviews, private performance page | Workflow-barrier and safety-concern categories with non-retaliation wording |
| 32 | Resident and family portal | Missing | — | All, plus identity verification and consent |
| 33 | Facility intelligence | Partial | Rehospitalization and fall risk flags, infection clusters, weight watch (simplified rules, not validated) | Workload, operational, journey and financial intelligence; governance for any predictive model |
| 34 | Task engine | Partial | Tasks with type, due time, priority, assignee, resident, recurrence, order-generated tasks | Full status set (declined, deferred, unable, escalated, transferred…), reasons and approvals, dependencies, qualifications, audit history |
| 35 | Notifications | Partial | In-app alerts in five categories, spoken alerts, reminders | Delivery tracking, escalation, preferences, mandatory-alert protection, external delivery |
| 36 | Incidents | Partial | Incident reports, fall process, tasks | Investigation, corrective actions, leadership review, closure, confidential section |
| 37 | Knowledge center | Partial | Searchable, editable reference hub and processes | Versions, approval dates, owners, review deadlines; AI answers citing the approved version |
| 38 | Integrations | Missing | None connected (correctly labelled as planned on the public site) | Integration framework and status page; PointClickCare via its developer program |
| 39 | Security and governance | Partial | Supabase Auth, encrypted transport and storage (platform), session lock, audit entries | Role and assignment rules in the database, MFA, tenant isolation, server-written audit log, retention, export controls, emergency access |
| 40 | Downtime | Partial | Stale-data banner, connection-lost notice | Status page, offline essentials, reconciliation |
| 41 | Reporting | Partial | Analytics page, Morning Meeting, survey report, face sheet PDF | Date ranges, comparisons, scheduled reports, metric definitions |
| 42 | Facility configuration | Partial | Halls, shifts and pass times live in a config record | Admin screens to edit them; rooms/beds, departments, templates, escalation rules; demo facility is still assumed in places |
| 43 | Data architecture | Partial | One document table (`docs`) with JSON records, live updates | Structured tables with relationships, validation and indexes for the listed entities |
| 44 | Demonstration | Working (demo) | Demo accounts for 8 roles, role switcher, interactive data, reset | More roles; isolation from any future production data |
| 45 | Testing | Partial | Browser tests were run by hand for each release | Tests committed to the repo and run automatically |
| 47 | Deployment | Partial | Vercel deploys from GitHub | Preview-first flow with sign-off before production |

## 3. Requirements that are not code alone

- **HIPAA readiness (§39):** business associate agreements with Supabase and Vercel on eligible plans, risk assessment, policies. No compliance claim can be made before then.
- **Multifactor authentication and identity providers:** supported by Supabase, but needs a decision on method and enrolment.
- **Integrations (§38):** PointClickCare requires acceptance into its developer program and a facility's authorization. Pharmacy, lab, payroll and billing links each need a vendor agreement.
- **Clinical validation (§17, §25, §33):** risk rules, infection criteria and templates need review by a DON, pharmacist and infection preventionist. Predictive features need governance before any production use.
- **AI with real data (§25, §39):** requires an approved AI vendor agreement; none is in place.
- **Real resident data:** blocked until the items above are complete.

## 4. Recommended order of work

The specification's Phase 1 is the right starting point. Within it, this order removes the most risk first.

1. **Release safety.** Work on a branch, deploy to a Vercel preview, promote only after sign-off. Commit the browser tests so every change re-checks existing features.
2. **Demonstration facility (§4).** Regenerate to 100 residents with the new hall layout and name, richer profiles and hospital-return scenarios. *This replaces the current 79-resident demo data.*
3. **Backend permissions (§5, §39).** Link each sign-in to a staff record and role, and enforce read/write rules per record type in the database. Add multi-role support to the role switcher.
4. **Structured data (§43).** Move residents, staff, assignments, tasks, medication records and messages from JSON documents into proper tables, with a compatibility layer so screens keep working.
5. **Task engine and closed-loop requests (§34, §27).** Full status set with reasons, assistance requests that are acknowledged and resolved, visible to the right roles.
6. **Frontline gaps (§7–9).** Treatment record, STNA intake/output, meals, quick actions and two-person assist, RN review queue, charge-nurse mode.
7. **Then** Phase 2 (unit manager, action board, morning-meeting actions, incident lifecycle) and onward.

Every module will be labelled in the app and in this file as working, partial, demonstration-only or planned. Nothing is marked complete because a screen exists.

## 5. Progress log

### Stage 1 — live since 2026-11-29

| Item | Status | Notes |
|---|---|---|
| Preview-first releases (§46–47) | Working | Work happens on a branch with a Vercel preview; production changes only on merge. Browser tests and database permission tests are in the repository. |
| Demonstration facility (§4) | Working | 100 fictional residents, 25 per hall, new room numbering, "Gemstone Gardens Senior Care", two contacts, preferences, appointments, therapy schedules and three return-from-hospital scenarios. Each hall's last room can take a second bed so admissions can be demonstrated (census 100 of 104). |
| Facility name not hard-coded (§3) | Working | Hall behaviour follows the hall's unit type; names, rooms and colours come from configuration. |
| Backend-enforced permissions (§5, §39) | Partial | The database now decides who can read and change clinical records, medication records, assessments, staff accounts, facility setup and the audit trail (append-only). Collaboration areas remain open to all active staff. Applied to the live database at go-live, not before. |
| Multiple roles per person (§5) | Partial | A staff record can list several roles; permissions are the roles that person holds and they can choose which one to work as. No screen yet for assigning several roles. |
| Demo role switcher | Working | Switching signs in as that demo account, so it can never carry one account's permissions into another role. |
| 39 roles (§5–§38) | Planned | Still the original 8 roles. |
| Structured tables (§43), task engine (§41), frontline additions | Planned | Next stage. |

Known limitations of this stage: staff created in the app cannot sign in yet; the sign-in screen can read the staff directory before sign-in; an Administrator or DON who manages staff accounts can change roles (by design, and recorded in the audit trail); stock photography licences on the homepage are still to be confirmed. Synthetic data only; no HIPAA or SOC 2 claim is made.

### Stage 2a — branch `upgrade/phase-2` (awaiting owner approval; not yet live)

| Item | Status | Notes |
|---|---|---|
| Structured tables (§43) | Partial | Residents, staff, tasks, clinical events, medication record, assessments, wounds and the audit trail have their own tables with typed columns, constraints and links. Vital signs, medications, orders and care plans are still parts of the resident record. Migration `0003` is written and unit-checked in the browser tests; its run against the real database is pending. |
| Audit trail (§39) | Working after migration | Insert-only; the database stamps the real person and time whatever the browser sends. |
| Sign-in directory | Working after migration | Before sign-in only demo accounts' names and roles are visible; no password data is stored in the app's tables. |
| Task engine (§34) | Partial | Statuses: Scheduled, Pending, In progress, Completed, Declined, Unable to complete, Awaiting review, Escalated, Deferred, Transferred (recorded in history), Cancelled; reasons required; nurse review list for declined, not-done and escalated tasks. Not yet: "Awaiting response", approvals by a second person, automatic escalation rules, notifications. |
| Frontline additions | Planned | Treatment record, STNA intake/output and meals, two-person assist, charge-nurse mode. |

## Progress: workspace versions of the homepage samples

Built in the workspace from real records (no scripted samples): Floor Plan, My Day, Morning Brief, Availability with time-off requests and approvals, live workload by hall on the leadership page, incident follow-through, performance charts, and the `/task` and `/escalate` shortcuts in Messages.

| Item | Status |
|---|---|
| Floor Plan, My Day, Morning Brief, workload, charts | Working (read-only views of existing records) |
| `/task`, `/escalate`, incident follow-up tasks | Working; uses the existing task and Desk rules |
| Availability / time off | Working in the app; database rules written in `0004_time_off.sql`, not applied yet |
| Morning Brief by e-mail or text | Not built; labelled as not connected |
| Regular staff rotas | Not stored; the availability grid shows time off and picked-up shifts only |
