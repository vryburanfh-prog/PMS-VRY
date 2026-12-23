## 2026-12-24 — Current continuation checkpoint: weighted-progress baseline integrity

- **Current branch head:** `538325c876322e2d206c1e179650c3ed28aeec55`. The latest source/test correction remains `91062f5db6a6233175234454fdc85a3c6394730d`; the intervening head is documentation-only.
- **Baseline integrity source gate:** The applicable five regression workflows recorded below passed on the corrected source/test state: API Dispatcher Contract (`51388175397`), Progress Log Lifecycle (`51389780282`), WBS Consumer Parity (`51389780196`), WP-SI01 Consolidated (`51389780308`), and WBS Leaf (`51389780205`). The API Dispatcher run includes all three new baseline-integrity regressions.
- **Operational gate remains blocked:** The affected `Project_Baselines` and matching `Audit_Logs` records have not been inspected. Do not retry the weighted-progress recalculation or change the weight again until the owner completes a read-only reconciliation.
- **Required read-only evidence:** Capture the affected Project_ID; all candidate baseline rows for that project ordered by Revision_Number; Baseline_ID, Revision_Number, Created_At/By, Snapshot_JSON blank/nonblank state, character length, JSON parse result and top-level JSON type; plus matching baseline/recalculation/audit events from Audit_Logs (event/action, record/entity ID, timestamp, actor, status/details). Preserve exact raw values securely; redact credentials and unrelated personal data. Do not edit, delete, repair, or replace rows.
- **PR / branch safety:** PR #109 is Draft/open/unmerged. The live GitHub comparison currently reports the development branch has diverged from `main` (4,594 ahead / 6 behind) and PR mergeability is false. Do not merge, rebase, retarget, or alter `main`; treat this as a separate repository reconciliation issue requiring an explicit decision.
- **WP-PERF06 remains open.** No Apps Script push, deployment, live Sheets access/mutation, production operation, or performance-improvement claim is authorized or evidenced by this checkpoint.

This entry supersedes older continuation notes that still describe the baseline-integrity CI as pending.

---

# PPCS Performance & Architecture Optimization Programme

**Programme ID:** PPCS-PERF  
**Approval:** Owner-approved 2026-12-23  
**Status:** Approved; WP-PERF06 final source audit and user-led live validation in progress  
**Authoritative repository:** `vryburanfh-prog/PMS-VRY`  
**Development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Pull request:** #109 — Draft / Open / Unmerged  
**Baseline branch head at programme establishment:** `8d8c2837302aa0b9aef01a10759aca4aae3490a3`

## 1. Purpose

Improve PPCS execution performance, initial loading efficiency, frontend resource efficiency, and source-code maintainability while preserving established business functionality, authorization, API contracts, progress calculations, database schema, and records.

This is a bounded engineering workstream, not an application redesign or open-ended refactoring programme.

## 2. Approved scope boundary

### In scope

- Source-level performance and execution-path analysis.
- Google Sheets access efficiency: redundant reads, broad range reads, repeated row conversion, and compatible batching.
- Request-scoped reuse where safe within one API execution.
- Carefully justified caching only for data whose freshness and invalidation behavior can be guaranteed.
- Role- and page-appropriate initial data loading.
- Frontend resource loading and rendering efficiency.
- Domain-based source modularization where it materially improves maintainability and preserves Apps Script runtime behavior.
- Automated source/regression tests and final comparative performance verification.

### Explicitly out of scope

- New business features, modules, dashboards, or workflows.
- Visual redesign or UX/UI modernization.
- Database schema redesign, tab/header changes, or record migration.
- Changes to established business rules, progress calculations, WBS hierarchy, permissions, authentication, or API request/response contracts except where a narrowly evidenced compatibility-preserving correction is essential to an approved optimization.
- Complete application rewrite or speculative refactoring.
- Paid tools, services, subscriptions, or infrastructure.
- Production deployment, merge, or live operational changes as part of implementation.

### Strict scope-control rule

Do not routinely propose scope expansion. Do not add work packages or enhancements because an opportunity is discovered. Raise an exception only where an issue is genuinely unavoidable or necessary to meet an approved objective, protect security/data integrity, or prevent a critical defect. Explain why it cannot be handled within the approved scope and obtain owner approval before changing scope.

Stop when the six approved work packages meet their exit criteria. Do not continue optimizing or refactoring merely because further changes are possible.

## 3. Six approved work packages

| WP | Bounded scope | Required deliverable | Exit criteria |
|---|---|---|---|
| WP-PERF01 — Performance Baseline and Instrumentation | Source inventory, request/data-flow inspection, bottleneck prioritization, and a safe measurement protocol. Live runtime measurement is deferred to final validation. | Source baseline and measurement register | Source-level baseline is documented; critical paths and measurement method are identified; live baseline fields are explicitly marked pending final validation. |
| WP-PERF02 — Database Access Optimization | Reduce unnecessary/repeated spreadsheet reads and writes; use request-scoped data reuse and compatible batching only where correctness is preserved. | Focused data-access changes and regression evidence | Agreed redundant operations are removed; freshness, mutation, audit, permission and failure semantics are preserved; exact-head regressions pass. |
| WP-PERF03 — Initial Loading Optimization | Separate lightweight role-appropriate project selection/bootstrap needs from full portfolio and project-module data. | Optimized initial-load path | Unneeded datasets are not loaded for project selection; access remains server-authorized; existing workspace behavior and API contracts are preserved or compatibility is proven. |
| WP-PERF04 — Frontend Resource Optimization | Optimize external resource loading, chart initialization, DOM work, and large-table rendering only where supported by the baseline. | Focused frontend resource/rendering changes | Nonessential resources are not blocking initial rendering; charts and page behavior remain correct; source/regression checks pass. |
| WP-PERF05 — Source Modularization | Move existing responsibilities into logical server/client files without changing runtime semantics or introducing duplicate initialization. | Updated source structure and accurate inventory documentation | Agreed modules are separated; function/global/template contracts are preserved; source inventory and repository documentation match actual files. |
| WP-PERF06 — Final Verification and Closure | Consolidated regression, security/data-integrity review, before/after comparison, and the owner-led live validation stage. | Final verification and closure report | All source-level gates pass; final live Apps Script, Google Sheets, browser and role acceptance is recorded; targets are achieved or explicitly dispositioned; owner approves closure. |

Work packages are sequential. Do not start a later WP until the preceding WP's source-level exit gate is recorded. Live validation is reserved for WP-PERF06.

## 4. Targets and measurement rules

The following targets were owner-approved as provisional programme targets. WP-PERF01 records the source baseline and defines the exact measurement protocol; runtime feasibility and final numerical comparison cannot be asserted until WP-PERF06 live validation.

