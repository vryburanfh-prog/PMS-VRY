# WP-SI01 Source-to-Sheet Field Contract Reconciliation

**Review date:** 2026-12-19  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Review type:** Static source inspection only. No Apps Script execution, browser test, or live Google Sheets inspection.

## Purpose and interpretation

This document records a field-level comparison between the code-defined manifest in `DatabaseSchema.gs` and the record objects constructed by the corresponding server APIs in `Code.gs`. The manifest is a provisional header inventory, not an approved operational schema. The supplied workbook is reference evidence only; it does not establish the live spreadsheet's actual headers.

The generic persistence helpers in `Database.gs` serialize record objects against the physical first-row headers. An object property without an exact matching header is omitted on insert/update. ID lookups and updates require the requested ID column to exist.

## Verified record-builder parity

| Physical tab | API record builder | Builder fields | Manifest headers | Builder keys absent from manifest |
|---|---|---:|---:|---|
| `Module` | `apiSaveMainWbsLocked_` | 22 | 27 | None |
| `Activity` | `apiSaveSubWbsLocked_` | 26 | 31 | None |
| `Task` | `apiSaveActivityLocked_` | 28 | 31 | None |
| `Progress_Updates` | `apiSaveProgressLogLocked_` | 13 | 13 | None |
| `Project_Baselines` | `apiCreateProjectBaselineLocked_` | 8 | 8 | None |
| `Team_Workload` | `apiSaveTeamWorkloadAssignment` | 15 | 15 | None |
| `Weekly_Reports` | `apiSaveWeeklyReport` | 25 | 25 | `Management_Support_Needed` |
| `Procurement_Logistics` | `apiSaveProcurementItem` | 12 | 17 | 7 fields (below) |
| `Financial_Monitoring` | `apiSaveFinancialItem` | 10 | 12 | 8 fields (below) |

This comparison checks literal record-object keys, not every dynamic payload property, report projection, import alias, or downstream consumer. The Project Controls registries use a generic pass-through API and require a separate per-form field audit.

## Confirmed cross-layer discrepancies

### Weekly Reports — one mismatched field

The server builder and UI use `Management_Support_Needed`, while the workbook-derived manifest has `Management_Support_Required`. The server record builder includes the former and not the latter. With the workbook header layout, the API field is not persisted by the generic row serializer. The UI also reads/writes `Management_Support_Needed`.

**Disposition:** preserve both names in the evidence record; do not rename the workbook column or introduce an alias until the intended semantic mapping and historical data impact are established.

### Procurement — seven Phase 10 fields absent from workbook contract

API/UI record fields absent from the workbook-derived `Procurement_Logistics` header list:
- `Main_WBS_ID`
- `PO_Or_Reference`
- `Vendor_Or_Carrier`
- `Quantity`
- `Unit_Cost`
- `Total_Cost`
- `Delivery_Status`

The workbook retains distinct supplier/PO/quantity-stage/manufacturing/logistics fields, including `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, and `Logistics_Status`. Portfolio summary code still consumes workbook-style `Logistics_Status`, while Phase 10 uses `Delivery_Status`.

### Financial Monitoring — eight Phase 10 fields absent from workbook contract

API/UI record fields absent from the workbook-derived `Financial_Monitoring` header list:
- `Financial_ID`
- `Main_WBS_ID`
- `Cost_Category`
- `Line_Item_Description`
- `Budget_Amount`
- `Committed_Amount`
- `Actual_Spend`
- `Financial_Status`

The workbook has `Financial_Record_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, and `Payment_Status`. Older portfolio summary consumers still read workbook-style budget and expenditure fields. This is a competing contract, not a simple column-order difference.

**Conditional persistence consequence:** if a live sheet has the workbook header layout, Phase 10 financial create can generate a `Financial_ID` that the row serializer does not persist. Later lookup/update/delete by `Financial_ID` will fail because the ID column is absent. Procurement's shared `Procurement_ID` can persist, but the seven missing fields will be omitted.

### Users — compatibility aliases are present in the builder but absent from the manifest

The `apiCreateUser` record object contains 11 keys; `Department_Or_Team` and `Role_ID` are absent from the 10-header workbook-derived Users manifest. These keys are passed to the generic insert helper and therefore are not persisted against that header layout. Their purpose and response compatibility must be traced before changing either contract.

## Verified areas with exact record-key parity

The reviewed Module, Activity, Task, Progress Log, Project Baseline, and Team Workload record builders have no literal record-object keys missing from their corresponding manifest headers. This is positive static parity evidence only; it does not validate types, requiredness, formulas, enumerations, relationships, or live data.

## Additional known enum / operational discrepancies

