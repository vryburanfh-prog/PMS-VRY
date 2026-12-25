# WP-MDB04 — Project Database Provisioning State Machine

**Status:** Design in progress — not implemented  
**Programme branch:** `pms-multidb/project-isolated-databases`  
**Architecture authority:** WP-MDB02 accepted ADR Sections 17–19  
**Access-layer dependency:** WP-MDB03 Closed / Accepted; DR-01–DR-08 accepted  
**Scope:** New-project provisioning only. Existing-project migration is WP-MDB05.

## 1. Design objective

A new project saved through Project Register receives one dedicated Google Sheets workbook initialized from the exact PROJECT-role manifest. The central workbook remains the permanent control plane. The operation must be idempotent, auditable, recoverable and fail closed.

The system guarantees **at most one ACTIVE database binding per Project_ID**. Google Sheets/Drive calls are not a distributed transaction and Drive spreadsheet creation is not an idempotent API. Therefore the design does not promise exactly-once file creation after an uncertain timeout. It requires reconciliation before another create attempt and never blindly retries.

## 2. State ownership

- `Projects.Project_Status` remains the business lifecycle (for example Planning or Active). It is not a database-provisioning state.
- `Project_Database_Registry.Lifecycle_State` is authoritative for database lifecycle.
- `Database_Operation_Journal` is the append-only source of operation step evidence and uncertainty.
- `Project_Database_Metadata` is local identity/schema provenance only. It cannot activate a project or override CENTRAL.
- The Project Register display derives a user-facing status from registry + journal. “Needs reconciliation” is a display outcome for an UNKNOWN/inconsistent operation, not a second source of lifecycle truth.

## 3. Provisioning states

| State | Meaning | Ordinary project access |
|---|---|---|
| REQUESTED | Request key, fingerprint, Operation_ID, Project_ID and initial central records reserved. No project workbook is confirmed. | Blocked |
| CREATING | A Drive spreadsheet creation request is in progress or has been issued. | Blocked |
| INITIALIZING | One exact project workbook is identified; role tabs, ordered headers and local metadata are being created. | Blocked |
| VERIFYING | Initialization has completed; structural, identity, metadata, folder/access and registry evidence is being read back. | Blocked |
| ACTIVE | Registry binding, local metadata, schema manifest, access checks and successful journal outcome all agree. | Allowed after normal MDB03 authorization/registry checks |
| FAILED | A known failure has occurred. Evidence is retained; no automatic retry or cleanup. | Blocked |
| UNKNOWN | A side effect may have occurred but its outcome cannot be proven (for example, Drive create response lost). | Blocked; reconcile first |
| SUSPENDED | Later controlled lifecycle state; project operations intentionally blocked. | Blocked |
| RESTORING | Reserved for separately governed restore/recovery. | Blocked |
| MIGRATING | Reserved for WP-MDB05 controlled migration. | Blocked |
| ARCHIVED | Logical read-only/retired state; no file deletion implied. | Blocked for ordinary writes |

`NEEDS_RECONCILIATION` is a UI/result label derived from UNKNOWN or contradictory evidence; it is not an additional registry enum.

## 4. Allowed transitions

```mermaid
stateDiagram-v2
  [*] --> REQUESTED
  REQUESTED --> CREATING: central reservation verified
  CREATING --> INITIALIZING: one Drive file identity confirmed
  INITIALIZING --> VERIFYING: all 22 PROJECT tabs initialized
  VERIFYING --> ACTIVE: verification + journal + registry read-back agree
  REQUESTED --> FAILED: known pre-create failure
  CREATING --> FAILED: known failure, outcome established
  INITIALIZING --> FAILED: known structural failure
  VERIFYING --> FAILED: known verification failure
  CREATING --> UNKNOWN: create/move outcome uncertain
  INITIALIZING --> UNKNOWN: write/read-back outcome uncertain
  VERIFYING --> UNKNOWN: final evidence outcome uncertain
  FAILED --> CREATING: controlled same-operation retry after reconciliation
  UNKNOWN --> CREATING: only after evidence proves no file exists
  UNKNOWN --> INITIALIZING: only to resume the same verified file
  UNKNOWN --> VERIFYING: only to re-verify the same file
  ACTIVE --> SUSPENDED: separate authorized lifecycle operation
  ACTIVE --> MIGRATING: separate authorized migration operation
  ACTIVE --> RESTORING: separate authorized restore operation
  SUSPENDED --> ACTIVE: separate authorized reactivation after verification
  ACTIVE --> ARCHIVED: separate authorized archive operation
```

