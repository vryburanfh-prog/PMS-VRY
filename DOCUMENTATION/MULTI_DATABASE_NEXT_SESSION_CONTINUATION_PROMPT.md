# PMS-VRY Multi-Database Modernization — Next Session Continuation

**Current instruction — WP-MDB07 controlled source/mock implementation is active.** MDB01–MDB06 are accepted design packages. Continue only on `pms-multidb/project-isolated-databases`, zero-cost, with bounded source increments and focused regression coverage. Do not perform live Google operations, native deployment/runtime actions, migration, merge, or cutover without their separate approval gates. Do not bulk-convert endpoints.

Historical MDB05/MDB06 continuation material below is retained for traceability only and is superseded by the current WP-MDB07 checkpoint at the end of this document.

## Repository and branch
- Repository: vryburanfh-prog/PMS-VRY
- Active branch: pms-multidb/project-isolated-databases
- Keep all work on this branch only.
- The modernization branch is read-only reference; do not edit, cherry-pick, merge or trigger workflows there.
- Verify branch and exact HEAD before work.

## Authoritative programme status
- WP-MDB01 — Current-State Database Dependency Audit: Closed / Accepted.
- WP-MDB02 — Target Architecture & Data Ownership Design: Closed / Accepted.
- WP-MDB03 — Database Context / Access Layer Design: Closed / Accepted.
- WP-MDB04 — Provisioning & Initialization Design: Closed / Accepted — Design Complete by explicit owner acceptance on 2026-12-25.
- WP-MDB05 — Existing Data Migration Design: Closed / Accepted — Design Complete (2026-12-25).
- WP-MDB06 — Portfolio Aggregation & Security Design: Closed / Accepted — Design Only.
- WP-MDB07 — Controlled Implementation & Regression: In Progress — Controlled Source/Mock Implementation (2026-12-26).
- WP-MDB08 — Runtime, Migration & Final Acceptance: Not Started.
- PG-01 — Integrated Live Validation & Operational Acceptance: mandatory final programme gate, Not Started.

MDB04 is closed. Do not reopen it absent new evidence or approved change. MDB04 acceptance does not authorize implementation, tests, migration, live operations, merge, deployment, cutover or production use.

## Mandatory first reading
Read current branch versions of:
1. DOCUMENTATION/MULTI_DATABASE_ARCHITECTURE_CHARTER.md
2. DOCUMENTATION/MULTI_DATABASE_ROADMAP.md
3. DOCUMENTATION/MULTI_DATABASE_DEVELOPMENT_STATUS.md
4. DOCUMENTATION/MULTI_DATABASE_SESSION_HANDOFF.md
5. DOCUMENTATION/MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md
6. DOCUMENTATION/WP-MDB05_SCOPE_AND_EXIT_AUDIT.md
7. DOCUMENTATION/WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
8. DOCUMENTATION/WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
9. DOCUMENTATION/WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
10. DOCUMENTATION/WP-MDB05_DECISION_AND_RISK_REGISTER.md
11. DOCUMENTATION/WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
12. DOCUMENTATION/WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md
13. DOCUMENTATION/WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md
14. DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md
15. DOCUMENTATION/WP-MDB02_TABLE_ALLOCATION_MATRIX.md and DOCUMENTATION/WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md Sections 18–20.
16. DOCUMENTATION/WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md and DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md.
17. DOCUMENTATION/MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md
18. DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md for final-gate boundaries.
19. DOCUMENTATION/WP-MDB07_SCOPE_AND_EXIT_AUDIT.md — active implementation scope, monitoring and exit gates.
20. DOCUMENTATION/WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md — accepted provisioning contract and current E1/E2 sequence.
21. SOURCE_CODE/ProjectProvisioningRequest.gs and tests/project_provisioning_request.test.js — current E1 implementation and focused test specification.
22. SOURCE_CODE/ProjectProvisioningCentral.gs and tests/project_provisioning_central.test.js — E2 typed CENTRAL reservation/journal implementation and native Node test suite.
23. DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md — active E3 PROJECT V2 initializer/verifier contract and exit gates.

## MDB05 objective and current baseline
Design a reversible project-by-project migration from the current shared workbook into the accepted CENTRAL and per-project PROJECT databases, preserving identity, relationships, audit lineage, history and data values.

Current design artifacts:
- WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
- WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
- WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md
- WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
- WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
- WP-MDB05_DECISION_AND_RISK_REGISTER.md

They define the source table dispositions, CENTRAL/PROJECT/source-retention routing, identity/reference rules, measurable control totals, idempotent batch reconciliation and rollback boundaries. A static uploaded Excel sample was inspected offline: 32 tabs (30 application tabs / 469 headers plus two workbook-only tabs), 572 application data rows and three Projects rows. It showed two non-identical duplicate Audit_ID groups; 14 Approved cross-project Progress_Updates references with mismatched WBS parent chains; one valid Activity-only rejected log and one invalid Module-only rejected log; one date-typed Approval_ID; and three published decks with legacy 32-hex tokens. See the detailed sample profile/exception ledger. This is not a live Sheets read or confirmed authoritative migration snapshot; live freshness, backup integrity and current project volumes remain Not Tested.

## Binding architecture and migration constraints
- One portfolio, one Web App, one CENTRAL control plane, one PROJECT database per project.
- CENTRAL target: 16 tabs / 236 headers. PROJECT target: 22 tabs / 386 headers. Use exact MDB04 manifests and hashes; never the full V8 template as a PROJECT initializer.
- Preserve all existing Project_ID and primary-key values. Cross-database identity is Project_ID + Entity_Type + Record_ID.
- Team_Workload ownership uses Assigned_Project_ID.
- Escalations and PMO_Snapshots split by explicit PORTFOLIO versus project scope; one owner per record.
- Legacy Audit_Logs has no Project_ID. Do not infer attribution from Record_ID alone; preserve unproven rows as LEGACY_UNATTRIBUTED.
- Roles and Import_Export_History are excluded from active manifests and must remain preserved in the original/verified source retention artifact.
- Presentation payload remains project-local; central publication index stores token hash/minimal routing metadata only. Never expose or log plaintext Share_Token.
- Do not replay digest dispatches, resend email, or fabricate historical Project_Event_Outbox events.
- Preserve source as authoritative until separate cutover approval. No automatic source deletion or blind rollback.
- Reconcile exact key sets, per-record checksums, references and history chains; row-count equality alone is insufficient.
- Fail closed on ambiguous ownership, unknown schema/columns, duplicate keys, orphan/cross-project references, target hash mismatch or uncertain outcomes.

## Work-package execution controls
- Design-only: inspect repository evidence and author documentation. No application source, tests, schema, live data or spreadsheet changes.
- Do not inspect or mutate live Google Sheets/Drive, Script Properties, triggers, email or deployments.
- Do not create backups, run repair/restore/Start Fresh, execute migration, or move data into test copies.
- Do not run tests in this design-only package.
- No merge, deployment, cutover, source retirement or production use.
- Zero-cost only.
- Keep scope finite. Raise a change only if genuinely unavoidable to meet approved objectives or protect security/data integrity; explain and obtain approval first.
- Update the roadmap, status, handoff, continuation prompt, MDB05 scope and decision/risk records after substantive progress.
- Do not claim live row counts, reconciliation, backup verification, runtime, ACL or browser acceptance without evidence.

## Next bounded work
1. Cross-review MDB05 matrix against every accepted MDB02 allocation and MDB04 manifest; ensure every source table/record class has exactly one disposition.
2. Cross-review ID/reference rules against MDB01 source semantics, including WBS hierarchy, dependency endpoints, report correction chains, Project_Assignments, Team_Workload, Escalation links, PMO request keys and presentation token handling.
3. Tighten field-level mapping specification and exception handling without inventing live values or row counts.
4. Review measurable control-total equations, batch idempotency, uncertain-outcome handling and rollback before/after target-only writes.
5. Identify what can be proven statically versus what requires a separately authorized read-only source snapshot, MDB08 rehearsal or final PG-01.
6. Prepare the formal MDB05 exit audit only after the design is complete. Owner acceptance is required to close the design package.
7. Any test-copy migration rehearsal or actual data movement requires a separate explicit execution authorization naming environment, source/target, project scope, operators, safeguards and recovery authority. Production migration/cutover requires separate explicit approval.

Do not ask the owner to repeat accepted MDB01–MDB04 decisions. Continue from the current branch evidence and record the exact HEAD used.


## Current MDB05 checkpoint — 2026-12-25

The detailed sample report corrects the earlier duplicate classification: neither Audit_ID pair is exact. It also distinguishes the valid Activity-only log from the invalid Module-only log and records the date-typed Approval_ID. Before exit audit, resolve the mapping-level open items recorded in WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md and the exception ledger. Do not infer data corrections or ask the owner to re-upload the same Library workbook. No execution is authorized.


## Additional MDB05 controls for the next session

- Review the corrected sample exception ledger, including recommended source-retain/quarantine versus unchanged-migration dispositions. These recommendations are not owner approvals.
- Verify Source_Row_Identity, mutually exclusive row disposition, and multiplicity-aware reconciliation equations in the updated rollback/reconciliation plan.
- Reconcile the accepted predecessor docs' status headers and the MDB01 Roles resolver clarification; do not reopen accepted decisions.
- Do not infer the PMO_Snapshots portfolio discriminator, repair the duplicate audit IDs, reassign the fourteen progress logs, stringify Approval_ID, or expose presentation tokens. Keep unresolved records held until evidence and approval exist.


## Latest static-profile refinements — 2026-12-25

- PMO_Snapshots selector: Project_ID=PORTFOLIO → CENTRAL; canonical real Project_ID → matching PROJECT DB; blank/unknown/conflicting values → quarantine. No sample rows exist to test the selector.
- All populated Client_Presentations Selected_WBS_JSON and Deck_JSON fields and Audit_Logs Previous_Value/Updated_Value cells parse as JSON. Project_Baselines Snapshot_JSON is blank in both sample rows. JSON syntax success does not prove semantic transformation equivalence.
- The XLSX has three data-validation rules across two worksheets (Projects and Schedule_Dependencies), zero formula cells, zero merged ranges and no protected worksheets.
- Continue to distinguish static XLSX evidence from live Sheets freshness, ACLs, formulas/validations, and runtime evidence.


## Existing-project migration bootstrap review

Review Section 9 of WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md and Section 9 of WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md. Confirm it aligns with MDB04 reservation, journal, initializer, independent verifier and activation predicates. Preserve existing Project_ID/Projects rows; never run ordinary Save Project as a migration shortcut. Do not create any Drive file or move data without separate explicit execution approval.


## Progress row validation gap

Review the new finding in WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md and R05-19. The ordinary progress-log save path checks project/parent scope, but the inspected restore/import preflight does not visibly enforce the same project and WBS-parent checks for legacy progress rows. Any later migration validator must enforce those checks independently; do not treat import preflight as proof.


## Source-backed progress projection checkpoint

Read Section 10 of WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md and Section 9 of WP-MDB05_DECISION_AND_RISK_REGISTER.md. The existing read-only WBS projection algorithm is now specified for CENTRAL Overall_Planned_Progress / Overall_Actual_Progress. Verify the weight/method and childless-node rules against MDB01/MDB02 contracts. Keep Project_Health separate from calculated progress; resolve existing-project metadata preservation versus MDB04 new-project initial state without reopening MDB04 unnecessarily. Preserve the five summary provenance fields. Runtime parity and source watermark remain untested and are deferred to separately authorized later gates. Do not run recalculateProjectProgressEngine_ against any source workbook.


