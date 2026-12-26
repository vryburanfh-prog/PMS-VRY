# WP-MDB07 — Project Register Provisioning Entry-Point Audit

**Date:** 2026-12-26  
**Status:** Static source/UI audit complete — provisioning implementation not started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Design authority:** Accepted WP-MDB04 provisioning state machine, initializer/verifier specification, failure/recovery matrix and accepted MDB02/MDB03/MDB05 contracts  
**Implementation stream:** MDB07-06E — bounded Project Register provisioning, journal and outbox foundation

## 1. Audit objective and boundary

Trace the existing Project Register create/update/read paths against the accepted MDB04 new-project provisioning design and identify the smallest safe next source increment. This is a static source and UI inspection only. No source, tests, schemas, live Google resources, permissions, triggers, migration, merge or deployment were changed or executed.

## 2. Entry-point disposition

| Entry point | Current source/UI behavior | Accepted target | Finding |
|---|---|---|---|
| `apiCreateProject(payload)` / `apiCreateProjectLocked_(payload)` | Uses legacy `assertPermission_()`, active-workbook ID generation/read/write helpers, then sequentially inserts Projects, creator Project_Assignments and Audit_Logs. It accepts a caller-supplied Project_ID or generates one locally. | Authenticate/authorize against trusted CENTRAL; accept business fields plus Request_Key only; reject caller Project_ID, Project_Database_ID and Spreadsheet_ID; reserve one operation and all server IDs; provision and independently verify one PROJECT workbook before ACTIVE. | **Not implemented / material design gap.** No Request_Key/fingerprint, central registry reservation, append-only operation journal, Drive create/marker, PROJECT initializer, metadata row, independent verifier or activation predicate is wired. |
| Project Register form submit in `SOURCE_CODE/index.html` | Sends `Project_ID` from the form and business fields; new record calls `apiCreateProject(payload)`; no Request_Key is generated or retained. Existing callback expects `res.project.Project_ID`; failure text warns outcome may be unknown and refreshes. | New save creates one high-entropy Request_Key, reuses it across duplicate submit/retry/reconnect until resolved, never sends caller-selected storage or project IDs, and consumes the provisioning operation/status response. | **Not implemented.** Current UI contract is incompatible with the accepted Request_Key and server-generated Project_ID contract. |
| `apiGetProjectRegisterData(filters)` | Reads CENTRAL Projects via typed context, resolves each visible project as a verified ACTIVE PROJECT context for WBS progress, and returns `{success, projects, includeArchived}`. It has no separate actor-scoped pending-operation collection. | CENTRAL-first read model derives provisioning state from Projects, registry and journal; returns pending/partial reservation status separately for the initiating actor; opens PROJECT only for ACTIVE/currently verified projects after authorization. Reload/poll is read-only. | **Partially implemented.** Active Project WBS reads are context-bound; provisioning state/reload recovery and partial-reservation visibility are absent. |
| `apiUpdateProject(projectId, updates, reason)` / locked helper | Uses legacy active-workbook authorization and generic record update/audit helpers. | CENTRAL-only metadata edit; never provisions, replaces or rebinds a PROJECT database. | **Not converted.** Must be handled as a distinct bounded CENTRAL metadata writer increment; do not combine with new-project orchestration. |
| `apiArchiveProject(...)` | Mutates central Projects through legacy helpers and checks child WBS via generic active-workbook reads. | Project lifecycle changes must preserve CENTRAL/PROJECT ownership and cannot bypass registry lifecycle controls. | **Not converted.** Separate lifecycle audit required; do not bundle into first provisioning increment. |

## 3. Confirmed missing implementation surface

The branch's source tree contains the role manifests, typed contexts, CENTRAL auth/authorization helpers and Event_Hash canonicalizer. The current `MultiDatabaseAuthorization.gs` includes a typed table reader and auth-specific CENTRAL insert/update/delete helpers, but no general typed CENTRAL/PROJECT table writer, no provisioning orchestrator, no role-aware initializer/verifier and no event-outbox persistence/central ingestion writer.

