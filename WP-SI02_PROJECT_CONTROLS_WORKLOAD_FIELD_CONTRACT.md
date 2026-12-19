# WP-SI02 — Project Controls and Team Workload Field Contract Inventory
**Status:** Initial source-backed inventory; server-side validation and WBS-reference gaps identified  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** Milestones (12), Deliverables (14), Permits (17), Risks (16), Issues (15), Repository_Links (10), Approvals (15), Team_Workload (15) — 114 fields

## 1. Project Controls registry architecture

The seven Project Controls registries (Milestones, Deliverables, Permits, Risks, Issues, Repository_Links and Approvals) share `CONTROLS_REGISTRY_CONFIG` and generic get/save/delete APIs. The configuration declares each table's ID column and optional WBS reference column names. The generic save API:
- requires a Project_ID argument and module permission;
- generates the record ID and overwrites Project_ID from the scoped argument;
- copies the supplied payload after removing `_rowIndex`;
- computes Risk_Rating for Risks and normalizes Repository_URL to add `https://` when absent;
- does not currently enforce the configured WBS reference columns, required fields, field allowlists, enum values, date formats or numeric ranges server-side;
- hard-deletes registry rows on delete and writes a before-image to Audit_Logs.

The current UI has required-field flags and select options, but those client-side controls are not a substitute for server-side validation. The unused WBS reference config in the generic save path is a confirmed source-level integrity gap for follow-up, not a fix authorized by this inventory.

## 2. Milestones — 12 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Milestone_ID` | Text ID | Generated MLS sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Main_WBS_ID` | Text Module ID | Optional UI WBS reference; no generic save validation. | Operational / Uncertain relationship |
| `Sub_WBS_ID` | Text Activity ID | Optional UI WBS reference; no generic save validation. | Operational / Uncertain relationship |
| `Milestone_Name` | Text | Required in UI; generic API does not enforce. | Essential |
| `Description` | Text | Optional. | Operational |
| `Baseline_Date` | Date | Optional date input; no server date validation. | Operational schedule |
| `Forecast_Date` | Date | Optional date input; used for overdue alert calculation. | Operational schedule |
| `Actual_Date` | Date | Optional date input. | Operational schedule |
| `Responsible_Person` | Text / person | Optional free text. | Operational identity reference |
| `Milestone_Status` | Enum-like text | UI: Pending, In Progress, Completed, Delayed, Missed; API does not enforce enum. | Operational workflow |
| `Remarks` | Text | Optional. | Operational |

## 3. Deliverables — 14 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Deliverable_ID` | Text ID | Generated DEL sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Main_WBS_ID` | Text Module ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Sub_WBS_ID` | Text Activity ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Deliverable_Description` | Text | Required in UI; API does not enforce. | Essential |
| `Responsible_Person` | Text / person | Optional free text. | Operational identity reference |
| `Revision_Number` | Text | UI explicitly declares text and uses labels such as `Rev 0`; sample contains both text and numeric values. | Operational text |
| `Internal_Submission_Date` | Date | Optional; no server date validation. | Operational schedule |
| `Client_Submission_Date` | Date | Optional; no server date validation. | Operational schedule |
| `Actual_Submission_Date` | Date | Optional; no server date validation. | Operational schedule |
| `Approval_Status` | Enum-like text | UI options: Not Submitted, Under Internal Review, Submitted to Client, Approved, Approved with Comments, Rejected; API does not enforce enum. | Operational workflow |
| `General_Status` | Text / status | Optional; API does not enforce enum. | Operational workflow |
| `Priority` | Text / priority | Optional; API does not enforce enum. | Operational assessment |
| `Remarks` | Text | Optional. | Operational |

## 4. Permits — 17 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Permit_ID` | Text ID | Generated PMT sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Permit_Name` | Text | Required in UI; API does not enforce. | Essential |
| `Permit_Category` | Text | Optional free text. | Operational |
| `Government_Agency` | Text | Optional free text. | Operational |
| `Related_Main_WBS_ID` | Text Module ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Related_Sub_WBS_ID` | Text Activity ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Responsible_Person` | Text / person | Optional free text. | Operational identity reference |
| `Submission_Date` | Date | Optional date. | Operational schedule |
| `Required_Documents` | Text / list narrative | Optional. | Operational evidence |
| `Pending_Requirements` | Text / list narrative | Optional. | Operational evidence |
| `Expected_Approval_Date` | Date | Optional; used in permit alert logic. | Operational schedule |
| `Actual_Approval_Date` | Date | Optional. | Operational schedule |
| `Validity_Start_Date` | Date | Optional. | Operational compliance |
| `Expiration_Date` | Date | Optional; used to identify expired permits. | Operational compliance |
| `Permit_Status` | Enum-like text | UI options: Not Started, Preparing Docs, Submitted, Under Review, Approved, Issued, Expired, Rejected; API does not enforce enum. | Operational workflow |
| `Remarks` | Text | Optional. | Operational |

