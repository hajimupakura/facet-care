# FACET CARE
## Enterprise Healthcare Operating System — Application Upgrade Instructions

### 1. PROJECT OBJECTIVE

Upgrade the existing Facet Care application at https://facet-care.vercel.app/ into a comprehensive, intelligent, role-based healthcare operations platform designed specifically for skilled nursing facilities, long-term care facilities, rehabilitation centers and senior living organizations.

Do not simply create another electronic health record system. Build a connected facility operating system that actively helps employees perform their responsibilities, coordinate care, manage workloads, improve communication and support better operational outcomes.

The platform must understand:

- Who the user is.
- What their role is.
- Which facility they work in.
- Which department they belong to.
- Which shift they are working.
- Which residents they are assigned to.
- What responsibilities they have.
- What requires their attention.
- What tasks remain outstanding.
- What information they are authorized to access.
- When they may need additional support.

Every user must receive a personalized, relevant experience immediately upon logging in.

### 2. PRESERVE THE EXISTING APPLICATION

Before implementing changes:

- Analyze the existing codebase, database, authentication, components, routes and integrations.
- Identify which requested capabilities already exist.
- Improve existing functionality rather than unnecessarily duplicating it.
- Preserve working features, resident records, user accounts and application settings.
- Use backward-compatible database migrations wherever possible.
- Do not replace working integrations with mock implementations.
- Maintain existing branding unless improvements are necessary.
- Create a development branch and backup before major changes.
- Implement and test changes in stages.

Do not create only a static website or visual prototype. Build functional application components connected to appropriate backend services and persistent data.

### 3. BRANDING AND USER INTERFACE

Maintain a professional, elegant, established healthcare technology appearance.

Brand name: Facet Care

Tagline: Better care begins with a better shift.

Brand philosophy: Designed around people. Built for better care.

Use:

- Midnight navy.
- Slate blue.
- Warm ivory.
- White.
- Restrained champagne gold accents.
- Professional, readable typography.
- Clean layouts.
- Consistent line icons.
- Natural healthcare photography on public-facing pages.
- Responsive desktop, tablet and mobile interfaces.
- Accessible color contrast.
- Clear navigation.
- Minimal visual clutter.

Avoid excessive gradients, glowing AI elements, oversized typography, unnecessary rounded cards and futuristic fonts.

The clinical application should prioritize usability over decoration.

### 4. DEMONSTRATION FACILITY

Create or expand a realistic fictional demonstration facility named Gemstone Gardens Senior Care.

Configure the facility with 100 fictional residents across four halls:

| Hall | Rooms | Residents |
|---|---|---:|
| Ruby Hall | 101–125 | 25 |
| Emerald Hall | 201–225 | 25 |
| Sapphire Hall | 301–325 | 25 |
| Diamond Hall | 401–425 | 25 |
| Total | | 100 |

Include realistic fictional resident profiles with:

- Demographics.
- Admission information.
- Diagnoses.
- Allergies.
- Code status.
- Emergency contacts.
- Medication schedules.
- Treatment schedules.
- Vital sign histories.
- Blood glucose histories.
- Dietary requirements.
- Mobility status.
- Fall precautions.
- Assistance requirements.
- Care plans.
- Wound information.
- Therapy schedules.
- Resident preferences.
- Appointments.
- Clinical notes.
- Provider information.
- Recent incidents.
- Pending follow-ups.

Use synthetic data only.

Create realistic demonstration scenarios, including routine care, new admissions, hospital returns, scheduled treatments, new orders, PRN follow-ups, documentation gaps and interdisciplinary communication.

All modules must reference the same underlying resident records. Do not generate separate, inconsistent residents for each role.

Frontline nurse demonstration assignments should contain 25 residents per assigned hall. STNA assignments should be configurable subsets of the same residents. Leadership and specialist roles should access residents according to their responsibilities.

The demonstration assignment is not a recommendation for safe staffing ratios.

### 5. AUTHENTICATION AND ROLE-BASED ACCESS

Implement secure role-based and assignment-based access control.

Support the following roles:

1. LPN/LVN.
2. RN.
3. Charge nurse.
4. STNA/CNA.
5. Unit manager.
6. Assistant Director of Nursing.
7. Director of Nursing.
8. Facility administrator.
9. Regional administrator.
10. Wound care nurse.
11. MDS coordinator.
12. Infection preventionist.
13. Medical director.
14. Physician.
15. Nurse practitioner.
16. Pharmacist.
17. Staffing coordinator.
18. Human resources.
19. Staff development coordinator.
20. Admissions coordinator.
21. Discharge coordinator.
22. Business office manager.
23. Compliance officer.
24. Quality assurance coordinator.
25. Registered dietitian.
26. Dietary staff.
27. Physical therapist.
28. Occupational therapist.
29. Speech therapist.
30. Social services.
31. Activities director.
32. Housekeeping.
33. Maintenance.
34. Central supply coordinator.
35. IT administrator.
36. Privacy and security officer.
37. Resident.
38. Authorized family member.
39. Platform super administrator.

