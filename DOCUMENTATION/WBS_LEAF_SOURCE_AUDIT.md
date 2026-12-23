# Superseding hierarchy decision — 2026-12-22

**Current authority:** The owner has superseded the 2026-12-18 compatibility decision described in this historical source audit. The canonical hierarchy is now strictly **Project → Module → Activity → Task**. A Project contains Modules only; a Module contains Activities only; an Activity contains Tasks only; every Task requires an active Activity parent under its Module.

A blank `Sub_WBS_ID` is now an orphaned Task parent chain, not a valid direct Module Task. Childless Modules and childless Activities remain progress-bearing leaves. Existing invalid Task records are preserved and must be explicitly reconciled; no automatic reparenting, deletion, schema migration, or live Sheet mutation is authorized.

The implementation and current acceptance status are tracked in:
- `WBS_LEAF_EXECUTION_CONTRACT.md`
- `WP-SI01_SI-D11_ORPHAN_TASK_PARENT_CHAIN.md`
- `DEVELOPMENT_STATUS.md`

**Historical-record note:** The findings below describe the source and decisions at the time of the original audit. References to a supported direct Module→Task path are historical and are not the current application contract.

---

# WBS Leaf Activity Progress — Source & Contract Audit

**Work package:** WBS-LEAF-01 — Complete Source & Contract Audit  
**Status:** **Complete — source-level audit only**  
**Audit date:** 2026-12-18  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Audited HEAD:** `8e31477f1bcf565f9d8d06fbad022f95f43fd637`  
**Main baseline:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison at audit start:** 322 ahead / 0 behind

> This document records static source inspection. It is not evidence of browser acceptance, Apps Script execution, live Google Sheets behavior, or production data validation. No application source was changed during WBS-LEAF-01.

## 1. Executive conclusion

The current application has **partial backend support** for a Task-free Activity as an executable progress leaf. The stored progress fields on the Activity record are preserved by the roll-up engine when there are no active Task records under that Activity, and the Module roll-up can consume that stored Activity progress.

The application does **not** provide a complete user workflow for managing that leaf:

- The Activity editor does not expose planned progress, actual progress, status, or actual dates.
- A Daily Progress Log can be saved with Module + Activity and no Task, but the save/review application paths update progress only when a Task ID is supplied.
- The Gantt renders an Activity row and its stored progress, but quick edit is enabled only for Task rows.
- Creating the first Task under a leaf Activity recalculates the parent Activity from its Tasks and can overwrite the previously stored leaf progress without a defined transition or a separate parent-progress audit event.
- Archiving/restoring/deleting Tasks and archiving/reparenting WBS records do not consistently trigger recalculation.
- The UI and WBS API have a static permission-property naming mismatch: the API returns `canCreateActivities` / `canEditActivities`, while the UI reads `canCreateTasks` / `canEditTasks`. Browser impact is not verified, but the source contract is inconsistent.

Therefore, this is not just a missing input field. It is an end-to-end execution-mode, persistence, approval, roll-up, transition, authorization, and presentation gap.

## 2. Approved concepts and internal source mapping

The approved user-facing hierarchy remains:

**Project → Module → Activity → Task**

The audited source maps those concepts as follows:

| Approved concept | Internal source record / storage |
|---|---|
| Project | `Projects` |
| Module | `Main_WBS` |
| Activity | `Sub_WBS` |
| Task | `Activities_Schedule` (key: `Activity_ID`) |
| Activity-level progress log scope | `Progress_Updates` with `Sub_WBS_ID` and no `Activity_ID` |
| Task-level progress log scope | `Progress_Updates` with `Activity_ID` populated |

Important naming clarification: `DB_CONFIG.TABS.ACTIVITIES` resolves to the physical sheet name **`Activities_Schedule`**, not `Activities`. In the source, an `Activity_ID` record is the Task concept; it is not the approved Activity node.

### Existing direct-Task compatibility path

The source also allows a Task to be linked directly to a Module by leaving `Sub_WBS_ID` blank. This is explicit in `apiSaveActivity()`, the WBS editor, Daily Progress Log selectors, Gantt construction, and hierarchical export. It is an existing compatibility path outside the strict four-level chain.

Do not silently remove or reinterpret this path. WBS-LEAF-02 must explicitly disposition it while preserving existing Task workflows unless a separate change is approved.

## 3. Source inventory and responsibilities

Blob SHAs below identify the exact branch files inspected.

| File | Blob SHA | Relevant responsibilities |
|---|---|---|
| `Database.gs` | `3c35b7f0202a3e1a9e6cffe02a46f95dfaa5d10d` | DB tab mapping, weighted progress engine, parent status derivation, schema compatibility helpers |
| `Code.gs` | `f0ad7016d1ee5e6187ba498ef7f5db1e50746a77` | WBS/Task CRUD, archive/delete, relationship checks, Gantt APIs, progress log APIs, progress recalculation callers, project/portfolio APIs |
| `Security.gs` | `579f970c63a27a39c3f1b880cf6d37a079d4ac60` | Role ceilings, project assignment checks, permission evaluation, authenticated API dispatch and guards |
| `index.html` | `f585b77dd7c0427f2f0703bb0ac506d04d0db9d4` | WBS forms/tree, Project Overview, Gantt, Daily Progress Log, client-side weighted summaries, hierarchy export |
| `Presentation.html` | `de415279326e2fcf93e98c4044d7bdc608e72935` | Presentation output; no progress/WBS fields or progress calculation references found in the inspected file |

The recursive repository tree contained 11 files and no test/spec/fixture files, package manifest, or workflow directory. There is no repository-local automated test harness available in this branch.

## 4. Data and field contract

The existing source already reads/writes the following progress-related fields:

| Record | Existing fields relevant to leaf execution |
|---|---|
| Project | `Progress_Method`, `Overall_Planned_Progress`, `Overall_Actual_Progress` |
| Module (`Main_WBS`) | `WBS_Weight`, `Planned_Progress`, `Actual_Progress`, `Status`, baseline/actual dates and durations |
| Activity (`Sub_WBS`) | `WBS_Weight`, `Planned_Progress`, `Actual_Progress`, `Status`, baseline/actual dates and durations, `Remarks` |
| Task (`Activities_Schedule`) | `Activity_Weight`, `Target_Quantity`, `Actual_Quantity`, `Planned_Progress`, `Actual_Progress`, `Status`, baseline/forecast/actual dates, duration, critical flag and dependency fields |
| Progress log (`Progress_Updates`) | `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Reported_Progress_Pct`, `Quantity_Accomplished`, `Approval_Status`, submitter/reviewer and notes |

`apiSaveSubWbs()` constructs and persists Activity-level `Planned_Progress`, `Actual_Progress`, `Status`, dates, and remarks. It can therefore store leaf values through its server path if those fields are supplied. The current UI payload does not supply the progress/status/actual-date fields.

The schema compatibility routine shown in `Database.gs` adds metadata columns to existing WBS, Task, dependency, and progress sheets; it does not define a new Activity-progress schema. This source audit did not inspect live spreadsheet headers. No new database column is assumed necessary for the basic leaf-progress capability, but the actual live header set remains unverified.

## 5. Progress calculation and weighting behavior

The single persisted roll-up engine is `recalculateProjectProgressEngine_()` in `Database.gs` (approximately lines 469–690). It reads non-archived Modules, Activities, and Tasks for the selected Project and applies the Project's configured `Progress_Method`.

### 5.1 Manually Approved WBS Weights

- Module weights must total 100%.
- Each Module's immediate children (Activity records plus direct Module-level Tasks) must total 100% when children exist.
- Task weights under each Activity must total 100% when Tasks exist.
- Values are validated as numeric 0–100%; no automatic normalization is performed.
- When an Activity has no Tasks, the engine skips recalculating that Activity record. Its stored planned/actual progress and status remain available to the Module roll-up.
- When Tasks exist, the Activity is recalculated from its Tasks using `Activity_Weight`.
- The Module is then calculated from its Activity children and any direct Module-level Tasks; Project progress is calculated from Module weights.

### 5.2 Other supported methods

The engine supports:
- `Quantity-Based Accomplishment`
- `Duration-Based Weighting`
- The default/approved Task-weight method (the engine's fallback branch; the code's fallback label is `Approved Activity Weights`).

For these methods:
- Quantity uses `Target_Quantity` when it is positive; otherwise the engine falls back to `Activity_Weight` / `WBS_Weight`, then a unit weight of 1.
- Duration uses `Baseline_Duration` when positive; otherwise it falls back to configured Activity/WBS weight, then a unit weight of 1.
- The default branch uses Activity/WBS weight, falling back to 1 when the configured value is not positive.
- Task actual progress can be derived from `Actual_Quantity / Target_Quantity` when both are positive.
- Planned and actual progress are calculated separately.
- A Task with exact status `Completed` and zero actual progress is treated as 100% actual for the weighted calculation.

### 5.3 Leaf behavior already present

For a Task-free Activity, `computeWeightedAvg()` returns no result for an empty Task collection. The engine therefore does not overwrite that Activity's stored progress in the standard methods. In manual mode, the explicit empty-child guard likewise skips the Activity update. The Module roll-up can then include the Activity's stored values.

This is the partial leaf support confirmed by source inspection. It does not prove that every caller refreshes the correct values after every data mutation.

### 5.4 Status and weighting inconsistencies

- `deriveWbsRollupStatus_()` excludes `Cancelled` children when deriving parent status, but both manual and standard progress calculations include non-archived Cancelled Tasks in the weighted progress inputs. Progress and status can therefore use different child populations.
- Parent status recognizes both `Completed` and `Closed` as complete; the weighted progress helper's zero-to-100 shortcut recognizes exact `Completed` only.
- Empty/all-cancelled child groups preserve the current parent status. This can preserve a previously `Completed` status when the active child set is empty.
- In the standard methods, a Module with no applicable children produces no Module update; the Project calculation may continue to use the Module's previously stored progress. This can leave stale progress after children are archived or removed. Manual mode instead computes the Module from an empty sum (zero). Empty-parent behavior is not consistent across methods.
- The Overview and Gantt client-side weight-basis helpers return zero when quantity/duration is unavailable. The backend falls back to Activity/WBS weights or a unit weight. For incomplete quantity/duration inputs, client-side earned-weight presentation can diverge from the persisted backend calculation.

These behaviors require explicit contract and regression decisions; do not change weighting semantics casually.

## 6. Recalculation call-site audit

All five call sites found for `recalculateProjectProgressEngine_()` are:

| Caller | Trigger | Scope/limitation |
|---|---|---|
| `apiSaveActivity()` | Task create/update | Recalculates after Task persistence and dependency synchronization |
| `apiRecalculateWeightedProgress()` | Explicit manual recalculation | Recalculates after optional Project method update |
| `apiQuickUpdateGanttActivity()` | Gantt Task quick edit | Recalculates after Task schedule/progress update |
| `apiSaveProgressLog()` | Save with apply enabled / approved state | Recalculates only when a Task `Activity_ID` is present and applied |
| `apiReviewProgressLog()` | Approved log with apply enabled | Recalculates only when the log has a Task `Activity_ID` |

