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

**Current disposition:** E3 contract/source audit only. No E3 source implementation or live resource operation.


## 10. Cross-source contract reconciliation — 2026-12-27

**Review disposition:** E3 contract/source-boundary audit reviewed; implementation remains not started.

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
