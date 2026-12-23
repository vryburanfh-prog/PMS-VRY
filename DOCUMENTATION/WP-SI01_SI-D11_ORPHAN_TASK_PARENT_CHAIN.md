# SI-D11 — Strict Task Parent-Chain Integrity

**Status:** Source implementation complete; automated regression verification passed. Browser, Apps Script runtime, and live Google Sheets acceptance remain pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Revision:** 2026-12-22  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Owner-approved parent-chain contract

The canonical hierarchy is:

**Project → Module → Activity → Task**

- Project contains Modules only.
- Module contains Activities only.
- Activity contains Tasks only.
- Task has no children.
- A Module without Activities is a valid progress-bearing leaf.
- An Activity without Tasks is a valid progress-bearing leaf.
- Every Task must reference an active Module and an active Activity in the same Project. The Activity's `Parent_Main_WBS_ID` must match the Task's `Main_WBS_ID`.

A blank `Sub_WBS_ID` is **not** a direct Module→Task relationship. It is a missing Activity parent and must be classified as an orphan with reason `MISSING_ACTIVITY_PARENT`. Missing, archived, cross-Project, or mismatched Activity references are also hierarchy exceptions.

This owner-approved rule supersedes the earlier WBS-LEAF-02 / SI-D11 direct Module Task compatibility decision dated 2026-12-18. The earlier decision is retained only as historical decision context.

## Source implementation

- `validateTaskParentChain_` is the shared validator for persisted roll-up, read-side progress projection, Project Overview, and Gantt.
- `Database.gs` no longer creates a direct-Task-under-Module allocation group. Module progress derives only from Activities; Activity progress derives only from Tasks.
- `ProgressMeasurement.gs` uses the same strict Activity-child calculation. Childless Modules and Activities retain their own progress as leaf values.
- Task save requires an active Activity parent and verifies that the Activity belongs to the selected Module. The Module reference is derived/verified from the Activity.
- Gantt quick update and Task restore require an active Activity parent.
- Daily Progress Logs require an Activity leaf or a Task under an Activity. Module leaf progress remains in the existing Project Progress **Update WBS Progress** workflow.
- Activity leaf eligibility checks the complete parent chain. An orphan Task that references an Activity blocks direct Activity-leaf progress editing until reconciled.
- Module leaf progress editing is blocked while unresolved orphan Tasks still reference that Module.
- Database import preflight rejects Tasks with blank or invalid Activity parents and no longer counts direct Module Tasks in manual sibling-weight validation.
- WBS/Schedule forms require a Parent Activity. WBS tree, Gantt, Overview breakdown, and exports no longer display orphan Tasks as valid Module children. Orphans remain visible in integrity diagnostics and separate report/export exception sections.
- WBS numbering is generated only for valid Module → Activity → Task paths. No `1.0.1` direct Module Task numbering remains.

## Existing record handling

Existing Task rows with blank `Sub_WBS_ID` or another invalid parent chain are **not deleted, auto-reparented, archived, or rewritten**. They remain stored and are surfaced as integrity exceptions with zero valid assigned/earned project weight. An authorized user must explicitly edit/reconcile each affected Task under a valid Activity. No Google Sheets schema/header changes or bulk data migration are part of this source correction.

## Verification coverage

Regression coverage is being aligned for:
- Blank Activity parent, missing/archived Activity, cross-Project Activity, and mismatched Module/Activity parent references.
- Valid Task-only-under-Activity roll-up and zero weighting for orphan Tasks.
- Childless Module and Activity progress behavior.
- Task create/edit, Gantt quick update, restore, Daily Progress Log, and import-preflight enforcement.
- WBS hierarchy, Gantt, Overview, numbering, and export rendering.
- Manual weighting: Module sibling weights apply to Activities; Activity sibling weights apply to Tasks.

Automated verification passed: WBS Leaf Regression 121/121; WBS Consumer Parity 157/157; Progress Log Lifecycle 22/22; WP-SI01 Consolidated Regression 324/324 — 624 passed, zero failures. Source/test verification head: `9159f7a31f9f5014ef0a63d4e3f9ed5f46f8bc2c`; latest PR #109 head is `345a0ad247052be7fe5a21efad8f518aefb4765c` (subsequent commits updated tracking documentation only). The WBS Leaf workflow ran on `7d8a6c85`, with no subsequent changes to its source or test file. No browser acceptance, Apps Script runtime verification, live Google Sheets mutation, deployment, merge, or paid service is authorized in this work package.