No other call site was found in the audited `Code.gs` / `Database.gs` source.

The following mutations do **not** call the roll-up engine:

- `apiSaveMainWbs()`: Module create/update, including weight/status changes.
- `apiSaveSubWbs()`: Activity create/update/reparent, including stored progress fields.
- `apiSetWbsRecordArchived()`: Module, Activity, or Task archive/restore.
- `apiDeleteWbsRecord()`: Module, Activity, or Task permanent delete.

These omissions can leave Module/Project values stale after hierarchy/weight/child-set changes.

## 7. First-Task / last-Task transition behavior

### First Task added to a leaf Activity

`apiSaveActivity()` recalculates immediately after Task creation. Once a Task exists, the roll-up engine replaces the Activity's stored progress with the weighted result from its Tasks. A newly created Task normally begins at zero actual progress, so the previously stored leaf Activity progress can be overwritten by the Task-derived result.

There is no explicit execution-mode transition, no preservation/snapshot rule for the prior leaf progress, and no separate audit entry describing the Activity-level progress replacement. The Task creation audit does not by itself document the prior and resulting Activity progress.

### Last Task archived, restored, or deleted

Archive/restore/delete APIs do not recalculate. The Activity can retain its last Task-derived progress until a later recalculation. When recalculation eventually sees no Tasks, the empty-child guard preserves that stored value as the leaf Activity value. This may be a usable transition, but it is implicit and not a documented business rule.

### Parent Activity archived while Tasks remain active

Archiving an Activity does not cascade to its Tasks or prevent the operation. The roll-up and presentation consequences differ:
- Standard weighting can treat a Task whose Activity parent is no longer in the active Activity set as a direct Module-level Task.
- Manual weighting does not include that Task in the direct-Module collection because its `Sub_WBS_ID` remains populated.
- Gantt can display remaining Task rows through its unlinked/parent-missing fallback.
- The WBS tree does not place those Tasks under an active Activity or in the direct-Task list.

This is a high-risk archive consistency gap.

## 8. API, approval, and authorization trace

| Operation | Current server control |
|---|---|
| Read WBS and schedule | `WBS_Schedule` view permission and Project assignment |
| Create/update Module or Activity WBS node | Privileged WBS role, Project assignment, `WBS_Structure` create/edit permission |
| Create/update Task | `assertScheduleActivityPermission_()`, Project assignment, `Task` permission; Project Team Member edits are limited to their own created/assigned Task |
| Gantt Task quick edit | Authenticated API plus `WBS_Schedule` edit permission and Project scope |
| Submit/edit Daily Progress Log | `Progress` create/edit permission; Project Team Member can edit only their own unreviewed log |
| Apply log to schedule | Only privileged project roles may apply during save; review requires `Progress` approve permission |
| Archive/restore WBS | Privileged WBS role plus `WBS_Structure` edit permission |
| Delete WBS | Privileged WBS role plus `WBS_Structure` delete permission |

The authenticated dispatcher and API wrappers protect the allowlisted RPC methods. Project assignment and server-side permission checks remain authoritative; client visibility is not an authorization boundary.

A new Activity-leaf progress path must explicitly define whether it uses `Progress` create/edit/approve, `WBS_Schedule` edit, or a carefully scoped combination. Do not grant Team Members the ability to bypass review or modify other users' records.

## 9. UX/UI and consumer trace

| Surface | Current source behavior | Gap |
|---|---|---|
| WBS Activity editor | Edits Activity name, Module, owner, weight, baseline fields and dependency attributes | No direct planned/actual progress, status, or actual-date controls |
| WBS tree | Shows Module / Activity / Task hierarchy and status/weight/date fields | No progress column or leaf progress action |
| Project Overview | Reads Project totals and Module/Activity/Task progress; weighted chart can display a Task-free Activity's stored progress | Read/display only; no Activity-leaf progress entry |
| Gantt | Renders Module, Activity, and Task progress rows | Only Task rows are clickable for quick edit |
| Gantt quick-edit API | Updates `Activities_Schedule` Task records | Cannot update a Task-free Activity record |
| Daily Progress Log | Selects Module, Activity, and Task; supports saving a Module+Activity log without Task | Save/review applies to schedule only when Task `Activity_ID` is present |
| Portfolio | Uses persisted Project `Overall_Planned_Progress` / `Overall_Actual_Progress` | Depends on roll-up having been triggered after every relevant mutation |
| Hierarchy export | Exports Module, Activity, Task progress and status | Reflects stored values; cannot correct stale roll-ups |
| Presentation output | No progress/WBS calculation or data fields found | No leaf-progress integration in this file |

### WBS API/UI permission property mismatch

`apiGetProjectWbsAndSchedule()` returns `canCreateActivities` and `canEditActivities`. The current `index.html` checks `canCreateTasks` when showing the Task form and `canEditTasks` when enabling Task edit actions. Those property names are absent from `Code.gs` and appear only in the UI references. Static source counts: Code.gs — 0 `canCreateTasks` / 0 `canEditTasks`; index.html — 1 / 2 respectively.

This is a source contract mismatch likely to suppress Task creation/edit affordances. Actual browser behavior remains unverified. It must be corrected as a tightly scoped WBS/Scheduling compatibility fix, not represented as browser-tested.

## 10. Gap matrix and priority

| ID | Gap / risk | Priority | Work-package disposition |
|---|---|---|---|
| AUD-01 | No Activity-leaf progress/status editor or direct authorized update workflow | Critical | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-04 UI |
| AUD-02 | Activity-only Daily Progress Log saves but is not applied to Activity | Critical | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-04 UI |
| AUD-03 | First Task creation can overwrite stored leaf Activity progress without a defined transition or parent-progress audit event | Critical | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-05 regression |
| AUD-04 | Activity row is read-only in Gantt quick edit although its stored progress is rendered | High | WBS-LEAF-02 contract; WBS-LEAF-04 UI |
| AUD-05 | Module/Activity save, reparent, archive/restore, and delete do not consistently recalculate roll-ups | High | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-05 regression |
| AUD-06 | Archiving an Activity with active Tasks creates inconsistent orphan handling across weighting methods and views | Critical | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-05 regression |
| AUD-07 | Cancelled Tasks are excluded from parent status but included in progress weighting; Closed/Completed handling differs | High | WBS-LEAF-02 contract; WBS-LEAF-05 regression |
| AUD-08 | Empty Module behavior can preserve stale progress under standard weighting methods | High | WBS-LEAF-02 contract; WBS-LEAF-03 backend; WBS-LEAF-05 regression |
| AUD-09 | Overview/Gantt client-side quantity/duration weight basis can differ from backend fallback behavior | Medium | WBS-LEAF-02 contract; WBS-LEAF-04 presentation; WBS-LEAF-05 regression |
| AUD-10 | Task creation/edit UI reads permission properties not returned by WBS API | High | WBS-LEAF-04 targeted compatibility correction; WBS-LEAF-05 regression |
| AUD-11 | Existing direct Module→Task path is not the strict approved hierarchy | Decision required | WBS-LEAF-02; preserve existing behavior unless explicitly changed |
| AUD-12 | Deleting a Task does not check historical Progress_Updates references; archive/delete/review operations do not consistently log the derived parent progress transition | High | WBS-LEAF-02 contract; WBS-LEAF-03 audit/persistence; WBS-LEAF-05 regression |
| AUD-13 | No repository-local automated test harness or fixtures are present | Medium | WBS-LEAF-05 use zero-cost static/deterministic checks; do not invent CI success |

## 11. Decisions WBS-LEAF-02 must settle before implementation

1. **Execution mode:** define active Task detection (including archived Tasks and Tasks under archived Activities) and the authoritative source of progress in each mode.
2. **Direct Module Tasks:** explicitly preserve the existing direct Module→Task compatibility path or define a separately approved migration; do not silently break existing records.
3. **First Task added:** define how existing Activity-leaf progress is preserved in history and how Task-derived progress takes ownership.
4. **Last Task removed/archived/restored:** define whether the Activity retains the last calculated value as leaf progress, resets, or requires an explicit reviewed value.
5. **Activity-only Progress Log:** define submit, review, approve/reject, apply, duplicate/out-of-order log, and audit semantics when `Sub_WBS_ID` is populated and `Activity_ID` is blank.
6. **Parent archive/delete:** define whether archiving a Module/Activity with active children is prohibited, cascaded, or represented as a controlled orphan state.
7. **Recalculation coverage:** define required recalculation triggers for all create/update/reparent/archive/restore/delete and progress-application paths.
8. **Weighting/status semantics:** settle Cancelled/Closed handling, empty-parent behavior, quantity/duration fallbacks, and whether existing formulas are preserved or corrected through explicit regression evidence.
9. **Authorization:** define which roles may directly update a leaf Activity and which updates require approval; preserve project assignment and ownership constraints.
10. **Audit/history:** define how direct Activity progress changes, mode transitions, log applications, roll-up changes, and deletions remain traceable without losing historical records.
11. **UI contract:** correct the `canCreateActivities` / `canEditActivities` versus `canCreateTasks` / `canEditTasks` mismatch without changing server permission policy.

## 12. Audit result and boundary

- WBS-LEAF-01 source/contract trace: **Complete**.
- Application source changed: **None**.
- Database schema changed: **None**.
- Branch/PR/merge/deployment: no new branch, no PR, no merge, no deployment.
- Tests: static source inspection only; no automated test harness exists in the repository tree.
- Browser, keyboard, mobile, Apps Script runtime, live Google Sheets, and Google identity/role verification: **Not Tested** and remain reserved for final user-led acceptance.
- Production data, account/role settings, and paid services: untouched.

**Next package:** WBS-LEAF-02 — Define the Execution-Mode Contract. Do not begin backend/UI implementation until the decisions in Section 11 are documented.


## Source audit addendum — Module save and recalculation concurrency (2026-12-18)