Users may have multiple authorized roles. Provide a role-switching feature for those users without requiring separate accounts.

Role switching must not grant permissions the user does not already possess.

Enforce permissions at the backend, database and API levels, not merely by hiding interface elements.

DONs and ADONs should have comprehensive facility-wide clinical visibility. Administrators should have broad operational visibility and authorized clinical information relevant to their responsibilities.

Sensitive HR records, financial information, psychotherapy-related records and other restricted information must remain separately protected.

Platform administrators must not automatically receive unrestricted access to resident health information.

### 6. UNIVERSAL PERSONALIZED LOGIN EXPERIENCE

When a user logs in, display a personalized dashboard.

Example:

Good morning, Nurse Sarah.

Welcome to your 7 AM–3 PM shift.

Ruby Hall | 25 assigned residents

Your shift briefing is ready.

Display relevant information based on role:

- Current shift.
- Assigned hall or department.
- Assigned residents.
- Outstanding responsibilities.
- New updates.
- Priority reviews.
- Scheduled activities.
- Unread communications.
- Required acknowledgments.
- Upcoming deadlines.
- Assistance requests.
- Facility announcements.
- Open shifts.
- Training reminders.

Every dashboard must answer:

1. What happened while I was away?
2. What do I need to do today?
3. What requires immediate attention?
4. What is coming up next?
5. What have I completed?
6. What remains outstanding?
7. Who needs my help?
8. Who can help me?

Provide a personalized navigation menu rather than showing every application module to every employee.

### 7. LPN WORKSPACE — MY INTELLIGENT SHIFT

Create a comprehensive LPN dashboard designed around real nursing home workflows.

The LPN should see their 25 assigned residents, with the ability to filter by room, scheduled task, care requirements and authorized clinical priorities.

Include:

#### Shift Start

- Accept shift assignment.
- Review outgoing nurse handoff.
- Review resident changes.
- Review new orders.
- Complete medication count according to facility policy.
- Review appointments and hospital returns.
- Review scheduled medications and treatments.
- Identify outstanding responsibilities.
- Generate a personalized shift plan.

#### Medication Workflow

- Morning medication pass.
- Afternoon medication pass.
- Evening medication pass.
- Overnight medication pass.
- Resident-specific medication schedules.
- Medication administration windows.
- Blood glucose and insulin-related tasks.
- Medication-specific vital sign requirements.
- Medication availability.
- Refused medications.
- Held medications.
- Missed medications.
- PRN administration and effectiveness follow-ups.
- Controlled medication count documentation.
- Medication reconciliation workflows where authorized.

The system may help organize medication tasks but must never independently change medication orders, administration times, doses or administration status.

#### Treatment Center

- Wound treatments.
- Dressing changes.
- Ordered respiratory treatments.
- Skin assessments.
- Scheduled injections.
- Ordered monitoring.
- Treatment documentation.
- Treatment supplies.
- Outstanding treatments.

#### Resident Overview

Each resident should have a concise, clinically useful summary displaying relevant:

- Allergies.
- Code status.
- Diagnoses.
- Current medications.
- Care instructions.
- Vital sign trends.
- Blood glucose trends.
- Recent clinical changes.
- Fall precautions.
- Mobility requirements.
- Dietary precautions.
- Pending follow-ups.

#### Documentation Assistant

Provide structured documentation templates for:

- Nursing progress notes.
- Change-of-condition observations.
- Medication refusals.
- PRN effectiveness.
- Provider notifications.
- Family notifications.
- Incident documentation.
- Treatment notes.
- Admission and return documentation.
- Shift summaries.

AI-generated documentation must remain a draft until reviewed and signed by an authorized clinician.

Never invent clinical findings or automatically document care that was not performed.

#### Intelligent Shift Management

Create a dynamic shift timeline based on actual orders, facility policy, assignments and task deadlines.

Example demonstration shift:

- 7 AM: Handoff and medication count.
- Morning: Scheduled medication administration.
- Midmorning: Treatments and follow-ups.
- Noon: Scheduled medications and assigned monitoring.
- 2 PM: Afternoon medication responsibilities.
- End of shift: Documentation and handoff.

The timeline must adapt to facility-specific workflows rather than assuming all facilities operate identically.

Include a workload monitor that identifies competing deadlines and allows the nurse to request assistance.

#### End-of-Shift Review

Before leaving, display:

- Outstanding medications.
- Outstanding treatments.
- Incomplete documentation.
- Pending provider responses.
- Unresolved resident concerns.
- PRN follow-ups.
- Unacknowledged orders.
- Responsibilities requiring transfer.

Allow the nurse to prepare and verify a structured handoff.

### 8. RN WORKSPACE — CLINICAL COORDINATION

Provide appropriate nursing functionality plus RN-specific clinical coordination capabilities.

Include:

