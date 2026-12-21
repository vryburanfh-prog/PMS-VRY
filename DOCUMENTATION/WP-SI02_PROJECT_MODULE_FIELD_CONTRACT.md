# WP-SI02 — Project and Module Field Contract Inventory
**Status:** Initial source-backed inventory; remaining type/blank/consumer checks open  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** `Projects` and `Module` (the physical Main WBS table)

This is the first table-level field contract slice under WP-SI02. It is based on the current `DatabaseSchema.gs` manifest, `Code.gs` create/update/save APIs, `Database.gs` roll-up and migration paths, and current Project Register / WBS forms in `index.html`. It does not infer the live workbook schema from the sample.

## 1. Projects — 27 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Project_ID` | Text ID | Generated as PRJ sequence if caller omits it; duplicate check before insert. Persisted key is required. | Essential |
| `Project_Name` | Text | Required; blank rejected by server. | Essential |
| `Client` | Text | Optional; blank allowed. | Operational |
| `Project_Description` | Text | Optional; blank allowed. | Operational |
| `Project_Category` | Text / category | Defaults to `General`; current UI/API enum completeness needs confirmation. | Operational |
| `Project_Manager` | Text / owner reference | Defaults to authenticated user's email if omitted; not a normalized User_ID foreign key. | Operational / identity reference |
| `Project_Team` | Text | Optional free text in the current record builder. | Operational |
| `Project_Location` | Text | Optional free text. | Operational |
| `Contract_Value` | Number / currency amount | Numeric conversion; defaults to 0 when omitted/blank. Currency is a separate field. | Operational |
| `Approved_Budget` | Number / currency amount | Numeric conversion; defaults to 0 when omitted/blank. | Operational |
| `Currency` | Text / currency code | Defaults to `USD`; currency-code validation/precision policy remains to be confirmed. | Operational |
| `Contract_Start_Date` | Date | Optional date string; blank allowed. | Operational |
| `Contract_Completion_Date` | Date | Optional date string; blank allowed. | Operational |
| `Actual_Start_Date` | Date | Optional date string; blank allowed. | Operational |
| `Forecast_Completion_Date` | Date | Optional; defaults to `Contract_Completion_Date` when omitted. | Operational / derived default |
| `Actual_Completion_Date` | Date | Optional date string; blank allowed. | Operational |
| `Progress_Method` | Controlled text enum | Defaults to `Approved Activity Weights`; server validates approved methods. A genuine non-default method change requires `WBS_Schedule.edit`; alias-only/blank changes preserve stored legacy labels. | Operational configuration |
| `Overall_Planned_Progress` | Number, 0–100 | WBS-derived output; creation defaults to 0 only when omitted. Direct create/update overrides are rejected by SI-D02. | Derived |
| `Overall_Actual_Progress` | Number, 0–100 | WBS-derived output; creation defaults to 0 only when omitted. Direct create/update overrides are rejected by SI-D02. | Derived |
| `Project_Status` | Controlled text | Defaults to `Planning`; current Project Register UI options: Planning, Active, On Hold, Delayed, Completed. | Operational workflow state |
| `Project_Health` | Controlled text | Defaults to `On Track`; current UI options: On Track, At Risk, Critical. | Operational assessment |
| `Priority` | Controlled text | Defaults to `Medium`; current UI options: Low, Medium, High, Critical. | Operational assessment |
| `Is_Archived` | Boolean-like flag | New Project defaults to `FALSE`; archive/restore lifecycle is managed by the server. | Operational lifecycle |
| `Remarks` | Text | Optional; blank allowed. | Operational |
| `Created_At` | Date / timestamp | Set by server at creation. | Historical metadata |
| `Updated_At` | Timestamp | Set by server on create/update and WBS roll-up writes. | Historical metadata |
| `WBS_Hierarchy_Depth` | Numeric configuration | Create path clamps a supplied value to 1–3; legacy migration fills blank values with 2. No active UI control; legacy depth-save endpoint always reports fixed depth 2; active dashboard is documented as fixed two-tier. Sample has a date-format/type inconsistency. | Compatibility / Uncertain |

### Projects source contract findings

- Project Register update allowlist excludes `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Is_Archived`, `WBS_Hierarchy_Depth`, and server-managed timestamps. Direct overall-progress writes fail before row mutation.
- `Progress_Method` is the only Project field with an additional WBS permission gate on genuine change.
- Project creation writes the Project row, then a creator `Project_Assignments` row, then the primary audit. Partial-failure audit/readback paths exist; the sequence is not a database transaction.
- The Project Register UI explains that overall progress is derived from the approved WBS and no longer exposes editable overall-progress inputs.
- `WBS_Hierarchy_Depth` is not a settled operational contract. Do not use it to infer or change the approved Project → Module → Activity → Task model.