The existing generic `insertRecord_`, `updateRecordById_`, `deleteRecordById_` and `getMasterSpreadsheet_()` helpers remain legacy active-workbook operations. They must not be reused for a new multi-database provisioning or project mutation path without explicit typed context binding.

The existing `createPMSDatabaseTemplateFromSchema_()` builds the full legacy V8 workbook. The accepted MDB04 initializer explicitly prohibits using it as a PROJECT-role initializer.

## 4. Accepted design constraints carried forward

1. CENTRAL is resolved from trusted Script Properties; no active-workbook fallback.
2. Authentication and Projects.create authorization precede reservation and any Drive/PROJECT access.
3. The browser sends a high-entropy Request_Key and normalized project business fields only. It must not select Project_ID, Project_Database_ID, Spreadsheet_ID, folder, role, manifest or initializer.
4. The pair Operation_Type + Request_Key is unique in the append-only CENTRAL Database_Operation_Journal. Same key/same fingerprint returns the existing operation; same key/different fingerprint rejects; no blind second Drive create.
5. The central reservation records Operation_ID, Project_ID, Project_Database_ID, Project row, creator assignment and REQUESTED registry binding with read-back evidence before Drive work.
6. A single exact Drive resource is created under the configured identity/folder and reconciled by operation marker. Unknown outcome blocks another create.
7. The exact PROJECT V2 manifest (21 tabs / 373 headers) is initialized in canonical order, with one Project_Database_Metadata row and no business seed rows. Initializer read-back and independent read-only verifier are separate stages.
8. The immutable event envelope uses the shared `PMS_EVENT_SHA256_V1` helpers. Mutation_Status is outside Event_Hash but included in the MDB06 `OUTBOX_WM_V1` outer event-set digest.
9. Every cross-spreadsheet step is separately journaled/read back. There is no distributed transaction. UNKNOWN remains visible and requires evidence-based reconciliation.
10. Existing-project metadata edits remain CENTRAL-only and must never enter provisioning.

## 5. First bounded implementation sequence

| Order | Proposed bounded increment | Deliverable / gate |
|---:|---|---|
| 1 | **MDB07-06E1 — pure request normalization and fingerprint** | Freeze exact business-field allowlist, defaults, type/range validation and deterministic canonical key order from the accepted Project Register payload contract; add SHA-256 helper using Apps Script V8 Utilities and pinned vectors. No SpreadsheetApp/DriveApp/PropertiesService/LockService side effects. |
| 2 | MDB07-06E2 — typed CENTRAL reservation and append-only journal primitives | Add exact-manifest-bound typed CENTRAL writer helpers and short ScriptLock reservation/idempotency path; read back every row and failure-inject each write boundary. No Drive creation yet. |
| 3 | MDB07-06E3 — PROJECT initializer and independent verifier | Add trusted descriptor-bound exact PROJECT workbook initialization and independent read-only verification; use Drive/Sheets mocks only. |
| 4 | MDB07-06E4 — provisioning orchestration and recovery | Add Drive create/marker, stage journal, UNKNOWN/FAILED handling, same-operation reconciliation and verified activation; failure-inject every step. |
| 5 | MDB07-06E5 — existing API/UI and reload-safe status integration | Wire existing `apiCreateProject`, remove client Project_ID trust, retain Request_Key, add actor-scoped pending-operation DTO to Project Register read, preserve existing-project edit behavior. |
| 6 | Separate bounded increment — CENTRAL-only `apiUpdateProject` and Project lifecycle writes | Convert metadata/archive lifecycle writes only after the provisioning path and exact ownership rules are stable; do not rebind storage. |

The order above is a bounded implementation plan within accepted MDB04/MDB07 scope, not approval for live resource operations. Every increment requires its own source diff, deterministic tests and evidence update.

## 6. Immediate blockers to coding the first increment

