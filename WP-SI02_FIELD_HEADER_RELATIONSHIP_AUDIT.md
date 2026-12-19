# WP-SI02 — WBS & Database Structural Integrity
## Field, Header and Relationship Audit — Baseline and First Findings

**Status:** In Progress — source/sample-workbook audit only  
**Programme:** PMS-VRY Structural Integrity & Project Controls Standardization Programme  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Baseline branch HEAD:** `29fa2cefa6392848b85ebd0a1e298f02276f8889` (2026-12-19 11:17:26 UTC)  
**Baseline main:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Branch comparison:** 1,339 ahead / 0 behind  
**Remote branches:** `main` and the single approved development branch only  
**Open pull requests:** none

## 1. WP-SI02 objective and boundary

WP-SI02 audits WBS relationships, IDs, database headers, fields, data types, required/optional behavior, blank/default semantics, legacy compatibility and every relevant schema consumer. It must classify each in-scope field as Essential, Operational, Derived, Historical, Compatibility, Redundant, Unused or Uncertain.

This document records the first baseline and confirmed source observations. It is not the completed 421-field classification. No field is approved for deletion, renaming, reordering, migration or backfill by being listed as a candidate.

**No schema mutation is authorized.** Preserve physical headers, IDs, records, history, API contracts, the approved Project → Module → Activity → Task hierarchy and valid direct Module → Task compatibility. Any proposed schema change must stop at a separate evidence/impact/migration/rollback proposal and receive explicit user approval.

## 2. Evidence inspected

1. Current branch source: `DatabaseSchema.gs`, `Database.gs`, `Code.gs`, `Security.gs`, `index.html`, `Presentation.html`, and the ten current regression test files.
2. Current `DB_CONFIG.TABS` mapping and code-defined schema manifest.
3. User-provided Library workbook: `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` (556,138 bytes).
4. Current WP-SI01 exit audit, source-tab crosswalk, mutation/recovery crosswalk, source-contract reconciliation, database schema audit and approved programme charter.
5. Current remote branch inventory, branch commit page, branch/main comparison and open-PR search.

The supplied workbook is a reference sample, not proof of the currently bound/live Google Sheet. The inspection recorded structure, non-empty row counts and cell type/format metadata; no row values were reproduced in this audit record.

## 3. Repository and schema baseline

### 3.1 Code-defined manifest

- `DB_CONFIG.TABS`: 25 configured core tabs.
- WBS physical mapping: `MAIN_WBS → Module`, `SUB_WBS → Activity`, `ACTIVITIES → Task`.
- `DatabaseSchema.gs`: schema version 2; 28 tabs; 421 ordered headers.
- Three lazy-created/optional application-owned tabs: `Escalations`, `PMO_Snapshots`, `Client_Presentations`.
- The 25 `DB_CONFIG.TABS` entries are the required core schema; the three ancillary tabs are marked optional in the manifest.
- `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` is explicitly `false`. The internal template builder exists, but the PMO Tools template endpoint remains gated while field/API contracts are reconciled.

The manifest is a header/order baseline, not yet a complete field contract. It does not itself define per-field types, formats, requiredness, defaults, validation, formula expectations, authoritative owner or consumer lineage.

### 3.2 Supplied sample workbook

- 29 visible worksheets.
- 424 nonblank header cells across those worksheets.
- 514 non-empty data rows across the workbook.
- No formula cells, defined names or external links were found.
- Three data-validation rules were present (two on `Projects`, one on `Schedule_Dependencies`).
- No hidden worksheets were found.

Tab coverage:
- All 25 configured core tabs are present.
- `Escalations` and `Client_Presentations` are present.
- `PMO_Snapshots` is absent from the sample; the current code manifest classifies it as optional/lazy-created.
- `Roles` and `Import_Export_History` are present in the sample but are not in the current 28-tab source manifest or `DB_CONFIG.TABS`. WP-SI01 found no confirmed application reader/writer/creation path for them; preserve them as workbook-only/externally uncertain tabs.

The 27 shared tabs have matching per-tab header counts. The total-count difference is explained by the sample's two workbook-only tabs (4 + 12 headers) and its absence of optional `PMO_Snapshots` (13 headers): 421 + 4 + 12 − 13 = 424. Exact ordered-name comparison is recorded in Section 3.3 and passed with zero mismatches.



## 3.3 Exact ordered-header reconciliation and sample type/format findings

The workbook's first-row header arrays were compared in physical order with the current `DatabaseSchema.gs` manifest:

- 27 shared tabs compared, 408 headers total.
- **Zero ordered header-name mismatches** across those shared tabs.
- `PMO_Snapshots` is the only manifest tab absent from the sample and is explicitly optional/lazy-created.
- `Roles` and `Import_Export_History` are the only sample tabs outside the manifest.
- Manifest/sample header arithmetic reconciles: 421 − 13 + 4 + 12 = 424.

