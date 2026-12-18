# Next Session Continuation Prompt — PMS-VRY WBS Leaf Activity Progress

Continue the PMS-VRY WBS/Scheduling workstream in:

Repository: https://github.com/vryburanfh-prog/PMS-VRY

**The only permitted development branch is** `pms-modernization/workspace-actions-and-compact-forms`, the same branch used for UX/UI modernization. Do not create or switch to another development branch. Do not merge into or modify `main`.

## Mandatory first actions

1. Read the complete current `DEVELOPMENT_STATUS.md`.
2. Read the complete current `UX_UI_MODERNIZATION.md`.
3. Read `ROADMAP.md` and `SESSION_HANDOFF.md`.
4. Verify the actual active branch, latest HEAD SHA/date, and compare the branch with `main`. Do not rely on SHAs in this prompt if GitHub has advanced.
5. Inspect the current source files relevant to the next step before making any change.
6. Reconcile the next action with the latest authoritative status at the end of `DEVELOPMENT_STATUS.md`. Historical notes are audit trail only.

If any tracking document has newer instructions, the latest authoritative status and explicit user decisions take precedence.

## Programme controls

- One branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- Zero-cost policy: no paid services, subscriptions, hosting, billing changes or paid dependencies.
- Do not deploy, mutate production/live Google Sheets data, change Google account/roles, run destructive tests, or merge to `main`.
- User reserves browser acceptance, actual Apps Script runtime verification and live Google Sheets/identity checks for the final stage. Do not request or perform interim acceptance.
- Preserve Project → Module → Activity → Task hierarchy.
- Preserve IDs, sheet headers/schema, existing records, API contracts, permissions, audit history, approved weighting semantics and Task-based workflows.
- WP-UX01 through WP-UX06 are Done for source-level scope and remain closed/frozen. Do not reopen them or create WP-UX07. A strictly necessary Activity execution UI adjustment belongs to this WBS/Scheduling workstream only.

## Objective

Support an Activity as the executable leaf when it has no Tasks, so progress can be recorded at Activity level and rolled up to Module and Project. If Tasks exist, Task progress is the source and Activity progress is calculated/read-only.

Internal source naming currently maps conceptually:
- Module = `Main_WBS`
- Activity = `Sub_WBS`
- Task = `Activities` records (`Activity_ID`)

Do not mistake the legacy/internal names for the approved user-facing hierarchy.

## Current source assessment

- The inspected `recalculateProjectProgressEngine_()` path preserves an Activity's existing progress when it has no child Tasks and Module/Project roll-up includes Activity values. Full consistency across every weighting method and caller is not yet verified.
- Activity editor does not expose actual progress, planned progress or status in its current user-facing save payload.
- `apiSaveSubWbs()` stores relevant Activity fields but does not itself trigger the full project recalculation.
- Daily Progress Log can represent Activity scope without a Task, but the inspected application path only applies progress when a Task is selected.
- Gantt renders Activity rows, but the inspected quick-edit path targets Task records.
- No application source was changed during the assessment.

These are source-level observations, not runtime proof.

## Required sequence

**Next: WBS-LEAF-01 — Complete source and contract audit.**

Trace and document:
- All progress methods and weight validation.
- All recalculation call sites and parent status derivation.
- Activity and Task create/update/archive/restore/delete and relationship checks.
- Activity/Task editing APIs, Gantt quick edit, and server authorization.
- Daily Progress Log creation, approval/rejection and application to records.
- Schedule, baseline, dependency, forecast and Gantt data paths.
- Project Overview, dashboards, PMO summaries, reports and exports that consume progress.
- Database headers/schema setup, compatibility helpers and tests/fixtures.

Produce a source map and a gap matrix. Do not edit application source during this audit.

Then WBS-LEAF-02: document the execution-mode contract, including zero-Task detection, direct Activity progress fields, calculated/read-only behavior when Tasks exist, weighting, status, audit/approval, and deterministic transitions when the first Task is added or the last Task is archived/restored/removed. Preserve history; do not silently discard or combine progress.

Only after WBS-LEAF-01 and WBS-LEAF-02 are complete should implementation begin:
- WBS-LEAF-03 backend persistence, approval application and recalculation.
- WBS-LEAF-04 strictly targeted Activity editor, Daily Progress Log and Gantt UX behavior.
- WBS-LEAF-05 automated/source regression and reconciliation.
- WBS-LEAF-06 documentation and closure.

Follow `ROADMAP.md` for full acceptance criteria and exclusions.

## Required completion behavior

At each substantive step:
- Record exact files changed and why.
- Record tests/checks actually run and their exact results.
- Distinguish source/static tests from parser, runtime, browser, Apps Script and live Sheets tests.
- Update `DEVELOPMENT_STATUS.md`, `ROADMAP.md` and `SESSION_HANDOFF.md` as appropriate.
- Keep this continuation prompt aligned with the next concrete action.
- Verify the resulting commit and branch after each documentation/source update.
- Do not claim unperformed checks passed.

At session end, leave the repository in a resumable state with the latest branch SHA, completed/pending work packages, limitations and one concrete next action.