- The accepted design requires a deterministic allowlist and normalization contract for every business field. The current create API constructs defaults and values inline, while the UI includes a caller Project_ID. The first increment must explicitly freeze which values are fingerprinted and ensure generated/actor/timestamp/UI-only fields are excluded without omitting legitimate business inputs.
- The current test tree has a Project Register read-service suite but no dedicated Project Register create/provisioning contract suite. MDB07-06E1 must add focused tests for empty/invalid Request_Key, normalized-equivalent payloads, changed payload under same key, default application, numeric/date normalization, unknown fields and server-generated identity exclusion.
- The exact branch native Node runner has not been executed; new test source can first be run in a local isolated Node harness if available, but results must be classified separately from Apps Script runtime and live validation.

## 7. Exit disposition

**Decision:** Provisioning remains an open MDB07 implementation obligation. The existing Project Register read service is context-bound for ACTIVE project progress, but that does not satisfy the new-project Save Project provisioning design. No scope expansion is required: this work is expressly included by accepted MDB04 and MDB07.

**Next action:** begin MDB07-06E1 only after recording the precise normalized business-field contract and its test vectors. Do not start Drive/Sheets writes, create a test workbook, or change live configuration as part of this first pure increment.

 
## 8. MDB07-06E1 result — 2026-12-26

The pure request contract and focused regression specification are now committed:

- Source commit `97f53e105bed15d97677f6fd5a5cc68cae7f5ea4`.
- Test commit `ef029b8585c78313039814954d05e3adf028a987`.
- Files: `SOURCE_CODE/ProjectProvisioningRequest.gs`, `tests/project_provisioning_request.test.js`.
- Six isolated source-level checks passed; source syntax compilation passed; static scan found no forbidden Apps Script service calls.
- Native Node suite: NOT RUN. API/UI integration, CENTRAL reservation, Drive creation and all live operations remain untouched.

The V1 contract freezes the ordered business allowlist/defaults and rejects caller-controlled storage IDs, unknown fields, derived progress fields and invalid input. Request_Key is excluded from the business fingerprint.

**Next gate:** run and review the eight-case native Node suite and exact source/test diff. Do not proceed to MDB07-06E2 until that evidence is reviewed.


## 9. E1 corrective review — 2026-12-26

A second review found two issues before native test acceptance:

1. The initial pinned fingerprint vector did not match the versioned canonical JSON contract. It has been recalculated from the exact 22-field order/defaults and normalized fixture using SHA-256 and corrected to `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. The earlier value is superseded and must not be used.
2. Numeric normalization previously allowed JavaScript coercion of booleans/objects. The helper now accepts only finite non-negative numbers or numeric strings (blank strings use the approved default); booleans and objects fail closed. Two explicit regression assertions were added.

The existing Project Register form still submits a caller-controlled `Project_ID` (`p-id`). E1 correctly rejects that field. This is an identified E5 UI integration obligation: remove the client ID from the create payload and preserve only server-generated identity. Do not relax the E1 allowlist to accommodate the legacy field.

**Native Node suite remains NOT RUN.** A direct repository checkout attempt could not resolve github.com from the execution environment. This is an environment limitation, not a passing test result. Continue only with source review and permitted static checks until native test execution is available.


## MDB07-06E1 — Native Node regression execution result (2026-12-26)

**Result: PASS — 8 tests passed, 0 failed, 0 skipped.**

- Executed the checked-in command: `node --test tests/project_provisioning_request.test.js`.
- Runtime: Node.js `v22.16.0`.
- Source under test was verified byte-for-byte against the current GitHub branch blob SHA `2c6452ecf9151b6167e0f093fdcc8ba49932f4b0`.
- Test file was verified byte-for-byte against the current GitHub branch blob SHA `1cf5fcea7ac8cf6dada90c402f75d0a49524f3b2`.
- Covered normalization/defaults; property-order-independent canonical JSON/fingerprint; Request_Key exclusion; Unicode NFC; server-generated identifier rejection; unknown/derived field rejection; invalid required/type/numeric/date/enum/WBS-depth inputs; and versioned SHA-256.
- The first execution exposed a cross-realm plain-object guard incompatibility between Node's `vm` test context and the source's realm-local `Object.prototype` comparison. Corrected the source guard to recognize ordinary objects across realms while rejecting non-record object types. The corrected source was committed as `644b16f44dff119515160b528810d5bd5c9a6f70`; the exact committed source and exact checked-in test file were then rerun successfully.
- This is native Node regression evidence, not Apps Script runtime, browser, Google Sheets, Drive, or live integration acceptance.

**E1 disposition:** Native regression gate satisfied. E1 may be marked source/test complete subject to normal code review. Proceed to MDB07-06E2 only as a separate bounded increment: design/implement typed CENTRAL reservation and operation-journal primitives, backed by mocks and failure-path tests. Do not create live resources, alter production schema/data, migrate, deploy, merge or cut over.


## E1 architecture-alignment correction — 2026-12-26

A cross-review against the accepted MDB04 provisioning design found that `Project_Health` is a derived CENTRAL summary field, not an initial Project Register business input. The E1 request contract has therefore been corrected to reject caller-supplied `Project_Health`, alongside the already-rejected derived progress values. The Projects reservation must leave `Project_Health`, `Overall_Planned_Progress` and `Overall_Actual_Progress` blank before the first verified project-source projection; `Summary_Completeness_Status` is `UNAVAILABLE`. The reserved Project_Database_ID may populate `Summary_Source_Database_ID`; summary watermark/as-of/calculation version remain blank.

- E1 now contains **21 ordered business fields**, not 22.
- Corrected V1 fixture SHA-256: `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. Earlier vectors are superseded.
- Source commit: `b32ffc91306bf2701004d6ada266b657829c4a82`; exact source blob: `fffbffb897fd213a2c10f5582dc995011a0eb612`.
- Test commit: `5aff1aa52cfb78a305f7bf80faa50bfa8d619f9b`; exact test blob: `27fe97d75dbf59331bcffc5c96e6884c524f6824`.
- Native Node `v22.16.0`: 8 passed, 0 failed, 0 skipped, rerun against exact source and test Git blobs above.
- This supersedes the earlier E1 evidence's 22-field description and previous fingerprint vector. E1 remains source/test complete.

