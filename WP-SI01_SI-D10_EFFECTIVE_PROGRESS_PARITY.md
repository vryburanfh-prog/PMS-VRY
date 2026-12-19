# SI-D10 — Effective Task Progress and Weight Parity

**Status:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Approved calculation contract

The persisted `Task.Actual_Progress` remains the raw user/source value. Consumers must display and weight Tasks using the same effective values as the WBS roll-up engine. Derived values are projections only; this work does not write them back to Task rows.

### Effective Task actual progress

- For `Quantity-Based Accomplishment`, when both Target_Quantity and Actual_Quantity are positive, effective progress is Actual_Quantity / Target_Quantity × 100, capped at 100 and rounded to two decimals.
- If either quantity is not positive, the existing raw Actual_Progress value is used.
- For non-manual methods, a Completed Task with effective actual progress 0 is treated as 100 for roll-up/display.
- `Manually Approved WBS Weights` uses the raw clamped Actual_Progress and does not apply the Completed/zero override, matching the existing manual engine branch.
- The persisted raw Actual_Progress value is not modified.

### Effective weight basis

- Quantity method: positive Target_Quantity.
- Duration method: positive Baseline_Duration.
- Otherwise: positive configured WBS_Weight / Activity_Weight.
- For non-manual methods, if the selected basis and configured fallback are both zero/absent, the engine minimum basis is 1.
- Manual WBS weighting uses the configured percentage weights as-is and does not apply the minimum-1 fallback.

## Implemented

- Added shared pure helpers in Database.gs: `getEffectiveTaskActualProgress_` and `getEffectiveProgressWeightBasis_`.
- The WBS roll-up engine now uses these shared helpers.
- `buildProjectWbsProgressProjection_` uses the same helpers for assigned/earned weights and Task progress.
- Project Overview returns effective Task progress, raw progress for traceability, and the same assigned project weights used by the projection.
- Gantt returns effective Task progress, effective weight basis, assigned project weight, and a progress-integrity projection.
- Overview and Gantt explain quantity-derived display without changing stored Task values.

## Validation

- WBS Consumer Parity Regression #6: 103 passed, 0 failed (includes WBS Leaf Regression coverage).
- Project Progress Integrity Regression #28: 12 passed, 0 failed.
- Database Schema Regression #106: 49 passed, 0 failed.
- Composite Permission Regression #25: 16 passed, 0 failed.

Coverage includes quantity-ratio projection, raw-value fallback, Completed status semantics, manual weighting semantics, minimum-1 fallback, assigned weight parity, and proof that raw Task progress remains unchanged.