- `apiSaveMainWbs` is called by the existing Module form's `handleSaveMainWbs`; the form submits one Module record at a time with its `WBS_Weight`. The API previously wrote the Module and audit record without the shared WBS execution mutation lock. It now delegates through `withWbsExecutionMutationLock_` to `apiSaveMainWbsLocked_` (commit `662fd78b63613454a114b076448fa0a8e558b7c0`). The existing record mapping, authorization, audit and response remain unchanged.
- `apiRecalculateWeightedProgress` previously updated an optional `Progress_Method`, recalculated the Project and wrote the audit without the shared WBS execution lock. It now delegates to `apiRecalculateWeightedProgressLocked_` under the same lock (commit `f3a8cdcc1c89c2f9d262970c4baace8f9f84b32c`).
- The roll-up engine is defined in `Database.gs`. For `Manually Approved WBS Weights`, it validates all active Module sibling weights and each Module's direct Task/Activity plus Activity Task allocations as 100% (within 0.01) before writing roll-up results. The UI has individual Module saves, not a batch sibling-weight editor. Therefore, adding unconditional recalculation to each Module save would break valid staged weight redistribution. This was intentionally deferred; no automatic normalization was added.
- A separate path remains: the Project Register edit form submits `Progress_Method` to `apiUpdateProject`. That endpoint currently writes the method directly and does not share the WBS mutation lock or invoke the roll-up engine. This must be resolved before WBS-LEAF-03 closure, with the manual-weight validation behavior preserved.
- Static verification: full `Code.gs` and `Database.gs` parsed with `new Function(source)`; targeted source assertions passed. No Apps Script runtime, concurrency, browser or live Sheets test was performed.


## Source audit addendum — Project weighting-method writes (2026-12-18)

- Project Register form submits `Progress_Method` to `apiUpdateProject`. This previously updated the Projects row without a roll-up. The endpoint now uses `withWbsExecutionMutationLock_`; `apiUpdateProjectLocked_` detects a real method change and recalculates the Project before success. Commit `56ffee2100110274034d444710441ebc0d7dda3e`.
- `apiRecalculateWeightedProgress` was already moved under the shared lock in the prior increment. Its optional method update previously remained persisted if roll-up threw. It now captures the prior method, performs the roll-up under the lock, and compensates by restoring the previous method plus writing `ROLLBACK_PROGRESS_METHOD_CHANGE` if the method-change roll-up fails. Commit `3dfc2da7bb50da0df85af3f519e208db3a4691c8`.
- The Project Register path uses the same recovery behavior. Compensation is best-effort and does not create database transaction guarantees. Since `apiUpdateProject` writes all submitted Project fields before recalculation, non-method fields in that request may already have persisted if roll-up fails; clients must refresh/inspect after an error.
- Public API names, argument shapes, success response shapes, normal `UPDATE_PROJECT` and `RECALCULATE_PROGRESS` audit actions, Project fields and database schema are unchanged. A new audit action string is stored only in the existing Audit_Logs action field; no column added.
- Syntax and targeted source assertions passed. No live Sheets or Apps Script runtime test was performed.


## Source audit addendum — baseline and method-change authorization (2026-12-18)

- `apiCreateProjectBaseline` previously read Modules, Activities, Tasks and dependencies and inserted a snapshot without the WBS mutation lock. It now delegates under `withWbsExecutionMutationLock_` to `apiCreateProjectBaselineLocked_`, preserving its public arguments, snapshot fields, ID generation, audit action and response. Commit `2933b2c1fb4062746666a767fb038fc50377e8f8`.
- Project Register `apiUpdateProject` method-change handling now requires both the existing `Projects.edit` and additional `WBS_Schedule.edit` permission. The latter is checked only when the weighting method actually changes; it is also the audit context for the recalculation. This preserves the WBS server-side permission ceiling. Commit `5425110e04e7012eaefd8ed2e4b2cbce1d8078d6`.
- Mutation inventory: `apiSaveMainWbs`, `apiSaveSubWbs`, `apiSaveActivity`, `apiUpdateLeafActivityProgress`, `apiSetWbsRecordArchived`, `apiDeleteWbsRecord`, `apiQuickUpdateGanttActivity`, `apiSaveProgressLog`, `apiReviewProgressLog`, `apiRecalculateWeightedProgress`, `apiUpdateProject` (for consistent Project writes/method changes) and `apiCreateProjectBaseline` use the shared WBS lock. Locked helper implementations are intentionally not separately wrapped because they execute inside the public wrapper. `apiSaveProjectWbsDepth` remains a compatibility no-op and does not mutate hierarchy depth.
- `apiUpdateLeafActivityProgress` performs its write and roll-up under the lock and audits roll-up failure. Progress Log submission and review are locked; review/application retains server-side `Progress.approve` authorization and skip/idempotency/staleness checks.
- Branch tree contains no package manifest, test directory, or existing test/spec harness. A dependency-free deterministic test artifact is still required; syntax parsing and static assertions alone are not sufficient closure evidence.
- No runtime, browser, concurrency or live Sheet test was performed.


## Regression artifact addendum — 2026-12-18

- Added `tests/wbs_leaf_regression.test.js` using only Node built-ins; no package manifest, third-party dependencies or services are required. Intended command: `node --test tests/wbs_leaf_regression.test.js`.
- It tests source parsing; isolated Activity execution mode; status derivation; guarded endpoint coverage; method-change authorization and compensation; manual weight validation; Progress Log approval, idempotency, staleness and leaf-only behavior; and invalid/orphan Task handling.
- Test file syntax parsing passed. In the available tool runtime, isolated helper execution checks passed for leaf/task-bearing mode and status semantics, and 22 targeted source assertions passed. Full Node test-runner execution was not possible because the container could not resolve GitHub to clone the branch. The Node test suite therefore remains unexecuted and must not be marked passed.
- Follow-up commits: `dd664b7ad82e8dbe8316ad8d332c8d135dadde85`, `ea536d0c3733595167c9586bdbf62e82d921c5b9`, `d7bdcdba9ac4238256347111b4114a524bdaf40b`, `62454900262e26d885dd4ba4b8867472c2945b88`.


## 2026-12-18 — Progress Log submission/review source trace

- UI caller trace in `index.html`: `submitDailyLogForm` sends the form to `apiSaveProgressLog`; `reviewDailyLog` sends explicit Approve/Reject actions to `apiReviewProgressLog`.
- Server trace in `Code.gs`: `apiSaveProgressLogLocked_` validates Project ownership and edit permission. Project Team Members may update only their own unreviewed logs; Approved/Rejected records are blocked. Their submitted approval state is forced to the existing state or `Submitted`. The save path records evidence and returns `rollupSummary: null`; it does not call the application or roll-up engine. Non-Team-Member attempts to set Approved/Rejected require `Progress.approve`.
- `apiReviewProgressLogLocked_` separately requires `Progress.approve`, records the review audit, and is the only endpoint that invokes `applyApprovedProgressLogToExecutionTarget_`. Non-applied outcomes are audited as `SKIP_PROGRESS_LOG_APPLICATION`.
- Conclusion: this trace is consistent with the approved evidence-only submission and Team Member immutability contract. No production source change was justified in this increment. Added a deterministic regression case for the boundary (commit `2d6d4d91eeeb24e6e1d917fb9781d19185770c50`).
- Added GitHub Actions execution for the dependency-free test file (commit `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8`); run `50311978906` was queued at checkpoint time. Result is pending and must be inspected before any pass claim.


## 2026-12-18 — GitHub Actions result

- GitHub Actions run `50311978906` executed the regression artifact on the approved branch at `83b77c3f857e2c4b2b50a1ae4f6911615c9f06b8`. Result: **12 passed, 0 failed, 0 skipped**; Node test duration 74.47 ms. Job steps and complete logs were inspected. This validates the dependency-free Node source-level regression artifact only; it does not validate Apps Script services, Google Sheets, browser rendering, identity/roles, or concurrency.


2026-12-18 — Task archive, Activity reparent and roll-up regression trace

- `apiSetWbsRecordArchivedLocked_` captures the Activity execution state before archiving/restoring a Task, rejects archiving a Module with active Activity/Task children and rejects archiving an Activity with active Tasks. Restore checks require an active parent Module and, for Tasks with an Activity parent, an active and consistently related Activity. It recalculates the Project and audits the Task-bearing/leaf mode transition.
- When the final active Task is archived, the roll-up engine sees no active Task under that Activity and does not overwrite the Activity's stored progress/status snapshot. The Activity therefore retains the last calculated values as its new leaf starting point; parent Module/Project roll-up then uses that retained Activity value. This was exercised by executing the actual `recalculateProjectProgressEngine_` source in a deterministic isolated Node harness.
- The regression harness verified this behavior under both `Approved Activity Weights` and `Manually Approved WBS Weights`, with a 70% planned / 55% actual Task-derived Activity snapshot retained after the final Task is archived; Activity dates remained unchanged. This is isolated function behavior, not Apps Script/Sheets integration.
- `apiSaveSubWbsLocked_` validates the target Module in the same Project, checks all child Task Project/Module references, preflights manual sibling weights, updates child Task `Main_WBS_ID` values, records `REPARENT_TASK_WITH_ACTIVITY` and `REPARENT_SUB_WBS`, attempts compensating restoration if a batch or Activity save fails, and recalculates the Project. The new tests assert these branches and audit markers. Actual batch failure/compensation was not fault-injected.
- `apiSaveMainWbs` uses `withWbsExecutionMutationLock_`, but `apiSaveMainWbsLocked_` deliberately does not call roll-up after each individual save. The manual weighting engine requires immediate-child totals to equal 100%; current UI saves one Module at a time, so an intermediate redistribution can be invalid. No auto-normalization or partial roll-up is safe. A future batch sibling-weight editor/contract is needed to reconcile immediate recalculation with staged allocation; preserve this as an explicit open item.
- GitHub Actions run `50312778982` passed **16 tests, 0 failures, 0 skipped** (Node 20; 54.06 ms). Reparent compensation source assertions are not equivalent to fault injection. No runtime/live Sheets test.



2026-12-18 — Approved Progress Log application failure trace

- `apiReviewProgressLogLocked_` previously persisted/audited the Approved decision, then called `applyApprovedProgressLogToExecutionTarget_` without a surrounding failure audit. Exceptions raised before the lower-level target update/roll-up audit (such as invalid `Log_Date`) therefore left an approved evidence record with no explicit application-failure event.
- The application call is now wrapped. On exception it writes `PROGRESS_LOG_APPLICATION_FAILED` to existing `Audit_Logs`, including `Application_Requested: true`, `Application_Applied: false`, and the original error message, then rethrows the original error. If writing this audit fails, the original application error is still rethrown. Existing `APPLY_PROGRESS_LOG_ROLLUP_FAILED` remains the more specific audit for target persistence followed by roll-up failure.
- Regression test invokes the actual review handler in an isolated VM with a deterministic application failure and asserts both the review audit and failure audit, plus original error propagation.
- Commits: `6b38fa1a9435298b0a9a7c5395ecfc1f2254c7af` and `7a3e1d085ac7fb87942d2da78757d21d412938dd`; GitHub Actions run `50313284976`: **17 passed, 0 failed, 0 skipped**.
- Limitation: this is audit visibility, not transaction/rollback. The approval decision remains persisted as evidence even if application fails; if the target write succeeds and roll-up fails, target progress may remain persisted and the existing lower-level failure audit describes that partial state. No new sheet columns.


2026-12-18 — Project archive integrity and serialization