## Project_Health mapping checkpoint

The source-backed review resolved the Project_Health question: preserve existing values exactly as separately stored metadata; do not derive from progress. Keep MDB04's accepted blank initial state for newly provisioned projects. See WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md Section 10 and the decision/risk register. Do not reopen this mapping without contrary source evidence or an approved change.


## Project_Health conflict — supersedes earlier note

The earlier continuation note saying to preserve Project_Health as target metadata is superseded. Accepted MDB02 ADR Section 19.11 requires target Project_Health to be a derived read-model. Current V8 stores/updates/filters a value but no derivation function was located. Preserve legacy values in source-retention evidence only; do not publish them as verified target health or invent a formula. Resolve MDB05-O10 with evidence and an owner-approved derivation/source contract before complete Projects mapping or execution.


## Summary provenance and Project_Health review

- Use only the accepted Summary_Completeness_Status values CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA from MDB02 ADR 19.11; do not invent values.
- Keep Progress_Data_Quality separate from central summary completeness and define any mapping as versioned.
- MDB05-O10 remains open: accepted target Project_Health is derived, but V8 only stores/updates/filters it and no derivation function was located. Preserve legacy value in source-retention evidence only; do not publish it as derived health until an approved contract exists.


## Owner-directed MDB05 supersession — 2026-12-25

**Read first:** WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md, WP-MDB05_CLIENT_PRESENTATION_RETIREMENT_CHANGE.md, WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md, latest WP-MDB05_SCOPE_AND_EXIT_AUDIT.md, field mapping, sample exception ledger, decision/risk register and reconciliation plan.

Binding new directions:
1. The Version12.23.2026.xlsx workbook is confirmed as a downloaded sample/reference, not the exact live execution snapshot.
2. The owner attributes duplicate Audit_ID and fourteen approved cross-project Progress_Updates anomalies to manual deletion/edit activity and states backend programming should work normally. Record this as owner-reported context, do not assign a code defect, do not change source code on this evidence. Preserve records; do not deduplicate/reassign/re-parent/replay. Verify exact live snapshot before load.
3. Replace the one date-typed Approval_ID only in migration mapping. Use the APR-#### convention, full snapshot next-unused key scan, deterministic Migration_ID + Source_Row_Identity assignment; APR-0001 is sample candidate only; never edit source.
4. Client Presentation is fully retired from active target/source design. No Client_Presentations or Client_Presentation_Publications in V2, no Client_Presentation_Export, APIs, routes, UI/public deck page or feature config. Keep Client role/PPCS access. Three legacy rows are restricted source-only retained; no raw token hashing/index.
5. PPC_HEALTH_V1 is proposed RAG policy. Obtain owner acceptance of five dimensions, worst-dimension logic, 5%/10% default bands, baseline precedence, applicability and completeness/freshness gates before code.
6. Controlled source write-freeze and verified source retention copy is the selected future extraction strategy, but the live source read, freeze, backup and migration still require separate written execution authorization.

Active target manifests for future implementation: V9 29 tabs/456 headers; CENTRAL V2 15/222; PROJECT V2 21/373. Exact hashes in retirement change/owner decision docs. V1 is historical acceptance only. Do not reopen unrelated MDB02/MDB04 decisions.

Continue MDB05 design-only. No source/test edits, tests, live Sheets/Drive operations, backup creation, freeze, data movement, migration rehearsal, merge, deployment or cutover. Keep the exit audit unstarted until field mapping/decision dependencies and verification design are complete.


## Superseding Project_Health continuation note — 2026-12-25

The earlier note that Project_Health remains an unresolved source/target conflict is superseded by the owner's direction to introduce a derived algorithm. Read `WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md`. PPC_HEALTH_V1 is a proposed multidimensional RAG model; it is not yet approved for implementation. Owner acceptance is needed for dimensions, worst-dimension precedence, 5%/10% starting bands, baseline precedence, project applicability and freshness/completeness gates. Legacy V8 Project_Health values remain source-retained only. Do not implement or publish a calculated value before owner policy acceptance and authorized code/test work.


## Current verified handoff status — 2026-12-25

The last full verification observed branch HEAD `9869aea488d2635ec394ff3abe6311aeb0b5fe45`; later documentation-only commits update scope/status/handoff/roadmap. Re-read these documents and re-fetch current HEAD before next action.

Latest design state:
- V9 / CENTRAL V2 / PROJECT V2; counts/hashes in owner decision and presentation retirement docs.
- Client Presentation removed from active target design, Client role retained, legacy deck records source-retained only.
- Approval_ID uses deterministic APR-#### target replacement after full source snapshot key scan.
- PPC_HEALTH_V1 proposed; owner decision still needed for dimensions/tolerances/baseline/data completeness/freshness before implementation.
- Controlled source write freeze + verified native source-retention copy/export is selected; execution still separately gated.
- Owner-reported manual delete/edit explanation for the duplicate audit and fourteen progress anomalies is not independent proof. Do not treat as backend defect; preserve and revalidate the source snapshot.

No implementation/tests/live operations/data movement have been performed. Continue design-only and do not start exit audit until remaining evidence and owner policy decisions have been completed.


## Final verified HEAD and remaining owner gate — 2026-12-25

Before next work, fetch current branch HEAD again. Last verified HEAD was `33e204ffeefc771e9e13ba3f46c9a977c98189e2`. All 18 changed files versus the prior checkpoint are documentation-only (77 commits ahead / 0 behind); no source/tests/workflows changed and no tests/live operations/data movement occurred.

PPC_HEALTH_V1 now explicitly records the current data limitations: Project_Baselines Snapshot_JSON is blank in the sample; the V8 source lacks dedicated quality inspection/non-conformance and resource availability/capacity data; there is no proven time-phased PV/EV/AC set; do not infer GREEN or fabricate EVM metrics. Owner acceptance is still required for policy parameters before implementation.

Historical Audit_Logs entries that refer to Client Presentation remain part of audit history and are preserved; only the feature-specific active code/tables/permissions/UI/routes are retired. Client role/PPCS access remains unchanged.

Do not start code changes, tests, live freeze, backup, migration, rehearsal, merge, deployment or cutover under this design-only package.

## Superseding Project_Health owner approval — 2026-12-25

The owner has approved PPC_HEALTH_V1 as the starting PMO Project_Health policy, including the 5%/10% default schedule-slippage and cost-overrun bands. This supersedes all earlier continuation instructions saying policy thresholds, dimensions or baseline/freshness rules still require owner approval. MDB05-O10 is closed at design level.

Before further work, read `WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md` Section 12 and apply the full approved contract. Keep stricter formally approved project/contract/funding/milestone/compliance tolerances ahead of the defaults. Do not report On Track unless every mandatory/applicable dimension is verified GREEN using an approved consistent baseline and current, consistent source/watermark. Missing, stale, inconsistent, unavailable or incompatible required evidence must fail closed and expose completeness/reasons. Do not fabricate quality, capacity or time-phased EVM metrics absent from source evidence.

Continue WP-MDB05 as Design Only. The policy approval does not authorize source/schema edits, tests, live database reads, write freeze, backup, data movement, migration rehearsal, merge, deployment or cutover. The next work must address remaining MDB05 evidence and exit-gate items without reopening the approved policy or expanding scope.

## Current continuation instruction — MDB05 exit audit pending owner acceptance — 2026-12-25

Read the latest:
- `WP-MDB05_EXIT_GATE_AUDIT.md`
- `WP-MDB05_SCOPE_AND_EXIT_AUDIT.md`
- `WP-MDB05_DECISION_AND_RISK_REGISTER.md`
- `WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md`
- `WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md`
- `WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md`
- latest development status, session handoff and roadmap.

The current audited design baseline is `cd576c9ee49bd3ef7c6ccd1a6b1a80f17a94abfe`. The formal MDB05 exit audit decision is **BLOCKED pending explicit acceptance of the whole migration design package**. Individual policy decisions (PPC_HEALTH_V1, Client Presentation retirement, Approval_ID replacement rule and source freeze/retention strategy) have already been recorded; do not ask the user to repeat them.

If whole-package acceptance is received, record it as MDB05 design closure only and then begin MDB06 Portfolio Aggregation & Security Design on the same branch. Do not interpret that acceptance as authority for code changes, tests, live Sheets/Drive reads, write freeze, backup, data movement, migration, rehearsal, merge, deployment or cutover.

Retain the zero-cost constraint. Do not introduce new features. Do not change source/tests/workflows or perform live operations under MDB05.

## Current WP-MDB06 continuation instruction — 2026-12-25

Continue on `pms-multidb/project-isolated-databases` only. Verify exact HEAD and reread the charter, roadmap, status, handoff, MDB06 scope, MDB06 portfolio metric/source matrix, MDB06 decision/risk register and accepted MDB02–MDB05 contracts.

**MDB05 is Closed / Accepted — Design Complete.** Whole-package owner acceptance is recorded in `WP-MDB05_EXIT_GATE_AUDIT.md`. It is not migration execution authorization.

**MDB06 is In Progress — Design Only.** Its objective is to define secure, accurate multi-database behavior for existing portfolio reporting and related digest/snapshot surfaces without creating any new KPI or module.

Next bounded work:
1. Reconcile every current portfolio/report/digest/snapshot/escalation source/API and UI consumer to the metric matrix.
2. Finish the authorization matrix for roles, assigned project set, module permission and portfolio-only records.
3. Finalize registry verification, one-request context reuse, bounded fan-out, same-project isolation, partial/stale/unavailable response and source-watermark rules.
4. Resolve the Employee_ID evidence gate; do not merge by name while uniqueness is unproven.
5. Define no-leak, partial source, timeout/quota, schema mismatch, stale summary, mixed-scope and digest UNKNOWN regression cases.
6. Review Apps Script quotas and batch/performance guidance against official current Google documentation; do not invent fan-out caps or cache TTLs absent measurement.
7. Maintain the MDB06 scope, risk, status, roadmap, handoff and continuation documents. Prepare the exit audit only when every design criterion is evidenced and obtain explicit owner acceptance.

Zero-cost only. No source/tests/workflow changes or test runs in this design package. No live Sheets/Drive reads, cache tuning, trigger/email/snapshot execution, performance measurement, deployment, merge, migration or cutover. Any implementation or operational validation requires its own approved gate. No new KPIs, modules or scope expansion.


## Latest MDB06 checkpoint — UI and authorization contract reconciled — 2026-12-25

Continue on `pms-multidb/project-isolated-databases` only. Re-fetch exact HEAD and reread current MDB06 scope, matrix, decision/risk register, roadmap, status and handoff before further work.

MDB05 remains Closed / Accepted — Design Complete. MDB06 remains In Progress — Design Only.

Completed:
- Reconciled current branch `SOURCE_CODE/index.html` direct consumers for Portfolio, Project Register, Executive Dashboard, Alerts, Schedule Risk, Cross-Module Work, Procurement/Financial, Escalations, Snapshots, Snapshot Capture, Digest Preview/Dispatch, Dispatch Ledger and Digest Schedule.
- Recorded exact UI API call signatures and request-scope semantics in `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md` Section 12.
- Reconciled MDB03 access contract: CENTRAL authentication, assignments and permissions precede registry resolution; all roles including Administrator pass ACTIVE/current verification and successful provisioning journal; no client Spreadsheet_ID; project record identity is Project_ID + Entity_Type + Record_ID.
- Added MDB06 decisions D13–D17 and risks R06-13–R06-17.
- Confirmed MDB03 V1 counts are historical and superseded by accepted MDB05 V9 / CENTRAL V2 / PROJECT V2 manifests.

