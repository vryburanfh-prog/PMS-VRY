# PMS-VRY Session Handoff — WBS Leaf Activity Progress

**Session date:** 2026-12-18  
**Session type:** WBS-LEAF-01 source and contract audit  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Audit starting HEAD:** `8e31477f1bcf565f9d8d06fbad022f95f43fd637`  
**Main baseline:** `0f1439266b090af71eee4bc06fc8c67f4da7bce7`  
**Comparison at audit start:** 322 ahead / 0 behind

## 1. Work completed

WBS-LEAF-01 — **Complete Source & Contract Audit: Done (source-level)**.

Created [WBS_LEAF_SOURCE_AUDIT.md](WBS_LEAF_SOURCE_AUDIT.md), commit `aff5de03955a350c44c8eb347479af51f021f5f2`. It contains the source map, persisted field mapping, calculation/weighting trace, all five recalculation callers, API/permission trace, UI consumer trace, gap matrix and WBS-LEAF-02 decisions.

## 2. Confirmed source mapping

- Project: `Projects`
- Module: `Main_WBS`
- Activity: `Sub_WBS`
- Task: `Activities_Schedule` records keyed by `Activity_ID`
- Progress log: `Progress_Updates`; `Sub_WBS_ID` identifies Activity scope and `Activity_ID` identifies Task scope.

The source also permits direct Module→Task assignments (blank `Sub_WBS_ID`). This existing compatibility path must be explicitly dispositioned in WBS-LEAF-02; do not silently remove it.

## 3. Principal findings

1. The roll-up engine already preserves stored Activity progress when no active Tasks exist and can include that value in Module→Project roll-up. This is partial backend support.
2. Activity editor does not expose direct planned/actual progress, status or actual dates.
3. Activity-scoped Daily Progress Logs can be saved without a Task, but save/review applies progress only when a Task ID is selected.
4. Gantt displays Activity progress but its quick-edit action is Task-only.
5. Adding the first Task recalculates the Activity from Tasks and can overwrite prior leaf progress without a defined transition or separate parent-progress audit event.
6. Last-Task archive/restore/delete and Activity/Module archive/reparent/delete do not consistently trigger roll-up.
7. Cancelled Task progress/status populations differ; Closed/Completed treatment differs; empty Module and client-side quantity/duration fallback behavior need contract/regression review.
8. Archiving an Activity while Tasks remain active produces inconsistent orphan handling across standard/manual weighting and WBS/Gantt views.
9. Static API/UI mismatch: API returns `canCreateActivities` / `canEditActivities`, while UI reads `canCreateTasks` / `canEditTasks`.
10. No repository-local test/spec/fixture harness exists in the inspected tree.

See the audit document for exact source references and the full gap matrix.

## 4. Work-package status

| ID | Work package | Status |
|---|---|---|
| WBS-LEAF-01 | Complete source and contract audit | **Done — source audit** |
| WBS-LEAF-02 | Define execution-mode contract | **Next — Not started** |
| WBS-LEAF-03 | Backend persistence and roll-up | Not started |
| WBS-LEAF-04 | Targeted UX/UI adjustment | Not started |
| WBS-LEAF-05 | Regression and reconciliation | Not started |
| WBS-LEAF-06 | Documentation and closure | Not started |

WP-UX01 through WP-UX06 remain closed/frozen. WBS-LEAF-04 is the only place for strictly necessary WBS behavior UI corrections; this does not reopen the UX/UI work packages.

## 5. Controls and limitations

- One branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- No merge to or modification of `main`.
- Zero-cost only.
- No application source or schema changes in WBS-LEAF-01.
- No deployment, live spreadsheet mutation, account/role changes, paid service or destructive test.
- Browser acceptance, actual Apps Script runtime and live Google Sheets/identity checks remain reserved for the user's final stage.
- All runtime/browser/live-Sheets verification remains **Not Tested**.

## 6. Next concrete action

Begin WBS-LEAF-02: write the execution-mode contract before implementation. Settle zero-Task detection, the direct Module→Task compatibility path, Activity/Task progress ownership, Activity-only Progress Log approval/application, first-Task and last-Task transitions, archive/reparent behavior, weighting/status semantics, recalculation triggers, authorization and audit/history. Use Section 11 of `WBS_LEAF_SOURCE_AUDIT.md` as the decision checklist.

**No application source edits until WBS-LEAF-02 is documented and reconciled with the roadmap.**
