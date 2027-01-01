# WP-MDB07 — Project Database Initializer and Verifier Audit

**Increment:** MDB07-06E3  
**Status:** In Progress — contract/source-boundary audit; implementation not started.  
**Date opened:** 2026-12-26  
**Last reviewed:** 2026-12-27  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Authoritative target

The accepted V2 role-manifest supersession governs implementation. Earlier V1/V8/22-tab wording in MDB04 is historical for the target workbook.

- PROJECT V2: V9 / `PMS_PROJECT_V2` / 21 required tabs / 373 ordered headers.
- Manifest SHA-256: `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.
- CENTRAL V2 remains separate: V9 / `PMS_CENTRAL_V2` / 15 tabs / 222 headers.
- Use only `getPmsDatabaseRoleManifest_('PROJECT')` for project structure. Do not clone the full V8 schema.
- Client Presentation tables/components are retired; preserve the Client role and its existing PPCS grants.

## 2. E3 boundary

**In scope:** factory-authentic server provisioning descriptor; safe PROJECT initializer; exact 21-tab/373-header creation; one metadata row; flush/read-back; independent read-only verifier; journal steps 9–11; Node tests and failure injection.

**Out of scope:** Drive file creation/placement/marker reconciliation (E4); public Project Register API/UI integration (E5); registry activation; live Sheets/Drive, Apps Script deployment/runtime, ACL rehearsal, migration, merge or cutover. No repair, tab deletion, row clearing, overwrite, auto-retry or replacement workbook.

## 3. Metadata contract

Exact ordered headers:

`Project_ID, Project_Database_ID, Schema_Family, Schema_Contract_Version, Schema_Manifest_Hash, Initializer_Version, Initialized_At, Initialized_By, Created_At, Created_By`

Exactly one data row:
- Reserved Project_ID and Project_Database_ID from the same Operation_ID.
- `Schema_Family=V9`, `Schema_Contract_Version=PMS_PROJECT_V2`, exact PROJECT V2 hash above.
- Source-controlled initializer version.
- Initialized_At from initializer; Initialized_By from effective server execution identity.
- Created_At and Created_By from central reservation/creator evidence, never browser-supplied.
- Metadata is provenance only; it cannot activate or override CENTRAL registry/journal.

## 4. Descriptor authenticity — MDB03 DR-02 / DR-06

Use a module-private WeakSet/WeakMap and private server-side factory; freeze the issued descriptor. Never serialize Spreadsheet, DriveFile, Folder, database context or authorization handles.

The factory must freshly validate:
- Branded CENTRAL context and authenticated actor context.
- Unique central Project, creator assignment, registry and journal evidence for one Operation_ID / Request_Key / fingerprint.
- Registry identity, Spreadsheet_ID, PROJECT V2 contract/hash, and pre-initialization state.
- Journal steps 1–8 are contiguous and the latest completed step is `DRIVE_FILE_PLACED_AND_MARKED` for the same Spreadsheet_ID.
- Exact Spreadsheet object ID matches the registry binding.
- Trusted Script Properties `PMS_PROJECT_DATABASE_FOLDER_ID` and `PMS_PROJECT_DATABASE_FOLDER_CONFIG_VERSION`.
- Google Sheets Drive MIME type, deterministic operation marker, configured folder membership and effective execution identity.

Reject plain/forged/mutable descriptors, wrong role or IDs, missing/inaccessible folder config, marker mismatch, wrong file type/folder, non-INITIALIZING registry, non-PENDING verification or non-IN_PROGRESS operation. Client input cannot set Spreadsheet_ID, folder, role, manifest/hash, initializer version or deployment identity.

## 5. Safe initializer

1. Assert descriptor authenticity and PROJECT role.
2. Confirm exact Spreadsheet and Drive file identity.
3. Require exactly one default blank sheet; no nonblank data, formulas, unexpected tabs or pre-existing business content.
4. Rename the blank sheet to the first PROJECT V2 tab; create the remaining tabs in exact manifest order. Never delete or overwrite unexpected content.
5. Write exact ordered row-1 headers and freeze row 1 for every tab.
6. Create exactly one metadata row; all business tabs and Project_Event_Outbox remain header-only.
7. Flush and read back the metadata row and all 10 fields. Only then append `PROJECT_METADATA_WRITTEN`.
8. Read back all 21 tab names/order and all 373 header positions plus metadata. Only then append `PROJECT_MANIFEST_INITIALIZED`.
9. Return stage evidence/counts/hash only. Never mark ACTIVE or claim independent verification.

Do not call `createPMSDatabaseTemplateFromSchema_()`, `validatePMSDatabaseSchema_()`, active-spreadsheet helpers, Start Fresh or legacy repair functions.

## 6. Independent read-only verifier

The verifier independently checks the exact file and does not trust the initializer return, marker, local metadata or registry alone:
- Exact Google Sheets ID/type, configured folder, effective identity/access evidence.
- Exactly 21 tabs in canonical order; no extra/missing/duplicate/unexpected tab.
- Exactly 373 ordered headers; no blank/duplicate header; recomputed PROJECT V2 hash matches.
- Exactly one metadata row, all fields match reservation and V2 manifest.
- Business tabs contain no unexpected data/formulas; outbox has zero event rows.
- No CENTRAL-owned or retired presentation tabs.
- Fresh CENTRAL registry/journal evidence still binds the same Operation_ID and Spreadsheet_ID.

Verifier is read-only: no setValues, insert/delete sheet, clear, metadata rewrite, permission grant, journal/registry mutation or activation. Mismatch is FAILED/UNKNOWN; preserve the same file and stop.

## 7. Journal sequence and uncertainty

E2 ends at step 5 `REGISTRY_RESERVED`. E4 owns steps 6–8 (Drive create/identify/place/marker). E3 owns:
9. `PROJECT_MANIFEST_INITIALIZATION_STARTED`
10. `PROJECT_METADATA_WRITTEN`
11. `PROJECT_MANIFEST_INITIALIZED`

All entries are append-only and bound to the same Request_Key, fingerprint, Operation_ID, Project_ID, Project_Database_ID and Spreadsheet_ID. If a write/read-back is uncertain, preserve the same workbook and reconcile; never create a replacement or blindly repeat a possibly completed write.

## 8. Minimum Node test plan

- Descriptor factory rejects plain/forged/mutable objects, wrong role, IDs, manifest and Spreadsheet handle.
- Folder config, Drive MIME, folder membership, marker and effective-identity failures.
- Blank default sheet accepted; nonblank/extra/unexpected tabs/data/formulas rejected without destructive changes.
- Exact 21 tabs / 373 headers; no central/presentation tabs; all headers frozen.
- Exactly one metadata row with V9/PMS_PROJECT_V2/hash/version/actor and initializer identity.
- Metadata/header/flush/read-back failure injection; duplicate metadata; unexpected business rows; wrong header/order/hash.
- Journal steps 9–11 appended only after their respective read-back predicates.
- Verifier is read-only and performs no repair/activation.
- Repeated initializer call cannot duplicate metadata or rewrite existing content.
- Failure paths preserve Spreadsheet_ID and release locks; no Drive create in E3.

Node mock evidence must remain separate from Apps Script runtime, browser, live Sheets/Drive and ACL acceptance. MDB08 remains the non-production runtime/access rehearsal gate.

## 9. E3 exit gates

Close only after source review against MDB03 DR-02/DR-06 and MDB04 V2 contracts, native Node/failure-injection pass, exact-head source/test review, and synchronized status/handoff/roadmap. E4 and E5 remain separate.

**Historical disposition at initial audit:** contract/source-boundary audit only. This was superseded by the implementation recorded in Section 11; E3 remains In Progress pending exact-head integration evidence. No live resource operation.


## 10. Cross-source contract reconciliation — 2026-12-27

**Review disposition at the 2026-12-27 audit checkpoint:** E3 contract/source-boundary audit reviewed; implementation had not yet started at that point. Section 11 records the later implementation.

The active `SOURCE_CODE/MultiDatabaseManifest.gs` confirms the accepted PROJECT V2 role manifest is generated from the V8 source header definitions plus the explicit role-owned infrastructure tabs. Its active target constants are 21 tabs, 373 headers and hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. `SOURCE_CODE/MultiDatabaseContext.gs` already supplies typed CENTRAL contexts and the existing project-context constructor; E3 must not weaken or bypass those boundaries. `SOURCE_CODE/MultiDatabaseAuthorization.gs` provides the branded authenticated-user assertion and CENTRAL table reader used for fresh operation evidence.

The accepted MDB04 state-machine evidence confirms the Drive marker naming convention `PMS-VRY-PROJECT-DB__<Project_ID>__<Project_Database_ID>__<Operation_ID>`, the description marker's identity/schema fields, and the journal step 8 name `DRIVE_FILE_PLACED_AND_MARKED`. E3 may validate this existing resource evidence but must not create/move/reconcile Drive files; those side effects remain E4. The exact folder properties remain `PMS_PROJECT_DATABASE_FOLDER_ID` and `PMS_PROJECT_DATABASE_FOLDER_CONFIG_VERSION`.

The active MDB07-06E2 source is deliberately limited to CENTRAL reservation/journal steps 1–5 and does not open a PROJECT workbook. E3 must append steps 9–11 with the same operation/request/fingerprint/project/database/spreadsheet identity, preserving steps 6–8 and all prior entries. It must not call the older V8 full-template builder, legacy schema repair, Start Fresh, or active-spreadsheet helpers.

**Repository evidence check:** no E3 initializer source module or E3 Node test file exists on this branch at this checkpoint. This review does not claim implementation, test execution or E3 completion. A repository checkout attempt on 2026-12-27 failed because the execution environment could not resolve `github.com`; no new Node test was run. The existing E1/E2 native Node evidence remains unchanged.

**Next implementation controls:**
1. Add one dedicated E3 provisioning module and one focused Node test file; do not modify generic database readers or the accepted role manifest.
2. Make the descriptor factory non-client-callable by the API allowlist and authenticate it with the existing branded CENTRAL/user contexts plus fresh unique central records and contiguous journal steps 1–8.
3. Verify the exact Spreadsheet ID, Google Sheets MIME type, configured folder membership, deterministic name and description marker before minting the descriptor.
4. Initialize only the exact single blank default sheet; fail closed on any content, formula, protection, hidden state or unexpected sheet. Never clear/delete/overwrite.
5. Write the 21 PROJECT V2 tabs in manifest order, exact headers and frozen row 1; write exactly one 10-field metadata row and no business/outbox rows.
6. Append steps 9–11 only after their respective read-back predicates; use a fresh independent read-only verifier that cannot repair or activate.
7. Run native Node tests including descriptor forgery, identity mismatch, unsafe blank template, write/read-back failure, journal ordering, verifier no-write and repeated-call safety. Record exact source/test blobs and tested commit before E3 closure.

No live Sheets/Drive/Script Properties access, resource creation, migration, deployment, merge or cutover occurred in this audit.


## 11. E3 source/mock implementation — 2026-12-27

**Implementation artifacts added:**
- `SOURCE_CODE/ProjectProvisioningProject.gs` — committed blob `c4c3e0fea663a1f83feed8a1e237be400811476a` (private E3 descriptor factory, initializer, verifier and journal helpers).
- `tests/project_provisioning_project.test.js` — committed blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c` (focused native Node harness).