| Measure | Target / acceptance rule |
|---|---|
| Critical API median response time | Aim for at least 20% improvement on selected critical APIs, compared under equivalent role, dataset, environment and request conditions. If baseline evidence shows this is infeasible or not attributable to in-scope changes, document the evidence and obtain an explicit disposition; do not manipulate the test. |
| Repeated sheet reads | Eliminate avoidable repeated reads of the same unchanged sheet within a single API execution where safe. |
| Spreadsheet operations | Reduce unnecessary service calls and batch compatible reads/writes without weakening validation, authorization, audit, locking, or uncertain-outcome handling. |
| Initial project selection | Do not load full portfolio/WBS/control datasets solely to populate a user's assigned-project selector. |
| Frontend loading | Defer nonessential resources and expensive chart/render work until needed; do not remove required functionality. |
| Source architecture | All agreed source files have clear responsibilities and the source inventory is accurate. |
| Regression | 100% pass rate for the agreed critical regression suite at the exact tested head; report suite counts and skips. |
| Security and integrity | Zero known regressions in authorization, project scoping, API contracts, audit/mutation safeguards, calculations, or database integrity. |

### Measurement protocol

- Record the exact source commit, environment, role, dataset scale, API/page, repetitions, and result.
- Compare equivalent requests and use median latency, not a single best run.
- Record server duration, end-to-end browser duration, response size, and relevant spreadsheet-operation counts where measurable.
- Separate source/static evidence, automated Node/mock tests, Apps Script runtime evidence, live Sheets evidence, and browser acceptance.
- Never label source or mock tests as live verification.
- Capture the before-state before optimization and the after-state under equivalent conditions during final validation.

## 5. Mandatory verification and governance

- Existing development branch only; do not create another branch.
- Keep PR #109 Draft/open/unmerged. Do not merge or deploy.
- Zero-cost tools and workflows only.
- Keep `main` untouched.
- No live Apps Script push, live Google Sheets mutation, production action, or deployment during implementation.
- Live Apps Script runtime, live Google Sheets integration, browser/device acceptance, and final user-role validation occur only at WP-PERF06.
- Source-level automated tests and static inspection may run throughout development.
- Preserve current schema, data, API contracts, permissions, WBS/progress semantics, security, audit, recovery and mutation safeguards.
- Each WP must record objective, scope, source changes, commit, tests, exact results, findings, residuals, and exit decision.
- A WP is not complete merely because code has been written.
- Programme closure requires all six WP exit records, final comparative evidence, all live validation results, residual disposition, and owner acceptance.

## 6. Change control and stopping rule

No scope expansion is proposed by default. Any exceptional out-of-scope change requires:
1. Evidence that the issue is unavoidable or necessary.
2. Explanation why it cannot be resolved within the approved scope.
3. Impact on risk, schedule, dependencies, and acceptance.
4. Explicit owner approval before implementation.

The programme stops when the approved targets and acceptance gates are met or formally dispositioned and the owner accepts the closure report. No discretionary follow-on optimization is included.

## 7. WP-PERF01 source-level baseline — initial audit

**Audit date:** 2026-12-23  
**Source branch head:** `8d8c2837302aa0b9aef01a10759aca4aae3490a3`  
**Evidence boundary:** Repository source inspection only. No runtime timing, live Apps Script execution, live Sheets access, browser test, or deployment was performed.

### Source inventory

| File | Bytes | Lines / functions |
|---|---:|---|
| `SOURCE_CODE/Code.gs` | 664,115 | 12,310 lines; 283 declared functions |
| `SOURCE_CODE/index.html` | 848,567 | 12,945 lines; 351 declared functions |
| `SOURCE_CODE/Database.gs` | 61,879 | 1,292 lines; 31 declared functions |
| Total principal files | 1,574,561 | The two principal files dominate source volume. |

At the WP-PERF01 baseline source head, `SOURCE_CODE/` contained 12 `.gs` files and 2 `.html` files (plus README). The README inventory mismatch recorded here was reconciled in WP-PERF05; the current inventory is 17 `.gs` files and 2 `.html` files.

### Data-access findings

- `getTableRecords_()` in `Database.gs` obtains the sheet's last row and column, reads the entire used rectangle with `getRange(1, 1, lastRow, lastCol).getValues()`, then converts each non-empty row into an object containing every header.
- A static scan found 147 `getTableRecords_()` call expressions in `Code.gs`. This is a source call-site count, not a per-request execution count.
- Selected API source call-site counts:

| API | `getTableRecords_()` calls | `findRecordRowById_()` calls |
|---|---:|---:|
| `apiGetPortfolioData()` | 8 | 0 |
| `apiGetProjectOverviewData()` | 9 | 1 |
| `apiGetGanttAndBaselines()` | 5 | 1 |
| `apiGetProgressAndWeeklyReports()` | 5 | 1 |
| `apiGetProjectWbsAndSchedule()` | 4 | 1 |

- `apiGetPortfolioData()` reads Projects, Milestones, Risks, Issues, Deliverables, Module, Activity and Task data, then calculates portfolio progress/KPIs. The eight reads are source-level calls in that API, not measured service-call duration.
- The shared full-range row conversion means callers can read and materialize more columns/rows than a narrowly scoped operation may need. Any optimization must preserve all consumers, permissions, calculations, and freshness.

### Initial-loading findings

- `initApp()` calls `apiGetBootstrapData()`; after a successful bootstrap it unconditionally calls `refreshAll()`.
- `refreshAll()` calls `apiGetPortfolioData()`.
- The Client role is not exempted from that initial `refreshAll()` call in the inspected `initApp()` flow. The current portfolio API reads the eight data domains listed above even though the Client's project selector itself needs assigned project IDs and display names. This is a high-priority WP-PERF03 candidate; any replacement must independently enforce project assignment and role authorization server-side.
- Bootstrap conditionally reads Users, Project_Assignments and Auth_Credentials when the authenticated context has Users_Admin view permission; settings are read through the cached-table helper.

### Frontend resource findings

- The document head loads Tailwind CDN and Chart.js CDN with ordinary script tags (not async/defer); Google Identity is async/defer.
- Chart.js is referenced in multiple places in the client source. Whether it can be deferred safely must be proven against every chart consumer before changing load order.
- The page includes substantial inline style/script content. This is not by itself proof of a browser bottleneck; final browser measurements are required.

### Additional path-sensitive data-access findings

- `Database.gs` already provides a 45-second Script Cache for only `Role_Permissions` and `System_Settings`; the helper deliberately excludes Users, credentials, sessions and assignments. The inspected `Code.gs` has one direct `getCachedTableRecords_()` call, in bootstrap settings loading. This existing safety boundary must be preserved; do not broaden caching indiscriminately.
- A static function-body scan identified repeated same-table read call expressions in `apiSaveActivityLocked_()` (Dependencies, Activity, Module, Activity-parent, Audit_Logs, Project_Baselines, Team_Workload and Projects) and two Activity reads in `apiSetWbsRecordArchivedLocked_()`. These are candidate call paths only: conditional branches, read-after-write sequencing and lock/compensation behavior mean they must not be collapsed without path-level proof.
- The portfolio API currently reads each WBS collection once, then filters all three full collections separately for every visible Project. This is a safe candidate for one-pass project indexing, provided active/archive filtering, row order, project scoping and the exact progress-calculation inputs remain identical.