## 5. Risks — 16 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Risk_ID` | Text ID | Generated RSK sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Related_Main_WBS_ID` | Text Module ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Related_Sub_WBS_ID` | Text Activity ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Risk_Description` | Text | Required in UI; API does not enforce. | Essential |
| `Risk_Cause` | Text | Optional. | Operational |
| `Potential_Impact` | Text | Optional narrative. | Operational |
| `Probability` | Numeric/label 1–5 | Risk matrix accepts numeric and textual aliases; invalid/blank values currently fall back to 3 in rating calculation. | Operational / Uncertain validation |
| `Impact_Level` | Numeric/label 1–5 | Same mapping/fallback behavior as Probability. | Operational / Uncertain validation |
| `Risk_Rating` | Derived score/band text | Recomputed on every generic Risk save as Probability × Impact_Level with Low/Medium/High/Critical band. Invalid values default to 3 before calculation. | Derived |
| `Mitigation_Plan` | Text | Optional. | Operational response |
| `Contingency_Plan` | Text | Optional. | Operational response |
| `Risk_Owner` | Text / person | Optional free text. | Operational identity reference |
| `Target_Resolution_Date` | Date | Optional; no server date validation. | Operational schedule |
| `Current_Status` | Text / status | Optional; no server enum validation. | Operational workflow |
| `Remarks` | Text | Optional. | Operational |

## 6. Issues — 15 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Issue_ID` | Text ID | Generated ISS sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Related_Main_WBS_ID` | Text Module ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Related_Sub_WBS_ID` | Text Activity ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Issue_Subject` | Text | Required in UI; API does not enforce. | Essential |
| `Issue_Description` | Text | Optional narrative. | Operational |
| `Impact` | Text | Optional narrative. | Operational |
| `Responsible_Person` | Text / person | Optional free text. | Operational identity reference |
| `Course_Of_Action` | Text | Optional. | Operational response |
| `Corrective_Action` | Text | Optional. | Operational response |
| `Due_Date` | Date | Optional; used in overdue alert calculation. | Operational schedule |
| `Resolution_Date` | Date | Optional. | Operational schedule |
| `Issue_Status` | Enum-like text | UI options: Open, In Progress, Escalated, Resolved, Closed; API does not enforce enum. | Operational workflow |
| `Priority` | Enum-like text | UI options include Low, Medium, High, Critical; API does not enforce enum. | Operational assessment |
| `Remarks` | Text | Optional. | Operational |

## 7. Repository_Links — 10 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Repository_ID` | Text ID | Generated REP sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Related_Main_WBS_ID` | Text Module ID | Optional WBS reference; no server validation. | Operational / Uncertain relationship |
| `Repository_Name` | Text | Required in UI; API does not enforce. | Essential |
| `Description` | Text | Optional. | Operational |
| `Repository_URL` | URL text | Required in UI; API only prepends https:// if no http(s) prefix. No full URL parse or domain/access validation. | Operational external reference |
| `Cloud_Storage_Provider` | Text | Optional. | Operational |
| `Responsible_Person` | Text / person | Optional free text. | Operational identity reference |
| `Access_Classification` | Text / classification | Optional; no server enum validation. | Operational security metadata |
| `Remarks` | Text | Optional. | Operational |

