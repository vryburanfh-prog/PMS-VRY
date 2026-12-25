# PMS-VRY Multi-Database Modernization — Next Session Continuation

Continue the current multi-database architecture workstream from the repository's current branch and authoritative WP-MDB04 design records.

## Repository and branch
- Repository: `vryburanfh-prog/PMS-VRY`
- Active branch: `pms-multidb/project-isolated-databases`
- Do all work on this branch only.
- `pms-modernization/workspace-actions-and-compact-forms` is read-only reference only.
- Verify branch and HEAD before every work session.

## Authoritative package status
- WP-MDB01 — Current-State Database Dependency Audit: Closed / Accepted.
- WP-MDB02 — Target Architecture & Data Ownership Design: Closed / Accepted.
- WP-MDB03 — Database Context / Access Layer Design: Closed / Accepted by explicit owner decision on 2026-12-25. Gates 1–10 PASS. DR-01–DR-07 and DR-08 Option A accepted.
- WP-MDB04 — Provisioning & Initialization Design: In Progress — Design Only.
- WP-MDB05 — Existing Data Migration Design: Not Started.
- WP-MDB06 — Portfolio Aggregation & Security Design: Not Started.
- WP-MDB07 — Controlled Implementation & Regression: Not Started.
- WP-MDB08 — Runtime, Migration & Final Acceptance: Not Started.
- PG-01 — Integrated Live Validation & Operational Acceptance: mandatory final programme gate after all eight WPs; not started.

## Mandatory first reading
Read these documents before continuing:
1. `DOCUMENTATION/MULTI_DATABASE_ARCHITECTURE_CHARTER.md`
2. `DOCUMENTATION/MULTI_DATABASE_ROADMAP.md`
3. `DOCUMENTATION/MULTI_DATABASE_DEVELOPMENT_STATUS.md`
4. `DOCUMENTATION/MULTI_DATABASE_SESSION_HANDOFF.md`
5. `DOCUMENTATION/WP-MDB04_SCOPE_AND_EXIT_AUDIT.md`
6. `DOCUMENTATION/WP-MDB04_PROVISIONING_STATE_MACHINE.md`
7. `DOCUMENTATION/WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`
8. `DOCUMENTATION/WP-MDB04_FAILURE_RECOVERY_AND_TEST_MATRIX.md`
9. `DOCUMENTATION/WP-MDB04_DECISION_AND_RISK_REGISTER.md`
10. Accepted predecessor ADR: `DOCUMENTATION/WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md` Sections 17–20.
11. Accepted predecessor design: `DOCUMENTATION/WP-MDB03_SCOPE_AND_EXIT_AUDIT.md` Sections 75–79 and its endpoint/storage matrix and findings register.
12. `DOCUMENTATION/MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`
13. `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md` for final programme gate boundaries.

## Current WP-MDB04 objective
Design a safe, idempotent, auditable and recoverable new-project workflow:
**Project Register → Save Project → central reservation → one dedicated project workbook → exact PROJECT-role initialization → independent verification → central registry/journal activation.**

Do not confuse this with existing-project migration (MDB05) or implementation (MDB07).

## Binding architecture decisions
- One permanent CENTRAL control-plane workbook and one Web App/codebase.
- Each newly saved project gets one dedicated PROJECT workbook; Save Project never creates a new CENTRAL workbook.
- V8 is the only target schema family. Source baseline is 30 tabs / 469 ordered headers.
- CENTRAL target is 16 tabs / 236 headers; PROJECT target is 22 tabs / 386 headers.
- The PROJECT manifest includes 20 V8-owned tabs plus Project_Database_Metadata (10 headers) and Project_Event_Outbox (27 headers). All 22 are required for a new project, even if legacy V8 marks some ancillary tabs optional.
- No central identity/auth/session/role/assignment/registry/journal/settings/audit/digest/publication tables in a PROJECT workbook.
- Project_Database_Metadata has exactly one binding/provenance row; Project_Event_Outbox and all business tabs start header-only.
- Roles and Import_Export_History remain excluded from active CENTRAL; preserve legacy source tabs unchanged in original/verified backup.
- Escalations and PMO_Snapshots have separate role-owned instances; no duplicated business records.
- Trusted central ID: `PMS_CENTRAL_SPREADSHEET_ID`; no active-spreadsheet fallback.
- Project folder must be trusted server configuration: `PMS_PROJECT_DATABASE_FOLDER_ID` plus config version; no client folder or Spreadsheet_ID.
- Contexts and lifecycle descriptors are private server-created and factory-authentic.
- Request_Key is stable across duplicate submits/retries; server computes canonical Request_Fingerprint; same key/same payload returns same Operation_ID; same key/different payload rejects.
- Project_ID is allocated in CENTRAL under short ScriptLock; Project_Database_ID and Operation_ID are server-generated.
- Drive create is not assumed exactly-once. Lost acknowledgement means UNKNOWN; reconcile the same operation marker before retry. No blind create, arbitrary candidate choice, auto-delete or false rollback claim.
- Effective ACTIVE requires exact file/Project_ID/Project_Database_ID binding, role manifest/hash, local metadata, folder/access checks, central registry ACTIVE/VERIFIED, Last_Operation_Status SUCCEEDED, terminal successful journal and fresh read-back.
- Project_Status is business status; provisioning state is registry/journal-derived.
- Existing project metadata edits never provision or rebind a workbook.
- Existing project migration is WP-MDB05; aggregation/security design WP-MDB06; source/mock implementation WP-MDB07; non-production runtime WP-MDB08; PG-01 remains mandatory.
- User authorizes technical schema allocation autonomously; do not ask for individual tab/header approval.
- Zero-cost only. No paid services, billing changes, merge, deployment, production mutation, migration or cutover without separate explicit approval.

