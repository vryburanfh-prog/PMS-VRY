# WP-SI01 Mutation and Recovery Crosswalk

**Status:** Source-level recovery procedures documented; live operational recovery remains untested.  
**Date:** 2026-12-19  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`.

## 1. User Admin multi-tab operations

### Source-level serialization and administrator safety

Added `withUserAdminMutationLock_(callback)`, a shared ScriptLock boundary used by:
- `apiCreateUser`
- `apiUpdateUser`
- `apiAdminResetPassword`
- `apiAdminDeleteUser`
- `apiToggleUserStatus`

All reads, validations and writes for those operations now occur inside the same script lock. This serializes the application-owned user administration operations against each other. Manual spreadsheet edits and unrelated external scripts do not participate in this lock.

Added `assertAnotherActiveTrustedAdministratorRemains_`. The active trusted Administrator count is re-read while holding the shared lock. Deleting, deactivating or demoting the last active trusted Administrator is blocked. User activation adds the trusted email after the User row is activated; deactivation revokes sessions and removes the trusted email after the User row is deactivated.

### Multi-tab write order and audit markers

| Operation | Tables / state touched | Primary audit marker | Important partial-state behavior |
|---|---|---|---|
| Create user | Users → optional Auth_Credentials → Project_Assignments → trusted-admin script property when Administrator | `CREATE_USER` (after the writes) | If a later write/audit fails, earlier rows may remain; no automatic rollback. |
| Update user | Users → optional Auth_Credentials deactivation → Auth_Sessions revocation → trusted-admin property → Project_Assignments synchronization | `UPDATE_USER` (after the writes) | A failure may leave the User row or some related rows updated; no automatic rollback. |
| Reset password | Auth_Credentials hash/salt/lock-state update → Auth_Sessions revocation | `RESET_PASSWORD` (after the writes) | A failure may occur after the password hash changes but before sessions are revoked or the audit is written. Never log or expose password/hash/salt values. |
| Activate / deactivate | Users.Is_Active → Auth_Sessions revocation on deactivation → trusted-admin property add/remove | `ACTIVATE_USER` / `DEACTIVATE_USER` (after the writes) | A failure may leave status changed while session/trusted-admin cleanup or audit is incomplete. |
| Delete user | Audit_Logs first → Auth_Sessions → Auth_Credentials → Project_Assignments → Users → trusted-admin property removal | `DELETE_USER` (before deletions) | The marker can exist while some records still remain. Reconcile every table before retrying. |

There is no generic user-operation partial-failure audit marker. The primary markers for Create/Update/Reset/Activate/Deactivate are written after the multi-tab writes. The Delete marker is written before the first deletion. This distinction is material to recovery.

### Operator recovery procedure

If a Users Admin action returns an error, remains in a Saving state, or its confirmation does not match the persisted data:

1. Stop repeated submissions. Record the exact `User_ID`, intended action and approximate attempt time. Do not use email alone as the identity key.
2. Inspect the `Users` row by `User_ID` and confirm Email, Role_Name/Role_ID, Is_Active and Updated_At.
3. Inspect `Auth_Credentials` by `User_ID`. Verify only credential existence, active state, Username and Updated_At. Never expose Password_Hash or Password_Salt.
4. Inspect `Auth_Sessions` by `User_ID`. For deactivation, role/email change, password reset or deletion, verify expected sessions were revoked.
5. Inspect `Project_Assignments` by `User_ID` and previous/current email. Compare Project_ID, active status and role against the requested assignment set.
6. Inspect `Audit_Logs` for the operation marker. For Create/Update/Reset/Activate/Deactivate, absence of the marker does not prove that no table write occurred. For Delete, a `DELETE_USER` marker does not prove that every related row was deleted.
7. Check that at least one other active trusted Administrator remains before any manual role/deactivation/delete repair. The application now blocks removal of the last active trusted Administrator while holding its shared ScriptLock.
8. Classify the outcome as no write, fully applied, partially applied or unknown. Reconcile only the missing/inconsistent table rows after the exact persisted state is verified. Do not blindly retry a Create, Reset, Delete or assignment synchronization.

The shared ScriptLock prevents concurrent application Users Admin operations from racing each other. It does not make the multi-tab writes transactional and cannot serialize manual spreadsheet edits. No automatic compensation or physical rollback is claimed.

## 2. Progress Log save, review and apply

### Submission and review are separate from schedule application

- `apiSaveProgressLogLocked_` writes the `Progress_Updates` record first, then writes `CREATE_PROGRESS_LOG` or `UPDATE_PROGRESS_LOG` to Audit_Logs.
- If the record or primary audit write fails, `PROGRESS_LOG_SAVE_PARTIAL_FAILURE` records the persistence stage, attempted/completed flags, persisted-row readback when possible and original error.
- `apiReviewProgressLogLocked_` updates Approval_Status/Approved_By first, then writes `REVIEW_PROGRESS_LOG`.
- If the review write/audit fails, `PROGRESS_LOG_REVIEW_PARTIAL_FAILURE` records the stage and persisted review state where readable.
- Submission is evidence only. Schedule application occurs only through the separately permission-checked review/apply path.

### Apply sequence and idempotency

`applyApprovedProgressLogToExecutionTarget_`:
1. Requires an Approved Progress Log and a valid date.
2. Resolves the current Task or leaf Activity execution owner and validates the complete Project → Module → Activity → Task parent chain. Activity-scope logs become historical-only if Tasks now exist.
3. Reads `getProgressLogApplicationAuditState_`, which scans Audit_Logs for `APPLY_PROGRESS_LOG` by Log_ID and latest applied date/target. It blocks duplicate application and stale older dates.
4. Writes the execution target progress/quantity/date fields.
5. Recalculates the Project WBS roll-up.
6. Writes the durable `APPLY_PROGRESS_LOG` marker only after target write and roll-up succeed.

### Progress Log audit markers

| Marker | Meaning / operator action |
|---|---|
| `CREATE_PROGRESS_LOG`, `UPDATE_PROGRESS_LOG` | Successful save/update audit after the Progress_Updates write |
| `PROGRESS_LOG_SAVE_PARTIAL_FAILURE` | Save or primary audit uncertain; inspect the Progress_Updates row by Log_ID before retry |
| `REVIEW_PROGRESS_LOG` | Approval/rejection state and audit completed |
| `PROGRESS_LOG_REVIEW_PARTIAL_FAILURE` | Review write/audit uncertain; inspect Approval_Status and Audit_Logs before any apply |
| `PROGRESS_LOG_APPLICATION_FAILED` | Approved log could not be applied; approval remains a review decision |
| `SKIP_PROGRESS_LOG_APPLICATION` | Application intentionally skipped (e.g. stale/invalid/non-leaf target); retain as evidence |
| `PROGRESS_LOG_SKIP_AUDIT_FAILED` | Skip-audit write failed; inspect the log and target manually |
| `PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE` | Target/roll-up/application audit uncertain; inspect Persistence_Stage, Attempted_Target_Update, Persisted_Target, Persisted_Target_Readable and Rollup_Completed |
| `APPLY_PROGRESS_LOG_ROLLUP_FAILED` | Target snapshot may be persisted but Project roll-up failed; recalculate/reconcile before retry |
| `APPLY_PROGRESS_LOG` | Durable successful application marker; duplicate apply is blocked |

### Safe recovery rules

- If `APPLY_PROGRESS_LOG` exists for the Log_ID, do not apply it again.
- If `PROGRESS_LOG_APPLICATION_PARTIAL_FAILURE` reports `EXECUTION_TARGET_WRITE`, compare the Task/Activity row with the attempted patch and persisted readback; do not retry until the target's actual state is known.
- If stage is `PROJECT_ROLLUP` or `APPLY_PROGRESS_LOG_ROLLUP_FAILED`, verify the target row and Project roll-up separately. A persisted target with a failed roll-up is not a successful application.
- If stage is `APPLICATION_PRIMARY_AUDIT` and `Rollup_Completed` is true, the target and roll-up may already be correct even though the final marker is missing. Do not retry blindly; reconcile the Audit_Logs state and target first.
- If the partial-failure audit could not be written, the outcome is unknown. Inspect the Progress_Updates row, execution target and Project roll-up manually.
- A review failure is not permission to apply. Confirm Approval_Status and review audit before schedule mutation.
- No automatic rollback of a target update is claimed.

## 3. Other mutation/recovery references

| Area | Source-level procedure / evidence |
|---|---|
| Dependency reconciliation | `WP-SI01_SI-D05_DEPENDENCY_RECONCILIATION.md`; Schedule_Dependencies is canonical, Task predecessor fields are mirrors, reconciliation is read-only before explicit apply |
| Archive / restore / reparent | `WP-SI01_SI-D06_PROJECT_ARCHIVE_RESTORE_STATUS.md`, SI-D10 and SI-D11 evidence; archive status is recovered from audit history where possible; parent-chain inconsistencies fail closed |
| Database import | `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`; full preflight and backup before sequential non-atomic import; uncertain partial state is operator-directed; no blind retry |
| Financial committed snapshot | `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md` and `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`; unavailable committed values remain null; missing project rows block capture |
| Project progress ownership / method | SI-D02 and SI-D09 evidence; Project Register cannot directly write overall progress; legacy method labels are not rewritten |

## 4. Validation and boundaries

- User Admin Mutation Integrity Regression: 8 tests added for shared lock release, all five mutation wrappers, last-admin delete/deactivate/demotion guards and source syntax.
- WP-SI01 Consolidated Source Regression: 223 passed, 0 failed (run 50480503649).
- No live Users, credentials, sessions, assignments, Progress_Updates, Audit_Logs or Google Sheets were inspected or mutated.
- No Apps Script runtime, browser, identity/role or production acceptance was performed. No physical schema change, historical rewrite, deployment, merge, paid service or destructive test occurred.
