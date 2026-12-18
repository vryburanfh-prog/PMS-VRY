# Next Session Continuation Prompt — PMS-VRY WBS Leaf Activity Progress

Continue the PMS-VRY WBS/Scheduling workstream in:

Repository: https://github.com/vryburanfh-prog/PMS-VRY

**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms` (the existing UX/UI modernization branch). Do not create or switch to another development branch. Do not merge into or modify `main`.

## Mandatory first actions

1. Read the complete current `DEVELOPMENT_STATUS.md`.
2. Read the complete current `UX_UI_MODERNIZATION.md`.
3. Read `ROADMAP.md`, `SESSION_HANDOFF.md`, and `WBS_LEAF_SOURCE_AUDIT.md`.
4. Verify actual branch, latest HEAD SHA/date, branch comparison with `main`, and available branch list. Do not rely on stale SHAs in this prompt.
5. Inspect current source relevant to the next step before editing.
6. Reconcile with the latest authoritative handoff at the end of `DEVELOPMENT_STATUS.md`.

## Programme controls

- One branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- Zero-cost: no paid services, subscriptions, hosting, billing changes or paid dependencies.
- No deployment, production/live Google Sheets mutation, account/role changes, destructive tests, or merge to `main`.
- User reserves browser acceptance, actual Apps Script runtime verification and live Google Sheets/identity checks for the final stage. Do not request or perform interim acceptance.
- Preserve Project → Module → Activity → Task as the approved user-facing hierarchy.
- Preserve IDs, sheet headers/schema, existing records, API contracts, permissions, audit history, approved weighting semantics and existing Task workflows.
- WP-UX01 through WP-UX06 remain Done for source-level scope and closed/frozen. Do not reopen them or create WP-UX07. Strictly necessary WBS behavior UI changes belong only to WBS-LEAF-04.

## Workstream objective

An Activity with zero active Tasks must be manageable as an executable leaf, with progress rolling up to Module and Project. When Tasks exist, Task progress is the source and Activity progress is calculated/read-only.

Internal source mapping verified:
- Project = `Projects`
- Module = `Main_WBS`
- Activity = `Sub_WBS`
- Task = `Activities_Schedule` records keyed by `Activity_ID`
- Activity-scope log = `Progress_Updates` with `Sub_WBS_ID` and no `Activity_ID`
- Task-scope log = `Progress_Updates` with `Activity_ID`

The application currently permits direct Module→Task records (blank `Sub_WBS_ID`). Treat this as an existing compatibility path and explicitly disposition it in the execution-mode contract; do not silently remove it.

## Current work-package status

| ID | Work package | Status |
|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | **Next — Not started** |
| WBS-LEAF-03 | Backend persistence and roll-up | Not started |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Not started |
| WBS-LEAF-06 | Documentation and closure | Not started |

WBS-LEAF-01 findings are documented in `WBS_LEAF_SOURCE_AUDIT.md`, including the source map, five recalculation call sites, API/permission and UI traces, and gap matrix. Key findings include:
- The backend preserves a Task-free Activity's stored progress, but current UI does not provide direct Activity progress controls.
- Activity-only Daily Progress Logs can be saved but are not applied to the Activity.
- Gantt renders Activity progress but quick edit is Task-only.
- Adding the first Task can overwrite previous leaf progress; last-Task and archive/reparent/delete transitions are not consistently recalculated.
- Cancelled/Closed status and weighting behavior, empty Module behavior, and frontend/backend quantity/duration weight fallback need explicit disposition.
- Archiving an Activity with active Tasks produces inconsistent orphan behavior across weighting methods/views.
- The WBS API returns `canCreateActivities` / `canEditActivities`; the UI reads `canCreateTasks` / `canEditTasks`. This static source contract mismatch is not browser-verified.
- No repository-local automated test harness/fixtures exist in the inspected tree.

## Next action — WBS-LEAF-02 only

Define and document the execution-mode contract before changing application source. Resolve:
1. Zero-Task detection and active/archived Task semantics.
2. Direct Module→Task compatibility path.
3. Progress ownership: direct Activity leaf vs Task-derived Activity.
4. Planned vs actual progress and status/date/remarks rules.
5. Activity-only Progress Log submission, approval/rejection, application and history.
6. First Task addition and last Task archive/restore/delete transitions, preserving prior history.
7. Parent Activity/Module archive, restore, reparent and delete behavior.
8. Recalculation triggers after every relevant mutation.
9. Weighting methods, Cancelled/Closed behavior, empty-parent semantics and quantity/duration fallbacks.
10. Server-side role, project assignment, ownership and approval controls.
11. Audit evidence for direct changes, log application, mode transitions and parent roll-up.
12. UI/API property compatibility correction as a bounded WBS/Scheduling requirement.

Use `ROADMAP.md` and Section 11 of `WBS_LEAF_SOURCE_AUDIT.md`. Do not begin WBS-LEAF-03 or WBS-LEAF-04 until WBS-LEAF-02 is complete.

## Required completion behavior

At each substantive step:
- Record exact files changed and why.
- Record checks actually run and exact outcomes.
- Distinguish static/source checks from parser, runtime, browser, Apps Script and live Sheets tests.
- Update `DEVELOPMENT_STATUS.md`, `ROADMAP.md` and `SESSION_HANDOFF.md` as appropriate.
- Keep this prompt aligned with the next concrete action.
- Verify resulting commit and branch after updates.
- Never claim unperformed tests passed.

At session end, leave a resumable handoff with current branch HEAD, work-package status, evidence, limitations and one concrete next action.