The state diagram is a design contract, not executable source. A transition is valid only when its required prior journal step and central registry read-back are present. No caller can set a lifecycle state directly.

## 5. Stable request identity and idempotency

### 5.1 Client request key

- Before the first Save Project submission, the browser creates one high-entropy `Request_Key` for that submission.
- The same key is retained across double-clicks, retries, timeouts and browser reconnect/reload until the operation is resolved.
- The key is an idempotency token only; it grants no authority and cannot select a database.
- The request must not include a destination `Spreadsheet_ID`, `Project_Database_ID`, or caller-selected `Project_ID`. The server allocates all three identities (Project_ID from the central namespace; the other two as opaque server-generated IDs).

### 5.2 Server fingerprint

The server validates and normalizes the project payload, applies documented defaults, serializes the normalized business fields in a deterministic key order and computes a SHA-256 `Request_Fingerprint`. Generated IDs, actor fields, timestamps, UI-only fields and the Request_Key itself are excluded.

The pair `Operation_Type + Request_Key` is unique in the central operation journal. Under the central ScriptLock:

- Same key + same fingerprint: return the existing Operation_ID and current status; reconcile if uncertain. Never reserve a second project or file.
- Same key + different fingerprint: reject with `IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD`.
- New key: reserve one Operation_ID, Project_ID and Project_Database_ID.
- Duplicate Project_ID: reject. Project name similarity is not an identity rule and must not silently merge projects.

The fingerprint is a consistency check, not a substitute for authorization or payload validation.

### 5.3 Browser disconnect, reload and authoritative status lookup

The Project Register must not depend on the original browser instance to retain the only copy of the operation identity. On every Project Register load/refresh, its existing central read model must derive provisioning status from the central Projects, Project_Database_Registry and Database_Operation_Journal records.

- For a project with a registry row, derive the displayed provisioning state from the exact registry binding and the latest journal outcome for its Provisioning_Operation_ID / Operation_ID.
- For a partial reservation where the Project row or creator assignment exists but the registry row is missing/uncertain, locate the operation from the central journal using the authenticated actor and Operation_Type/Request_Key or Project_ID evidence. Display Failed / Needs reconciliation; never infer ACTIVE from the Projects row or assignment alone.
- The initiating creator may view the pending operation because the canonical creator assignment is reserved centrally. Other viewers must already have normal Projects.view / project visibility authority. The provisioning-status branch is CENTRAL-only and must not open the non-active PROJECT workbook.
- Return only the Project_ID, Operation_ID/reference, derived status, last completed step, safe timestamp and redacted operator message/error code needed for the Project Register. Do not expose Spreadsheet_ID, Drive file markers, raw tokens, credentials or unrestricted journal payloads.
- The Project Register read model must surface an authorized creator's pending/uncertain operation even if the Projects row, creator assignment or registry row is not yet present. Represent such operations in a separate pending-operation/status collection rather than requiring a complete Projects row. Scope the lookup to the authenticated actor and Operation_Type/Operation_ID; do not expose other users' operations.
- Reload/status polling is read-only: it must not create a new Request_Key, allocate another Project_ID, create a Drive file, repair CENTRAL, change registry state or automatically retry a side effect.
- A retry/reconciliation request must resolve the existing Operation_ID and reuse the original Request_Key/fingerprint. Authorization and current CENTRAL evidence are rechecked; the client cannot select a Spreadsheet_ID or force a state transition.

This is part of the owner-approved Save Project status/recovery workflow, not a new business feature. It ensures a browser disconnect cannot turn an uncertain save into a duplicate project/database.

## 6. Reservation and locking boundary

1. Resolve and validate the trusted CENTRAL context using accepted DR-01/DR-02 rules.
2. Authenticate the actor and check `Projects.create` before any project database or Drive access.
3. Verify CENTRAL readiness: expected CENTRAL role contract, registry and operation journal exist and are structurally valid. Missing CENTRAL infrastructure fails closed; Save Project does not create/repair CENTRAL tabs.
4. Normalize payload and compute fingerprint.
5. Acquire ScriptLock for the short central reservation critical section.
6. Recheck Request_Key and Project_ID uniqueness inside the lock.
7. Allocate Project_ID using an explicit CENTRAL-scoped allocator under the lock; allocate opaque Project_Database_ID and Operation_ID server-side. Do not call the existing active-workbook `generateNextId_()` without replacing its storage context.
8. Append the initial journal intent, then write the Projects row, creator Project_Assignments row and registry row in REQUESTED state, with per-step journal evidence and read-back. Preserve existing project-field validation/defaults, but keep provisioning lifecycle separate from Project_Status.
9. Release ScriptLock in `finally`.

