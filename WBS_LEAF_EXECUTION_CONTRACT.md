# WBS Leaf Activity — Execution-Mode Contract

**Work package:** WBS-LEAF-02 — Define Execution-Mode Contract  
**Status:** **Complete — contract baseline documented**  
**Date:** 2026-12-18  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source audit:** `WBS_LEAF_SOURCE_AUDIT.md`

## 1. Purpose and authority

This contract defines how PMS-VRY manages progress when an Activity has no Tasks, how progress rolls from Activity to Module to Project, and how the application changes execution mode when Tasks are added, archived, restored, or removed.

The approved user-facing hierarchy remains:

**Project → Module → Activity → Task**

Internal source mapping:

| User-facing concept | Internal record |
|---|---|
| Project | `Projects` |
| Module | `Main_WBS` |
| Activity | `Sub_WBS` |
| Task | `Activities_Schedule` (`Activity_ID`) |

The existing direct Module→Task compatibility path remains supported. A Task with blank `Sub_WBS_ID` is a direct Module child; it is not an Activity and must not be silently converted, deleted, or reparented.

This is the approved design baseline for WBS-LEAF-03 through WBS-LEAF-06. It does not itself implement application behavior. Implementation must preserve existing IDs, sheet headers/schema, records, APIs where possible, authorization ceilings, audit history, Task workflows, and configured progress-method semantics.

## 2. Execution modes and source of truth

### 2.1 Leaf Activity mode

An Activity is in **Leaf Activity mode** when:
- The Activity record is not archived.
- Its parent Module is active.
- It has **zero non-archived Task records** whose `Sub_WBS_ID` equals that Activity's `Sub_WBS_ID`.

In Leaf Activity mode:
- The Activity record is the authoritative execution record.
- Authorized schedule editors may maintain Activity planned progress, actual progress, status, actual dates, remarks, and relevant quantity fields.
- An Activity-scoped Daily Progress Log may update actual progress only after approval/application.
- Activity progress is rolled into its parent Module, then Project, using the Project's existing configured weighting method.
- The Activity's actual progress must not be overwritten by an empty Task collection.

Archived Tasks do not make an Activity Task-bearing. A Task with status `Cancelled` but `Is_Archived` false remains an active Task record for execution-mode detection.

### 2.2 Task-bearing Activity mode

An Activity is in **Task-bearing mode** when it has one or more non-archived Task records attached by `Sub_WBS_ID`.

In Task-bearing mode:
- Task records are the sole source of planned and actual progress for the Activity.
- Activity planned/actual progress and derived status are calculated/read-only in Activity editing and Gantt progress controls.
- Direct Activity progress writes and Activity-scoped progress-log application are rejected server-side.
- Activity dates/description/owner/remarks may remain editable where existing permissions allow, but those edits must not override Task-derived progress or derived status.
- The Activity is included in Module roll-up as one weighted child.

The UI may expose a clear read-only explanation such as “Progress calculated from Tasks”; this is a targeted WBS behavior requirement, not a new UX/UI work package.

### 2.3 Task directly under a Module

A Task with a valid active `Main_WBS_ID` and blank `Sub_WBS_ID` remains a direct Module child for backward compatibility.

- It contributes to the Module roll-up using the existing configured weighting rules.
- It does not create an Activity execution mode.
- Its progress log must be recorded as a direct Module Task log, not as an Activity-only log.
- Existing direct-Task records and their IDs remain unchanged.

A nonblank `Sub_WBS_ID` that points to a missing, archived, or cross-Module Activity is **orphaned/invalid**, not a direct Module Task. It must be surfaced for reconciliation and excluded from normal roll-up until repaired; never reinterpret a stale parent reference as a deliberate direct-Task assignment.

## 3. Progress fields and status ownership

### Leaf Activity

- `Planned_Progress` remains separate from actual progress. It may be maintained by an authorized schedule editor using the existing 0–100% range and the approved schedule/planned-progress process.
- `Actual_Progress` is a cumulative actual-to-date value from 0–100%.
- The current Activity (`Sub_WBS`) save contract does not define `Target_Quantity` / `Actual_Quantity` fields. Do not add Activity quantity columns as part of this workstream. Activity-leaf actual progress is therefore recorded as a 0–100% value; quantity entered on an Activity-scoped Progress Log remains evidence in the log and is not treated as a persisted Activity quantity.
- Actual start/finish dates and status follow the existing project schedule conventions.
- A privileged user may make a direct correction through an authorized schedule edit; the server must validate range, project scope, execution mode and reason/audit context.
- Project Team Members submit progress evidence through Daily Progress Logs; they cannot directly alter the Activity or bypass approval.

