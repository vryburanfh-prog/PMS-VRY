# WP-SI02 — Dependency, Progress Log and Baseline Field Contract Inventory
**Status:** Initial source-backed inventory; cross-import and historical-consumer checks open  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** `Schedule_Dependencies` (12 fields), `Progress_Updates` (13 fields), `Project_Baselines` (8 fields)

## 1. Schedule_Dependencies — 12 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Dependency_ID` | Text ID | Generated as DEP sequence when a relation row is created. | Essential |
| `Project_ID` | Text foreign key | Required; dependency must be scoped to one Project. | Essential relationship |
| `Predecessor_ID` | Text Task ID | Required for an active relation; references a Task's `Activity_ID`. | Essential relationship |
| `Successor_ID` | Text Task ID | Required for an active relation; references a Task's `Activity_ID`. One active relation per successor is the current Task-editor contract. | Essential relationship |
| `Dependency_Type` | Controlled text enum | Allowed values FS, SS, FF, SF; new Task form defaults to FS. | Operational relationship rule |
| `Lag_Or_Lead_Days` | Number / whole days | Defaults to 0; active relation requires a finite whole number. | Operational relationship parameter |
| `Is_Active` | Boolean-like flag | New relation writes TRUE; replaced/deactivated relations write FALSE. Blank is treated as active for legacy rows. | Operational lifecycle / compatibility default |
| `Created_By` | Text / actor | Set by authenticated actor when relation is inserted. | Historical metadata |
| `Created_At` | Timestamp | Set by server on insert. | Historical metadata |
| `Updated_By` | Text / actor | Set by authenticated actor when relation is updated/deactivated. | Historical metadata |
| `Updated_At` | Timestamp | Set by server on update/deactivation. | Historical metadata |
| `Remarks` | Text | UI-created relation currently writes a descriptive source note; blank remains possible in imported/legacy rows. | Historical / operational note |

### Schedule_Dependencies source contract findings

- `Schedule_Dependencies` is the authoritative Task dependency table. `Task.Predecessor_ID`, `Task.Dependency_Type` and `Task.Lag_Or_Lead_Days` are compatibility mirrors.
- The current Task editor supports one active predecessor relation per successor. Multiple active rows are diagnosed and block ordinary Task editing; no relation is chosen or repaired automatically.
- Active relation validation checks Project scope, active predecessor/successor Tasks, self-reference, supported type, whole-number lag and dependency cycles.
- A blank `Is_Active` is treated as active by `isActiveDependencyRecord_` for legacy compatibility; new relations write TRUE and deactivation writes FALSE.
- When an explicit Task dependency change is requested, the server checks the preflight relation signature, updates/deactivates the canonical relation row(s), writes the Task compatibility mirror, records journal start/completion in Audit_Logs and recalculates the Project. Sheets writes are not a database transaction; partial states are audited for reconciliation.
- The dependency reconciliation projection is read-only. It reports duplicate active edges, multiple relations, missing/archived/cross-project/self links, unsupported types, invalid lag, cycles and mirror mismatches.
- The import validation path also checks active dependency references, allowed type, numeric lag, multiple active predecessors and cycles. Exact import writer parity and rollback behavior remain to be audited.

## 2. Progress_Updates — 13 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Log_ID` | Text ID | Generated as LOG sequence for new log; persisted key required. | Essential |
| `Project_ID` | Text foreign key | Required; record ownership and project-scoped permission are enforced. | Essential relationship |
| `Main_WBS_ID` | Text Module ID | Conditional target field; required for Activity/Task targets and direct Module Task targets. | Essential conditional relationship |
| `Sub_WBS_ID` | Text Activity ID | Conditional target field; blank for direct Module Tasks and Task rows directly under Module. | Essential conditional relationship |
| `Activity_ID` | Text Task ID | Conditional target field; blank for Activity-leaf logs, populated for Task logs (including direct Module Tasks). | Essential conditional relationship |
| `Log_Date` | Date string | Defaults to current project/script date if blank. Strict YYYY-MM-DD validity is checked before application, not at initial save. | Operational evidence date |
| `Quantity_Accomplished` | Number | Numeric conversion; defaults to 0. Task application updates Actual_Quantity only when positive; Activity-scope quantity remains log evidence. | Operational evidence |
| `Reported_Progress_Pct` | Number, 0–100 | Numeric conversion and clamped to 0–100; defaults to 0. Applied as a cumulative snapshot, not an additive increment. | Operational evidence |
| `Submitted_By` | Text / display identity | Project Team Member identity is server-derived; privileged callers may supply a display label. | Historical actor metadata |
| `Approval_Status` | Controlled text | Defaults to Submitted; review endpoint accepts Approved or Rejected. Team Members cannot set a reviewed state. | Operational workflow state |
| `Approved_By` | Text / display identity | Set by reviewer identity on approval/rejection; not a separate normalized User_ID field. | Historical actor metadata |
| `Notes` | Text | Optional narrative evidence. | Historical evidence |
| `Submitted_By_Email` | Text / normalized email | Set from authenticated Team Member context; for privileged updates it may be preserved or supplied by payload. | Identity/audit metadata |

### Progress_Updates target contract

| Log type | Project_ID | Main_WBS_ID | Sub_WBS_ID | Activity_ID |
|---|---|---|---|---|
| Activity leaf | Required | Required | Required | Blank |
| Task under Activity | Required | Required | Required | Required |
| Direct Module Task | Required | Required | Blank | Required |

### Progress_Updates source contract findings