The inspected `Code.gs` and `index.html` contain no standardized request-duration or page-performance instrumentation using `Date.now()`, `performance.now()`, or `console.time()`. This is a static scan, not proof that no timing exists in other files or external environments. Do not add always-on production telemetry. Any instrumentation proposal must be minimal, opt-in, non-sensitive, and must not log credentials, personal data, project contents, or tokens.

### WP-PERF01 residuals and measurement fields

The following are deliberately **PENDING FINAL LIVE VALIDATION**:
- Apps Script execution duration by selected API.
- Actual spreadsheet service-call counts/durations and rows/columns transferred.
- End-to-end first usable render and Client project-selection time.
- Payload/DOM/render timing and chart initialization time.
- Representative dataset sizes and role-specific comparisons.
- Before/after median API and browser measurements.

WP-PERF01 source-level baseline is established as an initial static baseline. Runtime baseline values remain unmeasured and must be collected in WP-PERF06, before or alongside final after-state measurements, using an approved isolated test environment. Do not mark runtime performance targets achieved until then.

## 8. Work-package register

| WP | Status | Completion |
|---|---|---|
| WP-PERF01 | Source-level exit met — runtime baseline reserved for WP-PERF06 | Source-level complete; live measurement pending |
| WP-PERF02 | **Source-level exit complete** | Three bounded optimizations implemented; Gantt stale test contract reconciled; WBS Leaf, WBS Consumer Parity, WP-SI01 Consolidated and Progress Log Lifecycle workflows passed on the exact test commit; runtime measurement remains for WP-PERF06 |
| WP-PERF03 | **Source-level exit complete** | Client selector uses assigned-project-only feed; live measurement remains for WP-PERF06 |
| WP-PERF04 | **Source-level exit complete** | Chart.js deferred with active-view recovery; browser acceptance remains for WP-PERF06 |
| WP-PERF05 | **Source-level exit complete** | Five domain modules separated; exact source preservation and regression checks passed |
| WP-PERF06 | In Progress — final verification and owner-led live validation | Final source/CI review and read-only live runtime/browser/role evidence pending |

Progress percentages are task/evidence based, not subjective estimates.

## 9. Session log and handoff

### 2026-12-23 — programme establishment

- Owner approved the bounded six-WP programme, provisional targets, closure gates, and strict change control.
- Owner confirmed that live testing and validation will occur at the end.
- Owner instructed that scope expansion must not be proposed unless genuinely unavoidable or very necessary.
- Confirmed authoritative repository, existing development branch, PR #109, and current branch head.
- Read the authoritative development status and UX/UI modernization tracking documents before continuation.
- Completed initial static source inventory and traced the portfolio bootstrap/load path.
- No application source, tests, database schema/data, deployment, or production configuration changed in this checkpoint.
- Next action: complete WP-PERF01 source-level call-path inventory and measurement protocol/exit review. Do not start WP-PERF02 until WP-PERF01 source-level exit is documented.

### 2026-12-23 — WP-PERF01 source-level exit

- Completed the static source inventory, critical-path trace, path-sensitive data-access scan, current cache-boundary review, and final measurement protocol.
- WP-PERF01 is complete at source level. Runtime baseline values remain intentionally pending and will be captured with the before/after measurements during WP-PERF06 live validation.
- WP-PERF02 is now authorized to begin within its existing bounded scope. First implementation target: replace repeated per-Project filtering of the three already-read WBS collections in `apiGetPortfolioData()` with a one-pass active-row project index. No spreadsheet read/write count reduction is claimed for this change; the target is CPU-side repeated scanning only.

### Continuation instructions

Before resuming:
1. Read `DOCUMENTATION/DEVELOPMENT_STATUS.md`, this programme record, and `DOCUMENTATION/UX_UI_MODERNIZATION.md`.
2. Verify the current branch and PR #109 head; continue only on `pms-modernization/workspace-actions-and-compact-forms`.
3. Keep all live Apps Script, Google Sheets, browser/device and role acceptance deferred to WP-PERF06.
4. Do not create branches, merge, deploy, modify schema/data, add paid tools, or expand scope.
5. Continue only the next open WP task and update this record and `DEVELOPMENT_STATUS.md` with exact evidence and commit IDs.


## 10. WP-PERF02 — first bounded data-processing optimization (2026-12-23)

**Change:** Added `indexActiveWbsRowsByProjectId_()` in `SOURCE_CODE/Code.gs`. `apiGetPortfolioData()` now builds one active-row index for each already-read WBS collection (Module, Activity and Task) and retrieves each Project's arrays from those indexes. It no longer rescans all three full WBS collections once per visible Project.

**Behavior preserved by design and focused tests:**
- Project_ID values are normalized with the same string/trim behavior as the previous filters.
- Archived rows and blank Project_ID rows are excluded using the existing `isTruthySheetFlag_()` semantics.
- Original row order is retained within each Project.
- Each Project receives a fresh array via `slice()`, as it did with `filter()`; source row objects are not mutated.
- The same three spreadsheet reads remain. This change reduces repeated CPU-side collection scans only; no Spreadsheet service-call or runtime-latency reduction is claimed.

**Complexity:** The prior source pattern performs three full collection filters for each visible Project (approximately O(3 × Projects × total WBS rows) scanning). The new pattern indexes each of the three collections once and then retrieves each Project's matching rows (approximately O(3 × total WBS rows + matching rows copied)).

**Commits:**
- Source: `48243ea769d53a2896301793f99c66ed77c9a39c`.
- Focused regression tests: `1d3c0a6c211522e5c54b52626a0f625274137c5d`.

**Focused regression evidence:** The two new tests in `tests/wbs_consumer_parity.test.js` passed in exact-head CI:
- Active WBS project index preserves active row order and excludes archived/unscoped rows.
- Portfolio API uses the one-pass indexes instead of per-Project full-array filters.

API Dispatcher Contract Regression passed (run `51369942862`); Progress Log Lifecycle Governance passed (run `51369951058`). The related WP-SI02, WP-SI03, Composite Permission, Project Progress/Client Presentation Security, Weekly Report Contract, Weekly Report Mutation Recovery, Database Schema, Database Import, Dependency/Archive and Project Controls Registry Recovery workflows also passed on the source/test checkpoint.