### Task-bearing Activity

- `Planned_Progress` and `Actual_Progress` are derived from active Tasks.
- `Status` is derived from child Task statuses using the existing status roll-up semantics.
- The Activity's stored progress fields are outputs of recalculation, not independent inputs.

### Status semantics retained

To avoid an unapproved change to current business meaning:
- Existing status vocabulary is retained; no new status values are introduced by this workstream.
- Parent status derivation continues to treat `Completed` and `Closed` as complete for status purposes.
- A Task with exact status `Completed` and zero actual progress continues to receive the existing 100% weighted-progress treatment. `Closed` does not gain an automatic 100% progress override.
- `Cancelled` Tasks remain active records unless archived. Their last recorded progress and approved weight remain in the weighted calculation (frozen contribution); they are excluded from the parent status decision as the existing helper does.
- If all child statuses are Cancelled, preserve the existing parent status behavior rather than silently changing it.
- A Task-bearing Activity cannot be directly marked Completed while any active Task remains incomplete. Completion is derived.
- A leaf Activity at 100% actual progress is set to `Completed`; if an authorized correction reduces progress below 100%, its status must no longer remain Completed solely because of the previous value. Explicit `On Hold` / `Cancelled` / `Closed` decisions remain privileged status decisions.

## 4. Weighting and roll-up contract

1. The Project's configured `Progress_Method` remains authoritative. No method is silently replaced and no automatic equal weighting is introduced.
2. Existing weighting bases and fallbacks are retained:
   - Manually Approved WBS Weights: existing immediate-child allocation validation remains; required sibling allocations total 100% within the existing tolerance. No automatic normalization.
   - Quantity-Based Accomplishment: positive target quantity is the weight basis for records that actually carry that field (currently Task records). For a leaf Activity/Sub WBS record, no quantity fields exist in the current source contract, so the existing WBS weight fallback (then unit weight) is used and its reported `Actual_Progress` remains authoritative. Task actual percentage continues to derive from cumulative actual quantity / target quantity when both are positive, capped at 100%.
   - Duration-Based Weighting: positive baseline duration is the weight basis; existing fallback to configured Activity/WBS weight and then unit weight remains.
   - Existing approved Activity/WBS weight basis remains the default/fallback.
3. Planned and actual progress are rolled separately at every level.
4. A leaf Activity's stored values are consumed as the Activity child values. A Task-bearing Activity's values are computed from its Tasks before the Module roll-up.
5. Direct Module Tasks remain siblings of Module Activities in the Module roll-up, under existing weighting rules.
6. No active child records at a Module or no active Modules at Project level must not leave stale prior progress or create false 100% completion. The deterministic empty-parent result is 0% planned / 0% actual. Preserve an explicit parent status such as On Hold/Cancelled/Closed; otherwise use Not Started. A leaf Activity with no Tasks is not an empty parent: it is an executable leaf and its own values are authoritative.
7. Cancelled items retain their frozen progress and weight contribution under the existing weighting basis. Removing a cancelled item's weight from the denominator requires an explicit separately approved reallocation; this workstream does not silently renormalize weights.
8. Frontend Overview, Gantt, charts, exports and reports must use the same effective weight/fallback behavior as the backend. They must not display a different weighted result merely because a quantity/duration value is missing.
9. Orphaned Tasks (nonblank invalid `Sub_WBS_ID`) are excluded from normal roll-up and reported as reconciliation exceptions. They must not be counted as direct Module Tasks.

## 5. Daily Progress Log contract

### Scope identification

| Log scope | Required identifiers |
|---|---|
| Activity leaf | `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`; blank `Activity_ID` |
| Task under Activity | `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID` |
| Direct Module Task (compatibility) | `Project_ID`, `Main_WBS_ID`; blank `Sub_WBS_ID`; populated `Activity_ID` |

The server validates that all selected records belong to the same Project and that the Task belongs to the selected Activity or Module.

### Submission, review and application