Next:
1. Continue nested internal call-graph and scheduled-job descriptor reconciliation.
2. Define one-request read context, source watermark consistency and response coverage/status envelope without adding enums or columns.
3. Finish test case matrix and map each case to API, authorization gate, source read and expected no-open/no-leak behavior.
4. Keep Employee_ID global uniqueness as an evidence gate; never merge people by Employee_Name.
5. Do not invent numeric fan-out caps, time budgets, cache TTLs or freshness-age thresholds. Those require separately authorized non-production evidence.
6. Update status, roadmap, handoff, continuation prompt, MDB06 matrix/scope/risk register; do not close MDB06 without complete exit audit and explicit owner acceptance.

Strict boundaries remain: design-only; zero-cost; no source/tests/schema/workflow edits, test runs, live Sheets/Drive reads, cache tuning, triggers, email, snapshot capture, runtime/browser checks, performance measurements, merge, deployment, migration or cutover.


## Latest MDB06 source call-graph checkpoint — 2026-12-25

New source-backed findings F06-07–F06-11 are open (MDB06 total: 11 open / 0 closed):
- Nested digest/snapshot/escalation public API calls repeat context resolution and source reads.
- Dispatch ledger GET mutates stale PENDING to UNKNOWN.
- Scheduled digest uses Script Properties and a synthetic Administrator-shaped audit context.
- Snapshot history GET recomputes live metrics through nested report APIs.
- Digest output zero-fills values that may be unavailable/null.

Read MDB06 matrix Section 13 and decision/risk register Section 10. Next define the single-context internal service graph, strict read-only GET semantics, central scheduled configuration/job identity, and null/coverage-preserving response DTO. No source implementation or tests in MDB06.


## Latest MDB06 checkpoint — unified service/response contract

Read matrix Section 14 and decision/risk register Section 11 before continuing.

New decisions D18–D24:
- one server-only authenticated/authorized request context;
- one verified per-project read snapshot reused by internal report services;
- CURRENT requires stable before/after source watermark plus registry/manifest/provenance;
- one transient API response envelope with scope, coverage, source results, existing completeness status, as-of, calculation version and bounded warnings;
- GET/read paths are strictly side-effect free;
- scheduled jobs use central PMO_Digest_Configurations and a distinct server-created service principal;
- request authorization failures are distinct from authorized project-source failures.

Coverage excludes unauthorized projects; authorized failed sources remain visible. Missing permissions for required composite sources deny the operation before any source open. Null/unavailable is not zero. No new schema, enum, KPI or module.

Next:
1. Complete endpoint/call-graph and scheduled-job descriptor inventory.
2. Map every security, coverage, consistency, partial-failure and side-effect regression case to API/service and expected open/read count.
3. Formalize deterministic watermark encoding against accepted Project_Event_Outbox/Event_Sequence contract.
4. Keep Employee_ID global uniqueness unproven until evidence is separately authorized.
5. Do not invent fan-out caps/TTL/age thresholds; require separately authorized MDB08 non-production measurement.
6. Keep MDB06 open until all exit criteria have evidence and owner acceptance.

Design-only boundaries unchanged: no source/tests/schema/workflow edits, test runs, live Sheets/Drive, triggers, email, snapshot capture, runtime/browser checks, performance measurements, merge, deployment, migration or cutover.


## Latest MDB06 checkpoint — regression traceability

Read matrix Section 15 and decision/risk register Section 12.

- MDB06-T01–T28 now specify authorization-before-open, no-leak, registry/metadata/manifest validation, module permission, same-project identity, one-read reuse, stable/changed watermark, partial coverage, null-vs-zero, no-false-average, no read-side schema mutation, ledger GET read-only, explicit reconciliation, snapshot idempotency, digest UNKNOWN, scheduled service principal, data minimization, Employee_ID gate and MDB08-only performance measurement.
- Existing snapshot, digest, schedule and workload tests are mapped for reuse. New multi-database context/aggregation tests are required. No tests run.
- New open findings F06-12 (snapshot GET can create/migrate tab/header) and F06-13 (Escalation GET uses mutation lock); total findings 13 open / 0 closed.

Next: verify every existing report endpoint and nested/background caller against this test matrix; finalize exact deterministic watermark encoding; check whether all response fields and status transitions are consistent with MDB02/MDB05; preserve design-only gate.


## Latest MDB06 checkpoint — deterministic watermark

Read metric matrix Section 16 and decision register Section 13. D25 specifies transient `OUTBOX_WM_V1`: verified metadata identity/manifest plus canonical SHA-256 digest of the complete ordered immutable Project_Event_Outbox mutation envelope. Exclude delivery-only fields; include Mutation_Status. Compute before/after source reads; CURRENT requires equal watermarks, unchanged registry/manifest, valid required data and no unresolved PREPARED/UNKNOWN/RECONCILIATION_REQUIRED events.

No schema additions or performance shortcuts. Full scan cost is unmeasured; MDB08-only authorized non-production measurement may justify later optimization. MDB07 must pin canonicalization and event-hash test vectors. Watermark does not detect out-of-band edits or create transaction isolation.

Next: finish endpoint/UI/background caller reconciliation, reconcile response envelope and digest/snapshot state transitions against MDB02/MDB03/MDB05, close Employee_ID evidence gate as unresolved if no permitted source proof exists, then conduct MDB06 internal consistency audit. Keep package open pending owner acceptance.


## Latest MDB06 evidence-gate note

- Employee_ID global uniqueness is NOT PROVEN/BLOCKED. No authorized complete live multi-database data audit was performed. Never merge cross-project workload by Employee_Name; person-level portfolio utilization stays incomplete/unavailable until proof.
- MDB02 specifies Event_Hash and a canonicalized immutable outbox envelope but not the exact Event_Hash algorithm/byte serialization. OUTBOX_WM_V1 includes stored Event_Hash in its outer SHA-256 digest; MDB07 must define/pin writer-reader Event_Hash semantics and vectors.
- Matrix Section 16.4 records this dependency. Do not treat outer watermark digest as proof that each stored Event_Hash is correct.


## Latest MDB06 UI RPC checkpoint

Read matrix Section 17 and decision register Section 15. The dashboard uses PMS_SERVER_RUN → apiDispatch → closed PMS_API_ALLOWLIST_ (login/logout explicit exceptions). Static inventory: 77 identifier-referenced APIs + 3 string-dispatched login/logout methods = 80 UI RPC methods. D26 requires a server-defined method schema/typed operation descriptor and server-created scope/context for each method. Client args can narrow filters only, never choose storage or authority. Dispatcher authentication does not replace endpoint page/assignment/module/action/registry/manifest/lifecycle gates.


## Latest MDB06 checkpoint — scheduled-job and side-effect lifecycle

Read matrix Section 18, decision/risk register Section 16, and session handoff Section 36.

- Scheduled digest status is read-only with current-user-limited trigger inventory. Schedule save is a multi-step privileged trigger/config/audit mutation that can partially complete.
- Scheduled worker is a background job, not browser RPC. Current Script Properties configuration and synthetic Administrator-shaped audit context are legacy behavior; target uses CENTRAL PMO_Digest_Configurations and a server-created scheduled principal, reauthorizing every scope/recipient/registry at run time.
- Snapshot history GET recomputes nested reports and can initialize/migrate schema; capture is explicit idempotent write.
- Escalation GET holds a WBS mutation lock and recursively calls alert/schedule APIs; target pure reads are lock-free and reuse one service context.
- Dispatch-ledger GET mutates stale PENDING to UNKNOWN; explicit reconciliation may commit before audit failure.
- T29 adds scheduler partial-commit/trigger-inventory assertions. F06-14 is open; 14 open / 0 closed.

Next: verify response DTO/status fields and scheduled configuration semantics against MDB02/MDB03/MDB05; run internal cross-document consistency audit; confirm 14 findings and T01–T29 everywhere. Do not start MDB07 implementation or run tests. Zero-cost and design-only constraints remain binding.


## Latest MDB06 checkpoint — internal consistency audit complete

Formal audit: `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md`.

- Cross-checked accepted MDB02–MDB05 ownership, authorization, lifecycle, V9/V2 schema, snapshot, digest and PPC_HEALTH_V1 contracts against MDB06.
- T29 now aligns to one bounded global scheduler and CENTRAL `PMO_Digest_Configurations`; no per-project triggers. Script Properties only global trigger identity/cursor/lock metadata. Existing Config_Status / Config_Error_Code represent configuration state.
- Design criteria pass for metric/source mapping, central-first authorization, partial/unavailable coverage and T01–T29 test specification. Fan-out numeric budgets remain deferred to separately authorized MDB08 non-production measurement.
- Employee_ID global uniqueness remains NOT PROVEN/BLOCKED; never merge by Employee_Name. Event_Hash writer/reader algorithm and canonicalization remain MDB07 prerequisite.
- Audit result: HOLD pending explicit owner acceptance. MDB06 remains Design Only; 14 findings open / 0 closed. Do not start MDB07, tests or live operations without the applicable authorization. Zero-cost policy remains binding.

## Latest owner decision — MDB06 accepted and closed (2026-12-26)


**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.

For continuation, preserve the open risks and dependencies above. MDB07 is not started or authorized by this acceptance alone.


## Latest continuation instruction — WP-MDB07 active, MDB07-01 pending test execution (2026-12-26)

The owner instructed continuation after MDB06 acceptance. Treat WP-MDB07 as **In Progress — Controlled Source/Mock Implementation**. First read `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and `WP-MDB07_IMPLEMENTATION_MATRIX.md`, then inspect the current branch head and the exact MDB07-01 diff.

MDB07-01 added:
- `SOURCE_CODE/MultiDatabaseManifest.gs` — pure V9 CENTRAL/PROJECT role manifest generation and canonical SHA-256 validation.
- `tests/multi_database_manifest.test.js` — deterministic Node regression specifications.
- Approved targets: CENTRAL V2 15 tabs / 222 headers / hash `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`; PROJECT V2 21 tabs / 373 headers / hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.

**Important:** the new regression tests are NOT RUN. Do not mark MDB07-01 complete until tests execute and pass at an identified head. Do not trigger GitHub Actions merely to report progress; preserve zero-cost/usage constraints. Existing `DatabaseSchema.gs` remains V8. Existing V7/462 assertions in two older tests are known source/test drift, not proof of V9 role correctness. Do not combine their repair with unrelated implementation.

After MDB07-01 verification, proceed to MDB07-02: deterministically define the immutable Project_Event_Outbox Event_Hash canonical representation, SHA-256 algorithm and known vectors for empty/committed/multiple/Unicode/null/timestamp/mutation-state cases. The writer and reader must share one implementation. Do not claim integrity verification before matching vector evidence. Then design typed context primitives and central-first authorization gates before any PROJECT open.

All work stays on `pms-multidb/project-isolated-databases`, zero-cost, without live Sheets/Drive operations, trigger/email/snapshot/ledger actions, browser/runtime testing, benchmark, migration, merge, deployment or cutover.


### MDB07-01 focused mock result — 2026-12-26

The actual V8 schema + role manifest source was executed in an isolated V8 compatibility harness with a mock SHA-256 service. The known `abc` vector passed; CENTRAL 15/222 and PROJECT 21/373 hashes matched the approved V2 values; PROJECT/CENTRAL PMO_Snapshots remained 14/18 fields; retired Client Presentation tables were excluded; contract tampering was rejected. No spreadsheet/Drive/property/cache/lock/network service calls were present in executable manifest code.

This is not native Node runner evidence and not Apps Script runtime validation. The repository Node test `tests/multi_database_manifest.test.js` is still NOT RUN; no Actions workflow was triggered. Keep MDB07-01 In Progress until native test execution and exact-head review.


## Latest checkpoint — MDB07-01 / MDB07-02 canonical helpers added (2026-12-26)

MDB07 is In Progress on the existing branch. Read `WP-MDB07_IMPLEMENTATION_MATRIX.md`, `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and `WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md`.

