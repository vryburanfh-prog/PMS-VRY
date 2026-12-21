# WP-SI01 — Database Schema & Source-to-Sheet Audit

**Status:** In progress — static source and workbook audit  
**Date:** 2026-12-19  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** schema ownership, physical tab inventory, header contracts, source readers/writers, migrations, template generation, import/export, and reset boundaries.

## 1. Executive finding

The uploaded sample workbook contains 29 sheets. The current source defines 25 core tabs in `DB_CONFIG.TABS`, plus three additional application-owned tables created lazily by feature code:

1. `Escalations` — Phase 18
2. `PMO_Snapshots` — Phase 19
3. `Client_Presentations` — Phase 22

The workbook contains the first and third ancillary tabs but not `PMO_Snapshots`. It also contains two workbook-only tabs, `Roles` and `Import_Export_History`, for which no application reader/writer/creation path was found in the reviewed source files. These two tabs remain unclassified legacy/reference candidates and are not included in the generated schema. They must not be deleted or renamed based on this audit alone.

**Corrected source-owned schema baseline: 28 tabs and 421 ordered headers** (25 configured + 3 application-owned ancillary). The earlier 27-tab baseline omitted Phase 19 `PMO_Snapshots` and is superseded.

## 2. Physical workbook inventory

- Workbook tabs: 29.
- Tabs with source-owned schema: 28.
- Workbook-only tabs: `Roles`, `Import_Export_History`.
- Formula cells found: 0.
- Data-validation rules found: 3:
  - `Projects!T2:T500`: Project_Status list `Planning, Active, On Hold, Completed, Delayed, Archived`.
  - `Projects!U2:U500`: Project_Health list `On Track, At Risk, Critical`.
  - `Schedule_Dependencies!E2:E500`: Dependency_Type list `FS, SS, FF, SF`.
- The workbook also contains existing formatting, column widths, and preformatted row ranges. These are not represented in the current header-only manifest.

The workbook contains sample records. This audit uses only structural information and does not reproduce personal or project-sensitive row values.

## 3. Application-owned table inventory and principal source paths

The following table identifies the principal code owners found by static reference scanning. It is an ownership map, not a complete endpoint call graph; dynamic helper calls and UI call sites require continued tracing.

| Physical tab | Source ownership / principal APIs |
|---|---|
| `Users` | `apiCreateUser`, `apiUpdateUser`, `apiAdminResetPassword`, `apiAdminDeleteUser`, `apiToggleUserStatus`, `apiGetUsersList`, authentication context |
| `Auth_Credentials` | `ensureHybridAuthTables_`, `createPasswordCredential_`, password login, user administration |
| `Auth_Sessions` | `ensureHybridAuthTables_`, `findValidAuthSession_`, login/logout, session revocation |
| `Role_Permissions` | `seedDefaultPermissions_`, `buildAuthenticatedUserContext_`, management view policy |
| `Project_Assignments` | `syncUserProjectAssignments_`, `getUserAssignedProjectIds_`, user/project administration, portfolio scoping |
| `Audit_Logs` | `writeAuditLog_`, progress-log application audit, system readiness |
| `System_Settings` | bootstrap and system-settings consumers |
| `Projects` | project create/update/archive, register, portfolio, overview, WBS and roll-up operations |
| `Module` | Main WBS operations, archive/delete, project WBS, Gantt and baseline snapshot paths |
| `Activity` | Activity/Sub-WBS operations, execution-mode transitions, parent/child checks, Gantt and baseline paths |
| `Task` | task/execution saves, activity execution-state checks, archive/delete/re-parent safeguards |
| `Schedule_Dependencies` | dependency save/delete, cycle checks, schedule/Gantt and baseline paths |
| `Project_Baselines` | `apiGetGanttAndBaselines`, `apiCreateProjectBaselineLocked_` |
| `Progress_Updates` | progress-log save/review, WBS delete preflight, weekly reporting |
| `Milestones` | project overview/portfolio, Gantt quick update, project report |
| `Deliverables` | project overview/portfolio, Gantt quick update, project report |
| `Permits` | portfolio, Gantt quick update, project report |
| `Risks` | project overview/portfolio, Gantt quick update, project report |
| `Issues` | project overview/portfolio, Gantt quick update, project report |
| `Repository_Links` | project report, Start Fresh reset |
| `Weekly_Reports` | weekly report read/save/delete, overview and project report |
| `Team_Workload` | workload save/delete, employee directory, portfolio, project report |
| `Approvals` | portfolio, Gantt quick update, project report |
| `Procurement_Logistics` | portfolio, system readiness, project report |
| `Financial_Monitoring` | portfolio and project report |
| `Escalations` | Phase 18 `PHASE18_HEADERS_`, `ensurePhase18Sheet_`, `readPhase18RowsSafe_`, `apiGetEscalationsData`, `apiUpsertEscalationItem` |
| `PMO_Snapshots` | Phase 19 `PHASE19_HEADERS_`, `ensurePhase19Sheet_`, `readPhase19RowsSafe_`, snapshot capture/read APIs |
| `Client_Presentations` | Phase 22 `CLIENT_DECKS_HEADERS_`, `ensureClientPresentationsSheet_`, presentation scope/generation/share APIs |