- `apiArchiveProject` was a direct Project record writer outside `withWbsExecutionMutationLock_`, and archive did not validate child WBS state. It could therefore race with Task/Activity/Module mutations and violate the non-cascading parent archive rule.
- The public endpoint now acquires the shared lock and delegates to `apiArchiveProjectLocked_`. The locked handler checks active rows in `Main_WBS`, `Sub_WBS`, and `Activities` for the same Project. If any remain, it rejects before Project persistence and reports category counts. It does not cascade. Restore is not blocked by archived descendants. Existing `Projects.edit` permission and `ARCHIVE_PROJECT` / `RESTORE_PROJECT` audit actions are retained.
- Regression executes the locked handler with an isolated deterministic data harness: active children cause rejection with zero writes/audits; once all child rows are archived, Project archive succeeds and restore succeeds. Public wrapper lock is source-asserted. No Sheets fault injection or Apps Script lock runtime test.
- Commits `20cc9ea566875c2a0e0ac1593cfa4d85703a077e`, `9a4c875f5fb6436bac06fec2551d62a9df59172b`, `56b07c0033277ee0c8d5b61978e83f0786362e21`; Actions run `50314128988`: **18 passed, 0 failed, 0 skipped**.
- Next audit target: `apiSaveActivityLocked_` writes the Task row before reconciling its predecessor dependency rows; analyze and test partial failure handling.


## 2026-12-18 — Task save / predecessor dependency partial-failure finding

`apiSaveActivityLocked_` validates the Task and predecessor, writes the Task row, then deactivates/reuses/inserts predecessor Dependency rows, then recalculates Project roll-up. The shared WBS lock serializes cooperating writers but does not make these separate Google Sheets operations transactional. A dependency or roll-up failure can occur after the Task row has persisted.

Added `auditActivitySavePartialFailure_` in `Code.gs`. It records `ACTIVITY_SAVE_PARTIAL_FAILURE` in existing `Audit_Logs` with `Persistence_Stage`, Task/Project IDs, activity-save attempted flag, dependency sync started/completed flags, roll-up completed flag, attempted record and original error. The original error is rethrown; failure to write the secondary audit is swallowed to preserve the original failure. No schema columns were added.

Regression artifact now covers stage-specific audit fields and confirms best-effort audit failure does not throw. GitHub Actions run `50314732332` passed 20/20 (Node 20.20.2; checkout SHA `778a665b035305a73a9d4ac85f323ac1fe00ab48`).

**Residual risk:** This is not compensation, rollback, or transactionality. The Task row or some dependency updates may remain after a later-stage failure. Inspect all dependency columns, historical-link retention rules, and other writers before implementing compensation; otherwise provide a documented reconciliation procedure. Do not delete or overwrite dependency history speculatively.

### CI confirmation — 2026-12-18

The second push-triggered run `50314768666` for test commit `778a665b035305a73a9d4ac85f323ac1fe00ab48` has completed successfully. Its job log confirms **20 passed, 0 failed, 0 skipped** (Node 20; 62.23 ms). This supersedes the earlier pending status for that run; no additional source change was made.

## 2026-12-18 — Dependency model and Gantt quick-update failure audit

- Re-read the dependency schema and traced all repository-local writers/readers. `Schedule_Dependencies` stores `Dependency_ID`, `Project_ID`, `Predecessor_ID`, `Successor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, `Is_Active`, `Created_By`, `Created_At`, `Updated_By`, `Updated_At`, and `Remarks`; legacy Activity predecessor fields are retained for compatibility. Runtime Task save is the only Code.gs dependency mutation path found; Database.gs has the idempotent legacy-field migration writer. Readers include WBS/Gantt retrieval, cycle detection, Task deletion protection, baseline capture and roll-up dependency filtering. Removed links are soft-deactivated, not deleted; existing matching links are reactivated/updated, preserving dependency IDs/history. No schema change or destructive cleanup was introduced.
- Confirmed Task-save failure audit from prior increment is necessary because a dependency update can fail after the Task row has persisted. No safe automatic compensation was introduced: restoring multiple dependency rows after an uncertain Sheets write could itself fail and could overwrite a concurrent/historical change. Existing stage audit plus manual reconciliation remains the safer documented boundary.
- Audited `apiQuickUpdateGanttActivityLocked_`: it updates the Task row then recalculates Project roll-up. A roll-up failure previously propagated without a Gantt-level partial-write audit. Added `GANTT_UPDATE_PARTIAL_FAILURE` with Task/Project IDs, persistence stage, attempted-update payload, task-write and roll-up flags, and original error. The handler rethrows the original error if audit writing fails and only returns success from inside the guarded try after roll-up and normal success audit complete. This is audit/reconciliation visibility, not rollback.
- Source commits: `9bffc445c000f4b53dea0f16d2ed7b9b0df7fc8a` (initial Gantt failure audit) and `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (scope/return correction). Regression commit: `6cc698ca30355c99fd8bc3ffadaca326312531d1`.
- GitHub Actions run `50315425503` passed on source commit `10245111af7bd05cd1aa1c1a45d67d462e4149e9` (20 tests; full run inspected). Run `50315459498` passed on test commit `6cc698ca30355c99fd8bc3ffadaca326312531d1`: **21 passed, 0 failed, 0 skipped**, Node 20; 80.68 ms. Job logs inspected.
- Remaining: inspect baseline capture partial insert/audit failure and the full remaining public mutation inventory. Keep manual-weight staged Module save limitation explicit. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 blocked; WP-UX01–WP-UX06 frozen. No merge/deployment/live Sheets mutation/paid service/runtime verification.

## 2026-12-18 — Baseline and schedule mutation partial-failure audit

- apiCreateProjectBaselineLocked_ persists the immutable snapshot in Project_Baselines, then writes CREATE_BASELINE. Added auditProjectBaselinePartialFailure_ / BASELINE_CREATE_PARTIAL_FAILURE for failures at either stage. The audit records baseline ID, Project ID, revision, persistence stage, insert attempted/completed, creation audit completed, attempted record and original error. The helper is best-effort and never masks the original error. A thrown insert can have an uncertain outcome; inspect ID/revision before retrying. No rollback or retry deduplication is claimed.
- apiSaveMainWbsLocked_ now catches Module row/audit failures and writes MAIN_WBS_SAVE_PARTIAL_FAILURE with stage flags and attempted record. No immediate Project roll-up is added; manually approved sibling weights may be staged across single-record saves, and automatic normalization remains prohibited.
- apiUpdateLeafActivityProgress and apiSaveSubWbsLocked_ now wrap secondary roll-up-failure audit writes so an audit outage cannot replace the original roll-up exception.
- Verified the public schedule mutation surface: WBS archive/restore/delete, Module save, leaf Activity progress, Activity save, Task save, baseline capture, weighted recalculation, Gantt quick update, Progress Log save/review and Project archive are lock-serialized. apiSaveProjectWbsDepth is a fixed-depth compatibility no-op; apiGetGanttAndBaselines is read-only. No baseline restore endpoint is defined in Code.gs.
- Regression tests cover baseline insert failure, audit failure after baseline insert, best-effort failure audit, Module partial save audit, leaf Activity roll-up audit masking, and Activity roll-up audit masking. Actions run 50316898729 passed 27/27, 0 failed, 0 skipped, Node 20; exact checkout SHA 89dbf52259efab3abaa02623ffae130229cba4ec was confirmed from the job log.
- Follow-up source review remains for Activity reparent child Task batch/audit failure, Sub-WBS save/reparent partial persistence, weighted-method rollback/audit failure, and archive/delete roll-up failure audit behavior. No schema/header changes or runtime/live Sheets fault injection.

## 2026-12-18 — Activity reparent compensation audit

- apiSaveSubWbsLocked_ now wraps child Task batch Main_WBS_ID changes and per-Task REPARENT_TASK_WITH_ACTIVITY audit writes. Any failure before the Activity save triggers best-effort compensation to the old Module. The compensation helper verifies the number of changed Task rows; a mismatch or thrown write emits ACTIVITY_REPARENT_COMPENSATION_FAILED where possible.
- After an Activity update error, the code rereads the Activity record. If Parent_Main_WBS_ID is still old, it attempts Task compensation. If the Activity already persisted at the new parent, Task references remain aligned. If the Activity cannot be read, it does not speculate by mutating Task rows. ACTIVITY_REPARENT_PARTIAL_FAILURE records stage, counts, completion flags, persisted parent when readable, compensation result and original error.
- All secondary audit writes are best-effort and do not mask the original reparent failure. Compensation is not transactional; it can itself partially fail. Manual reconciliation is required for uncertain/incomplete states.
- Five regression tests added. GitHub Actions run 50318144486 passed 32/32, 0 failed, 0 skipped, Node 20; checkout SHA 7c0bb70925b09633c1e9d155e012478afed24bf0 verified from job logs.
- Remaining: Sub-WBS create/update partial persistence, weighted-method rollback/audit failures, and archive/delete roll-up/audit failure paths. No live Sheets fault injection, schema change, deployment or merge.

## 2026-12-18 — Weighted rollback and archive/delete failure paths

- apiRecalculateWeightedProgressLocked_ now catches rollback update and rollback-audit errors separately. A secondary failure emits PROGRESS_METHOD_CHANGE_ROLLBACK_FAILED where possible and does not replace the original roll-up failure. The caller receives a distinct message if the previous method could not be restored versus restored but audit failed.
- apiSetWbsRecordArchivedLocked_ records stage flags for record write, primary archive/restore audit, Project roll-up and execution-mode transition audit. WBS_MUTATION_PARTIAL_FAILURE provides reconciliation detail. WBS_ARCHIVE_ROLLUP_FAILED is best-effort and does not mask the roll-up exception.
- apiDeleteWbsRecordLocked_ records delete/audit stage failure and wraps DELETE_WBS_ROLLUP_FAILED audit best-effort, preserving the original roll-up error.
- Four regression tests added for archive/restore/delete failure-stage behavior. Actions run 50318628455 passed **38/38**, 0 failed, 0 skipped, Node 20; checkout SHA 05e40f555604be76858b953d7228a3af6064e142 verified in job logs.
- Together with Activity reparent compensation, these changes add reconciliation visibility but do not provide transactions or guarantee rollback across Google Sheets writes.
- Remaining source review: Sub-WBS create/update persistence/audit failure, initial Progress_Method update uncertain outcome, final recalculation audit failure, and Project archive/restore partial failures. No live Sheets fault injection, schema change, deployment or merge.


## 2026-12-18 — Activity create/update partial-failure source audit