MDB07-01 role manifests: all seven checked-in assertions passed in an isolated compatibility harness. CENTRAL V2 is 15/222 with its accepted hash; PROJECT V2 is 21/373 with its accepted hash. Native Node runner remains NOT RUN because this environment could not resolve github.com for an exact branch checkout; Actions were not triggered.

MDB07-02 Event_Hash: added `ProjectEventIntegrity.gs` and eight checked-in regression cases, all passing in the compatibility harness. `PMS_EVENT_SHA256_V1` hashes the exact ordered immutable envelope with SHA-256/UTF-8/lowercase hex; details and pinned vectors are in the decision record. Outbox lifecycle/delivery fields are excluded from the event hash, while Mutation_Status remains part of the outer OUTBOX_WM_V1 digest. No schema additions.

The helpers are not yet wired to business mutation writers, central ingestion, or portfolio watermark readers. Future writer/reader code must call the shared canonicalizer and verifier. Next bounded work: audit the MDB03 finding map and implement central configuration plus typed server-side context primitives, with no PROJECT open before central authentication, assignment/permission and registry gates. Do not jump directly to bulk endpoint conversion or provisioning.

No live Sheets/Drive operations, data migration, trigger/email/snapshot/ledger action, runtime/browser verification, merge, deployment or cutover occurred.


## Latest checkpoint — MDB07-03 trusted context foundation added (2026-12-26)

New source/test: `SOURCE_CODE/MultiDatabaseContext.gs` / `tests/multi_database_context.test.js`. Decision: `WP-MDB07_CONTEXT_PRIMITIVES_DECISION.md`.

Ten checked-in context tests passed in the isolated compatibility harness. CENTRAL config is from `PMS_CENTRAL_SPREADSHEET_ID`, and the resolver validates exact V9/CENTRAL V2 physical tab/header structure. Contexts are frozen, private-branded and non-enumerable. PROJECT context factory checks matching ACTIVE/VERIFIED/SUCCEEDED registry, local V2 metadata, spreadsheet binding, terminal provisioning journal and same-project authorization evidence. Provisioning Operation_ID is checked independently from Last_Operation_ID because the latter may advance.

**Next:** implement the central-only authorization and registry reader plus fail-closed Project resolver. Tests must count PROJECT open calls and prove no open on unauthenticated/unauthorized/assignment-denied, missing/duplicate registry, SUSPENDED/FAILED/UNKNOWN/ACTIVATING, stale/unverified, wrong hash/metadata, missing terminal journal or mismatched project binding. The resolver must authorize before reading registry as designed and open only the exact Spreadsheet_ID returned by the validated unique CENTRAL registry row. No client Spreadsheet_ID, active-workbook fallback or Administrator bypass.

Native Node and Apps Script runtime remain untested; no live operation or Actions trigger occurred.


## Latest continuation checkpoint — MDB07-04 resolver added; final exact-head verification pending (2026-12-26)

MDB07-04 added `MultiDatabaseAuthorization.gs` plus `multi_database_authorization.test.js` and strengthened the branded auth evidence / registry binding checks in `MultiDatabaseContext.gs`.

The resolver reads CENTRAL auth, sessions, role policy, assignments, Projects, registry and operation journal through the branded CENTRAL context. It applies module/action and canonical assignment checks before any registry lookup; validates unique Project/registry/database/file/provisioning-operation identity, ACTIVE/VERIFIED/SUCCEEDED, V9/PROJECT V2 hash and journal chain; only then opens the exact server-stored Spreadsheet_ID. The local PROJECT manifest and exactly one metadata row are verified before returning a PROJECT context.

Important compatibility rules: use `hashToken_()`; User_ID wins where populated and email is fallback only for a legacy blank User_ID; Assignment_Status is authoritative over Is_Active; Provisioning_Operation_ID is separate from Last_Operation_ID; Admin still cannot bypass registry/lifecycle. The latest fixtures and tests include collisions, missing Project rows, journal fingerprint/operation type/activation identity and zero-open assertions.

**Do not mark MDB07-04 complete yet.** The final source and fixtures changed after earlier mock checks; the complete final suite must be rerun at exact HEAD. Native Node / Apps Script runtime remain untested. No Actions/live resources/runtime or migration was used. After verification and exact-head review, proceed to a single read-only endpoint/service conversion, not bulk CRUD migration.


## Latest MDB07-04 continuation instructions — 2026-12-26

Review the final source/test diff in `MultiDatabaseAuthorization.gs`, `MultiDatabaseContext.gs`, `multi_database_authorization.test.js` and `multi_database_context.test.js`. Resolver hardening now aligns token hashing with `hashToken_()`, uses canonical User_ID assignment precedence (email only for blank legacy User_ID), honours Assignment_Status over Is_Active, enforces global registry binding uniqueness across Project_ID / Project_Database_ID / Spreadsheet_ID / Provisioning_Operation_ID, and verifies one central Projects row plus the same-file activation/terminal journal chain. The project context requires branded server-side authorization proof.

The final full resolver suite has not yet been recorded as passed at exact HEAD after these last changes. Do not mark MDB07-04 complete until its complete checked-in regression file executes and passes; native Node and Apps Script runtime are separate untested evidence categories. Once the resolver suite is verified, convert one narrow read-only project endpoint/service and test a two-project Record_ID collision. Do not batch-migrate API handlers.


## Latest continuation checkpoint — MDB07-05 first read-only pilot (2026-12-26)

The exact active-branch compatibility run passed 46/46 checked-in cases: manifest 7, Event_Hash 9, context 11, authorization/resolver 13, first read-only service 6. Do not call this native Node or Apps Script runtime evidence.

Converted existing `apiGetProjectEmployeeDirectory(projectId)` in `SOURCE_CODE/Code.gs` to resolve CENTRAL authentication, require `Team_Workload.view`, resolve a server-selected PROJECT context and read only PROJECT-local `Team_Workload` via the explicit context reader. Existing `{ success, employees }` response and `index.html` caller stay unchanged. Two-project collision test reuses Assignment_ID and Employee_ID while confirming separate project-local responses.

Important caveat: global `apiDispatch` and direct-call wrappers still perform the legacy authentication pre-check before this method. This does not represent full gateway migration. Native Node, Apps Script runtime, browser, live Sheets/Drive remain untested; Actions not triggered.

Next bounded increment: inspect and select one further read-only endpoint with a single module/action permission and bounded table set, or first design the central-auth gateway transition if the legacy pre-check is a blocker. Do not batch-convert endpoints or generic CRUD.


## Latest continuation checkpoint — MDB07-05B Gantt pilot verified (2026-12-26)

The seven dedicated multi-database suites pass **58/58** in the isolated compatibility harness: manifest 7, Event_Hash 9, context 11, CENTRAL authorization/resolver 13, employee directory 6, explicit progress evidence 6, and Gantt 6. This is not native Node or Apps Script runtime evidence. No GitHub Actions were triggered.

Both existing read-only service pilots are converted:
- `apiGetProjectEmployeeDirectory(projectId)` uses `Team_Workload.view` and reads project-local Team_Workload.
- `apiGetGanttAndBaselines(projectId)` uses `Gantt_Chart.view`; it reads CENTRAL Projects and PROJECT-local Module, Activity, Task, Progress_Updates, Schedule_Dependencies and Project_Baselines.

A hidden legacy milestone-evidence dependency was removed from the Gantt path by injecting explicit evidence rows through `hasApprovedProgressEvidenceForTask_`, `getEffectiveTaskActualProgress_` and `buildProjectWbsProgressProjection_`. Explicit arrays are authoritative, invalid explicit evidence input fails closed, and omitted arguments preserve the legacy fallback for existing callers.

Both pilots have two-project local-ID collision coverage. The Gantt response surface and permission contract remain unchanged. The existing global `apiDispatch` / direct-call legacy authentication pre-check remains a transition dependency; do not infer global gateway migration.

A broader `progress_measurement_contract.test.js` compatibility run returned 10/12: two assertions still expect schema V7 and V2-to-V7 migration labels. Do not describe that suite as passing. The focused Gantt assertion in `project_progress_integrity.test.js` passes; the full project-integrity suite was not conclusively rerun due unrelated source/harness dependencies.

Native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge and deployment remain unverified/not performed.

**Next bounded increment:** inspect one further read-only service and its full helper/table dependency graph, or separately design the legacy global-auth gateway transition. Do not combine these workstreams and do not bulk-convert APIs. Read the two new MDB07 decision records before continuing.


## Latest continuation checkpoint — MDB07-05C WBS/schedule pilot verified (2026-12-26)

