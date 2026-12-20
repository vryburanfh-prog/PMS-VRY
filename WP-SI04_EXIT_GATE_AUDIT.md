# WP-SI04 — Exit Gate Audit

**Status:** CLOSED — SOURCE-LEVEL; OWNER APPROVED 2026-12-20  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms  
**Decision:** Owner explicitly approved formal WP-SI04 closure on 2026-12-20, accepting the operational validation limitations as documented residual risks. Source-level exit criteria and expanded deterministic regression evidence are complete. This closure is not operational/production acceptance.

## 1. Exit criteria assessment

| Exit criterion | Assessment | Evidence / remaining work |
|---|---|---|
| Authoritative calculation specification maps persisted inputs to derived results at each hierarchy level | **Pass with parity control** | Source-of-truth/rule matrices define the contract; persisted roll-up and read-side projection remain separate implementations, with regression parity maintained for confirmed hierarchy/weight/measurement cases. |
| Every affected consumer is traced to authoritative calculation or historical snapshot contract | **Pass at source level** | Twelve consumers traced; SI04-F12 corrected unavailable-state fallbacks across WBS, Gantt, Overview, Progress/Weekly, CSV, Register/Portfolio, Executive Dashboard, Presentation and Module Report. Runtime/browser acceptance remains excluded. |
| Legacy and schema-v3 compatibility is deterministic and non-destructive | **Pass** | Progress Measurement Contract 11/11; Database Schema 49/49; Database Import 17/17. |
| Weight denominators, zero/missing values, empty parents, archived/orphan records, rounding and unavailable states are specified and tested | **Pass** | SI04-F01–F08 and F12 corrections, plus WBS/leaf/consumer regression evidence below. |
| Baseline and progress-policy change paths preserve approval, audit, rollback and uncertain-state protections | **Pass with residuals** | SI04-F10 approval, reparent, manual allocation preflight, baseline capture and uncertain outcome controls implemented. Manual weight-only deferral and change-aware no-duplicate revision policy are documented and regression-tested. |
| No EVM claim exceeds available PV/EV/AC source capability | **Pass** | Earned Project Weight is not monetary EV; full EVM remains a separate future work package. |
| Relevant zero-cost source/mock CI suites pass at exact recorded commits | **Pass** | Exact-head runs listed below. |
| Operational limitations are separately disclosed | **Pass** | Apps Script runtime, browser, live Sheets/Drive, identity/role and production acceptance are not claimed. |

## 2. Exact-head regression evidence

Tested consumer code commit: 94dfa64206dcec2cc98389a5591734133d43916c.  
WBS/consolidated test commit: ee2beaa3b8631eed7e4ac02fdc96a95ee679d098.  
WP-SI02 test commit: 6c1ab1722d754ede63e485a36aeb8198d07436e5.

|---|---:|---:|
| Suite | Result | Run |
|---|---:|---:|
| WBS Consumer Parity | 138/138 | 50569537430 |
| WP-SI01 Consolidated Source Regression | 268/268 | 50569537449 |
| WP-SI03 Progress Measurement Contract | 11/11 | 50569527568 |
| WP-SI02 Source Integrity | 154/154 | 50569560051 |
| Database Schema | 49/49 | 50569527652 |
| Database Import Preflight | Passed | 50569527668 |
| WBS Leaf Regression | 104/104 | 50569527639 |
| Weekly Report Contract | Passed | 50569527648 |
| Composite Permission | Passed | 50569527603 |
| Dependency / Archive Recovery | Passed | 50569527617 |
| Project Progress / Presentation Security | 36/36 | 50569527614 |

All suites passed with zero skips. They are Node source/mock tests, not operational acceptance.

## 3. Remaining source-level work before closure

1. Final source review is complete: all fields in the documented progress/schedule baseline contract are covered, including Project progress configuration/schedule, Module/Activity/Task row fields and active dependencies. Separate financial/risk/resource/procurement records are explicitly outside this baseline contract.
2. Operational residual risks remain: Apps Script runtime/browser/live Sheets/Drive/identity/role validation is excluded and unpassed.
3. **Closed:** the owner formally approved WP-SI04 closure on 2026-12-20. Operational validation limitations remain residual risks and must be completed in a separately authorized acceptance stage.

The owner decision is closed. Consumer field-level source review is recorded in WP-SI04_CONSUMER_PARITY_AUDIT.md.

## 4. Residual operational limitations

Not performed and not claimed:
- Apps Script runtime deployment or production execution.
- Browser acceptance.
- Live Google Sheets/Drive reads or writes, database migration or restore.
- Google identity/role and permission acceptance.
- Live triggers, notifications or email.
- Destructive or production-like data tests.

## 5. Programme controls

- Keep PR #109 Draft/open/unmerged.
- Keep main untouched.
- Continue on pms-modernization/workspace-actions-and-compact-forms only.
- Use zero-cost tools only.
- No deployment, paid service, live data mutation or destructive test.

WP-SI04 is formally CLOSED at source-development level by owner approval dated 2026-12-20. Operational validation limitations remain residual risks and are not exit criteria claimed as passed.


## 6. Owner decision and implementation update — 2026-12-20

Owner approved the no-duplicate-revision rule. Implementation is committed in Code.gs and tests/wbs_consumer_parity.test.js. The comparison covers progress configuration, project schedule, WBS relationships/weights/measurement targets and active dependencies; actual progress and operational timestamps are excluded. A malformed latest snapshot fails closed. Initial baseline creation and explicit manual capture remain supported. Exact-head CI passed on the initial test set; expanded edge-case CI is pending. WP-SI04 remains open until final review and formal closure.


## SI04-F13 final source review and expanded regression — 2026-12-20

The snapshot schema and table mapping were verified: Project, Module, Activity, Task and active Schedule_Dependencies are included; separate financial, risk, issue, resource and procurement tables are not part of this progress/schedule baseline. The normalizer excludes operational actual/progress/status/timestamp/audit and free-text note fields while retaining structured planning, hierarchy, weighting, target/method and schedule fields. The final review did not find an omitted table in the documented progress/schedule baseline contract.

## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.


## 7. Formal owner closure decision — 2026-12-20

**Decision: APPROVED — WP-SI04 formally closed at source-development level.** The owner approved closure with Apps Script runtime, browser acceptance, live Google Sheets/Drive, Google identity/role, live triggers/notifications/email and production acceptance explicitly retained as outstanding residual risks.

This decision confirms completion of the agreed source-level work package; it does not certify runtime/production readiness, authorize deployment, authorize live data operations, or authorize merging PR #109. PR #109 remains Draft/open/unmerged and `main` remains untouched.

**Next package:** WP-SI05 — Progress Logs, Reporting & Performance Reconciliation. Its kickoff is limited to source audit, lifecycle tracing, consumer mapping and evidence-backed gap registration before implementation.