This closes the sample-vs-manifest header-label/order comparison for the supplied workbook only. It does not validate the active bound spreadsheet or live headers.

A structural type/format scan of populated sample cells identified:

| Field | Sample observation | Source contract | Disposition |
|---|---|---|---|
| `Projects.WBS_Hierarchy_Depth` | Three populated cells: two are parsed as date-typed values with a date/time number format; one is numeric with General format. | Current server code treats this as a numeric 1–3 configuration and uses numeric threshold checks; blank values are defaulted to 2 by the legacy migration. | Confirmed sample type/format inconsistency. Determine whether this is only cell formatting or a stored-type mismatch. Do not infer live impact or rewrite the sample/live workbook. |
| `System_Settings.Setting_Value` | Populated sample values include both text and boolean types. | Generic key/value store; the schema has no per-key value-type metadata. | Uncertain typed-setting contract. Determine whether heterogeneous values are intentional and document parsing per setting key. |
| `Deliverables.Revision_Number` | Sample values include text and numeric types. | Current Project Controls UI declares this field as text (placeholder `Rev 0`), so mixed values may be intentional revision labels. | Operational text candidate; preserve textual compatibility and do not coerce to numeric without evidence. |

The workbook has no formula cells, hidden worksheets, defined names or external links; three data-validation rules were found (two on `Projects`, one on `Schedule_Dependencies`). These are properties of the supplied sample only.

## 4. First field-level source observations

These are preliminary classifications or candidate classifications, not deletion decisions.

