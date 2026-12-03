# Phase 3 Schema Migration and Release Runbook

**Status:** Prepared for a controlled test copy. The migration has **not** been executed against the user's live Apps Script project or Google Sheet. PR #105 remains a Draft development change.

## 1. What the migration changes

Run `runPMSecurityMigration_()` from the Apps Script editor only after reviewing the current source and selecting a disposable test copy of the master spreadsheet.

The routine:

- Creates a timestamped Google Drive copy of the master spreadsheet before changing schema.
- Checks that required existing core tabs are present.
- Adds missing columns to existing tabs without overwriting populated values.
- Creates missing additive tabs for project assignments, project calendars, change requests/approvals, unified actions, document control, inspections, NCRs, quality actions, and quality acceptance.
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

The migration should ensure these tabs exist:

| Tab | Purpose |
|---|---|
| `Project_Calendars` | Immutable calendar definitions and version hashes |
| `Project_Calendar_Assignments` | Append-only project-to-calendar/version assignment history |
| `Change_Requests` | Change request, impact assessment, source/approved baseline linkage |
| `Change_Approvals` | Ordered approval stages and immutable decision attribution |
| `Unified_Actions` | Cross-module actions with source record linkage |
| `Meetings` | Project meeting schedule, agenda, attendees, minutes, and decisions |
| `Document_Register` | Controlled document revisions and review history |
| `Quality_Inspections` | Inspection requests and results |
| `Quality_NCR` | Non-conformance and closure evidence |
| `Quality_Actions` | Corrective/preventive actions and verification |
| `Quality_Acceptance` | Accepted quantities and evidence used by configured progress methods |

The `Project_Calendars` catalog is organization-level reference data. The Start Fresh operation clears project calendar assignments and project governance/quality records when those sheets exist, but deliberately preserves the calendar catalog.

## 4. Test-copy acceptance checks

After running the migration on a test copy:

- Confirm the returned backup ID opens the pre-migration copy.
- Confirm all eleven Phase 3 tabs exist and their header rows match the schema in `PHASE3_GOVERNANCE_DATA_MODEL.md` and `PHASE3_SCHEDULING_PROGRESS_API_ARCHITECTURE.md`.
- Confirm existing populated rows and values were preserved.
- Confirm the role-permission catalog contains the four Phase 3 modules: Change Management, Action Register, Document Control, and Quality Management.
- Confirm project assignment rows remain project-scoped and active users only see assigned projects.
- Create and assign a test calendar version; verify the Gantt response reports the assigned calendar ID/version.
- Create a test change request, approval stages in order, a document revision, an inspection/NCR/action, and a quality acceptance record. Confirm audit attribution and project ownership checks.
- Confirm an approved baseline snapshot records schema version 3 and the exact assigned calendar ID, version, assignment revision, and definition hash.
- Confirm Start Fresh preflight includes migrated project-scoped Phase 3 records while preserving the organization calendar catalog. Do not execute Start Fresh on any data-bearing environment.

Automated CI tests validate source contracts and mocked behavior. They do not replace these Apps Script/Sheets runtime checks.

## 5. Rollback and production release

If the test-copy migration fails, stop further writes and restore the pre-migration backup copy. Do not attempt an improvised partial rollback by deleting tabs or columns.

Production migration and deployment are separate actions. They require an explicit release decision after the test-copy checks, a current backup, and a reviewed migration report. This development workflow does not authorize or perform production deployment.

## 6. Cost boundary

The migration uses built-in Apps Script and Google Drive services. It does not require GitHub paid runners, paid APIs, paid database services, or subscriptions. Drive storage consumption and Apps Script/Sheets quotas still apply; keep the test copy and backup within available free storage/quota.
