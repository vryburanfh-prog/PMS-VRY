# WP-MDB04 — Provisioning Failure, Recovery and Test Matrix

**Status:** Design in progress — no tests executed  
**Applies to:** New-project provisioning only  
**Related designs:** `WP-MDB04_PROVISIONING_STATE_MACHINE.md`, `WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`

## 1. Failure classification

- **KNOWN_FAILURE:** evidence proves a step did not complete or completed with a known invalid result. Record FAILED and preserve all prior writes/resources.
- **UNKNOWN_OUTCOME:** the step may have completed but acknowledgement/read-back is missing. Record UNKNOWN; block retry and activation.
- **INTEGRITY_MISMATCH:** duplicate, missing, extra, wrong or contradictory identity/schema/ACL evidence. Block activation and quarantine.
- **DEPENDENCY_UNAVAILABLE:** central workbook, folder, Drive or Apps Script service is inaccessible. Do not substitute another context or create a fallback resource.

No failure category authorizes automatic file deletion, data clearing, schema repair or a second create request.

## 2. Failure and recovery matrix

| Failure point | Observable condition | Required state/result | Recovery rule |
|---|---|---|---|
| Central ID property missing/invalid | No trusted central ID | No reservation; `CENTRAL_CONFIG_INVALID` | Owner fixes trusted configuration; retry same request key only after fresh validation |
| Central workbook inaccessible | `openById`/read fails | No project/Drive side effects | Fail closed; no active-workbook fallback |
| Central role manifest missing/mismatch | Registry/journal/header contract invalid | No project/Drive side effects | Controlled central readiness remediation outside Save Project |
| Project folder property missing/inaccessible | Folder cannot be verified | No project/Drive side effects | Owner repairs folder configuration/ACL; no root-folder fallback |
| Caller unauthorized | Missing Projects.create | Denied before project/Drive access | No reservation or file creation |
| Request_Key absent | No stable idempotency key | Reject before writes | Client generates key and resubmits |
| Same key, changed payload | Fingerprint mismatch | Reject; preserve original operation | New intentional submission requires a new key |
| Same key, same payload | Existing operation found | Return existing Operation_ID/status | Resume/reconcile same operation; no duplicate Project_ID/file |
| Duplicate Project_ID | Central uniqueness conflict | Reject reservation | Reconcile central records; never silently overwrite |
| Partial central reservation | Project/assignment/registry/journal writes disagree | UNKNOWN or FAILED based on read-back | Re-read CENTRAL by Operation_ID/Project_ID; append reconciliation evidence; do not repeat completed writes |
| Drive create throws before outcome is known | Call may have created a file | UNKNOWN | Search exact operation marker; no immediate second create |
| Drive create returns file ID but move fails | Resource exists outside target folder | FAILED/UNKNOWN; not active | Locate same file by ID/marker; move only that file after checks |
| Drive create response lost | No file ID returned | UNKNOWN | Search exact unique operation name/marker in configured scope; one match resume, multiple quarantine, none requires bounded recheck and evidence before retry |
| Duplicate marker files | More than one candidate | UNKNOWN / integrity mismatch | No arbitrary selection; no auto-delete; controlled owner disposition |
| File is wrong type or wrong identity | Spreadsheet ID/marker/owner mismatch | FAILED; quarantine | Never initialize or activate |
| Initializer cannot create/rename a tab | Incomplete schema | FAILED or UNKNOWN per write certainty | Resume same exact file only after read-only inventory; never create another |
| Header write response uncertain | Header may have persisted | UNKNOWN | Read exact row; if exact, record evidence; if partial/mismatched, block and controlled repair decision |
| Extra/missing/duplicate tabs | Manifest mismatch | FAILED / integrity mismatch | No auto-delete or overwrite; inspect exact file and reconcile |
| Metadata row missing/duplicated/mismatched | Binding cannot be proven | FAILED / integrity mismatch | No activation; preserve file and evidence |
| Unexpected business rows/formulas | New workbook not clean | Integrity mismatch | Quarantine; no automatic clear |
| Access/ACL check fails | Folder/file not within approved boundary | FAILED | Do not grant broad access automatically; owner-controlled ACL correction then reverify |
| Project journal write fails | Step evidence unavailable | UNKNOWN | Re-read central journal and registry; do not repeat resource side effect |
| Registry activation write fails | State may be stale or partial | UNKNOWN/non-active | Read back registry + journal; complete only through same operation's reconciliation |
| Final read-back fails | Success cannot be established | UNKNOWN | Do not return success; reconcile with fresh central/local reads |
| Apps Script execution quota/time limit | Process stops between steps | UNKNOWN if side effect uncertain | Next request/status poll resumes reconciliation by Operation_ID; no blind restart |
| Browser closes/disconnects | Client does not receive response | No new operation | Project Register reads status by central Operation_ID; same Request_Key returns same operation |
| Existing project is edited | Existing Project_ID | Metadata update only | Never create or rebind a project DB |
| Project DB later becomes unavailable | ACTIVE registry but current access check fails | Block operation; mark verification stale through controlled process | Not a provisioning retry; lifecycle incident/reconciliation |
| Project DB has a supported schema mismatch | Manifest/version differs | INCOMPATIBLE_SCHEMA / blocked | No auto-upgrade; separate migration/repair governance |