### Workbook-only tabs

- `Roles`: four headers and sample rows are present in the workbook. The reviewed application role model is code-defined through `REQUIRED_SYSTEM_ROLES` and `Role_Permissions`; no reader/writer for a physical `Roles` tab was found in the reviewed files.
- `Import_Export_History`: twelve headers and no populated records were observed. The reviewed PMO Tools transfer functions write database transfer events to `Audit_Logs`; no source-owned reader/writer for this tab was found.

Both remain visible as `extraTabs` in validator output. Their disposition requires separate compatibility review.

## 4. WBS physical mapping

| Logical constant | Physical tab | Role |
|---|---|---|
| `DB_CONFIG.TABS.MAIN_WBS` | `Module` | Main WBS / Module |
| `DB_CONFIG.TABS.SUB_WBS` | `Activity` | Sub-WBS / Activity |
| `DB_CONFIG.TABS.ACTIVITIES` | `Task` | Activity execution / Task |

This confirms the current source-to-workbook mapping. The earlier concern that these three physical tabs were missing was based on a stale source snapshot and is superseded.

## 5. Persistence and schema creation behavior

### Generic persistence

- `getTableRecords_(tabName)` reads the physical first row and builds record objects using those header names.
- `insertRecord_` and `insertRecords_` map object properties to the current physical header order.
- `updateRecordById_` locates columns by header name and updates the matching columns.
- Consequently, most generic persistence is header-name-driven rather than hard-coded to a fixed column index.
- Duplicate or blank physical headers remain hazardous: duplicate keys can overwrite each other in object projection, while blank headers cannot represent meaningful record properties.

### Existing schema/migration paths

- `ensureHybridAuthTables_` creates or additively extends `Auth_Credentials` and `Auth_Sessions`; it appends missing headers and does not reorder existing headers.
- `runPMSecurityMigration_` is a partial additive migration, not a complete schema manifest. It adds selected headers to Projects, Role_Permissions, Users, Project_Assignments, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Weekly_Reports. It backfills selected metadata and seeds permissions.
- The migration checks a subset of existing tabs, creates selected missing tabs, and appends missing headers. It does not reconcile all 28 tabs, enforce a canonical order, or provide automatic rollback after a later failure.
- Its Users and Project_Assignments header arrays use a different order from the workbook, but the fields are present. Since generic access is header-name-driven, this is not by itself proof of a defect; it does confirm that migration arrays are not a canonical ordered schema.
- `Role_Permissions` is passed to the additive ensure helper twice in the migration. The operation is idempotent for already-present headers, but the duplicate call is unnecessary.

### Lazy ancillary tables

- Phase 18 creates `Escalations` from `PHASE18_HEADERS_`.
- Phase 19 creates `PMO_Snapshots` from `PHASE19_HEADERS_`.
- Phase 22 creates `Client_Presentations` from `CLIENT_DECKS_HEADERS_`.
- These three tables are classified as optional in an existing database until the corresponding feature first creates them. They are nevertheless included in a newly generated blank template so the template represents all source-owned application tables.

## 6. Code-defined schema implementation

Current implementation in `DatabaseSchema.gs`:

- Schema version 2.
- 28 source-owned tabs and 421 ordered headers.
- Includes the 25 `DB_CONFIG.TABS` tables plus the three ancillary tables above.
- Marks the three lazy-created ancillary tables as optional for existing-database validation.
- `getPMSDatabaseSchema_()` returns a defensive copy.
- `validatePMSDatabaseSchema_(spreadsheet)` is read-only and reports required missing tabs, optional missing tabs, extra tabs, ordered-header mismatches, duplicate headers and blank headers.
- `apiCreateDatabaseTemplateCopy()` generates a new blank spreadsheet from the code-defined manifest. It does not read, copy, clear or mutate the active database.

### Template fidelity limitation

The generator currently writes headers and freezes the first row only. It does not reproduce the workbook's data-validation rules, formatting, column widths, protections, filters, named ranges or sample records. The sample workbook has no formulas, but that does not prove formulas are unnecessary in every supported database. This implementation must therefore be described as a **blank header-structure template**, not a fully formatted or fully validated operational database template.

## 7. PMO Tools transfer and reset boundaries

### Create Database Copy / Export

`apiCreateDatabaseBackupCopy()` makes a full Drive copy of the active spreadsheet. This is a whole-workbook snapshot, not a schema export and not a guaranteed rollback mechanism.

### Create Blank Template