Do not hold ScriptLock while calling Drive/Spreadsheet creation, moving files, initializing tabs, validating ACLs or doing other slow work. A global ScriptLock serializes the central reservation; it is not a per-project lock or a distributed transaction.

### 6.1 Central Project row and creator assignment semantics

- The central Projects row is created as the canonical portfolio record while the registry is REQUESTED/PROVISIONING. `Project_Status` remains the business status (for example Planning); never write a synthetic `PROVISIONING` business status.
- Preserve the existing approved Project Register field validation, allowlists, progress-method rules, rollup-weight rules and safe defaults. The provisioning change does not add business fields or bypass existing controls.
- `Project_ID` is server-generated. Reject a caller-supplied Project_ID rather than allowing a client to reserve or overwrite a portfolio identity.
- Create the initiating user's canonical Project_Assignments row centrally. That assignment allows the creator to see the provisioning operation, but the MDB03 registry gate blocks ordinary project reads/writes until effective ACTIVE.
- The central Projects projection fields `Overall_Planned_Progress`, `Overall_Actual_Progress` and `Project_Health` are derived, not initial business inputs. Before the first verified project-source projection, leave them blank and set `Summary_Completeness_Status=UNAVAILABLE`; do not seed false zero progress or an assumed health rating. Set `Summary_Source_Database_ID` to the reserved Project_Database_ID once known; leave source watermark/as-of/calculation version blank until a verified projection exists.
- Existing-project metadata edits do not call the provisioning path and cannot replace the registry binding.

## 7. Drive resource creation and reconciliation identity

### 7.1 Required server configuration

The new-project path requires trusted Script Properties:

- `PMS_CENTRAL_SPREADSHEET_ID` — accepted DR-01 central workbook ID.
- `PMS_CENTRAL_DATABASE_CONFIG_VERSION` — owner-controlled central configuration version.
- `PMS_PROJECT_DATABASE_FOLDER_ID` — designated restricted Drive folder for new project workbooks.
- `PMS_PROJECT_DATABASE_FOLDER_CONFIG_VERSION` — owner-controlled folder/access configuration version.

Missing, inaccessible or inconsistent configuration blocks provisioning before a Drive create call. These values are never accepted from the browser and are never written into project business records.

### 7.2 Deterministic file marker

The server generates a deterministic file name containing the reserved identities (not a client-supplied filename), for example:

`PMS-VRY-PROJECT-DB__<Project_ID>__<Project_Database_ID>__<Operation_ID>`

The server also writes a non-secret file description marker containing marker version, Project_ID, Project_Database_ID, Operation_ID, schema family, contract version and manifest hash. The marker is reconciliation evidence only; it is not an authorization credential or the authoritative registry.

Create the spreadsheet under the designated effective deployment identity, move it to the configured folder, then open the exact returned file by ID. The implementation must never use the active spreadsheet. If creation succeeds but moving/description/read-back fails, reconcile the same file by its unique Operation_ID name/marker; do not create another.

### 7.3 Uncertain create outcome

If the create call times out or its response is lost:

- Set/retain UNKNOWN and append a journal entry describing the uncertain step.
- Search for the exact operation-specific marker in the designated folder and, where necessary, the creator's Drive scope/root.
- One exact matching file: verify file identity and resume that same operation.
- More than one matching file: remain UNKNOWN; no arbitrary selection or automatic deletion.
- No matching file: repeat bounded evidence checks after an appropriate visibility delay. Absence from one immediate search is not proof that the create call did not happen.
- A new create attempt is permitted only after reconciliation evidence establishes that no resource was created. Reuse the same Request_Key and Operation_ID; never mint a new operation to bypass uncertainty.

A partial/duplicate file is quarantined from application routing. Automatic orphan deletion is prohibited.

## 8. Initialization contract

