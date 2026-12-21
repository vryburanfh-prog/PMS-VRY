# SI-D06 — Project Archive / Restore Status Preservation

**Disposition:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`

## Approved source contract

Restoring a Project must restore its pre-archive `Project_Status`, not assign `Active` unconditionally. The audit history is the source for the prior status. Older archived records without recoverable history require an explicit status choice. Project archive/restore does not cascade to child WBS records.

## Implemented

### Prior-status recovery

Added `getProjectPreArchiveStatusFromAudit_`:
- reads Project-scoped `ARCHIVE_PROJECT` and `RESTORE_PROJECT` audit events;
- recovers the status from the `Previous_Value.Project_Status` captured by the latest applicable archive event;
- can recover from a verified `PROJECT_ARCHIVE_PARTIAL_FAILURE` record when its persisted state confirms the requested archive state;
- ignores failed restore attempts that did not persist the requested state;
- does not infer or default a missing status.

### Restore behavior

- `apiArchiveProjectLocked_` restores the recorded pre-archive status when available.
- If no recoverable status exists, the API returns `RESTORE_STATUS_REQUIRED` before any Project write.
- The API accepts an explicit nonblank status for legacy archived records only when audit recovery is unavailable.
- If audit history provides a status, a conflicting caller-supplied status is rejected.
- The Project's `Is_Archived` flag and `Project_Status` are updated together under the WBS mutation lock.
- Existing archive preconditions remain: all child Modules, Activities and Tasks must already be archived before the Project can be archived. Restoring the Project does not restore children.

### Partial-failure recovery

`auditProjectArchivePartialFailure_` now records:
- requested action and archived flag;
- persisted archive state and whether it was readable;
- persistence stage and write outcome;
- previous Project status and any explicitly requested restore status.

The UI prompts for a status only when the server reports that audit recovery is unavailable. It validates the returned Project ID, archive flag and restored status before refreshing the register.

## Regression evidence

- Dependency and Archive Recovery Regression #15: 9 passed, 0 failed.
- WBS Leaf Regression #215: 95 passed, 0 failed.
- WBS Consumer Parity Regression #35: 103 passed, 0 failed.
- Database Schema Regression #131: 49 passed, 0 failed.

Additional passing workflows at the same source/test checkpoint: Project Progress Integrity #58 (12/12), Weekly Report Contract #29 (5/5), Composite Permission #48 (16/16).

## Boundaries

No live Project was archived or restored. No live audit rows, Project_Status values, physical headers or historical records were changed. No schema migration, deployment, merge, paid service or destructive test occurred. User-facing browser/runtime acceptance remains pending.

**Disposition:** SI-D06 source-level implementation complete. WP-SI01 remains In Progress.