**Broader regression blocker:** WBS Consumer Parity and WP-SI01 Consolidated workflows failed on the existing unrelated Gantt test `tests/wbs_leaf_regression.test.js:2584`, which asserts that the Gantt loader must not hide `gantt-rollup-controls`. The current Gantt source and owner-approved view-only rule are not part of this performance change. The two new performance tests passed before the separate Gantt assertion failed. No Gantt source or test was changed as part of WP-PERF02. Do not claim the complete regression gate is green until the existing Gantt test discrepancy is resolved within its own approved workstream.

**Boundary:** Source and automated tests only. No Apps Script push, runtime execution, live Sheets read/write, browser acceptance, deployment, merge, schema/data change or production operation. WP-PERF02 remains In Progress pending a focused source review and the applicable regression gate; live performance comparison remains deferred to WP-PERF06.


## 11. WP-PERF02 — second bounded indexing optimization and exact-head verification (2026-12-23)

**Second change:** In `SOURCE_CODE/ProgressMeasurement.gs`, `calculateProjectProgressSummaryFromProjection_()` previously filtered the complete active Activity collection separately for each Module. It now builds `activitiesByParentModuleId` once using a null-prototype index, preserving trimmed `Parent_Main_WBS_ID` matching, active-row filtering, and original row order. Each Module now retrieves its children directly from the index. This reduces repeated in-memory scans from approximately O(Modules × Activities) to O(Activities + Modules + matched Activities) for this grouping step. Progress formulas, validated Task inputs, weights, rounding, and returned summary shape are unchanged.

**Regression:** Added a focused structural regression assertion to `tests/project_progress_integrity.test.js` verifying that the one-pass index is built and the per-Module full-array filter is absent. The consolidated source suite executed 367 tests: 366 passed and one unrelated Gantt source-contract assertion failed in `tests/wbs_leaf_regression.test.js:2570` (test 342, “Gantt weighting and baseline controls use balanced responsive cards and retain control contracts”; it expected `loadGanttAndBaselines()` not to toggle `rollupControls` hidden). Both new performance-related tests passed:
- `Project progress summary indexes active Activities by parent Module before roll-up` — passed.
- `portfolio WBS project index preserves active row order and excludes archived or unscoped rows` — passed.
- `portfolio API uses one-pass active WBS project indexes instead of per-project full-array filters` — passed.

**Additional exact-head CI:**
- WP-SI03 Progress Measurement Contract run `51372614388` — success.
- Project Progress and Client Presentation Security Regression run `51372648539` — success.
- Progress Log Lifecycle Governance Regression run `51372648615` — success.
- WP-SI01 Consolidated Source Regression run `51372624906` — 366/367 passed; one unrelated Gantt assertion failure as described above.

**CI trigger correction:** Added `SOURCE_CODE/ProgressMeasurement.gs` to the path filters in `.github/workflows/project-progress-integrity.yml`. Before this correction, changes to the progress measurement source itself did not trigger its dedicated progress-integrity workflow. This is a test-coverage wiring correction, not an application feature change.

**Commits:**
- Progress source: `877904d1c2d64a679b0947b6bad89418af38f9da`.
- Regression test: `7e5d15e9a376e4e7f27f41d0c82d9e3880c05cb3`.
- CI trigger: `8a288f21f948451b09db460e76b16531317a4c3f`.

**WP-PERF02 scope review:** No safe redundant Spreadsheet service-call reduction has yet been proven in the read-only portfolio path: it reads each of its eight source tables once. The existing Script Cache remains restricted to Role_Permissions and System_Settings; do not expand it. Repeated read expressions in `apiSaveActivityLocked_()` and archive/restore flows occur across conditional, read-after-write, or before/after mutation stages and must not be collapsed without a separate path-specific proof. No broad request cache is introduced.

**Status:** WP-PERF02 remains In Progress. The two one-pass indexing changes are implemented and their focused tests pass, but no live runtime speed claim is made. The existing Gantt regression failure is outside this WP and must not be silently edited to obtain a green suite. No live Apps Script execution, Sheets access/mutation, browser acceptance, deployment, merge, schema/data change or production action occurred.


## 2026-12-23 — WP-PERF02 targeted Users read reuse

A further source call-path review scanned 268 declared functions in `SOURCE_CODE/Code.gs` for repeated same-table `getTableRecords_` / `findRecordRowById_` call expressions. Most repeated reads are separated by distinct pre-write validation, conditional branches, mutation, post-write read-back, rollback, or uncertain-outcome reconciliation stages; those were left unchanged.

**One safe duplicate was identified in `apiUpdateUserLocked_`:** the target User was first fetched with `findRecordRowById_(Users, User_ID, ...)`, which reads the complete used range, and the duplicate-email check later fetched the complete Users range again. Both operations are read-only and use the same trimmed User_ID comparison / case-normalized email comparison. The handler now obtains one `userRecords` snapshot, resolves the target User from that snapshot using the same first-match/trimmed-ID semantics, and reuses it for duplicate-email validation. No Users write occurs until after both checks; credential, project, assignment, session, trusted-admin and audit flows are unchanged. This removes one full Users-range read per user update by source inspection; it is not a measured latency claim.

**Commits:** source `86c8d7481fda0b02a5d26a814dac5e97932bca06`; focused regression `4bb89c4a5ab3f46fb1d74d62096ddbe54e71e511`.

**Regression added:** `tests/user_admin_mutation_integrity.test.js` exercises a successful user update and asserts that the Users table is read exactly once. The existing last-active-trusted-Administrator role-change test now supplies the target User through the shared Users snapshot.

**Exact-head automated CI results:** source commit `86c8d7481fda0b02a5d26a814dac5e97932bca06`: API Dispatcher Contract `51373544231` passed; WP-SI02 `51373544284` passed; WP-SI03 `51373544303` passed; Project Progress/Client Presentation Security `51373544359` passed; Progress Log Lifecycle `51373544243` passed; Database Schema `51373544344` passed; Database Import `51373544336` passed; Composite Permission `51373544290` passed; Project Controls Registry Recovery `51373544391` passed; Weekly Report Contract `51373544294` passed; Weekly Report Mutation Recovery `51373544225` passed; Dependency/Archive Recovery `51373544429` passed. WBS Consumer Parity `51373544177`, WBS Leaf `51373544308`, and WP-SI01 Consolidated `51373544289` failed. Test commit `4bb89c4a5ab3f46fb1d74d62096ddbe54e71e511`: Progress Log Lifecycle `51373554175` passed; WP-SI01 Consolidated `51373554198` failed. The available workflow summaries expose failed step names but not assertion output, so the failing assertion(s) cannot be conclusively attributed to the Users change or to the previously observed Gantt discrepancy. The new single-read assertion has not been independently reported by a dedicated workflow. Do not claim the full regression gate or this focused test as green until a diagnostic run reports its result.

**WP-PERF02 disposition:** This is a narrowly supported one-read reduction by source inspection, but WP-PERF02 remains In Progress because the focused test result is not separately evidenced and the broader WBS/WP-SI01 regression gate is not green.