**E2 guardrail:** The initial CENTRAL Projects row must not seed false zero progress or a default health rating. It must honor the MDB04 summary-provenance rules above.


## MDB07-06E2 — Typed CENTRAL reservation and journal primitives (2026-12-26)

**Source implemented; focused native Node regression: PASS — 12/12.** Combined E1 + E2 run: 20 passed, 0 failed, 0 skipped on Node.js `v22.16.0`.

- Source: `SOURCE_CODE/ProjectProvisioningCentral.gs`, current Git blob `40af6ec1d92de275ed4c1cd9d03cb1e708df540c`.
- Tests: `tests/project_provisioning_central.test.js`.
- Writes are restricted to four manifest-owned CENTRAL tables: Projects, Project_Assignments, Project_Database_Registry and Database_Operation_Journal.
- All four exact table headers are preflighted before the first write. A short ScriptLock protects the CENTRAL reservation sequence only; each append is flushed and read back across every written field.
- The append-only sequence is REQUEST_VALIDATED → CENTRAL_RESERVATION_STARTED → PROJECT_RECORD_CREATED → CREATOR_ASSIGNMENT_CREATED → REGISTRY_RESERVED.
- Request_Key plus the E1 business fingerprint prevents duplicate reservations; a changed payload under the same key is rejected. Existing requests return their original Operation_ID and derive current lifecycle/operation status from CENTRAL registry evidence.
- Project_ID and Assignment_ID follow the existing PRJ/ASG sequence conventions. Operation_ID and Project_Database_ID are server-generated. IDs are checked against existing CENTRAL operation/registry evidence.
- The registry remains REQUESTED / PENDING / IN_PROGRESS. No Spreadsheet_ID is set and no project becomes ACTIVE/selectable.
- The initial Projects row leaves Overall_Planned_Progress, Overall_Actual_Progress and Project_Health blank; Summary_Completeness_Status is UNAVAILABLE; summary provenance is limited to the reserved Project_Database_ID.
- Failure-injection coverage confirms that write/read-back failures stop subsequent stages, preserve preceding journal evidence and release the lock. No Drive API, PROJECT open, active-spreadsheet fallback, permission grant or live resource operation is present.

