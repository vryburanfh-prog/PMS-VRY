# Phase 5 — Legacy Schema Evidence Inventory

## Status

**Evidence inventory only — not an authoritative schema manifest.** This document records what the current Phase 4 source proves about the 18 legacy tables whose complete ordered headers remain unresolved. It does not authorize fresh database initialization, migration, or any live spreadsheet mutation.

Repository branch reviewed: `pms-modernization/phase4-integration-workflow`  
Review baseline: PR #108 head `cc3f197219e8a7593e3523634a80f6e60e610f57`  
Primary evidence: `Database.gs` (`runPMSecurityMigration_()`), `Code.gs`, `Security.gs`, `Governance.gs`, and `docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json`.

## Key finding

The 18 unresolved tables fall into two evidence classes:

1. **Additive migration evidence exists (8 tables):** the source explicitly appends named columns to an existing sheet. These are not complete base schemas and their order relative to existing columns is not established.
2. **Legacy header evidence is absent (10 tables):** no complete ordered header declaration is present in the reviewed source. Some record fields are used by APIs, but field usage does not prove the complete set or order.

The existing migration explicitly requires pre-existing `Projects`, `Users`, `Main_WBS`, `Activities_Schedule`, `Schedule_Dependencies`, `Progress_Updates`, and `Weekly_Reports` before it proceeds. This is direct evidence that it is an additive migration, not a fresh-install schema creator.

## Per-table evidence

| Table | Evidence class | Explicit additive fields in source | What remains unknown |
|---|---|---|---|
| `Users` | Additive migration | `User_ID`, `Email`, `Full_Name`, `Role_Name`, `Department`, `Position`, `Assigned_Project_IDs`, `Is_Active`, `Created_At`, `Updated_At` | Complete legacy header set and original order |
| `System_Settings` | Legacy header absent | None | All headers and order; current source only reads key/value-style settings but does not declare the schema |
| `Projects` | Additive migration | `WBS_Hierarchy_Depth` | Complete base header set and order |
| `Main_WBS` | Additive migration | `WBS_Code`, `WBS_Level`, `WBS_Type`, `Sequence`, `Parent_WBS_ID`, `Description`, `Created_By`, `Created_Date`, `Updated_By`, `Updated_Date`; Change Set metadata is separately appended | Complete base header set and order; duplicate semantic names such as `Updated_By` must be reconciled rather than blindly duplicated |
| `Activities_Schedule` | Additive migration | `Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Created_By_Email`, `Updated_By_Email`, `Reported_Planned_Progress`, `Reported_Actual_Progress`, `Progress_Input_Initialized`; Change Set metadata is separately appended | Complete base header set and order |
| `Schedule_Dependencies` | Additive migration | `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At` | Complete base header set and order |
| `Progress_Updates` | Additive migration | `Submitted_By_Email` | Complete base header set and order |
| `Milestones` | Legacy header absent | None | All headers and order |
| `Deliverables` | Legacy header absent | None | All headers and order |
| `Permits` | Legacy header absent | None | All headers and order |
| `Risks` | Legacy header absent + Change Set metadata | No complete base declaration; Change Set metadata appended: `Record_Revision`, `Change_Set_ID`, `Change_Request_ID`, `Updated_By`, `Updated_At` | Complete base header set and order |
| `Issues` | Legacy header absent | None | All headers and order |
| `Repository_Links` | Legacy header absent | None | All headers and order |
| `Weekly_Reports` | Additive migration | `Project_Status`, `Key_Accomplishments`, `Activities_Completed`, `Planned_Activities`, `Major_Concerns`, `Risks_and_Issues`, `Management_Attention_Required`, `Submitted_By`, `Submission_Date` | Complete base header set and order |
| `Team_Workload` | Legacy header absent + Change Set metadata | No complete base declaration; Change Set metadata appended: `Record_Revision`, `Change_Set_ID`, `Change_Request_ID`, `Updated_By`, `Updated_At` | Complete base header set and order |
| `Approvals` | Legacy header absent | None | All headers and order |
| `Procurement_Logistics` | Legacy header absent | None | All headers and order |
| `Financial_Monitoring` | Legacy header absent + Change Set metadata | No complete base declaration; Change Set metadata appended: `Record_Revision`, `Change_Set_ID`, `Change_Request_ID`, `Updated_By`, `Updated_At` | Complete base header set and order |

