# PMS-VRY WBS / Scheduling Roadmap — Activity-Level Execution

**Status:** WBS-LEAF-01 complete; WBS-LEAF-02 execution-mode contract next  
**Date:** 2026-12-18  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`

## 1. Purpose

Close the functional gap that prevents a user from reliably managing progress on an Activity that has no Tasks, while preserving the approved hierarchy:

**Project → Module → Activity → Task**

An Activity may be an executable leaf when it has no Tasks. If it has Tasks, progress is derived from those Tasks and is not independently editable. In either case, its progress must correctly contribute to its parent Module and then to the Project.

This is a WBS/Scheduling functional-correctness workstream. It is not a seventh UX/UI work package and does not reopen the six completed WP-UX packages.

## 2. Completed source audit — authoritative findings

The full source map and gap matrix are recorded in [WBS_LEAF_SOURCE_AUDIT.md](WBS_LEAF_SOURCE_AUDIT.md) (audit commit `aff5de03955a350c44c8eb347479af51f021f5f2`). This replaces the preliminary observations below.

- Internal mapping: Project = `Projects`; Module = `Main_WBS`; Activity = `Sub_WBS`; Task = `Activities_Schedule` records keyed by `Activity_ID`.
- The backend roll-up engine already preserves stored Activity progress when the Activity has no active Tasks and includes that Activity in the Module roll-up. This is partial source-level support, not a complete user workflow.
- The Activity editor does not expose planned/actual progress, status, or actual dates. Daily Progress Log can save an Activity-scoped log without a Task, but only applies progress when a Task `Activity_ID` is selected. Gantt displays Activity progress but quick edit is Task-only.
- Adding the first Task recalculates the Activity from its Tasks and can overwrite prior leaf progress without a defined transition. Last-Task archive/restore/delete and Activity/Module archive/reparent/delete paths do not consistently recalculate.
- The roll-up engine has weighting/status edge cases: Cancelled Tasks are excluded from parent status but included in weighted progress; Closed/Completed handling differs; empty Module behavior can preserve stale progress in standard methods; client-side quantity/duration weighting can differ from backend fallback behavior.
- Archiving an Activity with active Tasks creates inconsistent orphan handling across standard/manual weighting and the WBS tree/Gantt.
- Static API/UI mismatch: the WBS API returns `canCreateActivities` / `canEditActivities`, while the UI reads `canCreateTasks` / `canEditTasks`.
- Existing direct Module→Task assignment is supported as a compatibility path. WBS-LEAF-02 must explicitly disposition it; do not silently remove it.
- No test/spec/fixture files or repository-local automated test harness were found. Browser, Apps Script runtime, and live Sheets behavior remain untested.

**Audit boundary:** source inspection only; no application source or database schema was changed. No runtime/browser/Sheets result is claimed.

## 3. Target business rules

- **Leaf Activity (zero Tasks):** Activity is the lowest populated execution level. Authorized users can record actual progress, status, actual dates, remarks/evidence, and progress history at Activity level.
- **Parent Activity (one or more Tasks):** Task records are the source of actual progress. Activity progress is calculated from Tasks according to the configured weighting method and is read-only in direct Activity editing.
- **Roll-up:** Activity contributes to Module; Module contributes to Project. Use existing approved weighting semantics. Do not silently substitute equal weighting or change the weighting model.
- **Planned vs actual:** Keep planned progress separate from actual progress. Do not infer one from the other.
- **Status:** Parent status must be consistent with its applicable children and existing status rules. Cancelled/On Hold/Completed semantics must be preserved and explicitly tested.
- **No executable children:** A parent with no applicable execution children must not be automatically marked 100% complete. A leaf Activity is an execution endpoint, not an empty parent.
- **Auditability:** Direct Activity updates and Daily Progress Log approvals must be traceable; do not bypass approval or audit controls.
- **Compatibility:** Existing IDs, sheet headers, historical records, APIs, authorization boundaries, dependencies, baseline/schedule fields, and Task-based behavior must remain compatible unless a narrowly justified migration is separately approved.

## 4. Work packages and sequence

| ID | Work package | Scope | Status |
|---|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | Source map and gap matrix completed; findings recorded in `WBS_LEAF_SOURCE_AUDIT.md`. | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | Settle active-Task detection, direct Module→Task compatibility, progress ownership, approval, weighting/status, archive behavior and first/last-Task transitions. | **Next — Not started** |
| WBS-LEAF-03 | Backend persistence and roll-up | Add/repair Activity-level progress update and recalculation path; ensure approved logs apply to Activity leaves; preserve Task path and audit history. | Not started |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Expose direct Activity progress controls only for leaf Activities; show calculated/read-only progress when Tasks exist; make Daily Progress Log and Gantt correctly target the selected execution level. | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Validate all weighting methods, roll-ups, status, log approval, Gantt, historical compatibility, permission gates, and Task-based regression. | Not started |
| WBS-LEAF-06 | Documentation and closure | Update data-flow notes, tests/evidence, known limitations, session handoff and final acceptance checklist. | Not started |

Work sequentially. Do not implement before WBS-LEAF-01 and WBS-LEAF-02 establish the complete behavior and compatibility contract.

## 5. Required source audit coverage

**WBS-LEAF-01 completion record:** the coverage below was inspected and the resulting source map/gap matrix is in `WBS_LEAF_SOURCE_AUDIT.md`. Any source changes discovered later must be reconciled against that audit.

Inspect the current branch versions of all relevant files, not only `Database.gs`, `Code.gs`, and `index.html`:

- WBS record creation/update/archive/restore/delete and relationship validation.
- All progress calculation methods and weighting validation.
- Every call site that recalculates Activity, Module, or Project progress.
- Activity/Task edit and quick-update APIs, including server-side permission checks.
- Daily Progress Log creation, review/approval, application, rejection, and audit behavior.
- Gantt data retrieval, rendering, quick edit, dependencies, baseline and forecast fields.
- Project Overview, dashboards, PMO summaries, reports, exports, and any other progress consumers.
- Database headers, schema setup/repair, migration/compatibility helpers, and test fixtures if present.

Produce a source map and a gap matrix before editing. Do not infer runtime behavior from UI labels alone.

## 6. Acceptance criteria / Definition of Done

- A leaf Activity can be updated without creating a dummy Task.
- Its direct progress, status, dates and remarks persist through the existing authorized server path.
- An approved Activity-level progress log applies to the Activity and is auditable.
- A Task-bearing Activity cannot receive conflicting direct progress updates; its progress is calculated from Tasks.
- Adding the first Task to a previously leaf Activity has a deterministic, documented transition that avoids silently mixing direct Activity progress with Task progress. Preserve history; do not silently discard data.
- Removing/archiving/restoring the last Task has deterministic, documented execution-mode behavior.
- Activity → Module → Project roll-up is correct for every supported weighting method and does not produce false 100% completion for empty parents.
- Planned and actual progress remain separate.
- Parent status and schedule/Gantt presentation remain consistent.
- Existing Task-based workflows and historical records pass regression checks.
- Server-side authorization, project scoping, validation and audit controls are preserved.
- Static/source tests and available automated tests pass with exact outcomes recorded.
- Browser, actual Apps Script runtime and live Google Sheets acceptance remain explicitly Not Tested until the user performs them in the final stage.

## 7. Explicit exclusions and controls

- No new development branch. Use only `pms-modernization/workspace-actions-and-compact-forms`.
- Do not merge into or modify `main`.
- Zero-cost only: no paid services, subscriptions, billing changes or paid hosting.
- No production deployment, live Google Sheets mutation, account/role changes, destructive test, or production data migration.
- Do not run interim browser/runtime/live-Sheets acceptance; the user reserved those checks for the final stage.
- Do not reopen WP-UX01 through WP-UX06. Any UI changes here are limited to the behavior required by this WBS/Scheduling workstream.
- Do not change the approved hierarchy, IDs, sheet headers, weighting semantics, or unrelated business rules.

## 8. Next action

WBS-LEAF-01 is complete. Next, complete WBS-LEAF-02 by documenting the execution-mode contract and resolving the decisions listed in Section 11 of `WBS_LEAF_SOURCE_AUDIT.md`. Do not implement application changes until that contract is complete.
