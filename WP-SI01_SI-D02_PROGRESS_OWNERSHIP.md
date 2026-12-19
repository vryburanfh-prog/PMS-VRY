# SI-D02 — Project Progress Ownership and Read-Only Register

**Status:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Approved rule

`Projects.Overall_Planned_Progress` and `Projects.Overall_Actual_Progress` are derived WBS outputs. The ordinary Project Register is not an alternate writer. A separate override workflow is not implemented or authorized.

## Implemented

- Removed the Planned Progress and Actual Progress input controls from the Project Register create/edit form. The UI now explains that these values are derived from the approved WBS.
- Added `assertNoProjectProgressOverrides_` at the server boundary. A supplied value is first checked as numeric and within 0–100; even an in-range direct Project Register write is then rejected as read-only.
- `apiCreateProject` rejects caller-supplied project progress fields before ID generation or writes. New projects receive the default zero baseline only when those fields are omitted.
- `apiUpdateProjectLocked_` rejects direct progress fields before reading or updating the Project row, and the fields are removed from its allowed update list.
- The WBS roll-up engine remains the authoritative writer of the Project overall progress fields.
- Weekly Reports continue to store their own planned/actual progress snapshots in the Weekly_Reports record. They do not update the Project overall progress fields and are not an additional Project writer.

## Validation

- Project Progress Integrity Regression #7: 11 passed, 0 failed.
- WBS Leaf Regression #161: 93 passed, 0 failed.
- Database Schema Regression #91: 48 passed, 0 failed.

Coverage includes valid-range direct write rejection, out-of-range/non-numeric validation, no ID generation or row lookup before rejection, and UI removal of direct progress inputs.

## Boundaries

No live Sheet, Apps Script runtime, browser, identity/role, or production acceptance was performed. No data migration or schema change was made. Existing historical Project progress values were not rewritten.