**Implementation controls:**
1. The descriptor factory is underscore-private and accepts no client-supplied resource handles. It requires branded CENTRAL/auth contexts, Projects.create authority (unless trusted admin), fresh unique Project/creator assignment/registry evidence, exactly completed journal steps 1–8 with consistent identity, and a PROJECT V2 manifest match.
2. Drive evidence is read-only: exact registry Spreadsheet_ID, Google Sheets MIME type, deterministic operation-specific file name, configured folder membership, JSON description marker and a non-empty effective execution identity. The verifier re-reads this evidence and CENTRAL state.
3. Required Drive description marker contract for E4 is JSON with these exact fields: `markerVersion: 1`, `Project_ID`, `Project_Database_ID`, `Operation_ID`, `Schema_Family: "V9"`, `Schema_Contract_Version: "PMS_PROJECT_V2"`, `Schema_Manifest_Hash: "984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51"`. This is reconciliation evidence only, never authority.
4. Initializer accepts only one visible, unprotected, formula-free, empty default `Sheet1`; it never clears/deletes/repairs/replaces. It writes exact tabs/headers from `getPmsDatabaseRoleManifest_('PROJECT')`, freezes row 1, writes exactly one metadata row and flushes/read-backs before journal steps 10/11.
5. Verifier is read-only, rechecks central/Drive identity and verifies tabs/order/headers/frozen rows/metadata cardinality and bindings, header-only business tabs and empty outbox. Additional failure injection confirms header-write, flush and metadata read-back failures stop at step 9 without appending steps 10/11 or blindly retrying. It cannot repair, append journal, or activate.
6. E3 journal appends use the E2 short CENTRAL script lock only around each append/read-back. No global lock is held while creating/writing project tabs. The initializer fails closed after step 9 exists; concurrent/repeated calls cannot proceed to a second initialization attempt through the same sequence guard.