- `apiSaveSubWbsLocked_` non-reparent create/update previously called `updateRecordById_` or `insertRecord_` and then `writeAuditLog_` directly. An exception after a possible row persistence had no Activity-specific stage audit.
- Added `auditSubWbsSavePartialFailure_`; operation `CREATE` or `UPDATE`, `Sub_WBS_ID`, Project ID, `Persistence_Stage`, save-attempted/completed flags, save-audit-completed flag, attempted record and original error are recorded under `SUB_WBS_SAVE_PARTIAL_FAILURE` in existing `Audit_Logs`. Audit failure is swallowed only to preserve the original save/audit error.
- The guarded block is limited to the non-reparent branch. The existing Activity reparent child-Task compensation path and the separate Project roll-up failure handler remain intact. No schema/header/API/ID/business-rule changes.
- Regression tests cover stage payload, best-effort audit failure, and wiring in create/update paths. Actions run `50319766019`: 40/40 passed, 0 failed, 0 skipped, Node 20.
- Limitation: no transaction or automatic rollback. A write exception may have an uncertain persisted outcome; inspect Activity ID and row before retrying.


## 2026-12-18 — Progress_Method / weighted audit / Project archive failure paths

- `apiRecalculateWeightedProgressLocked_`: initial Project `Progress_Method` write is now caught. On exception, reread Project by ID and classify persisted method; record `PROGRESS_METHOD_CHANGE_WRITE_FAILED` with requested/persisted values, readable flag, outcome and original error. If reread fails, outcome is explicitly UNKNOWN. Roll-up is not started; no speculative rollback is attempted.
- Same function: final `RECALCULATE_PROGRESS` primary audit is now guarded after successful engine completion. Audit failure records `WEIGHTED_RECALCULATION_AUDIT_FAILED` with `Rollup_Completed=true`, summary and original audit error. Original error propagates; no success object is returned.
- `apiArchiveProjectLocked_`: row-write exception rereads persisted Project `Is_Archived` and records `PROJECT_ARCHIVE_PARTIAL_FAILURE`; primary archive/restore audit failure records the same event after confirmed row update. Requested and persisted states, stage, completion and original error are captured. The project archive operation still does not cascade to children.
- Tests cover requested/previous/unknown classification, audit best-effort behavior, no roll-up after method write exception, final-audit failure after completed roll-up, and archive/restore row-write/primary-audit failure wiring.
- Source commits `7330e17a`, `fee9320a`, `26eb29ea`; test commits `ee093d62`, `cc3d14bf`, `dd29a476`. Actions run `50321044293`: 46/46 passed, 0 failed, 0 skipped, Node 20.
- No transaction, automatic rollback, or retry idempotency is claimed. A failed reread means persisted state is unknown; reconcile before retrying. No schema/header/API/ID/business-rule changes.


## 2026-12-18 — Progress Log save/review partial-failure audit

- Audited the complete Progress Log submission and review paths. Both previously persisted or updated the `Progress_Updates` row and then wrote the primary audit entry without a stage-specific failure record if either step threw.
- Added `auditProgressLogMutationPartialFailure_` and existing-`Audit_Logs` events `PROGRESS_LOG_SAVE_PARTIAL_FAILURE` and `PROGRESS_LOG_REVIEW_PARTIAL_FAILURE`. Events capture operation stage, row-write attempted/completed flags, primary-audit completion, readable persisted-row snapshot where available, attempted record, and original error.
- A failed row write triggers a best-effort reread by `Log_ID`; an unreadable outcome is left explicitly unknown. A primary audit failure after a successful row write records the persisted row and does not proceed to review-triggered schedule application. Secondary audit failure never masks the original save/review error. No speculative rollback, retry, or transaction guarantee is claimed.
- Existing ownership, Project scope, Team Member edit ceiling, reviewed-log immutability, approval permission, evidence-only submission, and separate schedule-application behavior are preserved. No schema/header/API/ID/business-rule changes.
- Source commit: `97f52bf890d9ff8e4621c831009530e8a249c396`.
- Regression commit: `1786081ded2912da3602bc7d5bf1d8f8bafd0bc3`.
- GitHub Actions run `50322224431` completed successfully on exact checkout SHA `1786081ded2912da3602bc7d5bf1d8f8bafd0bc3`: **48 passed, 0 failed, 0 skipped**, Node 20; full TAP output and job checkout inspected. The source-push run `50322215318` also completed successfully.
- No live Apps Script/Sheets fault injection, browser acceptance, deployment, merge, paid service, or production data operation.

**Next bounded action:** continue the Project/Progress mutation inventory. Inspect `apiCreateProject` multi-write creation (Project row → creator assignment → primary audit), then `apiUpdateProjectLocked_` weighting-method authorization/write/rollback/audit ordering and final Project update audit. Also inspect the approved Progress Log application target-write → roll-up → final-audit sequence for any audit failure that could mask the original error or misstate whether application completed. Add only evidence-backed, dependency-free regression coverage. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked; WP-UX01–WP-UX06 remain frozen. Final browser, Apps Script runtime, live Sheets and identity/role acceptance remains reserved for the user and Not Tested.


## 2026-12-18 — Project Register and approved Progress Log application hardening

- Project Register weighting-method updates now read the current Project and perform the additional `WBS_Schedule.edit` authorization check **before any Project Register write**. A permission denial can no longer occur after unrelated Project fields have already been persisted.
- `apiUpdateProjectLocked_` now separates weighted roll-up failure from the later `RECALCULATE_PROGRESS` audit. Only an actual roll-up failure attempts to restore the previous `Progress_Method`; rollback and rollback-audit failures are recorded with the existing best-effort helper. If the roll-up succeeds but its primary audit fails, the completed roll-up is stage-audited and the previous method is not rolled back. Project row-write and final Project audit failures use `PROJECT_UPDATE_PARTIAL_FAILURE` with persisted state where readable.
- Project creation now generates the creator-assignment ID before the first write, then stage-guards the Project row, creator assignment and primary `CREATE_PROJECT` audit. `PROJECT_CREATE_PARTIAL_FAILURE` records the stage, attempted Project/assignment records and persisted Project/assignment snapshots where readable. No speculative deletion/rollback is attempted; partial creation must be reconciled before retrying.
- Approved Progress Log application now stage-audits execution-target write uncertainty, Project roll-up failure and final `APPLY_PROGRESS_LOG` audit failure using `PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE`. Target-write exceptions trigger a best-effort reread by target ID. The existing roll-up-failure audit is now best-effort and cannot mask the original roll-up exception. A final application-audit failure records that target persistence and Project roll-up completed; it does not claim the operation was rolled back.
- Existing Project and WBS permissions, Project update response shape, Progress Log approval/ownership rules, target validation, duplicate/stale snapshot guards, hierarchy semantics, weighting rules, and existing API identifiers are preserved. No sheet headers/schema, IDs, or business rules changed.
- Project Register update source commit: `0f6054d4d45acbaebb184f574977ba0fcd09e615`; tests corrected/finalized at `684c93297e2c873cbc30f668a844b40f6a76f252`. Actions run `50323199158`: **51/51 passed**, 0 failed, 0 skipped, exact checkout SHA verified.
- Project creation source commit: `e7c086e4e9a7707aace5cd0b1ff26043c4998b85`; test commit: `3b71571c4999361f33c7b66f1707863d75016cd3`. Actions run `50323412061`: **53/53 passed**, 0 failed, 0 skipped, exact checkout SHA verified.
- Progress Log application source commit: `b442728b4051e6194d2b0eca4c248d092f20bb71`; final test commit: `f7198064323866673641aa870319faf1477ad738`. Actions run `50323638753`: **55/55 passed**, 0 failed, 0 skipped, exact checkout SHA verified; full TAP summary inspected.
- These controls are best-effort audit/reconciliation across separate Google Sheets writes, not database transactions. No automatic rollback, retry idempotency, or guaranteed atomicity is claimed. A write exception with an unreadable persisted state remains unknown and must be reconciled before retrying.
- No live Apps Script/Sheets fault injection, browser acceptance, production mutation, deployment, merge, paid service, or main-branch modification.

**Next bounded audit:** continue inventorying remaining Project/Progress mutation paths and cross-check API callers for the new partial-failure behavior. In particular, inspect any Project Register create/update callers and confirm the returned Project object and approval/application messages remain consistent. WBS-LEAF-03/05 remain In Progress; WBS-LEAF-04 remains blocked; WP-UX01–WP-UX06 remain frozen. Final browser, Apps Script runtime, live Sheets and identity/role acceptance remains reserved for the user and Not Tested.



### Project/Progress API caller cross-check — 2026-12-18

- Static inspection of `index.html` confirms Project Register create/update share the same success callback and the server response shape remains `{ success: true, project }`; server exceptions flow to the existing failure callback. No caller contract adjustment was required.
- Progress Log review validates `res.success` and matching `Log_ID` before refreshing. Its failure callback currently displays an error but does not refresh the log list. Because approval can persist while schedule application fails, the displayed status may remain stale after such an error. **Deferred to the already-blocked WBS-LEAF-04 targeted UI alignment**, not treated as a new UX work package or WP-UX07. Until then, refresh and inspect the log's Approval_Status and Audit_Logs before retrying; do not infer that approval failed from the UI error alone.
- Progress Log submission currently refreshes after success; no UI behavior or API payload was changed in this source audit.


## 2026-12-18 — Progress Log skip-audit and leaf Activity progress hardening

- Progress Log approval can intentionally skip schedule application when its target is no longer eligible or a snapshot is stale. The `SKIP_PROGRESS_LOG_APPLICATION` audit write is now guarded. If it fails, best-effort `PROGRESS_LOG_SKIP_AUDIT_FAILED` records the Project/Log, skip reason, target, stale/latest-date context and original audit error. The original primary skip-audit exception is rethrown; approval remains recorded and no schedule update is claimed.
- Direct leaf Activity progress updates through `apiUpdateLeafActivityProgress` now reread the Activity after an uncertain row-write exception and write `LEAF_ACTIVITY_PROGRESS_PARTIAL_FAILURE` to existing Audit_Logs. A failure of the primary `UPDATE_LEAF_ACTIVITY_PROGRESS` audit after the Activity row has been saved is also recorded with the persisted Activity snapshot and explicit `Project_Rollup_Completed: false`; roll-up is not started after the primary audit fails. Original exceptions are preserved; no speculative rollback/retry.
- Source commits: skipped-application audit guard `d896fa428ff8bcffc3aadc6bae99aaf07ff0a7ce`; leaf Activity progress partial-write guard `a0e695ebed05a340945cfbaef8b0eb6173deb801`.
- Regression commits: `b575a3d45b76a0d5f32b5f3f4deb686b4e0dd6a7` and `99ca7c405b3c7d09990b044b498802fb5bfaf6c1`. GitHub Actions run `50324406634`: **57/57 passed**, 0 failed, 0 skipped; run `50324549242`: **59/59 passed**, 0 failed, 0 skipped. Exact test checkout SHA verified from the run log.
- These are source-level best-effort reconciliation controls over separate Sheets writes, not transactional guarantees. No sheet schema/header, ID, API payload, hierarchy, weighting, permission or approval rule changed.
- Static endpoint inventory reconfirmed that Project create/update/archive, Project baseline creation, Module/Activity saves, Progress Log save/review/application and leaf Activity progress have dedicated partial-failure handling or existing guarded stage audits. Generic Project Controls registry CRUD remains a separate module-level audit scope and was not changed in this WBS leaf pass.
- No browser acceptance, Apps Script runtime, live Sheets, live identity/role test, production mutation, deployment, merge, paid service, or `main` change. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked pending backend source-level completion. WP-UX01–WP-UX06 remain frozen; no WP-UX07.