- Workbook validation and archive API support `Project_Status = Archived`, while the Project Register dropdown omits `Archived`; `Is_Archived` is also maintained. No enum or archive behavior changed.
- Template creation remains blocked by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`.
- The import path still covers configured tabs only; ancillary-table inclusion and failure recovery remain separate unresolved concerns.
- The WBS Leaf regression's Task authorization failure is tracked independently from schema regression.

## Required next audit steps

1. Complete per-form and per-consumer field mapping for all six Project Controls registries: Milestones, Deliverables, Permits, Risks, Issues, Repository, and Approvals.
2. Trace Users create/update/read/list/authentication consumers for `Role_ID` and `Department_Or_Team`.
3. Trace all weekly-report summary, export, and historical readers for both management-support names.
4. Complete field mapping for Projects, System_Settings, Role_Permissions, Project_Assignments, Audit_Logs, Dependencies, and ancillary tabs.
5. Trace every legacy Procurement and Financial reader, writer, roll-up, export, and migration path.
6. Produce an explicit canonical contract proposal and backward-compatibility mapping. Do not edit headers, append aliases, migrate live data, or unblock template generation without evidence and the required approval boundary.

## Safety and verification status

No source record builder or physical schema was changed during this audit step. No live Google Sheet was inspected or mutated. No template was created. All live-runtime implications remain **Not Tested / Pending User Acceptance**.


## Further UI/API/header reconciliation — Project Controls and Weekly Reports

### Seven Project Controls registries — UI/header parity confirmed

A direct comparison of the actual `REGISTRY_SCHEMAS` in `index.html`, the `CONTROLS_REGISTRY_CONFIG` server routing, and the code-defined manifest corrects an earlier incomplete audit assumption: there are **seven** generic registries, not six.

| Registry | Physical tab | UI form fields | UI display columns | Manifest parity |
|---|---|---:|---:|---|
| Milestones | `Milestones` | 10 | 8 | Exact |
| Deliverables | `Deliverables` | 12 | 8 | Exact |
| Permits | `Permits` | 15 | 7 | Exact |
| Risks | `Risks` | 13 | 8 | Exact |
| Issues | `Issues` | 13 | 7 | Exact |
| Repository | `Repository_Links` | 8 | 7 | Exact |
| Approvals | `Approvals` | 13 | 7 | Exact |

Every field used by these seven UI forms and every configured display-column key exists in the corresponding manifest headers. The server registry configuration maps each registry to the matching physical tab and its ID column. The generic save API copies the submitted form payload, then sets the configured ID and `Project_ID`; the delete path uses the configured ID column and project ownership check.

The manifest contains additional retained fields not exposed by the current forms (for example historical, operational, or future-consumer fields). Their lack of presence in the Add/Edit form is not evidence that they are safe to remove. No changes are proposed to these seven registry contracts from this comparison.

### Projects — create record parity confirmed

The `apiCreateProject()` Project record contains 27 keys, matching all 27 `Projects` manifest headers. Its initial creator assignment contains 12 keys, matching all 12 `Project_Assignments` manifest headers. This confirms literal record-object/header parity for these create paths only; it does not validate every update, assignment-sync, archive, or import path.

### Users — two response/compatibility aliases are not persisted

The canonical Users manifest has 10 fields. `apiCreateUser()` constructs 11 properties, with two extra aliases:
- `Department_Or_Team` duplicates the canonical `Department` value.
- `Role_ID` duplicates the canonical `Role_Name` value.

The generic persistence helper does not write those two extra keys because there are no corresponding Users headers. `apiGetBootstrapData()` nevertheless includes both aliases in its response shape, while deriving the canonical `Department` and `Role_Name` from persisted columns. `apiUpdateUser()` also includes both aliases in its patch. The aliases therefore appear to be compatibility/response-shape fields rather than persisted Users columns. Do not add them to the Users sheet without proving a separate reader or migration requirement.

### Weekly Reports — UI/API field-name mismatch is broader than one header

The direct comparison confirms three distinct problems:

1. **Ongoing field mismatch:** the UI submit payload sends `Ongoing_Tasks`, and the UI edit/display paths read `Ongoing_Tasks`; `apiSaveWeeklyReport()` reads `Ongoing_Activities` and persists that name. Against the current form, the server receives no `Ongoing_Activities` value and stores an empty string. The manifest header is `Ongoing_Activities`.
2. **Pending field mismatch:** the UI submit payload sends `Pending_Tasks`, and UI edit/display reads `Pending_Tasks`; the API reads and persists `Pending_Activities`. The server therefore stores an empty `Pending_Activities` value from this form. The manifest header is `Pending_Activities`.
3. **Management-support header mismatch:** the UI sends `Management_Support_Needed`, and the API record includes it, but the manifest has `Management_Support_Required`. The generic serializer drops `Management_Support_Needed`. The API also copies the same submitted value into `Management_Attention_Required`, which is a manifest column, but current Weekly Report UI display/edit reads `Management_Support_Needed` rather than using that retained field as a fallback.

The API builder also derives `Activities_Completed`, `Planned_Activities`, `Major_Concerns`, `Risks_and_Issues`, and `Management_Attention_Required` from the canonical API payload fields or legacy aliases. The UI form does not submit all of those derived fields directly. These are separate from the two UI/API name mismatches above.

**Disposition:** this is a confirmed source-level UI/API contract defect in addition to the workbook/API header mismatch. Preserve both historical and current field names while defining a canonical mapping. A correction must update submit, edit, display, server normalization, export and historical-read paths together; changing only the server or only the UI would leave records inconsistent. No source behavior was changed during this audit.

### Other retained findings

- Project create and initial assignment record/header parity is exact.
- The Project_Status `Archived` option discrepancy remains open; do not change archive state or dropdown semantics without an explicit policy decision.
- The Phase 10 Procurement/Financial contract conflict and conditional Financial_ID persistence failure remain high-priority blockers.
- The schema manifest is not ready to be treated as an operational template. `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false` remains in force.

### Next audit actions

1. Finish reader/writer and UI/report/export mapping for all remaining tables and update paths, especially Users, Project_Assignments, Role_Permissions, Audit_Logs, System_Settings, Schedule_Dependencies, and the three ancillary tables.
2. Trace all Weekly Report list, edit, display, project-overview narrative, report export, and CSV paths; define one canonical field map that preserves historical columns.
3. Trace Project Status archive/restore and UI filtering/display semantics.
4. Complete Procurement/Financial legacy and Phase 10 consumer reconciliation, then define compatibility mapping and schema-change proposal.
5. Review import and Start Fresh coverage and failure recovery. No migration, header edits, or template unblocking until the WP-SI01 exit decision and separate approval boundary are documented.


## Core governance, dependency and ancillary-table contract audit

### Role permissions and audit records

- `Security.gs:seedDefaultPermissions_()` writes `Permission_ID`, `Role_Name`, `Module_Name`, and the seven `Can_*` permission flags. All ten fields are present in the `Role_Permissions` manifest.
- `Security.gs:writeAuditLog_()` writes `Audit_ID`, `Timestamp`, `User_Email`, `User_Name`, `Action`, `Module_Name`, `Record_ID`, `Previous_Value`, `Updated_Value`, and `Reason_For_Change`. All ten fields are present in the `Audit_Logs` manifest.
- The Phase 12 Role & Access Admin reader resolves its `roles` source to `DB_CONFIG.TABS.ROLE_PERMISSIONS` (physical `Role_Permissions`), not a separate `Roles` tab. The workbook-only `Roles` tab still has no confirmed application reader/writer in the reviewed Code.gs/Security.gs paths.

### Project assignments

- `apiCreateProject()` creates the initial 12-field Project_Assignments row; all 12 keys match the manifest.
- `syncUserProjectAssignments_()` creates and updates assignment records using the manifest's `Assignment_ID`, `User_ID`, `User_Email`, `Project_ID`, `Project_Role`, `Assigned_Role`, `Assignment_Status`, `Is_Active`, `Assigned_By`, `Assigned_At`, `Assignment_Date`, and `Last_Updated` fields.
- User-to-project assignment state is therefore stored in `Project_Assignments`; the Users `Assigned_Project_IDs` manifest field is not the primary writer path in the reviewed assignment synchronization flow. The bootstrap/user-list APIs synthesize assigned project IDs from active assignment rows.

### Schedule dependencies

The WBS Task save path creates dependency records with all 12 manifest fields: `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, and `Remarks`. The save path also reads the dependency rows for failure-state reconciliation. This is source-level key parity; dependency uniqueness, referential integrity, and actual multi-write recovery remain separate audit concerns.

### Ancillary application-owned tables

| Physical tab | Source contract | Manifest parity | Observed path |
|---|---|---|---|
| `Escalations` | `PHASE18_HEADERS_` (11 fields) | Exact ordered match | Lazy create, safe read, append/update by header map, audit |
| `PMO_Snapshots` | `PHASE19_HEADERS_` (13 fields) | Exact ordered match | Lazy create, append snapshot row by header map, audit |
| `Client_Presentations` | `CLIENT_DECKS_HEADERS_` (13 fields) | Exact ordered match | Lazy create, append published deck snapshot, read by share token/status |

The three ancillary source-owned tabs are correctly represented in the 28-tab manifest. They remain outside `DB_CONFIG.TABS`, and therefore outside the current generic configured-tab import scope. Their exclusion from import and Start Fresh is a known policy/safety boundary, not evidence that they are unused.