`apiCreateDatabaseTemplateCopy()` now delegates to `createPMSDatabaseTemplateFromSchema_()`. It creates a separate blank spreadsheet using the 28-tab header manifest.

### Import from Google Sheets

`apiImportDatabaseFromGoogleSheet()` iterates only the 25 `DB_CONFIG.TABS` entries. For tabs present in both source and destination, it checks exact header text and order, creates a full backup, clears destination data rows and writes source rows.

Confirmed limitations:
- Missing source or destination tabs are silently skipped.
- It does not validate the full expected tab set or reject unconfigured extra tabs.
- It does not import the three ancillary application-owned tabs (`Escalations`, `PMO_Snapshots`, `Client_Presentations`).
- It does not validate row-level types, required values, duplicate identifiers, foreign-key ownership or cross-table relationships.
- It does not have an explicit compensating rollback if a later tab write or the final audit write fails. A full backup is available, but that is not an atomic transaction or automatic recovery.
- It uses exact source/destination header order, unlike generic record persistence, which maps by header name.

Do not expand import scope or change destructive replacement behavior until the complete transfer plan, preview, validation and failure-recovery design is separately reviewed.

### Start Fresh Database

`apiStartFreshDatabase()` resets an explicit allowlist of 19 operational tabs. It preserves the user/authentication/permission/settings/audit tables. It does not currently clear the three ancillary application-owned tables. Whether escalations, snapshots and published client decks should be preserved or cleared during Start Fresh is an unresolved policy decision; do not change the allowlist without a separate decision and acceptance test.

## 8. Workbook validation and source-consumer gaps

The current header manifest records names and order only. Still to establish for every field:

- semantic type and accepted representation;
- requiredness and blank/null/zero behavior;
- default and generated-value ownership;
- allowed status/enum values and validation rules;
- date/time and numeric precision conventions;
- identifier uniqueness and relationship ownership;
- historical/derived/presentation-only classification;
- formulas, formatting, protection and filter expectations;
- whether each field is read, written, migrated, exported, imported, or retained for compatibility.

The three workbook data validations should be compared against UI options and server-side accepted values before any rule is promoted into the schema contract.

## 9. Current safety decisions

- No existing database or workbook record was changed.
- No schema migration, live import/export, Start Fresh, template creation in Drive, deployment, or Apps Script runtime was executed.
- No change was made to `DB_CONFIG.TABS`, import scope, or Start Fresh allowlist.
- `Roles` and `Import_Export_History` were not deleted or renamed.
- The three ancillary tabs remain outside `DB_CONFIG.TABS` so the current 25-tab import/reset boundaries are not silently expanded.
- Browser acceptance, Apps Script runtime, live Google Sheets integration, identity/role checks and end-to-end acceptance remain Not Tested / Pending User Acceptance.

## 10. Verification

- Dedicated Database Schema Regression workflow run #12, run ID `50432398661`, commit `52e4e37bb332d5d248c74cad975efbca803c0c7e`: **5 passed, 0 failed** for the 27-tab manifest before Phase 19 was added.
- The corrected 28-tab / 421-header schema and optional-tab classification require a fresh exact-head CI run before they can be marked verified.
- CI evidence is source-level Node.js regression evidence only; it is not Apps Script runtime or Google Sheets acceptance.

## 11. Next WP-SI01 actions

1. Verify the 28-tab / 421-header manifest and optional-tab validator changes on exact-head CI.
2. Complete field-level reader/writer/record-builder/API reconciliation for each table, including the UI field consumers.
3. Compare all migration arrays and lazy table headers against the schema manifest.
4. Reconcile the three workbook validation rules with UI/server validation.
5. Decide whether schema metadata should include field types, requiredness, defaults, enums and relationships.
6. Design—but do not yet implement—the import preflight/preview and failure-recovery contract.
7. Resolve the intended Start Fresh policy for ancillary tables and the status of workbook-only tabs.
8. Record the WP-SI01 exit decision before starting WP-SI02.


## 12. Cross-layer enum discrepancy — Project_Status

The workbook validation list for `Projects!T2:T500` includes `Archived`. The Project Register UI `p-status` dropdown currently offers only `Planning`, `Active`, `On Hold`, `Delayed`, and `Completed`. However, `apiArchiveProjectLocked_()` explicitly writes `Project_Status: 'Archived'` when archiving a Project and writes `'Active'` when restoring it. The separate `Is_Archived` flag is also maintained.

This is a confirmed source/workbook/UI enum mismatch. The current `apiCreateProject()` and `apiUpdateProjectLocked_()` paths pass the supplied status string through; they do not enforce a canonical allowed-value set. For an archived record, the current edit-form assignment can attempt to select a value that is absent from the dropdown. Whether that can be reached in normal UI operation and its exact browser behavior remains untested.

By contrast:
- The workbook Project_Health validation values match the Project Register UI options.
- The workbook Schedule_Dependencies.Dependency_Type validation values match the WBS Activity and Task dependency dropdown options.