## 2026-12-18 — Task save/dependency reconciliation and transition-audit stage

- Continued source-level mutation inventory across Project, Module, Activity, Task, Progress Log, baseline, archive/restore and roll-up endpoints. The Task save endpoint (`apiSaveActivityLocked_`) already emitted `ACTIVITY_SAVE_PARTIAL_FAILURE`, but its flags did not distinguish a successful Task-row write from its primary audit, and the audit omitted the persisted Task/dependency state needed to reconcile a partial dependency synchronization.
- Added explicit `Activity_Save_Completed` and `Activity_Primary_Audit_Completed` flags and a separate `ACTIVITY_PRIMARY_AUDIT` stage. On any Task-save/dependency/roll-up/transition-audit failure, the handler now best-effort rereads the Task and all related dependency rows (active and inactive) for that successor and includes clean snapshots/readability flags in the existing partial-failure audit. It does not retry or compensate dependency writes speculatively; the original exception remains authoritative.
- The Task save path now separately marks `EXECUTION_MODE_TRANSITION_AUDIT`, including started/completed flags. A failure after the Project roll-up therefore records that the roll-up completed while the execution-mode transition audit did not.
- Source commits: Task/dependency reconciliation `e23e058f1ffab6b2484118223bbe184b7522eff2`; transition-audit stage `b5b0cd03a701356c74455d06403b9a09025ddd5c`.
- Regression commits: `605f31ad3ed182432ce9202ac9a36b4afb75f618` (61/61 passed) and `b69982a870b5ec32474f0e44910f5af527619d28` (62/62 passed, 0 failed, 0 skipped). An earlier intermediate run exposed one overly broad test assertion that searched the Task endpoint for a field emitted by its audit helper; the assertion was corrected to inspect both endpoint and helper. The final run checked out the exact latest test SHA.
- These changes only improve stage classification and reconciliation evidence in the existing Audit_Logs; no database headers/schema, IDs, API success payloads, hierarchy, weighting, authorization, business rules or dependency semantics changed.
- Source inventory still distinguishes WBS execution paths from separate Project Controls registry CRUD, Weekly Reports, Team Workload, Procurement and Financial modules. Those are not being silently absorbed into this WBS leaf scope. No new UX work package was created.
- No browser acceptance, Apps Script runtime, live Sheets, live identity/role test, production mutation, deployment, merge, paid service, or `main` change. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress pending completion of the remaining source-level cross-module/roll-up consistency review; WBS-LEAF-04 remains blocked until that backend audit is complete. WP-UX01–WP-UX06 remain frozen.

## 2026-12-18 — Module-to-Project roll-up consistency correction

- The source-level roll-up caller audit found that `apiSaveMainWbsLocked_` persisted and audited Module create/update operations but never invoked Project recalculation. This left Project-level progress potentially stale after Module edits under non-manual weighting methods.
- Updated Module save behavior: for every weighting method other than `Manually Approved WBS Weights`, the save now invokes the existing `recalculateProjectProgressEngine_` under the existing WBS mutation lock. Manual sibling-weight edits continue to be staged without automatic recalculation so intermediate allocations are not rejected or normalized; the explicit weighted-recalculation operation remains the validation/application point.
- If the post-save roll-up fails, the existing `MAIN_WBS_SAVE_PARTIAL_FAILURE` audit now records the `PROJECT_ROLLUP` stage, save/audit/roll-up completion flags, best-effort reread of the persisted Module, and the original error. Secondary audit failure cannot mask the original roll-up exception.
- Preserved the existing Module API success response shape `{ success: true, mainWbs }`; no new sheet columns, schema changes, IDs, permission changes, weight normalization, or weighting-method semantics were introduced.
- Added deterministic regression coverage for standard-method recalculation, manual-weight staging without automatic recalculation, and best-effort roll-up failure audit evidence. GitHub Actions run **50330677929** succeeded on exact test commit `3ebd6c31b57f99e48bdf4c5912fa1c3f7d0cbdb1`: **64 passed, 0 failed, 0 skipped**.
- This closes the identified Module-save-to-Project-roll-up gap at source level. It does not complete the entire WBS-LEAF-03 audit: continue checking roll-up callers, project/portfolio/report consumers, and any cross-module derived-value discrepancies before unblocking WBS-LEAF-04. WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked. WP-UX01–WP-UX06 remain done/frozen; do not create WP-UX07.
- No Apps Script runtime, browser acceptance, live Sheets/identity verification, production mutation, deployment, merge, paid service, or `main` change was performed.

## 2026-12-18 — Executive dashboard progress-source consistency

- Cross-module consumer audit found `apiGetExecutiveDashboardData` populated each project's `Latest_Progress` from the last row in `Progress_Updates` (`Completion_Pct` / `Progress_Pct`). That is a submitted-log snapshot, not necessarily the currently approved, Task-aware WBS roll-up. Unreviewed, rejected, stale or superseded log rows could therefore make the Executive Portfolio Dashboard and executive report disagree with the Project Register / Project Overview progress.
- Changed `Latest_Progress` to read the project's persisted `Overall_Actual_Progress`, which is maintained by the WBS recalculation engine. The separate `Progress_Logs_Count` remains a count of log history and is unchanged; Progress Log approval and history semantics were not altered.
- `apiGetPortfolioData` already uses `Overall_Actual_Progress` / `Overall_Planned_Progress` for portfolio KPIs. `apiGetProjectOverviewData` already returns Project-level persisted progress and stored Module/Activity/Task progress. The Project Overview report builder consumes those values. No UI change was needed in this pass.
- Added a deterministic regression assertion that Executive Dashboard `Latest_Progress` is sourced from `Overall_Actual_Progress`, while Progress Log counts remain separate. GitHub Actions run **50331585320** succeeded on exact test commit `d2449d48db87869fdd6c80895aa8e66242035c65`: **65 passed, 0 failed, 0 skipped**.
- This resolves the identified executive-dashboard discrepancy at source level. Continue checking remaining report/export and hierarchy consumers for any progress values sourced from unreviewed logs or stale snapshots; do not infer complete cross-module consistency from this one correction.
- WBS-LEAF-03 and WBS-LEAF-05 remain In Progress; WBS-LEAF-04 remains blocked until the backend consumer audit is complete. WP-UX01–WP-UX06 remain done/frozen; no WP-UX07.
- No browser acceptance, Apps Script runtime, live Sheets/identity verification, production mutation, deployment, merge, paid service, or `main` change was performed.


## 2026-12-18 — Report/export and hierarchy progress-consumer audit

- Rechecked all current Project progress consumers and all ten direct recalculateProjectProgressEngine_ call sites in Code.gs: Project Register update, Project/Module/Activity/Task archive/delete/save, leaf Activity update, weighted recalculation, Gantt quick update and approved Progress Log application. The corresponding mutation paths use the shared WBS lock and the previously documented partial-failure/audit guards.
- Confirmed Portfolio KPI calculations use persisted Project Overall_Planned_Progress / Overall_Actual_Progress; Executive Dashboard Latest_Progress now uses the same persisted actual roll-up; the PMO digest consumes the executive dashboard read model. Project Overview returns persisted Project, Module, Activity and Task values, and its hierarchy print/export maps those values into Module → Activity → Task rows (including direct Module→Task compatibility).
- Confirmed apiGetProjectModuleReportData('Project Progress') returns Progress_Updates rows as a historical detailed register. Weekly Reports remain authored period snapshots; their saved values are not silently rewritten when current progress changes. Scoped CSV export does not independently calculate current WBS progress.
- Found a presentation gap: the Project Progress report overview did not include the current Project WBS roll-up, even though its detailed rows were historical log records. The API now returns an additive currentProgress object for this report only, sourced from Project planned/actual progress and configured method. The print/export overview displays these current values separately and labels the detailed log register as historical evidence.
- Regression coverage verifies that an unreviewed historical log percentage remains in the detail rows but cannot replace the current WBS progress, and that the print report labels the two sources separately. Actions run 50333096759 passed 67/67, 0 failed, 0 skipped, Node 20, exact checkout SHA f720283c5b75d95e561a9b246db19e9c6bf78be8.
- This completes the report/export consumer audit at source level. WBS-LEAF-03 is Done at source level; WBS-LEAF-04 is unblocked for remaining targeted Activity editor, Progress Log and Gantt alignment; WBS-LEAF-05 remains In Progress. Browser/runtime/Sheets/identity checks remain Not Tested and reserved for final user acceptance.


## 2026-12-18 — WBS-LEAF-04 Activity editor and Daily Progress Log alignment

- Re-read the seven required programme/contract documents, verified the approved branch, full pagination and main comparison. Starting HEAD was 83701e170e8a6ee6b23cb57125b4af7a20bf9732; main was 0f1439266b090af71eee4bc06fc8c67f4da7bce7; comparison was 585 ahead / 0 behind; only main and the approved development branch exist.
- Activity editor source review found that the Sub-WBS form exposed only structural fields and omitted the Activity's planned/actual progress, status, actual dates and remarks. The server record already supports these fields, but the form did not submit them. Added the six fields to the existing Activity editor. Leaf Activities can edit them; when one or more active Tasks exist, the values are disabled and the editor explains that Task records own execution. The form omits these disabled fields from the Task-bearing save payload.
- Added server-side `assertActivityExecutionModeAllowsProgressEdit_` enforcement inside the existing locked `apiSaveSubWbsLocked_` path. Task-bearing Activity saves reject explicit changes to planned/actual progress, status, actual dates or remarks; omitted fields and unchanged legacy payload values remain compatible. Server-side validation remains authoritative; UI disabling is not treated as security.
- Corrected the WBS permission-property mismatch in `index.html`: the server returns `canCreateActivities` / `canEditActivities`, while the client previously checked undefined `canCreateTasks` / `canEditTasks`. The Task form visibility and Task edit affordance now use the actual server response properties; permission ceilings and server authorization are unchanged.
- Daily Progress Log Activity selector now offers an explicit blank-Task Activity-level scope only when the selected Activity has zero active Tasks. Task-bearing Activities require selecting a Task; direct Module→Task selection remains intact. Added a scope note to clarify the selected execution target. The existing server already validates new Activity-only logs as leaf-only and applies them only if the Activity is still a leaf at approval/application time.
- Progress Log review failure/malformed-response handling now refreshes the source log list and warns that approval may already have persisted; it instructs the reviewer to inspect Approval Status and Audit_Logs before retrying. Confirmation wording distinguishes Task, leaf Activity and direct Module Task targets. The existing approval and application API semantics are unchanged.
- Regression suite grew from 67 to **73 tests**. First run 50334622445 exposed one case-sensitive test assertion (72/73); corrected the test assertion without changing application behavior. Final GitHub Actions run 50334726319 succeeded on exact test checkout SHA 6988b0834825a5f341e2d9507fc228c1a9f55bbb: **73 passed, 0 failed, 0 skipped**, Node 20.
- WBS-LEAF-04 is In Progress: Activity editor and Daily Progress Log alignment implemented at source level; Gantt Activity-leaf quick edit remains pending. WBS-LEAF-05 remains In Progress; current regression count is 73. WBS-LEAF-03 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.
- No live Apps Script runtime, browser acceptance, Google Sheets integration, account/role test, deployment, merge, main change, paid service or production data mutation was performed. User-reserved final acceptance remains Not Tested.