| Field / field group | Preliminary classification | Source evidence / interpretation | Remaining check |
|---|---|---|---|
| Primary IDs (e.g. `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, record IDs) | Essential | Used as record identity in source CRUD, lookups and relationship paths. | Verify uniqueness, blank handling, generation and cross-table constraints table by table. |
| `Project_ID` across project-owned tables | Essential | Used for project scoping, ownership checks, access control and parent association. | Identify which ancillary/snapshot contexts intentionally allow blank project scope. |
| `Projects.Overall_Planned_Progress`, `Projects.Overall_Actual_Progress` | Derived | SI-D02 makes these WBS-derived outputs; Project Register direct writes are rejected. | Confirm all remaining readers and historical/report snapshot semantics. |
| `Task.Target_Quantity`, `Task.Actual_Quantity`, `Task.Unit_Of_Measure` | Operational | Quantity-based progress and task execution inputs. | Confirm numeric bounds, zero/blank behavior and units consistency across forms, API and imports. |
| `Task.Actual_Duration` | Historical / Compatibility; current-use status Uncertain | The Task header contains the field and one sample Task row has a numeric value, but the current Task save builder does not write it and current Task/Gantt consumers calculate duration from dates rather than reading this field. The Module and Activity tables do have separate active Actual_Duration save paths. | Check historical import/export and external readers. Do not clear or remove the populated sample field. |
| `Task.Sub_Sub_WBS_ID` | Historical + Compatibility; current-use status Uncertain | Static literal search found no reference outside `DatabaseSchema.gs` across current application source and regression tests. The Task sample column is blank, but the supplied sample's `Audit_Logs` before/after JSON snapshots retain this property in historical WBS records. | Check dynamic/property-name use, audit-retention requirements, import/export and external consumers. It is not an Unused/deletion candidate while historical audit snapshots retain it. |
| `Projects.WBS_Hierarchy_Depth` | Compatibility / Uncertain semantics | Project creation clamps the value to 1–3; legacy migration defaults blanks to 2; Module and Activity creation use threshold checks. However, `apiSaveProjectWbsDepth` is retained as a backward-compatible endpoint that always reports fixed depth 2, the active dashboard is documented as fixed two-tier, and the current UI has no depth control. | Reconcile the legacy field with the approved Project→Module→Activity→Task model and direct Module→Task path. The current 1–3 range and fixed-depth endpoint do not form one clear contract. No behavior change in this audit. |
| `Module.Parent_WBS_ID`, `Activity.Parent_WBS_ID` | Compatibility / Derived candidate | Current save builders set Module parent blank and Activity parent from `Parent_Main_WBS_ID`; the explicit relationship field remains `Activity.Parent_Main_WBS_ID`. | Trace all consumers and any external generic WBS integrations before final classification. |
| `Schedule_Dependencies` relation fields | Essential | SI-D05 makes this table authoritative for Task predecessor relations; Task predecessor columns are compatibility mirrors. | Confirm all edge cardinality, ID, project-scope and active/archive constraints. |
| `Task.Predecessor_ID`, `Task.Dependency_Type`, `Task.Lag_Or_Lead_Days` | Compatibility | Explicitly retained as a legacy mirror of canonical `Schedule_Dependencies`. | Verify mirror update/repair behavior and remaining external readers. |
| `Activity.Predecessor_Activity`, `Activity.Dependency_Type`, `Activity.Lag_Or_Lead` | Uncertain / Operational candidate | These fields remain in the Activity header; Gantt source still reads `Predecessor_Activity` for Activity display. | Determine whether they represent a separate Activity schedule relation, a legacy model or a stale UI projection. Do not merge with Task dependency semantics by assumption. |
| `Users.Assigned_Project_IDs` | Compatibility | Database migration backfills normalized `Project_Assignments` only when a user has no active normalized assignment. | Confirm all current fallback readers and define eventual deprecation only through a separate proposal. |
| `Project_Assignments.Project_Role` / `Assigned_Role`; `Is_Active` / `Assignment_Status`; `Assigned_At` / `Assignment_Date` | Compatibility / Uncertain | Current code writes and backfills both representations; readers combine status and active flags. | Establish canonical precedence, lifecycle differences and all manual/external consumers before any redundancy conclusion. |
| Weekly Report canonical and historical narrative columns | Operational + Compatibility + Historical | SI-D04 writes canonical fields and reads approved historical aliases through normalization; historical rows are not rewritten. | Complete per-field alias mapping and identify any legacy columns without an approved alias/consumer. |
| `Project_Baselines.Snapshot_JSON`, `Progress_Updates`, `Audit_Logs`, `PMO_Snapshots` | Historical | Preserve baseline snapshots, submitted evidence, audit history and captured PMO metrics as records distinct from current state. | Confirm immutability/update paths and retention semantics. |



### WBS field semantics requiring explicit resolution

- The physical `Activity` sheet is the `SUB_WBS` table and its `Task_Name` / `Task_Description` fields currently represent an Activity label/description. The physical `Task` sheet is the `ACTIVITIES` table and uses `Activity_ID` as the Task record key and `Activity_Name` as the Task label. Preserve these mappings; do not rename physical tabs/columns based on their legacy labels.
- `Projects.WBS_Hierarchy_Depth` has no active UI control. The project-create path clamps a supplied value to 1–3; Module/Activity save paths perform different threshold checks; the retained `apiSaveProjectWbsDepth` endpoint always reports fixed depth 2. The dashboard is explicitly fixed to a two-tier WBS (Module and Activity) with Task execution records. This is a legacy/compatibility contract requiring a decision, not a safe schema cleanup.
- `Task.Actual_Duration` is present in the Task header and one sample row, but the current Task save object does not populate it. Current Task schedule variance and Gantt dates use baseline/forecast/actual dates. Module and Activity have separate active Actual_Duration save paths. Keep the Task field pending historical/external consumer review.

## 5. Initial relationship map

| Child table / record | Observed parent or relation | Current source contract | Audit question |
|---|---|---|---|
| `Module` | `Project_ID → Projects.Project_ID` | Main WBS row belongs to a Project. | Verify requiredness and archived-parent behavior. |
| `Activity` | `Project_ID → Projects.Project_ID`; `Parent_Main_WBS_ID → Module.Main_WBS_ID` | Activity belongs to a Project and one Module. | Verify cross-project mismatch and parent archive handling. |
| `Task` | `Project_ID → Projects.Project_ID`; `Main_WBS_ID → Module.Main_WBS_ID`; optional `Sub_WBS_ID → Activity.Sub_WBS_ID` | Valid nested Module→Activity→Task or direct Module→Task when Sub_WBS_ID is blank. SI-D11 shared validator rejects nonblank invalid/archived/cross-project/mismatched Activity links as orphans. | Confirm blank-vs-missing semantics, duplicate IDs and whether all CRUD/import/restore paths enforce the same rule. |
| `Schedule_Dependencies` | `Project_ID → Projects`; `Predecessor_ID` and `Successor_ID → Task.Activity_ID` | Canonical active Task dependency relation; cycles and invalid/multiple relations are diagnosed. | Confirm whether one active predecessor per successor is a business limit or only current UI limitation. |
| `Progress_Updates` | `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID` | Evidence record targets an execution item; review and application are separate. | Establish which target combinations are valid for Activity-leaf vs Task-bearing execution and how historical orphan logs are handled. |
| `Project_Baselines` | `Project_ID` | Immutable revision snapshot of WBS and dependency state. | Confirm revision uniqueness, approval requirements and snapshot version compatibility. |
| Project Controls registries | `Project_ID` plus optional Module/Activity references | Milestones, Deliverables, Approvals, Permits, Risks, Issues, Repository and Procurement records may link to WBS scope. | Field-by-field determine whether each WBS reference is optional, paired, validated and allowed to target archived records. |
| `Financial_Monitoring`, `Weekly_Reports`, `Team_Workload` | `Project_ID` plus module-specific scope fields | Project-scoped financial/reporting/workload records; committed-cost aggregation is Financial-only. | Confirm all optional WBS links, user/employee identity references and snapshot/report semantics. |
| `Project_Assignments` | `User_ID` / `User_Email` and `Project_ID` | Normalized assignment table; legacy user assignment list is compatibility input. | Define identity precedence, duplicate active assignments and role/status synchronization. |
| `Auth_Credentials`, `Auth_Sessions` | `User_ID` | Credentials and sessions reference Users. | Confirm orphan cleanup, session revocation and credential lifecycle without exposing secrets. |
| `Escalations`, `Client_Presentations`, `PMO_Snapshots` | Project-scoped or explicit portfolio scope | Lazy-created ancillary application tables. | Confirm optional-tab creation, blank Project_ID semantics and retention rules. |

This is a source-observed relationship map, not a declaration that every field is required or that live records satisfy the links.

## 6. Static reference scan and historical evidence

A literal field-name scan across the current application source and regression tests (Code.gs, Database.gs, Security.gs, index.html, Presentation.html and ten test files), excluding the schema declaration itself, found one manifest field with no literal source/test reference: `Task.Sub_Sub_WBS_ID`.

The sample workbook's `Audit_Logs` historical before/after JSON snapshots nevertheless retain `Sub_Sub_WBS_ID` in prior WBS record images. This is direct evidence of historical/audit compatibility, even though no current literal source consumer was found. The field must remain classified **Historical + Compatibility; current-use status Uncertain**. It is not an approved Unused or Redundant field.

This scan cannot detect every dynamic property access, generic serialization, external spreadsheet formula, Apps Script property lookup, manual user, or third-party integration.

## 7. WP-SI02 work sequence

1. **Header fidelity — complete for supplied sample:** exact ordered-name comparison passed for all 27 shared tabs. Retain the result as a reference-only baseline; re-check only if the source manifest or sample workbook changes.
2. **Field contract inventory:** all 421 manifest fields with table, physical position, data type/format, requiredness, blank/default behavior, authoritative owner, writer(s), reader(s), validation, calculation role, API/UI/report/export consumers, classification, compatibility/history implications and evidence.
3. **WBS identity/relationship audit:** Module, Activity and Task IDs, parent fields, direct Module→Task compatibility, archive handling, duplicates, cross-project references, Progress_Updates targets and Schedule_Dependencies edges.
4. **Cross-table relationship audit:** Users/Assignments/Auth, Project Controls registries, Weekly Reports, Procurement/Financial, Baselines, snapshots and ancillary tables.
5. **Candidate disposition:** prove or reject each suspected duplicate, compatibility alias, derived field, unused field and uncertain field. Keep every unresolved item; do not infer deletion permission.
6. **Schema proposal gate:** if an additive or corrective schema change is necessary, prepare a separate proposal with exact evidence, all consumers, compatibility impact, migration/validation/backup/rollback and zero-cost test plan. Stop for explicit approval.
7. **WP-SI02 exit:** publish the complete inventory, relationship rules, findings and regression plan. No schema mutation is part of this package's audit scope.

## 8. Validation and non-claims

- Source-level static inspection only; no Apps Script runtime or browser execution.
- No active bound spreadsheet or live Google Sheets access.
- No row values, IDs, credentials or sensitive sample data are reproduced in this report.
- No headers, rows, formulas, validations, IDs or historical records were changed.
- No migration, template generation, import, Start Fresh, deployment, merge, paid service or destructive test was performed.
- Exact ordered-header comparison against the supplied sample is complete (27 shared tabs, 408 headers, zero mismatches). Full field contracts and relationship edge-case coverage remain in progress.

## 9. Next concrete action

The exact ordered-header comparison is complete for the supplied sample. Start the 421-field inventory with the WBS core tables (`Projects`, `Module`, `Activity`, `Task`, `Schedule_Dependencies`, `Progress_Updates`, `Project_Baselines`). Keep every ambiguous field classified as Uncertain until its source and compatibility evidence is complete.

## 10. WBS core field-contract inventory checkpoint — 2026-12-19

A first source-backed field-contract inventory has been recorded for the seven core WBS/progress tables:

| Inventory document | Tables | Fields |
|---|---|---:|
| `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md` | Projects, Module | 54 |
| `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md` | Activity, Task | 62 |
| `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md` | Schedule_Dependencies, Progress_Updates, Project_Baselines | 33 |
| **Total** | **7 of 28 manifest tabs** | **149 of 421 fields** |

This is an initial source-backed classification, not final acceptance. Remaining cross-consumer, import/export/restore, historical/external, data-type and relationship checks are explicitly listed in each inventory.

Additional findings:
- Task `Is_Archived` is omitted from the current Task create record and blank is treated as active by current filters; all sample Task cells are blank. This is a de facto lifecycle default requiring confirmation, not a reason to normalize records.
- Task `Actual_Duration` has one populated sample cell but is not written by the current Task save builder and no current Task/Gantt reader was identified; preserve as Historical/Compatibility/Uncertain.
- Task `Sub_Sub_WBS_ID` is retained in historical Audit_Logs before/after JSON; preserve as Historical/Compatibility/Uncertain.
- `Projects.WBS_Hierarchy_Depth` is a legacy/compatibility field with inconsistent fixed-depth semantics and a sample date-format/type anomaly.
- `Schedule_Dependencies.Is_Active` blank is treated as active for legacy rows; new relations write TRUE and deactivation writes FALSE.
- Project Baseline Snapshot_JSON captures all project WBS rows (including archived rows) but only active dependency rows; it currently has no explicit schema-version marker.

**Next:** extend the field-contract inventory to the remaining 21 manifest tabs / 272 fields, starting with Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions, then the Project Controls, Weekly Reports, Procurement/Financial, and ancillary tabs. Keep every unresolved field Uncertain. WP-SI02 remains In Progress.

## 11. User, assignment, authentication and permission inventory checkpoint — 2026-12-19

A first source-backed field-contract inventory is now documented for five additional tabs:

- `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md`: Users (10), Project_Assignments (12), Auth_Credentials (10), Auth_Sessions (9), Role_Permissions (10) — 51 fields.

Combined inventory coverage is now **12 of 28 manifest tabs / 200 of 421 fields**. Remaining scope is 16 tabs / 221 fields.

Key source observations:
- `Users.Assigned_Project_IDs` is legacy compatibility input; normalized current assignment scope is read from Project_Assignments.
- Project_Assignments writes paired role, lifecycle and timestamp fields; the current source does not declare one canonical field in each pair. Assignment_Status and Is_Active both participate in active-state checks; blank values are legacy-active.
- `Role_ID` and `Department_Or_Team` are API compatibility aliases, not physical Users headers.
- Auth_Credentials and Auth_Sessions contain secret verifier material. The inventory does not reproduce secret values. Session storage keeps Token_Hash, not the raw bearer token.
- Role_Permissions is capped by server role ceilings; Task is the canonical module key; Client_Presentation_Export remains default-deny unless explicitly granted.
- User deletion is a multi-table destructive path; it was inspected as source only and was not executed.

**Next:** continue with the remaining Project Controls, reporting, finance/procurement and ancillary tables (16 tabs / 221 fields). WP-SI02 remains In Progress; no live account/role/authentication or workbook operation is authorized.

## 12. Project Controls and Team Workload inventory checkpoint — 2026-12-19

The first source-backed field-contract inventory is now documented for eight more tabs / 114 fields:
- `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md`: Milestones (12), Deliverables (14), Permits (17), Risks (16), Issues (15), Repository_Links (10), Approvals (15), Team_Workload (15).

Combined first-pass inventory coverage: **20 of 28 manifest tabs / 314 of 421 fields**. Remaining: 8 tabs / 107 fields — Weekly_Reports, Procurement_Logistics, Financial_Monitoring, System_Settings, Audit_Logs, Escalations, Client_Presentations and PMO_Snapshots.

Confirmed source-level integrity findings for separate remediation consideration:
1. The generic Project Controls save API does not use its configured WBS reference columns to validate Main_WBS_ID/Sub_WBS_ID/Related_* references. UI select options do not protect direct API calls.
2. The generic Project Controls save API does not enforce UI-required fields, enum values, date formats or numeric ranges; only Risk_Rating computation and Repository_URL prefix normalization are server-special-cased.
3. Invalid/blank Risk Probability and Impact_Level currently fall back to 3 during rating computation.
4. Team_Workload save does not validate optional Main_WBS_ID/Sub_WBS_ID against active same-Project parent chains.
5. Team_Workload allocation is clamped only at zero; per-row values above 100 are accepted, with aggregate over-allocation surfaced as a warning.
6. Project Controls and Team_Workload deletion physically removes rows after attempting an Audit_Logs before-image; retention/restore behavior remains to be reviewed.

These are audit findings, not approved code changes. No fix was implemented. Continue the remaining 8 tabs before prioritizing remediation.

## 13. Complete first-pass field inventory — 2026-12-19

The six field-contract inventories now cover **all 28 of 28 schema-v2 manifest tabs / 421 of 421 fields**. Consolidated coverage and cross-table findings are recorded in `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md`.

| Inventory | Tabs | Fields |
|---|---:|---:|
| Projects + Module | 2 | 54 |
| Activity + Task | 2 | 62 |
| Schedule_Dependencies + Progress_Updates + Project_Baselines | 3 | 33 |
| Users + Project_Assignments + Auth_Credentials + Auth_Sessions + Role_Permissions | 5 | 51 |
| Milestones + Deliverables + Permits + Risks + Issues + Repository_Links + Approvals + Team_Workload | 8 | 114 |
| Weekly_Reports + Procurement_Logistics + Financial_Monitoring + System_Settings + Audit_Logs + Escalations + Client_Presentations + PMO_Snapshots | 8 | 107 |
| **Total** | **28** | **421** |

### Sample header reconciliation

The supplied sample workbook's 27 shared tabs / 408 headers match the schema-v2 manifest by exact ordered header name, with zero mismatches. Optional PMO_Snapshots is absent; Roles and Import_Export_History remain workbook-only / externally uncertain. Sample-only format anomalies and legacy evidence are preserved in Sections 3 and the dedicated contracts.

### Cross-table findings carried into the next audit

- WBS hierarchy and direct Module→Task exception; Task blank Is_Archived legacy-active behavior.
- Schedule_Dependencies canonical relation and Task compatibility mirrors; Activity predecessor metadata remains unresolved.
- Progress_Updates evidence/application separation and three supported target combinations.
- Immutable baseline snapshots, archived WBS inclusion and active dependency inclusion.
- Project_Assignments current scope vs Users.Assigned_Project_IDs legacy compatibility and unresolved paired fields.
- Project Controls generic API validation gaps; Risk Probability/Impact fallback to 3.
- Team_Workload unvalidated optional WBS references and per-row allocation >100 acceptance.
- Weekly Report canonical/legacy aliases and snapshot validation.
- SI-D01 Procurement/Financial no-guessing mapping and fail-closed compatibility.
- Audit_Logs sensitive-field redaction, Escalations/Snapshot audit identity and optional-tab header reconciliation.
- Client Presentation rawMetrics/presenter-note exposure and blank-Status publication fail-open behavior.
- PMO snapshot portfolio-scope assignment filtering.
- Compatibility/uncertain fields: WBS_Hierarchy_Depth, Task.Actual_Duration, Task.Sub_Sub_WBS_ID, assignment aliases/pairs, heterogeneous Setting_Value and workbook-only/external tabs.

These remain source findings, not approved remediation changes.

### Next bounded action

Complete the cross-consumer writer/reader trace for all 421 fields, prioritizing dynamic registry configuration, import/export/backup/restore, JSON snapshots, Weekly Reports, public Client Presentation, PMO Snapshot/Digest, and external/manual workbook use. Then produce the full relationship matrix and an evidence-backed remediation decision package. Preserve uncertainty where no source evidence exists. No source/schema mutation is authorized by WP-SI02 inventory completion alone.

**WP-SI02 remains In Progress.** No live Sheet/runtime/browser/identity/import/restore/public-token test, migration, deployment, merge, paid service or destructive operation occurred.

## 14. Cross-consumer audit — first focused pass (2026-12-19)

The first focused consumer trace covered generic Project Controls, Team_Workload, Client Presentations and PMO Snapshots. Detailed evidence is recorded in the dedicated contracts and consolidated coverage matrix.

### Project Controls / Team_Workload

- Registry WBS relationship metadata is not enforced by the generic server save API.
- Generic registry save copies caller payload fields without a server-owned field allowlist; UI fields are not an API boundary.
- Save paths perform existing-record lookup/ownership checks before permission authorization; delete paths authorize before lookup.
- Generic create/update/delete lack the Phase 10-style mutation lock/compensation path; physical delete precedes audit write.
- Server requiredness/enums/date/numeric/status validation is incomplete; Risk Probability/Impact defaults invalid values to 3.
- Team_Workload does not validate WBS parent chains or allocation finite/integer/upper bounds/date order/status enum.
- Registry/workload renderers interpolate data into HTML without consistent encoding; Repository URL is inserted into href without a URL protocol allowlist at the rendering sink.
- No dedicated Project Controls or Team_Workload CRUD regression suite exists in the current test inventory.

These are source-level findings, not a runtime incident or an approved change. Do not alter behavior within the audit phase.

### Corrected Client Presentation / PMO Snapshot findings

Fresh source and test inspection supersedes the earlier preliminary claims:
- Client Presentation sanitizer recursively removes rawMetrics and speaker/presenter notes at generation and public-read boundaries; blank/non-PUBLISHED states are rejected; current Presentation.html has no notes UI.
- PMO Snapshot scope filter restricts PORTFOLIO/blank snapshots to global viewers and project snapshots to visible assigned projects.
- Snapshot/Escalation audit entries use their own row IDs.

Regression evidence: `tests/client_presentation_public_sanitization.test.js` and `tests/pmo_snapshot_scope.test.js`. Remaining concerns are existing ancillary-header reconciliation, Client Presentation generation audit gap/second-resolution Deck_ID, and Snapshot append/audit partial-failure handling. See `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md`.

### Next bounded audit action

Continue the cross-consumer trace with import/export/backup/restore and JSON snapshot paths, then weekly report/report-builder/export and digest/snapshot readers. Reconcile each physical field with every writer/reader and preserve unknown external/manual uses as Uncertain. No schema/API/source remediation is authorized by this audit.

## 15. Import / export / backup / restore cross-consumer audit — 2026-12-19

Detailed source evidence is in `WP-SI02_IMPORT_EXPORT_BACKUP_RESTORE_AUDIT.md`.

### Confirmed

- Import covers only the 25 configured core tabs; the three optional ancillary tabs and workbook-only Roles / Import_Export_History are excluded and left untouched.
- Preflight is read-only and checks exact ordered headers, duplicate primary IDs, formulas, selected FK/parent references, dependency cycles and selected Progress_Updates references.
- It is not a complete field-contract validator. Requiredness, enums, numeric/date rules, assignment pair precedence, Risk defaults, workload bounds, full Progress_Updates target tuple and Phase 10 identity/alias diagnostics are not comprehensively enforced.
- Import creates a full backup before sequential table writes and journals each table. Post-mutation failures return an uncertain state and DO NOT RETRY instruction; there is no automatic restore and the operation is non-atomic.
- Backup copy is full-spreadsheet but does not take the script lock. The import route is not a complete restore for optional ancillary/workbook-only tabs.
- Start Fresh clears a fixed 19-tab list, preserving user/auth/permission/settings/audit tables but leaving optional ancillary and workbook-only tabs untouched. It has no per-table journal or partial-failure recovery path; mid-clear failure can leave partial state without a structured uncertain response or partial-failure audit.
- Scoped CSV export has formula-cell escaping. Phase 10 reconciliation export contains metadata only. `safePhase12Rows_` converts read errors into empty arrays; unknown export keys fall through to Projects export.

### Regression evidence

On source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: WP-SI01 Consolidated Source Regression #11 / run `50484237314` passed 223/223; Composite Permission Regression #63 / run `50484237325` passed 16/16. These are source/mock tests only.

### Next action

Continue the remaining report/Weekly Report, PMO Digest/Snapshot and JSON snapshot consumers, then complete the relationship matrix and remediation decision package. No import, restore, Start Fresh, backup, live Sheet or production operation was performed.

## 16. Weekly Report / Digest / Snapshot consumer audit — 2026-12-19

Detailed evidence is in `WP-SI02_WEEKLY_REPORT_DIGEST_SNAPSHOT_CONSUMER_AUDIT.md`.

- Weekly Report canonical-first alias normalization is implemented for the primary reader and Project Overview; canonical-only writes preserve historical alias columns. The generic module-report export returns raw Weekly_Reports rows and does not apply the adapter.
- Weekly Report percentage validation is UI-only; save does not enforce finite 0–100 values. Save looks up existing rows before permission checks; delete removes before audit. Generic mutation recovery is absent.
- Progress & Weekly Reports endpoint returns Module/Activity/Task lookup rows under Progress.view without an explicit WBS_Schedule.view check; confirm intended source permission policy.
- Unified Digest builder composes source APIs that perform permission checks. Direct email dispatch accepts caller-supplied digest text and does not revalidate source-module permissions; email is sent before audit write.
- Trigger configuration can persist enabled state before trigger creation; valid hour 0 is normalized to 8; scheduled trigger send does not create the SEND_PMO_DIGEST audit event expected by history.
- PMO Snapshot and Escalation scope/own-row audit controls are verified, but their lazy-sheet helpers do not validate existing ordered headers; read failures are silently converted to empty arrays; append/update can precede audit failure without recovery. Snapshot capture has no idempotency guard.
- Existing tests cover Weekly Report aliases, snapshot scope and digest builder permission propagation, but not the identified direct dispatch, trigger, Weekly Report recovery/export parity or snapshot/escalation header/recovery gaps.

No source changes or live operations were made. Next WP-SI02 gate is full relationship matrix and a consolidated evidence-backed remediation decision package after remaining consumer trace.

## 17. Complete first-pass 28-table relationship matrix — 2026-12-19

Created `WP-SI02_RELATIONSHIP_MATRIX.md`, covering all 28 schema-v2 tabs / 421 fields at first-pass source-observed level. It records each table's identity, parent/reference fields, semantics, current source enforcement, import/export/report/snapshot parity and unresolved compatibility risks.

Key cross-table rules:
- Core WBS: Project → Module → Activity → Task, with valid direct Module→Task when Task.Sub_WBS_ID is blank.
- Schedule_Dependencies is the canonical Task predecessor relation; Task predecessor columns are mirrors. Activity predecessor fields remain separate/Uncertain.
- Progress_Updates must use one of three exact target combinations; import preflight does not fully prove the tuple/execution mode.
- Project_Assignments is normalized user/project membership; Users.Assigned_Project_IDs is legacy fallback. Paired assignment fields still lack final precedence.
- Project Controls/Team_Workload WBS references are not fully enforced by generic save APIs.
- Procurement/Financial retain SI-D01 no-guessing physical identity and alias rules.
- Baselines, Client_Presentations, Audit_Logs and PMO_Snapshots contain embedded/polymorphic historical references rather than normalized FKs.
- Workbook-only Roles and Import_Export_History remain outside the application manifest and externally uncertain.

The matrix is first-pass, not final closure: remaining writer/reader traces, external/manual consumers, import/restore parity and the consolidated remediation decision package remain open. No code/schema changes were made.

## 18. Portfolio / report / Schedule Risk consumer audit — 2026-12-19

Created `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

### Confirmed alignment

Project Overview and Portfolio use actual schema-v2 field names and source-module permission checks. Project Overview and Gantt use the shared WBS parent/progress projection; Weekly Report aliases are normalized in Project Overview. Report HTML values are escaped.

### New high-priority mapping finding

`apiGetScheduleRiskData` searches date/status property names that do not match the current 421-field schema for Activity, Milestones, Deliverables and Permits. It also reads Activity (physical Sub_WBS) but does not read the Task table. Under current schema headers, the function can miss populated baseline/forecast dates and Task-level deadlines, yielding false zero overdue/due-soon counts.

`apiGetAlertThresholdsData` checks `Delivery_Status` for open procurement while the physical contract retains distinct `Manufacturing_Status` and `Logistics_Status`; neither is approved as a Delivery_Status alias. Logistics-delay checks still use Logistics_Status. Do not collapse the fields without a semantic decision.

### Silent empty-read behavior

Phase 11/14/15/18/19/12 safe readers convert source/schema exceptions to empty arrays. Aggregate APIs may return success with zero alerts/risks/escalations/snapshots or empty exports instead of reporting source unavailable. Direct Project Overview/Portfolio/Gantt/module-report paths generally propagate read failures, so behavior is inconsistent.

### Test coverage

No dedicated Schedule Risk field-mapping/Task-inclusion test or safe-reader unavailable-vs-empty test exists. Existing CI at source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: 223/223 consolidated and 16/16 composite permission; these suites do not cover the new gaps.

No source changes or live operations were performed. Next WP-SI02 step: consolidate all findings into a defect-to-field-to-consumer register and draft decisions; do not implement before approval.

## 19. Consolidated defect-to-field-to-consumer register — 2026-12-19

Created `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`, consolidating 20 provisional source findings, affected fields/tables, consumer endpoints, priority, proposed response and explicit decision boundaries.

Priority findings include: Schedule Risk date/status mapping and missing Task source; silent read-error-to-empty aggregate readers; Project Controls field allowlist/WBS validation and HTML output sinks; digest dispatch bypass; Start Fresh partial-failure recovery; import/restore scope; Progress-to-WBS permission; Weekly Report export/validation parity; Procurement status semantics; ancillary snapshot/audit recovery; audit redaction and compatibility field precedence.

Controls verified and superseded preliminary findings are separately recorded. WP-SI02 remains In Progress; no remediation was implemented or implicitly approved.

## 20. Approved D01–D16 remediation pass 01 — 2026-12-19

User approved the complete remediation decision package. Source implementation and test coverage are recorded in `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`.

Implemented: Schedule Risk schema mapping and Task coverage; strict aggregate source availability; Project Controls allowlist/validation/WBS checks; Workload validation; Progress WBS permission; Weekly Report API/export parity; server-generated Digest and recoverable trigger config; ancillary header validation/compensation/idempotency; import field semantics and Start Fresh journaling; audit redaction; canonical Assignment_Status; Client Presentation generation audit/UUID; HTML escaping and URL allowlisting.

Correction to D01: schema-v2 Activity contains Baseline_Finish_Date and Actual_Finish_Date only; it does not contain Forecast_Finish_Date. Task contains Forecast_Finish_Date, Baseline_Finish_Date and Actual_Finish_Date. The source reader and package have been corrected accordingly.

WP-SI02 regression passed at `832a2a4b9d10326e5004cf96bde1a377434b133b`. Full cross-suite rerun remains required after updating old test mocks. D10 remains partial because no automated full 28-tab restore endpoint exists; SI02-F20 remains deferred/outside approved D01–D16.