**Test evidence:** Node.js v22.16.0, `node --test tests/project_provisioning_project.test.js`: **13 passed, 0 failed, 0 skipped** in the local working environment. The harness uses mocked Apps Script/Drive/CENTRAL services and a synthetic 21-tab/373-header manifest fixture. It covers descriptor authenticity, initialization shape, nonblank refusal, folder/MIME/marker rejection, stale registry refusal, repeated-call blocking, metadata mismatch detection, verifier no-write behavior, header-write failure, flush failure and metadata read-back failure. It does not yet load the real `MultiDatabaseManifest.gs` source or run the full E1/E2 regression suite. The exact repository checkout remained blocked by DNS resolution for github.com; therefore the committed exact-head source/test blobs still require integrated checkout and rerun before E3 closure.

**Current disposition:** E3 implementation is present but remains In Progress. It is not wired into `apiCreateProject`; E4 Drive create/place/reconciliation and E5 public API/UI/reload integration remain separate. No live Sheets/Drive/Script Properties, resource creation, migration, deployment, merge or cutover occurred.

**Next gates:** exact-head checkout and blob comparison; real manifest/context integration tests; write/flush/read-back failure injection; API allowlist and source-push workflow review; then E3 source/test exit audit. Do not begin E4 orchestration until these E3 gates are accepted.


