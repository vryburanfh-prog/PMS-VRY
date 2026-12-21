# WP-SI02 — Activity and Task Field Contract Inventory
**Status:** Initial source-backed inventory; Activity predecessor and residual historical-field checks open  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** `Activity` (physical Sub WBS / Activity) and `Task` (physical execution Task)

This inventory follows the approved user-facing hierarchy Project → Module → Activity → Task. Physical names remain unchanged: `Activity` is the Activity node; `Task` is the Task execution table. Do not rename a physical tab/column based on legacy field labels.

## 1. Activity — 31 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Sub_WBS_ID` | Text ID | Generated as ACT sequence for new Activity; persisted key required. | Essential |
| `Project_ID` | Text foreign key | Required; Activity must belong to an existing Project. | Essential relationship |
| `Parent_Main_WBS_ID` | Text foreign key | Required; must reference an active Module in the same Project. | Essential relationship |
| `Task_Name` | Text | Required by API; this is the current Activity label despite the legacy field name. | Essential |
| `Task_Description` | Text | Optional; current Activity description field. | Operational |
| `Responsible_Person` | Text / person reference | Optional free text. | Operational / identity reference |
| `WBS_Weight` | Number / percentage-like weight | Numeric conversion; defaults to 0. Used as Activity-child weight/fallback and in manual sibling allocation. | Operational calculation input |
| `Baseline_Start_Date` | Date | Optional date string. | Operational schedule input |
| `Baseline_Finish_Date` | Date | Optional date string. | Operational schedule input |
| `Baseline_Duration` | Number / days | Explicit numeric value accepted; otherwise calculated from baseline date pair. | Derived / operational override |
| `Actual_Start_Date` | Date | Optional date string. | Operational schedule input |
| `Actual_Finish_Date` | Date | Optional date string. | Operational schedule input |
| `Actual_Duration` | Number / days | Explicit numeric value accepted; otherwise calculated from actual date pair. | Derived / operational override |
| `Predecessor_Activity` | Text relationship ID | Persisted by Activity save and read by Gantt display; no current predecessor selector is present in the Activity form inspected. | Compatibility / Uncertain relationship |
| `Dependency_Type` | Controlled text | Activity save defaults to `FS`; Activity form exposes FS, SS, FF, SF. Separate from canonical Task dependency rows. | Operational / Uncertain relationship |
| `Lag_Or_Lead` | Number / days | Numeric conversion; defaults to 0; Activity form exposes signed lag/lead days. | Operational / Uncertain relationship |
| `Planned_Progress` | Number, 0–100 | Defaults to 0. Editable in Leaf Activity mode; derived from Tasks in Task-bearing mode. | Operational / Derived conditional |
| `Actual_Progress` | Number, 0–100 | Defaults to 0. Editable in Leaf Activity mode; derived from Tasks in Task-bearing mode. | Operational / Derived conditional |
| `Status` | Controlled text | Defaults to `Not Started`; Activity status is user-managed in Leaf Activity mode and derived from active Tasks in Task-bearing mode. | Operational / Derived conditional |
| `Is_Archived` | Boolean-like flag | New Activity writes `FALSE`; archive/restore uses WBS lifecycle APIs. | Operational lifecycle |
| `Remarks` | Text | Optional; current Activity form exposes remarks. | Operational |
| `WBS_Code` | Text code | Defaults to `Sub_WBS_ID`; duplicate active code under the same Project/Module is rejected. | Operational secondary identifier |
| `WBS_Level` | Number | Server writes constant 2 for Activity. | Compatibility / derived metadata |
| `WBS_Type` | Text | Server writes constant `Sub WBS`. | Compatibility / derived metadata |
| `Sequence` | Number | Numeric conversion; defaults to 0; not exposed in current Activity form. | Compatibility / ordering metadata |
| `Parent_WBS_ID` | Text reference | Server mirrors `Parent_Main_WBS_ID`. | Compatibility / relationship mirror |
| `Description` | Text | Populated from explicit `Description`, otherwise `Task_Description`; no separate current UI control. | Compatibility / alias |
| `Created_By` | Text / actor | Server sets actor on insert and preserves on update. | Historical metadata |
| `Created_Date` | Date-time | Server sets on insert and preserves on update. | Historical metadata |
| `Updated_By` | Text / actor | Server sets actor on save. | Historical metadata |
| `Updated_Date` | Date-time | Server sets on save. | Historical metadata |

### Activity source contract findings