### System settings and workbook-only tabs

- The reviewed app code reads `System_Settings` through the bootstrap path to expose the explicitly approved `enable_financial_module` setting. No general application write API for arbitrary System_Settings rows was found in the reviewed Code.gs/Security.gs source.
- No direct application reference to the workbook-only `Import_Export_History` tab was found in the reviewed Code.gs/Security.gs source. Do not infer that it can be deleted from the workbook; it may contain user-maintained or historical records outside current application code.
- The workbook-only `Roles` tab is not the role-permission source in current Phase 12 code; current role access rows are read from `Role_Permissions`. Retain `Roles` until workbook ownership and historical data are separately resolved.

## Updated audit disposition

The following source-to-manifest areas now have positive static evidence:
- Project create and initial assignment record builders;
- Module, Activity and Task record builders;
- Progress Log, Baseline, Team Workload and the seven Project Controls registry UI fields/display keys;
- Role_Permissions and Audit_Logs writers;
- Schedule_Dependencies creation;
- Escalations, PMO_Snapshots and Client_Presentations ordered source-header parity.

Open or incomplete contract areas remain:
- Weekly Reports UI/API payload naming and the management-support column mismatch;
- Users response aliases and all auth/session/user CRUD paths;
- Phase 10 Procurement and Financial API/UI versus legacy workbook/portfolio consumer conflicts;
- Project_Status Archived enum consistency;
- complete Project_Assignments update/deactivation/reconciliation and import paths;
- System_Settings semantics and workbook-only tab ownership;
- ancillary import/Start Fresh policy and multi-sheet import failure recovery;
- full field metadata (types, requiredness, defaults, enum, formulas, formats, protection and relationships).

No source code, schema header, live spreadsheet or data was changed in this audit. WP-SI01 remains In Progress.


## Users and authentication mutation-path audit

### Users row fields and compatibility

The Users sheet's canonical persisted fields remain the 10 manifest columns. `apiCreateUser()` writes the canonical `Department` and `Role_Name` columns; its additional `Department_Or_Team` and `Role_ID` properties are ignored by the generic serializer. `apiUpdateUser()` likewise patches both canonical fields and aliases, but only the canonical fields persist. Bootstrap and user-list response builders expose alias properties for client compatibility. The authentication context resolves role using `Role_Name || Role_ID`, and department using `Department` / `Department_Or_Team` fallbacks.

### Authentication tabs

`ensureHybridAuthTables_()` lazily creates `Auth_Credentials` and `Auth_Sessions` when absent and appends missing required headers to existing tabs. The source header arrays match the manifest through the schema regression. This is an additive runtime header mutation path; it does not remove/reorder existing columns. It remains a production mutation path and was not executed in this audit.

Password credential creation writes the credential ID, User_ID, username, salt/hash, active flag, failed-attempt count, lock timestamp, and create/update timestamps to `Auth_Credentials`. Session revocation updates `Revoked_At` in `Auth_Sessions`. Password reset updates password hash/salt, failed-attempt and lock fields, timestamp, then revokes sessions. These fields exist in the manifest.

### Cross-sheet user mutation sequences — partial-state risk

The current server flows span multiple physical tabs and do not provide a single atomic transaction across those writes:

- **Create:** writes Users first; may then create Auth_Credentials, synchronize Project_Assignments, and write Audit_Logs. A later failure can leave earlier writes persisted. No compensating rollback was found in `apiCreateUser()`.
- **Update:** updates Users, may deactivate an existing password credential, revoke sessions, update legacy assignment rows, synchronize Project_Assignments, and finally write Audit_Logs. A failure partway through can leave a partially applied update.
- **Deactivate/reactivate:** updates Users.Is_Active and Updated_At; deactivation also revokes sessions and writes Audit_Logs. The Project_Assignments rows are not deleted by this operation; assignment and account-active state are separate dimensions.
- **Permanent delete:** writes the retained audit entry, then deletes matching Auth_Sessions, Auth_Credentials, Project_Assignments, and Users rows in sequence under a script lock. The lock serializes script mutations but does not make the multi-tab sequence atomic. No compensating restore path was found in the function.
- **Password reset:** updates Auth_Credentials, revokes sessions, then writes Audit_Logs; it is also a multi-step sequence.

These are confirmed source-level partial-state exposure points, not proof that a particular production operation failed. They warrant inclusion in the mutation-path and recovery design. Do not change user CRUD behavior in this schema audit without a separately scoped implementation and regression plan. Historical user-reported UI/persistence/confirmation issues remain pending final operational acceptance.

### Disposition

The Users, Auth_Credentials and Auth_Sessions header contracts are represented in the manifest. The open concern is not a missing header in the canonical user/auth tables; it is cross-sheet sequencing, alias clarity, and recovery/confirmation semantics. Actual Apps Script runtime and live Sheets behavior remain untested.


## Cross-consumer reconciliation — Weekly Reports, Phase 10, archive, assignments and transfer paths (2026-12-19)

### Weekly Reports: confirmed UI/API/read-model contract break

Current source trace:
- `index.html` Weekly Report submit handler sends `Ongoing_Tasks`, `Pending_Tasks`, and `Management_Support_Needed`.
- The same UI's list, edit-population and print paths read those same three properties.
- `apiSaveWeeklyReport()` reads `Ongoing_Activities` and `Pending_Activities`, not the two task-named payload keys. It does not normalize the UI keys.
- The saved record's canonical derived fields are `Activities_Completed` (from `Ongoing_Activities`) and `Planned_Activities` (from `Next_Steps` before `Pending_Activities`). Consequently the UI's ongoing/pending text is not transferred to either canonical field by the current form.
- `apiGetProgressAndWeeklyReports()` returns raw sheet rows without compatibility mapping. The Weekly Reports list/edit/print UI therefore continues reading the task-named properties and does not fall back to persisted canonical fields.
- `apiGetProjectOverviewData()` separately builds the weekly narrative with fallbacks to `Activities_Completed`, `Management_Attention_Required`, and `Planned_Activities` / `Pending_Activities`. This read model can display the management-attention field, but it cannot recover the UI's missing `Ongoing_Tasks` / `Pending_Tasks` payload values.
- The API also places `Management_Support_Needed` in its record object, but that property is not a workbook header. It duplicates the value into `Management_Attention_Required`, which is a persisted header. Thus the support value is not wholly lost on new saves; the defect is that raw Weekly Reports UI consumers do not read the persisted canonical field.

**Confirmed impact:** current Weekly Report submissions can lose the Ongoing and Pending narrative values at the server boundary; list/edit/print consumers are also not aligned with the canonical persisted columns. The project overview's management-attention narrative has a working canonical fallback. Do not describe all management-support data as lost.

**Correction boundary:** coordinate UI payload, API normalization, canonical record builder, raw-row compatibility/read model, project overview, print, module report and CSV/export paths. Preserve legacy historical values and define precedence for old/new columns before changing code.