Three read-only service pilots now use the CENTRAL-authenticated PROJECT resolver:
- `apiGetProjectEmployeeDirectory`: `Team_Workload.view`; PROJECT `Team_Workload`.
- `apiGetGanttAndBaselines`: `Gantt_Chart.view`; CENTRAL `Projects`; PROJECT `Module`, `Activity`, `Task`, `Progress_Updates`, `Schedule_Dependencies`, `Project_Baselines`.
- `apiGetProjectWbsAndSchedule`: `WBS_Schedule.view`; CENTRAL `Projects`; PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies`, `Progress_Updates`.

For Gantt/WBS, milestone evidence rows are explicitly loaded from PROJECT `Progress_Updates`. WBS now reuses `progressProjection.activityProgressById` for Task values rather than calling the evidence helper a second time. The legacy fallback remains only for unconverted callers that omit the optional rows argument.

All eight dedicated multi-database suites pass **64/64** in the isolated V8 compatibility harness. This is not native Node or Apps Script runtime evidence; Actions were not triggered. The broader `progress_measurement_contract.test.js` compatibility attempt remains 10/12 because two assertions expect old schema V7 migration labels; don't claim it passes. Full project-progress-integrity suite not conclusively run; only its focused Gantt assertion passed.

The existing global `apiDispatch` and direct-call wrapper still perform the legacy auth pre-check. Do not infer global gateway migration. Native runtime, browser, live Script Properties/Sheets/Drive, migration, merge, deployment and cutover remain untested/not performed.

**Next bounded increment:** continue the read-only endpoint inventory and choose one small service only after tracing its entire helper/table dependency graph. The global auth gateway is a separate design decision; do not combine with another endpoint conversion or bulk-convert APIs.


## Next bounded audit — legacy RPC authentication gateway transition

Before converting another service, read `WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`. Project Overview, Project Register and Schedule Risk are deferred for dependency/coverage reasons. Team Workload is blocked by unresolved global Employee_ID uniqueness and the MDB06 no-name-merge gate.

The next bounded activity is a static audit/design of the global `apiDispatch` / direct-call authentication wrappers: exact call order, bearer token context, login/logout exceptions, allowlist, page/module/action checks and how CENTRAL auth can be established before any PROJECT access. Do not modify the gateway in that audit step. Do not batch-convert endpoint handlers at the same time. The separate implementation increment requires its own reviewed decision and tests.

Current three service pilots remain verified at source/mock level. The dedicated multi-database suite total is 64/64 compatibility PASS; native Node, Apps Script runtime, browser, live Google resource operations, Actions and deployment remain untested/not performed.


## Latest continuation checkpoint — global RPC auth gateway audit complete (2026-12-26)

Three project read-only endpoints are now context-bound and tested: employee directory, Gantt/baselines and WBS/schedule. Eight dedicated multi-database suites pass 64/64 in the isolated compatibility harness; this is not native Node or Apps Script runtime evidence.

The next bounded target is documented in `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`. The legacy `apiDispatch` and direct wrappers still authenticate through `getCurrentUserContext_()` and `getMasterSpreadsheet_()`, which currently use `SpreadsheetApp.getActiveSpreadsheet()`. The converted endpoints then perform a second CENTRAL auth/resolver pass. Other legacy discrepancies include duplicate token-hash acceptance, swallowed assignment-source errors, email-over-User_ID assignment matching, and runtime `ensureHybridAuthTables_()` calls during login.

**Do next:** prepare the focused gateway transition design and tests, not code conversion yet. Define one private CENTRAL authenticated request context per dispatch; exact unique session validation; fail-closed Users/Role_Permissions/Project_Assignments reads; preserved allowlist/login/logout exceptions and endpoint-specific authorization; no active workbook fallback; clean request-context teardown; and zero PROJECT opens on all auth/permission failures. Do not weaken or remove direct-call guards. Keep gateway implementation separate from further endpoint conversion. No gateway source changes have been made.


## Next implementation gate — MDB07-06 global RPC gateway transition

The static audit and target plan are complete:
- `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`
- `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`

Do not start by changing `getMasterSpreadsheet_()` or generic `getTableRecords_()`. That would redirect unconverted project-owned domain reads into CENTRAL and break storage ownership. Do not remove authentication wrappers or endpoint-specific permission checks.

The proposed implementation is split into MDB07-06A (central request principal per authenticated dispatch), 06B (password/Google login and logout session lifecycle in CENTRAL with no runtime schema repair), 06C (method-level allowlist/page/module/action authorization inventory), and 06D (reuse the request context in the three existing pilots). First create focused tests for dispatcher allowlist, success/failure context cleanup, active-workbook non-use, strict unique session, assignment-source fail-closed and permission checks. Then make the smallest source increment. No bulk rewrite and no fourth endpoint conversion in the same step.

Current three read-only pilots have 64/64 dedicated multi-database compatibility cases passing. Native Node, Apps Script runtime, browser, live Google resources, Actions and production deployment remain untested/not performed.


## Latest continuation checkpoint — MDB07-05D Project Register pilot and Team Workload identity audit (2026-12-26)

The selected ten-suite compatibility set passes **75/75** in the isolated V8 harness with mocked Node and Apps Script APIs:
- V9 manifest 7
- Event_Hash 9
- CENTRAL/PROJECT context 11
- CENTRAL authorization/resolver + page-helper case 14 selected
- employee directory 6
- explicit progress-evidence context 6
- Gantt/baseline 6
- WBS/schedule 6
- Project Register 6
- dedicated page-access helper 4

The authorization test file contains additional older current-user/`apiDispatch` cases. Six were excluded from this selected total because the compatibility harness does not model their full dispatcher/cache runtime. They remain a separate verification item; do not state that the entire auth test file is passing.

Four read-only project services are converted:
1. `apiGetProjectEmployeeDirectory(projectId)` — CENTRAL auth + `Team_Workload.view`; reads only PROJECT Team_Workload.
2. `apiGetGanttAndBaselines(projectId)` — CENTRAL auth + `Gantt_Chart.view`; CENTRAL Projects and PROJECT Module/Activity/Task/Progress_Updates/Schedule_Dependencies/Project_Baselines.
3. `apiGetProjectWbsAndSchedule(projectId)` — CENTRAL auth + `WBS_Schedule.view`; CENTRAL Projects and PROJECT Module/Activity/Task/Schedule_Dependencies/Progress_Updates.
4. `apiGetProjectRegisterData(filters)` — CENTRAL `Project_Register` page gate, assigned-project filtering, then one `WBS_Schedule.view` PROJECT resolver per visible project; per-project Module/Activity/Task/Progress_Updates and explicit null/status for unavailable progress.

New `assertPmsPageAccess_()` requires a branded/frozen CENTRAL-derived user context and a true page key. Project Register preserves its response shape/archive filter and does not substitute zero for unavailable progress.

The Team Workload cross-project resource rollup was audited and NOT converted. It merges by local Employee_ID or Employee_Name; global Employee_ID uniqueness is unproven. See `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`. Do not change the identity semantics or add a Person registry without a separate accepted decision.

The separate progress contract compatibility suite is 10/12 because two assertions expect stale schema V7/migration identifiers. Native Node, Apps Script runtime, browser, live Sheets/Drive/Script Properties, Actions, migration, merge, deployment and cutover remain untested/not performed.

**Next bounded step:** first establish a runtime-faithful execution path for the six older current-user/`apiDispatch` tests, then decide whether the global auth gateway transition is ready for its own design increment. Do not bulk-convert additional endpoints. Keep Team Workload blocked until a global person-identity contract is proven/accepted.


## Authorization / API dispatcher verification correction — 2026-12-26

The previous checkpoint's six-test exclusion is superseded. The isolated harness now emulates Apps Script's shared global namespace across .gs files. The full `multi_database_authorization.test.js` suite passes **20/20**, including all current-user and `apiDispatch` tests. The issue was only the harness compiling source files into isolated function scopes instead of resolving cross-file globals.

The complete selected ten-suite multi-database set is **81/81**: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch 20, employee directory 6, progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6, page access 4. This is mocked compatibility evidence, not native Node or deployed Apps Script runtime verification.

The Team Workload endpoint remains blocked pending a global person-identity decision. Do not merge by Employee_Name and do not assume Employee_ID is globally unique. Do not bulk-convert endpoints. Keep live Sheets/Drive, Script Properties, migration, merge, deployment and cutover outside scope until their separate approval gates.


## Latest hardening checkpoint — request-scoped CENTRAL context reuse (2026-12-26)

`getOrCreatePmsCentralRequestContext_()` now reuses the branded/frozen CENTRAL/principal context created by `apiDispatch` or the direct-call guard. If no context exists, it performs trusted CENTRAL resolution, authenticates the current token, sets the request context and verifies it is available. The helper fails closed when context setup does not complete.

All four converted read services use this helper. This prevents redundant CENTRAL open/authentication work and ensures each service's project authorization uses the same principal already authenticated at the RPC boundary.

Validation:
- Request-context helper: 6/6
- Authorization/current-user/API dispatch: 21/21, including a test proving same-context reuse and exactly one CENTRAL spreadsheet open
- Four read-only service suites: 24/24
- Full eleven-suite selected compatibility run: **88/88**

The remaining suites are manifest 7, Event_Hash 9, context 11, progress evidence 6, page access 4. This is mocked V8 compatibility execution with a shared-global Apps Script shim, not native Node or deployed Apps Script runtime.

The Team Workload endpoint remains blocked until its cross-project Employee_ID/Person_ID identity contract is established. No live Sheets/Drive/Script Properties, migration, merge, deployment or cutover has occurred.


## Latest continuation checkpoint — MDB07-06C allowlist inventory complete (2026-12-26)

The current source state has 06A (CENTRAL dispatcher request context), 06B (CENTRAL login/logout and auth storage), and 06D (four read-only services reusing the dispatcher context) implemented and compatibility tested. 06C static allowlist inventory is now complete and regression guarded.

- 81/81 public dispatcher allowlist names resolve across 12 source modules.
- Authorization grouping: 42 module/action, 16 composite module/action, 5 Administrator, 11 database-transfer Administrator, 4 PROJECT resolver, 2 authenticated bootstrap/session and 1 Google credential login exception.
- Non-allowlisted public surface: dispatcher/password login/logout lifecycle exceptions, public tokenized deck endpoint, and the legacy `apiPreviewDatabaseImportFromGoogleSheet` alias. That alias has no UI references, delegates to an Administrator-gated allowlisted method, and is preserved pending a separate compatibility decision.
- New allowlist static regression suite: 8/8.
- Current 15-suite MDB07 selected compatibility set: **118/118**.

All results are isolated compatibility/mock evidence, not native Node or deployed Apps Script runtime evidence. No browser, live Google operation, Actions or deployment occurred.

**Next bounded task:** audit and convert only the CENTRAL-owned display-data reads inside `apiGetBootstrapData` (System_Settings, Users and Project_Assignments) to explicit CENTRAL context reads. Keep its existing response contract, privacy/redaction rules and `Users_Admin.view` gating. Do not redirect generic `getTableRecords_` or `getCachedTableRecords_` globally. Keep the non-allowlisted import-preview alias as a separate open compatibility decision.


## Latest continuation checkpoint — MDB07-07A bootstrap CENTRAL-read conversion complete (2026-12-26)

`apiGetBootstrapData()` now reads the CENTRAL-owned `System_Settings`, `Users`, `Project_Assignments` and `Auth_Credentials` tables using one existing request-scoped CENTRAL context. `Users_Admin.view` still gates Users/Assignments/Credentials. The response shape, safe setting allowlist, user-field redaction and assignment/password-login display behavior are preserved. The function contains no generic/cache reader fallback.

Regression: bootstrap 5/5, User Admin storage path 4/4, authorization 21/21, allowlist inventory 8/8. Changed source/test syntax checks pass. Selected MDB07 suite baseline: **123/123 across 16 suites**, all compatibility/mock execution. Native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge and deployment remain untested/not performed.

**Next bounded task:** statically audit one narrow read-only endpoint whose full storage/helper set is owned by a single PROJECT database; identify its page/module/action gate, exact table ownership, UI caller and hidden helper reads before conversion. Avoid portfolio-wide or composite sources. Keep Team Workload blocked by the unresolved cross-project person identity contract. Keep `apiPreviewDatabaseImportFromGoogleSheet` unchanged pending external compatibility confirmation. Do not redirect generic readers.


## Latest continuation checkpoint — MDB07-07B reference-name service verified (2026-12-26)

Five read-only project endpoints are now context-bound:
- Employee directory — `Team_Workload.view`
- Gantt/baselines — `Gantt_Chart.view`
- WBS/schedule — `WBS_Schedule.view`
- Project Register — `Project_Register` page gate plus per-project resolution
- Project Reference Names — `Team_Workload.view` checked before `WBS_Schedule.view` resolver

The reference-name endpoint reads CENTRAL Projects and only PROJECT Module, Activity, Task and Team_Workload. It retains the details-modal UI caller and response shape. Six focused tests pass, including two-project ID collisions and no detail read on permission/registry failure. The allowlist suite still passes 8/8 and now classifies this as the fifth PROJECT resolver endpoint.

Bootstrap now uses explicit CENTRAL context reads for System_Settings, Users, Project_Assignments and Auth_Credentials; its five focused tests pass. Current selected MDB07 baseline: **129/129 across 17 suites**, all isolated compatibility/mock tests. Native/runtime/browser/live/Actions remain untested.

Next bounded task: static audit one more read-only service with a strictly bounded single-project table set. Avoid composite/portfolio fan-out. Keep `apiPreviewDatabaseImportFromGoogleSheet` unchanged pending external compatibility confirmation. Do not change generic table readers globally.


## Latest continuation checkpoint — MDB07-07C Client Project Options CENTRAL read (2026-12-26)

The Client project selector endpoint `apiGetClientProjectOptions()` now uses the existing request-scoped CENTRAL context and reads CENTRAL `Projects` through `getPmsContextTableRecords_()`. Existing Client-only role restriction, Projects.view check, assignment filter/recheck, archived-project exclusion, response structure, selected fields and UI caller are unchanged. The endpoint does not open any PROJECT database.

- Source commit: `fb8409d709a325e2d9c60c504eda0287455e7299`.
- Checked-in test commit / source-test checkpoint: `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`.
- New test file: `tests/multi_database_client_project_options_read_service.test.js` (seven Node test cases).
- Eight deterministic behavior checks against the committed endpoint source passed in an isolated V8 compatibility harness.
- Native Node execution of the checked-in test file: NOT RUN. The environment could not resolve `github.com` for repository checkout. No Actions run was returned.
- The prior 129/129 selected MDB07 baseline is historical and was not rerun cumulatively at this head.
- No live Apps Script, browser, Script Properties, Sheets, Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit one more narrowly bounded read-only service. Trace the exact UI caller, permission/page/action gates, all direct and hidden helper reads, table ownership, response contract and cross-project implications. Do not batch-convert, reroute generic readers globally, change Team Workload identity semantics, or remove the public import-preview alias. Keep zero-cost and branch isolation.


## Latest continuation checkpoint — MDB07-07D Progress and Weekly Reports PROJECT read (2026-12-26)

`apiGetProgressAndWeeklyReports(projectId)` has been converted to the trusted request-scoped CENTRAL context and registry-selected PROJECT context. It reads CENTRAL `Projects`; PROJECT `Progress_Updates`, optional `Weekly_Reports`, `Module`, `Activity` and `Task`. Existing Progress.view / WBS_Schedule.view checks, optional Weekly_Reports.view, UI caller, response shape, Project Team Member log filtering and progress calculation behavior are preserved.

The endpoint now passes the PROJECT-local Progress_Updates snapshot explicitly into both `buildProjectWbsProgressProjection_()` and `getEffectiveTaskActualProgress_()`, closing the hidden legacy active-workbook progress-evidence fallback. Blank/whitespace Project_ID is rejected before context creation; duplicate CENTRAL Project_ID rows fail closed.

- Source commit: `8e90623100893bdaa589c3c4d5d1342142925609`.
- Test commit / source-test checkpoint: `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`.
- New test file: `tests/multi_database_progress_weekly_reports_read_service.test.js` (nine Node test cases).
- Ten deterministic behavior checks against committed endpoint source passed in an isolated V8 compatibility harness.
- Checked-in Node tests and native Node runner: NOT RUN. GitHub checkout could not resolve `github.com`; no Actions run was returned.
- Prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No Apps Script runtime, browser, live Sheets/Drive/Script Properties, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit one additional read-only service and trace its full UI caller, permissions, direct/hidden helper reads, storage ownership, and cross-project implications. Select one conversion only if its entire boundary is proven. Do not batch-convert endpoints, redirect generic readers globally, alter Team Workload identity semantics, or remove the public import-preview alias. Keep zero-cost and branch isolation.


## Latest continuation checkpoint — MDB07-07E User Administration CENTRAL read (2026-12-26)

`apiGetUsersList()` now reads `Auth_Credentials`, `Project_Assignments` and `Users` only through the same request-scoped CENTRAL context. The existing `Users_Admin.view` check remains first and denies before context creation/table reads. Active credential logic, assignment grouping/deduplication, explicit safe-field projection, actor field, response structure and existing UI callers are unchanged. No PROJECT database is opened.

- Source commit: `88c5104314f48b615efadb639692e932fcab8cdb`.
- Test commit / source-test checkpoint: `9fa7a119de42e6500c33d96a21193b6a91d73e75`.
- New test file: `tests/multi_database_users_admin_central_read_service.test.js` (seven Node test cases).
- Seven deterministic behavior checks against committed endpoint source passed in an isolated V8 compatibility harness.
- Checked-in Node tests and native Node runner: NOT RUN. Checkout could not resolve `github.com`; no Actions run was returned.
- Prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit one additional read-only service and trace its UI caller, permission gates, direct/hidden helper reads, exact CENTRAL/PROJECT table ownership, response behavior and cross-project implications. Do not batch-convert, redirect generic readers globally, alter Team Workload identity semantics, or remove the public import-preview alias. Keep zero-cost and branch isolation.


## Latest continuation checkpoint — MDB07-07F Role Access Administration CENTRAL read (2026-12-26)

`apiGetRoleAccessAdminData(projectId)` now reads `Role_Permissions` and `Users` through the same request-scoped CENTRAL context. Existing Projects.view authorization, Administrator/global-viewer determination, non-Administrator empty privileged arrays, sensitive-field redaction, current-user/role metadata, response contract and UI caller remain unchanged. No PROJECT database is opened.

- Source commit: `2e24b828d34933e1864cd0391a86f336ddc4c8d2`.
- Test commit / source-test checkpoint: `bb698f483a6defddeab5887cefca3ce63dfa5c44`.
- New test file: `tests/multi_database_role_access_admin_central_read_service.test.js` (six Node test cases).
- Six deterministic behavior checks against committed endpoint source passed in an isolated V8 compatibility harness.
- Checked-in Node tests and native Node runner: NOT RUN. Checkout could not resolve `github.com`; no Actions run was returned.
- Prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

### Deferred Alert Thresholds candidate

`apiGetAlertThresholdsData()` was statically audited but deliberately not converted. It aggregates multiple visible projects, reads project-local Team_Workload through legacy active-workbook helpers, and merges people by `Employee_ID || Employee_Name`. The accepted global identity contract is not proven; the endpoint also requires portfolio coverage/provenance handling. See `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md`. Do not treat it as a single-Project read or merge by name.

**Next bounded action:** audit one additional CENTRAL-only or single-Project read service with complete UI/helper/permission/storage trace. Do not batch-convert or reroute generic readers globally.


## Latest continuation checkpoint — MDB07-07G Project Overview composite read (2026-12-26)

`apiGetProjectOverviewData(projectId)` is now converted to typed CENTRAL/PROJECT reads. CENTRAL owns `Projects`; the selected PROJECT database owns `Module`, `Activity`, `Task`, `Progress_Updates`, `Deliverables`, `Risks`, `Issues`, `Milestones`, `Weekly_Reports`, and conditionally `Approvals`.

- Source commit: `8fb6c66c62e4e476fcd7fb1a94262bc5590729e6`.
- Test commit / source-test checkpoint: `31e0dea30dc541022160859db68f11b2b7990797`.
- New test file: `tests/multi_database_project_overview_composite_read_service.test.js` (twelve Node test cases).
- Twelve deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness, including preservation of legacy `yyyy-MM-dd` date serialization.
- Checked-in Node test file and native Node runner: NOT RUN. No Actions run was returned; native checkout remains unavailable due GitHub DNS resolution.
- Existing Projects.view and composite source-view checks remain before PROJECT resolution; blank Project_ID is rejected before context creation.
- PROJECT-local Progress_Updates snapshot is passed explicitly to the progress projection, preventing hidden generic-reader fallback. Approvals remains conditional on Administrator or Approvals.view.
- Existing UI caller and response contract are unchanged. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** audit one additional read-only service end-to-end before selecting another conversion. Do not batch-convert, redirect generic readers globally, or alter the deferred Alert Thresholds identity/portfolio blocker.


## Latest continuation checkpoint — MDB07-07H Project Module Report read/export (2026-12-26)

`apiGetProjectModuleReportData(projectId, moduleKey)` now reads CENTRAL `Projects` and the selected report source from the registry-selected PROJECT context. Existing module view/export gates and the Project Progress WBS_Schedule.view gate remain before PROJECT resolution. The supported module map, report response, and UI export/print caller are unchanged.

- Source commit: `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5`.
- Test commit / source-test checkpoint: `4208742d9a7ae5510ebcede2ea2414e9c9874d5d`.
- New test file: `tests/multi_database_project_module_report_read_service.test.js` (twelve Node test cases).
- Twelve deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Checked-in Node test file and native Node runner: NOT RUN. No Actions run was returned.
- Project Progress preserves the full PROJECT Progress_Updates evidence snapshot for calculations while applying the existing Team Member filter only to report rows.
- Procurement/Financial normalization now uses the PROJECT V2 manifest-derived contract instead of the legacy active-workbook storage-contract helper. Alias normalization and mutation lock remain. Date-valued source fields retain legacy `yyyy-MM-dd` serialization.
- No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit one additional read-only service and trace its full UI/helper/permission/storage dependencies. Do not batch-convert or redirect generic readers globally.


## Latest continuation checkpoint — MDB07-07I Portfolio multi-Project context aggregation (2026-12-26)

`apiGetPortfolioData(filters)` now reads CENTRAL `Projects` and resolves each visible Project independently for PROJECT-owned Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables.

- Source commit: `cd4d2eecafa954d6354412d0b67b83d9873d717f`.
- Test commit / source-test checkpoint: `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b`.
- New test file: `tests/multi_database_portfolio_project_context_aggregation.test.js` (fourteen Node test cases).
- Fourteen deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Existing Portfolio.view/composite permission gates, assignment scope, filters, archive behavior, KPI formulas, progress semantics and response shape are preserved. Duplicate CENTRAL IDs fail closed.
- Each Project's own Progress_Updates evidence is passed explicitly to its WBS projection. Project resolution or required source-read failure aborts the aggregate to prevent partial/understated KPIs.
- includeArchived is normalized once for both privilege gate and filtering. Date-valued records retain legacy `yyyy-MM-dd` serialization.
- Checked-in Node test file and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** audit the Executive Dashboard and Team Workload cross-Project aggregations, especially source coverage and employee identity. Do not merge employees by name or assume Employee_ID is globally unique.


## Latest continuation checkpoint — MDB07-07J typed context reader Date compatibility (2026-12-26)

`getPmsContextTableRecords_()` in `SOURCE_CODE/MultiDatabaseAuthorization.gs` now formats Date-valued cells to the legacy `yyyy-MM-dd` representation using the Apps Script project time zone. This preserves the serialization behavior of the legacy generic reader for all typed-context endpoints. Non-Date values, blank-row omission, physical row indexes, role ownership and exact header validation remain unchanged.

- Source commit: `cc227ca390180067e64ae645d273aceb95169347`.
- Test commit / source-test checkpoint: `89580fee41b4a98983ee3edecc6727eabc313771`.
- New test file: `tests/multi_database_context_reader_date_serialization.test.js` (eight Node test cases).
- Eight deterministic behavior checks passed against committed reader source in an isolated V8 compatibility harness.
- Checked-in Node test file and native Node runner: NOT RUN. No Actions run was returned.
- No Apps Script runtime, browser, live Google resources, migration, merge, deployment or cutover operation occurred.

### Deferred cross-Project dashboards

`WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md` records the blockers for `apiGetTeamWorkloadData()` and `apiGetExecutiveDashboardData()`: multi-Project Team_Workload aggregation, unresolved global employee identity, and (for Executive Dashboard) legacy Phase 10/11 active-workbook helper dependencies. Do not merge by Employee_Name or assume Employee_ID is globally unique.

**Next bounded action:** statically audit one remaining read-only service (e.g. Schedule Risk or Cross-Module Work) and trace UI, authorization, source coverage, project contexts and response compatibility before conversion.


## Latest continuation checkpoint — MDB07-07K Schedule Risk multi-Project read (2026-12-26)

`apiGetScheduleRiskData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Activity, Task, Milestones, Deliverables and Permits. activeProjectId remains a focus marker and does not narrow the visible portfolio scan.