## 3. Reconciliation evidence hierarchy

Reconciliation uses multiple independent evidence sources, in this order:

1. Central `Database_Operation_Journal` rows for exact Operation_ID and Request_Key/fingerprint.
2. Central `Project_Database_Registry` row for exact Project_ID and Project_Database_ID.
3. Google Drive file ID, exact operation-specific file name, configured folder membership, file type, owner and marker description.
4. Opened workbook's exact Project_Database_Metadata row.
5. Recomputed PROJECT manifest hash and exact tab/header inventory.
6. Central read-back of the final registry/journal activation predicate.

A filename or description marker alone is never sufficient to activate. A spreadsheet's local metadata alone is never sufficient to activate. The central registry and successful journal remain authoritative.

## 4. Retry policy

- Retries reuse the original Request_Key, Request_Fingerprint and Operation_ID.
- Step_Sequence is append-only and monotonic; Attempt_Number increments for a controlled retry.
- A new Drive create is allowed only if the previous create is proven not to have created a resource.
- If one exact resource exists, continue/reconcile that resource; do not create another.
- If multiple candidates or contradictory evidence exist, stop and require controlled disposition.
- A failed operation is not automatically retried by a time trigger or page reload.
- No automatic orphan deletion, spreadsheet clearing, tab deletion or data repair.
- No "rollback succeeded" claim unless every required restoration step is independently verified. For provisioning, preserve/quarantine is safer than destructive rollback.

## 5. Required automated regression suites (future MDB07)

The following tests are design requirements, not tests already implemented or run:

| Test family | Required assertions |
|---|---|
| Central configuration | Missing/inaccessible central ID or folder blocks before any project/Drive side effect; no active spreadsheet fallback |
| Authorization ordering | Projects.create permission and assignment are checked before reservation, Drive lookup/create or project DB open |
| Request idempotency | Same key/payload returns same operation; same key/different payload rejects; duplicate concurrent submission reserves one Project_ID |
| Project ID reservation | Concurrent new requests cannot allocate duplicate Project_ID values; allocator uses CENTRAL context only |
| Registry/journal consistency | Every step has monotonic sequence; journal append is immutable; duplicate registry rows fail closed |
| Drive create uncertainty | Timeout after possible create never triggers a second create until exact marker reconciliation proves absence |
| Drive marker collision | Multiple files with same Operation_ID marker block; no arbitrary selection/deletion |
| Drive folder and access | Wrong folder, wrong owner/effective identity or unauthorized viewer/editor prevents ACTIVE |
| PROJECT manifest | Exactly 22 tabs, canonical order, 386 header positions, exact headers and requiredness; no central-only tabs |
| Manifest hash | Canonical JSON SHA-256 is deterministic; any header/order/role/version mutation changes the hash |
| Initial data | Exactly one matching metadata row; outbox and all business tabs empty; no copied central records |
| Initializer replay | Re-running after interruption on the same exact file is safe only for verified blank/partial state; no duplicate tabs/rows |
| Activation predicate | No ACTIVE before exact manifest, metadata, ACL, registry and journal read-back pass |
| Failure injection | Inject failure after every central write, Drive action, tab/header write, metadata write, verification, registry update and journal append |
| Project Register status | PENDING/FAILED/NEEDS_RECONCILIATION shown truthfully after reload; only effective ACTIVE is selectable |
| Existing project edit | Updating project metadata never invokes Drive create or changes registry binding |
| Central isolation | Save Project never creates another central workbook and never copies Users/auth/permissions/registry/journal into PROJECT |
| V8-only target | Role manifests derive from V8; stale V7/462 target assertions are corrected in the later approved test implementation; historical restore fixtures are retained only as compatibility cases |

## 6. Test environment classification

