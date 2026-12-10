# Phase 3 Schema Migration and Release Runbook

**Status:** Prepared for a controlled test copy. The migration has **not** been executed against the user's live Apps Script project or Google Sheet. PR #105 remains a Draft development change.

## 1. What the migration changes

Run `runPMSecurityMigration_()` from the Apps Script editor only after reviewing the current source and selecting a disposable test copy of the master spreadsheet.

The routine:

- Creates a timestamped Google Drive copy of the master spreadsheet before changing schema.
- Checks that required existing core tabs are present.
- Adds missing columns to existing tabs without overwriting populated values.
- Creates missing additive tabs for project calendars/assignments, change requests/approvals, unified actions, meetings, document control, inspections, NCRs, quality actions/acceptance, EVM cost baselines, earned-value evidence, actual costs, period controls/snapshots, and the durable change-set journal.
- Adds optimistic record revision and change-set provenance columns to the seven canonical module tables used by the approved change-set adapter.
- Backfills blank WBS metadata and legacy project assignments where the corresponding fields are empty.
- Seeds or updates permission-related structures and reports trusted-administrator allowlist readiness.

This is not a read-only operation. It creates a Drive backup and writes schema/metadata to the spreadsheet. The backup consumes Google Drive storage quota. No paid API or paid service is required, but do not run it if the Drive account lacks sufficient free storage.

## 2. Required safeguards

1. Use a copy of the master spreadsheet for the first migration.
2. Confirm the Apps Script project is linked to that test copy, not the production spreadsheet.
3. Confirm the script owner is a trusted Administrator. The trusted administrator allowlist must come from Script Properties, not editable sheet rows.
4. If `PM_ADMIN_EMAILS` is not configured, resolve the migration report warning using the documented `PM_INITIAL_ADMIN_EMAILS` Script Property and `initializeFirstAdministrator` procedure before enabling production access.
5. Record the returned `backupId`, `backupName`, `createdSheets`, and `addedColumns` values.
6. Do not run `apiStartFreshDatabase` as a migration or validation shortcut. It is a destructive project-data reset, not a schema migration.

## 3. Expected Phase 3 tabs

The additive migration ensures the following 17 Phase 3 tabs have their required headers. Existing tabs are preserved; missing columns are appended rather than replacing populated data.

| Tab | Purpose |
|---|---|
| `Project_Calendars` | Immutable organization-level calendar definitions and version hashes |
| `Project_Calendar_Assignments` | Append-only project-to-calendar/version assignment history |
| `Change_Requests` | Change request, impact assessment, source/approved baseline linkage |
| `Change_Approvals` | Ordered approval stages and immutable decision attribution |
| `Unified_Actions` | Cross-module actions with source record linkage |
| `Meetings` | Project meeting schedule, agenda, attendees, minutes, and decisions |
| `Document_Register` | Controlled document revisions and transmittal issue/receipt history |
| `Quality_Inspections` | Inspection requests and results |
| `Quality_NCR` | Non-conformance and closure evidence |
| `Quality_Actions` | Corrective/preventive actions and verification |
| `Quality_Acceptance` | Accepted quantities and evidence used by configured progress methods |
| `EVM_Cost_Baselines` | Immutable approved, currency-specific, time-phased cost baselines with SHA-256 definition hash |
| `EVM_Earned_Value_Evidence` | Submitted/reviewed EV evidence linked to baseline revision and activity/acceptance evidence |
| `EVM_Actual_Costs` | Submitted/reviewed actual-cost transactions linked to baseline revision and financial source |
| `EVM_Period_Controls` | Independent EV/AC period completeness reconciliation and approval |
| `EVM_Period_Snapshots` | Calculated cumulative period-end PV/EV/AC and performance/forecast metrics |
| `Change_Set_Journal` | Durable change-set transaction status, before-images, request fingerprint, failure and rollback evidence |

The migration also creates the additive `Sub_Activities` and `Tasks` sheets for the revised execution hierarchy (Project → Main WBS → Activity → Sub-Activity → Task). Existing `Activities_Schedule` rows remain stable Activity-level records; no existing activity IDs, CPM links, or progress records are rewritten. The `Sub_WBS` table and all `Sub_WBS_ID` / `Related_Sub_WBS_ID` columns are retired from the active source and canonical fresh schema. No compatibility tab or foreign-key fallback is provisioned. The migration also adds `Record_Revision`, `Change_Set_ID`, and `Change_Request_ID` provenance fields to the seven canonical module tables used by the approved change-set adapter. The journal's `Request_Fingerprint` binds a change-set ID to the exact normalized request; old or unverifiable journal entries fail closed on replay.

