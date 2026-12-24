# WP-MDB02 — Target Architecture & Data Ownership Design

**Status:** In Progress — selected architecture; integrated consistency review and exit audit pending  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** WP-MDB01 Closed / Accepted by owner on 2026-12-24  
**Successor:** Next authorized WP only  

## 1. Objective

Translate the accepted MDB01 inventory into a concrete target design for one central portfolio database plus project databases. Allocate every table and define references, registry, lifecycle, identity, audit, versioning and failure behavior.

## 2. Included scope

- Use the accepted source inventory only. Define central/global, project-owned, shared-reference, derived and historical ownership
- registry key and state model
- data-flow and sequence diagrams
- cross-project reference rules
- schema/version strategy
- lifecycle and recovery
- decisions and alternatives.

## 3. Explicit exclusions

- Source code changes
- live spreadsheet creation
- migration
- provisioning
- access-layer implementation
- multi-portfolio
- unrelated modules
- live spreadsheet/schema mutation, source implementation, provisioning or migration.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Accepted MDB01 evidence
- all in-scope tables allocated or explicitly unresolved
- every cross-database reference defined
- trust boundary and access model specified
- failure/lifecycle states defined
- quota/performance assumptions recorded
- decision log and diagrams reviewed
- selected architecture, exact ownership and field contracts are internally consistent and source-grounded; final package and residual risks are presented for the programme's forward gate.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** No implementation starts until the applicable MDB03/MDB04/MDB06 design gates and MDB07 implementation gate are satisfied. Unresolved ownership, identity, security, audit or recovery boundaries require rework/hold.

## 7. Monitoring

- Start date: 2026-12-24
- Current status: In Progress — selected architecture and infrastructure field contracts documented; integrated review underway.
- Evidence produced:
  - `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md`
  - `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`
  - `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md`
  - `WP-MDB02_DECISION_AND_RISK_REGISTER.md`
- Findings / decisions: selected central/project allocation, role-specific field contracts, project identity, event lifecycle, public token boundary, digest scheduler and portfolio projection semantics documented.
- Tests: Not run; static source/schema/test comparison only.
- Blockers: final cross-document audit and assigned later-WP evidence (Drive ACL, quotas, restore, employee identity, test baseline).
- Exit audit: In progress; criterion-by-criterion result and residual risk disposition to be recorded after integrated consistency check.
- Owner decision: Central/local allocation and application-driven schema authority delegated; final integrated package review and WP-MDB02 acceptance remain.



## 8. Current execution checkpoint — 2026-12-24

WP-MDB01 has been explicitly accepted by the owner. WP-MDB02 is now In Progress, limited to target architecture and data ownership design. The first draft proposes central control-plane ownership, project-local operational data, a trusted project database registry, fail-closed access resolution, explicit lifecycle states, project-aware audit identity and partial-result portfolio aggregation. Mixed-scope tables and several critical architecture decisions remain open. No implementation or live operation is authorized.

## 9. Architecture refinement checkpoint — 2026-12-24

The initial draft's ten open questions have been narrowed into explicit proposed defaults in ADR Section 16 and the companion allocation/risk registers. Key refinements: a dedicated central registry tab; project-local deck payload with central token index; explicit scope split for Escalations and PMO snapshots; central digest dispatch ledger; correlated central operation journal plus project-local business-event outbox; composite cross-project identity preserving legacy IDs; strict schema compatibility; organization-controlled Drive ownership; bounded portfolio fan-out; exclusion of Roles and Import_Export_History from the active central manifest, with legacy source preservation; coordinated restore activation.

The central/project allocation is selected under the owner's technical delegation. The application-driven infrastructure field contracts are recorded in ADR Section 19. MDB02 remains In Progress / Design Only pending integrated consistency review and exit audit. No source, test, live spreadsheet, permission, provisioning, backup, restore, repair, Start Fresh, migration, deployment, merge or production operation was performed. No tests were run.

## 10. Owner-stated Save Project provisioning requirement — 2026-12-24

The owner specified the intended Web App behavior: in Project Register, clicking **Save Project** for a new project should create a separate project Google Sheets database initialized only with the approved PROJECT-role subset derived from V8; the central database retains its own separate CENTRAL-role subset. This is incorporated as a target architecture requirement and assigned to WP-MDB04 for detailed provisioning design.