**Scope boundary:** No cache expansion, schema/data change, API contract change, role/permission change, deployment, Apps Script push, live Sheets access/mutation, browser acceptance or merge. The remaining repeated same-table read sites were not collapsed because their distinct validation/read-after-write/recovery semantics make reuse unsafe or unproven.


## 12. WP-PERF02 — exact focused-test diagnosis and exit disposition (2026-12-23)

The exact WP-SI01 Consolidated job logs were retrieved. The added Users single-read test initially failed because the isolated test fixture did not provide the production `REQUIRED_SYSTEM_ROLES` constant. This was corrected in the test context only; test fixture commit `baaa0353548ba9e9e644fa129541a1ad2627f971` adds `REQUIRED_SYSTEM_ROLES: ['Project Manager']` to the correct `apiUpdateUserLocked_` test context.

**Exact-head result:** WP-SI01 Consolidated run `51374306143` on test commit `baaa0353548ba9e9e644fa129541a1ad2627f971` reports the Users single-read assertion as **passed (test 170)**. The suite still has one failure (test 343, 366 passed / 1 failed): `tests/wbs_leaf_regression.test.js:2584`, test “Gantt weighting and baseline controls use balanced responsive cards and retain control contracts”. The failing assertion expects the loader not to contain `rollupControls.classList.toggle('hidden', !canApprove)`, while the current source does contain it. Exact related runs WBS Leaf `51373544308` and WBS Consumer Parity `51373544177` fail on the same assertion. This confirms a Gantt source/test contract discrepancy, not a failure of the Users optimization. It remains outside WP-PERF02 and is not changed here.

**Disposition:** The three safe optimizations are implemented: one-pass WBS project indexing in Portfolio, one-pass Activity grouping by parent Module in progress summary, and one Users table snapshot reused in user update. Their focused assertions have passed in the recorded CI evidence, including the Users test at run `51374306143`. No additional same-request read reuse was justified by the reviewed paths without risking mutation/read-after-write/recovery semantics. WP-PERF02 is therefore **implementation complete, exit blocked** until the existing exact-head Gantt regression discrepancy is resolved or formally dispositioned. The sequential programme rule prevents starting WP-PERF03 while WP-PERF02's source-level exit remains unmet. No Gantt source/test change, live Apps Script/Sheets/browser validation, deployment, merge, schema/data change or production action was made.


## 2026-12-23 — WP-PERF02 Gantt regression contract reconciliation

The owner authorized reconciliation of the unrelated Gantt source/test discrepancy against the previously approved view-only behavior. Re-read the active UX/UI tracking record and source: LIVE-F125 and the Gantt visibility correction establish that view-only users see Baseline Comparison only, while Weighted Progress is hidden unless `canApprove` is true. The current application source already follows this rule (hidden in the initial skeleton; revealed by the loader only for approval-capable users). The failing WBS Leaf assertion was stale because it explicitly prohibited the permission-driven hide/show toggle. Updated only the regression test to assert the hidden initial state and permission-driven reveal. The baseline comparison card remains visible and baseline capture remains independently gated by `canApprove`.

**Change boundary:** No application source, role/permission, API, calculation, schema, database data, deployment or live Apps Script/Sheets behavior changed. Browser/device and live role acceptance remain deferred to WP-PERF06. Exact-head regression results are pending; WP-PERF02 must not be marked exit-complete until the applicable regression gate passes.


## 13. WP-PERF02 — Gantt contract reconciliation and source-level exit (2026-12-23)

**Owner decision:** The owner approved reconciliation against the previously accepted Gantt view-only behavior. The authoritative rule is that view-only roles see Baseline Comparison only; Weighted Progress is hidden unless `canApprove` is true. The current application source already implements this rule. The failure was a stale regression assertion that prohibited the permission-driven hide/show behavior.

**Test correction:** Updated only `tests/wbs_leaf_regression.test.js` to require (1) Weighted Progress starts hidden in the Gantt skeleton, (2) the loader reveals it only when approval permission is present, (3) the selector/recalculation controls remain disabled without approval permission, (4) Baseline Comparison remains visible, and (5) baseline capture remains independently gated. No application source or permission behavior changed.

**Exact automated evidence on test commit `eb3bea4118ed588c570de641538348831ee274ff`:**
- WBS Leaf Regression — run `51375002860`: success.
- WBS Consumer Parity Regression — run `51375002876`: success.
- WP-SI01 Consolidated Source Regression — run `51375002855`: success.
- Progress Log Lifecycle Governance Regression — run `51375002908`: success.

The subsequent documentation-only branch head is `c93027073203599f673842f38200b2570437e26a`. The PR #109 head was verified at that SHA and remains Draft/open/unmerged, targeting `main`. The source/test head and subsequent documentation commits are on the existing development branch only.

**Exit decision:** WP-PERF02 meets its source-level exit gate. Its three performance changes remain: one-pass active WBS indexing by Project in Portfolio, one-pass Activity grouping by parent Module in Project Progress summary, and reuse of one Users snapshot in user update. No runtime performance improvement is claimed; measurements remain deferred to WP-PERF06. The sequential programme may proceed to WP-PERF03. No live Apps Script push, live Sheets operation, browser/device acceptance, deployment, merge, schema/data change or production action was performed.

## 14. WP-PERF03 — role-appropriate initial project loading (2026-12-23)

**Status:** Source-level Complete — role-appropriate Client project selection and deferred project-module loading verified; live timing remains reserved for WP-PERF06.

### Baseline finding

The authenticated startup path is `initApp()` → `apiGetBootstrapData()` → `refreshAll()`. The Client role is routed to the Client project-selection landing page and is explicitly denied the Portfolio UI in `switchView()`, but `refreshAll()` previously called `apiGetPortfolioData()` for every role. That Portfolio endpoint reads Projects, Milestones, Risks, Issues, Deliverables, Module, Activity and Task collections, calculates portfolio progress, and returns full Project records. The Client landing page only needs assigned project selector and workspace-heading fields; it does not render Portfolio KPIs, charts, filters or tables.

### Bounded implementation

- Added `apiGetClientProjectOptions()` as a Client-only, read-only selector endpoint.
- The endpoint requires an authenticated Client role and `Projects.view`, derives scope from the server-resolved `assignedProjectIds`, verifies each selected project assignment, excludes archived projects, and reads only the Projects table.
- Its response is limited to `Project_ID`, `Project_Name`, `Project_Category`, `Client`, `Project_Manager`, `Project_Location`, `Project_Status` and `Project_Health`. Other Project columns are not returned.
- Added the endpoint to the private API dispatcher allowlist.
- `refreshAll()` now routes Client accounts to `loadClientProjectOptions_()` and returns without requesting the full Portfolio feed. Non-Client Portfolio behavior remains on the existing `apiGetPortfolioData()` path.
- The client loader preserves a still-assigned selected project, clears a selection that is no longer assigned, rejects incomplete responses, and guards callbacks against changed session token, role, assignment snapshot or superseding request.
- No project module data is fetched until the user selects a project and opens a permitted workspace tab; the existing project-specific APIs and authorization checks remain in place.