- Source commit: `2d6e6d52239567afffde0bdaa3fbc7434077fc10`.
- Test commit / source-test checkpoint: `38dffc1c0caca8730c9175a4316ce5310d245bac`.
- New test file: `tests/multi_database_schedule_risk_project_context.test.js` (thirteen Node test cases).
- Thirteen deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Existing privileged management, Projects.view and composite source-view checks remain. Duplicate CENTRAL IDs fail closed. Required resolution/read failures propagate.
- Existing lookahead, date-event/fallback/actual-date, status, permit, sorting, counts, digest and response behavior remain.
- Checked-in Node tests and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** audit `apiGetCrossModuleWorkData()` end-to-end before selecting a conversion. Do not batch-convert Schedule Risk and Cross-Module Work together.


## Latest continuation checkpoint — MDB07-07L Cross-Module Work multi-Project read (2026-12-26)

`apiGetCrossModuleWorkData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Activity, Milestones, Deliverables and Permits.

- Source commit: `575db35f25ba528726ccee1f92a9afcfb317e7fa`.
- Test commit / source-test checkpoint: `55779c41589e75c4acd51388a86e261364be6ff6`.
- New test file: `tests/multi_database_cross_module_work_project_context.test.js` (thirteen Node test cases).
- Thirteen deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Existing privileged management, Projects.view and composite source-view checks remain. Duplicate CENTRAL IDs fail closed. Required source-read failures propagate.
- Existing global-viewer/assigned visibility, activeProjectId behavior, module mapping, date/owner/progress selection, done-status/risk-state calculations, lookahead and response shape remain.
- Checked-in Node tests and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit another remaining read-only service, including the complete UI caller, permission gates, hidden helper reads, source ownership and response behavior. Do not batch-convert.


## Latest continuation checkpoint — MDB07-07M Procurement and Financial Project read (2026-12-26)

`apiGetProcurementFinancialData(projectId)` now reads Procurement_Logistics, Financial_Monitoring and Module only from the registry-selected PROJECT context. Existing Procurement_Logistics.view and Financial_Monitoring.view gates remain before resolution; blank/whitespace Project_ID is rejected before authorization.

- Source commit: `8c03a3d8af60dd0de1581418a28bd6d0503aba70`.
- Test commit / source-test checkpoint: `b5de8bf6a767265823ade8740713523b05bdfd63`.
- New test file: `tests/multi_database_procurement_financial_project_read.test.js` (twelve Node test cases).
- Twelve deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Phase 10 contracts are derived from the PROJECT V2 role manifest; shared `getPhase10WriteCompatibility_()` accepts an optional supplied contract while legacy callers remain compatible. Existing Phase 10 lock remains; schema diagnostics retain physical row indexes.
- Existing financial/procurement calculations, aliases, module filtering, response and permission fields remain.
- Checked-in Node tests and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit `apiExportPhase10ReconciliationReport(projectId)` independently. Do not batch-convert it with the read endpoint.


## Latest continuation checkpoint — MDB07-07N Phase 10 reconciliation CSV PROJECT export (2026-12-26)

`apiExportPhase10ReconciliationReport(projectId)` now resolves the selected PROJECT context after Procurement_Logistics.view and Financial_Monitoring.view checks. It reads Procurement_Logistics and Financial_Monitoring through typed PROJECT reads only.

- Source commit: `49dd71efb781c6efd019fb1639161b6f7360814b`.
- Test commit / source-test checkpoint: `f27be6cfe3604d2169b2906ea602bcb448a5c526`.
- New test file: `tests/multi_database_phase10_reconciliation_project_export.test.js` (ten Node test cases).
- Ten deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Phase 10 contracts derive from the PROJECT V2 role manifest; lock remains; physical row indexes remain for diagnostics.
- Existing reconciliation issue classifications, metadata-only CSV privacy, escaping, row count, truncation/example cap and response fields remain. Blank/whitespace Project_ID fails before authorization; required read failures propagate.
- Checked-in Node tests and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit another read-only endpoint and all its UI/helper/permission/storage dependencies. Do not batch-convert.


## Latest continuation checkpoint — MDB07-07O Scoped CSV export context binding (2026-12-26)

`apiExportScopedDatasetCsv(datasetKey, projectId)` now uses typed contexts for all four supported keys:
- workload: selected PROJECT Team_Workload
- procurement: selected PROJECT Procurement_Logistics
- financials: selected PROJECT Financial_Monitoring
- portfolio: CENTRAL Projects plus each visible PROJECT's Module, Activity, Task and Progress_Updates

- Source commit: `1719fb2e7c758dee820a5ed39229a8c1bcd40e98`.
- Test commit / source-test checkpoint: `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`.
- New test file: `tests/multi_database_scoped_csv_export_contexts.test.js` (fourteen Node test cases).
- Fourteen deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness.
- Existing permission/audit labels, filenames, row filters, CSV headers and response behavior remain. Portfolio progress evidence is project-local; duplicate CENTRAL IDs fail closed; required source failures abort export preparation.
- CSV serialization still precedes success audit; audit persistence failure remains explicitly uncertain and not verified.
- Checked-in Node tests and native Node runner: NOT RUN. No Actions run was returned. No live Apps Script, browser, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next bounded action:** statically audit `apiGetSystemReadinessStatus()` independently, especially the distinction between CENTRAL database readiness and project-local database readiness. Do not convert operational diagnostics as if they were ordinary business-data reads.


## System Readiness role-aware audit — 2026-12-26

`apiGetSystemReadinessStatus(activeProjectId)` was audited and deliberately deferred. It still validates a single active workbook against the legacy V8 schema and does not inspect the selected PROJECT database. The flat tab inventory and single spreadsheet name/ID require a role-aware CENTRAL/PROJECT response and UI decision. Do not replace the active workbook with CENTRAL and call the result whole-system readiness. Keep Apps Script trigger/digest checks separate from database-role readiness.

See `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md`. No source/UI changes were made.

**Next bounded action:** audit another business-data endpoint, preserving the one-endpoint-at-a-time rule. System Readiness remains deferred until its separate diagnostic contract is approved.


## Latest continuation checkpoint — Executive Dashboard portfolio read audit (2026-12-26)

The audit of `apiGetExecutiveDashboardData(activeProjectId)` is complete and the endpoint is deliberately deferred. Although the UI passes the active Project_ID, the endpoint aggregates all visible Projects. It still uses legacy active-workbook readers for CENTRAL Projects and PROJECT-owned Team_Workload, financial, procurement, progress, weekly report and WBS data. It deduplicates employees by `Employee_ID || Employee_Name`; neither global Employee_ID uniqueness nor name-based identity is safe. Its progress calculation also omits explicit per-Project Progress_Updates evidence, and Phase 10 schema inspection is still active-workbook based.

- Audit document: `DOCUMENTATION/WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`.
- Existing Projects.view/composite permissions and optional financial/procurement view gates were reviewed; no permission changes made.
- Project Register candidate was checked and already uses typed CENTRAL/PROJECT contexts, explicit local progress evidence, duplicate-ID fail-closed behavior and explicit unavailable states; no duplicate conversion made.
- No source/UI/schema/test/live-data changes; no tests or runtime verification were run.

**Next:** audit one bounded read service at a time. Executive Dashboard, Team Workload and Alert Thresholds remain deferred until identity and portfolio completeness/provenance decisions are accepted. Do not change generic readers globally.


## Latest continuation checkpoint — Bootstrap CENTRAL context audit (2026-12-26)

`apiGetBootstrapData()` is already CENTRAL-context-bound and does not require conversion. Its authentication path resolves the branded CENTRAL/principal request context; Users, Auth_Sessions (bearer path), Role_Permissions and Project_Assignments are read through typed context readers. System_Settings is read from CENTRAL and only `enable_financial_module` is exposed to the browser. The optional Users_Admin.view user list is redacted; Auth_Credentials contribute only a boolean `Has_Password_Login`. The UI rejects stale bootstrap callbacks when request sequence, sign-out state or token continuity changes.

- Audit: `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`.
- No source, UI, permission, schema or test changes; static inspection only.
- The older `buildAuthenticatedUserContext_()` generic-reader helper is outside this endpoint path; inspect its callers independently before modifying it.

**Next:** continue one bounded endpoint audit at a time. Keep Executive Dashboard, Team Workload and Alert Thresholds deferred until cross-Project identity and portfolio provenance contracts are accepted. Do not change generic readers globally.


## Latest continuation checkpoint — MDB07 Project Employee Directory read audit (2026-12-26)

`apiGetProjectEmployeeDirectory(projectId)` is already PROJECT-context-bound and requires no source conversion. It obtains the request-scoped CENTRAL/authenticated context, resolves the selected Project using the `Team_Workload.view` authorization gate and trusted registry/provisioning checks, asserts PROJECT context, then reads only PROJECT `Team_Workload` through the typed context reader. The endpoint filters to the requested Project and returns a minimal autocomplete projection. Employee-name grouping is local to that one Project; no cross-Project identity merge occurs.

The UI caller lazily loads responsible-person suggestions, validates the response shape, rejects late responses after Project switching, clears malformed stale suggestions and permits retry. Existing F61 frontend tests cover these behaviors; they were reviewed but not executed. Same-name employees within a single Project still collapse to one autocomplete suggestion under the existing display behavior; no change was made.

- Audit: `DOCUMENTATION/WP-MDB07_PROJECT_EMPLOYEE_DIRECTORY_READ_AUDIT.md`.
- No source/test/permission/schema/data changes. No runtime, browser, Actions or live Google validation.

**Next bounded action:** inspect only remaining non-context-bound read services with full UI, permission, helper and storage trace. Do not repeat already-context-bound endpoints. Keep cross-Project Team Workload and Executive Dashboard deferred until global employee identity and portfolio completeness/provenance contracts are resolved.


## Branch-wide documentation and scope reconciliation — 2026-12-26

The branch-wide tracking review corrected the WP-MDB06 status to Closed / Accepted — Design Only (owner accepted 2026-12-26), synchronized the WP-MDB07 roadmap/status/monitoring records, updated the documentation index and corrected the charter's stale top-level implementation status. Read the current `MULTI_DATABASE_DEVELOPMENT_STATUS.md`, `MULTI_DATABASE_ROADMAP.md`, `MULTI_DATABASE_SESSION_HANDOFF.md`, `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and this prompt before proceeding.

