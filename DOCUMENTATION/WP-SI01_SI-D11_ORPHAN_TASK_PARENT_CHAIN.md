# SI-D11 — Orphan Task Parent-Chain Integrity

**Status:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Approved parent-chain contract

A valid Task must reference an active Main_WBS row in the same project. A blank `Sub_WBS_ID` is a valid direct Module→Task relationship. A nonblank `Sub_WBS_ID` must reference an active Sub_WBS row in the same project whose `Parent_Main_WBS_ID` exactly matches the Task's `Main_WBS_ID`.

Tasks with a missing/inactive Main WBS, or a missing, archived, cross-project or mismatched Sub WBS, are orphans. They are not reinterpreted as direct Tasks and are excluded from valid progress totals. No automatic re-parenting, repair, archive, or deletion is performed.

## Implemented

- Added shared pure `validateTaskParentChain_` in Database.gs.
- The WBS roll-up engine and `buildProjectWbsProgressProjection_` use the same validator.
- Project Overview includes only valid Tasks in its progress rows and returns orphan count, IDs, parent references and reason codes in a separate diagnostic payload.
- Gantt returns full active Task rows with `Is_Orphan`, `Orphan_Reason`, effective progress and assigned project weight. Orphans have zero assigned/earned weight and are rendered only as diagnostic rows.
- Gantt and Overview display explicit integrity warnings. The Gantt diagnostic row preserves the Task identity and date/status context without treating the Task as a valid hierarchy child.
- Valid direct Module→Task rows (blank Sub_WBS_ID with a valid Main_WBS_ID) remain supported.

## Validation

- WBS Consumer Parity Regression #6: 103 passed, 0 failed (includes WBS Leaf Regression coverage).
- Project Progress Integrity Regression #28: 12 passed, 0 failed.
- Database Schema Regression #106: 49 passed, 0 failed.
- Composite Permission Regression #25: 16 passed, 0 failed.

Coverage includes missing, archived, cross-project and mismatched parents; valid direct Tasks; consistent engine/projection classification; zero orphan weight; and API/UI diagnostic visibility.

## Boundaries

Orphan records remain unchanged in storage. No automated repair, migration, live Sheet mutation, Apps Script runtime, browser acceptance or production operation was performed.