**Decision required before correction:** determine whether `Archived` remains a valid Project_Status enum value (and should be represented in the UI) or whether archive state should be represented solely by `Is_Archived` with a separate display treatment. Do not silently remove the workbook value or change archive behavior in this audit.


## 13. Exact-head source-contract regression verification

Database Schema Regression run #19, run ID `50432857138`, commit `27110a767e24b336f7c9e40af9d5bf1881aba5ba`: **7 passed / 0 failed**. The additional test now compares all 25 `DB_CONFIG.TABS` names against the schema and verifies that the three Phase 18/19/22 ancillary header arrays and the two authentication header arrays match the manifest exactly. The workflow now also triggers when `Code.gs` or `Security.gs` changes.

This remains static Node.js test evidence. It does not exercise Apps Script services, create a Google Sheet, or validate live database behavior.


## 14. Critical Phase 10 Procurement / Financial field-contract conflicts

The sample workbook's `Procurement_Logistics` and `Financial_Monitoring` headers do not match the Phase 10 record builders or UI payloads. The conflict is not merely a few unused columns; the two sets of fields describe materially different record contracts.

### Procurement_Logistics

**Workbook contract (17 headers):** `Procurement_ID`, `Project_ID`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Item_Description`, `Item_Category`, `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, `Expected_Delivery_Date`, `Actual_Delivery_Date`, `Logistics_Status`, `Remarks`.

**Phase 10 API/UI contract (12 fields):** `Procurement_ID`, `Project_ID`, `Main_WBS_ID`, `PO_Or_Reference`, `Item_Description`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, `Expected_Delivery_Date`, `Delivery_Status`, `Remarks`.

Only five fields are shared exactly. The API/UI uses `Main_WBS_ID`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, and `Delivery_Status`, which are absent from the workbook. The workbook's supplier, PO, quantity-stage, manufacturing and logistics fields are not represented by the Phase 10 form/API contract.

### Financial_Monitoring

**Workbook contract (12 headers):** `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.

**Phase 10 API/UI contract (10 fields):** `Financial_ID`, `Project_ID`, `Main_WBS_ID`, `Cost_Category`, `Line_Item_Description`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Financial_Status`, `Remarks`.

Only `Project_ID` and `Remarks` are shared exactly. The Phase 10 API/UI expects a different identifier, WBS link, cost classification, line-item description, and budget/commitment/actual/status fields.

### Conflicting consumers

- Phase 10 `apiSaveProcurementItem()`, `apiSaveFinancialItem()`, `apiGetProcurementFinancialData()`, and the matching `index.html` forms use the Phase 10 contract.
- Portfolio/summary paths also read legacy workbook-style fields: `Logistics_Status`, `Approved_Budget`, and `Actual_Expenditure`.
- The generic persistence layer maps record object keys to existing physical headers. Unknown object keys are not persisted.
- With the workbook headers, Phase 10 Financial writes cannot persist `Financial_ID`; later lookup/update/delete code searches by `Financial_ID`. Procurement's `Procurement_ID` is shared, but several fields needed by its form, list and totals are not persisted.
- Therefore the current workbook-derived header manifest is **not safe as an operational template** for these modules until the conflicting contracts are reconciled. This is a source-level compatibility defect candidate; live runtime behavior has not been exercised.

### Safety response

- Added `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`.
- The PMO Tools `apiCreateDatabaseTemplateCopy()` now refuses to create a template while WP-SI01 field/API contract reconciliation is incomplete. The UI displays the server error. No spreadsheet is created.
- The internal generator helper remains covered by unit tests, but the user-facing PMO Tools endpoint is gated.
- No physical database headers or source record builders were changed. No alias columns were appended, and no old fields were removed.

### Additional candidate mismatch

The Users record builders and response objects also include `Role_ID` and `Department_Or_Team`, while the workbook Users headers contain `Role_Name` and `Department`. These appear to be compatibility aliases/fallbacks, but their intended persistence and retirement policy must be verified. The Task header `Sub_Sub_WBS_ID` and Weekly_Reports header `Management_Support_Required` had no direct references in the reviewed source scan; treat them as compatibility/unused-field candidates, not confirmed deletions.

**Resolution required:** establish one canonical procurement and financial record contract, then explicitly map/retain legacy fields for all consumers and imports. Do not add columns, rename fields, delete legacy data, or migrate the live database until a complete reader/writer/UI/report/import impact matrix and separate schema-change approval are recorded.

## Latest schema regression checkpoint — 2026-12-19

Database Schema Regression run #22, ID `50433078140`, exact tested commit `2d4d92fb5070ca3217d03b5798e76c454a605862`: **7 passed / 0 failed**. This run includes the 28-tab / 421-header manifest, DB_CONFIG and source-header parity checks, optional-tab behavior, and the template-readiness safety flag. The PMO Tools template endpoint is gated while the field-contract conflicts remain open.