Required lifecycle: authorize and reserve an idempotent operation; persist project as PROVISIONING; create a server-owned spreadsheet; initialize from the approved PROJECT-role manifest only; verify exact project-role structure, project binding and access; register the binding; activate only after successful read-back. Duplicate requests and uncertain outcomes require reconciliation, not blind retries. Existing-project edits must never create a new spreadsheet.

A critical dependency remains: stale test assertions and source/header contract differences must be reconciled. The CENTRAL and PROJECT role manifests and their initializers must be independently baselined in the later approved design/implementation gate. MDB02 does not change schema or tests.

MDB02 remains In Progress — Design Only. This requirement is documented, not implemented. No live spreadsheet was created and no code, tests, schema or permissions were changed.


## 11. Delegated architecture allocation checkpoint — 2026-12-24

The owner delegated the technical decision about central versus project-local data allocation. The selected design is documented in ADR Section 18, the allocation matrix, data-flow Section 12 and decision/risk register Section 8.

Selected topology:
- One persistent central control-plane workbook, one PMS-VRY Web App/codebase.
- One dedicated project workbook created only for a newly saved project.
- The project workbook receives only its V8-derived PROJECT-role manifest: 20 source-defined tabs / 349 ordered header positions (17 core + 3 ancillary), plus Project_Database_Metadata and Project_Event_Outbox = 22 defined tabs / 386 headers. The active central workbook receives 16 tabs / 236 headers under the selected CENTRAL role, including its four infrastructure tabs and extended Projects/Audit_Logs/portfolio PMO_Snapshots contracts. Roles and Import_Export_History are excluded from the active manifest and preserved in the legacy source/verified backup. Escalations and PMO_Snapshots have separate central/project instances with disjoint record scopes; no business records are duplicated.
- Central identity, credentials, sessions, role policy, assignments, Projects register, registry, operation journal, audit and portfolio control records remain central.
- Existing project data migration is a separate WP-MDB05 concern.

The central registry owns lifecycle state; Projects.Project_Status remains business status. Save Project uses a stable request key/Operation_ID, request fingerprint, central lock, exact project manifest initialization, structural/binding/access verification and registry/journal read-back. Effective activation requires a verified ACTIVE registry and successful matching operation journal. Existing-project edits never reprovision.

### Exit audit position

This is a selected logical architecture under owner delegation, not a source implementation or live validation. WP-MDB02 remains In Progress — Design Only pending integrated ADR consistency review and final package presentation. Stale test assertions and source/header contract differences remain an explicit blocker to freezing either WP-MDB04 role initializer. No source, tests, schema, live spreadsheets, Drive permissions, deployment or production records were changed. No tests/runtime/browser checks were performed.


## 12. Application-driven infrastructure schema review — 2026-12-24

The selected field contracts are now recorded in ADR Section 19:
- Central Project_Database_Registry: one authoritative project/database binding and lifecycle/verification record.
- Central Database_Operation_Journal: append-only operation-step evidence, request fingerprint and reconciliation history.
- Central Audit_Logs: ten V8 legacy fields retained in order, with seven appended project/database/entity/operation/event/outcome/correlation fields.
- Central Client_Presentation_Publications: hash-only public token index with publication, expiry and revocation state.
- Project_Database_Metadata: one local project identity and schema provenance record.
- Project_Event_Outbox: immutable event envelope with controlled delivery/reconciliation state.

These are selected technical contracts under the owner's delegation. They are not implemented and no live database was modified. WP-MDB02 exit still requires a cross-document consistency audit, residual risk disposition and confirmation that all later implementation gates remain explicit. The source V8 baseline is 30 tabs / 469 headers; central and project role contracts remain independently versioned and must not become full-schema clones.


## 13. Source/test drift checkpoint

Static comparison reconfirmed the current source manifest at V8 / 30 tabs / 469 headers. `tests/database_schema.test.js` still asserts the older schema-version value and 462 headers (including template output); `tests/database_import_preflight.test.js` still asserts 462 expected headers and the older destination version in compatibility fixtures. These are stale target-contract expectations, not test results. Historical source-version mapping tests require case-by-case retention review. WP-MDB04 owns the final role-manifest and regression-test baseline. No tests were run and no test/source files were changed.



## 14. Additional architecture consistency findings — 2026-12-24

