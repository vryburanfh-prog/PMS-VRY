# Phase 5 — Legacy Schema Evidence Inventory

## Status

**Evidence inventory only — not an authoritative schema manifest.** This document records what the current Phase 4 source proves about the 18 legacy tables whose complete ordered headers remain unresolved. It does not authorize fresh database initialization, migration, or any live spreadsheet mutation.

Repository branch reviewed: `pms-modernization/phase4-integration-workflow`  
Review baseline: PR #108 head `9206679a35d5c3b3c904aefc967503a908c8551f`  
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