WBS Leaf Regression run #107 remains separately failed at the Task authorization test (92 passed / 1 failed); do not treat the database schema workflow as a substitute for WBS regression evidence.


## 15. Persistence impact confirmed from generic database helpers

The Phase 10 incompatibility has a concrete persistence consequence when the physical sheet uses the uploaded workbook headers:

- `insertRecord_()` builds a new row by iterating the physical header row and taking only matching properties from the record object. API properties with no matching header are silently omitted.
- `generateNextId_()` does not verify that its requested ID column exists; when all rows lack that property it can keep generating the same next ID.
- `findRecordRowById_()` and `updateRecordById_()` explicitly throw when the requested ID column is absent.

For `Financial_Monitoring`, the workbook has `Financial_Record_ID`, while Phase 10 create/update/delete uses `Financial_ID`. If the live sheet has the workbook header layout, a new API call can return a generated Financial_ID even though `insertRecord_()` does not persist it; subsequent lookup/update/delete by `Financial_ID` then fails because that column is absent. Repeated creates may also generate the same next ID because the missing ID is never persisted. This is a high-severity source-level incompatibility candidate, conditional on the actual live sheet using the workbook headers.

For `Procurement_Logistics`, `Procurement_ID` is shared and can persist, but the API's WBS link, PO reference, vendor/carrier, quantity, cost and delivery-status fields are absent from the workbook header list. On that layout, those fields are dropped during insert/update; Phase 10 list rendering and procurement totals then read missing values. Older portfolio summaries still use workbook-style `Logistics_Status`.

No live sheet was inspected or changed, so the actual production impact remains Not Tested / Pending User Acceptance. The PMO Tools template endpoint remains gated to prevent creation of another workbook-shaped schema that is incompatible with the Phase 10 APIs.


## WP-SI01 field-contract reconciliation checkpoint — 2026-12-19

Static record-builder comparison has now confirmed exact manifest-key parity for Module, Activity, Task, Progress_Updates, Project_Baselines, and Team_Workload. It also identified a further Weekly_Reports mismatch: the API/UI uses `Management_Support_Needed`, while the workbook-derived header is `Management_Support_Required`. The Users create builder also supplies `Department_Or_Team` and `Role_ID`, which are absent from the workbook-derived Users headers. Procurement and Financial Monitoring conflicts remain as previously recorded.

Detailed field counts, exact absent keys, conditional persistence effects, and next audit steps are recorded in [WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md](WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md). This is source-level evidence only. No record builder, schema header, live database, or production behavior was changed. Template creation remains gated; WP-SI01 remains In Progress and WP-SI02 remains Not Started.


## 15. Cross-consumer and lifecycle trace — 2026-12-19

The latest source pass extends the schema/header audit into the UI, API read models, portfolio consumers, reporting/export and mutation paths.

- Weekly Reports: UI submits/reads `Ongoing_Tasks` and `Pending_Tasks`; server save reads `Ongoing_Activities` and `Pending_Activities`; raw report retrieval returns physical rows without aliases. The API derives `Activities_Completed` from the Ongoing_Activities input and `Planned_Activities` from Next_Steps before Pending_Activities. The current UI does not send either expected Ongoing/Pending key, so those narrative values are not reliably persisted. Management support is duplicated to persisted `Management_Attention_Required`; Project Overview uses that canonical fallback, while Weekly Report list/edit/print still reads the noncanonical alias.
- Procurement/Financial: Project Portfolio calculations consume workbook-era `Logistics_Status`, `Approved_Budget`, and `Actual_Expenditure`. Executive Dashboard and Alert Thresholds consume Phase 10 `Delivery_Status`, `Budget_Amount`, and `Actual_Spend`. Phase 10 UI/API uses its newer fields, while the sample workbook has the legacy layout. This is a system-wide consumer conflict, not only a save-schema mismatch.
- Archive: Project archive requires all Module/Activity/Task children already archived and sets both Is_Archived and Project_Status='Archived'. Restore clears Is_Archived but unconditionally sets Project_Status='Active'; previous status is not retained by this path. Portfolio/Register filtering is primarily Is_Archived-based. The UI status selector omits Archived.
- Assignments: synchronization deactivates removed active rows, updates retained active rows, and inserts a new active row if the desired Project has no active assignment. User deactivation does not deactivate Project_Assignments; permanent deletion does remove them. Account activity and assignment activity remain distinct.
- Import: 25 configured tabs only; absent tabs on either side are skipped; matched tabs require exact ordered headers; then a backup is created and matched tables are cleared/rewritten sequentially. There is no cross-tab compensation/automatic backup restore if a later write or audit fails.
- Start Fresh: 19-tab operational allowlist; clears Project_Assignments and other operational tables, preserves identity/security/settings/audit tabs, and excludes the three ancillary app-owned tables plus workbook-only tabs.