- Comprehensive assessments.
- Clinical review center.
- Change-of-condition management.
- Admission assessments.
- Care plan review.
- Clinical delegation.
- Supervision of assigned staff.
- Provider communication.
- Hospital transfer coordination.
- Hospital return review.
- Medication reconciliation where authorized.
- Clinical follow-up tracking.
- Resident trend analysis.
- Interdisciplinary coordination.
- Clinical escalation management.
- Review of concerns reported by LPNs and STNAs.

Allow RNs to manage assigned residents or multiple halls according to their responsibilities.

Create a charge nurse mode with visibility into staffing, resident acuity, outstanding responsibilities and assistance requests across assigned units.

Delegation and clinical permissions must follow applicable state law and facility policy.

### 9. STNA/CNA WORKSPACE — MY RESIDENT CARE

Create a simple, mobile-friendly resident care workspace.

The STNA should immediately see assigned residents and relevant care instructions.

Include:

- Activities of daily living.
- Bathing schedules.
- Toileting schedules.
- Repositioning schedules.
- Meal assistance.
- Intake and output.
- Assigned vital signs.
- Mobility assistance.
- Transfer requirements.
- Fall precautions.
- Resident preferences.
- Bed and room care.
- Care documentation.
- Resident appointments.
- Activity participation.
- Outstanding responsibilities.

Provide large, accessible controls suitable for tablets and mobile devices.

Create quick actions:

- Care completed.
- Resident declined.
- Unable to complete.
- Request assistance.
- Report observation.
- Notify nurse.
- Request supplies.
- View care instructions.

Create a two-person assistance request feature that connects available authorized staff when appropriate.

STNAs must be able to report observations without independently diagnosing residents or making unauthorized clinical decisions.

Urgent concerns must follow immediate facility escalation procedures and must not wait for an application response.

### 10. UNIT MANAGER WORKSPACE

Provide hall-level operational visibility.

Include:

- Resident census.
- Staff assignments.
- Outstanding clinical responsibilities.
- Treatment completion.
- Documentation gaps.
- New orders.
- Admissions and discharges.
- Incident follow-ups.
- Staff assistance requests.
- Resident concerns.
- Hall-level quality indicators.
- Daily action plans.
- Shift handoff status.

Allow managers to assign appropriate responsibilities and monitor follow-through.

### 11. ADON WORKSPACE — DAILY CLINICAL OPERATIONS

Provide comprehensive facility-wide clinical operations visibility.

The ADON should be able to view all four halls and all 100 residents where authorized.

Include:

- Facility census.
- Hall-by-hall status.
- Clinical exceptions.
- Staffing coverage.
- Resident acuity and workload indicators.
- Outstanding medication and treatment responsibilities.
- Documentation completion.
- New admissions.
- Hospital transfers.
- New orders.
- Infection concerns.
- Wound care follow-ups.
- Staff assistance requests.
- Incident management.
- Competency tracking.
- Morning meeting preparation.
- Corrective actions.
- Shift handoff completion.

Allow drill-down from facility level to hall level, resident level and assigned responsibility.

Provide a daily operational action board with owners, deadlines and status.

### 12. DON WORKSPACE — EXECUTIVE CLINICAL COMMAND CENTER

Create a comprehensive clinical leadership dashboard.

The DON should be able to oversee authorized clinical operations across the entire facility.

Include:

- All 100 resident profiles.
- All four halls.
- Clinical staffing coverage.
- Resident acuity indicators.
- Clinical quality measures.
- Falls and incident trends.
- Wound trends.
- Infection surveillance.
- Hospital transfers and readmissions.
- Medication-related exceptions.
- Treatment completion.
- Documentation completion.
- Clinical follow-up status.
- Care plan reviews.
- Staff competencies.
- Clinical training.
- Survey readiness.
- QAPI initiatives.
- Corrective action plans.
- Clinical policy management.
- Provider communication trends.
- Clinical risk reviews.
- Daily, weekly and monthly reporting.

Generate a draft executive clinical briefing each day using authorized source data.

Allow the DON to ask questions such as:

- Which halls need additional support today?
- What clinical follow-ups remain unresolved?
- Which incidents require review?
- Are there recurring documentation problems?
- Which competencies are expiring?
- What quality indicators require investigation?
- What actions from yesterday remain outstanding?

Every answer must identify its data sources, relevant time period and known limitations.

Avoid unsupported predictions or simplistic employee performance rankings.

### 13. ADMINISTRATOR WORKSPACE — FACILITY OPERATIONS

Create an executive operational command center.

Include:

- Facility census.
- Occupancy rate.
- Available beds.
- Admissions pipeline.
- Discharge projections.
- Staffing coverage.
- Labor expenses.
- Overtime.
- Agency utilization.
- Budget versus actual expenses.
- Revenue indicators.
- Payer mix.
- Billing exceptions.
- Department performance.
- Resident satisfaction.
- Family concerns.
- Regulatory readiness.
- Vendor management.
- Maintenance.
- Equipment availability.
- Emergency preparedness.
- Business continuity.
- Strategic action plans.