- Activity creation requires Project_ID, Parent_Main_WBS_ID and Task_Name; the parent Module must exist, belong to the same Project and be active.
- New Activity IDs are generated as ACT sequence IDs. WBS_Code defaults to the ID and must be unique among active Activities under the same Module.
- The current Activity form exposes Module parent, Activity name, owner, weight, baseline dates, dependency type/lag, planned/actual progress, status, actual dates and remarks. It does not expose a separate predecessor selector.
- Activity predecessor data is still persisted from `Predecessor_Activity` and Gantt reads it for display. Its current write/read authority and relationship validation are not fully reconciled. Do not merge it into Task `Schedule_Dependencies` semantics by assumption.
- Activity has no Target_Quantity / Actual_Quantity fields in the current schema. Activity-leaf Progress Log quantity remains evidence in `Progress_Updates`; it is not stored as an Activity quantity.
- Leaf Activity mode: Activity progress is the execution source when there are zero active child Tasks. Task-bearing mode: Activity planned/actual progress and status are derived from its active Tasks. Direct Activity progress writes are rejected when Task-bearing.
- Reparenting an Activity checks child Task Project_ID and Main_WBS_ID consistency; the child Task Main_WBS_ID references are updated and audited as part of the guarded reparent operation.
- Activity creation writes `Is_Archived = FALSE`; its generic Parent_WBS_ID mirrors Parent_Main_WBS_ID. WBS_Level and WBS_Type are fixed server metadata.

## 2. Task — 31 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Activity_ID` | Text ID | Generated as TSK sequence for a new Task; persisted key required. | Essential |
| `Project_ID` | Text foreign key | Required; cross-Project Task migration is rejected. | Essential relationship |
| `Main_WBS_ID` | Text foreign key | Required; must reference an active Module in the same Project. | Essential relationship |
| `Sub_WBS_ID` | Text foreign key, conditionally blank | Optional. Blank means a valid direct Module→Task child; nonblank must reference an active Activity under the same Module/Project. | Essential conditional relationship |
| `Activity_Name` | Text | Required by API; current Task label despite the legacy generic Activity_ID key. | Essential |
| `Responsible_Person` | Text / person reference | Optional free text. | Operational / identity reference |
| `Activity_Weight` | Number / percentage-like weight | Numeric conversion; defaults to 0. Used for manual sibling weighting and fallback weight basis. | Operational calculation input |
| `Target_Quantity` | Number | Numeric conversion; defaults to 0. Positive value supplies quantity-based weight and progress denominator. | Operational calculation input |
| `Actual_Quantity` | Number | Numeric conversion; defaults to 0. Positive value with positive target supplies effective quantity-derived actual progress. | Operational execution input |
| `Unit_Of_Measure` | Text | Optional free text; Task form exposes unit label. | Operational |
| `Baseline_Start_Date` | Date | Optional date string. | Operational schedule input |
| `Baseline_Finish_Date` | Date | Optional date string; used with actual/forecast finish to calculate schedule variance. | Operational schedule input |
| `Baseline_Duration` | Number / days | Explicit numeric value accepted; otherwise calculated from baseline date pair. Used as duration-based weight basis when positive. | Derived / operational override |
| `Forecast_Start_Date` | Date | Optional; defaults to Baseline_Start_Date when omitted. Used by Gantt/read projections. | Operational schedule input / derived default |
| `Forecast_Finish_Date` | Date | Optional; defaults to Baseline_Finish_Date when omitted. Used for schedule variance when actual finish is blank. | Operational schedule input / derived default |
| `Actual_Start_Date` | Date | Optional; may be populated through execution/progress workflows. | Operational execution input |
| `Actual_Finish_Date` | Date | Optional; used as preferred finish for schedule variance when present. | Operational execution input |
| `Actual_Duration` | Number / days | Present in the physical schema and populated in one sample row, but omitted from the current Task save record and not read by current Task/Gantt consumers identified in this pass. | Historical / Compatibility / Uncertain |
| `Planned_Progress` | Number, 0–100 | Defaults to 0 in Task save. Raw planned progress is consumed by the roll-up. | Operational execution input |
| `Actual_Progress` | Number, 0–100 | Defaults to 0 in Task save. Persisted raw value is retained; quantity method may project an effective ratio without rewriting this field. | Operational input / Derived projection |
| `Schedule_Variance_Days` | Number / days | Derived from Baseline_Finish_Date and Actual_Finish_Date, falling back to Forecast_Finish_Date. | Derived |
| `Is_Critical` | Boolean-like flag | Task form checkbox; server stores `TRUE` or `FALSE`. | Operational schedule flag |
| `Status` | Controlled text | Defaults to `Not Started`; Task form currently exposes Not Started, In Progress, Completed, Delayed. | Operational workflow state |
| `Is_Archived` | Boolean-like flag | Current Task save record omits the field for new rows; blank is treated as active because active-row filters exclude only explicit TRUE. Sample Task rows are blank in this column. | Operational lifecycle / Uncertain default |
| `Remarks` | Text | Optional; API save preserves the field, though current Task form does not expose a dedicated remarks control in the inspected form. | Operational / compatibility |
| `Sub_Sub_WBS_ID` | Text legacy hierarchy reference | Blank in the sample Task rows; no current literal app/test consumer outside schema manifest. Historical Audit_Logs before/after JSON snapshots retain it. | Historical + Compatibility / Uncertain |
| `Predecessor_ID` | Text Task ID | Compatibility mirror of canonical `Schedule_Dependencies.Predecessor_ID`; normalized relation is written to Schedule_Dependencies. | Compatibility |
| `Dependency_Type` | Controlled text | Defaults to `FS`; compatibility mirror of canonical dependency type. | Compatibility |
| `Lag_Or_Lead_Days` | Number / whole days | Defaults to 0; canonical dependency validator requires a finite whole number. Task column is a compatibility mirror. | Compatibility |
| `Created_By_Email` | Text / actor identity | Set by server on create; preserved on update. | Historical metadata |
| `Updated_By_Email` | Text / actor identity | Set by server on save. | Historical metadata |

