# WP-MDB04 — Decision and Risk Register

**Status:** Design in progress — recommendations recorded; final package acceptance pending  
**Authority:** Accepted WP-MDB02/WP-MDB03 decisions  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Selected technical decisions

| ID | Decision | Selected design | Status |
|---|---|---|---|
| MDB04-DR01 | Central readiness | Resolve CENTRAL only through accepted `PMS_CENTRAL_SPREADSHEET_ID`; require the role manifest, Projects, Project_Assignments, registry and journal to be present and verified before reservation. Save Project never creates or repairs CENTRAL. | Selected |
| MDB04-DR02 | Project Drive folder | Require trusted Script Property `PMS_PROJECT_DATABASE_FOLDER_ID` plus `PMS_PROJECT_DATABASE_FOLDER_CONFIG_VERSION`. Missing/inaccessible folder blocks before reservation/Drive creation. No root-folder fallback. | Selected design; runtime proof pending |
| MDB04-DR03 | Effective identity | Create/move files using the effective deployment identity. Verify effective identity, folder placement and access boundary before activation. Do not grant Drive access based on Project_Assignments. | Selected design; runtime proof pending |
| MDB04-DR04 | Request idempotency | Browser-generated stable Request_Key; server canonical payload SHA-256 Request_Fingerprint; unique Operation_Type + Request_Key; same key/same payload returns same operation; changed payload rejects. | Selected |
| MDB04-DR05 | ID reservation | Under central ScriptLock reserve Project_ID using the central Projects namespace, plus server-generated Project_Database_ID and Operation_ID. Keep lock limited to central reservation/read-back. | Selected |
| MDB04-DR06 | Drive create uncertainty | Operation-specific unique file name/marker. Lost acknowledgement becomes UNKNOWN; reconcile same resource before retry; never blind create or auto-delete. At most one ACTIVE binding, not an exactly-once Drive API claim. | Selected |
| MDB04-DR07 | Initializer | New explicit PROJECT-role initializer; exact 22 tabs / 386 headers; all required; one metadata row; header-only outbox and business tables. | Selected design |
| MDB04-DR08 | Manifest version/hash | V8 family; `PMS_CENTRAL_V1` and `PMS_PROJECT_V1`; SHA-256 over canonical UTF-8 JSON with fixed role/tab/header order and requiredness. Structural hashes are recorded in the manifest specification; semantic rule changes require a contract-version bump. | Selected; independent implementation reproduction required |
| MDB04-DR09 | Activation | Effective ACTIVE requires registry ACTIVE + VERIFIED + exact binding/manifest + Last_Operation_Status SUCCEEDED + terminal successful journal outcome + fresh read-back. | Selected; sequence cross-review pending |
| MDB04-DR10 | Failure recovery | Preserve partial resources; FAILED for known failure, UNKNOWN for uncertain side effect; same operation retry only after evidence; no auto cleanup, repair or deletion. | Selected |
| MDB04-DR11 | Existing project edit | Metadata edit never provisions, replaces or rebinds a project DB. Existing data migration remains WP-MDB05. | Selected |
| MDB04-DR12 | Legacy initializer isolation | Do not reuse full-schema template builder or active-workbook validator; do not alter TEMPLATE_READY or legacy V8 source in MDB04. | Selected |

## 2. Role contract totals

| Role | Source V8 subset | Extensions | Target |
|---|---|---|---|
| CENTRAL | 12 tabs / 146 headers | Projects +5; Audit_Logs +7; central PMO_Snapshots +4; 4 new tabs / 74 headers | 16 tabs / 236 headers |
| PROJECT | 20 tabs / 349 headers | Project_Database_Metadata 10; Project_Event_Outbox 27 | 22 tabs / 386 headers |

The exact PROJECT manifest is in `WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`. CENTRAL is a readiness contract only in this WP.

## 3. Risk register

| ID | Risk | Impact | Control / evidence required | Owner WP |
|---|---|---|---|---|
| R04-01 | Drive create succeeds but response is lost | Duplicate files or duplicate project DB | UNKNOWN state, unique operation marker, exact Drive reconciliation, no blind retry | MDB04/MDB07/MDB08 |
| R04-02 | Drive folder inaccessible or ACL too broad | Provisioning failure or project data exposure | Trusted folder config, effective identity and ACL verification, fail closed | MDB04/MDB08 |
| R04-03 | Partial central reservation | Project, assignment, registry and journal disagree | Write-ahead journal, short central lock, per-step read-back and same Operation_ID reconciliation | MDB04/MDB07 |
| R04-04 | Partial project schema initialization | Non-active incomplete workbook | Exact role manifest, independent verifier, preserve/quarantine partial file | MDB04/MDB07 |
| R04-05 | Legacy full V8 template/validator reused | Central identity/control tables copied into project DB or missing optional tabs accepted | New role-aware initializer/verifier with explicit PROJECT descriptor | MDB04/MDB07 |
| R04-06 | Stale V7/462 tests treated as target | Wrong schema family or misleading test result | V8-only target, reconcile stale expectations under MDB07, preserve historical restore cases only | MDB04/MDB07 |
| R04-07 | Registry marked ACTIVE before terminal journal evidence | Unauthorized or unverified project selection | Exact activation predicate and fresh registry/journal read-back | MDB04/MDB07 |
| R04-08 | Request key reused with altered payload | Wrong project data bound to an existing operation | Canonical Request_Fingerprint mismatch rejection | MDB04/MDB07 |
| R04-09 | ScriptLock held across Drive/Sheets work | Global serialization, quota/latency and deadlock risk | Lock only central reservation; release before external/slow calls | MDB04/MDB07 |
| R04-10 | Automatic cleanup deletes evidence | Irrecoverable partial state / false rollback | No automatic delete/clear/repair; controlled owner disposition | MDB04/MDB08 |