Provide appropriate drill-down access to authorized departments and operational records.

Do not expose restricted clinical or employee information unnecessarily.

Create multi-facility functionality for regional administrators and corporate leadership.

### 14. STAFFING AND WORKFORCE MANAGEMENT

Create Facet Workforce.

Include:

- Employee scheduling.
- Open shifts.
- Shift pickup.
- Shift swaps.
- Time-off requests.
- Call-offs.
- Attendance.
- Overtime monitoring.
- Agency staffing.
- Credential verification.
- License expiration.
- Certification expiration.
- Employee availability.
- Skill mix.
- Orientation status.
- Staffing requirements.
- Workload balancing.
- Staff assignments.
- Payroll integration readiness.

Provide intelligent staffing recommendations based on approved staffing rules, qualifications, availability, resident acuity and facility requirements.

All recommendations require authorized approval.

Do not automatically assign employees to responsibilities outside their qualifications.

### 15. WOUND CARE MANAGEMENT

Create a dedicated wound care workspace.

Include:

- Wound resident registry.
- Wound location and classification.
- Measurements.
- Authorized wound photography.
- Treatment orders.
- Dressing schedules.
- Wound assessment history.
- Healing trends.
- Provider notifications.
- Supply requirements.
- Follow-up appointments.
- Pressure injury prevention.
- Documentation review.

Photographs must be securely stored with appropriate consent and access restrictions.

AI must not independently diagnose or stage wounds.

### 16. MDS AND CARE PLAN MANAGEMENT

Create an MDS coordinator workspace.

Include:

- Assessment schedules.
- Assessment deadlines.
- Required interdisciplinary contributions.
- Missing documentation.
- Care plan review dates.
- Admission and discharge assessments.
- Assessment status.
- Supporting documentation.
- Reimbursement-related review workflows.
- Quality measure tracking.
- Regulatory updates.

Allow authorized users to identify documentation gaps and coordinate contributions.

Do not automatically fabricate assessment responses or manipulate coding to increase reimbursement.

### 17. INFECTION PREVENTION

Create an infection prevention command center.

Include:

- Infection surveillance.
- Reported symptoms.
- Isolation precautions.
- Laboratory follow-ups.
- Antibiotic tracking.
- Infection trends.
- Outbreak management.
- Exposure tracking.
- PPE availability.
- Vaccination records where authorized.
- Hand hygiene audits.
- Infection prevention training.
- Regulatory reporting preparation.

Provide configurable, clinically validated alerts and facility-approved protocols.

### 18. MEDICAL PROVIDER AND PHARMACY WORKSPACES

Provide authorized physicians, nurse practitioners and medical directors with:

- Assigned resident summaries.
- Clinical updates.
- Pending provider requests.
- Medication review.
- Laboratory results.
- Hospital return information.
- Follow-up appointments.
- Care conference information.
- Secure communication.
- Order workflows where supported and authorized.

Provide pharmacists with:

- Medication reconciliation.
- Medication review.
- Potential interaction review through validated resources.
- Medication availability.
- Refill requests.
- Pharmacy delivery status.
- Medication-related recommendations.
- Outstanding pharmacy follow-ups.

Maintain appropriate approval, authentication and signature requirements.

### 19. ADMISSIONS AND DISCHARGE CENTER

Create a complete resident journey management system.

Admissions functionality:

- Referral intake.
- Referral status.
- Bed availability.
- Admission eligibility review.
- Required documentation.
- Insurance authorization status.
- Clinical readiness.
- Room readiness.
- Equipment readiness.
- Pharmacy coordination.
- Dietary requirements.
- Transportation coordination.
- Department notifications.
- Admission checklist.

Discharge functionality:

- Discharge planning.
- Family coordination.
- Medication reconciliation.
- Equipment arrangements.
- Follow-up appointments.
- Transportation.
- Resident education.
- Required documentation.
- Room turnover.

Use cross-department workflows so each department receives its own relevant responsibilities.

### 20. BUSINESS OFFICE AND FINANCIAL OPERATIONS

Include:

- Census reconciliation.
- Payer information.
- Insurance authorization tracking.
- Billing exceptions.
- Accounts receivable indicators.
- Pending claims.
- Authorization expiration.
- Financial documentation.
- Resident account workflows.
- Budget tracking.
- Vendor invoices.
- Financial reporting.

Restrict financial information to authorized personnel.

Provide integration readiness for billing, payroll and accounting systems.

### 21. DIETARY AND NUTRITION

Create separate dietitian and dietary staff workspaces.

Include:

- Current diet orders.
- Food allergies.
- Texture requirements.
- Fluid restrictions.
- Meal preferences.
- Nutritional supplements.
- Meal assistance requirements.
- Intake documentation.
- Weight trends.
- Nutrition assessments.
- Meal planning.
- Kitchen production lists.
- Dietary supply management.

Notify authorized staff when verified diet orders change.

Do not allow unauthorized staff or AI to independently change clinical diet orders.