### Phase 10 Procurement / Financial: competing consumers confirmed

- Phase 10 forms and APIs use the newer fields (`Delivery_Status`, `Quantity`, `Unit_Cost`, `Total_Cost`, `Financial_ID`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, etc.).
- `apiGetPortfolioData()` still calculates delayed procurement from `Logistics_Status` and financial totals from `Approved_Budget` / `Actual_Expenditure` (the sample-workbook contract).
- `apiGetExecutiveDashboardData()` and `apiGetAlertThresholdsData()` calculate from the Phase 10 fields `Budget_Amount` / `Actual_Spend`, and read procurement status from `Delivery_Status` / `Status`.
- Therefore the Project Portfolio feed and executive/alert surfaces are not using one financial/procurement field contract. Against the sample workbook layout, the former reads populated legacy fields while the latter reads absent Phase 10 fields (which resolve to zero/empty); conversely, Phase 10 writes can be dropped by the workbook-header serializer.
- `apiGetProjectModuleReportData()` and the scoped CSV export return physical row properties rather than normalizing the competing contracts. They do not reconcile the values.

This reinforces the template safety hold. No canonical mapping, header change, data migration, or calculation change was made.

### Project archive / restore semantics

- `apiArchiveProjectLocked_()` refuses Project archive while any Module, Activity, or Task child remains unarchived; it does not cascade child archive changes.
- Project archive writes both `Is_Archived=TRUE` and `Project_Status='Archived'`. Restore writes `Is_Archived=FALSE` and unconditionally sets `Project_Status='Active'`; the pre-archive status is not retained by this function.
- Portfolio and Project Register visibility use `Is_Archived` as the primary hide/show flag. Status filtering still uses `Project_Status`.
- The workbook validation includes `Archived`, while the Project Register edit dropdown omits it.

**Open policy question:** should restore always set Active, or should the pre-archive status be retained/restored? No behavior changed pending an explicit lifecycle decision.

### Project_Assignments lifecycle

- `syncUserProjectAssignments_()` validates desired project IDs, marks removed active assignments Inactive / FALSE, updates still-active assignments, and inserts a new assignment row when a desired project has no active row (including when only historical inactive rows exist).
- User deactivation updates `Users.Is_Active` and revokes sessions but does not deactivate `Project_Assignments`; account state and project assignment state are separate.
- Permanent user deletion removes the user's assignment rows. Import includes Project_Assignments through the 25 configured tabs; Start Fresh clears that tab.
- User profile and assignment changes span multiple sheet writes; the script lock does not make the sequence atomic. This is a source-level recovery risk, not proof of live failure.

### Import / Start Fresh boundary and failure recovery

- Import iterates only the 25 `DB_CONFIG.TABS` entries. A missing source or destination tab is skipped; exact header count/order is checked only for tabs present on both sides. It does not preflight row semantics, key uniqueness, relationships, duplicate/blank headers beyond the direct order comparison, or the three ancillary application-owned tabs.
- After the header preflight it creates a full backup, then clears and rewrites matched destination tabs sequentially. The audit write occurs after table writes. There is no compensating multi-tab rollback if a later write or audit fails; the backup is not automatically restored.
- Start Fresh clears its 19-tab operational allowlist, including Project_Assignments, but excludes the three ancillary application-owned tabs (`Escalations`, `PMO_Snapshots`, `Client_Presentations`) and the workbook-only `Roles` / `Import_Export_History` tabs.
- These are explicit scope/recovery boundaries. No import, reset, backup creation, template generation, live spreadsheet operation or production mutation was performed.

### Updated source-level disposition

Newly confirmed cross-consumer findings: Weekly Report Ongoing/Pending narrative loss and raw-row read mismatch; Phase 10 versus legacy portfolio consumer split; Project restore status reset-to-Active behavior; and the detailed assignment/import/reset lifecycle above. All remain source-level findings. WP-SI01 remains In Progress; WP-SI02 remains Not Started.


## Phase 14 alert / PMO digest permission parity finding — 2026-12-19

- `Security.gs:getEffectiveRolePermissions_()` builds effective module permissions from `Role_Permissions`; configured module rows can restrict permissions below the role ceiling.
- `apiGetExecutiveDashboardData()` explicitly checks `Financial_Monitoring.view` and `Procurement_Logistics.view` before loading those datasets.
- In contrast, `apiGetAlertThresholdsData()` checks the privileged management role, project assignment and `Projects.view`, then reads Financial_Monitoring and Procurement_Logistics rows without calling `assertPermission_()` for either module or checking their effective `view` flags.
- `apiBuildUnifiedPmoDigest()`, `computePhase19CurrentMetrics_()`, `apiGetSnapshotsAndTemplatesData()`, and `apiCapturePmoSnapshot()` consume the alert result, so restricted module data can influence alert detail/counts and persisted snapshot metrics even when the corresponding module view flag is false.
- This is a confirmed source-level authorization consistency gap relative to the Executive Dashboard and the documented rule that Role_Permissions can further restrict a role. No live permission configuration was inspected and no API was executed.

**Disposition:** treat as a high-priority source-level security finding. A correction should enforce the effective Procurement_Logistics and Financial_Monitoring view permissions consistently and define whether alert/snapshot outputs should omit restricted categories or provide explicitly permission-safe aggregate behavior. Do not change permission policy or data visibility in this audit without the bounded correction plan and regression coverage.


## Phase 10 permission alias parity — verified (2026-12-19)

The Security.gs alias map resolves `Procurement` and `Procurement & Logistics` to canonical `Procurement_Logistics`, and `Financials` and `Financial Monitoring` to canonical `Financial_Monitoring`. The Phase 10 save endpoints use the short aliases; read endpoints, UI module permissions and scoped exports use canonical names. This alias difference is intentional and resolves to the same effective module keys; it is not a permission-name mismatch. The outstanding Phase 10 security finding is specifically the missing module-view checks in Alert Thresholds and its downstream consumers.


## Critical Phase 10 persistence and financial identity reconciliation — 2026-12-19

A direct comparison of the current Phase 10 API record builders, the ordered schema manifest, the generic row serializer, and all major portfolio consumers confirms a more severe contract break than the earlier consumer-only summary.

### Current ordered workbook/schema contract versus Phase 10 record builders

| Table | Manifest / sample-workbook fields | Phase 10 API record fields | Persisted overlap |
|---|---|---|---|
| Procurement_Logistics | Procurement_ID, Project_ID, Related_Main_WBS_ID, Related_Sub_WBS_ID, Item_Description, Item_Category, Supplier_Or_Vendor, Purchase_Order_Number, Required_Quantity, Ordered_Quantity, Delivered_Quantity, Outstanding_Quantity, Manufacturing_Status, Expected_Delivery_Date, Actual_Delivery_Date, Logistics_Status, Remarks | Procurement_ID, Project_ID, Main_WBS_ID, PO_Or_Reference, Item_Description, Vendor_Or_Carrier, Quantity, Unit_Cost, Total_Cost, Expected_Delivery_Date, Delivery_Status, Remarks | Procurement_ID, Project_ID, Item_Description, Expected_Delivery_Date, Remarks |
| Financial_Monitoring | Financial_Record_ID, Project_ID, Budget_Category, Approved_Budget, Actual_Expenditure, Committed_Cost, Remaining_Budget, Forecast_Cost, Cost_Variance, Payment_Milestone, Payment_Status, Remarks | Financial_ID, Project_ID, Main_WBS_ID, Cost_Category, Line_Item_Description, Budget_Amount, Committed_Amount, Actual_Spend, Financial_Status, Remarks | Project_ID, Remarks |

