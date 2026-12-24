# WP-MDB03 — Database Context / Access Layer Design

**Status:** In Progress — Design Only  
**Start date:** 2026-12-24  
**Repository / branch:** vryburanfh-prog/PMS-VRY / pms-multidb/project-isolated-databases  
**Predecessors:** WP-MDB01 Closed / Accepted; WP-MDB02 Closed / Accepted on 2026-12-24  
**Design baseline:** Accepted WP-MDB02 architecture; central target 16 tabs / 236 headers, project target 22 tabs / 386 headers.

## 1. Objective

Define the trusted server-side database context and access boundary that will allow one PMS-VRY Web App to operate against the permanent central control-plane database and the correct isolated project database without relying on the active spreadsheet, browser-supplied database identifiers or ambient workbook state.

This WP is design and evidence only. It does not implement the resolver or change source, tests, Sheets, Drive permissions or deployment.

## 2. Scope

1. Inventory every current spreadsheet/database access path, resolver, generic helper, direct sheet access, API endpoint, public endpoint, trigger, scheduled job and caller/callee.
2. Define immutable, server-created CENTRAL and PROJECT context contracts.
3. Define trusted central registry resolution and validation of Project_ID, Project_Database_ID, Spreadsheet_ID, lifecycle state, schema contract/manifest and verification freshness.
4. Define authorization-before-project-resolution and explicit central/global versus project-level permission checks.
5. Define context propagation through API, service, repository, generic CRUD, audit, outbox, reporting, presentation and background-job layers.
6. Define explicit, bounded cross-database operations; prohibit implicit fallback and client-controlled target selection.
7. Define fail-closed handling for missing, duplicate, stale, mismatched, suspended, failed, unverified or incompatible registry bindings.
8. Cover public presentation token lookup, digest scheduling, portfolio aggregation, backup/restore/migration entrypoints and operation journal correlation.
9. Produce a complete call-site migration map, compatibility strategy, security threat cases, regression specification and staged implementation plan.

## 3. Out of scope

- Source-code or test edits and implementation.
- Provisioning/initialization implementation (WP-MDB04).
- Existing data migration execution (WP-MDB05).
- Portfolio aggregation implementation (WP-MDB06 design and later implementation gate).
- Live spreadsheet creation or mutation, live Drive ACL changes, backup/restore/repair/Start Fresh, migration/cutover, deployment or merge.
- Paid services or tooling.
- Performance or quota compliance claims without measured evidence.

## 4. Mandatory invariants

- One permanent central control-plane database; one independent database per activated project; one Web App/codebase.
- Spreadsheet_ID is never accepted from the client as an authority-bearing target selector.
- The central database identifier is explicit trusted server configuration, not discovered through getActiveSpreadsheet().
- Project database binding comes only from the central Project_Database_Registry after authorization and validation.
- A project context binds Project_ID, Project_Database_ID, Spreadsheet_ID, schema family/contract/manifest and verification state.
- Registry lifecycle is authoritative for database lifecycle; Project_Status remains business status.
- Project_Assignments is application authorization, not Drive sharing.
- Registry ACTIVE is insufficient by itself: verification must be current and match a successful operation journal outcome.
- Any unresolved or inconsistent binding fails closed; never fall back to central, active or another project workbook.
- Context is created server-side, immutable for the operation and passed explicitly to all storage helpers.
- Central-only operations cannot accidentally run against a project database; project operations cannot accidentally run against central.
- Cross-database operations are explicit, bounded, permission-checked and correlated by Operation_ID.
- Preserve legacy record IDs and audit lineage; cross-database project record identity is Project_ID + Entity_Type + Record_ID.
- Public presentation lookup validates a hash-only central publication record before trusted project-local payload access; raw tokens are never logged.
- Background jobs resolve each target project independently from central configuration/registry and use bounded batches; no singleton active-workbook assumption.

## 5. Required deliverables

- Current source access-path inventory with exact paths, symbols, callers and data destinations.
- Typed context and resolver contract (inputs, outputs, invariants, trust provenance).
- Central/project operation authorization matrix.
- Context propagation and API/helper migration map.
- Sequence diagrams for normal project API, central API, public presentation, digest/background job and bounded portfolio read.
- Failure-state and reconciliation matrix.
- Threat model and security regression matrix.
- Compatibility/deprecation and staged migration plan.
- Mock/unit test specification and separate Apps Script/Sheets runtime verification plan.
- Updated programme status, roadmap, handoff and continuation prompt.
- Formal exit audit with exact branch/HEAD, evidence, tests and limitations.

## 6. Acceptance criteria

- All current spreadsheet access paths and relevant callers are inventoried or explicitly marked unresolved with an owner/action.
- Every API/background/public path has an intended context type and authorization boundary.
- No client-supplied Spreadsheet_ID or active-spreadsheet fallback exists in the target design.
- Resolver validation binds the requested Project_ID to one verified registry entry and current schema identity.
- Authorization occurs before project database access; missing or unauthorized assignments disclose no project data.
- Typed context is propagated explicitly; no hidden global mutable database selector is required.
- Central-only, project-only and cross-database operations are distinguished.
- Failure states fail closed and uncertain operations are reconciled rather than blindly retried.
- Public presentation and scheduled jobs are included.
- Compatibility impact and later source/test implementation steps are traceable.
- No source/test/live changes or runtime claims are misrepresented.

## 7. Evidence and verification plan

MDB03 is a static design review. Source inspection and existing-test review may be performed; no tests are required to be run unless a safe, zero-cost, non-mutating check is necessary and separately recorded. Design contracts must specify future unit/mock regression tests and non-production Apps Script/Sheets runtime checks. Runtime, browser, Drive ACL, quota/performance and live-data evidence remain unverified until their authorized gates.

## 8. Risks and dependencies

- Existing helpers may implicitly resolve active workbook and be widely called; migration must avoid partial conversion that creates mixed-context writes.
- Script Properties and triggers are script-wide; project-specific work must carry an explicit trusted target context.
- Public token lookup and legacy presentation links have separate compatibility concerns.
- Restore/backup/migration paths have different source/destination semantics and must not be forced through a generic project CRUD context.
- A central registry lookup is itself a critical control-plane dependency; central DB configuration and integrity must fail closed.
- SpreadsheetApp objects and sheet handles must not leak to client payloads or be reused across unrelated requests.
- MDB04 provisioning, MDB06 aggregation and MDB07 implementation depend on the accepted contracts from this WP.

## 9. Work log

### 2026-12-24 — WP opened

- Owner accepted WP-MDB02 target architecture and ownership package.
- Formal acceptance and closure recorded in WP-MDB02 exit audit, development status, roadmap, handoff and continuation prompt.
- MDB03 opened as design-only work.
- No source/test/live spreadsheet/Drive/deployment changes performed.
- No tests run.

## 10. Exit decision

Pending. Do not close this WP until all acceptance criteria are audited and the owner accepts the exit conclusion. No access-layer implementation is authorized by merely opening this design WP.