| Stage | Environment | What it can establish | What it cannot establish |
|---|---|---|---|
| Static contract review | Repository source/docs | Contract completeness and source alignment | Runtime or Drive behavior |
| Unit/mock regression | Node test harness with fake Spreadsheet/Drive/Lock services | Deterministic state transitions, failure injection, idempotency and manifest logic | Actual Google permissions, Drive search consistency, Apps Script quotas |
| Non-production runtime rehearsal | Explicitly authorized test Apps Script deployment + test central/project workbooks + restricted test folder | Actual SpreadsheetApp/DriveApp behavior, effective identity, folder/ACL, timeouts, read-back and restart recovery | Production readiness or live-data migration |
| Final integrated validation | PG-01 under explicit owner authorization | Full integrated runtime/browser/operational acceptance | Production cutover unless separately authorized |

No tests are executed in WP-MDB04. MDB07 owns source/mock test implementation; MDB08 owns controlled non-production runtime rehearsal; PG-01 owns integrated live validation.

## 7. Stop conditions

Immediately stop provisioning and keep the project non-active if any of these occur:

- Cross-project or central data is written into a project workbook.
- An unauthorized user can cause a Drive lookup/create or access a project workbook.
- More than one file may represent the same Operation_ID and evidence cannot uniquely reconcile it.
- Registry, local metadata, Drive marker or journal identities disagree.
- The system cannot prove the exact role manifest or effective access boundary.
- Any uncertain side effect would require a blind retry or destructive cleanup to continue.

Record the exact Operation_ID, state, last successful journal step and evidence references. Do not improvise recovery.


## 8. Cross-review update — metadata write and complete-manifest boundary (2026-12-25)

The initializer writes the single Project_Database_Metadata row before the complete initialization result is returned. The journal must record `PROJECT_METADATA_WRITTEN` only after the metadata row is flushed and read back with exact Project_ID, Project_Database_ID, V8 role/contract identity, manifest hash and initializer version. `PROJECT_MANIFEST_INITIALIZED` follows only after all 22 tabs, ordered headers and the metadata row pass the complete read-back.

Required MDB07 failure-injection points include: metadata write rejected; metadata write may have persisted but acknowledgement is lost; metadata read-back unavailable; metadata row missing/duplicated/mismatched; and full-manifest read-back fails after metadata was verified. Every uncertain case preserves the same file and Operation_ID, remains non-active, and reconciles by read-only inspection. No replacement workbook, automatic clearing, row overwrite or cleanup is permitted.

This update aligns the recovery matrix with the corrected journal order in `WP-MDB04_PROVISIONING_STATE_MACHINE.md`. It is a design/test-specification change only; no tests were run.


## 9. Journal-step failure-injection coverage map — 2026-12-25

MDB07's future regression suite must inject failures at each journal boundary below. These are required design cases, not tests already implemented or executed.

| Journal step | Failure/uncertain boundary | Required disposition and recovery evidence |
|---|---|---|
| REQUEST_VALIDATED | Authentication, Projects.create, payload, CENTRAL configuration or readiness rejected | No reservation, Drive lookup/create or PROJECT access; return explicit rejection. |
| CENTRAL_RESERVATION_STARTED | Initial intent append rejected or acknowledgement lost | Re-read CENTRAL journal by Operation_Type + Request_Key; do not allocate a second Operation_ID while outcome is uncertain. |
| PROJECT_RECORD_CREATED | Projects row write/read-back fails or is uncertain | Re-read by server Project_ID and operation evidence; preserve partial row; do not create a second Project_ID. |
| CREATOR_ASSIGNMENT_CREATED | Assignment write/read-back fails or is uncertain | Re-read canonical Project_ID/User_ID assignment; do not duplicate assignment; keep project non-active. |
| REGISTRY_RESERVED | Registry reservation write/read-back fails or is uncertain | Re-read unique Project_ID, Project_Database_ID and operation binding; no Drive create until reservation is reconciled. |
| DRIVE_CREATE_STARTED | Create call not issued, rejected, times out or acknowledgement is lost | If not issued/proven rejected, controlled same-operation retry; if issued/uncertain, UNKNOWN and exact marker reconciliation before another create. |
| DRIVE_FILE_IDENTIFIED | File ID response lost or candidate identity/type/owner is wrong | Search exact operation marker; one matching file may resume after identity checks; zero requires bounded rechecks; multiple or mismatched candidates remain quarantined. |
| DRIVE_FILE_PLACED_AND_MARKED | Move, folder membership or marker write/read-back fails | Inspect the same file ID; reconcile its parent/marker; do not create another file or broaden sharing. |
| PROJECT_MANIFEST_INITIALIZATION_STARTED | Tab creation/rename/header write fails or may have persisted | Read-only inventory of the same file; resume only deterministic safe completion; no tab deletion, range clearing or replacement file. |
| PROJECT_METADATA_WRITTEN | Metadata write/read-back fails, is partial, duplicated or uncertain | Preserve same file; verify row cardinality and all identity/hash fields; UNKNOWN if persistence cannot be proven; never overwrite or add a second metadata row blindly. |
| PROJECT_MANIFEST_INITIALIZED | Complete tab/header/metadata read-back fails | Keep non-active; compare exact manifest and metadata on the same file; no auto-repair of unexpected structure. |
| PROJECT_SCHEMA_VERIFICATION_STARTED | Verifier cannot open/read exact file or CENTRAL evidence | Verification remains pending/UNKNOWN; retry read-only verification against the same binding only. |
| PROJECT_SCHEMA_VERIFIED | Structural, identity, initial-data or manifest-hash predicate fails | Known mismatch remains FAILED/non-active; preserve evidence; no silent schema repair. |
| DRIVE_ACCESS_VERIFIED | Effective identity, folder membership, owner or ACL boundary cannot be proven | Block activation; no automatic permission grants or broad sharing; require separately authorized runtime/owner disposition. |
| REGISTRY_ACTIVATION_STARTED | Activation-intent append or registry transition is uncertain | Fresh CENTRAL read-back by Operation_ID; no effective ACTIVE until all final predicates pass. |
| REGISTRY_ACTIVATED | Registry shows ACTIVE/ACTIVATING but terminal journal/status is incomplete | Treat as non-effective ACTIVE; reconcile only missing same-operation evidence and keep Project Register non-selectable. |
| PROVISIONING_SUCCEEDED | Terminal journal or final registry status acknowledgement is lost | Re-read registry + complete journal + exact PROJECT metadata/manifest; report success only if the full effective-ACTIVE predicate is freshly proven. |