The generic `insertRecord_()` builds a row exclusively from existing physical header names and silently writes blank cells for record properties whose keys are not headers. It returns the original input object, which does not prove those fields persisted. The generic update path likewise only updates existing header keys.

### Confirmed source-level impact

**Procurement**
- The Phase 10 save builder's quantity, unit cost, total cost, vendor/carrier, PO/reference, WBS link and Delivery_Status do not map to the current legacy headers.
- Existing `Logistics_Status`, ordered/delivered/outstanding quantities, supplier/vendor and purchase-order fields are not populated by this Phase 10 builder.
- The Phase 10 reader consumes the raw physical rows and therefore cannot return the newer fields from a workbook that only has the manifest headers.
- Procurement_ID is a shared key, so the ID can persist, but most of the Phase 10 form's business data cannot round-trip.

**Financial**
- `Financial_ID` is not a manifest header; the schema uses `Financial_Record_ID`.
- The API's Financial_ID, Main_WBS_ID, Cost_Category, Line_Item_Description, Budget_Amount, Committed_Amount, Actual_Spend and Financial_Status do not map to the current financial headers.
- Only Project_ID and Remarks overlap. The generated Financial_ID and the monetary/category/description values are therefore not persisted by the generic header-based row writer.
- The raw-row reader cannot reconstruct the Phase 10 financial line item. The UI's edit/delete path depends on Financial_ID, so the current physical schema cannot support reliable Phase 10 record identity round-trip.

**Downstream consumers**
- `apiGetPortfolioData()` sums legacy `Approved_Budget` / `Actual_Expenditure` and counts delayed items by `Logistics_Status`.
- `apiGetExecutiveDashboardData()` and `apiGetAlertThresholdsData()` read newer `Budget_Amount` / `Actual_Spend` and `Delivery_Status` fields, which are absent from the legacy schema and cannot be populated by the current serializer.
- `apiBuildUnifiedPmoDigest()` consumes Executive Dashboard and Alert Thresholds. `computePhase19CurrentMetrics_()` uses the Executive Dashboard result for snapshot financial totals.
- The executive project-row object includes Budget_Amount and Actual_Spend but does not include Committed_Amount; the snapshot calculator looks for Committed_Amount / committed on that object. Consequently the PMO snapshot committed total resolves to zero from this path even if a compatible source value were otherwise available.
- Scoped CSV export returns raw physical rows under the Phase 10 permission gates; it does not translate legacy columns to Phase 10 names. Project module report export also returns raw rows.

**Conclusion:** Phase 10 Procurement/Financial is not merely a dashboard alias inconsistency. Against the current code-defined/sample workbook schema, the Phase 10 save/read contract cannot persist or round-trip most of its record payload. Financial identity is additionally incompatible. The legacy Portfolio and newer Executive/Alert surfaces therefore operate on different, mutually incomplete field contracts.

### Severity and decision boundary

Classify this as a **critical structural data-integrity blocker** for any claim that Phase 10 Procurement/Financial is operational against the current workbook schema. Do not silently add aliases/columns or migrate data. WP-SI01 must produce a canonical field-mapping and compatibility proposal covering:
1. authoritative field semantics and ID choice for each table;
2. mapping from legacy workbook fields to Phase 10 UI/API fields and vice versa;
3. preservation of existing workbook rows, formulas, historical values and exports;
4. portfolio, executive, alert, digest and snapshot calculation reconciliation;
5. uniqueness, update/delete behavior, and backward-compatible read/write tests;
6. a separately approved schema/data migration and rollback/recovery plan, if needed.

No source behavior, header, live Sheet, or production data was changed. The finding is based on static source and manifest comparison only.


## Progress Logs → approval → execution application → WBS roll-up data-flow trace — 2026-12-19

### Authoritative path and state separation

1. **Evidence submission:** `apiSaveProgressLog()` writes a cumulative snapshot to `Progress_Updates` with `Approval_Status` and `Submitted_By_Email`. Submission itself returns `rollupSummary: null` and does not update a Task, Activity, Module or Project roll-up. The optional apply argument is not used by the save path. This preserves the rule that a submitted log is evidence, not accomplishment applied to execution.
2. **Review decision:** `apiReviewProgressLog()` requires `Progress.approve`, validates Approved/Rejected, and updates `Approval_Status` / `Approved_By`. Approval is persisted and audited before any optional application. A review without apply leaves the execution records unchanged.
3. **Controlled application:** only an Approved log with `applyToSchedule=true` enters `applyApprovedProgressLogToExecutionTarget_()`. It validates the date, target identity, project ownership, active state and exact Module/Activity/Task parent references. A Task target receives Actual_Progress, Status and Actual_Quantity; a leaf Activity target receives Actual_Progress and Status but retains quantity as log evidence.
4. **Leaf execution contract:** Activity-only logs are allowed only while the Activity has no active Tasks. If active Tasks exist, an Activity-only log remains historical evidence. A Task may be directly under Module or nested under Activity, but the parent references must match exactly.
5. **Duplicate/order protection:** successful applications are recorded in Audit_Logs as `APPLY_PROGRESS_LOG`; the guard rejects an already-applied Log_ID and rejects a cumulative snapshot older than the latest applied log date for that target. The audit table is therefore also the durable idempotency/order source.
6. **Authoritative roll-up:** after target update, `recalculateProjectProgressEngine_()` recalculates the WBS and Project records. Executive Dashboard reads `Projects.Overall_Actual_Progress`, not the latest Progress Log snapshot. Progress Logs are counted as history separately.

### Calculation contract in Database.gs

- Active, non-archived Modules, Activities and Tasks are loaded for the Project. Blank Task `Sub_WBS_ID` means a deliberate direct Module Task. A nonblank invalid, archived or mismatched Activity reference is treated as an orphan and returned in the roll-up result; it is not silently reinterpreted as a direct Task.
- For the standard methods, child Task progress is rolled to Activity using the configured method basis: Quantity-Based uses Target_Quantity when positive; Duration-Based uses Baseline_Duration when positive; otherwise the existing Activity_Weight/WBS_Weight is used, with a minimum fallback weight of 1. Progress is clamped to 0–100; Completed with a zero progress value is treated as 100.
- Activity leaf values with no active Tasks remain their execution snapshot. Task-bearing Activities derive Planned_Progress, Actual_Progress and Status from active Tasks.
- Module roll-up combines child Activities and direct Module Tasks; Project roll-up combines active Modules. Status derives from active child statuses; cancelled children are excluded; empty parents preserve On Hold/Cancelled/Closed where applicable, otherwise become Not Started.
- Manually Approved WBS Weights uses strict immediate-child percentages: Module weights total 100%; each Module's direct Tasks plus child Activities total 100%; Tasks under each Activity total 100%. It rejects invalid/out-of-range or incomplete manual allocations and does not normalize weights automatically.
- Project planned and actual progress are written to `Projects.Overall_Planned_Progress` and `Projects.Overall_Actual_Progress`. The same engine is invoked after WBS mutations and Progress Log application.