### Source commits

- Server endpoint: `501b51de37356a1fb5ce63be776f7ec8944244e3`
- Dispatcher allowlist: `dfea3220cb4020fe7439b444d10c302607aa206b`
- Client startup routing: `b226289a8fe7e7fb465813b2a64f273c4cab91c8`
- Focused tests: `8a60a60a859545101de5e9f63a8d99c7f5d0f804`

### Regression coverage and verification boundary

Added tests in `tests/client_role_access.test.js` for assignment scoping, archived-project exclusion, minimal field projection, one Projects-table read, Projects.view authorization, non-Client rejection before any sheet read, and Client startup routing away from `apiGetPortfolioData()`. The API dispatcher parity test also verifies that the new frontend API method is allowlisted and resolves to a server implementation.

**Exact source/test verification:** source head `a1fcd6b1bf62872f12d9e3da131142eb4a180d65`; latest focused test head `ecbd103c886f132861dcd2004f1109993ba5fc36` (test-only cleanup after the source head). API Dispatcher Contract (`51377268761`) — 254/254 passed; WP-SI01 Consolidated (`51377268819`) — 368/368 passed; Composite Permission (`51377290528`) — 24/24 passed; Progress Log Lifecycle (`51377290326`) — 28/28 passed. WBS Leaf (`51377268844`), WBS Consumer Parity (`51377268888`), WP-SI02 (`51377268879`), Project Progress/Client Presentation Security (`51377269037`), Progress Reporting Security (`51377269224`), Project Controls Recovery (`51377269366`), Database Schema (`51377269328`), Database Import (`51377268794`), Dependency/Archive Recovery (`51377268860`) and Weekly Report Contract (`51377268848`) also passed on source head `a1fcd6b1bf62872f12d9e3da131142eb4a180d65`. The two initial test failures were isolated to stale/over-specific test harness assertions and were corrected without changing the approved Client selector behavior. No unresolved WP-PERF03 source-level regression remains.

**Evidence boundary:** Source inspection and automated Node/mock tests only. No Apps Script runtime timing, browser load measurement, live Sheets access/mutation, schema/data change, deployment, merge or production action occurred. No measured latency or performance percentage is claimed. WP-PERF03 source-level exit is accepted below.

**WP-PERF03 exit decision (2026-12-23):** The initial Client project selector no longer invokes the eight-table Portfolio API; the selector endpoint reads only Projects and returns only the required assigned, active project heading fields. Server-side role, Projects.view and assignment checks remain mandatory. Existing Portfolio behavior for non-Client roles and the bootstrap response contract remain unchanged. Existing project-module APIs continue to load only after a project is selected. The exact-source regression suites and focused role/API tests listed above passed. **WP-PERF03 source-level exit is accepted.** No Apps Script runtime timing, browser acceptance, live Sheets access/mutation, schema/data change, deployment, merge or production action occurred. WP-PERF04 and WP-PERF05 source-level exit records follow; WP-PERF06 is next.

## 15. WP-PERF04 — frontend resource loading (2026-12-23)

**Status:** Source-level Complete — Chart.js no longer blocks initial HTML parsing; chart recovery and regression gates passed.

### Baseline and dependency audit

- `SOURCE_CODE/index.html` loads Tailwind CDN and Chart.js as ordinary blocking scripts in the document head; Google Identity is already `async defer`.
- Chart.js is instantiated in three existing chart surfaces: Project Overview overall-progress doughnut, Project Overview Module/Activity/Task chart, and Portfolio status/progress charts. These charts are used only after the corresponding view/data is available; they are not needed to parse or construct the initial application shell.
- Existing Portfolio chart updates already tolerate an unavailable `window.Chart` by returning without constructing a chart. The Project Overview overall chart already checks `window.Chart`; its WBS chart creation is similarly guarded. The accessible text summaries are retained while the library is pending.
- Tailwind remains a blocking script because it generates the utility CSS used for initial styling; changing its execution timing without a replacement critical-style strategy could cause a flash of unstyled content. No Tailwind loading change was made.

### Bounded implementation

- Changed the Chart.js CDN script to an external deferred script. It downloads in parallel with HTML parsing and executes after parsing instead of blocking the parser.
- Its `onload` event dispatches `pmo-chartjs-loaded`. The listener redraws Portfolio charts if the Portfolio view is active and re-renders Project Overview charts if that view and tab are active and data is already present.
- This covers either completion order: if Chart.js loads first, later data rendering creates the charts normally; if the data response arrives first, the initial view retains its text summaries and the load event creates the charts afterward.
- No chart definitions, chart data, chart types, progress calculations, project APIs, page access, external library version, or business behavior changed. No chart is initialized for a hidden/inactive view solely because the library loaded.

### Source and test commits

- Deferred resource and recovery event: `dedbc9fd00854dcb62acfe3f8dc2df1509292d61`
- Preserved WBS chart summary behavior during the deferred-load window: `30dbc7671076d61ae40f61028c294cb02c15229b`
- Regression coverage and test-helper correction: `39a7d41e2b9ebc6b5b3f3a49792a9d9f2d0a4d06`

### Exact source/regression verification

Source head `30dbc7671076d61ae40f61028c294cb02c15229b`; final test head `39a7d41e2b9ebc6b5b3f3a49792a9d9f2d0a4d06`. API Dispatcher Contract (`51378130976`) passed 255/255; Progress Log Lifecycle (`51378130816`) passed 28/28. WP-SI01 Consolidated (`51378028389`) passed 368/368; Composite Permission (`51378028428`) passed 24/24; WBS Leaf (`51378029031`) passed 123/123; WBS Consumer Parity (`51378028594`) passed 170/170. WP-SI02 (`51378028562`), Project Progress/Client Presentation Security (`51378028353`), Progress Reporting Security (`51378028630`), Project Controls Recovery (`51378028411`), Database Import (`51378028370`), Database Schema (`51378028369`), Dependency/Archive Recovery (`51378028589`), Weekly Report Contract (`51378028457`) and Progress Log (`51378028964`) also passed on source head `30dbc7671076d61ae40f61028c294cb02c15229b`.

The initial API Dispatcher failure at the earlier test head was test-only: the new assertion referenced a helper not defined in this test file. It was corrected to use the existing function extractor; the final API Dispatcher run passed 255/255. No application source change was needed for that test-fixture correction.

