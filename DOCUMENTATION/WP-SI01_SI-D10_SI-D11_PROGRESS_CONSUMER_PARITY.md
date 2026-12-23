# SI-D10 / SI-D11 — WBS Progress and Hierarchy Consumer Parity

**Disposition:** Source-level implementation complete; runtime/browser/live Sheets acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Verified source/test checkpoint:** `046d98cc73e4ef2af821834fb6b838e360d4543f`

## Approved calculation contract

- The WBS roll-up engine remains authoritative.
- Quantity-derived Task progress and the engine's minimum-one weight fallback are exposed as server-derived display values; they are not written back to `Task.Actual_Progress`.
- The exact existing calculation semantics are retained: for Quantity-Based Accomplishment, a positive target and positive achieved quantity produce a capped `Actual_Quantity / Target_Quantity` percentage; otherwise the persisted progress value remains the fallback. A Completed Task with zero effective progress is treated as 100%, matching the engine.
- `getEffectiveProgressWeightBasis_` is the shared weight basis. It uses positive Target_Quantity for quantity weighting, positive Baseline_Duration for duration weighting, and otherwise the existing Activity_Weight/WBS_Weight with the engine's minimum-one fallback. Manual WBS weighting retains its explicit percentage semantics.
- A blank `Sub_WBS_ID` is a valid direct Module→Task link only when the Task's Module is active and belongs to the same Project.
- A nonblank missing, archived, cross-project or mismatched Activity parent is an orphan. No automatic reparenting, repair or data rewrite is performed.

## Implemented source changes

### Shared projection

- Added `buildProjectWbsProgressProjection_` to expose one read-only projection for Main WBS, Sub WBS and Task assigned project weights, earned progress, effective Task progress and orphan classification.
- The projection delegates hierarchy classification to the existing `validateTaskParentChain_` helper and uses the same `getEffectiveProgressWeightBasis_` and `getEffectiveTaskActualProgress_` helpers used by the roll-up engine.
- The engine's stored progress values and raw source rows remain unchanged by projection generation.

### Project Overview

- `apiGetProjectOverviewData` now supplies server-assigned project weights for Modules, Activities and Tasks, plus effective Task progress.
- Invalid parent-chain Tasks remain out of the valid activity collection and are returned separately as `orphanTaskCount` / `orphanTasks`.
- The Overview weighted chart now consumes the server-assigned weights and effective progress instead of recalculating its own client-side weighting.
- Project Overview displays a clear integrity warning and lists excluded orphan Task IDs/names/reasons.

### Gantt

- `apiGetGanttAndBaselines` now applies the same parent-chain validator and progress projection.
- Valid Task rows receive server-assigned weight and effective progress. Orphans are returned separately, with zero assigned/earned weight and diagnostic metadata.
- Gantt no longer independently calculates Task/Activity weight shares. It renders the server-provided values.
- Orphans appear in a distinct diagnostic state and integrity warning; they are not attached as valid direct Module Tasks, cannot be quick-edited from the orphan row, and do not contribute to earned/assigned totals.
- Immutable baseline snapshots retain their original raw WBS arrays; derived display fields and integrity diagnostics are not persisted into baseline JSON.

## Regression evidence

All five relevant workflows passed on the verified checkpoint:

| Workflow | Run | Result |
|---|---:|---:|
| WBS Leaf Regression | #184 | 95 passed, 0 failed |
| WBS Consumer Parity Regression | #2 | 102 passed, 0 failed |
| Project Progress Integrity Regression | #27 | 11 passed, 0 failed |
| Database Schema Regression | #105 | 48 passed, 0 failed |
| Composite Permission Regression | #22 | 15 passed, 0 failed |

Coverage includes quantity ratio vs raw progress, zero quantity/weight fallback, completed Task behavior, valid direct Module→Task references, missing/archived/mismatched parent classification, orphan exclusion, Overview/Gantt API projection fields, and UI consumer parity.

## Boundaries and limitations

- No persisted Task progress, WBS weight, parent reference, or historical record was rewritten.
- No automatic orphan repair or reparenting occurred.
- No live Google Sheet, Apps Script runtime, browser rendering, screen reader, real user role, or production data was tested.
- No physical schema change, migration, deployment, merge, paid service or production operation occurred.
- Gantt/Overview visual behavior still requires the user's reserved runtime/browser acceptance.

## Disposition and next work

SI-D10 and SI-D11 are **Source-level implementation complete**. WP-SI01 remains **In Progress** because other approved findings and final acceptance evidence remain.

**Next approved finding:** SI-D04 — Weekly Report canonical/legacy field mapping across submit, API normalization, historical read, edit, display, print and export. Do not skip ahead to SI-D05–SI-D08 or SI-D12.

## Superseding next-work note — 2026-12-19

SI-D10 and SI-D11 remain **Source-level implementation complete**. The earlier next-finding sentence above is historical and superseded; SI-D04, SI-D05 and SI-D06 are now complete. The current approved next finding is **SI-D07 only** — import preflight, explicit table coverage, uncertain-state detection and controlled restore/recovery. See the latest DEVELOPMENT_STATUS.md, WP-SI01_DECISION_AND_RECOVERY_PLAN.md and NEXT_SESSION_CONTINUATION_PROMPT.md.
