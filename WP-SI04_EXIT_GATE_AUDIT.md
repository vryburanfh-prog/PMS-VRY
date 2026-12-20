# WP-SI04 — Exit Gate Audit

**Status:** NOT READY FOR FORMAL CLOSURE  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms  
**Decision:** Source-level calculation and consumer parity work is implemented and regression-green. One baseline-governance policy decision remains open. Operational limitations are explicitly excluded and must remain residual risks, not be represented as passed.

## 1. Exit criteria assessment

| Exit criterion | Assessment | Evidence / remaining work |
|---|---|---|
| Authoritative calculation specification maps persisted inputs to derived results at each hierarchy level | **Pass with parity control** | Source-of-truth/rule matrices define the contract; persisted roll-up and read-side projection remain separate implementations, with regression parity maintained for confirmed hierarchy/weight/measurement cases. |
| Every affected consumer is traced to authoritative calculation or historical snapshot contract | **Pass at source level** | Twelve consumers traced; SI04-F12 corrected unavailable-state fallbacks across WBS, Gantt, Overview, Progress/Weekly, CSV, Register/Portfolio, Executive Dashboard, Presentation and Module Report. Runtime/browser acceptance remains excluded. |
| Legacy and schema-v3 compatibility is deterministic and non-destructive | **Pass** | Progress Measurement Contract 11/11; Database Schema 49/49; Database Import 17/17. |
| Weight denominators, zero/missing values, empty parents, archived/orphan records, rounding and unavailable states are specified and tested | **Pass** | SI04-F01–F08 and F12 corrections, plus WBS/leaf/consumer regression evidence below. |
| Baseline and progress-policy change paths preserve approval, audit, rollback and uncertain-state protections | **Pass with residuals** | SI04-F10 approval, reparent, manual allocation preflight, baseline capture and uncertain outcome controls implemented. Manual weight-only deferral and no-change recalculation checkpoint policy remain documented. |
| No EVM claim exceeds available PV/EV/AC source capability | **Pass** | Earned Project Weight is not monetary EV; full EVM remains a separate future work package. |
| Relevant zero-cost source/mock CI suites pass at exact recorded commits | **Pass** | Exact-head runs listed below. |
| Operational limitations are separately disclosed | **Pass** | Apps Script runtime, browser, live Sheets/Drive, identity/role and production acceptance are not claimed. |

## 2. Exact-head regression evidence

Tested consumer code commit: 94dfa64206dcec2cc98389a5591734133d43916c.  
WBS/consolidated test commit: ee2beaa3b8631eed7e4ac02fdc96a95ee679d098.  
WP-SI02 test commit: 6c1ab1722d754ede63e485a36aeb8198d07436e5.

| Suite | Result | Run |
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

1. Obtain owner decision on the explicit weighted-recalculation checkpoint rule. Current source creates a new baseline revision after every approved weighted recalculation, including when policy and baseline-defining WBS inputs have not changed. Recommendation: create a revision only when the baseline-defining state differs from the latest approved baseline, while still detecting deferred manual weight changes. Do not change behavior without owner approval.
2. After the decision, implement the selected rule, add deterministic tests, rerun affected exact-head suites and update the handoff/roadmap.

Consumer field-level source review is recorded in WP-SI04_CONSUMER_PARITY_AUDIT.md.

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

WP-SI04 remains open until the remaining source-level items are closed and the owner makes a formal closure decision.