- Project Team Members may submit/edit their own unreviewed logs under the existing `Progress` permission. Submission never changes live schedule progress.
- Only a role with server-side `Progress.approve` may approve/reject a log. Existing role ceilings and Project assignment checks remain in force.
- An approved Activity-leaf log can be applied only if the Activity is still in Leaf Activity mode at application time.
- If a Task has been added after submission, the Activity-only log remains historical evidence; it must not overwrite Task-derived progress. The reviewer may approve the evidence without applying it, with the non-application reason recorded in audit history.
- A Task-scoped log can be applied only to the exact Task and valid parent chain selected at submission/review.
- Rejected logs never affect progress.
- Reviewed logs are immutable for ordinary submitters. Corrections are made by a new log or by a privileged, audited correction path; prior log history is retained.
- Reported progress and quantity are cumulative-to-date snapshots, consistent with the current API's replacement behavior, not additive increments. For Activity-leaf logs, `Reported_Progress_Pct` is the persisted actual-progress value; `Quantity_Accomplished` remains log evidence only because the current Activity record has no quantity fields. For Task logs, existing Task quantity behavior remains unchanged.
- An older-dated snapshot must not overwrite a newer applied snapshot. The application path must detect prior application from existing audit history and reject stale/out-of-order application unless an authorized correction explicitly records a reason.
- Applying the same `Log_ID` more than once is idempotent: after the first successful application, a repeat is a no-op and must not add quantity or create a second effective progress change.
- Application writes actual progress/quantity, actual start/finish dates when appropriate, and recalculates Activity→Module→Project in the same guarded server operation.
- Preserve the existing `Progress_Updates` columns. Use existing `Audit_Logs` to record log ID, previous/updated execution values, decision, application result and reason; do not add a schema column solely for this workflow.

## 6. First-Task and last-Task transitions

### Leaf Activity → Task-bearing Activity (first active Task added)

1. The server reads the current Activity and child Task set under the same mutation guard.
2. Before adding the first active Task, record an execution-mode transition audit containing the Activity's last leaf progress/status/date snapshot and the transition reason.
3. Create the Task with its own explicit initial progress (normally 0%, unless the authorized Task payload explicitly provides a valid value).
4. Do **not** copy the Activity's previous progress into the new Task. Doing so would duplicate or falsely transfer earned progress.
5. Recalculate the Activity from its active Tasks and then Module/Project. From this point, Activity progress is derived/read-only.
6. Keep the previous leaf snapshot in audit history. It is historical evidence, not a second contribution to the new Task-based calculation.

### Task-bearing Activity → Leaf Activity (last active Task archived or removed)

1. Archive/restore/delete is performed under the same mutation guard and server-side authorization.
2. When no active Tasks remain, retain the Activity's last persisted Task-derived planned/actual progress, status and dates as the initial leaf snapshot. Do not reset it to zero.
3. Record the mode transition and before/after values in `Audit_Logs`.
4. Recalculate Module/Project with the Activity now acting as a leaf.
5. Subsequent direct Activity updates or Activity-only logs may manage progress under the leaf rules.

### Restore of an archived Task

- Restoring a Task under an active Activity changes the Activity back to Task-bearing mode.
- Recalculate from all non-archived Tasks; do not blend the prior leaf value into Task values.
- If the parent Activity or Module is archived, restore must be rejected until the parent is restored.
- A restored Task retains its ID and historical log/dependency links.

### Permanent deletion

- Archive is preferred for historical schedule records.
- A Task with any Progress_Updates or dependency references cannot be permanently deleted; it must be archived.
- If a Task with no historical references is permanently deleted, preserve the Activity's last persisted progress as the leaf starting value and record the deleted Task snapshot in the existing audit log.
- Activity/Module permanent deletion is prohibited while child records or Progress_Updates reference them. Preserve history; do not cascade-delete.

## 7. Archive, restore, reparent and hierarchy integrity

- A Module cannot be archived while it has active Activities or active direct Module Tasks. Archive children first; no implicit cascade.
- An Activity cannot be archived while it has active Tasks. Archive its Tasks first; archiving the last Task triggers the Task-bearing→Leaf transition.
- A Task can be archived independently. If it is the last active Task under an Activity, execute the leaf transition.
- Restoring an Activity requires an active parent Module. Restoring a Task requires an active parent Module and, when `Sub_WBS_ID` is populated, an active parent Activity.
- Reparenting within a Project is allowed only after validating the full target parent chain. A Task moved from an Activity to another Activity or directly to a Module remains the same Task record and retains its ID/history; recalculate the source and destination parent roll-ups.
- Reparenting an Activity to another Module in the same Project must update its active child Tasks' Module reference consistently under one guarded operation; if the complete parent/child update cannot be performed safely, reject the reparent. Do not leave a Task pointing to a different Module than its Activity.
- Cross-Project reparenting/migration is not supported by this workstream. Reject it rather than changing Project_ID or ownership implicitly.
- An archived/missing parent reference is never treated as a direct Module Task. Existing legacy orphan records are preserved and reported for controlled reconciliation.

## 8. Recalculation triggers and consistency

A successful mutation affecting the execution tree or progress must recalculate the affected Project before returning success:

- Create/update/delete/restore/archive/reparent Module, Activity or Task.
- Change Task/Activity weight, quantity, baseline duration, planned/actual progress or status where that field is a calculation input.
- Change Project `Progress_Method`.
- Apply an approved Activity- or Task-scoped Progress Log.
- Gantt quick edit or any other schedule endpoint that changes progress inputs.
- Restore/archive transitions that change the active child population.

For same-Project source/destination reparenting, recalculate once after the complete mutation. If validation or roll-up fails, do not report success; preserve a recoverable/auditable state and surface the failure. Use a server-side mutation guard/lock around mode detection, transition, persistence and roll-up to prevent concurrent first-Task/last-Task races. Do not claim database transaction guarantees that Apps Script/Sheets do not provide.

## 9. Authorization and audit

- Preserve server-side role ceilings, Project assignment checks, record ownership checks and existing privileged WBS role requirements.
- Direct Activity progress edits use the existing privileged `WBS_Schedule.edit` / WBS structure authorization path; client-side controls are not a security boundary.
- Project Team Members continue to submit only their own Progress logs and cannot directly change Activity progress or apply a log.
- Applying a log requires `Progress.approve` and a valid active execution target.
- Management remains read-only.
- Every direct Activity progress correction, log submission/review/application, execution-mode transition, Task archive/restore/delete, reparent and roll-up failure must be traceable in the existing `Audit_Logs` structure.
- Audit entries must include record IDs, previous/updated values, actor, timestamp, action and reason where applicable.
- Do not add new roles, widen permission ceilings, or allow UI visibility to substitute for server authorization.

## 10. API and UI contract

- Existing API identifiers and payload compatibility must be retained where possible; new Activity-leaf operations must be server-validated and project-scoped.
- The WBS API/UI permission-property mismatch must be corrected without changing effective permissions: server response properties and UI consumers must use one consistent contract for Task create/edit capabilities. Preserve a compatibility alias if removing the old name would break an existing client.
- Activity editor:
  - Leaf mode: show editable planned/actual progress, status, actual dates and remarks only to authorized users.
  - Task-bearing mode: show calculated progress/status as read-only and identify Tasks as the source.
- Daily Progress Log:
  - Permit Activity selection with Task blank only for a leaf Activity.
  - Require Task selection for Task-bearing Activities.
  - Keep direct Module Task selection compatible.
- Gantt:
  - Leaf Activity progress quick edit may be enabled for authorized users.
  - Task-bearing Activity progress remains calculated/read-only; Task rows retain existing quick-edit behavior.
- Project Overview, portfolio, reports and exports must display the same persisted/derived values and effective weighting semantics.
- These are targeted WBS/Scheduling behavior changes under WBS-LEAF-04, not a reopening of WP-UX01–WP-UX06 and not a new WP-UX07.

## 11. Acceptance criteria for the contract

WBS-LEAF-02 is complete when the following are documented and carried forward as binding requirements:

- [x] Leaf Activity and Task-bearing Activity modes are unambiguous.
- [x] Direct Module→Task compatibility is retained.
- [x] Progress/status ownership and planned/actual separation are defined.
- [x] Activity-only Progress Log scope, approval, ordering and idempotency are defined.
- [x] First-Task and last-Task transitions preserve history and avoid double counting.
- [x] Archive/restore/reparent/delete integrity rules are defined.
- [x] Existing weighting methods and status semantics are explicitly preserved, with deterministic empty-parent handling.
- [x] Recalculation triggers and concurrency guard requirement are defined.
- [x] Existing role ceilings, Project assignment and audit controls are preserved.
- [x] Targeted editor, log, Gantt and API/UI compatibility requirements are defined.
- [x] No new sheet headers/columns are required by this contract.

## 12. Implementation boundary and known follow-up

- WBS-LEAF-02 is a design/contract work package only. No application source or database schema is changed by this document.
- WBS-LEAF-03 must implement server-side mode detection, validation, transitions, progress-log application, recalculation, locking and audit behavior.
- WBS-LEAF-04 must implement only the targeted Activity editor, Daily Progress Log, Gantt and API/UI capability alignment.
- WBS-LEAF-05 must provide zero-cost deterministic/static regression checks for all transition, weighting, status, authorization and reconciliation cases. No repository-local test harness existed at audit time; if a test harness is added, it must be dependency-free and must not require secrets, live Sheets or paid services.
- Browser acceptance, keyboard/mobile acceptance, Apps Script runtime and live Google Sheets/identity verification remain **Not Tested** and reserved for the user's final stage.
- No production deployment, live data mutation, account/role change, paid service or merge to `main` is authorized by this contract.

**Next package:** WBS-LEAF-03 — Backend Persistence & Roll-up. Do not begin WBS-LEAF-04 UI work before backend execution-mode behavior is implemented and source-level regression coverage is in place.