- Repository: `vryburanfh-prog/PMS-VRY`.
- Branch: `pms-multidb/project-isolated-databases` only.
- Latest source/test checkpoint: `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`; all later commits through the tracking reconciliation are documentation-only.
- MDB07-07C–07O: 139 focused isolated V8 behavior checks across separate increments; not a cumulative native Node suite. Checked-in Node suites were not run by Node; no Actions push runs were returned.
- No Apps Script runtime, browser, live Sheets/Drive/Script Properties, migration, merge, deployment or cutover operation.

**Do not close MDB07 after read-service work alone.** Its approved scope still requires bounded writer/reader integration and approved idempotency/failure-recovery coverage, exact-head regression/security/isolation evidence, a completed criterion-level exit audit and owner acceptance. Keep System Readiness and Executive Dashboard conversions deferred pending their separate diagnostic/portfolio contracts; keep Team Workload and Alert Thresholds deferred pending employee identity/provenance; do not duplicate-convert Bootstrap, Project Employee Directory or Project Register.

The next action remains one bounded, non-context-bound service audit or implementation increment only after reading the current status and scope controls. No scope expansion, generic-reader rewrite, live operation, merge or deployment.


## Current next step — MDB07-06E1 Project Register request fingerprint

Read `WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md` before source work. The accepted MDB04 provisioning design is still not implemented in `apiCreateProjectLocked_()`: it uses legacy active-workbook writes, accepts caller Project_ID, and has no stable Request_Key/fingerprint, central registry/journal reservation, project workbook initializer/verifier or activation. The UI Save Project flow sends no Request_Key. Project Register read model lacks actor-scoped pending/partial operation status. Existing-project `apiUpdateProject()` is a separate CENTRAL-only metadata-write conversion.