### Mutation/recovery observations

- Progress Log save/review/application and WBS changes are protected by a script lock at the operation entry points. This serializes script operations but does not make the multi-sheet sequence transactional.
- Application writes the execution target, then recalculates the multi-level roll-up, then writes the `APPLY_PROGRESS_LOG` audit marker. Each stage has a partial-failure audit path. If target write or roll-up fails, the API throws and the corresponding audit records the uncertain stage; it does not claim a completed application or automatically roll back a target update that already succeeded.
- If the final `APPLY_PROGRESS_LOG` audit write fails after target and roll-up have succeeded, the partial-failure audit records the completed stages. Since duplicate/order protection reads successful `APPLY_PROGRESS_LOG` events, this uncertain case requires inspection of the target, roll-up and partial-failure audit before retry. This is an operational reconciliation case, not evidence of an observed live failure.
- Approval remains Approved if the subsequent optional application fails; the separate review decision is not rolled back. The failure is audited and returned to the caller.

### Regression coverage found in source

The current WBS regression suite includes source/extracted-function tests for evidence-only submission, approval gating, leaf-only Activity logs, exact parent references, duplicate/stale guards, quantity treatment, strict manual allocations, weighted method results, leaf snapshot retention after final Task archive, and executive progress reading the Project WBS roll-up. This is source-level deterministic test coverage, not Apps Script runtime or live Sheets evidence. No test was run in this continuation.


## Gantt, baseline and schedule-dependency source-of-truth trace — 2026-12-19

### Gantt read and edit path

- `apiGetGanttAndBaselines()` reads active Module, Activity and Task rows from the same configured WBS tables, active Schedule_Dependencies, and Project_Baselines ordered by descending Revision_Number.
- Gantt row dates/progress/status are projected from those WBS records. Selecting a saved baseline parses its Snapshot_JSON and substitutes the saved baseline start/finish dates for matching IDs; it does not replace current progress/status or calculate a second progress roll-up.
- Quick Gantt Task edits call `apiQuickUpdateGanttActivity()`, validate the Task and active parent Module/Activity chain, write the Task schedule/progress fields, then call the authoritative `recalculateProjectProgressEngine_()`. Leaf Activity progress has a separate controlled endpoint.
- Executive Dashboard reads the Project's stored Overall_Actual_Progress. Gantt and Project Overview read the WBS/Project stored values. The Gantt does not derive an independent Project progress total.

### Baseline contract

- Baseline capture is protected by `WBS_Schedule.approve`, uses a script lock, calculates next revision as max existing revision + 1, and appends an immutable `Project_Baselines` row containing Baseline_ID, Project_ID, Revision_Number, Baseline_Name, Approved_By, Approved_Date, Snapshot_JSON and Remarks. All eight fields match the current manifest.
- Snapshot_JSON contains capture timestamp, Module rows, Activity rows, Task rows and active Schedule_Dependencies. The capture currently reads all WBS rows for the Project without filtering archived rows; Gantt's current display filters archived WBS rows and uses the snapshot only for baseline date comparison. This distinction is recorded as snapshot scope, not automatically classified as a defect.
- Baseline creation and its audit are separate writes. A partial-failure audit records whether insertion and audit completed; it instructs operators to inspect Baseline_ID/revision before retry. No automatic delete/rollback is performed.
- The Gantt baseline selector changes the date comparison snapshot; no baseline restore/rebase operation was found in the reviewed UI path.

### Schedule_Dependencies contract and duplicate representation

- Task save writes predecessor fields (`Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`) into the Task row and separately synchronizes the corresponding active Schedule_Dependencies row. Existing active successor links not matching the selected predecessor are set inactive; a matching row is updated; otherwise a new Dependency_ID row is inserted. Removed links remain as inactive history.
- The Schedule_Dependencies writer uses all 12 manifest fields. Gantt dependency rendering, dependency table and hierarchy print/export read the separate Schedule_Dependencies collection; the Task edit form is populated from the embedded Task predecessor fields.
- Thus the predecessor relationship is represented in both the Task row and Schedule_Dependencies. The normal save path attempts to keep them aligned, but the sequence is not transactional. Task persistence, dependency updates, roll-up and execution-mode transition audits have a stage-aware partial-failure record containing the Task and dependency snapshot.
- A failure between Task write and dependency synchronization can temporarily leave the edit form and Gantt dependency view inconsistent. No general-purpose repair/reconciliation endpoint was identified in the reviewed path; a controlled reconciliation procedure belongs in the WP-SI01 mutation/recovery map.

### Current contract disposition

Project_Baselines and Schedule_Dependencies record builders match their manifest headers. Gantt and Project Overview consume the authoritative WBS records and Project roll-up; Progress Logs remain evidence until separately approved/applied. Remaining work is to finish the all-consumer calculation map and the controlled recovery procedure for dual-written dependencies and multi-stage WBS operations.


## Project Register direct progress override — confirmed source-of-truth breach (2026-12-19)

The Project Register Add/Edit form exposes editable `Overall_Planned_Progress` and `Overall_Actual_Progress` number inputs. The submit handler includes both fields in the Project payload. The create API accepts them and writes the supplied values to the Projects row. The update API includes both fields in its allowlist and writes them through `updateRecordById_()`.

On update, the API recalculates the WBS engine only when `Progress_Method` changes. If a user changes either overall progress field without changing the method, the submitted values are persisted directly and no WBS roll-up runs. The API does not independently validate/clamp these two fields to 0–100. The UI min/max attributes are client-side only and can be bypassed by direct API calls.

Downstream Portfolio, Project Overview, Gantt, Executive Dashboard and Project Progress report consumers read the Projects overall progress fields as the current Project result. A manually entered value can therefore override the engine-derived result and remain visible until a later WBS operation or explicit recalculation changes it.

**Disposition:** high-priority source-of-truth and validation defect. Current architecture states that Project overall progress is the output of the authoritative WBS roll-up. The Project Register must not silently become a second writer for those derived outputs. A correction plan must decide whether these controls become read-only/removed from the Project Register, or whether a separately governed override field/approval model is required. Server-side validation is required for any retained writable value. Do not implement in this audit; preserve the approved progress calculation contract and historical reporting fields.

Weekly Report `Overall_Planned_Progress` / `Overall_Actual_Progress` fields are separate report snapshots and do not directly update Projects. They must remain clearly classified as historical/reporting evidence, not current execution truth.