- Open the exact file using the verified Spreadsheet_ID returned by the Drive operation.
- Build the PROJECT role manifest from the accepted V8 source headers plus the two accepted project infrastructure contracts.
- Create the exact 22 tabs in the canonical order in the role manifest. All 22 are required for a newly provisioned project, even where the legacy V8 schema marked ancillary tabs optional.
- Write exact ordered row-1 headers; freeze row 1.
- Create exactly one `Project_Database_Metadata` row containing the reserved Project_ID, Project_Database_ID, V8 schema family, PROJECT contract version, manifest hash, initializer version, timestamps and initializer identity.
- Create `Project_Event_Outbox` with headers only; it has no provisioning event rows unless a separately specified business-event policy requires one.
- All project operational tabs start empty. No central Users, credentials, sessions, permissions, assignments, Projects, registry, journal, global settings, central audit, digest or publication-index rows are copied or seeded into the project workbook.
- Do not copy the full 30-tab source schema, use the existing full-schema template builder, or run legacy schema repair/Start Fresh.

## 9. Verification and activation predicate

Verification is read-only and must be performed against the exact opened Spreadsheet object and exact registry binding. Required checks:

1. File ID returned by Drive equals the registry Spreadsheet_ID and Project_Database_ID binding.
2. File is a Google Sheets spreadsheet in the configured restricted folder.
3. Effective deployment identity and folder/file access are consistent with the approved server/custodian boundary; no project member is granted Drive access merely by Project_Assignments.
4. Exactly 22 tabs exist, in canonical order; no missing, extra, duplicate or unexpected tab.
5. Every tab's row-1 headers exactly match its manifest, including order and count; no blank or duplicate headers.
6. All 22 tabs are structurally present even though five V8 ancillary tabs were optional in the legacy single-workbook schema.
7. Exactly one metadata row exists and matches Project_ID, Project_Database_ID, schema family, contract version, manifest hash and initializer version.
8. Project_Event_Outbox and all business tabs have no unexpected data rows; no formulas or data are silently introduced.
9. Manifest hash recomputes to the expected value.
10. CENTRAL registry row and journal history are unique, consistent and read back successfully.

Effective ACTIVE is true only when all are true:
- Registry `Lifecycle_State=ACTIVE`.
- Registry `Verification_Status=VERIFIED` and verification is current for the exact file/manifest.
- Registry Project_ID, Project_Database_ID, Spreadsheet_ID, schema family, contract version and manifest hash match the local metadata and reserved operation.
- Registry `Last_Operation_Status=SUCCEEDED` and `Provisioning_Operation_ID` matches.
- The central journal contains the terminal successful provisioning outcome for the same Operation_ID and matching fingerprint/resource identity.
- A fresh read-back confirms both registry and journal evidence.

Any missing, duplicate, stale, inaccessible or mismatched evidence blocks activation. An API response alone never proves ACTIVE.

### 9.1 Exact final activation write order

To avoid a circular dependency between the registry and the append-only journal, use this order:

1. Keep the registry in VERIFYING while the Drive file, PROJECT manifest, metadata, folder/access and initial-data checks are completed.
2. Append `REGISTRY_ACTIVATION_STARTED` to the central journal.
3. Update the registry row to `Lifecycle_State=ACTIVE`, `Verification_Status=VERIFIED`, and `Last_Operation_Status=ACTIVATING`; read it back and verify every binding field.
4. Append `REGISTRY_ACTIVATED` and then terminal `PROVISIONING_SUCCEEDED` journal entries for the same Operation_ID, Project_ID, Project_Database_ID, Spreadsheet_ID, manifest hash and request fingerprint. Read the journal back.
5. Update the registry `Last_Operation_Status=SUCCEEDED` and read the registry back again.
6. Recompute the complete effective-ACTIVE predicate from fresh CENTRAL registry/journal reads and the verified local metadata/manifest evidence. Only then return success and make the project selectable.

If step 3 succeeds but step 4 or 5 is uncertain, the registry may temporarily show ACTIVE/ACTIVATING; this is **not effective ACTIVE** because Last_Operation_Status is not SUCCEEDED and/or the terminal journal evidence is absent. Return UNKNOWN / Needs reconciliation. Reconciliation completes only the missing step for the same Operation_ID after verifying the existing file; it never creates a replacement workbook. If the final status update succeeds but the response is lost, a later fresh read may establish ACTIVE only if all registry, journal, file, metadata and manifest predicates agree.

## 10. Journal sequence and recovery evidence

Use the accepted 24-column append-only `Database_Operation_Journal` contract. Append a new journal row for every step/transition; never overwrite earlier evidence. `Operation_ID` correlates the central Projects row, creator assignment, registry, Drive marker and any future local event.