Implement only MDB07-06E1 first: freeze a precise allowlist of normalized business fields/defaults and implement pure deterministic request fingerprinting with pinned tests. Exclude generated IDs, actor fields, timestamps, UI-only fields and Request_Key. Do not call SpreadsheetApp, DriveApp, PropertiesService or LockService in this increment. Do not begin reservation or Drive creation until E1's source/test evidence is reviewed. Preserve all MDB04 idempotency/recovery rules; no blind retries or new Drive file after uncertain create.

 
## Latest continuation checkpoint — MDB07-06E1 request fingerprint (2026-12-26)

The first bounded provisioning increment now has a pure request-normalization/fingerprint module and a focused checked-in Node test specification:

- `SOURCE_CODE/ProjectProvisioningRequest.gs`
- `tests/project_provisioning_request.test.js`
- Source commit: `97f53e105bed15d97677f6fd5a5cc68cae7f5ea4`.
- Test commit: `ef029b8585c78313039814954d05e3adf028a987`.
- Frozen contract: 21 ordered business fields, defaults, field/type/range/date/enum validation, versioned canonical JSON and SHA-256. Request_Key is excluded from the business fingerprint; client-supplied project/database identifiers and unrecognized fields are rejected.
- Six focused source-level checks passed in an isolated JavaScript harness; source syntax compilation and forbidden-service static scan passed. The eight-case checked-in Node test suite remains NOT RUN by native Node.

No API/UI integration or CENTRAL/PROJECT writes were made. No Drive, Sheets, Properties, locks, live resources, migration, deployment, merge or cutover were used.

**Next:** execute `node --test tests/project_provisioning_request.test.js` in a repository checkout, review the exact E1 source/test diff and record the result. Do not start MDB07-06E2 or Drive creation until E1 evidence is reviewed. Continue on this branch only.


## E1 review update — 2026-12-26 (supersedes earlier provisional evidence)

- Corrected the pinned versioned canonical SHA-256 vector to `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. The earlier vector was incorrect and is superseded.
- Tightened numeric normalization to reject booleans and objects; blank strings use the approved default. Added regression assertions for those invalid types.
- The Project Register UI still includes a caller-supplied `Project_ID` field in its submit payload. The E1 contract rejects it by design. E5 must remove it from the create request; do not weaken E1.
- Source and test syntax compilation plus static service-boundary review passed. Eight focused Node test cases are authored. **Native `node --test` execution remains NOT RUN** because the execution environment could not resolve github.com for a branch checkout. No native test success is claimed.
- E1 remains In Progress. Do not begin MDB07-06E2 until native execution is available and the corrected vector/tests are reviewed.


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


## 2026-12-27 — exact continuation checkpoint

Repository: `vryburanfh-prog/PMS-VRY`  
Branch: `pms-multidb/project-isolated-databases`  
Active WP: MDB07 — Controlled Implementation & Regression  
Current increment: MDB07-06E3 — PROJECT initializer and read-only verifier  
Audit: `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`

Before coding, preserve the accepted PROJECT V2 contract: V9, `PMS_PROJECT_V2`, 21 required tabs, 373 ordered headers, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`; one 10-field `Project_Database_Metadata` row; header-only business tabs and outbox; journal steps 9–11. The descriptor must be factory-authentic and bound to fresh CENTRAL Project/assignment/registry/journal evidence plus the exact server-created Spreadsheet/Drive identity. The initializer may operate only on the exact verified blank workbook and must fail closed without deleting, clearing, repairing, replacing or overwriting unexpected content. The verifier is independent and read-only; it cannot activate the registry.

E1/E2 native Node evidence remains 8/8 and 14/14 (combined 22/22) on Node v22.16.0. The 139 07C–07O behavior checks are isolated V8/mock checks. E3 source/tests do not yet exist and have no test evidence. A checkout attempt in the 2026-12-27 session failed because github.com DNS resolution was unavailable; retry checkout when the environment permits before native Node execution.

**Execution order:** (1) implement E3 source in a dedicated provisioning module; (2) add focused Node tests for descriptor forgery, wrong identity/role/manifest, nonblank/extra sheet, exact headers/order, metadata cardinality, flush/read-back failure, journal ordering, verifier read-only behavior and repeated invocation; (3) run native Node tests and exact-head regressions; (4) review source/test diffs and update status, handoff, continuation and audit; (5) only then close E3. Keep E4 Drive orchestration and E5 public API/UI integration separate. No live resource operations, migration, merge, deployment or cutover.


## CURRENT CHECKPOINT — 2026-12-27 — MDB07-06E3 source/mock implementation

Repository: `vryburanfh-prog/PMS-VRY`  
Branch: `pms-multidb/project-isolated-databases`  
Active WP: MDB07 — Controlled Implementation & Regression  
Current increment: MDB07-06E3 — PROJECT V2 initializer and read-only verifier  
Source: `SOURCE_CODE/ProjectProvisioningProject.gs` (blob `c4c3e0fea663a1f83feed8a1e237be400811476a`)  
Test: `tests/project_provisioning_project.test.js` (blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`)  
Audit: `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`

Local Node v22.16.0: 13/13 E3 mock tests passed. The test fixture uses Apps Script/Drive/CENTRAL stubs and a synthetic 21-tab/373-header manifest. It does not yet load the real role-manifest source or run the full E1/E2 suites. Checkout is currently blocked by DNS resolution for github.com; retry exact branch checkout and integrated Node testing before E3 closure.

E3 is not integrated into `apiCreateProject`. E4 must implement Drive create/identify/place/marker/reconciliation, then call the private E3 factory/initializer only after completed journal steps 1–8. The required file description marker is JSON: `markerVersion:1`, `Project_ID`, `Project_Database_ID`, `Operation_ID`, `Schema_Family=V9`, `Schema_Contract_Version=PMS_PROJECT_V2`, `Schema_Manifest_Hash=984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. E3's short journal append reuses the E2 CENTRAL lock; it does not hold that global lock while writing project tabs.

**Next execution order:** (1) retry checkout and compare exact committed blobs; (2) load real `MultiDatabaseManifest.gs`, E1/E2 source and test the actual manifest/context contracts; (3) add failure injection for tab/header/metadata/flush/read-back and verify no repair/retry; (4) source/API allowlist and workflow source-push review; (5) update E3 audit and only close after exact-head evidence. E4 and E5 remain separate. No live Sheets/Drive, migration, merge, deployment or cutover.


## LATEST E3 TEST CHECKPOINT — 2026-12-27

Test file blob: `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`. Local Node.js v22.16.0: **13/13 passed, 0 failed, 0 skipped**. The added tests inject header-write failure, flush failure after metadata write, and metadata read-back corruption. They verify the initializer stops at step 9, does not append steps 10/11, and refuses blind retry. This supersedes earlier continuation notes that E3 source/tests had not yet been created or that the local E3 suite had 10 cases. The harness still uses synthetic manifest and service stubs; exact branch-head and real-manifest integration remain pending.


## API/push-boundary review — 2026-12-27

Reviewed `SOURCE_CODE/Security.gs` after adding E3. None of the E3 factory/initializer/verifier functions are added to `PMS_API_ALLOWLIST_`; all E3 entry points remain underscore-private. `SOURCE_CODE/README.md` confirms the Apps Script push workflow copies all `.gs` and `.html` source files, so the new module is included in the source transfer set. No endpoint was added or wired to `apiCreateProject`. GitHub returned no push workflow runs for the latest documentation checkpoint. This is a static allowlist/source-push review only; no deployment or runtime test occurred.


**Exact-blob test limitation:** The 13/13 Node result was produced from the local working-copy source/test files. A subsequent Git blob-hash comparison showed those local files are not byte-identical to the latest committed GitHub blobs (`SOURCE_CODE/ProjectProvisioningProject.gs` blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The committed GitHub source and test contents were fetched and syntax-parsed successfully, but the exact committed bytes have **not** been run under Node. Do not treat 13/13 as exact-commit test evidence. Exact-blob checkout/reconciliation and rerun are mandatory before E3 closure; the environment still cannot resolve github.com.


## LATEST CONTINUATION — 2027-01-01 — MDB07-06E3 journal-integrity hardening

Continue only on `vryburanfh-prog/PMS-VRY`, branch `pms-multidb/project-isolated-databases`. The latest branch commit observed during the 2027-01-01 review was `6f4681ace284cb97f64a4a95f5b313a02973d28d` before this tracking update.

Read first:
1. `DOCUMENTATION/MULTI_DATABASE_DEVELOPMENT_STATUS.md` Section 42.
2. `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md` Section 12.
3. `DOCUMENTATION/MULTI_DATABASE_SESSION_HANDOFF.md` latest handoff.

Active work remains MDB07-06E3. Do not close it. The two open integrity findings are: complete-field journal append read-back; and complete operation/request/project/database/actor identity plus registry last-operation revalidation on every descriptor assertion. Implement only those bounded corrections and add targeted failure-injection tests.

The earlier E3 13/13 result is local mock evidence only, not exact committed-blob evidence, and uses a synthetic manifest. Exact source/test blob native Node execution and integrated tests loading the real PROJECT V2 manifest/context/authorization/E1/E2 dependencies remain mandatory. Retry checkout when network resolution is available. If the environment still cannot resolve github.com, do not invent test results or claim exact-head verification; continue static review only and record the blocker.

Preserve PROJECT V2: V9 / `PMS_PROJECT_V2` / 21 tabs / 373 ordered headers / hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. E4 owns Drive orchestration/recovery; E5 owns Project Register API/UI/reload integration. Do not combine these increments.

Zero-cost only. No live Sheets/Drive/Apps Script/browser operations, production data changes, migration, deployment, merge, cutover or paid services. Update audit, development status, roadmap, handoff and continuation documents after each material result. Complete a bounded exit audit before package closure.


## 2027-01-01 continuation checkpoint

E3 source-level journal-integrity hardening is committed; exact native Node and integrated regression remain NOT RUN. Retrieve exact blobs `0ca3cae258958c8e518351382bfb7246e24ad612` and `28064bd620af2cd3ea8463d8e770d1893f0314ad` into a Node-capable environment, run the focused E3 test file, then add/run integrated tests with the real V9 role manifest and E1/E2/context/authorization dependencies. Do not infer pass status from authored tests. E3 stays open; E4/E5 gated.