- Submission is evidence-only. `apiSaveProgressLogLocked_` writes the log and its primary audit; it does not update schedule progress. Application occurs only through the separately permission-checked review endpoint.
- New log ID is generated as LOG sequence. Log_Date defaults to today; Quantity_Accomplished defaults to 0; Reported_Progress_Pct defaults to 0 and is clamped to 0–100.
- Target references are checked against the same Project. Sub_WBS_ID requires Main_WBS_ID and must belong to it. Activity_ID must resolve to a Task in the same Project and match the selected Module/Activity path.
- Activity-only logs are permitted only while the Activity has no active Tasks. A Task-bearing Activity uses Task-level logs. Direct Module Tasks must have blank Sub_WBS_ID and populated Activity_ID.
- Completed/Closed Tasks or Tasks with Actual_Progress >=100 are rejected as new log targets; only Not Started or In Progress Tasks can be selected.
- Project Team Members may edit only their own unreviewed logs. Reviewed logs cannot be edited by Team Members. Approval/rejection requires `Progress.approve`.
- Applying an approved log is idempotent by Log_ID using existing Audit_Logs. A log older than the latest applied log date for the same target is skipped. The log is applied as a cumulative snapshot.
- Application updates Actual_Progress and status; Task targets may also update Actual_Quantity when the logged quantity is positive. Actual_Start_Date is set if absent and progress becomes positive; Actual_Finish_Date is set if absent and progress reaches 100. Activity-scope quantity remains evidence only because Activity has no quantity columns.
- If an Activity-only log is approved after Tasks have been added, it remains historical evidence and is not applied to Task-derived Activity progress.
- Invalid Log_Date can be saved as evidence but cannot be applied until it is a valid YYYY-MM-DD date. This distinction should remain explicit in UI/API validation.
- The import validation path checks Project, Module, Activity and Task references for imported Progress_Updates. Import writer parity, review-state trust and rollback remain open audit items.

## 3. Project_Baselines — 8 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Baseline_ID` | Text ID | Generated as BL sequence for each new baseline. | Essential |
| `Project_ID` | Text foreign key | Required; baseline is scoped to one Project. | Essential relationship |
| `Revision_Number` | Number / integer | Automatically set to one greater than the maximum existing revision for the Project. | Historical revision metadata |
| `Baseline_Name` | Text | Defaults to `Baseline Rev N` when blank. | Historical label |
| `Approved_By` | Text / display identity | Set from the authenticated approver (name and email). | Historical approval metadata |
| `Approved_Date` | Date string | Set to current script-timezone date at creation. | Historical approval metadata |
| `Snapshot_JSON` | JSON text | Captures `capturedAt`, Project-scoped Module rows, Activity rows, Task rows and active Schedule_Dependencies rows. | Historical immutable snapshot |
| `Remarks` | Text | Optional; blank allowed. | Historical note |

### Project_Baselines source contract findings

- Creation requires `WBS_Schedule.approve`.
- Revision number is computed as max existing Project revision + 1. Baseline ID is generated as BL sequence.
- The snapshot captures all Module, Activity and Task rows belonging to the Project, including archived rows (the current snapshot filters by Project_ID but does not filter Is_Archived). Only active Schedule_Dependencies rows are captured.
- Snapshot JSON contains a capturedAt timestamp but no explicit schema-version marker in the current builder. The baseline row itself has no separate Created_At/Updated_At fields.
- The current create path appends a baseline row and an audit entry. No ordinary edit path for a baseline was identified in the inspected source; generic import/restore and any external consumer remain to be checked.
- Baselines are historical reference points, not a live mirror of the current WBS. Do not rewrite old Snapshot_JSON when field aliases or current WBS structure evolve.

## 4. Cross-table relationship rules

1. Schedule_Dependencies predecessor/successor references must resolve to active Task records in the same Project; self-links, invalid type/lag, duplicate/multiple relations and cycles are rejected or surfaced for reconciliation.
2. Progress_Updates target identifiers must form exactly one supported target combination: Activity leaf, Task under Activity, or direct Module Task. The target and parent chain must belong to the same Project.
3. Project_Baselines snapshot arrays are project-scoped. Archived WBS rows are retained in snapshots; dependency rows are limited to active relations.
4. Task dependency mirrors are not an independent source of truth. A legacy mirror-only relation remains visible for review and is not migrated automatically.
5. Progress log records are evidence; approved application changes current execution state and is recorded separately in Audit_Logs.

## 5. Open checks

1. Verify dependency import writer behavior and rollback, including duplicate ID and dependency edge conflicts.
2. Confirm whether one active predecessor per successor is a permanent business rule or a current UI limitation.
3. Confirm whether blank Is_Active in Schedule_Dependencies must remain active for all legacy records or should be handled by a future explicit migration.
4. Validate Log_Date at submission or preserve the current evidence-first model; ensure the UI explains that an invalid date blocks application.
5. Review privileged caller handling of Submitted_By and Submitted_By_Email to ensure audit identity remains authoritative without changing existing role behavior.
6. Confirm Quantity_Accomplished nonnegative/integer/decimal rules and whether a zero quantity should preserve current Task Actual_Quantity (current apply path does).
7. Validate baseline snapshot schema/version compatibility, archived-row inclusion and the absence of a baseline update path across import/export/restore.
8. Trace audit retention, report/export consumers and any external/manual use before changing any historical field or snapshot structure.

## 6. Validation status

- Header names/order: exact match to supplied sample for all three tables (Schedule_Dependencies 12; Progress_Updates 13; Project_Baselines 8).
- Current create/review/apply, dependency projection/synchronization, baseline capture and import validation source paths inspected.
- No source code, schema, workbook header, row, formula or historical record was changed.
- No live Sheet/runtime/browser/identity acceptance, migration, deployment, merge or paid service was used.

**Disposition:** Initial source-backed field contracts are documented. WP-SI02 remains In Progress; import/export/restore parity, external consumers, and field-level validation edge cases remain open.
