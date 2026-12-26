# WP-MDB07 — Controlled Implementation & Regression

**Status:** In Progress — Controlled Source/Mock Implementation (opened 2026-12-26)  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Implement only the approved designs from MDB02–MDB06 through small, reviewable increments, with regression coverage and strict branch isolation.

## 2. Included scope

- Implement approved central registry/data context/provisioning/aggregation/migration tooling as authorized
- preserve API behavior where possible
- add deterministic tests
- run focused and relevant regression suites
- document commits, failures, recovery and residual limitations.

## 3. Explicit exclusions

- Unapproved scope changes
- multi-portfolio
- unrelated feature work
- live production mutation
- migration execution
- deployment
- merge
- paid dependencies
- changes to active modernization branch.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Each increment maps to an approved design decision
- security and project isolation tests pass
- idempotency/failure recovery covered
- regressions and compatibility tests pass at exact head
- no unexplained test failures
- documentation and status updated
- owner reviews implementation evidence.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** Implementation may be staged and held. Source/mock success does not authorize runtime migration, deployment or merge. A design deviation requires a new decision and approval.

## 7. Monitoring

- Start date: 2026-12-26
- Current status: In Progress — Controlled Source/Mock Implementation
- Evidence produced: MDB07-01 V9 role manifest source, Node regression specification, implementation matrix
- Findings opened / closed: 0 / 0
- Tests: MDB07-01 test source authored; execution NOT RUN
- Blockers: Executable regression verification pending; no local repository checkout/Actions execution used in this checkpoint
- Exit audit: Not started
- Owner decision: MDB07 continuation instructed; final package acceptance pending


## 8. MDB07 start authorization and first bounded increment — 2026-12-26

The owner instructed continuation after MDB06 acceptance. WP-MDB07 is therefore opened in controlled implementation mode on the existing branch. The permitted first increment is **MDB07-01 — V9 role-manifest implementation**.

- Add a pure, deterministic CENTRAL V2 / PROJECT V2 manifest builder using the accepted V8 source header definitions and the accepted MDB05 V9 role allocation.
- Reproduce the approved CENTRAL hash `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7` (15 tabs / 222 headers) and PROJECT hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51` (21 tabs / 373 headers).
- Keep the legacy V8 single-workbook schema intact; no live schema initialization or mutation.
- Exclude Client Presentation tables from both target roles; retain the Client role and its existing access policy outside this manifest change.
- Add deterministic Node regression specifications for manifest counts, ordered hashes, retired-tab exclusion, defensive copies and fail-closed schema drift.
- This increment must not perform SpreadsheetApp/DriveApp access, create files/tabs, read live Sheets, or invoke migrations.

The repository inventory found the current `DatabaseSchema.gs` source is V8 (30 tabs / 469 headers), while older `database_schema.test.js` and `api_dispatch_contract.test.js` assertions still refer to V7/462. This pre-existing source/test drift is not silently rewritten in MDB07-01; it is recorded for focused test-contract reconciliation before relying on those legacy suites.

**Current evidence boundary:** source inventory and canonical-manifest reconstruction are static. No test or GitHub Actions workflow has been executed. MDB07-01 test code is added as a regression specification; execution status must remain NOT RUN unless verified at a local/CI head.

**Implementation sequence (controlled, one bounded increment at a time):**
1. MDB07-01 — V9 role manifests and deterministic hashes (first).
2. MDB07-02 — Freeze Event_Hash canonical serialization/algorithm and test vectors.
3. MDB07-03 — CENTRAL configuration and typed context primitives; preserve authorization-before-project-open.
4. MDB07-04 — CENTRAL-only identity/registry verification and fail-closed PROJECT resolver.
5. MDB07-05 — Convert a narrowly selected read-only PROJECT service with two-project isolation coverage.
6. MDB07-06 — Project provisioning/journal/outbox mutation path and bounded recovery, only after the foundational resolver gates pass.
7. MDB07-07 onward — remaining endpoint/service migration and portfolio aggregate implementation in mapped groups; no production/runtime actions.

Each increment requires its own source diff review, deterministic regression evidence and updated implementation matrix. Do not use a generic global current-database variable, client-supplied Spreadsheet_ID, active-workbook fallback, name-based cross-project employee merge, per-project triggers, new KPI/module, or false-green completeness state.