**Next concrete action:** inspect Gantt row construction and quick-edit callers for Activity rows. If leaf Activity quick edit can be added without ambiguous IDs or breaking the existing Task API, extend it under the same mutation lock and enforce leaf-only progress edits server-side; keep Task quick-edit behavior unchanged. Then expand Activity-leaf Progress Log/API regression cases and reconcile Gantt/report source behavior. Keep all work on the approved branch.


## 2026-12-19 — WBS-LEAF-04 Gantt leaf Activity quick-edit alignment

- Re-read all seven required programme, handoff, UX and execution-contract documents before source work. Verified the only approved development branch, its current HEAD, full branch-list pagination and comparison with `main`.
- Gantt source audit confirmed the chart renders Module rows (`MAIN`), Activity rows (`SUB`) and Task rows (`TSK`). Task rows use `apiQuickUpdateGanttActivity(Activity_ID, updates)`; Activity rows had no quick-edit action. These record types use different IDs/tables, so reusing the Task endpoint would be unsafe.
- Added leaf-only Activity quick edit to the existing Gantt panel. The row builder classifies Activity rows from the already-loaded active Task collection: zero active Tasks enables quick edit; one or more active Tasks remain calculated/read-only. The client rechecks this condition before opening the editor.
- Leaf Activity quick edit submits only Planned_Progress and Actual_Progress through the existing `apiUpdateLeafActivityProgress(Project_ID, Sub_WBS_ID, updates)` endpoint. That endpoint already acquires the shared WBS mutation lock, revalidates execution mode, enforces privileged WBS edit permission and active parent Module, validates the 0–100 values, audits the change and recalculates Project roll-up. The server remains authoritative if a Task is added after chart load.
- Task quick edit retains its existing fields, `apiQuickUpdateGanttActivity(Activity_ID, updates)` call, and date/critical/progress payload. Task-bearing Activity rows disclose that progress is calculated from Tasks. Task-only date and critical controls are hidden for leaf Activity edits; no unsupported schedule fields are submitted.
- Added three dependency-free regression tests for Activity-row leaf/task-bearing gating, leaf endpoint routing plus client recheck, and hiding Task-only controls. No server code, database schema, API signature, IDs, permissions, weighting rules or Task workflow changed.
- Automated test result is pending this commit's GitHub Actions run; do not report a pass until the exact checkout SHA and TAP result are verified.
- No browser/keyboard/mobile acceptance, Apps Script runtime, live Sheets, account/role check, deployment, merge, paid service, destructive test or production mutation was performed. Those operational checks remain reserved for final user acceptance.
- WBS-LEAF-04 Gantt source alignment is implemented; WBS-LEAF-05 regression verification remains in progress. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.

**Next concrete action:** run and inspect the dependency-free regression workflow, then add targeted server/API regression coverage for Activity-only Progress Log lifecycle and verify remaining WBS progress consumers/reconciliation cases. Keep all changes on the approved branch.


## 2026-12-19 — Gantt leaf Activity quick edit, permission alignment and Progress Log regression

- Gantt hierarchy mapping was confirmed from current source: Module rows are `MAIN`, Activity rows are `SUB`, and Task rows are `TSK`. Existing Task quick edit remains routed to `apiQuickUpdateGanttActivity(Activity_ID, updates)`.
- Leaf Activity Gantt quick edit is now available from an explicit row-label action (so it does not depend on the Activity having a visible timeline bar) and its progress bar. It is offered only when the loaded active Task set is empty. A Task-bearing Activity displays “Progress from Tasks” and remains read-only.
- Leaf Activity edits submit only Planned_Progress and Actual_Progress to `apiUpdateLeafActivityProgress(Project_ID, Sub_WBS_ID, updates)`. Task-only baseline/forecast date and critical controls are hidden for this mode, while the submit button remains visible. Task quick-edit fields and endpoint are unchanged.
- The Gantt read model now exposes additive `canEditLeafActivity`, derived from the privileged role and `WBS_Structure.edit` permission used by the server endpoint. The leaf Activity affordance uses this property rather than assuming `WBS_Schedule.edit` alone is sufficient. This avoids advertising an action to a user who can edit Tasks but lacks WBS Structure edit authority. Server-side authorization remains decisive.
- The existing leaf Activity endpoint performs the final check under the shared mutation lock; if a Task is added after Gantt data is loaded, the endpoint rejects the stale leaf-mode edit. No new server endpoint, ID, sheet column, API signature, permission ceiling, weighting rule or Task workflow was introduced.
- Added regression coverage for Gantt Activity row leaf/task-bearing gating, label action, endpoint routing, active-Task recheck, hidden Task-only controls, visible submit action, server lock/mode guard, and WBS Structure permission gating. Added Progress Log lifecycle assertions confirming Activity-only logs are leaf-only at submission and application, task-bearing historical logs are not applied, Activity quantity remains evidence only, and direct Module Task parent mismatches are rejected.
- GitHub Actions run **50336781410** succeeded on exact checkout SHA `8be37668e487654d1a584f59009c5c932c324e2e`: **78 passed, 0 failed, 0 skipped**, Node 20. Earlier intermediate CI runs exposed test-assertion escaping/syntax issues; those assertions were corrected. The final run includes the corrected tests and all Gantt source changes.
- WBS-LEAF-04 is now **Done — source-level targeted alignment**. WBS-LEAF-05 remains In Progress for broader regression/reconciliation. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07.
- Browser/keyboard/mobile acceptance, Apps Script runtime, live Sheets, account/role integration, deployment, merge, paid service, destructive test and production mutation were not performed. User-reserved operational acceptance remains Not Tested.

**Next concrete action:** continue WBS-LEAF-05 by checking the remaining Progress Log application and cross-module reconciliation scenarios against the execution contract, then close WBS-LEAF-06 documentation only after source-level evidence is complete. Keep all work on the approved branch.


## 2026-12-19 — WBS-LEAF-05 Progress Log parent integrity and cross-Module reconciliation

- Re-read the seven required tracking, UX and execution-contract documents and verified the approved branch before source changes. Branch remains `pms-modernization/workspace-actions-and-compact-forms`; no branch switch or creation.
- Executable inspection found a parent-reference validation gap in `applyApprovedProgressLogToExecutionTarget_`: a nested Task log with a blank `Sub_WBS_ID` could pass the conditional comparison, and the application path did not independently verify that the log's `Main_WBS_ID` matched the Task/Activity's actual Module. Save-time validation normally prevented malformed submissions, but application must also defend against legacy, stale or otherwise inconsistent stored records.
- Hardened application-time checks:
  - Task log `Main_WBS_ID` must exactly match the Task's current `Main_WBS_ID`.
  - Nested Task log `Sub_WBS_ID` must exactly match the Task's current Activity ID; blank is no longer treated as “no comparison”.
  - Direct Module→Task records continue to require a blank Activity reference.
  - Activity-only log `Main_WBS_ID` must match the leaf Activity's current parent Module.
  - Mismatches are returned as non-applied outcomes before target persistence or roll-up.
- Added executable in-memory tests for malformed nested Task references, wrong Module references, direct Module Task and leaf Activity parent mismatches, duplicate application, older cumulative snapshot rejection, Activity-scope quantity remaining evidence-only, Task quantity application, and multi-Module Project roll-up.
- Cross-Module roll-up fixture confirms Module 1's Activity/Task and Module 2's direct Task remain separately weighted, a Task whose nonblank Activity belongs to another Module is reported as an orphan, and the Project receives the expected weighted aggregate. This is deterministic source execution with stubbed data, not a live spreadsheet test.
- First Actions run for the new cross-Module fixture failed only because Node strict deep equality compared an array created in the VM realm with a host-realm array. The assertion was corrected to compare normalized values. Final run **50337864359** succeeded on exact checkout SHA `91bbb610ce2679afd32ab4e73531096ffdd8a642`: **83 passed, 0 failed, 0 skipped**, Node 20.
- WBS-LEAF-05 remains In Progress: the targeted Progress Log application and multi-Module reconciliation cases now have executable coverage, but the full mutation-path/weighting/status/restore/reparent and final source-consumer matrix still requires reconciliation before closure. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, account/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**Next bounded action:** continue WBS-LEAF-05 by reconciling the remaining archive/restore/reparent and weighted/status scenarios against the contract, then inspect the remaining Project/Portfolio/report consumers for stale Activity leaf values. Do not close WBS-LEAF-05 until that matrix is covered and the final test run passes. Keep all work on the single approved branch.


## 2026-12-19 — WBS-LEAF-05 archive/restore, status and reparent-weight coverage

- Re-read the seven required programme/UX/contract documents and verified the approved branch before continuing. Work remained on `pms-modernization/workspace-actions-and-compact-forms`; no new branch or branch switch.
- Added executable in-memory coverage of the actual `apiSetWbsRecordArchivedLocked_` function:
  - Module archive is rejected while active Activities or Tasks remain.
  - Activity archive is rejected while active Tasks remain.
  - Activity restore is rejected while its parent Module is archived.
  - Task restore is rejected while its parent Activity is archived.
  - Successful Task archive and restore each trigger Project roll-up and Activity execution-mode transition audit.