**WP-PERF04 source-level exit accepted.** The nonessential chart library no longer blocks initial HTML parsing, and the active chart surfaces recover whether their data or the library loads first. Source and regression checks pass. No runtime/browser timing, live Apps Script/Sheets operation, deployment, merge, schema/data change or production action occurred. Live performance comparison and browser acceptance remain reserved for WP-PERF06. WP-PERF05 source-level exit is recorded below; WP-PERF06 is next.
## 16. WP-PERF05 — source modularization (2026-12-23)

**Status:** Source-level Complete — five cohesive domains separated, original code preserved byte-for-byte, source inventory and regression readers aligned.

### Modules separated

- `ProjectControlsRegistry.gs` — Phase 7 registry APIs, validation, WBS scoping and mutation recovery (416 lines; 13 functions).
- `PmoDigestTriggers.gs` — Phase 17 scheduled digest trigger configuration and run history (355 lines; 8 functions).
- `PmoEscalations.gs` — Phase 18 escalation workflow rules and shared ancillary-sheet header validation (484 lines; 16 functions).
- `PmoSnapshots.gs` — Phase 19 snapshot capture, scope, visibility and metrics (351 lines; 9 functions). It uses the shared `assertAncillarySheetHeaders_()` helper from `PmoEscalations.gs` through the Apps Script project global namespace.
- `ClientPresentation.gs` — Phase 22 client presentation generation, sanitization, publishing and public retrieval (584 lines; 10 functions). The adjacent User Management functions remain in `Code.gs` because they are not part of the Client Presentation domain.

Moved total: 2,190 lines. `Code.gs` is now 10,180 lines. The five extracted blocks were compared against the original `Code.gs` at parent commit `8a22b8d437db3068df8679e7a595aad656155797`; every module matched its original block byte-for-byte, and reconstructed `Code.gs` matched the original after removing only those five blocks.

### Integrity and documentation checks

- Static inventory: 17 `.gs` files and 2 `.html` files. `SOURCE_CODE/README.md` now documents all files and their responsibilities.
- Cross-file static scan found no duplicate function declarations and no duplicate top-level `const`, `let` or `var` names across the 17 `.gs` files.
- Existing function names, API signatures, `PMS_API_ALLOWLIST_`, role checks, data contracts and business logic were not changed by the move.
- Test readers now load the module that owns each moved function or combine the relevant server modules. Relevant GitHub Actions path filters include the new files. WP-SI02 now explicitly runs the public presentation sanitization and snapshot-scope tests.
- The Apps Script source-push workflow already copies all `.gs` and `.html` files in `SOURCE_CODE/`; no manual fixed-file list or Script ID change was introduced.

### Regression evidence

All final applicable runs passed:

- Project Controls Registry Mutation Recovery (`51379931319`).
- API Dispatcher Contract (`51379931415`).
- WP-SI01 Consolidated Source Regression (`51380801947`).
- WP-SI02 Source Integrity Regression (`51380940702`).
- WP-SI03 Progress Measurement Contract (`51379931412`).
- Composite Permission (`51380801913`) and Database Schema (`51381120100`).
- Project Progress/Client Presentation Security (`51380802319`) and WBS Consumer Parity (`51380801944`).
- WBS Leaf (`51379931376`), Progress Log Lifecycle (`51380940774`), Weekly Report Contract (`51379931379`), Weekly Report Mutation Recovery (`51379931404`), Dependency/Archive Recovery (`51379931383`) and Database Import Preflight (`51379931431`).

Initial red runs were caused by test readers still extracting moved functions from `Code.gs`, a WP-SI02 shell line-continuation error, and the readiness test not loading the moved digest/ancillary globals. The test source readers and workflow command were corrected; the final applicable runs listed above passed. No application logic correction was needed to reconcile the module move.

**WP-PERF05 source-level exit accepted.** No runtime behavior, APIs, schema, data, permissions or deployments were changed. No Apps Script push, live Sheets operation, browser/device acceptance, merge or production action occurred.

## 17. WP-PERF06 — final regression and live performance verification

**Status:** In Progress — source-level final audit and live-verification protocol; Apps Script runtime/browser measurements remain pending.

### Final verification boundary

- Reconfirm all applicable regression workflows are green on the final source head and that the PR remains Draft/open/unmerged.
- Use the WP-PERF01 measurement protocol and the approved zero-cost environment. WP-PERF01 explicitly found no standardized runtime instrumentation; use Apps Script Executions durations and browser DevTools navigation/resource timings. Do not add always-on telemetry, a paid service, billing change, deployment, or new performance work package.
- At the final user-controlled live test, compare like-for-like cold and warm loads for Client project selection, Admin/Manager Portfolio landing, and a selected Project Overview. Use the same role, project/data snapshot, browser/device and network conditions as the baseline; record available execution durations, browser navigation/resource timings, request sequence and response sizes; report medians/ranges rather than a single best run.
- Verify deferred Chart.js completion and chart rendering on Portfolio and Project Overview; verify Client selection does not request Portfolio/WBS collections before a project is selected.
- Perform browser acceptance for role visibility, keyboard navigation, mobile layout and console/network errors. Keep live Google Sheets checks read-only; do not mutate database data or schema.
- If the original baseline and current measurement conditions are not comparable, report the limitation rather than claiming a measured improvement.

Do not push source, deploy, merge or perform production actions as part of this source-level continuation. Live runtime/browser acceptance is the final user-controlled gate and must be documented before WP-PERF06 can close. The six-work-package programme remains finite; no seventh work package is authorized.

## 2026-12-24 — WP-PERF06 source integrity follow-up: weighted-progress baseline capture

A reported weighted-progress recalculation produced a successful weight save/roll-up followed by an uncertain baseline-capture result and `Unexpected end of JSON input`. Source tracing identified an empty `Snapshot_JSON` as one direct path to that exact parser error. The affected live row has not been inspected, so this is a mechanism match, not a confirmed incident root cause.

Source hardening committed on the existing branch:
- Fail closed on unreadable latest snapshot, with dedicated best-effort `BASELINE_SNAPSHOT_UNREADABLE` audit; never fall back to an older revision or auto-create a replacement.
- Reject serialized snapshots above 50,000 characters before baseline insert.
- Read back the inserted baseline and verify exact JSON string plus valid object parsing before writing the `CREATE_BASELINE` success audit.
- Display a selected-baseline integrity warning in Gantt when its snapshot is empty or malformed.
- Add focused regressions for no-fallback/audit, size rejection, and insert/read-back failure.

Commits: `a1898197680384ed5a0dd25f488dfc005aebf3cc`, `bbdf3978f8cb44c66c3a62dedf69461b5e56cb64`, `d76613701c7199f222344973e0b24513499b7dda`.