## Current design evidence and open work
Source review confirms:
- `SOURCE_CODE/DatabaseSchema.gs` declares V8 / 30 tabs / 469 headers.
- `createPMSDatabaseTemplateFromSchema_()` creates the full 30-tab V8 schema and is not a project initializer.
- `validatePMSDatabaseSchema_()` validates the legacy full-workbook schema and defaults to active workbook when no argument is supplied; not a role-aware verifier.
- `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` remains false and must not be bypassed.
- `apiCreateProjectLocked_()` currently writes Project, creator assignment and audit sequentially; it does not provision a project database.
- Existing `database_schema.test.js` and `database_import_preflight.test.js` contain stale V7/462 target expectations against V8/469 source. Preserve valid historical restore compatibility coverage; V7 is not a target.
- Tests have been inspected, not run.

Open MDB04 items:
1. Cross-review the frozen CENTRAL/PROJECT manifest order and structural SHA-256 values against V8 source and accepted MDB02 allocation. CENTRAL: `3563d8778e309495439cb1a9a3b8e6657b7e036270708623a6ab83dc1a10c6d8`; PROJECT: `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6`. MDB07 must independently reproduce both values in code/tests.
2. Cross-review primary-key, uniqueness, Project_ID/Assigned_Project_ID and local/central reference rules; confirm any unresolved source semantics before package exit.
3. Validate the final registry/journal activation write order and all recovery transitions against MDB03 DR-01–DR-07.
4. Review Drive folder ownership, effective deployment identity and ACL verification. Keep actual Drive behavior Not Tested until MDB08 non-production runtime rehearsal.
5. Complete initializer/verifier contract, per-step failure injection and reconciliation cases.
6. Complete the WP-MDB04 exit audit and present the full design for explicit owner acceptance.

## Work-package execution controls
- Design-only: inspect source/tests and author documentation, but do not modify application source, tests, schema or live data.
- Do not execute test suites in MDB04.
- Do not create spreadsheets or touch Drive/Script Properties/triggers/email/deployments.
- Do not invoke backup, restore, repair, Start Fresh, migration or any destructive lifecycle endpoint.
- Do not claim static review or mock specifications prove Apps Script runtime/Drive ACL behavior.
- Preserve IDs, audit lineage and data. No automatic deletion of partial/orphan workbooks.
- Keep the package finite and bounded; do not add unrelated features.
- Update the seven programme tracking documents and WP-MDB04 scope/decision evidence after meaningful progress.
- Before package closure, complete the mandatory exit audit using the template and obtain explicit owner acceptance.

## Next permitted action
Continue MDB04 design review from the exact current repository HEAD. Structural manifests and hashes are recorded; focus next on semantic key/reference cross-review, initializer/verifier completeness, Drive ACL evidence boundaries and failure-injection coverage. Do not ask the user to repeat accepted decisions or allocate individual tabs. Do not begin implementation or live operations.



## 2026-12-25 cross-review continuation addendum

The latest design cross-review is recorded in `WP-MDB04_SCOPE_AND_EXIT_AUDIT.md` Section 11 and `MULTI_DATABASE_DEVELOPMENT_STATUS.md` Section 89. It verified the V8 role-allocation arithmetic, source primary-key alignment, project-local reference boundaries and compatibility of the effective ACTIVE gate with accepted MDB03 DR-01–DR-07. It also corrected the initializer/journal order: `PROJECT_METADATA_WRITTEN` follows metadata flush/read-back and precedes `PROJECT_MANIFEST_INITIALIZED` after full 22-tab/header/metadata read-back.

**Next permitted MDB04 design-only work:**
1. Complete a detailed read-only initializer/verifier contract review, including exact read-back evidence and handling of unexpected blank/default sheets, formulas, hidden/protected sheets and duplicate/extra tabs.
2. Map every failure-injection point to the 17-step journal sequence, state transition, retry rule and evidence source; ensure no failure can cause a blind Drive create or destructive cleanup.
3. Close the Drive ACL/effective-identity evidence boundary: specify what static design can establish versus what only MDB08 non-production runtime rehearsal can prove.
4. Complete the WP-MDB04 exit audit and present it for explicit owner acceptance.