## 2. Module — 27 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Main_WBS_ID` | Text ID | Generated as MOD sequence for a new Module; persisted key required. | Essential |
| `Project_ID` | Text foreign key | Required; Module must belong to an existing Project and caller must have scoped WBS authorization. | Essential relationship |
| `Module_Name` | Text | Required; blank rejected. | Essential |
| `Module_Description` | Text | Optional; blank allowed. | Operational |
| `Responsible_Team_Lead` | Text / person reference | Optional free text; not a normalized User_ID foreign key. | Operational / identity reference |
| `WBS_Weight` | Number / percentage-like weight | Numeric conversion; defaults to 0. Used as a progress-weight input/fallback; manual weighting applies sibling-allocation validation. | Operational calculation input |
| `Baseline_Start_Date` | Date | Optional date string. | Operational schedule input |
| `Baseline_Finish_Date` | Date | Optional date string. | Operational schedule input |
| `Baseline_Duration` | Number / days | Explicit numeric value accepted; otherwise calculated from baseline start/finish dates. | Derived / operational override |
| `Actual_Start_Date` | Date | Optional date string. | Operational schedule input |
| `Actual_Finish_Date` | Date | Optional date string. | Operational schedule input |
| `Actual_Duration` | Number / days | Explicit numeric value accepted; otherwise calculated from actual start/finish dates. | Derived / operational override |
| `Planned_Progress` | Number, 0–100 | Initialized from payload/default 0, then written by WBS roll-up from child Activities and direct Tasks. Not an independent Project Register input. | Derived |
| `Actual_Progress` | Number, 0–100 | Initialized from payload/default 0, then written by WBS roll-up from child Activities and direct Tasks. | Derived |
| `Status` | Controlled text | Defaults to `Not Started`; current Module form options include Not Started, In Progress, Completed, Delayed. Parent status is recalculated from active children, with explicit empty-parent status preservation rules. | Derived / operational workflow |
| `Is_Archived` | Boolean-like flag | New Module defaults to `FALSE`; archive/restore is controlled by WBS lifecycle APIs. | Operational lifecycle |
| `Remarks` | Text | Optional; current Module form exposes remarks. | Operational |
| `WBS_Code` | Text code | Defaults to `Main_WBS_ID`; duplicate active code within the same Project is rejected. | Operational secondary identifier |
| `WBS_Level` | Number | Server writes constant 1 for Module. | Compatibility / derived metadata |
| `WBS_Type` | Text | Server writes constant `Main WBS`. | Compatibility / derived metadata |
| `Sequence` | Number | Numeric conversion; defaults to 0. Current UI does not expose it. | Compatibility / ordering metadata |
| `Parent_WBS_ID` | Text reference | Server writes blank for a Module; active hierarchy parent is the Project via `Project_ID`. | Compatibility metadata |
| `Description` | Text | Populated from explicit `Description`, otherwise `Module_Description`; current UI does not expose a separate generic Description control. | Compatibility / alias |
| `Created_By` | Text / actor | Server sets authenticated actor on insert and preserves existing value on update. | Historical metadata |
| `Created_Date` | Date-time | Server sets on insert and preserves on update. | Historical metadata |
| `Updated_By` | Text / actor | Server sets authenticated actor on save. | Historical metadata |
| `Updated_Date` | Date-time | Server sets on save. | Historical metadata |

### Module source contract findings

- Current UI labels this physical `Module` row as a Module at WBS Level 1. The required business inputs are Module Name and Project; dates, lead, weight, status and remarks are optional controls.
- `WBS_Code` is an active secondary uniqueness key within a Project, defaulting to `Main_WBS_ID`; it is not safe to treat it as unused.
- `WBS_Level` and `WBS_Type` are server-set constants. `Parent_WBS_ID` is blank at Module level; the current hierarchy does not use it as the Module's Project link.
- `Description` is populated as a generic alias of `Module_Description`; exact external/report consumers remain to be checked.
- `Planned_Progress`, `Actual_Progress` and parent `Status` are recalculated from child Activities and valid direct Module Tasks. Manual weighting stages Module changes without automatic recalculation until explicit Project recalculation.
- Module baseline/actual durations are computed from date pairs when no explicit numeric duration is provided.

## 3. Open checks before these two tables can be marked complete

1. Validate exact Project field type/requiredness behavior for import and non-UI API callers, not just the current form.
2. Establish allowed date ordering and whether Contract/Forecast/Actual dates may legitimately be blank or out of order.
3. Confirm currency precision/rounding and whether Contract_Value and Approved_Budget are independent or linked by a business rule.
4. Reconcile `WBS_Hierarchy_Depth` with the fixed-depth endpoint and current WBS architecture; preserve its physical values until an approved decision exists.
5. Trace `Description`, `WBS_Code`, `Sequence`, `WBS_Level`, `WBS_Type`, `Parent_WBS_ID` and audit metadata through every report/export/restore/import consumer.
6. Verify manual weight validation, zero-weight behavior, cancelled/empty-child status handling and Module-to-Project roll-up for every approved weighting method.
7. Confirm whether Project Manager and Responsible Team Lead are display-only free text or should be resolved to normalized identity references. No new FK is proposed here.

## 4. Validation status

- Header names/order: exact match to the supplied sample for both tables (Projects 27 headers; Module 27 headers).
- Source writers/readers: primary create/update/save and roll-up paths inspected.
- Sample cell values were not reproduced in this report.
- No source code, schema, workbook header, row, formula or historical record was changed.
- No live Sheet/runtime/browser/identity acceptance, migration, deployment, merge or paid service was used.

**Disposition:** Initial source-backed field contract is documented. This is not final WP-SI02 closure; cross-consumer, import/export, historical and relationship validation remains open.
