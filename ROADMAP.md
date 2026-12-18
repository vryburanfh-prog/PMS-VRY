# PMS-VRY WBS / Scheduling Roadmap — Activity-Level Execution

**Status:** Prepared; source implementation not started  
**Date:** 2026-12-18  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`

## 1. Purpose

Close the functional gap that prevents a user from reliably managing progress on an Activity that has no Tasks, while preserving the approved hierarchy:

**Project → Module → Activity → Task**

An Activity may be an executable leaf when it has no Tasks. If it has Tasks, progress is derived from those Tasks and is not independently editable. In either case, its progress must correctly contribute to its parent Module and then to the Project.

This is a WBS/Scheduling functional-correctness workstream. It is not a seventh UX/UI work package and does not reopen the six completed WP-UX packages.

## 2. Current source findings (baseline)

The source uses legacy/internal record names that map conceptually as follows:

| Approved concept | Current source record |
|---|---|
| Project | Project |
| Module | `Main_WBS` |
| Activity | `Sub_WBS` |
| Task | `Activities` records (`Activity_ID`) |

The names must not be confused with the approved user-facing hierarchy.

Observed behavior in the audited branch:

1. `recalculateProjectProgressEngine_()` preserves an Activity's existing progress when it has no child Task records; the Module roll-up includes that Activity and the Project then rolls up from Modules.
2. This leaf-preservation behavior was visible in the audited calculation path, but end-to-end consistency across every weighting mode and every caller is not yet established.
3. The Activity editor does not expose actual progress, planned progress, or status fields in its current user-facing save payload.
4. `apiSaveSubWbs()` accepts/stores relevant Activity fields but does not itself trigger the complete project progress recalculation path.
5. Daily Progress Log can represent a Module + Activity scope without a Task, but the audited application path only applies the progress update when a Task record is selected.
6. Gantt shows Activity-level rows, but the inspected quick-edit path retrieves/updates Task records. Activity-level editing therefore needs a separate verified path.
7. No source changes were made during the assessment.

These are source-inspection findings, not runtime/browser/Sheets test results.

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
| WBS-LEAF-01 | Complete source and contract audit | Trace all progress methods, Activity/Task APIs, log approval/application, Gantt, schedule, reports, parent status and every recalculation caller. Confirm field/header mappings and permission checks. | **Next — Not started** |
| WBS-LEAF-02 | Define execution-mode contract | Specify reliable zero-Task vs has-Tasks detection, progress ownership, validation, weighting, status and transition behavior when Tasks are added/removed/archived/restored. | Not started |
| WBS-LEAF-03 | Backend persistence and roll-up | Add/repair Activity-level progress update and recalculation path; ensure approved logs apply to Activity leaves; preserve Task path and audit history. | Not started |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Expose direct Activity progress controls only for leaf Activities; show calculated/read-only progress when Tasks exist; make Daily Progress Log and Gantt correctly target the selected execution level. | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Validate all weighting methods, roll-ups, status, log approval, Gantt, historical compatibility, permission gates, and Task-based regression. | Not started |
| WBS-LEAF-06 | Documentation and closure | Update data-flow notes, tests/evidence, known limitations, session handoff and final acceptance checklist. | Not started |

Work sequentially. Do not implement before WBS-LEAF-01 and WBS-LEAF-02 establish the complete behavior and compatibility contract.

## 5. Required source audit coverage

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

Start WBS-LEAF-01 only after rereading `DEVELOPMENT_STATUS.md`, `UX_UI_MODERNIZATION.md`, and this roadmap; verify branch/HEAD and `main` comparison; then inspect all relevant source files. Deliver the source map and gap matrix before making implementation changes.