## Progress-method naming normalization — 2026-12-19

The Project Register select's first option submits `Approved Task Weights`, while server defaults and several API/read-model fallbacks use `Approved Activity Weights`. The roll-up engine treats both values through the same default WBS/Activity-weight branch (only Quantity-Based, Duration-Based and Manually Approved are explicit branches), so this is currently a stored-label/contract inconsistency rather than a distinct calculation formula. It can nevertheless cause unnecessary `methodChanged` detection and recalculation when a project changes between the two strings. A canonical enum/legacy alias decision belongs in the progress-method contract; do not rewrite historical Project values silently.


## Consolidated audit register reference — 2026-12-19

Use `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md` as the consolidated source-of-truth, reader/writer, calculation/data-flow, mutation/recovery, defect and uncertainty register. This reconciliation file remains the detailed field-level evidence for the specific contracts traced above.


## Quantity-Based progress display versus server roll-up — confirmed consumer divergence (2026-12-19)

The authoritative server engine's standard weighting branch derives a Task's actual progress from `Actual_Quantity / Target_Quantity` when the Project method is `Quantity-Based Accomplishment` and both quantities are positive. It uses this derived percentage in Activity, Module and Project roll-up, but does not write that derived percentage back to the Task's stored `Actual_Progress` field.

Two UI consumers display the raw stored Task percentage instead:
- `apiGetProjectOverviewData()` projects each Task's `Actual_Progress` directly as `activities[].progress`; `getOverviewWeightedRows_()` uses that property for Task earned-weight display and does not recompute quantity ratio.
- `buildActivityGanttRow()` uses `Number(a.Actual_Progress) || 0` as the Task bar's `actualPct`; it does not apply the Quantity-Based method.

**Confirmed impact:** in Quantity-Based Accomplishment mode, Task-level Gantt bars and Project Overview earned-weight chart can display a percentage different from the percentage used by the authoritative Activity/Module/Project roll-up. The project-level total may therefore not reconcile visually to its Task-level bars/earned-weight detail.

A second, related presentation calculation difference exists in `getOverviewWeightedRows_()`: its basis helper returns zero for a nonpositive quantity/duration and zero WBS/Activity weight, whereas the server engine falls back to WBS_Weight/Activity_Weight and then minimum weight 1. The UI can therefore assign zero displayed weight to rows that the server engine includes with fallback weight 1. This affects displayed earned-weight allocation under standard methods.

**Disposition:** high-priority calculation-consumer conformance defect. A correction must make the UI/Gantt consume a shared server-derived effective Task progress/weight output or reproduce the exact same engine semantics without creating a second divergent calculation. Do not change the server engine or stored Task values during this audit. The current WBS test suite covers quantity-based roll-up outputs but contains no matching UI/Gantt consumer parity assertion for these derived Task values.


## Orphan Task hierarchy treatment differs between server roll-up and Gantt — 2026-12-19

The server roll-up explicitly treats a nonblank Task `Sub_WBS_ID` that is missing, archived, or linked to a different Module as an orphan. It does not reinterpret that Task as a direct Module Task; it excludes the Task from the parent roll-up and returns its Activity_ID in `orphanTaskIds`.

The Gantt row builder uses different rules:
- It indexes every Task by Sub_WBS_ID and attaches Tasks to a visible Activity by Sub_WBS_ID without validating that the Task's Main_WBS_ID equals the Activity's Parent_Main_WBS_ID.
- It renders any Task not already used under an Activity as a remaining unlinked Task, including a Task with a nonblank invalid/archived Sub_WBS_ID.
- Its assigned-weight calculation treats a Task with no matching active Activity row as if it were a direct Module Task whenever Main_WBS_ID resolves, even if the stored Sub_WBS_ID is nonblank. This is the exact opposite of the server engine's orphan rule.
- A Task whose Sub_WBS_ID resolves but whose Main_WBS_ID conflicts can be rendered under the Activity while its assigned weight is calculated against the different Module ID stored on the Task.

**Confirmed impact:** malformed/legacy/orphan Task rows can appear in Gantt as valid hierarchy rows and receive a displayed weight even though the authoritative server roll-up excludes them. The Gantt can therefore display work that is not included in Project progress, or place it under the wrong parent. The engine's orphanTaskIds are not surfaced as a Gantt validation warning in the reviewed UI path.

**Disposition:** high-priority hierarchy/calculation conformance defect. Gantt and Overview must use the same parent-chain validation and orphan classification as the server engine, and surface orphan counts/IDs as a structural integrity warning rather than silently rendering them as direct Tasks. No source code or data was changed.


## PMO, report and export consumer reconciliation — 2026-12-19

- Executive Dashboard enforces Financial_Monitoring.view and Procurement_Logistics.view before loading those datasets. It omits Committed_Amount from both per-project rows and portfolio summary. This confirms SI-D08 when PMO snapshot metrics attempt to read committed totals from this endpoint.
- Alert Thresholds enforces privileged management role and Projects.view/project assignment scope, but not Financial_Monitoring.view or Procurement_Logistics.view before reading financial and procurement records. This confirms SI-D03 and its downstream effect on PMO snapshot/digest calculations.
- PMO Snapshot capture is privileged-role plus Projects.edit gated; read is privileged-role plus Projects.view gated and project-filtered. Project metric fallback currently treats a selected project's legitimate zero budget and zero actual as a reason to substitute portfolio summary totals. This is SI-D12.
- Project module reports map each dataset to its module view permission and project-scope records; Project Team Member Progress Log results are additionally filtered to the submitter. Report records retain physical header names; they are not normalized to canonical aliases.
- Scoped CSV uses module export permissions for Workload, Procurement and Financials, and project view/export permission for portfolio records. Formula-leading values are prefixed to mitigate spreadsheet formula injection.
- Weekly Reports remain inconsistent between UI aliases (Ongoing_Tasks/Pending_Tasks/Management_Support_Needed) and API/schema canonical fields (Ongoing_Activities/Pending_Activities/Management_Attention_Required). Coordinate all write/read/print/export consumers before correction.
- No source or schema edits were made. No live spreadsheet, runtime or browser checks were performed.


## Composite endpoint permission coverage — 2026-12-19

A further server-side permission trace identified SI-D13 (High). Several composite Project/PMO endpoints authorize Projects.view and project assignment (sometimes also privileged management role), then read source datasets without applying the corresponding module view flags:

- Executive Dashboard reads Team_Workload and returns employee names, allocation totals and affected project IDs without Team_Workload.view. Financial and Procurement data are explicitly gated.
- Alert Thresholds reads Team_Workload, Financial_Monitoring and Procurement_Logistics without checking those module view flags (the latter two are also tracked in SI-D03).
- Schedule Risk and Cross-Module Work read WBS Tasks, Milestones, Deliverables and Permits without corresponding source-module view checks.
- Project Overview reads WBS, Deliverables, Risks, Issues, Milestones and Weekly Reports after Projects.view only.
- By contrast, Project Module Reports explicitly call assertPermission_ for the selected module before returning its records.