**Important:** the additive field lists above are exact source declarations, not a suggested replacement header row. They must not be concatenated and treated as the complete schema.

## Confirmed source behavior relevant to recovery

- `runPMSecurityMigration_()` takes a Drive copy before changes, checks for required pre-existing legacy tabs, and appends missing columns to existing header rows. It does not reconstruct the original headers.
- The migration's `ensureSheetAndHeaders` helper appends missing fields at the end of the current header row. Therefore the current order can differ between installations depending on the historical sheet state.
- `Code.gs` creates project records with fields including `Project_ID`, `Project_Name`, `Client`, `Project_Description`, `Project_Category`, `Project_Manager`, `Project_Team`, `Project_Location`, contract/budget/date fields, progress fields, status/health/priority, archive flag, remarks, and timestamps. This is a record-write shape, not proof of the historical `Projects` header order or any extra columns.
- `Users` is read by authentication and administration code using fields such as `User_ID`, `Email`, `Full_Name`, `Role_Name`, `Is_Active`, and `Assigned_Project_IDs`; the migration's ten fields remain explicitly additive, not a complete original schema.
- `System_Settings` is consumed by application configuration code, but the reviewed source does not provide a canonical header declaration. A usage pattern is not sufficient evidence to define a fresh sheet.
- The manifest's Change Set metadata list is an additive extension for selected legacy tables. It does not define the base schema.

## Required evidence to close each gap

For every table still unresolved, obtain one of the following, in descending preference:

1. The original approved Phase 1/2 database template or a known-good, versioned header-only workbook.
2. A source-controlled historical schema/header specification tied to the deployed release.
3. A verified export of the header row from an authoritative pre-modernization database, with provenance and version recorded.

Do not use a random operational workbook, screenshots with clipped columns, API payload shapes, migration append lists, or inferred object properties as sole authority.

For any recovered workbook, record its provenance, file/version identity, extraction date, exact sheet name, exact ordered header array, and a SHA-256 hash of the serialized header list. Compare it against current source usage and migrations before promoting it into the canonical manifest.

## Phase 5 decision

- Keep all 18 entries unresolved in the canonical manifest until authoritative base headers are recovered.
- Do not infer or generate full headers from application field references.
- Do not run `runPMSecurityMigration()` against a fresh spreadsheet; it is an additive migration and has required existing tabs.
- Do not implement or invoke the fresh-database initializer until the complete Phase 1–5 schema inventory is authoritative and tested.
- No live spreadsheet, Drive file, Apps Script deployment, or production database was modified during this review.

## Historical repository review (2026-12-06)

The source review was extended beyond the current Phase 4 branch to the initial tracked source history:

- The path history for `Database.gs` returns 15 commits, beginning with the 2026-11-25 rename commit `16137053c30a6e255ea538effff9b58593d22a8f`. Its parent contains the original path `Database.gs.txt`.
- The parent tree contains `Database.gs.txt`, `Code.gs`, and an archived `PMS_Source Code.zip`; no standalone `.xlsx`, `.xls`, `.csv`, or schema/header workbook was present in the inspected tree.
- The original `Database.gs.txt` has the same additive `ensureSheetAndHeaders` migration pattern and legacy `DB_CONFIG.TABS` name map. It does not provide a full original header declaration for the 18 gaps.
- The original source therefore confirms the additive-migration limitation predates the recent modernization work; it does not resolve the legacy header order.
- The historical `PMS_Source Code.zip` is a possible remaining evidence source, but it is a binary archive and was not inspected in this text-only repository review. Its existence must not be treated as proof that it contains a database template or schema.