The `Project_Calendars` catalog is organization-level reference data. The Start Fresh operation clears project calendar assignments, project governance/quality records, EVM baseline/evidence/actual-cost/control/snapshot records, and the change-set journal when those sheets exist, but deliberately preserves the organization-level calendar catalog.

## 4. Test-copy acceptance checks

After running the migration on a test copy:

- Confirm the returned backup ID opens the pre-migration copy.
- Confirm all 19 Phase 3 tabs exist, including `Sub_Activities` and `Tasks`, and their header rows match the schema in `PHASE3_GOVERNANCE_DATA_MODEL.md` and `PHASE3_SCHEDULING_PROGRESS_API_ARCHITECTURE.md`. Confirm the fresh schema contains no `Sub_WBS` table and no `Sub_WBS_ID` or `Related_Sub_WBS_ID` columns.
- Confirm existing populated rows and values were preserved.
- On a disposable test copy only, create one Sub-Activity under an Activity and Tasks directly under each supported parent type (Main WBS, Activity, and Sub-Activity). Confirm the returned ancestry columns are consistent, cross-project/archived parents are rejected, omitted edit fields are preserved, and archive/restore is audited. Do not use production records for this check.
- Confirm the role-permission catalog contains the four Phase 3 modules: Change Management, Action Register, Document Control, and Quality Management.
- Confirm project assignment rows remain project-scoped and active users only see assigned projects.
- Create and assign a test calendar version; verify the Gantt response reports the assigned calendar ID/version.
- Create a test change request and approval stages in order; create a document revision, inspection/NCR/action, and quality acceptance record; and exercise EVM baseline/EV/AC/control-period workflows with test-only values. Confirm audit attribution, baseline-revision linkage, currency isolation, period reconciliation, and project ownership checks.
- Confirm every browser RPC in both `index.html` and `Presentation.html`, including Google/password login, session bootstrap and logout, reaches `apiDispatchV2`; verify no browser call invokes legacy `apiDispatch` directly and that the existing login validation messages remain intact.
- Apply an approved change set that updates only allowlisted descriptive metadata on an existing test record (for example, an Activity name or Remarks field). Confirm the change-set journal stores a request fingerprint, an identical Change_Set_ID/request replay returns the committed result, and a changed payload or legacy journal row without a fingerprint is rejected.
- Confirm generic change-set create operations are rejected until domain-specific required-field and side-effect validation is implemented. Confirm generic updates cannot change dependency/CPM, baseline, progress, financial amount/currency, resource allocation, risk scoring/status, or quality result/evidence fields.
- Confirm delete preflight blocks WBS deletion while linked schedule/financial/workload/risk/quality/EVM records exist; Activity deletion while CPM dependencies, EV/quality/NCR or Unified Action references exist; Financial Monitoring deletion while EVM Actual Cost evidence exists; and Risk deletion while a Unified Action references it. Matching orphan references with missing Project_ID must also block deletion.
- Treat V2 requestId as a correlation ID only; it does not deduplicate arbitrary legacy mutation retries. Do not infer idempotency from a successful API envelope.
- Confirm an approved baseline snapshot records schema version 3 and the exact assigned calendar ID, version, assignment revision, and definition hash.
- Confirm Start Fresh preflight includes migrated project-scoped Phase 3 records while preserving the organization calendar catalog. Do not execute Start Fresh on any data-bearing environment.

Automated CI tests validate source contracts and mocked behavior. They do not replace these Apps Script/Sheets runtime checks.

## 5. Rollback and production release

If the test-copy migration fails, stop further writes and restore the pre-migration backup copy. Do not attempt an improvised partial rollback by deleting tabs or columns.

Production migration and deployment are separate actions. They require an explicit release decision after the test-copy checks, a current backup, and a reviewed migration report. This development workflow does not authorize or perform production deployment.

## 6. Cost boundary

The migration uses built-in Apps Script and Google Drive services. It does not require GitHub paid runners, paid APIs, paid database services, or subscriptions. Drive storage consumption and Apps Script/Sheets quotas still apply; keep the test copy and backup within available free storage/quota.


## 7. Revised execution hierarchy (additive foundation)