No code, header, live Sheet, import, reset, template or production data was changed. These are static source findings; WP-SI01 remains In Progress.


## 16. Phase 10 Procurement / Financial field and identity incompatibility — critical blocker (2026-12-19)

The current manifest reproduces the sample workbook's legacy headers. The Phase 10 API builders use a substantially different schema.

- Procurement manifest has 17 legacy fields; the Phase 10 builder writes 12 properties. Only Procurement_ID, Project_ID, Item_Description, Expected_Delivery_Date and Remarks overlap. The generic header-driven serializer drops nonmatching properties; it does not automatically translate aliases.
- Financial manifest has 12 legacy fields; the Phase 10 builder writes 10 properties. Only Project_ID and Remarks overlap. Most critically, API `Financial_ID` does not match manifest `Financial_Record_ID`, so the generated identity is not persisted. The category, description, budget, committed, actual, status and WBS values are also not persisted under the current headers.
- The Phase 10 read path reads raw rows, so absent properties cannot be reconstructed. The Financial UI relies on Financial_ID for edit/delete; the manifest key cannot round-trip that identity.
- Legacy Portfolio KPIs use Approved_Budget, Actual_Expenditure and Logistics_Status; Executive Dashboard / Alert Thresholds use Budget_Amount, Actual_Spend and Delivery_Status. The latter fields are absent from the legacy manifest. PMO Digest and snapshots inherit the Executive/Alert results.
- PMO snapshot calculation requests committed amount from the executive project row, but that row does not currently return Committed_Amount; snapshot committed totals therefore resolve to zero through this path.

This is a critical structural data-integrity blocker for Phase 10 against the sample workbook. Do not add headers or migrate records during this audit. A canonical mapping, ID strategy, historical compatibility, downstream consumer reconciliation, regression plan and separate migration approval are required.


## 17. Current manifest cardinality and regression-evidence qualification — 2026-12-19

A fresh direct count of the current `DatabaseSchema.gs` source confirms **28 tabs and 421 ordered headers**: 25 configured `DB_CONFIG.TABS` tables plus three source-owned ancillary tabs (`Escalations`, `Client_Presentations`, `PMO_Snapshots`). The manifest is schema version 2. Earlier 27-tab / 408-header references are historical and superseded.

The previously recorded schema workflow result of 8 passed / 0 failed was run against the earlier 27-tab manifest checkout. It is not regression evidence for the current 28-tab / 421-header version 2 manifest. No current-version schema CI run is claimed in this continuation. Template readiness remains false.


## 18. Progress Log / approval / application / roll-up trace — 2026-12-19

The Progress Log pipeline is explicitly split into evidence submission, approval decision, optional controlled application, and WBS/Project roll-up. `apiSaveProgressLog()` writes Progress_Updates and does not mutate execution or recalculate. `apiReviewProgressLog()` requires Progress.approve and persists the review state before an optional apply. Application accepts only Approved logs, validates the exact active Task or leaf Activity target and parent chain, guards duplicate Log_ID / older cumulative snapshots through Audit_Logs, updates the target, recalculates WBS and Project roll-up, and finally writes APPLY_PROGRESS_LOG audit evidence.

Activity-only progress is accepted only while no active Tasks exist. If Tasks exist, Activity-only logs remain historical evidence. Direct Module Tasks and nested Activity Tasks are both supported with strict parent checks. Quantity is applied to Task Actual_Quantity only; Activity-scope quantity remains evidence.

The roll-up engine supports the configured standard methods and strict manually approved immediate-child allocations. Standard methods use quantity, duration or WBS weight basis with the existing minimum-weight fallback; manual weights must total 100% at each applicable sibling group and are never auto-normalized. Project-level planned/actual values are stored on Projects and are the Executive Dashboard's progress source, not latest Progress Log snapshots.

Partial failures are explicitly audited at save, review, target update, roll-up and final application-audit stages. These controls provide reconciliation breadcrumbs but not a transaction across Progress_Updates, execution rows, parent WBS rows, Projects and Audit_Logs. A failed final APPLY_PROGRESS_LOG audit after successful target/roll-up writes leaves an uncertain idempotency marker state that must be reconciled before retry. No live execution was performed.


## 19. Gantt, baseline and dependency contract — 2026-12-19

- Project_Baselines API writer uses all eight manifest headers. Baseline capture requires WBS_Schedule.approve and appends revisioned Snapshot_JSON with WBS rows and active dependency records. Gantt reads the snapshot for baseline date comparison only; current WBS progress remains the live authoritative record. Archived WBS rows are included in the snapshot but excluded from current Gantt display.
- Schedule_Dependencies Task-save writer uses all 12 manifest fields. Task rows also persist predecessor/type/lag fields, while the separate dependency table is the source used by Gantt dependency display, dependency table and print/export. The normal Task-save path synchronizes the two representations and preserves removed links as inactive history.
- Task row, dependency synchronization, roll-up and transition audit are separate writes under a script lock, with partial-failure audit and related dependency snapshot. The lock is not a transaction; a partial failure can leave Task embedded predecessor fields and Gantt dependency rows inconsistent until reconciled.
- Gantt quick edits validate the active Task parent chain and call the same project roll-up engine. Saved baseline selection substitutes baseline dates; it does not calculate progress.


