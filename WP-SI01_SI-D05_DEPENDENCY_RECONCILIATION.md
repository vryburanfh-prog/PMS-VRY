# SI-D05 — Schedule Dependency Authority and Reconciliation

**Disposition:** Source-level implementation complete; live/runtime acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`

## Approved source contract

- `Schedule_Dependencies` is the authoritative relationship table.
- `Task.Predecessor_ID`, `Task.Dependency_Type` and `Task.Lag_Or_Lead_Days` are compatibility mirrors only.
- A Task edit/save submits one `Dependency_Relation` object.
- Conflicting or ambiguous relations are never selected or repaired automatically.
- Legacy Task predecessor fields are not bulk migrated into Schedule_Dependencies.

## Implemented

### Read-only reconciliation

Added `buildScheduleDependencyProjection_`, used by the WBS Schedule and Gantt API projections. It reports:
- duplicate active edges and multiple active predecessor relations;
- missing, archived, cross-project or self-referential predecessor/successor links;
- unsupported dependency types and invalid lag values;
- dependency cycles;
- Task mirror mismatches and legacy mirror-only records.

The projection is read-only. It does not select a winning edge, change a Task mirror, deactivate a dependency or create a replacement relation.

WBS Schedule and Gantt responses expose canonical predecessor projections and a `dependencyIntegrity` diagnostic summary. The UI displays reconciliation warnings. Unrepresentable/invalid relation sets are blocked from ordinary Task editing; a single canonical relation can be used to synchronize a stale mirror on an explicit save. A legacy-only mirror requires an explicit predecessor selection; a blank save is rejected.

### Validated Task save

- Added `normalizeTaskDependencyPayload_` to accept the canonical relation object and older top-level relation fields for compatibility.
- Validates predecessor project ownership, active status, self-reference, dependency type, whole-number lag and cycle prevention.
- Rejects multiple active relation rows before mutation.
- Blocks unresolved invalid, duplicate, multiple or cyclic relation sets.
- A legacy-only Task mirror is preserved when no relation is submitted. If the user explicitly chooses a predecessor, the API creates the normalized edge and synchronizes the mirror; a blank selection is rejected.
- `Schedule_Dependencies` remains the canonical write target; Task predecessor columns are written only as the compatibility mirror.

### Journal and recovery

- Writes `TASK_DEPENDENCY_SYNC_STARTED` to Audit_Logs before the primary Task mutation when a relation change is requested.
- Re-reads the active dependency set and compares its signature with the preflight snapshot before changing relation rows.
- Writes `TASK_DEPENDENCY_SYNC_COMPLETED` after relation persistence.
- Partial-failure audit records include the journal-started/completed flags and the dependency synchronization stage.
- If the relation set changes after preflight, the save fails closed and records the partial state for inspection rather than overwriting the changed relation.

### Legacy migration safety

The dependency section of the manual `runPMSecurityMigration_` path is now read-only. It returns pending-review, aligned and conflict counts/examples; it does not insert Schedule_Dependencies rows from Task predecessor mirrors. No migration was run.

## Regression evidence

- Dependency and Archive Recovery Regression #15: 9 passed, 0 failed.
- WBS Leaf Regression #215: 95 passed, 0 failed.
- WBS Consumer Parity Regression #35: 103 passed, 0 failed.
- Database Schema Regression #131: 49 passed, 0 failed.

Additional passing workflows at the same source/test checkpoint: Project Progress Integrity #58 (12/12), Weekly Report Contract #29 (5/5), Composite Permission #48 (16/16).

## Boundaries

No live spreadsheet inspection or mutation, Apps Script runtime/browser acceptance, manual migration execution, physical schema change, historical backfill, deployment, merge, paid service or destructive test occurred. Ambiguous relations remain visible for review; no automatic repair is implied.

**Disposition:** SI-D05 source-level implementation complete. WP-SI01 remains In Progress.