### 22. REHABILITATION AND THERAPY

Support physical, occupational and speech therapy.

Include:

- Therapy schedules.
- Resident goals.
- Treatment documentation.
- Functional progress.
- Mobility recommendations.
- Assistance requirements.
- Equipment needs.
- Discharge recommendations.
- Interdisciplinary communication.
- Care plan contributions.

Ensure approved mobility and assistance instructions are available to relevant nursing and resident care staff.

### 23. SOCIAL SERVICES AND ACTIVITIES

Social services workspace:

- Resident psychosocial needs.
- Discharge planning.
- Family communication.
- Care conferences.
- Transportation.
- Appointments.
- Community resources.
- Resident concerns.
- Follow-up responsibilities.

Activities workspace:

- Activity calendars.
- Resident interests.
- Participation.
- Individualized activities.
- Group activities.
- Birthdays.
- Religious preferences where voluntarily provided and relevant.
- Resident engagement.
- Transportation and assistance coordination.

Protect sensitive resident information.

### 24. HOUSEKEEPING, MAINTENANCE AND CENTRAL SUPPLY

Housekeeping:

- Room cleaning assignments.
- Admission room readiness.
- Discharge room turnover.
- Approved isolation-related cleaning requirements.
- Cleaning schedules.
- Supply requests.
- Completion tracking.

Maintenance:

- Work orders.
- Equipment repairs.
- Preventive maintenance.
- Safety inspections.
- Environmental concerns.
- Emergency equipment checks.
- Repair priorities.
- Vendor coordination.

Central supply:

- Inventory.
- Stock levels.
- Expiration dates.
- Reorder thresholds.
- Supply requests.
- Equipment allocation.
- Treatment supply availability.
- PPE availability.
- Purchase requests.

Provide only the minimum resident information required for these roles.

### 25. FACET INTELLIGENCE — AI ASSISTANT

Create a context-aware AI assistant available throughout the platform.

The assistant must understand the user's authorized role, assignments, current shift and relevant facility information.

Example LPN questions:

- What should I review next?
- Which treatments are outstanding?
- What documentation is incomplete?
- Which residents have pending follow-ups?
- What changed since my previous shift?
- Help me prepare my handoff.

Example STNA questions:

- Which residents need meal assistance?
- Who requires two-person transfers?
- What care tasks remain outstanding?
- How do I request help?

Example DON questions:

- Which halls need additional support?
- Summarize unresolved clinical follow-ups.
- Prepare a draft morning meeting report.
- Show recurring documentation gaps.
- Which corrective actions are overdue?

Example administrator questions:

- What is our current occupancy?
- Where are staffing expenses increasing?
- Which departments have unresolved operational issues?
- Summarize this week's facility performance.

AI responses must:

- Respect role-based permissions.
- Identify relevant data sources.
- Display data freshness.
- Distinguish verified facts from suggestions.
- Acknowledge missing information.
- Avoid unsupported clinical conclusions.
- Never invent resident information.
- Require human approval for consequential actions.
- Maintain appropriate audit logs.

Do not allow AI to prescribe, independently diagnose, alter orders, administer medications, sign documentation or make autonomous clinical decisions.

### 26. FACET VOICE

Implement optional secure voice assistance.

Allow authorized users to:

- Ask workflow questions.
- Retrieve approved information.
- Dictate draft notes.
- Review upcoming responsibilities.
- Request assistance.
- Prepare handoffs.
- Navigate application modules.

Provide transcription review before saving.

Avoid speaking sensitive resident information aloud in public areas.

Include configurable microphone permissions, recording controls and appropriate privacy protections.

### 27. CLOSED-LOOP COMMUNICATION CENTER

Create secure communication across departments.

Include:

- Direct messages.
- Department messages.
- Hall messages.
- Facility announcements.
- Resident-specific communication.
- Provider requests.
- Assistance requests.
- Escalation workflows.
- Read receipts.
- Acknowledgments.
- Follow-up reminders.

Every actionable communication should support:

- Assigned owner.
- Priority.
- Creation time.
- Due date.
- Acknowledgment status.
- Current status.
- Escalation path.
- Resolution.
- Audit history.

Distinguish between a message being sent, received, acknowledged and resolved.

Urgent clinical concerns must always follow approved immediate escalation procedures.

### 28. FACET MORNING MEETING

Create an interdisciplinary morning meeting workspace.

Automatically prepare a draft briefing containing:

- Current census.
- Admissions.
- Discharges.
- Hospital transfers.
- Hospital returns.
- New orders.
- Changes in condition.
- Incident follow-ups.
- Infection concerns.
- Wound concerns.
- Staffing gaps.
- Documentation exceptions.
- Dietary concerns.
- Therapy updates.
- Maintenance concerns.
- Outstanding actions.

Allow participants to review, correct and approve the report.

During the meeting:

- Assign action items.
- Assign responsible employees.
- Set deadlines.
- Add meeting notes.
- Track decisions.
- Monitor completion.
- Carry unresolved items into subsequent meetings.