### Task source contract findings

- The current Task form requires a parent Module and Task Name. Parent Activity is explicitly optional, supporting the approved direct Module→Task compatibility path.
- Task save requires Project_ID, Activity_Name and Main_WBS_ID. If Sub_WBS_ID is nonblank, the Activity must be active, in the same Project and under the selected Module. An invalid nonblank Sub_WBS_ID is an orphan, not a direct Task.
- New Task IDs are generated as TSK sequence IDs. The Task record's primary key is physically named `Activity_ID`; do not rename it during this audit.
- The Task save record writes baseline/forecast/actual date fields, Baseline_Duration, progress, weight, quantities, status, critical flag, schedule variance and actor metadata. It does not currently write Task.Actual_Duration, Task.Sub_Sub_WBS_ID or Task.Is_Archived.
- Blank Task.Is_Archived is treated as active by current parent-chain and active-row filters. The supplied sample has all Task Is_Archived cells blank. This is a de facto blank-as-active contract that requires explicit confirmation before any normalization.
- Canonical dependency relations are stored in `Schedule_Dependencies`; Task predecessor columns are compatibility mirrors. SI-D05 prevents ambiguous/cyclic relation sets from being silently chosen or repaired.
- For Quantity-Based Accomplishment, when Target_Quantity and Actual_Quantity are positive, effective actual progress is Actual_Quantity / Target_Quantity × 100, capped at 100. Otherwise raw Actual_Progress is used. A Completed Task with zero actual receives the existing 100% projection for non-manual methods. The raw stored Actual_Progress is not rewritten.
- Effective weight basis is: manual Activity_Weight; else positive Target_Quantity for quantity method; else positive Baseline_Duration for duration method; else positive Activity_Weight; else unit weight 1. Manual sibling weights are not auto-normalized.
- Orphan Tasks are retained, diagnosed and excluded from valid roll-up. Valid direct Module Tasks remain included.

## 3. Relationship and execution-state rules

| Relationship | Contract |
|---|---|
| Activity → Project | Required Project_ID; Activity parent Module must be in the same Project. |
| Activity → Module | Required Parent_Main_WBS_ID; parent must be active. |
| Task → Project | Required Project_ID; cross-Project migration is rejected. |
| Task → Module | Required Main_WBS_ID; parent must be active and in the same Project. |
| Task → Activity | Optional Sub_WBS_ID. Blank is a valid direct Module→Task link. Nonblank must resolve to an active Activity under the same Module and Project. |
| Task → predecessor | Canonical active relation in Schedule_Dependencies; predecessor/successor IDs reference Task Activity_ID. |
| Activity → predecessor | Legacy Activity.Predecessor_Activity field remains separately displayed; current canonical authority/validation is unresolved. |

Activity execution mode is determined by the count of non-archived Tasks whose Sub_WBS_ID matches the Activity:
- zero active Tasks: Activity is the execution leaf and its own progress is authoritative;
- one or more active Tasks: Task rows own progress; Activity progress/status are derived;
- a cancelled but non-archived Task still counts as active for mode detection;
- archived Tasks do not make an Activity Task-bearing;
- invalid nonblank Task parent references are orphans, not direct Module Tasks.

## 4. Open checks

1. Confirm the Task blank-as-active `Is_Archived` behavior is the intended long-term contract or merely a legacy default; no normalization is proposed.
2. Determine whether Task.Actual_Duration has a historical or external consumer and whether the one populated sample value is meaningful.
3. Confirm whether Activity.Predecessor_Activity is a separate Activity-level dependency, a compatibility display field or stale data; do not merge with Task Schedule_Dependencies without a separate approved decision.
4. Confirm Task Remarks writer/UI behavior and whether the field is intentionally API/import-only.
5. Confirm allowed numeric ranges and integer/decimal rules for weights, quantities, duration, lag/lead and progress across direct API/import paths.
6. Trace archive/restore/delete/reparent, Progress_Updates application, baseline snapshots, reports, Gantt, exports and generic row serialization for all 62 fields.
7. Verify no legacy field is silently dropped by import/export or baseline snapshots.

## 5. Validation status

- Header names/order: exact match to supplied sample for Activity (31) and Task (31).
- Source save, parent validation, execution-mode, dependency projection, roll-up and Gantt consumers inspected.
- Sample type/blank metadata inspected without reproducing row values.
- No application source code, schema, workbook header, row, formula or historical record was changed.
- No live Sheet/runtime/browser/identity acceptance, migration, deployment, merge or paid service was used.

**Disposition:** Initial source-backed field contract is documented. This is not final WP-SI02 closure; dependency/Activity predecessor parity, field-level consumer completeness, import/export and external/historical semantics remain open.