The target execution hierarchy is **Project → Main WBS → Activity → Sub-Activity → Task**. `Activities_Schedule` remains the stable Activity-level source table so existing Activity IDs, dependency links, baselines, progress logs, and EVM evidence are not silently remapped. The `Sub_Activities` and `Tasks` sheets are provisioned additively with project and parent keys. Authenticated `apiSaveSubActivity` and `apiSaveTask` endpoints now support create/update; `apiArchiveExecutionRecord` provides audited soft-archive/restore. These endpoints recheck project ownership and active parent ancestry under ScriptLock, restrict structural changes to privileged WBS roles, validate required names and numeric progress/weight/quantity inputs, and use the existing save/audit compensation helper. The Task API accepts exactly one immediate parent type: `MAIN_WBS`, `ACTIVITY`, or `SUB_ACTIVITY`; Sub-Activities must be children of Activities. Both `index.html` and `Presentation.html` now expose entry, edit, and archive controls for these records. Child-level progress roll-up, CPM/dependency participation, calendar-aware Gantt integration, and full financial/quality/EVM/reporting foreign-key coverage remain Phase 3 gates; the new editors must not be treated as proof that those calculations are complete. The `Sub_WBS` table and its foreign-key fields are fully retired from the active schema. Activities must reference `Main_WBS_ID` directly; no legacy parent lookup, compatibility tab, or migration fallback remains.


### Direct-parent Task identity (additive)

The `Tasks` table records an explicit immediate parent through `Parent_Type` (`MAIN_WBS`, `ACTIVITY`, or `SUB_ACTIVITY`) and `Parent_ID`. The existing `Main_WBS_ID`, `Activity_ID`, and `Sub_Activity_ID` columns remain as ancestry references for scoped reporting and compatibility. A Task must have exactly one immediate parent; the ancestry columns are populated only for ancestors that exist. This is an additive header migration and does not rewrite existing Task rows.


### Hierarchy-aware progress inputs and roll-up

The additive migration appends `Reported_Planned_Progress`, `Reported_Actual_Progress`, and `Progress_Input_Initialized` to `Activities_Schedule`, `Sub_Activities`, and `Tasks`. On the first child-aware recalculation, existing progress values are copied into the reported-input fields before any parent values are recalculated. Thereafter, user-entered progress remains in the reported fields while canonical `Planned_Progress` and `Actual_Progress` on parent records represent the calculated roll-up. This prevents a parent calculation from destroying its last manually reported value when its child records are later archived.

The hierarchy-aware calculator rolls up only immediate children at each tier: Task → Sub-Activity, Sub-Activity and direct Tasks → Activity, Activities and direct Tasks → Main WBS, then Main WBS → Project. It supports approved activity weights, manually approved sibling allocations, quantity-based accomplishment, and duration-based weighting. Missing inputs remain unavailable; a valid 0% remains 0%. It validates project ownership, direct-parent identity, and full ancestry before writing. Progress writes and input initialization are protected by rollback snapshots. New child records and parent changes are rejected if the selected parent or any Activity/Main WBS ancestor is archived; restoring an archived child also requires its complete parent chain to be active.

**Accepted Quantity-Based Accomplishment:** the current implementation supports quality-accepted quantity at Activity, Sub-Activity, and Task leaf execution nodes. A Quality Acceptance record must identify exactly one execution node; parent nodes with active child branches are not valid acceptance targets, preventing accepted quantities from being double counted. The roll-up uses accepted quantities for the leaf nodes and derives parent progress from immediate children. The Quality Acceptance schema and project-scoped evidence validation must be present before using this method. Child-level CPM/dependency integration and complete financial/quality/EVM/reporting parity remain separate Phase 3 gates.


## Phase 4 hierarchy terminology and parent contract

The user-facing hierarchy is **Project → Module → Activity → Task → Sub-Task**. The existing physical sheet and field names are retained: `Main_WBS` / `Main_WBS_ID` store Modules, `Sub_Activities` / `Sub_Activity_ID` store Tasks, and `Tasks` / `Task_ID` store Sub-Tasks. This is a semantic mapping, not a destructive sheet rename. The parent chain is strict: Module → Activity → Task → Sub-Task. Task records require an Activity parent; Sub-Task records require a Task parent using `Parent_Type = SUB_ACTIVITY` and `Parent_ID = Sub_Activity_ID`. Direct Module→Sub-Task and Activity→Sub-Task relationships are invalid. Lower execution levels remain optional, and Activity or Task can remain an executable leaf. The read-only schema audit validates both canonical headers and actual row ancestry; the fresh-database initializer validates that its manifest carries this same hierarchy contract.