### 29. QUALITY, COMPLIANCE AND SURVEY READINESS

Create Facet Compliance.

Include:

- Regulatory calendars.
- Internal audits.
- Survey readiness checklists.
- Policy acknowledgments.
- Credential verification.
- Training compliance.
- Documentation audits.
- Incident reviews.
- Corrective action plans.
- QAPI projects.
- Evidence management.
- Quality measure trends.
- Department compliance indicators.
- Emergency preparedness.
- Required reporting workflows.

Create a survey preparation workspace that organizes authorized supporting evidence.

Regulatory requirements must be configurable and reviewed by qualified compliance professionals.

Do not claim guaranteed compliance or survey outcomes.

### 30. FACET ACADEMY — EMPLOYEE DEVELOPMENT

Create a learning and development center.

Include:

- New employee onboarding.
- New graduate nurse orientation.
- Agency nurse orientation.
- Facility-specific procedures.
- Medication workflow education.
- Documentation education.
- Skills checklists.
- Competency assessments.
- Mandatory training.
- Continuing education tracking.
- License renewal reminders.
- Certification tracking.
- Mentorship.
- Supervisor feedback.
- Personal development plans.

Provide three interface experience modes:

- Guided Mode.
- Professional Mode.
- Leadership Mode.

These modes change the level of guidance, not clinical permissions or scope of practice.

### 31. EMPLOYEE SUPPORT AND ENGAGEMENT

Add employee-centered functionality.

Include:

- Request supervisor support.
- Report workflow barriers.
- Report safety concerns.
- Submit improvement suggestions.
- Recognize colleagues.
- Employee spotlight.
- Facility announcements.
- Confidential feedback channels.
- Orientation support.
- Personal work history.
- Shift completion reviews.

Provide appropriate confidentiality protections and non-retaliatory reporting workflows.

Do not use AI-generated productivity scores as the sole basis for disciplinary decisions.

### 32. RESIDENT AND AUTHORIZED FAMILY PORTAL

Create an optional portal for residents and authorized family members.

Include:

- Approved resident updates.
- Activity calendars.
- Appointment information.
- Care conference scheduling.
- Secure messages.
- Service requests.
- Approved documents.
- Feedback and satisfaction surveys.
- Resident preferences.

Implement identity verification, consent management and legal representative authorization.

Only display information the individual is legally authorized to receive.

### 33. ADVANCED FACILITY INTELLIGENCE

Create an intelligence layer that connects authorized information across departments.

#### Workload Intelligence

Identify competing responsibilities, approaching deadlines and areas requiring additional staffing support.

Consider task complexity, resident acuity and staffing rather than simply counting completed tasks.

#### Operational Intelligence

Identify recurring bottlenecks involving admissions, staffing, supplies, equipment, documentation and communication.

#### Resident Journey Intelligence

Connect admission, daily care, therapy, appointments, hospital transfers and discharge planning.

#### Quality Improvement Intelligence

Identify recurring operational patterns that authorized quality teams can investigate.

#### Financial Intelligence

Analyze authorized staffing expenses, occupancy, overtime, agency utilization and operational costs.

#### Leadership Intelligence

Prepare executive summaries and identify issues requiring management review.

All analytical recommendations must be explainable and based on appropriate source data.

Clinical predictive models require separate validation, governance and applicable regulatory review before production use.

### 34. SMART TASK ENGINE

Build a shared task engine across all departments.

Every task should include:

- Unique task ID.
- Facility.
- Department.
- Assigned role.
- Assigned employee.
- Resident reference where applicable.
- Task description.
- Source.
- Priority.
- Scheduled time.
- Due date.
- Recurrence.
- Dependencies.
- Required qualifications.
- Status.
- Completion evidence.
- Escalation rules.
- Audit history.

Support task statuses:

- Scheduled.
- Pending.
- In progress.
- Completed.
- Declined.
- Deferred.
- Unable to complete.
- Awaiting review.
- Awaiting response.
- Escalated.
- Transferred.
- Cancelled.

Require appropriate reasons and approvals when tasks are deferred, transferred or cancelled.

### 35. NOTIFICATION AND ALERT MANAGEMENT

Create a centralized notification engine.

Separate:

- Urgent clinical notifications.
- Time-sensitive responsibilities.
- Routine reminders.
- Informational updates.
- Administrative announcements.

Prevent unnecessary duplicate notifications.

Allow role-appropriate preferences without permitting users to disable mandatory safety notifications.

Provide acknowledgment, escalation and delivery tracking.

Display failed notification delivery and support approved alternative communication methods.

### 36. RESIDENT SAFETY AND INCIDENT MANAGEMENT

Create a comprehensive incident management workspace.

Support:

- Falls.
- Medication-related incidents.
- Skin concerns.
- Equipment incidents.
- Resident complaints.
- Environmental hazards.
- Missing resident procedures.
- Other facility-defined incident categories.

Include:

- Immediate response documentation.
- Required notifications.
- Incident details.
- Investigation.
- Follow-up actions.
- Responsible employees.
- Corrective actions.
- Leadership review.
- Closure.
- Audit history.

Separate confidential investigation information from routine resident records where appropriate.

Never delay emergency response for documentation or AI assistance.

### 37. FACILITY KNOWLEDGE CENTER

Create a searchable repository of approved facility policies and procedures.

Include:

- Clinical policies.
- Medication administration procedures.
- Emergency procedures.
- Infection prevention policies.
- Documentation standards.
- Employee handbook.
- Department procedures.
- Equipment instructions.
- Orientation materials.
- Regulatory references.

Implement version control, approval dates, policy owners and review deadlines.

Facet Intelligence should reference the approved policy version when answering policy questions.

If no approved policy is available, clearly indicate that limitation.

### 38. INTEGRATIONS AND INTEROPERABILITY

Design an integration architecture supporting:

- PointClickCare.
- MatrixCare.
- Other authorized EHR platforms.
- Pharmacy systems.
- Laboratory systems.
- Staffing platforms.
- Payroll systems.
- Billing systems.
- Accounting systems.
- Identity providers.
- Approved medical devices.
- Secure messaging systems.

Use official APIs, authorized interfaces and applicable healthcare interoperability standards.

Clearly distinguish:

- Available integrations.
- Configured integrations.
- Demonstration integrations.
- Planned integrations.
- Failed or disconnected integrations.

Do not claim an integration is functional until it has been implemented and tested.

Establish which system is the authoritative source for medications, orders, resident records and clinical documentation.

Prevent duplicate entries, conflicting records and unsafe synchronization.

### 39. SECURITY, PRIVACY AND GOVERNANCE

Implement healthcare-grade security architecture.

Include:

- Secure authentication.
- Multifactor authentication.
- Role-based access control.
- Assignment-based access control.
- Facility and tenant isolation.
- Encryption in transit and at rest.
- Secure session management.
- Automatic session locking.
- Audit trails.
- Access logging.
- Data retention controls.
- Secure backups.
- Disaster recovery.
- Consent management.
- Emergency access procedures with auditing.
- Vendor access controls.
- Security monitoring.
- Incident response.
- AI governance.
- Data export controls.

Support HIPAA-related requirements and appropriate Business Associate Agreements where applicable.

Do not claim HIPAA compliance, SOC 2 certification or other certifications unless independently supported.

Do not transmit protected health information to unapproved third-party AI services.

### 40. DOWNTIME AND BUSINESS CONTINUITY

Create a downtime management capability.

Include:

- System availability status.
- Integration health status.
- Downtime notifications.
- Approved emergency procedures.
- Secure access to essential information where appropriate.
- Data recovery procedures.
- Backup verification.
- Post-downtime reconciliation.
- Conflict resolution.

Clearly display when information is outdated or synchronization is unavailable.

Do not silently present stale clinical information as current.

### 41. REPORTING AND ANALYTICS

Provide role-specific reporting.

Support:

- Daily reports.
- Weekly reports.
- Monthly reports.
- Custom date ranges.
- Hall comparisons.
- Department comparisons.
- Facility comparisons.
- Trend analysis.
- Authorized exports.
- Scheduled reports.

Report categories should include:

- Clinical operations.
- Staffing.
- Quality.
- Compliance.
- Financial operations.
- Resident experience.
- Admissions.
- Discharges.
- Employee development.
- Supplies.
- Maintenance.

Include metric definitions, source data, reporting periods and data completeness indicators.

### 42. FACILITY CONFIGURATION

Create a facility configuration center.

Allow authorized administrators to configure:

- Facility name.
- Number of halls.
- Room numbers.
- Bed capacity.
- Departments.
- Shift schedules.
- Employee roles.
- Permissions.
- Resident assignments.
- Task templates.
- Escalation procedures.
- Notification rules.
- Facility policies.
- Medication workflow settings.
- Documentation templates.
- Reporting preferences.
- Regulatory requirements.
- Branding.
- Integration settings.

Do not hard-code Gemstone Gardens or the demonstration resident assignments into production functionality.

Support facilities of different sizes and organizational structures.

### 43. DATABASE AND APPLICATION ARCHITECTURE

Use the existing technology stack wherever practical.

Create or extend structured data models for:

- Organizations.
- Facilities.
- Halls.
- Rooms.
- Beds.
- Residents.
- Employees.
- Roles.
- Permissions.
- Assignments.
- Shifts.
- Tasks.
- Orders.
- Medication records.
- Treatments.
- Assessments.
- Clinical notes.
- Incidents.
- Communications.
- Notifications.
- Policies.
- Training.
- Credentials.
- Inventory.
- Work orders.
- Admissions.
- Discharges.
- Quality measures.
- Financial records.
- Integration events.
- Audit logs.

Implement relationships, validation, indexing, appropriate transaction handling and secure data access.

All role-based dashboards must derive their information from shared, consistent underlying data.