## 4. Assumptions and unresolved evidence

1. The designated Drive folder is controlled by the deployment owner and has a known restricted custodian boundary. Actual folder ID and ACL are runtime configuration, not committed to source.
2. Effective execution identity is the intended deployment owner. Apps Script runtime must prove this and file ownership/move behavior.
3. The current CENTRAL workbook will be separately initialized and verified against its 16/236 contract before any project Save Project operation is enabled.
4. Project ID generation will retain the application's accepted Project_ID format but will execute against CENTRAL under lock; no active-workbook ID generator is permitted.
5. The V8 source arrays remain the header source. Structural canonical hashes are recorded; the semantic key/reference rules are documented and require final cross-review. MDB07 must independently reproduce hashes in code/tests.
6. No project business/reference rows are required at provisioning beyond the single Project_Database_Metadata row. If a real source consumer proves a required seed row, document and approve it before freezing the manifest.
7. Apps Script and Drive APIs do not provide a distributed transaction or exactly-once create guarantee. Recovery is reconciliation, not rollback fiction.

## 5. Owner review items at package exit

The owner is not asked to allocate individual tabs or headers again. At final MDB04 review, present the complete design, exact role manifest/hash evidence, state/recovery diagrams, risk disposition and verification limits. Any genuinely unavoidable change to accepted MDB02/MDB03 contracts must be explained and approved before changing them.

No owner acceptance is implied by this in-progress register.


## 6. Manifest hash evidence update — 2026-12-25

The canonical manifest specification now records:
- CENTRAL `PMS_CENTRAL_V1`: `3563d8778e309495439cb1a9a3b8e6657b7e036270708623a6ab83dc1a10c6d8`
- PROJECT `PMS_PROJECT_V1`: `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6`

Source header baseline: `SOURCE_CODE/DatabaseSchema.gs`, blob SHA `a754afc5e355cfe349435f63f6d9601c57669826`. Hash payload is canonical JSON containing V8 schema family, role, contract version and ordered tab/header/requiredness records. The SHA-256 implementation was checked against the standard `abc` vector. See `WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md` for exact method and tab contracts.

The V8 primary-key map was also re-fetched from `SOURCE_CODE/DatabaseIntegrityVerification.gs`; the manifest specification now records role-specific primary keys, uniqueness constraints and project-local reference/scope rules. MDB04-DR08 is selected at design level; MDB07 must independently reproduce the hashes from implementation constants and regression tests. Runtime workbook verification remains Not Tested.


## 7. Cross-review checkpoint — 2026-12-25

The V8 role-allocation arithmetic, source primary-key mapping, project-local reference boundaries and MDB03 activation gate were cross-reviewed and recorded in `WP-MDB04_SCOPE_AND_EXIT_AUDIT.md` Section 11. No source-key mismatch or role-allocation discrepancy was identified. The one initializer/journal ordering inconsistency was corrected in the state-machine, role-manifest and failure/recovery specifications.

The selected decisions MDB04-DR01–DR12 remain design recommendations/selected baseline as already recorded; this checkpoint does not constitute owner acceptance of WP-MDB04. Effective deployment identity, Drive folder placement, inherited ACL and custodian visibility remain runtime assumptions for MDB08, not design-level proof.

WP-MDB04 remains In Progress — Design Only. No implementation, tests, live operations or production actions are authorized by this checkpoint.


### R04-11 — Browser disconnect hides an uncertain provisioning operation

| Risk | Impact | Control / evidence required | Owner WP |
|---|---|---|---|
| Browser reload loses the only client-held Request_Key/Operation_ID and the user submits again | Duplicate central Project or project workbook; uncertain operation is obscured | Project Register must perform a read-only CENTRAL status lookup by authenticated actor and visible Project_ID/Operation_ID; surface partial reservations from journal even if registry is incomplete; retries reuse original key/fingerprint/Operation_ID; status reads never create or repair | MDB04/MDB07 |

The status lookup is part of the Save Project workflow, not an additional business feature. It does not expose Spreadsheet_ID or permit a client-selected database target.

## 8. Owner acceptance and closure — 2026-12-25

The owner formally accepted WP-MDB04 as **Complete — Design Complete** and directed closure. The decision satisfies exit criterion MDB04-10. WP-MDB04 is Closed / Accepted. This accepts the design baseline and its documented residual risks; it is not authorization to implement, run tests, create or modify live Sheets/Drive resources, migrate data, merge, deploy, cut over or use in production. Runtime Drive identity/ACL and browser behavior remain Not Tested.

The next permitted package under the roadmap is WP-MDB05 Existing Data Migration Design (design-only). Actual migration/rehearsal execution remains separately gated and is not authorized.