## API/push-boundary review — 2026-12-27

Reviewed `SOURCE_CODE/Security.gs` after adding E3. None of the E3 factory/initializer/verifier functions are added to `PMS_API_ALLOWLIST_`; all E3 entry points remain underscore-private. `SOURCE_CODE/README.md` confirms the Apps Script push workflow copies all `.gs` and `.html` source files, so the new module is included in the source transfer set. No endpoint was added or wired to `apiCreateProject`. GitHub returned no push workflow runs for the latest documentation checkpoint. This is a static allowlist/source-push review only; no deployment or runtime test occurred.


**Exact-blob test limitation:** The 13/13 Node result was produced from the local working-copy source/test files. A subsequent Git blob-hash comparison showed those local files are not byte-identical to the latest committed GitHub blobs (`SOURCE_CODE/ProjectProvisioningProject.gs` blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The committed GitHub source and test contents were fetched and syntax-parsed successfully, but the exact committed bytes have **not** been run under Node. Do not treat 13/13 as exact-commit test evidence. Exact-blob checkout/reconciliation and rerun are mandatory before E3 closure; the environment still cannot resolve github.com.


## 12. Exact-source review — 2027-01-01

**Review scope:** committed E3 source and test blobs on `pms-multidb/project-isolated-databases`; PROJECT V2 manifest; descriptor factory/assertion; initializer; journal append/read-back; independent verifier; existing E3 mock test coverage.

**Confirmed committed artifacts**
- `SOURCE_CODE/ProjectProvisioningProject.gs` blob: `c4c3e0fea663a1f83feed8a1e237be400811476a`.
- `tests/project_provisioning_project.test.js` blob: `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`.
- `SOURCE_CODE/MultiDatabaseManifest.gs` blob: `38f24ff2603ca7b8c0c6a40ce4677583181784b5`.
- E3 remains private and is not integrated into `apiCreateProject`; E4 Drive orchestration and E5 API/UI integration remain separate.

**Review finding E3-RV-01 — journal append read-back is incomplete (OPEN).** `appendPmsProjectProvisioningProjectJournalStep_` flushes and reads the new journal row, but validates only `Step_Name`, `Spreadsheet_ID`, and `Step_Sequence`. It does not compare the complete appended record, including `Journal_Entry_ID`, `Operation_ID`, `Request_Key`, `Request_Fingerprint`, `Operation_Type`, `Project_ID`, `Project_Database_ID`, `Step_Status`, actor identity, and timestamps/result fields. This is weaker than the accepted E2 full-record read-back invariant. A row with matching three checked fields but corrupted or mismatched remaining identity fields could be accepted.

**Review finding E3-RV-02 — descriptor journal revalidation is incomplete (OPEN).** `assertPmsProjectProvisioningProjectDescriptor_` verifies sequence, step name, completed status and Spreadsheet_ID for steps 7 onward, but does not revalidate the complete operation/request/project/database/actor identity tuple across every journal step, nor does it recheck `Last_Operation_ID` against the descriptor operation. The factory validates more fields for steps 1–8, but the later assertion must preserve those identity guarantees after descriptor creation and through steps 9–11.

**Required bounded correction:** strengthen E3 journal append read-back to compare every manifest-owned journal field against the intended record; strengthen descriptor revalidation to require the full immutable operation identity tuple and operation type across every step, contiguous unique sequences 1–11 as applicable, and registry `Last_Operation_ID` / `Provisioning_Operation_ID` agreement. Add failure-injection tests for corrupted read-back fields and post-factory journal/registry identity mutation. Keep failure behavior fail-closed; do not retry or overwrite uncertain rows.

**Test evidence limitation:** the recorded 13/13 E3 Node result came from a local mock harness using a synthetic PROJECT manifest. The committed source/test blobs have not been rerun byte-for-byte under native Node, and the test harness does not yet load the real role-manifest/context/authorization/E1/E2 modules as one integrated suite. A fresh checkout attempt on 2027-01-01 failed because the execution environment could not resolve `github.com`. No new Node test result is claimed.

**Disposition:** E3 remains In Progress. Do not close E3 or start E4/E5 on the strength of the earlier 13/13 result. Next action is the bounded E3 journal-integrity hardening and corresponding tests, followed by exact-blob native Node execution and integrated real-manifest regression. No live Sheets/Drive, production data, migration, deployment, merge or cutover occurred.


## 13. E3 journal-integrity hardening — 2027-01-01

**Source correction:** `SOURCE_CODE/ProjectProvisioningProject.gs` now compares every header-owned field in the appended CENTRAL journal row against the intended record after flush/read-back. Descriptor revalidation checks the full immutable operation identity tuple (Operation_ID, Request_Key, Request_Fingerprint, Operation_Type, Project_ID, Project_Database_ID, Actor_User_ID and Actor_Email) on every present step, checks Spreadsheet_ID binding for Drive/E3 steps, rejects duplicate/noncontiguous sequences, and requires registry `Last_Operation_ID` to agree with `Provisioning_Operation_ID` and the descriptor operation.

- Source commit: `b21a862eb6b1c2d0f96baba32da18c7a391296b5`; blob: `0ca3cae258958c8e518351382bfb7246e24ad612`.
- Test commit: `fd223af8055318d3c5ee8b7e00d73d433d5cb3d1`; blob: `28064bd620af2cd3ea8463d8e770d1893f0314ad`.
- Four targeted cases added: corrupted Request_Fingerprint read-back; post-factory Actor_User_ID mutation; registry Last_Operation_ID drift; identity mutation in a newly appended E3 step.
- Exact-blob native Node execution has NOT been run. GitHub Actions returned no push workflow runs for the test commit. The harness still uses a synthetic PROJECT manifest and does not load real manifest/context/authorization/E1/E2 modules together.

**Disposition:** E3 remains In Progress. Source corrections and tests are authored, but execution and integrated evidence gates remain open. No live Sheets/Drive, migration, deployment, merge or cutover occurred.