This extends the search into the earliest source commit currently available through the repository path history. It does not establish that no authoritative workbook exists outside Git history (for example, in the user's Drive or local files).


## Targeted field-use scan (2026-12-06)

A follow-on scan inspected the current branch versions of `Database.gs`, `Code.gs`, `Security.gs`, `Governance.gs`, `EVM.gs`, `ExecutionHierarchyProgress.gs`, and `InitialSetup.gs`. It traced references to the 18 unresolved sheet names and their `DB_CONFIG.TABS` keys, then checked selected API read/write paths. The observations below are **representative application field usage**, not exhaustive schemas and not canonical header evidence.

| Table | Representative fields / identifiers referenced by current code | Source-level use observed |
|---|---|---|
| `Users` | `User_ID`, `Email`, `Full_Name`, `Role_Name`, `Is_Active`, `Assigned_Project_IDs` | Authentication, user administration, project access, and governance actor lookup |
| `System_Settings` | `Setting_Key`, `Setting_Value` | Bootstrap configuration; only the approved `enable_financial_module` preference is selected for client-visible settings |
| `Projects` | `Project_ID`, `Project_Name`, `Is_Archived`, plus client/manager/location, budget, date, status, and progress properties | Portfolio/project records, project scoping, dashboard roll-ups, and WBS ownership |
| `Main_WBS` | `Main_WBS_ID`, `Project_ID`, `Module_Name`, `WBS_Weight`, `Target_Quantity`, `Baseline_Duration`, `Actual_Progress`, `Planned_Progress`, `Is_Archived` | Execution hierarchy, project progress calculation, and WBS parent validation |
| `Activities_Schedule` | `Activity_ID`, `Project_ID`, `Main_WBS_ID`, `Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, progress and date properties | Schedule/activity reads and writes, predecessor validation, and dependency synchronization |
| `Schedule_Dependencies` | `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, actor/timestamp fields | Dependency create/update/deactivate and rollback paths |
| `Progress_Updates` | `Log_ID`, `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Submitted_By_Email`, `Log_Date` | Progress log create/update/delete, reference validation, and submitter attribution |
| `Milestones` | `Milestone_ID`, `Project_ID`, `Milestone_Status`, `Is_Archived` | Project milestone roll-up and milestone API record identification |
| `Deliverables` | `Deliverable_ID`, `Project_ID`, `General_Status` / `Status`, `Is_Archived` | Deliverable roll-up and API record identification |
| `Permits` | `Permit_ID`, `Project_ID`, `Permit_Status` | Permit roll-up, pending permit/approval counts, and API record identification |
| `Risks` | `Risk_ID`, `Project_ID`, `Current_Status` / `Status`, `Is_Archived` | Risk roll-up and unified-action source validation |
| `Issues` | `Issue_ID`, `Project_ID`, `Issue_Status` / `Status`, `Is_Archived` | Issue roll-up and unified-action source validation |
| `Repository_Links` | Project-scoped repository module/tab mapping is present; this scan did not establish a reliable full record-field list | Repository module access mapping; no complete header declaration |
| `Weekly_Reports` | `Report_ID`, `Project_ID`, `Reporting_Week`, plus the migration's report narrative/submission fields | Weekly report create/update/delete, sorting, dashboard/report roll-ups, and unified-action source validation |
| `Team_Workload` | `Assignment_ID`, `Assigned_Project_ID`, `Project_ID`, WBS reference fields | Workload assignment create/delete, project-scoped reads, and hierarchy reference validation |
| `Approvals` | `Project_ID`, `Approval_Status` | Permit/approval dashboard counts and permission-scoped approval reads; this is distinct from the separate `Change_Approvals` table |
| `Procurement_Logistics` | `Project_ID`, `Total_Cost`, `Quantity`, `Unit_Cost`, shipment/status properties | Procurement records, cost roll-up, and procurement API writes/deletes |
| `Financial_Monitoring` | `Financial_ID`, `Project_ID`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend` | Financial record create/update/delete and variance/budget-burn roll-ups |

### Additional reconciliation notes

- The migration appends additive fields but does not preserve a universal column order: its helper appends any missing field to the end of the existing row. Two databases with different historical header rows can therefore end with different column order.
- The `Main_WBS` migration list includes `Updated_By` and `Updated_Date`, while Change Set metadata separately includes `Updated_By` and `Updated_At`. The helper checks exact header strings, so both timestamp variants may coexist. This is a compatibility fact to preserve and investigate, not permission to collapse or rename them.
- `Activities_Schedule` uses the legacy predecessor fields while `Schedule_Dependencies` also stores dependency records. The code contains synchronization and rollback logic between these representations; their existence does not prove that either sheet's full legacy header row is known.
- `Approvals` and `Change_Approvals` are different tables with different record identifiers and workflows. Do not conflate their headers.
- The code uses alias/fallback tab resolution for Procurement and Financial Monitoring and has multiple dashboard/report read paths. The canonical tab mapping and every path must be reconciled before schema freeze.
- The scan was targeted to the seven files listed above and representative API ranges. It is not a static whole-repository property inventory, and the listed fields are not asserted to be exhaustive.

### Result

The field-use scan improves the map of which current application paths depend on the 18 tables, and it identifies several compatibility seams that a schema recovery must preserve. **It closes zero of the 18 authoritative header gaps.** No headers were inferred, no manifest status was promoted, no test database was created, and no live data was changed.


## Current-branch artifact inventory and prior-phase specification review (2026-12-06)

A recursive Git tree inspection at the updated PR #108 head (83ba02785d57c7c98465ea9ab825c4c34be80905) returned 123 tracked files and was not truncated. No tracked .xlsx, .xls, .csv, .ods, or .zip file exists in that current branch tree. The schema-oriented tracked artifacts are the draft manifest, this evidence inventory, the fresh-database initialization specification, the Phase 3 migration runbook, and Phase 1/2 acceptance documentation.

The related specifications reinforce the evidence boundary:

- FRESH_DATABASE_INITIALIZATION_SPEC.md explicitly says the manifest is DRAFT_INCOMPLETE, that some Phase 1/2 legacy tabs lack complete ordered base-header declarations, and that headers must be recovered from approved Phase 1/2 schema evidence rather than inferred. It also notes that the existing template-copy function only copies headers from tabs already present in the source spreadsheet and is not a complete schema generator.
- PHASE3_SCHEMA_MIGRATION_RUNBOOK.md documents Phase 3 as an additive migration that expects pre-existing legacy tabs and appends missing columns. It does not establish the original ordered headers for the 18 unresolved tables.
- Phase 1/2 acceptance records describe source/mock testing and explicitly leave isolated Google Sheets staging validation unperformed; they do not supply an authoritative workbook or a complete legacy header export.

This search is bounded to the currently tracked branch tree and the inspected documentation. It does not rule out an authoritative workbook in Google Drive, a local computer, an older external archive, or another repository/branch not represented in this tree. The deleted duplicate ZIP is not treated as a recovery candidate.

### Updated recovery decision

The repository itself does not currently contain a tracked spreadsheet/CSV schema artifact that can close the 18 gaps. The next authoritative evidence would need to come from the user's original Phase 1/2 database template or a verified header-only export from the historical authoritative database. Until then, keep the manifest incomplete and the fresh-database initializer blocked.

## Canonical tab-key and reporting-alias reconciliation (2026-12-06)

A source-wide scan across the seven reviewed Apps Script files compared direct `DB_CONFIG.TABS.*` / local `tabs.*` references against the 45 keys declared in `Database.gs`.

### Findings

- The current source contains fallback property names that are not declared in `DB_CONFIG.TABS`. Most are compatibility fallbacks behind an already-declared canonical key (for example `AUDIT` behind `AUDIT_LOGS`, `PERMISSIONS` behind `ROLE_PERMISSIONS`, `USER_ACCESS` behind `USERS`, and `PROCUREMENT_LOGISTICS` behind `PROCUREMENT`). They are not currently selected when the canonical key is present.
- Phase 18 Escalations and Phase 19 PMO Snapshots use separate helper resolvers and literal fallback names (`Escalations` and `PMO_Snapshots`); those are auxiliary tables, not members of the 18 unresolved legacy-table set.
- The Financial Monitoring resolvers use fallback keys `FINANCIALS` / `FINANCIAL_MONITORING`, neither of which is declared, then fall back to the literal `Financial_Monitoring`. This resolves to the current configured sheet name today but is brittle; the canonical key in `DB_CONFIG.TABS` is `FINANCIAL`.
- **Confirmed functional mismatch corrected:** the Phase 11 Executive Portfolio Dashboard progress resolver previously used undeclared `PROGRESS_LOGS` and the literal fallback `Progress_Logs`. The canonical configured table is `PROGRESS_UPDATES` / `Progress_Updates`, and the dashboard filters the resulting rows by `Project_ID`, sorts by `Log_Date` and `Log_ID`, and reads the persisted progress field. Because `Progress_Logs` is not the configured table, the dashboard could silently receive an empty array when that sheet was absent and report no progress-log count/latest progress despite valid `Progress_Updates` rows.
- Corrected `resolvePhase11TabName_('progress')` to return `tabs.PROGRESS_UPDATES || 'Progress_Updates'`. Added a regression assertion to `tests/pms-portfolio-dashboard.test.js` that locks this resolver to the canonical table and rejects the stale `Progress_Logs` fallback.

### Commits and validation

- Source correction: `54736928457a6c2f7baba834465437492e5c26c9`.
- Regression test: `169b42e6f739766ed40e3b42c39b5ebe78eaeda7`.
- Three repository CI workflows were automatically triggered on the test head; their results are recorded separately in the Phase 4/5 continuation report once complete. This is source/mock CI only; no Apps Script deployment or live spreadsheet test was performed.

### Remaining alias cleanup

The unused fallback keys are not being broadly renamed in this evidence-recovery change. A later controlled cleanup can replace financial fallback references with the declared `FINANCIAL` key and simplify other dead aliases, but only with dedicated regression coverage for the relevant dashboard and export paths. The progress mismatch was fixed now because it was demonstrably selecting a different physical sheet name than the canonical table.


### Completed CI evidence for the tab-resolution corrections

The three push workflows completed successfully on code/test head `d94e1752e9e111440d4d35ff0483d92f3c55adba`:

| Workflow | Run | Result |
|---|---:|---:|
| Project Controls Tests | [#47655795533](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47655795533) | 653 passed, 0 failed |
| Project Health Tests | [#47655795540](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47655795540) | 221 passed, 0 failed |
| PMO Snapshot Insert Integrity Tests | [#47655795546](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47655795546) | 192 passed, 0 failed |

Total: **1,066 passed, 0 failed**. The earlier failed runs on the first test commit were caused by an over-escaped newline delimiter in the newly added test's source-boundary lookup; the test delimiter was corrected, and the subsequent full three-workflow push and pull-request runs passed. The source correction and the financial resolver cleanup are therefore covered by the successful CI head above. These remain Node/mock/static checks, not live Apps Script or Google Sheets runtime validation.


## Progress-record contract cross-check (2026-12-06)

The Phase 11 Executive Portfolio Dashboard was checked against the actual daily-progress write path in `apiSaveProgressLog()`:

- The writer reads/writes `DB_CONFIG.TABS.PROGRESS_UPDATES` and identifies rows by `Log_ID`.
- It persists `Project_ID`, `Main_WBS_ID`, legacy `Sub_WBS_ID`, `Activity_ID`, `Log_Date`, `Quantity_Accomplished`, `Reported_Progress_Pct`, `Submitted_By`, `Submitted_By_Email`, `Approval_Status`, `Approved_By`, and `Notes`.
- The executive dashboard scopes records by `Project_ID`, sorts by `Log_Date` and then `Log_ID`, and reads `Reported_Progress_Pct` first. This aligns with the persisted writer field and avoids relying on physical row order.
- The migration's `Progress_Updates` change is only the additive `Submitted_By_Email` column. It does not establish the original complete ordered header row.

This confirms that the tab-name correction restores the executive dashboard's read path to the same canonical table and identifier/field contract used by the writer. It does not close the legacy base-header evidence gap for `Progress_Updates`.


## Source-first fresh-database decision (2026-12-09)

The project owner has confirmed that the target installation is a fresh start: the current spreadsheet contains only sample data, and no operational records need to be migrated. The current approved Apps Script/WebApp source takes priority; the Google Sheets database must be provisioned to satisfy its current persisted-data contracts.

This decision supersedes the historical-header-recovery requirement above **for fresh initialization**:

- The 18 unresolved legacy base-header layouts are not required to be recovered or copied into the new database.
- Treat existing legacy field references, record writes, validation rules, API contracts, and tests as evidence from which to define the new source-aligned schema.
- Do not infer an undocumented historical layout. Instead, explicitly define and test a new canonical layout that satisfies every current source read/write path.
- Where a current module still depends on ambiguous legacy field aliases or dual representations, reconcile the application source first and establish one canonical field contract. Preserve compatibility only when a current, tested source path requires it.
- The canonical schema must include every required sheet and exact ordered header list, including system/authentication tables and auxiliary sheets. The retired `Sub_WBS` table remains excluded unless a current active source contract proves it is required.
- The manifest remains non-authoritative until this whole-source reconciliation is complete and automated schema tests prove coverage.
- Fresh initialization must create a separate new spreadsheet, seed only required non-transactional configuration, and leave project/business/history tables empty. It must not clear or repurpose the existing spreadsheet.

The next engineering work is a whole-source persisted-field inventory, canonical schema definition, source/schema parity tests, and then a guarded initializer that consumes the manifest. This is a source-driven schema design task, not a request to reconstruct a legacy workbook.