The integrated source review found and resolved four design gaps:
1. **Digest schedule ownership:** current Script Properties configuration is a single-project object. The target adds central PMO_Digest_Configurations, distinct from PMO_Digest_Dispatches, with one schedule per Project_ID and one bounded script-wide scheduler.
2. **Outbox mutation state:** delivery state alone cannot prove that the project business mutation committed. Project_Event_Outbox now separates Mutation_Status (PREPARED/COMMITTED/ABORTED/UNKNOWN/RECONCILIATION_REQUIRED) from Delivery_Status. Only COMMITTED events are eligible for central delivery.
3. **Presentation token lookup:** current public endpoint uses active spreadsheet and raw local Share_Token. The target uses a central hash-only publication index and trusted registry-bound local payload lookup; legacy links require controlled transition.
4. **Snapshot read-side effects:** current snapshot reader may create a missing tab/header. The target role initializer owns schema creation; read APIs must not mutate schema and must fail on missing required role tabs.

The updated contracts are in ADR Sections 19.6, 19.9 and 19.10, with sequence details in Data Flow Section 14. These close the design gaps but do not constitute implementation or runtime verification. WP-MDB02 exit audit remains in progress.


## 15. Central target inventory clarification

The active central target is 16 tabs / 236 ordered headers: 12 source-defined CENTRAL V8 tabs (146 headers), extensions to Audit_Logs (+7), Projects (+5) and central PMO_Snapshots (+4), plus four new infrastructure tabs (Project_Database_Registry, Database_Operation_Journal, Client_Presentation_Publications and PMO_Digest_Configurations). Roles and Import_Export_History are excluded from the active central manifest based on the accepted no-consumer review; preserve their legacy source tabs unchanged in the original/verified backup. The 12/146 figure remains the source-defined subset baseline.

The PROJECT target remains 20 source-defined tabs plus Project_Database_Metadata and Project_Event_Outbox = 22 defined tabs. This count includes the project-local instances of Escalations and PMO_Snapshots, with record scopes disjoint from their central counterparts.



## 16. Final target manifest arithmetic and excluded legacy tabs

The source-defined V8 allocation was recomputed directly from the branch's DatabaseSchema.gs: 30 tabs / 469 ordered headers overall; CENTRAL 12 / 146; PROJECT 20 / 349. All selected source tab names were found in the source manifest and the subset totals reconcile exactly.

The selected target extensions produce:
- **CENTRAL: 16 tabs / 236 headers** = 146 V8 subset + 7 Audit_Logs fields + 5 Projects summary provenance fields + 4 central PMO_Snapshots provenance fields + 18 Project_Database_Registry + 24 Database_Operation_Journal + 14 Client_Presentation_Publications + 18 PMO_Digest_Configurations.
- **PROJECT: 22 tabs / 386 headers** = 349 V8 subset + 10 Project_Database_Metadata + 27 Project_Event_Outbox.

Roles and Import_Export_History are excluded from the active CENTRAL manifest because the accepted consumer-integrity review found no application or external consumer. Their legacy source tabs must be preserved unchanged in the original workbook and verified backup until a separate retention decision; exclusion from the new active schema is not deletion authorization.

Central Projects retains canonical project register/admin fields. Overall_Planned_Progress, Overall_Actual_Progress and Project_Health are derived projection fields and carry five appended source/freshness/provenance fields. Central portfolio PMO_Snapshots carries four appended source coverage/watermark/completeness/calculation fields; project-local PMO_Snapshots remains the exact 14-field V8 contract. Cross-database project record identity is Project_ID + Entity_Type + Record_ID; no global regeneration of legacy local IDs is required. Team_Workload person aggregation remains conditional on Employee_ID stability evidence.


## 17. Current-source clarification — Roles consumer trace

A final targeted trace of the current multi-database branch's `SOURCE_CODE/Code.gs` found that `apiGetRoleAccessAdminData()` calls `resolvePhase12TabName_('roles')`, and that resolver maps the alias to `DB_CONFIG.TABS.ROLE_PERMISSIONS` / `Role_Permissions`. It does **not** read the workbook-only `Roles` tab. This corrects the earlier status/handoff wording that described `Roles` as a direct reader dependency. The accepted consumer-integrity disposition is therefore consistent: Roles and Import_Export_History are excluded from the active CENTRAL manifest and preserved unchanged in the legacy source/verified backup; no deletion is authorized.
