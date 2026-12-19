# SI-D09 — Progress Method Canonicalization and Legacy Alias

**Status:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Approved rule

The canonical weighting method is `Approved Activity Weights`. The historical label `Approved Task Weights` remains an accepted read/comparison/calculation alias. Existing stored labels are preserved until a separately approved migration.

## Implemented

- Added `normalizeProgressMethod_` to project the historical Task label to canonical Activity semantics.
- Added `assertValidProgressMethod_` for new or genuinely changed values. It accepts the approved canonical enum values and the legacy alias; unknown new values are rejected.
- The WBS progress roll-up engine uses the canonical method projection, so both labels follow the same Activity-weighted calculation.
- Project Register, Project Overview, Gantt/Baseline and module-report API projections expose the canonical label without rewriting the stored row.
- Project Register update comparison and explicit weighted recalculation compare canonical values. A Task/Activity alias-only difference does not persist a new label or trigger a method-change roll-up.
- A genuinely different method is validated and requires `WBS_Schedule.edit`. Non-default weighting selection on Project creation also requires `WBS_Schedule.edit`.
- Blank Project Register selection preserves an unknown historical value. The UI leaves an unknown value unselected, explains that it will be preserved, and submits a method only when the user explicitly selects an approved value.
- UI options and defaults now use `Approved Activity Weights`; `Approved Task Weights` remains only as a server-side legacy alias.

## Validation

- Project Progress Integrity Regression #7: 11 passed, 0 failed.
- WBS Leaf Regression #161: 93 passed, 0 failed.
- Database Schema Regression #91: 48 passed, 0 failed.

Coverage includes alias normalization, enum rejection, canonical comparison in both directions, preserving raw legacy labels, no-op recalculation avoidance, explicit method changes, and read projection without stored-row mutation.

## Boundaries

No historical method values were migrated. No live Sheet, Apps Script runtime, browser, identity/role, or production acceptance was performed.