At this initial documentation checkpoint, exact-head CI was still pending; subsequent fixture correction and successful workflow evidence are recorded in the later CI reconciliation section. This is source-level hardening only; no latency/performance claim is made. At WP-PERF06, retain the owner-controlled read-only inspection of the affected Project_Baselines and Audit_Logs rows, then perform Apps Script/browser acceptance and the programme's final before/after measurements. Do not retry the affected weight change until the persisted state is reconciled. No live Sheets mutation, Apps Script push, deployment, merge, or schema/data change is authorized.


## 2026-12-24 — Baseline integrity CI reconciliation

The first source-hardening commit triggered three broader regression failures because the existing `baseline capture audits an audit-write failure after the baseline row is inserted` test fixture did not simulate the new read-back lookup. The production read-back guard was retained. The fixture was updated to return the inserted baseline row by Baseline_ID, preserving the original assertion that a subsequent CREATE_BASELINE audit failure is recorded as a partial persistence outcome.

**Latest verified CI evidence:**
- API Dispatcher Contract Regression — run `51388175397`, success; this executes `tests/wp_si07_frontend_api_alignment.test.js`, including the three new baseline-integrity regressions.
- Progress Log Lifecycle Governance Regression — run `51389780282`, success.
- WBS Consumer Parity Regression — run `51389780196`, success.
- WP-SI01 Consolidated Source Regression — run `51389780308`, success.
- WBS Leaf Regression — run `51389780205`, success.

The three broader suites that initially failed passed after the fixture correction. This confirms the failure was in stale test setup, not a reason to remove read-back verification. The latest fixture correction commit is `91062f5db6a6233175234454fdc85a3c6394730d`. Source hardening commits remain `a1898197680384ed5a0dd25f488dfc005aebf3cc`, `bbdf3978f8cb44c66c3a62dedf69461b5e56cb64`, and `d76613701c7199f222344973e0b24513499b7dda`.

**Current disposition:** Applicable source regression workflows are green on the corrected branch state. PR #109 remains Draft/open/unmerged; `main` untouched. No Apps Script push, live Sheets read/write, deployment, merge, or production action occurred. The affected live Project_Baselines and Audit_Logs entries remain to be inspected read-only by the owner before any retry of the affected weight change. WP-PERF06 remains open for final user-controlled live/runtime/browser verification; no performance improvement claim is made.


## 2026-12-24 — Owner-led read-only baseline incident evidence and source-path assessment

The owner completed read-only inspection of the live `CENTRAL PROJECT REPORTING DATABASE` for `PRJ-BSCS`. Raw sheet inspection confirms `Project_Baselines` contains one matching row: `BL-001`, Revision 1, with an empty `Snapshot_JSON` (0 characters). No `BL-002` row was found. `Audit_Logs` contains two matching partial-failure events: `AUD-00122` for `BL-001` at 2026-12-22 04:44:07 UTC and `AUD-00124` for `BL-002` at 2026-12-22 05:06:34 UTC. Both records have empty `Previous_Value`, `Updated_Value`, and `Reason_For_Change`. The owner cannot confirm whether either baseline row or its snapshot was manually deleted/cleared; manual alteration remains a possible but unverified explanation. Do not classify this as application-caused data loss.

**Source-path review (repository branch only):** `apiCreateProjectBaselineLocked_` builds a JSON snapshot, inserts the baseline, reads it back, validates the JSON object, and then writes `CREATE_BASELINE`. Its catch path calls `auditProjectBaselinePartialFailure_` with persistence stage, insert flags, attempted record, and error. `writeAuditLog_` is designed to serialize non-empty previous/updated values. The current `index.html` weighted-recalculation handler calls `showBaselineRevisionResult_`, which has a distinct failure notification when `baselineCapture.success` is false; the direct baseline-capture handler also checks the returned success and baseline identity before showing success. Thus the repository source contains explicit failure-notification paths, but this does not prove which version was deployed or what the owner actually saw during the December 22 attempts.

**Unresolved discrepancy:** the repository failure-audit path is designed to populate diagnostic values, while the two live audit rows are blank. Possible explanations include deployed-source/version mismatch, failed/altered audit persistence, or manual modification of audit cells. Available evidence does not distinguish them. No notification defect is confirmed; notification accuracy in the actual December 22 execution remains unverified.

**Next controlled action:** stop additional live database probes. Compare the exact deployed Apps Script source/version (especially `apiCreateProjectBaselineLocked_`, `auditProjectBaselinePartialFailure_`, `writeAuditLog_`, and the frontend baseline notification handlers) with this repository branch, and review retained Apps Script execution details if available. Continue source-level diagnosis and regression coverage only where an evidenced gap is found. No baseline retry, recalculation, weight change, row edit/delete/repair, deployment, merge, rebase, or `main` modification is authorized by this investigation. WP-PERF06 remains open pending cause disposition and owner-controlled final validation.


## 2026-12-24 — Follow-up source review: baseline persistence, audit payload, and UI notification

Reviewed current repository source on `pms-modernization/workspace-actions-and-compact-forms` (read-only; no source changes). `apiCreateProjectBaselineLocked_` constructs `Snapshot_JSON`, inserts the row, reads it back, checks exact snapshot equality, parses it as a JSON object, and only then writes `CREATE_BASELINE`. Its catch path calls `auditProjectBaselinePartialFailure_` with a structured payload containing `Persistence_Stage`, insert-attempt/completion flags, the attempted baseline record, and the error message. `writeAuditLog_` serializes non-null updated values and the reason into the corresponding audit columns. Therefore, if this exact source version executed through that failure-audit call, its intended audit payload should not be empty. The live blank payloads remain unexplained and are consistent with—but do not prove—deployed-source divergence, a different/older audit implementation, post-write manual clearing, or a partial/altered persistence path.

The weighted-recalculation path first writes `RECALCULATE_PROGRESS`, then separately calls baseline capture and returns `baselineCapture` with its own success/uncertain/error state. The UI has explicit separate messaging: the recalculation handler calls `showBaselineRevisionResult_`; the direct capture handler verifies response success and matching Baseline_ID/Project_ID before showing success; policy-update handling also displays an uncertain-capture warning. This confirms the repository includes failure-notification branches, but cannot establish which deployment or message was active/seen on 2026-12-22.

**Coverage observation:** the inspected `tests/project_progress_integrity.test.js` covers progress-policy behavior and stubs baseline capture in related tests, but no dedicated test was found in that file for the baseline insert/read-back/partial-failure audit payload sequence. This is a candidate narrow regression-test gap, not yet an approved source change. Do not add a speculative fix until deployed-source comparison and failure-stage evidence establish an actionable defect.

**Current disposition:** repository source notification paths are present; notification defect is not confirmed. Live baseline data is incomplete, but manual deletion/clearing remains possible and application-caused data loss is not established. Next evidence required from owner: deployment/version details for the December 22 deployment and any retained Apps Script execution records for the two attempts. No further live database probing is required at this stage. Continue with source/deployment comparison only; no recalculation, baseline retry, row mutation, repair, deployment, merge, rebase, or main-branch modification.