## 20. Project overall progress has a second write path — 2026-12-19

The Project Register UI exposes editable Overall Planned/Actual Progress fields. Project create persists the submitted values; Project update allows both fields and writes them without recalculation unless Progress_Method also changes. The update API does not server-validate or clamp these values. Portfolio, Project Overview, Gantt, Executive Dashboard and Project Progress exports read these fields as current Project progress. This bypasses the authoritative WBS roll-up and can leave dashboards showing a manually overridden value until a later recalculation. Treat as a high-priority source-of-truth defect. Weekly Report progress fields are historical report snapshots and remain separate.

## Progress-method naming normalization — 2026-12-19

The Project Register select's first option submits `Approved Task Weights`, while server defaults and several API/read-model fallbacks use `Approved Activity Weights`. The roll-up engine treats both values through the same default WBS/Activity-weight branch (only Quantity-Based, Duration-Based and Manually Approved are explicit branches), so this is currently a stored-label/contract inconsistency rather than a distinct calculation formula. It can nevertheless cause unnecessary `methodChanged` detection and recalculation when a project changes between the two strings. A canonical enum/legacy alias decision belongs in the progress-method contract; do not rewrite historical Project values silently.


## 21. Schema version 2 CI evidence — verified against current blobs (2026-12-19)

Correction to the preceding section's provisional wording: the Database Schema Regression run #23 (run ID `50433255326`) tested commit `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`, and that checkout already contained schema version 2 with 28 tabs / 421 headers. A fresh comparison of Git blob SHAs confirms the current branch's `DatabaseSchema.gs`, `tests/database_schema.test.js`, and `.github/workflows/database-schema-regression.yml` are byte-identical to the files at that tested commit. Therefore the recorded **8 passed / 0 failed** run is valid regression evidence for the current manifest/test/workflow content. It is not a fresh run on the latest documentation-only HEAD, but no source/test/workflow changes have invalidated that evidence.


## Consolidated audit register reference — 2026-12-19

The consolidated source-of-truth, reader/writer, calculation/data-flow, mutation/recovery, defect and uncertainty register is `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`. This schema audit remains the detailed ordered-header and schema version evidence.


## 22. Quantity-based roll-up versus Gantt / Overview display — 2026-12-19

The server roll-up derives Task actual percentage from Actual_Quantity / Target_Quantity in Quantity-Based Accomplishment mode, but leaves the Task's stored Actual_Progress unchanged. Project Overview's `getOverviewWeightedRows_()` and Gantt's `buildActivityGanttRow()` both display the raw stored Task Actual_Progress, so Task-level visuals can disagree with the Activity/Module/Project roll-up. The Overview weighting helper also omits the server engine's minimum weight 1 fallback for zero/nonpositive quantity/duration and zero WBS/Activity weights. No current WBS regression test asserts UI/Gantt parity for this path. Treat as a high-priority calculation-consumer conformance defect; use one shared server-derived result or exact parity contract.


## 23. Orphan Task display / roll-up parent-chain divergence — 2026-12-19

Database.gs treats nonblank missing, archived or mismatched Task Sub_WBS_ID references as orphans and excludes them from parent roll-up. The Gantt UI attaches Tasks by Sub_WBS_ID without validating Main_WBS_ID against Activity.Parent_Main_WBS_ID; remaining Tasks can still be rendered, and the Gantt weight calculation can treat a nonblank invalid Sub_WBS_ID as a direct Module Task if Main_WBS_ID exists. This can show/weight Tasks in Gantt that the authoritative engine excludes, or place them under the wrong Activity/Module. The engine's orphanTaskIds are not surfaced in the reviewed Gantt UI. High-priority structural/calculation conformance finding.


## Approved implementation boundary — 2026-12-19

The user approved the WP-SI01 decision/recovery plan for source-only remediation and regression work. This does not authorize physical header changes, migration/backfill, live Sheets access or mutation, import/reset, deployment or merge. Keep the 28-tab / 421-header manifest unchanged. SI-D01 compatibility mapping is recorded in `WP-SI01_SI-D01_CANONICAL_MAPPING.md`; ambiguous quantity/status/cost semantics must remain unmapped rather than guessed.
## SI-D01 source adapter checkpoint — 2026-12-19 06:39 UTC