## 8. Approvals — 15 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Approval_ID` | Text ID | Generated APR sequence. | Essential |
| `Project_ID` | Text FK | Set from scoped API argument. | Essential relationship |
| `Approval_Category` | Enum-like text | UI options include Design/Technical, Budget/Change Order, Schedule Baseline, Procurement/Award, Contractual, Other; API does not enforce enum. | Operational workflow category |
| `Approval_Description` | Text | Required in UI; API does not enforce. | Essential |
| `Related_Main_WBS_ID` | Text Module ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Related_Sub_WBS_ID` | Text Activity ID | Optional WBS reference; not server-validated by generic save. | Operational / Uncertain relationship |
| `Requesting_Person` | Text / person | Optional free text. | Operational identity reference |
| `Approving_Person_Or_Authority` | Text / authority | Optional free text. | Operational authority reference |
| `Submission_Date` | Date | Optional. | Operational schedule |
| `Required_Approval_Date` | Date | Optional; used for overdue alerts. | Operational schedule |
| `Actual_Approval_Date` | Date | Optional. | Operational schedule |
| `Approval_Status` | Enum-like text | UI options: Pending Submission, Submitted, Under Review, Approved, Approved with Conditions, Rejected; generic save does not enforce enum or require an approval-specific capability beyond module create/edit. | Operational workflow |
| `Priority` | Text / priority | Optional. | Operational assessment |
| `Pending_Requirements` | Text | Optional. | Operational evidence |
| `Remarks` | Text | Optional. | Operational |

## 9. Team_Workload — 15 fields

| Field | Type / shape | UI / source behavior | Preliminary classification |
|---|---|---|---|
| `Assignment_ID` | Text ID | Generated WASG sequence. | Essential |
| `Employee_ID` | Text identity | Optional; employee roll-up falls back to Employee_Name when blank. Not a Users.User_ID foreign key. | Operational / Uncertain identity |
| `Employee_Name` | Text | Required by server. | Essential |
| `Position` | Text | Optional free text. | Operational |
| `Department_Or_Team` | Text | Optional free text; not normalized to Users.Department. | Operational |
| `Main_Scope_Of_Responsibility` | Text | Optional. | Operational |
| `Supporting_Scope` | Text | Optional. | Operational |
| `Assigned_Project_ID` | Text Project ID | Set from scoped API argument; access permission is checked for that Project. | Essential relationship |
| `Main_WBS_ID` | Text Module ID | Optional UI reference; current save API does not validate same-Project/active parent. | Operational / Uncertain relationship |
| `Sub_WBS_ID` | Text Activity ID | Optional UI reference; current save API does not validate parent Module or same Project. | Operational / Uncertain relationship |
| `Assignment_Start_Date` | Date | Optional; no server date validation or ordering check. | Operational schedule |
| `Assignment_End_Date` | Date | Optional; no server date validation or ordering check. | Operational schedule |
| `Workload_Allocation_Pct` | Number / percent | Server clamps only lower bound to 0; no per-row upper bound. Cross-project roll-up flags total active allocation above 100%. | Operational resource allocation / Uncertain bounds |
| `Assignment_Status` | Text / status | Defaults to Active; roll-up treats Completed, Cancelled, Released and Inactive as inactive; no server enum enforcement. | Operational lifecycle |
| `Project_Manager_Remarks` | Text | Optional. | Operational |

### Team_Workload source contract findings

- Team_Workload is a separate employee allocation domain. Employee_ID is not Users.User_ID; employee grouping uses Employee_ID when present and Employee_Name as fallback.
- New assignment requires Employee_Name; Project_ID is scoped from the API argument and permission is checked for that Project.
- Main_WBS_ID and Sub_WBS_ID are optional form references but are not validated by the current save API against the same Project, active state or parent chain.
- Workload_Allocation_Pct is clamped to a minimum of zero but not capped at 100. The portfolio roll-up totals active assignments and flags over-allocation above 100; it does not reject the save.
- Assignment_Status defaults to Active. Completed, Cancelled, Released and Inactive are excluded from active allocation totals; other status strings are treated as active.
- Team_Workload deletion physically deletes the row after capturing an Audit_Logs before-image. No soft archive field exists.

## 10. Confirmed source-level integrity observations for follow-up

1. **Project Controls WBS references are not server-validated by the generic save path.** The registry config contains `wbsMainCol` / `wbsSubCol`, but `apiSaveProjectControlRecord` does not use them. UI select lists alone cannot prevent direct API or import records from containing nonexistent, archived, cross-project or mismatched Module/Activity references.
2. **Project Controls requiredness/enums/date/number rules are UI-only for the generic API.** The save path only has special handling for Risk_Rating and Repository_URL. Required UI fields can be blank in a direct API call; status/category values can be arbitrary.
3. **Risk input normalization is permissive.** Invalid/blank Probability and Impact_Level fall back to 3 when Risk_Rating is computed rather than being rejected or explicitly flagged.
4. **Team_Workload WBS references are not validated by the save API.** Main_WBS_ID and Sub_WBS_ID can be supplied without confirming same-project parent chain or active state.
5. **Team_Workload allocation bounds are incomplete.** Negative values are clamped to zero, but per-assignment values above 100 are accepted; aggregate over-allocation is displayed as a warning rather than rejected.
6. **Project Controls and Team_Workload deletion is physical.** Audit_Logs preserves a before-image, but the source table row is removed; retention and restore semantics must be reviewed before treating these tables as historical stores.

These are audit findings, not approved code changes. Do not silently change API behavior, enum values, field allowlists or deletion semantics within the field-inventory task. Prepare a separate evidence-backed remediation proposal and tests after the complete consumer/compatibility review.

## 11. Open checks

1. Complete server-side validation matrix for all seven generic registries and Team_Workload; include direct API and import paths.
2. Define optional vs required WBS references, including whether Main_WBS_ID and Sub_WBS_ID must be paired and whether archived references remain valid for historical records.
3. Verify whether Project Controls records are intended to be physically deleted or should have archive/restore semantics; preserve Audit_Logs before-images.
4. Define exact Risk Probability/Impact enum/range and fallback behavior; ensure invalid values are not silently converted to a medium default without an explicit decision.
5. Confirm Deliverables.Revision_Number remains free-form text and preserve labels such as Rev 0.
6. Define Workload_Allocation_Pct per-row bounds, aggregate thresholds, date ordering and status enum.
7. Trace every field through reports, exports, client presentation, portfolio aggregates, digest/snapshot and external/manual use.

## 12. Validation status

- Header names/order: exact match to supplied sample for all eight tables (114 fields).
- Generic registry config, get/save/delete paths, Risk calculation, Repository URL normalization and Team_Workload CRUD/roll-up paths inspected.
- No source code, schema, workbook header, row, formula or historical record was changed.
- No live Sheet, runtime/browser/identity test, migration, deployment, merge or paid service was used.

**Disposition:** Initial source-backed field contracts are documented. WP-SI02 remains In Progress; the confirmed validation gaps require separate prioritization after the remaining schema consumers are inventoried.

## 13. Cross-consumer / API boundary audit — 2026-12-19

Current source recheck confirms the earlier validation findings and adds the following API/UI consumer details. Source locations at this checkpoint: `Code.gs` Project Controls registry configuration and CRUD (approximately lines 3210–3460), Team_Workload read/save/delete (approximately lines 4204–4418), and `index.html` registry schema/render/save (approximately lines 3500–4088) plus workload render/save (approximately lines 4932–5277).

1. **Registry WBS config is declarative but not enforced by save.** All seven registry configurations declare `wbsMainCol` / `wbsSubCol` metadata, but `apiSaveProjectControlRecord` does not use these fields to resolve or validate active same-Project Module/Activity relationships. The UI lookup options are not an API integrity boundary.
2. **Server field allowlist and metadata ownership are incomplete.** The generic save endpoint copies caller payload fields, removes only `_rowIndex`, then overwrites the registry ID and Project_ID. It does not constrain the payload to `REGISTRY_SCHEMAS.fields` or a server-owned field allowlist. Direct callers can attempt to set additional physical columns (including Created/Updated metadata where present). The current browser form sends only configured fields, but direct API callers are not limited to that shape.
3. **Authorization ordering differs by operation.** Project Controls and Team_Workload save paths look up a supplied record ID and check record ownership before calling `assertPermission_`. Delete paths authorize before record lookup. This difference can expose record-existence/ownership distinctions to unauthorized callers and should be evaluated in the later security/remediation package.
4. **Mutation/audit atomicity is not established for these generic paths.** Project Controls and Team_Workload save/delete do not use the Phase 10-style mutation lock/compensation journal. Physical delete occurs before Audit_Logs write; if audit insertion fails, the deleted row is not restored by these functions. Create/update can persist before the audit call fails. This is a source-level partial-failure risk, not a runtime-observed incident.
5. **Validation remains UI-only or incomplete.** The browser schemas define required fields, select options, date and URL input types; the generic API does not enforce these constraints. Risk normalization defaults invalid Probability/Impact to 3. Team_Workload backend clamps negative allocation to zero but does not require a finite number, cap at 100, enforce whole-number semantics, validate date ordering, or validate status values. UI allows max 200; direct API can bypass the HTML constraint.
6. **HTML output sinks are not consistently encoded.** The registry table interpolates database values directly into text, badge HTML and the Repository URL `href`; workload table interpolates employee name, role/department, scope, dates and status directly. These records are user/data controlled. Review encoding and URL protocol allowlisting before any future release. This is a static sink finding, not a demonstrated exploit.
7. **Test gap:** the current repository test inventory has no dedicated Project Controls registry or Team_Workload CRUD contract test file. Existing general regressions do not establish these specific field allowlist, validation, authorization-order, audit-failure, relationship, or HTML-output behaviors.

### Required later decisions

Do not silently change record field allowlists, metadata ownership, requiredness/enums, risk fallback, allocation bounds, date rules, WBS relationship optionality, physical-delete retention, authorization ordering, audit recovery, or UI output. Carry these as evidence-backed remediation candidates after all consumers/import/export/restore paths are traced.