Required decision: define a consistent permission matrix for composite outputs; either enforce each source module's view flag or document and approve a deliberate restricted aggregate-only exception. Add negative tests for denied module permissions. Live Role_Permissions rows remain uninspected, so actual affected accounts are unknown.


## Full API entrypoint guard inventory and expanded SI-D13 surface — 2026-12-19

Static review enumerated 79 `api*` functions in Code.gs and checked direct permission helpers plus custom guards/delegation. Auth/session/bootstrap use current-user context; user admin uses Administrator guards; database transfer/reset uses transfer-admin guards; Project Register uses page access; WBS mutation wrappers delegate to locked methods; normal module endpoints use module permission guards; PMO endpoints combine privileged-role and Projects scope. The published client deck token endpoint is an intentional public bearer-link read requiring a valid 32-hex token and PUBLISHED status. No additional endpoint was identified as having no auth/authorization mechanism after custom guards and wrapper delegation were included. This is static coverage only, not runtime authorization proof.

SI-D13 now also covers:
- Project Reference Names: project-assignment check only, while returning employee IDs/names from Team_Workload without Team_Workload.view.
- Project Overview: Projects.view only, while returning WBS and Deliverables/Risks/Issues/Milestones/Weekly Report narrative outputs.
- Portfolio: Portfolio.view plus project scope; Finance/Procurement are separately gated, but Milestones/Risks/Issues/Deliverables/Permits/Approvals/Workload are used for KPI summaries without source-module view checks. The intended meaning of Portfolio.view (including whether it authorizes aggregate-only KPI values) needs explicit policy.
- Client presentation scope options and generation: privileged role + Projects.view/edit, while reading WBS/Tasks/Permits/Milestones/Deliverables/Risks/Issues without source-module view checks.
- Existing Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work examples.

Purpose-specific WBS Schedule, Gantt, Progress, Team Workload and Project Module Report endpoints use their primary module permission. The final matrix must distinguish primary-purpose access, cross-module detail, aggregate-only KPI fields and supporting reference labels rather than indiscriminately blocking harmless identifiers.


## SI-D14 — resolved source contract (2026-12-19)

The permission catalogue, role ceilings, Management view policy and Task server/UI capability checks now consistently use `Task`. SI-D14 is closed as a source-contract defect. Regression validation and deployed Role_Permissions data migration remain pending; no live workbook was inspected or changed.


## Canonical Task permission key — 2026-12-19

All former module-key references in this document have been replaced with the canonical **Task** key. The source-level SI-D14 mismatch is resolved. No live Role_Permissions data was migrated; inspect deployed workbooks and perform a controlled backed-up migration before deployment if former-key rows exist.


## SI-D01 decision approval — 2026-12-19

The user approved the SI-D01 canonical API/storage-adapter approach. Preserve physical legacy fields and IDs; normalize only semantically supported aliases; use `Financial_Record_ID` as the physical identity fallback when `Financial_ID` is absent; fail closed for unsupported required fields. See `WP-SI01_SI-D01_CANONICAL_MAPPING.md`. No physical header changes or data migration are authorized.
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

## Superseding source-contract dispositions — 2026-12-19

The earlier findings and “required next audit steps” above are the historical discovery record. The following source-level implementations supersede the unresolved statements in that audit; no physical header or historical data rewrite is implied.

### Procurement / Financial — SI-D01 and SI-D08 complete

- The Phase 10 canonical/legacy adapters and identity strategy are implemented. `Financial_ID` uses the approved `Financial_Record_ID` physical identity fallback; approved aliases are read through canonical projections while preserving physical legacy fields.
- Financial `Committed_Amount` is canonical; `Committed_Cost` is the approved legacy physical alias. The shared `summarizePhase10CommittedAmounts_` helper checks physical header availability, alias conflicts and nonnumeric values before aggregation.
- The Phase 10 Financial API and Executive Dashboard use the same Financial_Monitoring-only committed aggregation. Missing field, alias conflict, invalid value or denied Finance view returns unavailable/null, not zero.
- PMO snapshots now consume project `Committed_Amount` and portfolio `portfolioCommitted`; zero remains zero and unavailable remains null. No value is inferred from Procurement.
- The earlier “Financial only Project_ID and Remarks overlap” and “Committed_Amount absent” statements describe the pre-adapter state and are superseded by `WP-SI01_SI-D01_CANONICAL_MAPPING.md` and `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md`.
- Procurement canonical/legacy mappings and fail-closed write behavior are documented in SI-D01. Ambiguous Logistics_Status/Delivery_Status and staged-quantity semantics remain separate; no inference was added.

### Weekly Reports — SI-D04 complete

The earlier UI/API mismatches are resolved through the canonical Weekly Report projection and alias contract in `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md`. The save path writes canonical fields; historical read paths normalize approved aliases; UI submit/edit/display/print/export use canonical fields. Legacy headers remain unchanged and historical rows were not rewritten.

### Project progress and WBS — SI-D02, SI-D09, SI-D10 and SI-D11 complete

- Project Register overall planned/actual progress is derived and read-only. Direct API overrides are rejected; the WBS roll-up is the Project-level writer.
- `Approved Activity Weights` is canonical; `Approved Task Weights` is a read/comparison/calculation alias. Existing stored labels are preserved.
- Effective quantity-derived Task progress and effective weight basis are shared by roll-up, Overview and Gantt; raw stored progress is not rewritten.
- The same Task parent-chain validator classifies valid direct Module→Task rows and orphans; orphan rows remain unchanged and are excluded from valid progress.
- Dedicated evidence: SI-D02, SI-D09, SI-D10 and SI-D11 files.

### Import and snapshot — SI-D07 and SI-D12 complete

- The earlier Section 7 claims that missing tabs are silently skipped and that import lacks preflight/uncertain-state handling describe the pre-SI-D07 implementation. The current importer validates all 25 configured tables, exact headers, formulas, identifiers and references; backs up before mutation; and reports uncertain partial state with a controlled recovery procedure. See `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.
- The earlier SI-D12 snapshot zero-fallback behavior is resolved. A project snapshot uses its exact project row; portfolio values are used only for explicit portfolio scope; missing projects fail before snapshot creation. See `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`.

### Current source-level defect disposition

SI-D01 through SI-D13 are **Source-level implementation complete**. SI-D14 is closed as the Task permission-key mismatch. There are no open source-level SI-D findings. The unresolved items are exit-gate evidence and explicitly deferred live/runtime uncertainties, not silently assumed to be complete.

### Residual uncertainties / non-claims

- Actual active Google Sheets headers, data coexistence and live Role_Permissions rows remain uninspected; the supplied workbook is structural reference only.
- External/manual use of workbook-only `Roles` and `Import_Export_History` remains unknown; both are preserved.
- Full runtime/browser/identity acceptance, operational restore, schema migration and production behavior remain reserved for the user's acceptance stage.
- Start Fresh still uses its explicit 19-tab allowlist; the policy for optional ancillary tables is not changed by SI-D07 or SI-D08.