Implemented on the approved development branch:
- Added schema-aware Phase 10 header contract detection without creating or changing headers.
- Added canonical read normalization for the approved Financial legacy aliases (Financial_Record_ID, Budget_Category, Approved_Budget, Committed_Cost, Actual_Expenditure) and the limited Procurement aliases (Purchase_Order_Number, Supplier_Or_Vendor). Physical legacy fields remain available in the returned object.
- Financial create/read/update/delete now resolve the actual physical identity header; legacy Financial_Record_ID is supported when Financial_ID is absent. Duplicate identity rows and conflicting dual identity values fail closed.
- Canonical writes map only approved aliases. Unsupported nonblank fields fail before the row write; updates omit untouched legacy-only columns so the generic updater does not rewrite them (including formulas/date cells). A supplied ID that does not exist no longer silently becomes a new create.
- Added tests/phase10_schema_adapter.test.js; extended Database Schema Regression workflow to execute it.
- GitHub Actions: Database Schema Regression #29 and #30 passed; WBS Leaf Regression #113 passed. #30 ran on HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80.

This is **partial SI-D01 remediation**, not closure. The current legacy workbook contract cannot safely store Phase 10 Procurement Quantity, Unit_Cost, Total_Cost, Delivery_Status, or Financial Main_WBS_ID, Line_Item_Description, Financial_Status; writes containing these unsupported values intentionally fail closed. UI handling for the detected legacy schema, read-only discrepancy reporting, full CRUD round-trip coverage for canonical-only and mixed schemas, and downstream consumer parity remain to be completed. No live Sheets test or physical schema/data change occurred.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80 (2026-12-19T06:39:19Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 960 ahead / 0 behind; complete branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D01 schema-aware UI checkpoint — 2026-12-19 06:42 UTC

- Added a server-side write-compatibility report for Procurement and Financial forms based on the actual physical headers. No headers are created or modified.
- The module UI now displays a legacy-schema warning and hides create/edit forms and per-row Edit actions when the full form cannot be safely persisted. View and permitted Delete actions remain available. This prevents the UI from inviting writes that the adapter must reject.
- Added regression assertions for canonical/legacy capability evaluation, warning display and hidden Edit actions. Database Schema Regression #31, #32 and #33 passed; WBS Leaf Regression #114, #115 and #116 passed. The latest validation commit is e6f695b245a4b0844619bb2070859196e10fa209.
- This remains partial SI-D01 remediation. The legacy physical schema is intentionally read-only for full Phase 10 create/edit until a separately approved additive schema plan or a complete, semantically safe mapping exists. Read-only discrepancy reporting, mixed-schema conflict review, and broader consumer parity remain open.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD e6f695b245a4b0844619bb2070859196e10fa209 (2026-12-19T06:42:03Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 976 ahead / 0 behind. Full branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## Superseding source and transfer dispositions — 2026-12-19

This section supersedes pre-SI-D07 statements in Sections 7 and 8 that described the old matched-tab-only import behavior. The earlier observations remain as historical discovery evidence.

### Current import contract

SI-D07 is source-level complete. The current importer validates the full 25-tab configured scope and does not silently skip missing required tabs. It checks ordered schema-v2 headers, duplicate/blank identifiers, formulas, unclassified source tabs and cross-table references; repeats preflight under ScriptLock; creates a full spreadsheet backup before the first mutation; and returns explicit uncertain-state information after a partial write. It excludes/preserves the three optional application-owned tabs and two workbook-only tabs. See `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

The import is sequential and non-atomic. No automatic rollback is claimed. The operator-directed recovery procedure uses the verified backup through the same preflight workflow only after explicit recovery authorization. The source-level regression injects failures at all 25 table boundaries and at audit stages.

### Current Financial source contract

SI-D01 and SI-D08 supersede the earlier Financial field-mismatch conclusions as unresolved defects. Canonical `Committed_Amount` reads from the approved legacy physical alias `Committed_Cost` when present. The shared Financial aggregation distinguishes a valid zero from a missing field, alias conflict, nonnumeric value or denied Financial_Monitoring permission. Executive/portfolio, Phase 10 Financial and PMO snapshot consumers use this contract. No physical header migration occurred.

### Current snapshot scope

SI-D12 is source-level complete: project snapshots remain project-scoped, portfolio totals are used only for explicit portfolio scope, and a missing project row blocks capture before snapshot sheet creation. SI-D08 adds the committed-cost value and unavailable/zero distinction.

### Schema inventory and remaining uncertainty

The 28 source-owned tabs / 421 ordered headers and two workbook-only tabs remain the static source/sample-workbook baseline. The reader/writer inventory in Section 3 identifies principal APIs for every source-owned tab, but explicitly is not yet a complete dynamic endpoint call graph. The final WP-SI01 exit audit must either complete that call graph or document the exact residual uncertainty and receive the required approval before closure.

The sample workbook is not proof of the active bound spreadsheet. No live Sheets inspection, import, restore, Start Fresh, Apps Script runtime, browser or identity test was performed. No physical schema/header or historical data changes occurred.