**Boundary:** E2 is not yet closed pending final source/test review and reconciliation of any review findings. The function is not wired to `apiCreateProject`; no live CENTRAL workbook was opened or changed. MDB07-06E3 initializer/verifier, E4 orchestration/recovery and E5 public API/UI integration remain separate gates.


## MDB07-06E2 review hardening — 2026-12-26

Follow-up review strengthened existing-operation handling before the E2 gate is closed:

- Existing Request_Key journal rows must agree on Operation_ID, Request_Fingerprint, Operation_Type, Project_ID and Project_Database_ID.
- Step_Sequence must be positive, unique and contiguous from 1; gaps/duplicates fail closed.
- Idempotent lookup reads the current registry lifecycle and last-operation status rather than assuming REQUESTED.
- Request_Key must be a string in the approved bounded character/length format.
- All fields in each newly appended CENTRAL record and journal entry are compared during read-back, not only identity columns.
- Project ID allocation considers both Projects and Project_Database_Registry.
- Operation_ID and Project_Database_ID collisions are checked against existing CENTRAL evidence.
- A retry after a partial reservation returns the existing operation and last completed step; it does not automatically repeat any write.

Updated source commit: `bb408dec1de2be08aa5bc5d3942b8db9d0f6fc95`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Updated test commit: `96615a613182871cb6b66738616f9b37f2d8421d`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Native Node v22.16.0: E2 **14/14 PASS**; combined E1 + E2 **22/22 PASS**, 0 failures, 0 skipped.

E2 remains In Progress pending final review and formal increment closure. No live CENTRAL data, Drive, PROJECT workbook, deployment, merge or cutover was used.


## MDB07-06E2 target-manifest correction — 2026-12-26

Final contract review found that the initial registry builder had been passed the CENTRAL manifest. The registry must reserve the target PROJECT database contract, not describe the CENTRAL workbook. Corrected the builder to use the accepted PROJECT role manifest:

- `Schema_Family = V9`
- `Schema_Contract_Version = PMS_PROJECT_V2`
- `Schema_Manifest_Hash = 984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`

CENTRAL manifest remains the source for preflighting the four CENTRAL write tables. The registry now records the PROJECT target manifest. The Node harness includes a separate PROJECT V2 manifest fixture and asserts the registry's contract version/hash.

Latest source commit: `73ad9b11566aa4da9fdf0c059ce6dc6d6c9c4743`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Latest test commit: `6b48ad80827392f3e89d51ddf7c9f87e99c91d21`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Re-executed on Node.js v22.16.0: E2 14/14 PASS; combined E1 + E2 22/22 PASS, 0 failed, 0 skipped.

This correction supersedes the earlier E2 note's source/test blob hashes. E2 remains In Progress pending final review. No live CENTRAL workbook or Drive/PROJECT resource was accessed.


## MDB07-06E2 closure — 2026-12-26

**MDB07-06E2 is complete as a source/mock implementation increment.** Final source review and native Node regression evidence are accepted for the bounded CENTRAL reservation/journal primitives.

- E2 source: `SOURCE_CODE/ProjectProvisioningCentral.gs`; current source blob `29e3747e01a371d5cafbc567516478f5e984f9d4`.
- E2 tests: `tests/project_provisioning_central.test.js`; current test blob `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
- E2 native Node: 14 passed, 0 failed, 0 skipped. Combined E1/E2: 22 passed, 0 failed, 0 skipped on Node v22.16.0.
- Registry reservation binds to PROJECT V2 (`PMS_PROJECT_V2`, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51)), while CENTRAL V2 remains the source for central table preflight.
- Source is not integrated into `apiCreateProject`. No live CENTRAL workbook, Drive resource or PROJECT workbook was opened or modified.

**Next active increment: MDB07-06E3 — PROJECT initializer and read-only verifier.** First audit the exact PROJECT V2 manifest, metadata row contract, trusted server-created descriptor boundary, safe blank-template handling, ordered header creation/read-back, and verifier no-repair rule. Keep Drive creation and orchestration in E4, not E3. No live resource creation or deployment.