Minimum step sequence:
1. REQUEST_VALIDATED
2. CENTRAL_RESERVATION_STARTED
3. PROJECT_RECORD_CREATED
4. CREATOR_ASSIGNMENT_CREATED
5. REGISTRY_RESERVED
6. DRIVE_CREATE_STARTED
7. DRIVE_FILE_IDENTIFIED
8. DRIVE_FILE_PLACED_AND_MARKED
9. PROJECT_MANIFEST_INITIALIZATION_STARTED
10. PROJECT_METADATA_WRITTEN
11. PROJECT_MANIFEST_INITIALIZED
12. PROJECT_SCHEMA_VERIFICATION_STARTED
13. PROJECT_SCHEMA_VERIFIED
14. DRIVE_ACCESS_VERIFIED
15. REGISTRY_ACTIVATION_STARTED
16. REGISTRY_ACTIVATED
17. PROVISIONING_SUCCEEDED

The initializer writes the one metadata row after the 22-tab/header structure is created. Record `PROJECT_METADATA_WRITTEN` only after that row has been flushed and read back against the reserved Project_ID, Project_Database_ID, role, contract version and manifest hash. Record `PROJECT_MANIFEST_INITIALIZED` only after the complete 22-tab structure, exact ordered headers and metadata row have all been read back successfully. This ordering keeps the journal sequence consistent with the initializer contract; a metadata write/read-back uncertainty remains UNKNOWN and blocks schema verification/activation.

Each journal step records a monotonically increasing Step_Sequence and Attempt_Number, timestamps, actor, result/error code, redacted message and evidence reference. The journal is append-only; a reconciliation action appends new evidence rather than rewriting the original failure.

### 10.1 Cross-component provisioning sequence

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Provisioning Service
  participant C as CENTRAL
  participant D as Drive
  participant P as Exact PROJECT Workbook
  B->>S: Save Project(fields, Request_Key)
  S->>C: Resolve trusted CENTRAL; authenticate; authorize Projects.create; verify readiness
  S->>C: Lock; recheck idempotency; reserve IDs; append intent; write Project, creator assignment and REQUESTED registry; read back
  S->>C: Release ScriptLock
  S->>D: Create one spreadsheet; place in configured folder; write operation marker
  D-->>S: Exact created Spreadsheet_ID
  S->>P: Initialize 22 role tabs and ordered headers; write metadata row
  P-->>S: Flush and read back metadata row
  S->>C: Append PROJECT_METADATA_WRITTEN
  S->>P: Read back complete 22-tab/header structure and metadata
  S->>C: Append PROJECT_MANIFEST_INITIALIZED
  S->>C: Append PROJECT_SCHEMA_VERIFICATION_STARTED
  S->>P: Independent read-only schema, identity and initial-data verification
  P-->>S: Verification evidence
  S->>C: Append PROJECT_SCHEMA_VERIFIED and DRIVE_ACCESS_VERIFIED
  S->>C: Append REGISTRY_ACTIVATION_STARTED; set registry ACTIVE/ACTIVATING; read back
  S->>C: Append REGISTRY_ACTIVATED and PROVISIONING_SUCCEEDED
  S->>C: Set Last_Operation_Status=SUCCEEDED; fresh registry/journal read-back
  S-->>B: Success only if the complete effective-ACTIVE predicate passes