Do not edit source/tests or execute tests in MDB04. Do not create spreadsheets or change Drive permissions, Script Properties, triggers, email, deployments, production data, migration, merge, cutover or production state. Keep MDB05–MDB08 and PG-01 gated until their own authorization.



## 2026-12-25 initializer/verifier continuation addendum

The MDB04 design now includes a cross-component sequence diagram, central/project write-order map, explicit blank-workbook precondition, independent read-only verifier and 17-step failure-injection coverage map. The corrected event order is metadata write/flush/read-back → PROJECT_METADATA_WRITTEN → complete manifest/metadata read-back → PROJECT_MANIFEST_INITIALIZED.

**Next action:** perform the final cross-artifact consistency pass across the five WP-MDB04 documents. Confirm every state transition, journal step, verifier predicate, failure-injection case and recovery action agrees; remove any duplicate or contradictory wording. Explicitly distinguish what source/document review can establish from what only MDB08 runtime rehearsal can prove. Then prepare the final WP-MDB04 exit audit for owner review.

No implementation, source/test edits or test execution in MDB04. No live Sheets/Drive, permissions, Script Properties, triggers, email, migration, merge, deployment, cutover or production operations.


## 2026-12-25 status-recovery continuation addendum

MDB04 now explicitly covers browser disconnect/reload: Project Register must perform a read-only CENTRAL status lookup from registry + journal, including partial reservations when registry state is incomplete. It must return only safe status data, never expose Spreadsheet_ID/Drive markers, and never open PROJECT or trigger a retry. Retries reuse the original Request_Key/fingerprint/Operation_ID. See WP-MDB04 state machine Section 5.3 and failure/recovery matrix Section 10.

Next, finish the final consistency review across all five MDB04 artifacts and verify the owner-approved reload/status behavior, 17-step journal map, initializer/verifier contract, and MDB03 activation/ACL boundary before preparing the exit audit.

## 2026-12-25 API-map and exit-review addendum

The existing API entry-point map is explicit: `apiCreateProject(payload)` for Save Project; `apiGetProjectRegisterData(filters)` for CENTRAL-only status/read-model recovery; `apiUpdateProject(...)` for metadata-only edits. No new public API is required. The initial PROJECT data policy is one metadata row only; no required business/reference seed row is evidenced.

MDB04-01 through MDB04-09 pass at design/specification level. MDB04-10 remains pending explicit owner acceptance. Before presenting the exit audit, perform one final consistency pass on the five MDB04 documents, confirm all source/ADR/role-manifest totals and ensure all runtime/ACL assertions remain clearly Not Tested.



## 2026-12-25 Project Register read-model qualification

The existing `apiGetProjectRegisterData(filters)` is CENTRAL-first, then may read a PROJECT database only for ACTIVE/currently verified projects after the MDB03 permission/registry gate to preserve the existing WBS progress projection. Pending/failed/unknown provisioning status remains CENTRAL-only and must not open that project workbook. Keep this distinction in the final MDB04 consistency review and MDB07 endpoint contract.


## 2026-12-25 partial-reservation status check

The final MDB04 consistency pass must confirm that the Project Register returns an actor-scoped pending-operation collection from CENTRAL, so a creator can see a journaled operation even if the Projects row, creator assignment or registry row is incomplete. This status path must not open the non-active PROJECT workbook or expose Spreadsheet_ID/Drive markers.


## 2026-12-25 exit-audit handoff

The WP-MDB04 formal exit audit is prepared at `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. MDB04-01 through MDB04-09 pass at design/specification level; MDB04-10 awaits explicit owner acceptance. The next permitted action is owner review and explicit decision. Do not begin MDB05/MDB06/MDB07/MDB08 or live operations by inference.


## 2026-12-25 — Accepted MDB04 closure / next session direction

WP-MDB04 is **Closed / Accepted — Design Complete** by explicit owner acceptance. The formal exit audit is `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. Do not reopen MDB04 absent new evidence or a formally approved change.

**Next permitted package:** WP-MDB05 — Existing Data Migration Design, design-only. It remains Not Started until the owner directs opening it. If continued, first read the roadmap, WP-MDB05 scope-control file, development status, handoff and this continuation prompt. Limit work to evidence-backed table/record disposition, source-to-target mapping, ID/FK/history preservation, control totals, reconciliation, rollback and rehearsal specifications. No source changes, tests, test-copy data movement, production migration, merge, deployment or live operations are authorized by MDB04 acceptance. Actual migration/rehearsal execution requires a separate explicit authorization.