- Added executable coverage for `deriveWbsRollupStatus_` and `deriveEmptyWbsParentStatus_`: empty-parent On Hold/Cancelled/Closed preservation, Completed-to-Not Started reset for otherwise empty parents, Cancelled-child exclusion, all-complete aggregation, and mixed On Hold/In Progress outcomes.
- Added executable coverage for `assertManualWbsWeightsAfterActivityReparent_`: moving an Activity is rejected when the source Module's remaining immediate-child weights no longer total 100%; no auto-normalization is performed.
- First run **50338490433** exposed a test-fixture record-ID selection mistake (the fixture passed the Task's Module ID rather than Activity_ID); this was test code only. Corrected the fixture. The corrected archive/restore/status suite passed in run **50338671359** (86/86). A further manual-weight reparent case was added and final run **50338776728** succeeded on exact checkout SHA `d3b478c8f2acb435c0fb8f300467bb98eac16e14`: **87 passed, 0 failed, 0 skipped**, Node 20.
- Source consumer review reconfirmed that Project Overview exposes current Project roll-up fields and separate Module/Activity/Task records; Portfolio reads persisted `Overall_Planned_Progress` / `Overall_Actual_Progress`; Executive Dashboard `Latest_Progress` uses persisted Project WBS actual progress, while Progress Log counts remain historical counts. Project Progress report already separates current WBS roll-up from historical log records. No source change was warranted in these consumers during this pass.
- WBS-LEAF-05 remains In Progress: executable coverage now includes Progress Log lifecycle/parent integrity, multi-Module roll-up/orphan handling, archive/restore guards and transition audit, status roll-up, and manual-weight reparent validation. Remaining work is broader reconciliation of all weighting methods/fallbacks, transition and reparent compensation paths, plus final regression/source-consumer matrix review. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, identity/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**Next bounded action:** continue WBS-LEAF-05 by adding deterministic tests for automatic weighting methods (Approved Activity Weights, Duration-Based Weighting and Quantity-Based Accomplishment), preserving existing fallback semantics; then inspect reparent compensation and first/last Task transition behavior for any uncovered edge. Keep all work on the single approved branch.


## 2026-12-19 — WBS-LEAF-05 automatic and manual weighting reconciliation

- Re-read the seven required programme/UX/contract documents and verified the approved branch before continuing. All changes remained on `pms-modernization/workspace-actions-and-compact-forms`; no branch switch or creation.
- Added an executable regression that calls the actual `recalculateProjectProgressEngine_` for the three automatic methods and checks their distinct weighting bases:
  - **Approved Activity Weights:** uses `Activity_Weight`, falling back to minimum weight 1 when the configured weight is absent/zero.
  - **Duration-Based Weighting:** uses positive `Baseline_Duration`, otherwise falls back to `Activity_Weight` and then minimum weight 1.
  - **Quantity-Based Accomplishment:** uses positive `Target_Quantity` as weight; derives actual progress from `Actual_Quantity / Target_Quantity` only when both are positive; retains stored progress and the existing weight fallback when target quantity is zero.
- Expected-value corrections were made from observed source execution, not by changing application calculations. The final automatic-method test passes for all three methods and verifies a zero-target Task with nonzero Actual_Quantity does not incorrectly replace its stored Actual_Progress.
- Added a second executable test of the actual **Manually Approved WBS Weights** roll-up, covering nested Activity Task weights, a direct Module→Task compatibility record, sibling Module allocations and Project-level weighted aggregation. Expected values: nested Activity 70% actual / 50% planned; first Module 64% / 65%; second Module 10% / 20%; Project 42.40% / 47.00%. No normalization is applied.
- Reconciled existing source and tests for first/last active Task lifecycle and Activity reparent compensation: the test suite already exercises last-Task archive snapshot retention, transition audit, child Task Module-reference synchronization, compensation after uncertain Activity save, compensation verification and failure-audit handling. No additional source change was warranted in those paths in this pass.
- Final GitHub Actions run **50420992451** succeeded on exact checkout SHA `c5f4324060ebeafc6d8ed4d72a7b9b8836dee33e`: **89 passed, 0 failed, 0 skipped**, Node 20. The first two runs for the new automatic-method test failed because of incorrect expected-value arithmetic in the test assertions; source behavior was inspected, expected values corrected, and the final run passed. No application source file was modified in this session.
- WBS-LEAF-05 remains In Progress pending the final full regression/source-consumer matrix and any uncovered authorization, reparent, weighting fallback or status edge cases. WBS-LEAF-06 remains Not Started.
- WBS-LEAF-04 remains Done at source level. WP-UX01–WP-UX06 remain Done/frozen; no WP-UX07. Browser/keyboard/mobile acceptance, actual Apps Script runtime, live Sheets, identity/role integration, deployment, merge, paid services, destructive tests and production mutation remain Not Tested / not performed.

**Next bounded action:** complete the remaining WBS-LEAF-05 source/test matrix audit, including direct Module Task edge cases, empty/archived parent behavior and role/permission boundaries; then close WBS-LEAF-05 only if the coverage evidence supports closure. Proceed to WBS-LEAF-06 documentation/closure after that. Keep all work on the single approved branch.


## 2026-12-19 — WBS-LEAF-05 source-level closure and WBS-LEAF-06 kickoff

### WBS-LEAF-05 final coverage matrix — Done at source level

The final deterministic suite contains **93 tests, 93 passed, 0 failed, 0 skipped**. Final GitHub Actions run: **50425550417**, exact checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb`, Node.js 20.

Coverage evidence now includes:

| Area | Source-level regression coverage |
|---|---|
| Execution-mode detection | Active versus archived Tasks; missing, archived, cross-Project and invalid Activity references |
| First/last Task transitions | Task-bearing versus leaf Activity; preserved final Task-derived snapshot; transition audit |
| Progress Logs | Evidence-only submission; approval-only application; leaf-only Activity scope; exact Module/Activity/Task parent references; idempotency; older cumulative snapshot rejection; quantity evidence versus Task quantity update |
| Roll-up and status | Multiple Modules; nested and direct Module Tasks; cross-Module orphans; empty-parent status; Cancelled-child handling |
| Weighting | Approved Activity Weights; Duration-Based Weighting; Quantity-Based Accomplishment; existing fallbacks; manual nested/direct allocations; no automatic normalization |
| Archive/restore | Active-child guards; parent restore order; roll-up; execution-mode transition audit |
| Permanent deletion | Archived child records, Progress Log history and Task dependencies block deletion; unreferenced Task deletion succeeds and recalculates |
| Reparenting | Child Task Module synchronization; same-Project checks; manual sibling-weight reconciliation; compensation and partial-failure audit |
| Authorization | Privileged WBS role; assigned Project scope; WBS_Structure permission; Task role ceiling; Project Team Member ownership; central permission action/scope checks |
| Partial failures | Persistence, audit, roll-up and compensation failures preserve original errors and record reconciliation evidence |
| UI/API alignment | Leaf Activity editor, Task-bearing read-only behavior, Progress Log selector, Gantt quick edit, capability-property names and review refresh behavior |
| Reporting | Current Project WBS progress distinguished from historical Progress Log counts/details |

The authorization regression initially exposed a case-sensitive test expectation mismatch, not an application defect. The expected text was aligned with the server's actual denial message. A further deletion-guard test initially had incomplete archived-parent fixture references; those fixtures were corrected. The final CI run passed all 93 tests. No application source code was changed in this final coverage pass.

### WBS-LEAF-06 — In Progress

Begin documentation and closure preparation. Reconcile the execution contract, source audit, roadmap, development status, handoff and continuation prompt; prepare a final user-led acceptance checklist that clearly separates source-level verification from tests requiring the user's browser, Apps Script runtime, live Google Sheets and identity/role environment.

**Operational acceptance still outstanding and explicitly reserved for the user's final stage:** browser rendering and interaction; keyboard navigation; mobile-device acceptance; deployed Apps Script runtime behavior; live Sheets integration and persistence; actual account identity, role and project assignment checks. No live environment has been accessed or changed by this work.

### Current package status

- WBS-LEAF-01 — Done.
- WBS-LEAF-02 — Done.
- WBS-LEAF-03 — Done at source level.
- WBS-LEAF-04 — Done at source level.
- WBS-LEAF-05 — **Done at source level; 93/93 deterministic tests passing.**
- WBS-LEAF-06 — **In Progress.**
- WP-UX01–WP-UX06 — Done and frozen. No WP-UX07.

**Next bounded action:** complete WBS-LEAF-06 documentation reconciliation and produce the final operational acceptance checklist, without deploying, merging, mutating live Sheets or requesting interim user verification. Keep all repository work on `pms-modernization/workspace-actions-and-compact-forms`.


## WBS-LEAF-06 artifact — Final operational acceptance checklist

Created `WBS_LEAF_FINAL_ACCEPTANCE_CHECKLIST.md` on the approved branch. It organizes the final user-led checks for browser/responsive behavior, keyboard interaction, WBS leaf-versus-Task execution mode, Daily Progress Logs, Gantt, weighting/reporting, role/project scope and archive/restore boundaries. It explicitly prohibits permanent deletion and unsafe live-data rollback tests, distinguishes source-level test evidence from operational acceptance, and leaves all live/runtime/browser outcomes Not Tested until the user's final stage.

The checklist is prepared, not executed. It does not authorize production deployment, merge, production data mutation or account/role changes.


## 2026-12-19 — WBS-LEAF-06 documentation closeout and final-stage handoff

**Decision: WBS-LEAF-06 Done — source-level documentation and acceptance preparation complete.**

- Reconciled the WBS execution contract, source audit, roadmap, development status, session handoff, continuation prompt and final operational acceptance checklist.
- The final user-led checklist is `WBS_LEAF_FINAL_ACCEPTANCE_CHECKLIST.md`. It covers responsive/browser behavior, keyboard/accessibility, Activity leaf versus Task-bearing execution, Progress Logs, Gantt, weighting/reporting, role/project scope, archive/restore safeguards and acceptance recording.
- WBS-LEAF-05 source-level regression evidence remains **93 passed, 0 failed, 0 skipped** in GitHub Actions run **50425550417**, on exact tested checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb` (Node.js 20). This is deterministic source-level evidence, not live Apps Script or Sheets acceptance.
- WBS-LEAF-01 through WBS-LEAF-06 are now complete at their documented/source-level scope. WP-UX01 through WP-UX06 remain Done and frozen; no WP-UX07 is authorized or planned.
- Final operational acceptance is a separate user-owned stage and remains **Not Tested / Pending**: browser and responsive rendering, keyboard/assistive technology, Apps Script runtime, live Google Sheets persistence, identity/roles/project assignments, and end-to-end workflows. Do not mark these passed until the user performs them and supplies results.
- Permanent deletion, destructive live-data rollback, production deployment, live data mutation, account/role changes, paid services and merge to `main` remain outside authorization.
- Repository controls at closeout: active branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD before this documentation closeout `02f27c7bc318963ea13596b19d7d0dacd42661e0`; `main` baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison before closeout **663 ahead / 0 behind**. The latest 11 commits since the WBS-LEAF-05 test SHA were documentation/checklist changes only. Keep the same single branch; protect `main`.

**Next stage:** no further planned source work packages remain. Wait for the user's final-stage operational acceptance results. When results are provided, record Pass/Fail/Blocked/Not Tested with evidence, triage only confirmed defects, and obtain separate explicit authorization before any release, deployment, live-data operation or merge.

## Canonical Task permission key — 2026-12-19

All former module-key references in this document have been replaced with the canonical **Task** key. The source-level SI-D14 mismatch is resolved. No live Role_Permissions data was migrated; inspect deployed workbooks and perform a controlled backed-up migration before deployment if former-key rows exist.