```

The diagram is a logical call/write order, not a claim of atomicity. Every CENTRAL write and external Drive/Sheets side effect is separately journaled and read back. A lost acknowledgement branches to UNKNOWN and same-Operation_ID reconciliation; it never branches to a new create. Existing-project metadata edits do not enter this sequence.

### 10.2 Central/project write-order map

| Order | Store | Record/resource | Required evidence before next step |
|---:|---|---|---|
| 1 | CENTRAL | Initial Database_Operation_Journal intent | Operation_Type, Request_Key, fingerprint and Operation_ID read back |
| 2 | CENTRAL | Projects row | Server-generated Project_ID and business fields read back; Project_Status remains a business status |
| 3 | CENTRAL | Creator Project_Assignments row | Canonical Project_ID/User_ID assignment read back |
| 4 | CENTRAL | Project_Database_Registry reservation | Unique Project_ID, Project_Database_ID, REQUESTED state and operation binding read back |
| 5 | Drive | One spreadsheet resource | Exact file ID/type/name/operation marker and configured folder placement |
| 6 | PROJECT | 22 tabs and exact ordered headers | Same file identity; no missing/extra/duplicate tabs or headers |
| 7 | PROJECT | One Project_Database_Metadata row | Exact identity/role/version/hash/initializer values flushed and read back |
| 8 | PROJECT + CENTRAL journal | Complete initialization confirmation | All 22 tabs/headers plus metadata row read back; PROJECT_MANIFEST_INITIALIZED appended |
| 9 | PROJECT + CENTRAL journal | Independent verification and access evidence | Exact manifest, empty initial business data, metadata, file identity and access boundary |
| 10 | CENTRAL | Registry activation and terminal journal | Registry ACTIVE/VERIFIED, Last_Operation_Status SUCCEEDED, terminal journal success and fresh complete predicate read-back |

The ordering intentionally records metadata before the complete-manifest event. The Project_Database_Metadata row is local provenance only; CENTRAL registry/journal remain authoritative.

## 11. Recovery rules

- Known failure before Drive create: preserve central reservation and mark FAILED. A controlled same-operation retry may resume after checking central records and proving no create was attempted.
- Known failure after a file is identified: preserve the file and its marker; mark FAILED/UNKNOWN as evidence warrants. Reuse only that exact file after read-only inspection.
- Unknown Drive create/move result: no new create until marker reconciliation proves absence or identifies the exact file.
- Partial tabs/headers: no ACTIVE. Resume only if the exact file is uniquely identified, no unexpected business rows exist, and the initializer can deterministically complete without deleting or rewriting user data. Otherwise quarantine for administrator reconciliation.
- Metadata mismatch, duplicate tab, extra tab, unexpected data, ACL drift or schema mismatch: block; do not auto-repair, clear, overwrite or delete.
- Central journal/registry write uncertainty: re-read CENTRAL and reconcile by Operation_ID. Do not duplicate project/assignment/registry rows.
- Duplicate Drive files: preserve evidence, keep all non-active, require explicit controlled disposition. No automatic deletion.
- Project Register reload: display authoritative operation status from CENTRAL without requiring the project workbook to be selectable.
- Existing project edit: update central project metadata only; never create, replace or rebind a database.

## 12. Explicit non-goals

No existing-project migration, legacy workbook splitting, presentation-token migration, portfolio aggregation, broad permission redesign, schema upgrade of existing project DBs, automated repair, Start Fresh, restore, production deployment, merge or cutover. These remain governed by MDB05/MDB06/MDB07/MDB08 and separate approvals.

## 13. Verification boundary

WP-MDB04 is design-only. Source and test files may be inspected but are not modified or executed in this package. No spreadsheet, Drive file, permission, Script Property, trigger, email, live API or deployment is changed. Runtime Drive ownership/ACL behavior and actual Apps Script failure semantics remain Not Tested until the explicitly approved non-production runtime gate.

## 14. Existing API entry-point and record-flow map — 2026-12-25

The design preserves the existing Project Register public API entry points; MDB04 does not add a new user-facing API surface.

| Existing entry point | Target responsibility | Database boundary and required behavior |
|---|---|---|
| `apiCreateProject(payload)` | Existing Project Register → Save Project submission; route new-project requests into private provisioning logic after authentication, Projects.create authorization, payload validation and Request_Key checks. | CENTRAL reservation first; then one server-created PROJECT workbook. Payload contains business fields + Request_Key only; reject caller Project_ID, Project_Database_ID or Spreadsheet_ID. |
| `apiGetProjectRegisterData(filters)` | Existing Project Register read model; include derived provisioning state and last completed step for visible/pending projects after reload. | CENTRAL-first: authorize/filter Projects and derive provisioning status from registry/journal. For ACTIVE + currently verified projects only, resolve the typed PROJECT context and read project-owned WBS data for the existing progress projection after the MDB03 permission/registry gate. PENDING/FAILED/UNKNOWN/partial reservations remain CENTRAL-only and their PROJECT workbooks are never opened. No active-workbook fallback, caller Spreadsheet_ID, Drive create, repair, retry or status mutation. Partial reservations must be surfaced from journal evidence. |
| `apiUpdateProject(projectId, updates, reason)` | Existing-project metadata edit. | CENTRAL-only metadata update; must never enter provisioning, create/replace a workbook or change the registry binding. |

Current source review confirms these public entry points exist. The current `apiCreateProjectLocked_()` still performs sequential Project → creator assignment → Audit_Logs writes and does not provision a project workbook; the target orchestrator is not implemented in MDB04. During MDB07, preserve the existing client-facing save and Project Register response-confirmation contracts while adding the approved Request_Key/status fields and typed CENTRAL lifecycle handling. Any response-shape change must be covered by the Project Register confirmation regression.

The entry-point map is a design contract, not implementation evidence. No source files were changed or tests run.