### 44. DEMONSTRATION AND ROLE EXPLORATION

Create a separate demonstration environment.

Allow prospective customers to explore different roles using fictional accounts.

Include demonstrations for:

- LPN.
- RN.
- STNA.
- ADON.
- DON.
- Administrator.
- Staffing coordinator.
- Admissions coordinator.
- Compliance officer.
- Other implemented roles.

Demonstration users must be isolated from production data.

Make the demonstration interactive.

Allow users to:

- Open resident profiles.
- Review assignments.
- Complete fictional tasks.
- Send demonstration messages.
- Review reports.
- Explore dashboards.
- Test AI assistance where available.
- Observe cross-department workflow changes.

Provide a reset mechanism to restore demonstration data.

### 45. TESTING AND ACCEPTANCE CRITERIA

Before deployment, verify that:

1. Every implemented role has a relevant dashboard.
2. Frontline nurse demonstration assignments contain 25 residents per assigned hall.
3. Leadership dashboards correctly summarize all 100 fictional residents.
4. Resident information is consistent across roles.
5. Unauthorized access is denied by backend services.
6. Tasks persist after refreshing or logging out.
7. Completed tasks update authorized dashboards.
8. Notifications reach the correct recipients.
9. Assistance requests can be acknowledged and resolved.
10. Shift handoffs preserve outstanding responsibilities.
11. Reports accurately reflect underlying records.
12. AI respects user permissions.
13. AI does not fabricate clinical documentation.
14. Clinical actions require appropriate authorization.
15. Mobile and tablet layouts work correctly.
16. Existing functionality remains operational.
17. Database migrations preserve existing information.
18. Demo and production environments remain isolated.
19. Integration failures are clearly communicated.
20. Security and audit logging function correctly.

Test normal workflows, errors, unauthorized access, concurrent users, stale data, failed integrations and downtime scenarios.

### 46. IMPLEMENTATION ROADMAP

Implement in controlled phases.

Phase 1: Core clinical workspaces

- Authentication and permissions.
- Facility configuration.
- Resident records.
- LPN.
- RN.
- STNA.
- Shift planning.
- Task management.
- Communication.
- Handoff.

Phase 2: Clinical leadership

- Unit manager.
- ADON.
- DON.
- Administrator.
- Morning meeting.
- Quality reporting.
- Incident management.

Phase 3: Specialized clinical and operational departments

- Staffing.
- Admissions.
- Wound care.
- MDS.
- Infection prevention.
- Pharmacy.
- Compliance.
- Staff development.

Phase 4: Connected facility

- Dietary.
- Therapy.
- Social services.
- Activities.
- Housekeeping.
- Maintenance.
- Central supply.
- Financial operations.
- Resident and family portal.

Phase 5: Enterprise intelligence

- Validated AI functionality.
- Voice assistance.
- Authorized integrations.
- Advanced analytics.
- Multi-facility operations.
- Enterprise reporting.

Do not mark a module as completed merely because its interface exists.

Clearly identify whether each module is functional, partially implemented, demonstration-only or planned.

### 47. DEPLOYMENT REQUIREMENTS

Prepare the application for controlled deployment to the existing Vercel environment.

Before publishing:

- Review code changes.
- Run automated tests.
- Run security checks.
- Verify environment variables.
- Verify database migrations.
- Verify production and demonstration separation.
- Confirm backup and rollback procedures.
- Validate authentication and permissions.
- Confirm responsive design.
- Verify integrations.
- Review clinical safety requirements.

Deploy to a preview environment first.

Provide a change summary, test results, known limitations and unresolved issues.

Require authorized approval before promoting changes to production.

Do not enable unvalidated clinical decision support or real resident data processing merely because the public demonstration is ready.

### 48. FINAL PRODUCT VISION

Facet Care should become the intelligent operating system for senior care facilities.

It should help every employee understand their responsibilities, every department coordinate its work and every leader identify where support is needed.

The system must be:

- Human-centered.
- Clinically responsible.
- Secure.
- Role-aware.
- Configurable.
- Interconnected.
- Reliable.
- Explainable.
- Scalable.
- Easy to use.

The goal is not to replace healthcare professionals.

The goal is to give healthcare professionals better tools to perform their responsibilities.

Facet Care.

Every role. Every department. One connected facility.

Better care begins with a better shift.

### FINAL INSTRUCTION TO THE DEVELOPMENT AGENT

Begin by auditing the existing Facet Care application against this specification.

Create a gap analysis identifying:

- Existing capabilities.
- Capabilities requiring improvement.
- Missing functionality.
- Database changes.
- Security requirements.
- Integration dependencies.
- Clinical validation requirements.
- Development priorities.

Then implement the approved changes incrementally, preserving existing functionality.

Do not stop at providing recommendations or generating static mockups. Implement working features, verify their behavior and document any blockers.

Use realistic fictional demonstration data throughout the development process.

Deliver an application that is ready for controlled testing, review and approved deployment.