# Source-First Database Schema Audit

**Audit date:** 2026-12-09  
**Branch:** `pms-modernization/phase4-integration-workflow`  
**Pull request:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108)  
**Status:** Source-derived header definitions added; manifest remains non-authoritative.

## Decision applied

The current approved Apps Script source and its persisted-data contracts define the fresh database. Google Sheets is the persistence layer and must be provisioned to satisfy those contracts. Historical Phase 1/2 header rows are not required merely to reproduce an obsolete layout. No undocumented legacy field or column order is carried forward without a current source or compatibility requirement.

## Inventory and coverage

- `DB_CONFIG.TABS`: **45** canonical table keys.
- Auxiliary source-managed tabs: **3** — `Client_Presentations`, `Escalations`, and `PMO_Snapshots`.
- Total represented database tabs: **48**.
- Required fresh-initialization tabs with ordered headers: **47**.
- Optional retired compatibility tab without a fresh header: **1** — `Sub_WBS`.
- Former required header gaps: **18**; all 18 now have source-derived ordered header arrays in `PHASE1_5_DATABASE_SCHEMA_MANIFEST.json`.
- Remaining required header gaps: **0**.

The audit traced table access and record construction across `Code.gs`, `Database.gs`, `Security.gs`, `ChangeSet.gs`, `Governance.gs`, `EVM.gs`, `InitialSetup.gs`, the `src/` modules, and the relevant `index.html` registry field descriptors and tests.

## How canonical field order was derived

1. For tables with explicit server-side record builders, the ordered object properties are the base field order.
2. For the seven generic Project Controls registries, the ordered UI `REGISTRY_SCHEMAS` field descriptors are used, preceded by the server-configured primary key and `Project_ID`.
3. Server-derived fields such as `Risk_Rating` are included where the current endpoint writes them.
4. Optimistic revision/change-set metadata is appended to the applicable tables, without duplicating fields already present in the base record.
5. Read-only configuration fields are included only where the current source actually reads them.

The resulting ordered headers are recorded in the canonical manifest. The old additive migration header lists remain separate compatibility evidence; they are not treated as the fresh-database header row.

## Formerly unresolved table groups

| Group | Tables | Current source evidence |
|---|---|---|
| Identity and settings | `USERS`, `SYSTEM_SETTINGS` | `apiCreateUser`, `apiUpdateUser`, authenticated-user context, and `apiGetBootstrapData` |
| Project and schedule | `PROJECTS`, `MAIN_WBS`, `ACTIVITIES`, `DEPENDENCIES` | `apiCreateProject`, `apiSaveMainWbs`, `apiSaveActivity`, `apiSaveExecutionDependency`, plus Change Set metadata |
| Progress and reporting | `PROGRESS_UPDATES`, `WEEKLY_REPORTS` | `apiSaveProgressLog`, `apiReviewProgressLog`, and `apiSaveWeeklyReport` |
| Project Controls registries | `MILESTONES`, `DELIVERABLES`, `PERMITS`, `RISKS`, `ISSUES`, `REPOSITORY`, `APPROVALS` | `index.html` registry field descriptors and the server-side generic registry API |
| Resource and commercial | `TEAM_WORKLOAD`, `PROCUREMENT`, `FINANCIAL` | `apiSaveTeamWorkloadAssignment`, `apiSaveProcurementItem`, `apiSaveFinancialItem`, plus applicable Change Set metadata |

## Specific compatibility and seed decisions

- `USERS` fresh headers include the fields written by the current user-create/update flows, including `Role_ID` and `Department_Or_Team`. `Assigned_Project_IDs` is computed from `Project_Assignments` for API responses; it is not a fresh-database column. The additive legacy migration retains it as an input for old assignment backfill and now also ensures the two current user fields.
- `SYSTEM_SETTINGS` has only the current read contract `Setting_Key` and `Setting_Value`. The digest-trigger configuration is held in Script Properties. No System_Settings row is required at fresh initialization.
- `Role_Permissions` is the only currently confirmed static sheet seed: the owner-controlled default role/module permission matrix. `Users`, credentials, sessions, assignments, audit history, project calendars, and all business/transaction tables remain empty on a fresh install.
- `Project_Calendars` has an explicit schema but no default calendar row is created by current source. Calendar versions are created through the Administrator-only versioned API.
- `Sub_WBS` remains an optional retired compatibility reader. Current source does not require creating it in a fresh database. Existing `Sub_WBS_ID` fields remain only where current Activity or registry contracts still expose/preserve those references.
- `PROCUREMENT_LOGISTICS`, `EXCEPTION_ESCALATIONS`, and `SNAPSHOTS` are fallback aliases in readiness/resolver logic, not additional canonical `DB_CONFIG.TABS` tables. Canonical tabs are `Procurement_Logistics`, `Escalations`, and `PMO_Snapshots`.

## Runtime contract risk found and corrected

The shared `getTableRecords_()` helper constructs record objects from the actual row-1 headers. `insertRecord_()` writes only fields present in that header row. A missing header therefore silently omits a supplied record property; source-level header parity is essential.

The audit also found that `apiGetProjectControlRegistry()` and `apiSaveProjectControlRecord()` referenced `CONTROLS_REGISTRY_CONFIG`, but no server-side declaration existed in the Apps Script source. Earlier isolated tests supplied a mock global, masking the missing production declaration. The active branch now defines the seven registry mappings and a regression test verifies:
- exact key parity with the UI registry schemas;
- primary-key and module mapping;
- canonical database tab names; and
- read/write routing for Repository to `Repository_Links`.

## Fresh initializer and binding remain gated

This audit does **not** implement or execute a fresh initializer. The manifest remains `DRAFT_INCOMPLETE`, `authoritativeForFreshInitialization=false`, and `liveDatabaseMutationAuthorized=false` until:
- the source/header parity tests and full CI pass on the exact current PR head;
- the full schema inventory and seed rules receive final automated validation; and
- the WebApp-to-database binding strategy is selected and tested on a disposable spreadsheet.

The existing `apiCreateDatabaseTemplateCopy()` still creates a standalone spreadsheet and copies available source headers; it does not bind the existing Apps Script/WebApp to that spreadsheet. `apiStartFreshDatabase()` remains a destructive reset routine and is not a fresh initializer or migration substitute.

No Google Sheet was created, cleared, repointed, or modified. No Apps Script source was pushed to Google, no WebApp was deployed, and PR #108 remains unmerged.