Every failure test must assert both the returned operator state and the absence of forbidden side effects: no second Project_ID, no duplicate assignment/registry row, no second spreadsheet, no destructive cleanup, no automatic ACL grant and no ACTIVE/selectable project before final proof.

## 10. Browser reload/status recovery tests — 2026-12-25

Future MDB07 regressions must prove:
- A completed/ACTIVE operation is shown from fresh registry + journal evidence after browser reload; the client does not submit Save Project again.
- A pending or UNKNOWN operation remains non-selectable and displays the correct last completed journal step.
- A partial central reservation with no registry row is still surfaced from the central operation journal to its authorized creator/Project Register view.
- The PENDING/FAILED/UNKNOWN status branch performs no Drive lookup/create and never opens that non-active PROJECT workbook; a separate ACTIVE-project progress read is allowed only after central authorization/filtering and the fresh MDB03 registry/context gate. Status polling creates no new Request_Key/Project_ID/Operation_ID and performs no schema repair or registry mutation.
- A retry/reconciliation action reuses the original Request_Key, Request_Fingerprint and Operation_ID; changed payload under the same key rejects.
- The response does not expose Spreadsheet_ID, Drive markers, credentials, tokens or unrestricted journal contents.

## 11. Existing Project Register API contract for status recovery — 2026-12-25

The source baseline contains `apiCreateProject(payload)`, `apiGetProjectRegisterData(filters)` and `apiUpdateProject(projectId, updates, reason)`. Future MDB07 implementation should preserve these public entry points rather than inventing a parallel Save Project API:
- `apiCreateProject` accepts the business payload plus stable Request_Key and routes to private provisioning logic.
- `apiGetProjectRegisterData` performs the read-only CENTRAL registry/journal join and returns derived status/last completed step for the authorized Project Register view. It never opens PROJECT or triggers a retry.
- `apiUpdateProject` remains metadata-only and cannot provision or rebind.

The current source implementations are not yet multi-database provisioning implementations. This is a target contract only; no source was changed.


### 10.1 Project Register mixed read-model qualification

The `apiGetProjectRegisterData` page is a CENTRAL-first mixed read model because ACTIVE projects still require their existing WBS progress projection. Future tests must assert the ordering: CENTRAL authentication/visibility filter → registry/journal freshness and ACTIVE predicate → WBS permission → typed PROJECT resolution/read. PENDING/FAILED/UNKNOWN/partial reservations return status from CENTRAL only and must not open their project workbook. This qualification does not weaken the no-project-open rule for the provisioning-status branch.

### 10.2 Partial-reservation visibility tests

Future MDB07 tests must verify that the Project Register read model can return a creator's operation-status entry from the central journal even when the Projects row, creator assignment or registry row is missing/uncertain. This status collection is separate from the normal Projects list and is filtered by the authenticated actor (or a separately authorized project/administrator visibility rule). It must never expose another user's operation or any Spreadsheet_ID/Drive marker. No local workbook is opened for this pending/uncertain status.
