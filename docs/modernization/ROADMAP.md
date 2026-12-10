# PMS-VRY Modernization Program

## Scope and delivery principles
Modernize the existing Google Apps Script + Google Sheets PMS-VRY in five phases while preserving current functionality. Work is performed on feature branches, validated, and proposed through pull requests. No changes are applied to production/main without review and approval. Do not migrate platform or rewrite the UI until reliability/security and performance evidence justifies it.

## Phase 4 — Integration, schema reconciliation, and release readiness

**Current source checkpoint (2026-12-10):** PR #108, `pms-modernization/phase4-integration-workflow`, remains Draft/Open/Unmerged. The active hierarchy is **Project → Main WBS → Activity → Sub-Activity → Task**. Sub-WBS is removed from the active source and fresh schema contract. The source-first schema is approved only for guarded creation of a separate fresh database; existing and production databases remain untouched.

**Latest exact source/test CI:** 1,342 passed / 0 failed — Project Controls 860, Project Health 243, PMO Snapshot Insert Integrity 239. The Phase 4 source handover package built successfully. Latest tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.

**Completed in this continuation:** User & Permissions integration fixes now share a canonical fail-closed project-assignment policy; preserve terminal assignment lifecycle history; update only active assignments during profile edits; block hard deletion where assignment history or governed work exists; verify persisted password credentials and session revocation before reporting success. The broader cross-module endpoint/reference/rollback audit continues.

**Remaining release gates:** finish endpoint-by-endpoint Change Set, EVM, Governance/Quality, reporting, and database-transfer transaction/cache/rollback review; reconcile remaining idempotency and API-contract gaps; complete source-level release-gate reconciliation; then synchronize the approved source only to the isolated TEST Apps Script project and verify the actual TEST target/deployment under the existing `USER_ACCESSING` model. Runtime acceptance must remain within the user's zero-cost constraint. No source sync, database initialization/binding change, or WebApp deployment has occurred. Production remains untouched.

Older Phase 1–5 entries below are chronological checkpoints. Any prior statement that Sub-WBS remains a compatibility reader, optional tab, or active foreign-key level is superseded by this Phase 4 retirement checkpoint.

## Phase 1 — Stabilization, audit, security, data integrity
**Status:** Source remediation and automated mocked/static validation are substantially advanced. PR #101 was closed unmerged as superseded; PR #102 is the sole consolidated draft remediation PR, stacked on PR #100. Latest Phase 1 regression run [#1067](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46771118693) passed **125 tests with 0 failures** at code/test commit `c65f6cd2f647f843b2c187554b2d2d6baf98f894`. Per the user's zero-cost decision, live Apps Script runtime/concurrency, browser XSS, and backup/restore tests are waived and remain explicitly unverified residual risks. Final consolidated source review remains in progress. PR #102 remains open/draft; neither PR #100 nor #102 has been merged or deployed.
- Complete source audit: Security.gs, Database.gs, Code.gs, index.html, Presentation.html and module/API cross-check (in progress).
- Targeted remediation PR #100: PMO snapshot insertion lock/header-aware collision scan; five project deletion paths refactored to ID-based locked deletion; bulk cache invalidation after bulk insert. Static and mocked-runtime CI tests pass. Not merged or deployed.
- Consolidated PR #102 (stacked on PR #100; PR #101 closed as superseded): all 19 generated-ID call sites across Code.gs and Security.gs use atomic insertion helpers; mutation paths for project/WBS/activity/dependency/progress/report/workload/procurement/financial, authentication, trusted-admin, escalation, client-deck, digest-trigger, and database-transfer operations are serialized. Regression coverage includes mutation-lock scope, rollback/recovery, HTML hardening, and inline-script parsing. The latest security-hardening source commit `7f6740c65813348ac33c0c31c11b31a2fa5b7dc1` passed CI run #46684065393 with 102 tests, 0 failed, including PBKDF2 vectors, trusted-admin bootstrap tests, and public-source email-hygiene checks. PR #102 remains open/draft; no merge or deployment. Live Apps Script runtime/concurrency, browser XSS verification, and backup/restore rehearsal remain pending.
- Security: token/session lifecycle, Google ID-token validation, authorization coverage, least privilege, admin allowlist, credential storage, login rate limiting, direct API protection, public deck token access.
- Data integrity: ID generation concurrency, uniqueness, foreign-key/project ownership, update field allowlists, deletion and audit snapshots, validation/normalization, formula preservation.
- Reliability: consistent errors and API responses, structured logs, backup/restore testing, rollback strategy.
- Performance: spreadsheet reads/writes batching, cache invalidation, quotas/timeouts, load profiling.
- Deliverables: audit findings (severity and evidence), remediation PRs, test plan, backup/restore runbook, release checklist.

## Phase 2 — Project controls and management intelligence
- Executive portfolio dashboard: project count, schedule/cost health, high risks/issues, overdue actions, milestone look-ahead, approvals queue.
- Health score transparent and explainable; configurable thresholds, weighted schedule/cost/risk/issue/resource/milestone indicators.
- Earned Value Management: PV, EV, AC, SPI=EV/PV, CPI=EV/AC, SV=EV-PV, CV=EV-AC; guard zero denominators and clearly state data quality limitations.
- Forecasting: finish date forecast, cost-at-completion/variance, trend indicators; preserve original approved baseline.
- Critical Path Method: dependency validation, cycle detection, forward/backward pass, total/free float, critical activities, baseline/current comparisons, delay drivers.
- Early warning rules: overdue tasks, progress lag, high/critical risk, overdue issue/action, approval aging, milestone predecessor gaps, budget burn vs progress, resource overload.
- Alerts include severity, project, record link, owner, trigger evidence, recommended action, due date, status/acknowledgment; notifications are configurable and non-spam.

## Phase 3 — Scheduling, progress standards, API architecture, workflow, governance, and quality

**Current source status (2026-12-05):** Phase 3 remains in progress on Draft PR #105. Latest source/test head: `761abd181eada2c56bf7410bee3eb3e161645bfd`; Project Controls **541 passed / 0 failed**, Project Health **175 passed / 0 failed**, and PMO Snapshot Integrity **188 passed / 0 failed** (904 total). These are Node/mock/static checks only. No production deployment, live Sheets write, or schema migration has been performed.

- **Scheduling and Gantt:** one relationship-aware CPM contract across Apps Script and Node, FS/SS/FF/SF dependencies, signed whole-working-day lag/lead, cycle detection, forward/backward passes, total float, critical path, and explicit separation of calculated criticality from manually marked critical activities.
- **Project calendars:** immutable versioned calendar definitions, explicit working weekdays/holidays/exceptions/timezone metadata, compare-and-set project assignment history, calendar-aware Gantt forecast dates, and exact calendar version/hash retained in approved schedule baselines. No default workweek or holiday set is assumed.
- **Progress standards:** explicit approved activity weights, manually approved WBS weights, quantity-based accomplishment, duration-based weighting, and accepted quantity-based accomplishment; strict coverage/denominator validation, non-duplicative hierarchy roll-ups, true 0% versus unavailable semantics, and source-level rollback on partial writes.
- **Earned Value Management:** approved time-phased PV baseline contract, objective EV evidence, period AC source, explicit currency and as-of date. Operational EVM remains unavailable until Apps Script has a governed time-phased cost baseline and period evidence source; aggregate budget, commitments, and progress are not substitutes.
- **API architecture/interconnection:** versioned metadata for modern RPCs, 92 application endpoint signatures cross-checked against source, authentication allowlist coverage, permission/project-ownership checks, and a documented owning-module dependency map. Remaining endpoint-specific nested schemas, common error codes, idempotency, and delegated call-graph review must be completed without breaking legacy clients.
- **Change management:** change requests, complete scope/schedule/cost/resources/risk/documents/quality impact assessment, assigned ordered approvals, delegation, separation of duties, rejection evidence, and immutable next-baseline linkage. Approved status currently links a prepared baseline; a structured machine-executable change set and atomic cross-module apply/compensation transaction are still required before claiming source-module propagation.
- **Unified action register:** source-linked actions across risks, issues, meetings, reports, approvals, documents, and quality records; owner, priority, due date, status, evidence, and audited lifecycle.
- **Approval workflow:** configurable stages, roles, decision history, comments, delegation/aging, immutable decision attribution, and audit-linked transitions.
- **Document control:** immutable document revisions, sequential supersession, review/approval/rejection, transmittal issue/receipt acknowledgement, and approved-document evidence references.
- **Quality management:** inspection requests/results, NCR lifecycle, corrective/preventive action and verification, and evidence-backed quantity acceptance. Quality acceptance contributes to progress only when the project explicitly selects that method.
- **Migration and release:** additive schema migration and rollback runbook are prepared but not executed. A disposable spreadsheet-copy rehearsal, real-identity Apps Script/browser acceptance, and production release decision remain separate gates. The user's no-live-testing/zero-cost constraint means Phase 3 can be source-complete but must not be represented as deployment-accepted.

## Phase 4 — User experience, reporting, mobile, and durable mutation idempotency
- **Carry-forward from Phase 3:** implement safe durable idempotency for eligible legacy mutations using a stable caller-supplied per-intent key and a durable replay ledger transactionally coupled to the mutation. Specify replay, in-progress and failure semantics; key scope/retention; payload conflict behavior; authorization/project scoping; concurrency; partial-write recovery; response replay; and legacy-client compatibility. V2 `requestId` remains correlation-only until this is implemented. Do not use payload-hash deduplication or a fresh key per retry. Add deterministic source tests for same-key replay, concurrent duplicates, conflicting payloads, crash/partial-write recovery and retention.
- Dashboard filters, saved views, actionable lists, bulk actions with confirmation.
- Mobile-first forms for field progress, photos/evidence, issue/risk capture, approvals.
- Report templates: weekly/monthly, executive, schedule, cost, risk, action, procurement, resource.
- CSV/Excel/PDF export with access controls and data masking as appropriate.
- Notifications: email/optional channels, preference settings, digest and escalation cadence.

## Phase 5 — AI and advanced analytics
- Permission-aware PMS Advisor grounded in live records: progress summaries, risk/issue analysis, delay causes, overdue action prioritization, report drafting.
- Cite record IDs and supporting facts in generated answers; distinguish observed data from inference; never silently modify records or approved baselines.
- Scenario planning: schedule/resource/cost what-if comparisons with assumptions and scenario isolation.
- Predictive indicators only after sufficient historical data and quality validation; show confidence and avoid overclaiming.

## Sequencing and acceptance gates
1. Audit baseline and backup verified before code changes.
2. P1 critical/high findings remediated and regression tests pass.
3. Phase 2 calculations independently verified against sample cases and existing project data.
4. Phase 3 approval/record transitions tested for permissions and audit history.
5. Phase 4 usability, mobile, export, notification tests pass.
6. Phase 5 privacy/permissions, grounding, prompt-injection, and no-write-by-default tests pass.

## Current first-pass observations
See [AUDIT_REPORT.md](AUDIT_REPORT.md). This is a preliminary review of retrieved source portions, not a completed full-code audit.


- Additional HTML taint-scan follow-up: Project Planned / Actual Progress values are coerced to numbers before HTML interpolation in both served templates; regression coverage passed in run #46681293942.


- Password hashing follow-up: the custom PBKDF2-HMAC-SHA256 implementation now has known-answer tests and a 120,000-iteration comparison against Node `crypto.pbkdf2Sync`; CI run #46682184941 passed 95/95. Live Apps Script runtime/performance validation remains open.

- Trusted Administrator bootstrap: hardcoded addresses were removed from the current InitialSetup.gs; a one-time Script Property is now used and deleted after successful initialization. CI run #46683294908 passed 100/100. Historical Git commits still retain the previous literals.

- Public-source email hygiene: hardcoded addresses removed from current setup/warning source and replaced with generic examples in both served HTML templates. CI run #46684065393 passed 102/102. Historical Git commits may retain prior email literals and the deleted archive blob; `PMS_Source Code.zip` was removed from `main` in commit `a6c78e65812a4622f0399defc78489d8dd6eaefa`. No Git history rewrite has been performed.


### Phase 1 no-live-testing decision (2026-12-02)

The user elected to complete Phase 1 without live Apps Script, Google Sheets, browser, or restore testing to avoid additional cost and manual test-environment work. Phase 1 evidence is limited to source review and automated Node/mock/static checks; the latest suite passed 105/105 in run #46695372163. This does not prove actual Apps Script runtime behavior, Google Sheets integration, browser XSS resistance, backup/restore, or PBKDF2 performance in Apps Script. Carry these limitations into the Phase 1 handover and do not claim live-runtime verification. apiUpdateUser() compensating rollback and its regression assertions were added in commits 3d199823b4797a68141646d6f8e1d3dd5c3d2db7 and e9eec835108f6f3cf876d7036af8367daac74dae.


### Administrator deletion rollback follow-up (2026-12-02)

apiAdminDeleteUser() now snapshots the user, credentials, sessions, related assignments, trusted-admin allowlist, and matching pre-existing deletion-audit IDs before destructive writes. On failure it attempts restoration under the same ScriptLock and removes the failed deletion audit entry. Regression assertions passed in run #46696350148: **106 tests, 0 failed**. This is automated source-level evidence only.

### Obsolete archive branch cleanup (2026-12-02)

PMS_Source Code.zip was removed from the PR #100 base branch and PR #102 head branch, in addition to main. The ZIP payload was not inspected before deletion; historical Git objects may remain.

### Progress write-path compensation follow-up (2026-12-02)

The project progress engine now compensates partial Sub WBS/Main WBS/Project roll-up writes, restoring only progress columns. Progress log create/update and review APIs now compensate the log/approval row, linked activity fields, and audit entries when schedule synchronization fails. GitHub Actions run #46698350502 passed **109 tests, 0 failed**. Evidence is Node/mock/static only; actual Apps Script runtime failure injection remains waived and unverified.


### User status mutation rollback (2026-12-02)

Activation/deactivation now snapshots and compensates the user status, auth sessions, trusted-admin allowlist, and new audit entry on failure. Automated source-level regression run #46766043671 passed **110 tests, 0 failures**; live runtime verification remains waived.


### Project-scoped delete/audit transaction hardening (2026-12-02)

Final source review found several delete APIs that deleted records then wrote audit logs without holding the shared ScriptLock or compensating if the audit write failed. The six WBS/control/report/workload/procurement/financial delete APIs now re-authenticate and re-read records while locked and use a shared rollback helper to restore deleted rows and remove newly-created failed audit entries. The WBS delete guardrails for child records/dependencies and its legacy response fields were preserved. Regression tests updated. GitHub Actions run [#46766643454](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46766643454) passed **111 tests, 0 failures**. Source/mock/static tests only; live failure injection waived.


### Project/report/workload/procurement/financial save transaction hardening (2026-12-02)

The shared save/audit compensation helper now handles create/update and audit failures for Weekly Reports, Team Workload, Procurement, and Financials. Project update now uses the same helper for its update/audit sequence. It restores the previous row on update failure, deletes a newly created row on create failure, removes newly-created audit entries, and surfaces incomplete rollback. Regression assertions added. GitHub Actions push run [#46767663922](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46767663922) passed **114 tests, 0 failures**. Node/mock/static evidence only; live Apps Script failure injection remains waived.


### Project-control, archive, and Main/Sub WBS save rollback (2026-12-02)

The shared save/audit compensation helper now also covers Project Controls registry create/update, Project archive/restore, and Main/Sub WBS create/update. The helper restores prior records or removes new rows and failed audit events on write failure. GitHub Actions run [#46768389936](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46768389936) passed **115 tests, 0 failures**. Source/mock/static only; live failure injection remains waived.


### Activity dependency/audit rollback (2026-12-02)

The activity create/update path already compensated dependency synchronization failures; it now also compensates if the audit write fails after schedule/dependency changes. It restores the activity and prior dependency rows, removes a newly created dependency and failed audit entries, and reports incomplete rollback. Regression assertions added. GitHub Actions run [#46768723075](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46768723075) passed **116 tests, 0 failures**. Source/mock/static only.


### Digest trigger configuration rollback (2026-12-02)

Digest trigger configuration now snapshots Script Properties and existing trigger count, performs configuration and audit under the shared ScriptLock, and compensates property/trigger/audit changes if any step fails. Regression assertion added. GitHub Actions run [#46769037166](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769037166) passed **117 tests, 0 failures**. Source/mock/static only; Apps Script trigger restoration behavior not live-verified.


### Database backup/template copy rollback (2026-12-02)

Backup creation now trashes a newly created backup copy and removes its newly-written audit entry if later audit processing fails. Database template creation trashes the partial template if sheet-copy creation fails. Regression assertions added. GitHub Actions push run [#46769334171](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769334171) passed **118 tests, 0 failures**. Source/mock/static only; actual Google Drive/App Script rollback behavior is not live-tested.


### Password reset and WBS archive/restore rollback (2026-12-02)

Administrator password reset now snapshots credentials and sessions and restores them/removes the failed audit event if later steps fail. WBS archive/restore now uses the shared save/audit rollback helper. Regression assertions added. GitHub Actions push run [#46769648761](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769648761) passed **120 tests, 0 failures**. Source/mock/static only.


### PMO snapshot and multi-tab database transfer rollback (2026-12-02)

PMO snapshot capture now appends and audits under the shared lock and compensates the snapshot/audit on failure. Start-fresh and database-import now capture per-tab data/formula snapshots before destructive writes, restore the original tabs if an operation or audit fails, and retain the pre-operation backup if rollback fails. Regression assertions added. GitHub Actions run [#46770823158](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46770823158) passed **124 tests, 0 failures**. This is source/mock/static evidence; live Apps Script/Sheets/Drive restoration is unverified.


### Weighted progress rollback (2026-12-02)

Weighted progress recalculation now snapshots the project and Main/Sub WBS progress fields, serializes recalculation and audit, and compensates the snapshots plus failed audit if later steps fail. Regression assertions added. GitHub Actions run [#46771118693](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46771118693) passed **125 tests, 0 failures**. Node/mock/static only.


### Export audit timing and digest-send audit failure behavior (2026-12-02)

CSV export audit events now occur only after CSV conversion succeeds. Digest email dispatch now returns an explicit audit warning if sending succeeded but audit logging failed, avoiding a thrown error that could prompt the caller to resend and duplicate email. Regression assertions added. GitHub Actions run [#46771653478](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46771653478) passed **126 tests, 0 failures**. Source/mock/static only.


### PR base ancestry review finding (2026-12-02)

PR #102 reports base SHA `5684738cf29cd87bc65dd1aaf100348a90f5c374`, while the target base branch currently points to `2b99ee18699836bba9c27ebc2fe406d515b66a81`. The compare operation reports diverged history (head 473 commits ahead, 1 behind) although the PR file list is 25 files and GitHub reports `mergeable=true`, `mergeable_state=clean`. This discrepancy is not resolved; PR remains draft and unmerged. The archive deletion is present in both branch trees but still appears in the PR changed-file list due the stale base metadata. Resolve/refresh the PR base ancestry before considering merge.


## Phase 1 final status correction — 2026-12-02

This section supersedes the earlier progress statements in this roadmap that describe PRs #100/#102 as open, draft, or unmerged. Those statements were accurate at their original checkpoints but are now historical.

- **PR #100:** merged into `main`.
- **PR #102:** consolidated remediation retargeted to `main` and merged at `3a7698ee1cd9cb24d9db92596bee8ad5042c7e1f`.
- **PR #103:** branch synchronization completed and merged.
- **Final consolidated CI before merge:** run [#46825491103](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46825491103), 135 passed / 0 failed.
- **Phase 1 source remediation and GitHub integration:** complete.
- **Production deployment and live runtime acceptance:** not performed and not certified. The repository does not include an Apps Script manifest, clasp project link, or deployment workflow; target project identity, bound spreadsheet, Script Properties, execution identity, and access audience must be established from the intended Apps Script project.

See [DEPLOYMENT_HANDOVER.md](DEPLOYMENT_HANDOVER.md), [PHASE1_RUNTIME_TEST_PLAN.md](PHASE1_RUNTIME_TEST_PLAN.md), and [BACKUP_RESTORE_RUNBOOK.md](BACKUP_RESTORE_RUNBOOK.md) for the remaining deployment/runtime gates. Do not describe Phase 1 as production-deployed until those gates have been completed.


## Phase 2 implementation checkpoint — 2026-12-02

Phase 2 has resumed on a clean branch based directly on the current Phase 1 `main`: `pms-modernization/phase2-mainline`. Draft PR [#104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104) carries forward the earlier project-controls work without merging its stale, heavily diverged 110-commit branch wholesale.

- [x] Dependency-free CPM/EVM calculation modules and explicit unavailable states.
- [x] PMS schedule/baseline/progress/finance/risk/issue/milestone adapters.
- [x] Permission-aware read-only Apps Script project-controls and portfolio summary endpoints.
- [x] Authenticated API allowlist entries for the new endpoints.
- [x] Portfolio Project Controls Watchlist and project-level read-only drill-down.
- [x] Baseline snapshot quality/drift and synthetic CPM fixture coverage.
- [x] Deterministic read-only early-warning alerts with stable per-project IDs, severity counts, and coverage-gap indicators in the portfolio watchlist; no persistence or notifications.
- [x] Generic weighted health scoring engine that requires explicit organization-supplied thresholds, weights, metric direction, and score-point mapping; score withheld for incomplete data.
- [x] Hardened module permission handling: denied schedule data remains unavailable throughout the report; portfolio progress fields/KPIs are withheld without WBS Schedule access.
- [x] Financial warning calculations now treat missing/invalid amounts as incomplete rather than zero; weighted progress requires complete valid inputs and calendar dates are strictly validated.
- [x] Latest CI on branch head `13e1cb63d96f3ea47654958f79226f32bfe379a6`: Project Controls **76/76**, Project Health **85/85**, PMO Snapshot Insert Integrity **135/135** (runs [#46890905970](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46890905970), [#46890905131](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46890905131), [#46890904921](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46890904921)); **296 passed, 0 failed**. These are Node/mock/static checks, not live Apps Script/Sheets acceptance.
- [ ] Finish PR review and keep the work unmerged until review/approval.
- [ ] Define an approved time-phased cost baseline and control-period actual-cost source before calculating live PV/EV/SPI/CPI. Current budget/commitment/spend fields are not sufficient and must not be used to fabricate EVM.
- [ ] Obtain organization-approved health thresholds, weights, and score-point policy before enabling numerical health scores.
- [ ] Design persistent early-warning ownership, acknowledgment, aging, closure and audit lifecycle; notifications remain disabled by default.
- [ ] Complete forecast/reporting extensions (remaining implementation scope; do not treat the current CPM/EVM calculators as live integrated forecasting).
- [ ] Execute controlled staging validation. Production deployment, live data changes, and notifications remain out of scope.
See [PHASE2_IMPLEMENTATION_STATUS.md](PHASE2_IMPLEMENTATION_STATUS.md) for implementation details and limitations. See [PHASE2_ACCEPTANCE_CHECKLIST.md](PHASE2_ACCEPTANCE_CHECKLIST.md), [PHASE2_ALERT_LIFECYCLE_DESIGN.md](PHASE2_ALERT_LIFECYCLE_DESIGN.md), and [PHASE2_EVM_DATA_REQUIREMENTS.md](PHASE2_EVM_DATA_REQUIREMENTS.md) for the release gates and governance requirements. These CI runs are Node/mock/static tests, not live Apps Script or Google Sheets acceptance.



## Phase 2 final repository status — 2026-12-03

This section supersedes the earlier Phase 2 implementation checkpoint above.

- **PR #104:** merged into `main` by squash merge.
- **Merge commit:** `38af4be465685013cfa6165bb4cd7255b01542ac`.
- **Repository implementation:** complete and integrated into `main`.
- **Latest pre-merge CI:** Project Controls 124/124, Project Health 133/133, PMO Snapshot Integrity 172/172; all three workflows passed on the same source/test head.
- **Post-merge CI:** Project Controls 124/124 and Project Health 133/133 passed on the merge commit. PMO Snapshot Integrity remains covered by its successful pre-merge PR workflow; its workflow is not configured for push events on `main`.
- **Source handover:** Phase 2 package workflow added to the repository; artifact is generated from `main` and retained for 30 days.
- **No production deployment:** Apps Script runtime, real-identity permission, isolated Sheets, and deployed browser acceptance were not performed. No live records, schema, triggers, or notifications were changed.
- **No paid services:** only the existing standard GitHub Actions hosted runners and local Node test commands were used. If included Actions quota is unavailable, future workflow runs should stop rather than be upgraded to paid usage.

Phase 2 repository implementation is complete. Production/deployment acceptance and organization-governed extensions remain separate and are not certified as complete. See `PHASE2_IMPLEMENTATION_STATUS.md` and `PHASE2_ACCEPTANCE_CHECKLIST.md`.

## Phase 3 revised direction — 2026-12-03 (user-confirmed)

The following workstream is mandatory and takes priority at the start of Phase 3, ahead of expanding workflow modules:

1. **Scheduling and Gantt standards:** reconcile the Node CPM module, native Apps Script CPM, Gantt renderers, and report calculations. Establish versioned project calendars, dependency semantics, lag/lead units, baseline/forecast/actual distinctions, and consistent schedule results. The current Phase 2 FS/zero-lag, whole-working-day CPM capability remains the safe supported baseline until additional rules are approved and tested.
2. **Progress measurement standards:** establish one configurable framework for weighted milestones, units completed, physical percent complete, and other approved methods. Keep planned progress, actual physical progress, earned progress, and SPI distinct. Define complete, non-duplicative roll-ups and preserve unavailable values separately from genuine 0%.
3. **EVM/financial integration:** connect progress to EV only through approved objective measurement and an approved time-phased cost baseline. Aggregate budget, commitments, and actual spend must not be treated as PV/EV/AC.
4. **API architecture and interconnection:** document common request/response contracts, stable project-scoped IDs, foreign keys, permission enforcement, date/time/currency/percentage/null semantics, error codes, audit provenance, transaction/rollback boundaries, versioning, and cross-module synchronization.
5. **Governance and quality integration:** approved changes must carry impact assessment and controlled propagation to scope, schedule, cost, risk, documents, and quality evidence. Prior approved baselines remain immutable and traceable.

The detailed charter, initial source inventory, cross-module map, safeguards, and acceptance criteria are maintained in [PHASE3_SCHEDULING_PROGRESS_API_ARCHITECTURE.md](PHASE3_SCHEDULING_PROGRESS_API_ARCHITECTURE.md).

### Phase 3 acceptance gate (mandatory)

- One authoritative scheduling contract and consistent Gantt/CPM results across all views.
- Validated dependencies, critical path, float, baseline comparisons, and explicitly configured calendar rules.
- One configurable, traceable progress framework across WBS, Gantt, dashboards, EVM inputs, and reports.
- Clear separation of planned, actual physical, and earned progress.
- EVM unavailable unless approved time-phased PV/EV/AC sources and control-period rules exist.
- Consistent permission-aware API contracts and reliable cross-module relationships.
- Approved changes update only authorized affected baselines through auditable transactions; prior revisions remain immutable.
- Automated regression tests cover cross-module calculations, permissions, synchronization, incomplete data, and rollback.

**Delivery status:** this is an approved direction and workstream charter, not a claim that Phase 3 engineering or production acceptance is complete. The work is source-level and zero-paid-service; no live deployment or data migration is authorized.


### Phase 3 implementation checkpoint — 2026-12-03

Phase 3 work is active on Draft PR #105. The branch contains relationship-aware CPM across Node and Apps Script (FS/SS/FF/SF and signed working-day lead/lag), explicit immutable project-calendar versions and calendar-aware Gantt forecast-date mapping, calendar identity in schema-version-3 baseline snapshots, a configurable progress-method registry with WBS hierarchy validation, and an approved time-phased EVM input contract. Governance/quality work includes project-scoped change requests and ordered assigned approvals, unified actions with validated project-member owners and cross-module source linkage, approved document-record evidence validation, a project meeting register with minutes/decisions and cancellation audit, controlled document revisions with issued/received transmittal audit, inspection/NCR/CAPA/acceptance APIs, permission ceilings, project workspaces/forms, and additive schema migration code. Latest complete CI on code state `df68f1f` passed Project Controls **259/259**, Project Health **170/170**, and PMO Snapshot Integrity **174/174**. The API inventory covers **92** top-level declarations across `Code.gs` and `Governance.gs` (91 private RPC methods plus the public tokenized client-deck reader) and identifies delegated/specialized authorization paths.

The Phase 3 schema migration and release runbook is prepared but the migration has not been executed. The approved-change decision currently links a new immutable baseline but does not yet atomically propagate approved changes into every affected source module. Operational EVM remains unavailable until approved time-phased PV, objective EV evidence, and mapped AC sources are connected. Controlled Apps Script/Sheets runtime acceptance remains unverified. No production deployment, live spreadsheet writes, or paid services have been used. Phase 3 is therefore **not complete**.


### Phase 3 implementation checkpoint — 2026-12-04

This checkpoint supersedes the 2026-12-03 Phase 3 implementation checkpoint above.

- **Scheduling/Gantt:** Apps Script and Node CPM support FS/SS/FF/SF relationships, signed working-day lag/lead, forward/backward passes, total float and critical path. Versioned project calendars and append-only assignments are implemented. The Gantt API maps CPM offsets to dates using the assigned calendar version, including holidays and exceptions; calendar application is explicitly reported rather than assumed.
- **Progress:** method-aware progress calculation, WBS hierarchy roll-ups, accepted-quality quantity support, partial-write compensation, and strict distinction between genuine 0% and missing/invalid/out-of-range progress are implemented across relevant displays and adapters.
- **Governance/change propagation:** `ChangeSet.gs` now implements a lock-protected Apps Script change-set transaction with approval and baseline provenance checks, optimistic revisions, durable journal, audit and reverse-order compensation. This supersedes the earlier statement that approved changes only linked a new baseline without atomic source propagation.
- **EVM:** ten project-scoped Apps Script endpoints, additive baseline/EV/AC/control/snapshot schemas, independent EV/AC period reconciliation, baseline-revision provenance, duplicate source-link protection and cumulative period-end PV/EV/AC, SPI/CPI and EAC calculation are implemented. The Project Controls API/UI exposes approved EVM snapshots only with both schedule and Financial Monitoring permissions. This supersedes the earlier statement that operational EVM source APIs were not yet connected.
- **API architecture:** an opt-in versioned `apiDispatchV2` gateway and common response envelope are implemented. Legacy dispatch remains for compatibility; not every legacy client/caller has migrated to endpoint-specific nested schemas, idempotency and transaction metadata.
- **Latest fully verified combined CI checkpoint:** commit `1540486cec258c16b934dd2c4fec376bc3dedb25` passed Project Controls **352/352**, Project Health **170/170**, and PMO Snapshot Integrity **174/174**. Later EVM baseline-isolation/rejected-source, source-link deduplication, Gantt/EVM integration-test inclusion and currency-safe drill-down changes are newer than that verified checkpoint. An intermediate Project Health run failed on an outdated assertion for the removed currency warning; the UI and assertion have since been corrected. A clean run on the current head remains required.
- **Remaining for Phase 3 source completion:** obtain clean CI on the current head; finish the remaining endpoint-specific API contract/idempotency adoption across legacy callers; complete the final cross-module audit and handover/release documentation.
- **Acceptance boundary:** the migration runbook is prepared but has not been run against any live or disposable spreadsheet. Apps Script deployed-runtime/real-identity/browser acceptance remains unverified. No production deployment, live spreadsheet write, paid service, paid runner or spending-limit change has been initiated.

Phase 3 remains **in progress**, not complete. Repository source completion and live deployment acceptance are separate gates.


### Phase 3 implementation checkpoint — 2026-12-04 (CI and API audit refresh)

This checkpoint supersedes the earlier 2026-12-04 checkpoint's statement that a fresh current-head CI run was still required.

- **Verified source-code CI:** PR #105 code commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` passed Project Controls **367/367**, Project Health **171/171**, and PMO Snapshot Integrity **174/174**. GitHub run IDs: `47240194244`, `47240194253`, and `47240194302`. The three suites overlap; the totals are not unique test cases.
- **Documentation-only follow-up:** subsequent commits refreshed the API inventory, signature manifest, architecture checkpoint, and change-set contract. No application source was changed after the verified code commit in this documentation refresh; CI counts above are therefore explicitly attributed to `8fd2833`, not to the later documentation commits.
- **API inventory:** 103 application RPC declarations across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`, plus five security/dispatch declarations, 108 total. The JSON manifest is checked by `tests/api-signature-inventory.test.js`.
- **API V2:** `apiDispatchV2` supplies an opt-in version-1 common response envelope, stable error codes, request IDs, and retryability metadata. Legacy dispatch remains available. Endpoint-specific nested schemas and migration of all legacy callers are not complete.
- **Approved change-set:** the Apps Script adapter is present in `ChangeSet.gs`; it uses ScriptLock, project-scoped approval and baseline checks, optimistic record revisions, a durable journal, audit, reverse-order compensation, and blocks uncertain rollback states. Tests are source/mock checks, not live Sheets acceptance.
- **Remaining source work:** complete endpoint-level nested schemas and V2 caller adoption; broaden idempotency/transaction metadata across legacy mutations; finish cross-module permission, ownership, foreign-key, and side-effect audit; finalize handover/release documentation.
- **Acceptance boundary:** no production deployment, spreadsheet migration, live data mutation, paid service, or paid runner has been used. Deployed Apps Script/identity/browser acceptance and disposable-spreadsheet migration rehearsal remain unperformed. Phase 3 remains **in progress**.


### Phase 3 implementation checkpoint — 2026-12-04 (post-CI integrity hardening)

This checkpoint supersedes the previous note that all follow-up commits were documentation-only. New source and regression-test changes were committed after the verified CI checkpoint, and fresh CI has not yet run on the latest head.

- **Change-set idempotency:** committed transaction IDs are now bound to a canonical SHA-256 fingerprint of the normalized request. Replays with the same request remain idempotent; a changed payload or legacy journal row without a verifiable fingerprint is rejected. The additive migration adds `Request_Fingerprint` to `Change_Set_Journal`.
- **Change-set compensation:** partial create/update/delete writes now attempt immediate local compensation. Failed local compensation is explicitly marked as rollback failure so the journal cannot incorrectly claim a clean rollback. Rollback deletion of a just-created quality inspection is allowed only for the same change-set ID and never for an accepted inspection.
- **Baseline integrity:** change-set execution revalidates the schema-version-3 baseline snapshot and explicit calendar provenance at execution time, not only when the change request is approved.
- **EVM period close:** approval now revalidates the period against the approved baseline, status date, and currency; it scans all EV/AC rows for that baseline period and rejects out-of-period dates rather than silently excluding malformed rows.
- **API V2:** pre-wrapped envelopes now receive endpoint/request-ID metadata when missing; reused change-set fingerprints map to CONFLICT and uncertain rollback/recovery states map to TRANSACTION_FAILED.
- **Database reset/runbook:** the migration runbook now documents 17 additive Phase 3 tabs, including EVM ledgers/controls/snapshots and the change-set journal. Start Fresh reset regression coverage includes the EVM and journal tabs while preserving the organization-level calendar catalog.
- **Verification boundary:** latest verified source-code CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). Current branch head `66930f44a516e260075d5cc7356ba82a0ce75a41` includes the newer source/test changes and has no fresh workflow runs attached. Do not treat the older green CI as validation of these newer changes.
- **Remaining:** obtain fresh CI on the current source head; continue endpoint-specific schema/idempotency adoption and cross-module authorization/foreign-key/side-effect audit; complete final handover documentation. Live Apps Script/Sheets runtime acceptance and migration rehearsal remain unperformed. No production deployment or paid service has been used.

Phase 3 remains **in progress**.


### Phase 3 implementation checkpoint — 2026-12-04 (EVM baseline integrity)

- EVM cost-baseline definitions now receive a canonical SHA-256 hash over project identity, revision, currency, BAC, exact time-phased period JSON, source change request, superseded baseline, creator and creation timestamp. The hash is rechecked before approval and whenever the latest approved baseline is consumed.
- Approved EVM baseline revisions must form a unique, contiguous sequence beginning at revision 1; gaps, duplicates, or hash mismatches fail closed rather than selecting an arbitrary baseline.
- The additive EVM cost-baseline schema now includes `Definition_Hash`; migration tests and source tests cover the field, canonical hash behavior, tamper detection, and revision-sequence validation.
- Latest verified source-code CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). Current head is newer and has no fresh workflow runs attached. The new EVM hash/revision work and other post-checkpoint source changes remain unverified by CI.
- Phase 3 remains in progress; no live migration, production deployment, or paid service has been used.


### Phase 3 implementation checkpoint — 2026-12-04 (governance and baseline sequencing)

- All 20 governance write endpoints now refresh module permission and project assignment after acquiring the shared Apps Script ScriptLock. Document transmittal receipt also rechecks that the authenticated actor is the named recipient inside the lock.
- Project baseline history is validated as a complete, consecutive sequence of approved schema-v3 snapshots. Change requests must submit against the latest source baseline and can be approved only against the immediately following latest target baseline; execution rechecks the same pair.
- A new schedule baseline or another change request is blocked while an earlier approved change request lacks a Committed journal entry. One request is bound to one change-set transaction ID; duplicate journal rows, multiple transaction IDs, missing/invalid SHA-256 fingerprints, and uncommitted states fail closed.
- The governance data model and change-set contract were corrected: the target baseline is already approved before change-set execution and is not created or rolled back inside the source-record transaction. The transaction applies the allowlisted source-record changes and journals compensation status.
- Regression coverage was added for locked permission refresh, baseline history, request gating, one-transaction-per-request, and change-set journal integrity.
- **Verification:** latest verified CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). The current source/test head is newer and has no fresh workflow runs attached. These latest changes are not yet CI-verified. No live migration, production deployment, or paid service has been used.


### Zero-cost presentation and authorization hardening — 2026-12-04

- Client presentation generation now defaults to a deterministic local slide-deck builder. Gemini API calls are disabled unless both PMS_ENABLE_GEMINI_PRESENTATION_GENERATION=true and PMS_ALLOW_BILLABLE_GEMINI_USAGE=true are explicitly set in Script Properties. Existing GEMINI_API_KEY presence alone does not trigger an external request.
- Client presentation generation rechecks project permission, privileged role, and project assignment immediately before any opted-in external call and again after acquiring the deck-write lock.
- Deterministic fallback preserves genuine 0% and displays missing/invalid progress as Unavailable; it does not invent dates, statuses, or project metrics.
- This protects the zero-budget constraint by preventing default external API usage. No Gemini API request has been made during this repository work.


### Phase 3 implementation checkpoint — 2026-12-04 (V2 schemas, transaction and CI refresh)

- V2 request schema registry validates top-level argument count and primitive/container types for 102 API endpoints before dispatch. Both `index.html` and `Presentation.html` dashboard clients route through V2 and preserve their legacy callback contract; together they reference 90 distinct API endpoints, with 53 used by Presentation and overlapping the main client set. Only the tokenless login bootstrap `apiDispatch` call remains legacy; authenticated session refresh/bootstrap and digest email use V2. Request IDs are constrained to safe characters/length, legacy `success:false` results are normalized with details, and the V2 boundary invokes nested change-set contract validation before dispatch. Other endpoint-specific nested schemas and migration of remaining direct legacy RPCs remain open.
- Change-set caller payload validation now rejects caller-controlled project/record identity, revisions, transaction/audit fields and approval/workflow actors/timestamps. Document revision and quality inspection creation/result/evidence/transmittal decisions remain on dedicated APIs. The Apps Script adapter now exposes the request-journal reader required to enforce one transaction ID per request.
- Change-set audit events are labelled as apply attempts until the durable journal determines Committed/Rolled_Back outcome. Project assignment and active-project status are rechecked inside the transaction lock.
- Client presentation generation uses deterministic local output by default; Gemini external calls require two explicit Script Properties opt-ins and are otherwise not made.
- Calendar mutation helpers reauthorize after ScriptLock, verify stored definition hashes, and reject incomplete/duplicated assignment history.
- **Verification:** Project Controls 405/405 and PMO Snapshot Integrity 177/177 passed on source/test head 963627b642e4d355938201ba50117fce598087db. Project Health 171/171 passed on preceding source head 4a542430a44d02852602ba1510975f0caeb4f4f1; intervening source changes are confined to the V2 gateway/request contract and its tests. The current PR head includes documentation updates after the source/test head.
- **Remaining:** complete field-level allowlists and foreign-key/CPM side-effect validation for scope/schedule/cost/resources/risk; nested schemas and V2 caller adoption; idempotency across remaining legacy mutations; final handover documentation. Migration/runtime acceptance remains unperformed. No production deployment, live data change, paid service or spending-limit change has been initiated.

Phase 3 remains **in progress**.


## Latest Phase 3 checkpoint — revised execution hierarchy (2026-12-04)

**Verified source head:** `09fba22546e7751846568a1c8b7380fce15ec518` on Draft PR #105. All three zero-cost GitHub Actions suites passed on this exact head: Project Controls **422/422**, Project Health **173/173**, and PMO Snapshot Integrity **186/186**. These are Node/mock/static source tests, not deployed Apps Script or live Sheets acceptance.

The active hierarchy is now defined as **Project → Main WBS → Activity → Sub-Activity → Task**. Existing `Activities_Schedule` records remain the Activity-level records and retain their IDs. The additive migration provisions `Sub_Activities` and `Tasks`, and stores execution hierarchy depth/version metadata. Legacy `Sub_WBS` is no longer active: the migration does not require, provision, read, backfill, rename, convert, or delete it. Compatibility readers use it only when an existing Activity still references a legacy `Sub_WBS_ID`; unreferenced sample rows are ignored. The legacy save API rejects new writes, and new Activity assignments to Sub WBS are blocked.

Both `index.html` and `Presentation.html` now show the active hierarchy in their WBS tree and Gantt, remove Sub WBS from overview filters and progress-log selection, and hide historical Sub WBS selectors in registry and Team Workload forms. Child Sub-Activity/Task records can be displayed when present. **Remaining hierarchy work:** implement authenticated child-level create/update/archive/delete APIs; extend cross-module references and permissions; implement Task → Sub-Activity → Activity → Main WBS → Project roll-up with method-specific weights/quantity/duration and rollback; and integrate child-level dependencies, CPM, baselines, Gantt, EVM and quality evidence. Child rows are currently schema/read/display foundations only and do not yet drive progress or CPM.

No production deployment, live spreadsheet migration, live data mutation, paid API/service, or paid runner has been used. Runtime identity/browser acceptance and disposable Sheets migration rehearsal remain unperformed. Phase 3 remains in progress.

---

## Phase 3 — Revised integrated completion roadmap (2026-12-04)

**This section supersedes earlier Phase 3 status summaries and remaining-work lists above wherever they conflict.** It consolidates the additional recommendations and fixes into the existing Phase 3 scope; it does not create a new phase or authorize production deployment.

**Repository checkpoint:** Draft PR #105 remains open, unmerged and source-only. The latest PR head inspected for this roadmap update is `18804ab26308cdf6de84c1deabb8100c2b72206b`. The PR description records successful automated checks at the preceding verified source checkpoint (Project Controls 443, Project Health 173, PMO Snapshot Integrity 186); do not attribute those results to a later head unless fresh workflow runs confirm it. No production deployment, live spreadsheet migration, live-data mutation, paid API/service, paid runner, or spending-limit change is authorized or claimed.

### A. Execution hierarchy and progress — mandatory acceptance

- Support **Project → Main WBS → Activity → Sub-Activity → Task**, with Sub-Activities and Tasks optional. Activities must remain independently executable and must be usable as the lowest execution level when no children are added.
- Support Tasks directly under Main WBS, Activity, or Sub-Activity, with exactly one immediate parent and complete ancestry available for reporting, permissions, scheduling and roll-up.
- Preserve existing Activity IDs and historical references. Keep legacy Sub WBS out of active hierarchy and do not silently delete, convert or remap historical records.
- Implement authenticated, project-scoped child create/edit/archive operations with server-side parent validation, audit history, optimistic concurrency where applicable, and rollback. Any hard delete must be explicitly constrained by complete reference preflight; archive is the safer default.
- Apply depth-adaptive roll-up: Activity's own approved progress is used when it has no execution children; otherwise calculate from applicable lowest-level descendants. Directly parented Tasks must roll up to their immediate parent. Never count a parent and its descendants twice.
- Respect the selected progress method and its approved inputs: approved Activity weights, manually approved WBS weights, quantity-based accomplishment, accepted quantity-based accomplishment, or duration-based weighting. Do not invent equal weights or fallback weights. Validate complete coverage, positive/valid denominators, quantities, durations and hierarchy consistency.
- Preserve true 0%. Missing, invalid, out-of-range or incomplete required inputs remain unavailable and must not be coerced to zero or silently substituted.
- Roll progress consistently from execution records through Activity, Main WBS and Project, with compensation/rollback if any multi-record write fails. Recalculation must not mutate unrelated fields.
- Keep `index.html` and `Presentation.html` consistent for editing, display, filters, Gantt, progress logs, reports and unavailable states.

### B. Scheduling, CPM, Gantt and baseline interconnection

- Integrate Activity, Sub-Activity and Task nodes with the same scheduling contract; validate ownership, parent ancestry, supported dependency types, duplicate links and cycles.
- Preserve FS/SS/FF/SF relationships, signed working-day lead/lag, forward/backward passes, total/free float where supported, and critical-path membership. Clearly distinguish calculated criticality from manually flagged critical records.
- Apply explicit versioned project calendars, holidays, exceptions, timezone and calendar assignment provenance. Do not assume a default workweek or holiday set.
- Ensure child-level date/duration changes trigger only the necessary downstream schedule recalculation and are reflected in both web clients, reports and API responses.
- Preserve immutable approved baselines and calendar identity/version. Compare current forecast to approved baseline without silently rewriting historical baseline values.
- Validate schedule/progress interactions, dependency deletion/re-parenting, baseline side effects and rollback. Generic Change Set metadata updates must not bypass dedicated scheduling/dependency APIs.

### C. Financial monitoring and Earned Value Management

- Preserve source links between Financial Monitoring, commitments, actual costs, procurement and EVM AC evidence. Prevent orphaned, duplicate or cross-project links.
- Ensure Activity/child-level costs and earned value evidence cannot be double-counted through parent roll-ups.
- Keep PV based on an approved, hashed, time-phased cost baseline; EV based on reviewed objective evidence and the selected progress/accepted-quantity method; AC based on reviewed period cost evidence.
- Preserve currency, status date, baseline revision, period boundaries, approval provenance and cumulative PV/EV/AC reconciliation. Reject out-of-period or ambiguous evidence rather than silently omitting it.
- Calculate SPI/CPI and forecasts only when denominators and source evidence are valid; explicitly represent unavailable metrics. Do not infer operational EVM from aggregate budget, commitments or unapproved progress.
- Ensure schedule and financial permission checks both apply before exposing approved EVM snapshots. Revalidate baseline/source links when closing periods and executing approved changes.

### D. Quality management and execution evidence

- Integrate inspection requests/results, acceptance evidence, NCR, corrective/preventive action (CAPA), verification and punch-list items with the applicable Project/WBS/Activity/Sub-Activity/Task ancestry.
- Ensure only explicitly accepted, project-scoped quality quantities contribute to progress when the project selects accepted-quantity progress.
- Preserve evidence, responsible parties, status transitions, due dates, approval decisions and audit history.
- Prevent deletion or re-parenting of execution records referenced by inspections, NCRs, acceptance records, actions, EVM evidence or documents. Fail closed on ambiguous/orphaned references.

### E. Governance, change control and document control

- Complete Change Request/Change Order impact assessment across scope, schedule, cost, resources, risk, documents and quality.
- Require the latest approved source baseline and the next consecutive approved target baseline; retain immutable baseline history and one fingerprinted transaction per approved request.
- Apply approved changes through the dedicated change-set transaction with permission/assignment rechecks under lock, optimistic revision checks, durable before-images, apply-attempt journal, reverse-order compensation and explicit `Committed`, `Rolled_Back` or `Rollback_Failed` recovery states.
- Keep generic change-set updates limited to positive per-domain allowlists of safe descriptive/administrative metadata. **Generic creates remain disabled** until required-field, ownership, side-effect and rollback validation is complete. Do not use generic changes for dependencies/CPM, progress, baseline dates, time-phased costs, workflow decisions or other derived/controlled fields.
- Complete approval stages, role/delegation ceilings, separation of duties, immutable decision attribution, rejection evidence, aging/escalation and audit-linked transitions.
- Preserve Unified Action Register links to risks, issues, meetings, reports, approvals, documents and quality records; maintain owner, priority, due date, status and evidence.
- Preserve meeting decisions/minutes and cancellation history; document revision immutability, sequential supersession, review/approval/rejection and transmittal issue/receipt acknowledgment.

### F. API contracts, security and safe retries

- Maintain the versioned V2 gateway and legacy compatibility while completing endpoint-specific nested request/response schemas for every browser-used and integration endpoint. Top-level arity/type validation alone is not sufficient for release.
- Complete delegated authorization/call-graph mapping and verify module permission, project assignment, active-project status and record ownership for every read/write path. Recheck sensitive authorization after acquiring ScriptLock and before protected reads/writes.
- Ensure caller payloads cannot set project/record identity, revision, transaction provenance, audit fields, or workflow actor/timestamp fields.
- Extend idempotency and transaction metadata to legacy mutation endpoints only where stable request fingerprints and replay semantics can be guaranteed. Request/correlation IDs alone are not idempotency keys. Avoid retrying non-idempotent operations blindly, including notifications or external side effects.
- Standardize safe error envelopes, stable error codes, retryability metadata and correlation IDs without leaking sensitive data. Preserve legacy callback behavior until callers are migrated.
- Maintain least privilege and project-scoped access for both browser clients and all APIs.

### G. Database integrity, cross-module references and recovery

- Finish a documented foreign-key/reference inventory across WBS, execution hierarchy, dependencies, calendars/baselines, financials, procurement, workload, risks, issues/actions, documents, quality and EVM.
- For each reference family, cover create/update/re-parent/archive/delete behavior, same-project ownership, active/inactive status, missing project ownership and orphan handling. Ambiguous or unscoped references must fail closed.
- Protect parent records from deletion/archive while active children or dependent records remain; allow safe archive/reassignment only through validated workflows.
- Audit cross-sheet operations for lock scope, fresh reads under lock, optimistic revision checks, before-images, compensation, audit consistency and lock release. ScriptLock alone is not a transaction.
- Add injected-failure regression coverage at each write boundary for Phase 3 multi-sheet operations, including change sets, hierarchy saves, progress roll-up, dependencies, financial/EVM links, quality evidence and governance transitions.
- Preserve failed-rollback evidence and actionable reconciliation state; never report a clean rollback if restoration was incomplete.
- Ensure migration is additive, repeat-safe, versioned and non-destructive; preserve formulas, existing IDs, historical references and unrelated sheets. Document preflight, backup, postflight and rollback steps.

### H. Both web clients, reports and user-facing consistency

- Keep `index.html` and `Presentation.html` aligned for hierarchy editing, schedule/Gantt, progress methods, dependencies, approvals, quality, financial/EVM views and permission-aware actions.
- Ensure reports/exports and PMO snapshots show correct hierarchy ancestry, progress method, unavailable values, baseline/calendar identity, source evidence and approval state.
- Ensure filters, registries, Team Workload, Financial Monitoring and Procurement use valid active hierarchy references and do not expose retired Sub WBS as a new assignment level.
- Apply safe output encoding and authorization to all user-controlled display values, public/client-facing deck payloads and exports.

### I. Automated verification, runtime boundary and release evidence

- Add regression tests for Activities-only execution, mixed hierarchy depth, direct Tasks at each supported parent level, true 0% versus unavailable, incomplete/invalid weights, quantity/duration methods, no double-counting, and rollback.
- Add integration tests across progress ↔ schedule/CPM/Gantt ↔ baseline ↔ EVM/financial ↔ quality ↔ governance/API, including permissions and cross-project isolation.
- Test actual behavior where feasible; source-regex assertions alone are insufficient for critical calculations and transaction semantics. Retain static checks for Apps Script syntax, HTML inline scripts, API inventory and schema coverage.
- Obtain fresh successful Project Controls, Project Health and PMO Snapshot Integrity workflows on the actual latest PR head after the final source changes. Report exact commit, run IDs, pass/fail counts and any skipped tests; suite totals may overlap.
- Keep source-level automated verification separate from Apps Script deployed-runtime, real-identity, browser and Google Sheets acceptance. Since the user has no budget and cannot perform live testing, do not initiate paid services, paid runners, billing changes or production writes. Any runtime/migration rehearsal must use an isolated disposable copy, remain zero-cost, and be separately authorized; if unavailable, document it as an unverified release limitation.
- Complete handover documentation: architecture/API inventory, schema/migration and rollback runbook, progress-method definitions, scheduling/calendar rules, change-set recovery procedure, permissions matrix, known limitations, test evidence and deployment boundary.

### Phase 3 completion definition

Phase 3 is source-complete only when all source-level requirements above are implemented, cross-module reference/authorization/rollback audits are closed, both clients are aligned, regression and integration tests pass, and fresh CI is green on the exact latest PR head. Any deferred item must be explicitly listed with its risk and must not be described as completed.

Source completion does **not** mean production acceptance. Deployed Apps Script runtime, real identity/browser behavior, and spreadsheet migration remain separate acceptance gates. No production deployment, live data migration, paid service, paid runner or spending-limit change is authorized by this roadmap update.

**Current state:** Phase 3 remains in progress. Continue implementation on Draft PR #105; do not merge or deploy as part of this roadmap update.

### Implementation checkpoint — 2026-12-04 (PR #105)

**Verified source head:** `85324e45299659cfcbe3e4850f798176482f9fbb`

Completed in this checkpoint:
- Quality Acceptance supports exactly one Activity, Sub-Activity or Task target, resolves/stores parent Activity ancestry, records explicit execution-node type/ID, and rejects archived or cross-project execution targets. Behavioral tests execute the API with mocked persistence/authorization boundaries.
- Accepted Quantity-Based Accomplishment maps accepted quantities to one execution node and rolls up through the hierarchy without counting the same acceptance at both parent and child levels. Invalid, duplicate, ambiguous, archived or cross-project references fail closed.
- EVM evidence supports Sub-Activity and Task references, validates project ownership and Activity ancestry, rejects archived execution nodes/parents, and revalidates linked Quality Acceptance identity during submission and review.
- Project-controls inputs return active Sub-Activity and Task rows and use the execution-hierarchy CPM summary where available.
- Immutable baseline comparison checks Activities, Sub-Activities and Tasks separately. Legacy snapshots without child arrays report active child nodes as unbaselined rather than matched. Project/portfolio summaries and the main dashboard expose hierarchy-wide drift, missing-node and snapshot-only metrics; child-only drift is included in portfolio early warnings.
- Regression coverage includes child baseline date changes, legacy baseline coverage, duplicate child IDs, child-only portfolio drift, quality acceptance runtime behavior, and EVM child-reference ownership/ancestry.

Fresh CI on the exact source head:
- Project Controls: **452 passed / 0 failed** — run [#47344056330](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47344056330).
- Project Health: **174 passed / 0 failed** — run [#47344056336](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47344056336).
- PMO Snapshot Integrity: **186 passed / 0 failed** — run [#47344056434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47344056434).

**Still open:** full foreign-key/reference inventory and re-parent/archive/delete coverage across all modules; injected-failure rollback coverage for child/progress/quality/EVM/governance multi-sheet operations; endpoint-specific nested API schemas and delegated authorization mapping; legacy mutation idempotency/retry guarantees; complete report/export parity and handover evidence. Source-level CI does not verify deployed Apps Script runtime, real-identity/browser behavior or live Sheets migration. Those remain separate, unperformed release gates.


### Archive preflight ownership hardening — 2026-12-04

- Execution-node archive preflight now treats any Quality Acceptance or Earned Value row that references the target Sub-Activity/Task but has missing or inconsistent Project_ID ownership as an ambiguous reference and fails closed. Previously, those scans filtered by the target project first, which could silently ignore a malformed cross-project or unowned reference.
- Accepted Quality Acceptance rows continue to block archive; submitted/approved Earned Value evidence continues to block archive; rejected EVM evidence remains historical and does not block archive.
- Added runtime-mocked regression coverage for missing ownership, foreign ownership, accepted quality evidence, and submitted EVM evidence.
- Source commit: 85c14c2aa2f4d7a6e3941277b7cce2c60c28f0d3; regression test commit: 7c7ac61f7d7cf0d6accd45deaa2ad4bda6d751a0.
- Verification pending: no workflow run or combined status is currently reported for the latest test commit. Do not treat this change as CI-verified until fresh checks run on the exact branch head.


### Execution archive dependency integrity follow-up — 2026-12-04

- Sub-Activity and Task archive now blocks while any Quality Acceptance row remains active (all statuses except Rejected, Cancelled/Canceled, Withdrawn, or Superseded). This closes the gap where a pending acceptance could otherwise be left pointing at an archived execution node.
- Sub-Activity and Task archive now also blocks while a Unified Action in the WBS_Schedule source module references the execution node; the action must be closed or reassigned through governance first.
- Added regression coverage for pending Quality Acceptance and Unified Action references, retaining ownership, accepted-evidence and EVM checks.
- Source commit: 292366a2a9b02e36e2be11216e0c6327d01ae828; test commit: a9898d910534688b8ddbbcc4fe951fae9edaee1f.
- CI verification is pending for the updated source and test commits; do not treat this as verified until all three required workflows pass on the exact final PR head.


### CI regression correction — archive guard follow-up

- The first CI pass for the archive guard surfaced two stale test-harness assumptions: the structural assertion still expected the previous accepted-only variable name, and the VM mock omitted the newly used Unified Action reference helper/tab.
- Updated the structural assertion and supplied the explicit mocked Unified Action reference lookup. No production code behavior was weakened to satisfy the tests.
- Test harness correction commit: fcc2d35d2967670ae80d1823bf12864d44ed938.
- Re-run all three workflows on the resulting exact PR head before considering this follow-up verified.


- Follow-up to CI harness correction: the mock helper was initially inserted into an earlier, unrelated archive test context rather than the new focused test. Added it to the exact focused VM context. Commit: f98902109fe7fde9143bab7c47c0fed62773ecf6. Re-run required.


### Execution mutation compensation coverage — 2026-12-04

- Added runtime-executed coverage for the shared Sub-Activity/Task/archive compensation helper. The test injects a progress-write failure after a mutation, verifies the newly created execution row is removed, preserves pre-existing audit history, removes only the new audit row, and confirms progress recalculation is attempted.
- Added a second injected-failure case proving incomplete record rollback is surfaced explicitly as an automatic rollback failure rather than silently reported as a successful compensation.
- Test commit: 764b0f3675e376d5cb874bca4a3378930b6dd97b. Fresh three-workflow verification is required on the new PR head.


- Rollback test harness refinement: exposed the recalculation counter through a live getter so the test observes the post-invocation value in both successful and failed compensation paths. This fixes a stale primitive snapshot in the test fixture; no application code change. Commit: 82b43ac7fab16c862f9417d27331ff0309e6c524. Re-run required.


### V2 nested API schema expansion — 2026-12-04

- Extended endpoint-specific nested request validation to `apiSaveTeamWorkloadAssignment`, `apiSaveProcurementItem`, `apiSaveFinancialItem`, `apiUpsertUnifiedAction`, `apiSaveQualityInspection`, and `apiCreateQualityNcr`.
- Required fields and documented aliases are checked before dispatch; optional numeric fields reject non-numeric values, while existing endpoint-level domain validation remains authoritative for non-negative ranges, project ownership, user assignment, workflow state, and date validity.
- Added regression coverage for valid canonical/alias payloads, missing required fields, and invalid numeric types.
- Source commit: `97d312913fc6e7a470eb4a3a3049c7233cda1587`; test commits: `ee92f01591d84fe5cf19c5c2b1ca43938e2bdc0f` and `0236bc5d8a746d778714d4331fb65ef503521864`.
- Fresh three-workflow exact-head verification is required. This expands request validation but does not complete endpoint-family response schemas or the full delegated authorization audit.


### Activity deletion foreign-key follow-up — 2026-12-04

- Expanded the shared schedule-domain delete preflight to include `Progress_Updates.Activity_ID`. This closes a referential-integrity gap where an Activity could be deleted while Daily Progress Logs still referenced it, leaving orphaned progress history and breaking traceability.
- Added a regression case proving Activity deletion is blocked while a project-scoped progress log references the Activity. The shared reference helper also treats missing project ownership as ambiguous and blocks rather than ignoring the row.
- Source commit: `72fad12b9d108ab99e70bfc82d183d116f7834e9`; test commit: `6975ddeeb5d7bcbc1427068131739b79264a010b`.
- Fresh three-workflow exact-head verification required.

- Follow-up regression: added an explicit orphaned Progress_Updates row (missing Project_ID) case to prove Activity deletion preflight fails closed for ambiguous progress-log references. Test commit: `faa492bb4f5ee3bc25443cd48cca7defdd444725`.


### Quality corrective-action API schema — 2026-12-04

- Added endpoint-specific V2 nested request validation for `apiCreateQualityAction`, requiring its NCR link, action type, description, owner email, due date, and verification method while supporting the API's documented aliases.
- Added regression coverage for a valid aliased payload and a missing verification method.
- Source commit: `62ffe45abd27701aac8e6ea92b875f7c927b656f`; test commit: `2f031aedf16573cf9a36b362fd0207177cbbc220`.
- Fresh exact-head CI is required.


### EVM baseline and period-control nested schemas — 2026-12-04

- Added endpoint-specific V2 request schemas for `apiCreateEvmCostBaseline`, `apiSubmitEvmPeriodControl`, and `apiCalculateEvmPeriod`.
- Validation now checks the required baseline currency/BAC/time-phased period array, period-end and EV/AC reconciliation declarations, reconciliation note, and calculation period/status-date/measurement basis fields before dispatch. Existing EVM domain functions continue to validate period calendars, amounts, positive BAC, currency, baseline linkage, and approval state.
- Added regression tests for valid baseline/control/calculation payloads, missing required fields, and invalid numeric values.
- Source commit: `2c7f34a64272e288869d3ced176e49983956bd94`; test commit: `f5623729c2b10260390af5be5361109c66e66016`.
- Fresh exact-head three-workflow verification required.


### Meeting, progress-log and weekly-report request schemas — 2026-12-04

- Added endpoint-specific V2 nested schemas for meeting creation, Daily Progress Log submission, and Weekly Report submission.
- Meeting schema validates meeting type/title/date and supported optional structured fields. Progress-log schema validates linked Activity/WBS references and optional numeric quantity/progress inputs while preserving genuine 0%. Weekly Report schema validates optional numeric progress and requires either Reporting_Week or Reporting_Period.
- Added regression tests for valid aliases, missing required meeting fields, invalid progress numbers, zero progress, and the Weekly Report one-of reporting-period rule.
- Source commit: `a539a915bb0ca66a1905dac8e45e84868cd7b7bf`; test commit: `2c4b6a4ea7ae5cc4e8ebf022d93d5e90e48c8660`.
- Fresh exact-head CI verification required.


### Document revision nested request schema — 2026-12-04

- Added V2 nested validation for document revision creation: document number, title, document type, numeric revision, and Drive file ID are required; transmittal number and expiry date are optional.
- Regression coverage includes supported aliases, missing file identity, and invalid revision types. Existing document workflow still enforces sequential revision history, approval state, project scope, and document-control permission.
- Source commit: `0e86a6b5466dbd95af7990d75e1fe5d1d7ebe5e0`; test commit: `9b4d8cbe793c7edbb558a5475e6cbd6d22ed9890`.
- Fresh exact-head three-workflow verification required.


### Delegated PMO authorization regression coverage — 2026-12-04

- Added a call-order regression test for the delegated PMO digest and escalation readers. It verifies that privileged-management and project-view authorization are established before the endpoints aggregate executive dashboard, alert-threshold, and schedule-risk API results.
- This complements the existing runtime test that verifies portfolio-controls summary delegates project scope to the permission-aware portfolio data path.
- Test commit: `caca1aade15192708adf629a85316a94ff4f68e4`.
- This is targeted call-graph coverage, not a complete delegated authorization inventory for every API/helper; remaining endpoint families still require audit and deployed-runtime verification.


### Phase 3 scoped CSV export parity — 2026-12-04

- Expanded `apiExportScopedDatasetCsv` with project-scoped exports for WBS/Schedule (Main WBS, Activities, Sub-Activities, Tasks, dependencies, schedule baselines), Progress Logs, Weekly Reports, Quality (inspections, NCRs, quality actions, acceptances), and EVM (cost baselines, EV evidence, Actual Cost, period controls, period snapshots).
- Each new export requires its own module `export` permission before reading source tables, filters every row to the selected Project_ID, adds `Export_Record_Type` for combined multi-tab datasets, and writes an export audit entry.
- Both `index.html` and `Presentation.html` expose the same five new export choices. Added a dedicated CI test covering row scoping, module permission boundaries, audit logging, and client parity.
- Source commit: `27268dd84f726708a3b5af24bde4197be61c1156`; client commits: `9b15a2433add5091d1ff2eb68d00855a4e45fb55`, `887d33bcb069021f890c246f24d6d933b46933c9`; test commit: `95c9156050dce650d94fc68ae018b8795a4bda35`; CI workflow commit: `c7545cb1ecc8308f337033c93745349d91105e16`.
- Fresh exact-head three-workflow verification required.

- Schedule export completeness follow-up: added project calendar assignment history, milestones, and deliverables alongside WBS hierarchy, CPM dependencies, and schedule baselines. Test fixture now declares the additional tabs. Source commit `d0897bf8e98b4cdfc13ade74b3b903627310455d`; test commit `ae6531e96affb6bb08733c0319d6e7a552847e6b`.

- Schedule export regression now populates and asserts project calendar assignment, milestone and deliverable rows (not only the WBS/CPM/baseline rows), proving all nine schedule record categories are included in the combined dataset. Test commit: `6292d4ee7e9a8776f7971e83020d90d31115fe83`.


### Scoped export schema-coverage warnings — 2026-12-04

- New Phase 3 scoped exports now check whether each expected source tab exists before reading it and return `missingTabs` when schema migration has not provisioned a required tab. Missing tabs are no longer silently presented as an ordinary empty dataset.
- Both dashboard clients warn that the downloaded CSV contains available records only when one or more tabs are missing. The export still proceeds for available tables, preserving the missing-tab list in the response.
- Source commit: `1719824546cb09baf330e4b2a75da6453fea8b8e`; client commits: `26f02738a46089cbca59975db5347277e6c1c79d`, `db0167e6c1d30f83ce9a7598645789ed7ed8d867`; test commit: `84d75089f1981aac0b067c6fab6ac8f6e2b66d9a`.
- Fresh exact-head three-workflow verification required.


### V2 response-envelope validation hardening — 2026-12-04

- `apiDispatchV2` no longer passes through an already-versioned response based only on a few marker fields. It now enforces success/error invariants: success must have `error: null`; failure must have `data: null` and a stable uppercase error code, non-empty message and boolean retryability. Malformed pre-versioned payloads are normalized through the standard safe error envelope.
- Runtime-executed regression cases cover valid success, valid failure, and malformed combinations including success with an error object, failure with partial data, blank messages and non-boolean retryability.
- Source commit `64482f682d8fff194f02598f19fb92bba37800b0`; test commit `dcd600f3ff2cb4040301a9bf64f7dedbc93c124d`.
- This hardens the common envelope but does not complete endpoint-specific response data schemas or prove all payload properties for each API family. Exact-head CI is required.

- CI follow-up for scoped exports: the first Project Controls rerun exposed a Node VM cross-realm array comparison in the missing-tab regression (the actual API result was correct). Updated the assertion to normalize the VM array with `Array.from` before strict comparison. Test fix commit: `4aadf5050e1649faaea5f2297ce07f81b69887d2`. This is a test-harness correction, not a relaxation of schema-coverage behavior. Fresh exact-head CI required.


### Interactive Gantt nested request schema — 2026-12-04

- Added V2 nested payload validation for `apiQuickUpdateGanttActivity`: baseline/forecast/actual dates, planned/actual progress, status and critical-path flag are type-checked before dispatch. Existing endpoint validation continues to enforce progress ranges and schedule business rules.
- Runtime tests cover valid zero-percent actual progress and reject malformed date, progress and boolean fields.
- Source commit `2122669da547ac9a9e39d5420f2f56fb0046fda4`; test commit `63e000ef14699a5166400910e41de495846fb45e`.
- Exact-head CI required.

- Shared V2 nested-field validation now supports boolean fields as well as strings, numbers, arrays and objects. This was required for strict `Is_Critical` validation on interactive Gantt updates; a regression exposed the missing validator branch, which is now corrected. Source fix `d3ae423957334b181a15176355233f8d2ce1ae5b`; test coverage `63e000ef14699a5166400910e41de495846fb45e` with test-harness extraction correction `61e66f42f20cfc33f47900b0cdfb7ab81ceabdf6`. Project Controls and Project Health passed on the source-fix head; fresh PMO Snapshot verification is required on the final documentation head.


### Project create/update nested API schemas — 2026-12-04

- Added V2 nested request validation for `apiCreateProject` and `apiUpdateProject`. Project creation requires a non-empty `Project_Name`; optional project identity, client, descriptions, classifications, manager/team/location, currency, date, status and progress fields are type-checked. Contract value, approved budget and planned/actual progress accept numeric values, including genuine zero, while rejecting non-numeric input.
- Regression coverage includes valid create/update payloads, missing project name, invalid financial amount and invalid progress input. Existing project APIs retain responsibility for project authorization, business ranges and field allowlists.
- Source commit `2354f2cbc82965fbe2f26f72195b58475dc48ff4`; test commits `6c7000385b72c9561564df0ebc5308d7bf12c872` and `552d388d8391717fcd27afb773476020c6b6157f`.
- Exact-head CI required.


### Phase 3 execution-hierarchy request validation — 2026-12-04

The V2 RPC gateway now performs endpoint-specific nested field type checks for the four active execution hierarchy mutation endpoints: Main WBS, Activity, Sub-Activity, and Task. The schemas validate required project/parent/name identity fields and optional sequence, weight, quantity, date, duration, progress, dependency, assignment, and status values. Numeric validation preserves explicit zero and rejects malformed values before legacy dispatch. Task parent fields remain optional at the gateway because updates may resolve ancestry from persisted legacy records; the domain API remains responsible for requiring valid ancestry on new records and for checking parent/project ownership. Automated tests cover valid zero values, required fields, malformed numeric values, and the optional Task update ancestry behavior.

This closes only the nested request-type validation gap for these four hierarchy writes. It does not yet establish endpoint response payload schemas, runtime spreadsheet acceptance, complete progress/CPM integration for child records, or complete cross-module reference protection.


### Exact-head verification — execution hierarchy request schemas — 2026-12-04

- Exact branch head at verification: `648975f8a4a965e1f58686c683fb519bb607ee2e`.
- Project Controls: 470 passed, 0 failed (run 47362333576).
- Project Health: 175 passed, 0 failed (run 47362333580).
- PMO Snapshot Integrity: 186 passed, 0 failed (run 47362333526).
- The first Project Controls attempt exposed two test issues: the new test used an incorrect source extraction delimiter, and an older source-shape assertion incorrectly required Task parent fields for updates. Both tests were corrected without weakening runtime validation; the exact-head rerun passed all 470 Project Controls tests.
- This is a verified source checkpoint only. Phase 3 remains in progress and does not authorize production deployment or live spreadsheet migration.


### Phase 3 hierarchy response contracts — 2026-12-04

The V2 gateway now validates successful response payloads for Main WBS, Activity, Sub-Activity, Task save operations and execution-record archive operations. Save responses must include their expected record object and required project/execution identity fields; Activity/Sub-Activity/Task responses also validate the optional progress roll-up summary shape. Archive responses must include record type, record ID and a boolean archive state. Malformed success payloads are converted to the gateway's stable error envelope. This is a targeted response-schema foundation, not a complete response schema for all 105 registered endpoints.

### Exact-head verification — hierarchy request and response contracts

- Exact source head: `eebdc0cc09dd81e1604cba26ed07c7892cbd3f9a`.
- Project Controls: 471 passed, 0 failed (run 47363242485).
- Project Health: 175 passed, 0 failed (run 47363242495).
- PMO Snapshot Integrity: 186 passed, 0 failed (run 47363242490).
- This verification includes request schemas for Main WBS/Activity/Sub-Activity/Task and targeted response schemas for the same mutation family plus archive. Subsequent commits require fresh exact-head CI.


### Phase 3 API response coverage and stale-update protection — 2026-12-04

- Extended V2 successful-response validation to Progress Log, Weekly Report, Team Workload Assignment, Financial Monitoring Item and CPM Dependency writes, in addition to Main WBS, Activity, Sub-Activity, Task and execution archive operations. The dependency contract permits an explicit `dependency: null` when a managed link is cleared. Weekly Report responses must contain either a Reporting Week or Reporting Period. Required IDs/project ownership fields are checked before a success envelope is returned.
- Main WBS and Activity save APIs now reject caller-supplied update IDs that do not resolve to an existing record, instead of silently treating stale update requests as creates. Main WBS authorization is checked before record lookup. Activity edit permission/project assignment is checked before resolving the caller-supplied Activity ID; owner-specific Team Member authorization remains enforced after the existing row is resolved.
- New Task requests must include both `Parent_Type` and `Parent_ID` in V2. Task updates may omit these fields because the API resolves the existing persisted ancestry; the domain API still validates the parent and project ownership.
- Exact source head: `9e99b6ea0e4771b03d6166120ff4901faa029989`.
- Project Controls: 473 passed / 0 failed (run 47363994565).
- Project Health: 175 passed / 0 failed (run 47363994724).
- PMO Snapshot Integrity: 186 passed / 0 failed (run 47363994550).

These checks cover only the listed endpoints. Full endpoint response-schema coverage, complete delegated authorization mapping and legacy mutation idempotency remain open.


### Governance, quality and EVM response contracts — 2026-12-04

The V2 response validator now also checks successful result identities for meeting records/transitions, change requests/approvals/transitions, Unified Actions, document revision/transmittal decisions, Quality inspections/results/NCR/CAPA/acceptance decisions, EVM baseline creation/approval, EV evidence submit/review, Actual Cost submit/review, and EVM period-control submit/approval. Required top-level string identifiers cannot be blank; numeric zero remains valid. EVM period-control approval responses require all four reconciliation count/total fields. This expands response validation across the principal governance, quality and EVM mutation families; it still does not represent a response schema for every registered API.

The first validation run caught a validator bug: the `isArchived` boolean check was applied to every response schema that had required top-level fields. It is now scoped to schemas that explicitly declare a boolean field. The corrected exact-head CI passed.

- Exact source head: `83044107734a2bd41ee0869aaf4dc897babeb321`.
- Project Controls: 475 passed / 0 failed (run 47365056210).
- Project Health: 175 passed / 0 failed (run 47365070591).
- PMO Snapshot Integrity: 186 passed / 0 failed (run 47365056070).


### Phase 3 scoped export reliability — 2026-12-04

Scoped CSV exports no longer use the permissive safe-read helper that silently converts source-table read exceptions into empty arrays. The export endpoint now checks table existence explicitly, reports missing tabs for Schedule, Progress, Weekly Reports, Quality, EVM, Workload, Procurement, Financials and Portfolio exports, and throws a source-specific error if an existing table cannot be read. This prevents a transient read failure from being presented as a successful zero-row export. The V2 response schema validates the export dataset/module/filename/content strings, numeric row count and missing-tab array.

Exact source head: `b2d1870cccb7f777f052399795765bd23228e111`.
- Project Controls: 478 passed / 0 failed (run 47365890486).
- Project Health: 175 passed / 0 failed (run 47365890510).
- PMO Snapshot Integrity: 186 passed / 0 failed (run 47365890508).


### Core project and schedule response contracts — 2026-12-04

V2 successful-response validation now also covers Project create/update/archive, WBS archive/restore, project baseline creation, interactive Gantt Activity updates and Procurement item saves. Project and Activity records must include their generated/persisted identity and required display/parent fields; baseline responses must include baseline identity, project, revision and name; archive responses must include a boolean archive state. Procurement responses must include the generated ID, project ID and item description.

Exact source head: `8e40abd256fb8d7dc21869934f09f3d60c565361`.
- Project Controls: 479 passed / 0 failed (run 47366356142).
- Project Health: 175 passed / 0 failed (run 47366356276).
- PMO Snapshot Integrity: 186 passed / 0 failed (run 47366356145).


### Phase 3 continuation checkpoint — 2026-12-04 (current branch verification)

**Verified PR #105 head:** `a470351cd262da2cca6852901a3c45d4acd58ca7`. The branch is `pms-modernization/phase3-scheduling-progress-api-foundation`; PR #105 remains open, Draft, mergeable and unmerged.

All three required pull-request workflows completed successfully against this exact head:
- Project Controls Tests — run [#47366523913](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47366523913), **479 passed / 0 failed**.
- Project Health Tests — run [#47366523958](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47366523958), **175 passed / 0 failed**.
- PMO Snapshot Insert Integrity Tests — run [#47366524019](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47366524019), **186 passed / 0 failed**.

The run/job metadata confirms all three jobs and their test execution steps completed successfully. The workflow test suites overlap; the counts are not unique tests.

The continuation audit rechecked the change-set deletion preflight and execution-node archive guard against the current database schemas. Confirmed protections include Main WBS references from Activities, Sub-Activities, Tasks, financial/workload records, Risks, quality records and EVM evidence; Activity references from child execution nodes, progress updates, EVM evidence, quality records and Unified Actions; and child-node archive checks for active Tasks, Quality Acceptance, EVM evidence, Unified Actions and CPM dependencies. Missing or inconsistent ownership on matching execution references fails closed. This is a scoped audit result, not completion of the full cross-module reference inventory.

**Remaining Phase 3 gates:** finish the complete FK/reference matrix (including legacy and optional-tab behavior), add broader injected-failure/rollback tests at cross-module write boundaries, complete endpoint-specific nested request/response schemas and delegated authorization/call-graph review, implement safe durable idempotency for eligible legacy mutations, complete reporting/export and both-client parity, and refresh the technical handover/release documentation.

No production deployment, live spreadsheet migration, live-data mutation, paid service, paid runner or spending-limit change has been initiated. Runtime identity/browser acceptance and disposable-spreadsheet migration rehearsal remain unperformed. **Phase 3 remains in progress and is not declared complete.**


### Phase 3 continuation checkpoint — 2026-12-05

**Current PR #105 head:** `21720e51ea1231cd14cabbe019f3e439f208ea73`. PR #105 remains open and Draft. No production deployment or live spreadsheet migration has been performed.

Governance API nested request validation was extended:
- `apiTransitionMeetingRecord` now validates optional cancellation reason, minutes and structured decisions payloads (including supported camelCase aliases). Status-specific requiredness remains enforced by the domain transition logic.
- `apiRecordChangeApproval` now validates required stage key/order, required role and assigned approver, plus optional decision, delegation, due-date, comments and skip-reason fields with supported aliases.
- Regression tests cover valid alias forms and malformed nested object, numeric and string values.
- `docs/modernization/PHASE3_API_INVENTORY.md` records the gateway/domain-validation boundary.

The Project Controls workflow was corrected to execute `tests/api-v2-execution-schema.test.js`; this suite was previously not included in the workflow's explicit Node test command. The workflow passed on the exact current head: run [#47443353125](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443353125), **492 passed / 0 failed**. This exact-head result is Project Controls only. The previously recorded three-workflow result (479 + 175 + 186) belongs to the earlier head `a470351cd262da2cca6852901a3c45d4acd58ca7`; it must not be represented as a three-workflow pass on the current head.

**Still open:** full cross-module reference and archive/delete policy matrix; injected-failure coverage for multi-module write/rollback paths; nested request schema gaps across the remaining object-taking endpoints; complete response-schema coverage; delegated authorization/call-graph review; legacy mutation idempotency/retry strategy; dashboard/report/export parity; technical handover and migration rehearsal. Phase 3 remains in progress.


### Phase 3 continuation checkpoint — governance request validation — 2026-12-05

The V2 nested request schemas now cover three additional governance operations:
- `apiTransitionMeetingRecord`: optional cancellation reason, minutes and structured decisions, with state-dependent requiredness retained in the Governance API.
- `apiRecordChangeApproval`: stage key/order, required role, assigned approver, status, decision/comments, delegation, due date and skip reason.
- `apiSaveChangeRequest`: required title/rationale, optional description, structured impact assessment and supporting-document ID array.

The corresponding regression tests exercise accepted camelCase aliases and reject missing rationale/approver fields, malformed object/array values, invalid stage order and invalid scalar types. The API inventory documents which checks are gateway shape/type validation versus domain authorization/workflow validation.

The Project Controls workflow now explicitly runs `tests/api-v2-execution-schema.test.js`. On the prior code/test head `21720e51ea1231cd14cabbe019f3e439f208ea73`, the corrected workflow passed **492/492** and its logs confirm the meeting-transition and approval-stage schema tests ran. The subsequent change-request schema and tests are being verified in a new run; do not treat the prior 492 count as verification of those later additions.

The workflow trigger now includes this roadmap so future documentation-only checkpoints can still receive the configured Project Controls run. Phase 3 remains in progress; all three workflow gates and exact-final-head verification remain outstanding for final release readiness.


### Exact-head governance API verification — 2026-12-05

**Verified implementation/test head:** `8b16d75578a9a35eb2a4bb84ec056c09c7db7def`.

All three Phase 3 CI workflows completed successfully on this exact head:
- Project Controls Tests — run [#47443619530](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443619530): **493 passed / 0 failed**.
- Project Health Tests — run [#47443619400](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443619400): **175 passed / 0 failed**.
- PMO Snapshot Integrity — run [#47443619405](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443619405): **186 passed / 0 failed**.

The Project Controls log confirms that the new meeting-transition, change-approval and change-request nested-schema tests all executed. PR #105 remains open, Draft, unmerged and mergeable. The roadmap and API inventory have since been updated with this exact-head evidence; the workflow trigger includes both documents so the documentation checkpoint also receives fresh CI. No production deployment, live spreadsheet migration or live-data mutation has occurred.


### Three-workflow verification — governance API contract expansion — 2026-12-05

**Verified PR head:** `a21bc769583eb723d208fe5087c4bc67dd62f445`.

All three workflows passed on this exact head:
- Project Controls Tests — run [#47443812526](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443812526): **494 passed / 0 failed**.
- Project Health Tests — run [#47443812469](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443812469): **175 passed / 0 failed**.
- PMO Snapshot Integrity — run [#47443812515](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47443812515): **187 passed / 0 failed**.

The additional PMO test asserts that the meeting-transition, change-request and delegated-approval object payloads are registered in the nested V2 request schema. The Project Health workflow now also runs the V2 schema and API-auth coverage suites when the relevant Security, test or Phase 3 documentation paths change. All three jobs completed successfully; PR #105 remains open, Draft, unmerged and mergeable.


### Corrected governance schema coverage test and exact-head verification — 2026-12-05

**Verified PR head:** `aa3a7a603b23c10745ed512695a50bc809ee8c2f`.

The governance nested-schema coverage regression now checks that change-request, approval-stage, meeting-save, meeting-transition and Unified Action object payloads are registered. It verifies key aliases and required stage/approver fields. A test-only assertion mismatch was corrected against the actual `Attendees` field name; no production schema was weakened.

All three workflows passed on this exact head:
- Project Controls Tests — run [#47444166118](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444166118): **494 passed / 0 failed**.
- Project Health Tests — run [#47444165931](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444165931): **175 passed / 0 failed**.
- PMO Snapshot Integrity — run [#47444166030](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444166030): **187 passed / 0 failed**.

PR #105 remains open, Draft, unmerged and mergeable. The latest roadmap and API inventory now record these exact-head results; the final docs/test checkpoint will be reverified after the remaining Phase 3 work.


### Governance nested-schema regression completion — 2026-12-05

**Verified code/test head:** `161d78a81b9573c77b2bcb79a3ee8554c49b4286`.

The static API-auth coverage regression now verifies the nested request contracts for change requests, meeting creation/transitions, delegated approval stages and Unified Actions, including the key camelCase aliases for stage order, approver identity, cancellation, minutes, delegation and skip reasons.

All three workflows passed on this exact code/test head:
- Project Controls — run [#47444283843](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444283843): **494 passed / 0 failed**.
- Project Health — run [#47444283841](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444283841): **175 passed / 0 failed**.
- PMO Snapshot Integrity — run [#47444283810](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444283810): **187 passed / 0 failed**.

The subsequent roadmap/API-inventory edits are documentation-only. PR #105 remains open, Draft, unmerged and mergeable. Remaining Phase 3 release gates are unchanged; this checkpoint does not declare Phase 3 complete.


### Continuation — execution archive cross-module reference preflight (2026-12-04)

- Extended `apiArchiveExecutionRecord` so Sub-Activity and Task archive operations fail closed when matching Progress Updates, Quality Inspections, or Quality NCR records still reference the execution node.
- Each matching reference must explicitly belong to the same project; missing or inconsistent project ownership blocks the archive rather than silently ignoring the row.
- Added regression cases for same-project progress and inspection references and missing/foreign ownership on progress/NCR references.
- Source commit: `120718ea8c4916ec511a5bf0253c16b88994387c`; initial test-fixture correction: `8d50c0d6480437d5aa4b7a789c51527d9c437ea0`.
- Exact-head CI on `8d50c0d6480437d5aa4b7a789c51527d9c437ea0`: Project Controls **494 passed / 0 failed** (run [#47444945352](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444945352)); Project Health **175 passed / 0 failed** (run [#47444945409](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444945409)); PMO Snapshot Integrity **187 passed / 0 failed** (run [#47444945337](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47444945337)).
- Phase 3 remains in progress. Remaining gates include the wider cross-module FK inventory, additional rollback/failure injection across all governed writes, remaining nested response schemas and delegated call-graph coverage, legacy mutation idempotency, report/export parity, and final handover plus exact-head CI. No live Apps Script runtime or production migration is claimed.


### Continuation — stale progress-log retry protection (2026-12-05)

- `apiSaveProgressLog` now rejects a caller-supplied `Log_ID` when no matching record exists, instead of silently treating the request as a create and generating a second log. This closes a duplicate-creation path when clients retry an update with stale local state.
- The check executes under the existing ScriptLock and before authorization/write flow continues; a missing ID is not converted into a new record.
- Regression coverage added to `tests/revised-execution-hierarchy.test.js`.
- Source commit: `d843851a8f00bc175b9f61089d00be2da3ad89e8`; test commit: `29b9dcdc7c13376e4d817db787ac1a0550b68158`.
- Exact test-head workflows for `29b9dcdc7c13376e4d817db787ac1a0550b68158`: Project Health run [#47446789650](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446789650) passed; PMO Snapshot Integrity run [#47446789662](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446789662) passed; Project Controls run [#47446789711](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446789711) is still in progress at documentation time.


### Continuation — stale-ID retry hardening across write APIs (2026-12-05)

- Extended fail-closed handling to the generic Project Controls registry save, Weekly Report, Team Workload Assignment, Procurement, and Financial Monitoring save endpoints. When a caller supplies an ID that no longer exists, the API now returns a not-found error instead of interpreting the stale update as a create.
- Combined with the preceding Daily Progress Log guard, stale supplied IDs no longer silently fall through to create semantics across these six audited save paths. This is a targeted stale-ID safeguard, not a complete universal idempotency-key implementation.
- Regression coverage asserts each endpoint has its stale-ID guard. An initial test run exposed a test-only endpoint-name mismatch; corrected to the actual `apiSaveTeamWorkloadAssignment` function name.
- Final exact code/test head: `bd689429d632e53252330f8d94e2f9790b24463d`. Project Controls **496 passed / 0 failed** (run [#47446958629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446958629)); Project Health **175 passed / 0 failed** (run [#47446958635](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446958635)); PMO Snapshot Integrity **187 passed / 0 failed** (run [#47446958651](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47446958651)).
- Phase 3 remains open: endpoint-level idempotency keys, wider cross-module reference mapping, additional transaction rollback injection, delegated call-graph coverage, remaining API response schemas, reporting/export parity and handover/release gates remain to be completed.

### Continuation — change-set partial-write compensation hardening (2026-12-05)

- A transaction review identified a failure window in the pure Node change-set executor: the current operation was added to the compensation list only after its adapter call returned. An adapter could persist a write and then throw (for example, during a flush/response boundary), leaving that operation outside rollback.
- Corrected both src/change-set-transaction.js and ChangeSet.gs to register the operation's before-image before attempting the write. Compensation now includes the currently attempted operation as well as earlier successful operations.
- Added injected-failure regression cases for update, create and delete operations that mutate storage before throwing. Tests assert restoration of the before-image and a Rolled_Back journal state.
- Source commits: c90eda556a0d82fe55dab4063ea8a0e2db28dea7, 23f3048b88aadca82baedb8d7930c04a6356c892; regression commits: 649253d71980d6aab717c9bc035dd54b23ceb84e, 18fc999d30d9943bbf4f93b76bd07a60c5ecd73e.
- Exact-head verification on 18fc999d30d9943bbf4f93b76bd07a60c5ecd73e: Project Controls 499 passed / 0 failed (run #47447580600); Project Health 175 passed / 0 failed (run #47447584696); PMO Snapshot Integrity 187 passed / 0 failed (run #47447580563).
- This closes one specific transaction write-boundary gap; it does not establish complete rollback coverage for every child, dependency, quality, EVM or governance transaction. Durable idempotency keys for ordinary legacy mutations, complete foreign-key/preflight mapping, remaining response schemas, full delegated call-graph review, both-client reporting parity and final handover remain open.
- No live Apps Script execution, disposable spreadsheet rehearsal, production deployment, live-data mutation, paid service or paid runner was used. Phase 3 remains in progress.


### Continuation — activity-only progress and archived-ancestor protection (2026-12-05)

- Added an explicit regression proving a project may use Activities as its execution reference without creating Sub-Activities or Tasks: Activity progress rolls up to Main WBS and then Project using approved Activity weights. This directly verifies the supported activity-only workflow; the Main WBS parent remains part of the project hierarchy.
- A parent-chain audit found that child creation/update checked the selected parent for archive status but did not consistently reject an archived ancestor. resolveExecutionParent_ now rejects an Activity whose Main WBS is archived, and rejects a Sub-Activity whose Activity or Main WBS ancestor is archived. Restore also uses this resolver, so a child cannot be restored beneath an archived ancestor.
- Added VM regression coverage for archived Main WBS ancestors and archived Activity ancestors.
- Exact-head CI on a8a2b3741431a252dfbb7a43f9a41f40238c23ae: Project Controls 502/502, Project Health 175/175, PMO Snapshot Integrity 187/187; all three workflows completed successfully (0 failures).
- The new activity-only test is intentionally scoped to Activities rolling through their required Main WBS parent to Project. A project with Activities but no Main WBS is not a supported hierarchy and was not enabled by this change.
- The earlier test attempt exposed two test-fixture mistakes (cross-realm array comparison and an unsupported no-Main-WBS scenario); both were corrected before the successful exact-head CI run.
- Remaining source-level gates are still open: durable idempotency for ordinary legacy mutations, full cross-module reference/side-effect matrix, broader rollback injection across all mutation families, complete delegated authorization call graph, remaining endpoint response schemas, and complete dashboard/Gantt/report/export parity. Live Apps Script/Sheets runtime acceptance and migration rehearsal are not available in this workflow and remain explicitly unverified. No production deployment, live-data mutation, paid service, or paid runner was used.


### Continuation — re-parent rollback coverage and final source checkpoint (2026-12-05)

- Added a rollback regression for an existing Task that is re-parented and then encounters a progress-roll-up failure. The test verifies the original parent identity, ancestry columns, task fields and prior audit state are restored, and that the previous project roll-up is recalculated.
- Exact-head CI on ccf6e97cb3c38487677320b2be9ec88ca46e9f2e: Project Controls 503/503, Project Health 175/175, PMO Snapshot Integrity 187/187; all three workflows completed successfully with zero failures.
- The docs were also reconciled with the implemented hierarchy and accepted-quantity behavior. The migration runbook now states that accepted-quantity progress supports Activity, Sub-Activity and Task leaf nodes, and that a Quality Acceptance record must target exactly one leaf node to avoid parent/child double counting.
- PR #105 remains Draft/open/unmerged. The current source-only work closes the identified archived-ancestor defect and adds activity-only and re-parent rollback evidence. It does not close durable idempotency for ordinary legacy mutations, the complete cross-module reference/side-effect matrix, all-family rollback injection, the complete delegated authorization call graph, all endpoint response schemas, or full dashboard/Gantt/report/export parity.
- Deployed Apps Script execution, real Google identity/browser acceptance, and disposable spreadsheet migration rehearsal remain skipped/unverified because no live runtime is available in this workflow. No production deployment, live spreadsheet mutation, paid service, paid runner or spending-limit change has been used.


### Continuation — EVM write/audit compensation and API contract expansion (2026-12-05)

- A source audit found that EVM create/review/approval endpoints performed sheet writes and audit writes as separate operations without restoring the source record when the audit write failed. This affected cost-baseline create/approval, EV evidence submit/review, Actual Cost submit/review, period-control submit/approval, and EVM snapshot creation.
- Added shared lock-aware EVM compensation helpers for create and update operations. A partial create is removed if the sheet adapter writes and then throws; a partial update restores its before-image; an audit row written before an audit/flush error is removed without deleting earlier audit history. If compensation fails, the helper reports an explicit incomplete-rollback error.
- Added injected-failure tests for post-write create failure, post-audit create failure, partial update failure, review audit failure, and structural coverage across all nine EVM mutation endpoints.
- Expanded V2 response validation for user administration, WBS deletion/depth, project calendar creation/assignment, Project Controls records, database backup/template/import responses, reviewed Progress Logs, and calculated EVM snapshots. The response registry now contains 60 endpoint-specific schemas; remaining endpoints still need contracts where their return payloads warrant them.
- Delegated authorization tests now enumerate all six direct API-to-API call edges in Code.gs and assert the complete map. Every delegated call either has its own project/role checks before delegation or delegates to the portfolio authorization path.
- Exact-head CI on 2f8de848788052dcebb0caa51bf10dd50bb2cc63: Project Controls 513/513, Project Health 175/175, PMO Snapshot Integrity 187/187; all three workflows completed successfully with zero failures.
- The first EVM failure-injection run exposed a missing prior-audit row in the test fixture; the fixture was corrected and the exact-head rerun passed. No application safeguard was weakened.
- PR #105 remains Draft/open/unmerged. Remaining source gates include durable idempotency for ordinary legacy mutations, the complete cross-module reference/side-effect matrix, broader rollback verification beyond the tested transaction families, remaining endpoint response contracts, and full dashboard/Gantt/report/export parity. Deployed Apps Script execution, real Google identity/browser acceptance, and disposable spreadsheet migration rehearsal remain unverified and are skipped here. No production deployment, live spreadsheet mutation, paid service, paid runner or spending-limit change was used.


### Continuation — delegated-call and response-contract completion pass (2026-12-05)

- Added response schemas for PMO digest-trigger updates, escalation upserts, PMO snapshot capture, and approved change-set execution/replay. The registry now contains 64 endpoint-specific response schemas.
- The direct API-to-API delegation map is now locked by regression tests across all six discovered direct call edges. Authorization order is checked before each delegated read, except the portfolio summary path which is explicitly tested to delegate scope enforcement to apiGetPortfolioData.
- Exact-head CI on 6030704b675ed1c91419088fb1c1d698671aff90: Project Controls 515/515, Project Health 175/175, PMO Snapshot Integrity 187/187; all workflows completed successfully, 0 failures.
- The source-only work now includes activity-only roll-up coverage, archived ancestor protection, Task re-parent rollback, EVM create/update/audit compensation, 64 response schemas, and direct API delegation coverage. The remaining open source gates are universal durable idempotency for ordinary legacy mutations, full cross-module reference/side-effect closure, additional rollback families not yet covered, remaining meaningful endpoint response contracts, and complete dashboard/Gantt/report/export parity.
- Runtime-only acceptance (deployed Apps Script/Sheets, real Google identity and browser checks, disposable spreadsheet migration rehearsal) remains skipped/unverified. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation occurred. Work continued using the repository's existing free CI workflows only.


### Continuation — governed execution re-parenting protection (2026-12-05)

- A cross-module ancestry audit found that changing the Main WBS parent of an Activity, the Activity parent of a Sub-Activity, or the parent of a Task could leave existing governed records with stale parent ancestry.
- Added a shared re-parent preflight for Activity, Sub-Activity and Task updates. It blocks a parent change when child execution rows, progress records, Quality inspections/acceptance/NCR records, Earned Value evidence, or Unified Actions still reference the node. Matching references with missing or inconsistent Project_ID fail closed. Stable CPM dependency IDs are not treated as stale parent references.
- Activity re-parenting is now protected against existing Sub-Activities/Tasks and cross-module evidence; Sub-Activity re-parenting is blocked while child Tasks or governed references exist; Task re-parenting is blocked while governed references exist. Ordinary edits that do not change parent ancestry remain available.
- Added regression coverage for Activity, Sub-Activity and Task reference blocks, foreign/missing ownership, and verified that all three save APIs call the shared guard.
- Exact-head CI on 6c736ccd8832cf5671074271ee37bdb33a4a22a4: Project Controls 516/516, Project Health 175/175, PMO Snapshot Integrity 187/187; all three workflows passed with zero failures.
- This closes the identified execution-node re-parent stale-reference gap. It does not establish the entire cross-module reference matrix for every module and deletion/archive path; the full matrix remains a release gate. Universal legacy mutation idempotency, broader transaction failure injection, remaining response contracts, and complete two-client reporting/export parity remain open. Live Apps Script/Sheets runtime and migration acceptance remain skipped/unverified.


### Final source checkpoint in this continuation — 2026-12-05

- Activity, Sub-Activity and Task parent changes now all pass through the governed re-parent preflight. Activity parent changes are blocked when Sub-Activities, Tasks, progress, Quality or EVM records, or Unified Actions retain the old ancestry. Sub-Activity and Task parent changes are blocked while their child/governed references remain. Cross-project or missing ownership in a matching reference fails closed.
- The current PR head after the implementation and documentation updates is f557d325f4e39cafb3a009920a5263635a2eb8a4. Exact-head CI: Project Controls 516/516, Project Health 175/175, PMO Snapshot Integrity 187/187; all three workflows passed, zero failures.
- PR #105 is still Draft/open/unmerged. The source work completed in this continuation is substantial but does not close all Phase 3 release gates. The remaining non-live source work is universal durable idempotency for ordinary legacy mutations, the complete cross-module reference matrix for every module/archive/delete path, broader rollback injection for remaining transaction families, remaining meaningful endpoint response schemas, and full dashboard/Gantt/report/export parity. Runtime-only Apps Script/Sheets acceptance and migration rehearsal remain skipped/unverified. No production deployment or live-data mutation occurred.


### Continuation — shared save/delete transaction rollback hardening (2026-12-05)

- Audited the shared save-and-audit helper used by governance, quality, project controls and other modules. It previously assigned the generated ID only after insertRecordWithGeneratedId_ returned; a Sheets adapter that partially wrote then threw could leave the row because the local ID was still empty. It also captured prior audit IDs after updates and attempted audit cleanup even when no audit write had begun.
- Corrected the helper to recover the attempted ID from the mutated record, capture update audit history before mutation, distinguish whether audit persistence was actually attempted, and only remove audit entries created by that failed attempt. Partial create/update failures now restore or remove the source row without risking prior audit history.
- Added four failure-injection tests for shared create/update and audit failures. Added two more tests for shared delete transactions covering partial row deletion and partial audit persistence. These exercise the common primitives used across many PMO modules.
- The first CI run after the helper change failed only because an existing structural test still expected the old local variable name; that assertion was updated to the recovered attempted ID. The subsequent exact-head run passed.
- Exact-head CI on 708c5d2ab9129275c38b6bc0ba93131fea4466e9: Project Controls 516/516, Project Health 175/175, PMO Snapshot Integrity 187/187 (878 total, zero failures).
- Rollback coverage is now broad across shared saves/deletes, EVM, change sets, execution hierarchy, dependency writes and progress recalculation. Exhaustive injected-failure coverage for every individual business endpoint remains open; no claim of universal transaction certification is made.


### Phase 3 continuation — response-contract expansion (2026-12-05)

The V2 response schema registry has been expanded from 64 to **89 endpoint-specific contracts**, including stable read-response containers across EVM, calendar, project register, Gantt/schedule, progress, weekly reports, workload, procurement/financial monitoring, executive dashboard, alerts, schedule risk, governance, snapshots, presentations, escalations, user directory, portfolio controls and project-control registry. Empty narrative text remains valid; restricted governance datasets may remain null. Tests cover valid response payloads and malformed container types.

Exact current source/test head at this checkpoint: `177c094dcf93de10abdade08cd2b0262686beaf9`.
- Project Controls: **518 passed / 0 failed** — run [#47452010522](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47452010522).
- Project Health: **175 passed / 0 failed** — run [#47452010550](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47452010550).
- PMO Snapshot Integrity: **187 passed / 0 failed** — run [#47452010592](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47452010592).
- Total: **880 passed / 0 failed**.

Phase 3 is still not release-complete. Remaining source gates include durable idempotency for ordinary legacy mutations, the complete cross-module reference/side-effect matrix, exhaustive endpoint-level failure injection, remaining endpoint response schemas and full client parity. Deployed Apps Script/Google identity/browser acceptance and disposable Sheets migration/restore rehearsal remain unverified and are skipped under the no-live-testing constraint. PR #105 remains Draft/open/unmerged; no production deployment or live data mutation.


## Phase 3 source-only closeout scope — 2026-12-05

The user has explicitly excluded four live acceptance activities from Phase 3: real Google account identity/role authorization, deployed Apps Script runtime behavior, browser acceptance of dashboards/Gantt/reports/exports, and disposable Google Sheets migration/restore rehearsal. These activities are **out of scope**, not pending user actions; they remain unverified and must not be marked passed. Phase 3 source-level completion will be assessed using repository implementation, static/mock regression coverage, source consistency checks, and zero-cost GitHub Actions only. No production deployment or live spreadsheet data mutation is authorized.

The V2 response registry now has **100 endpoint-specific response contracts**. Four additions validate session context, weighted-progress recalculation summary, public client-deck container, and Start Fresh backup/reset result. Digest dispatch accepts an empty auditWarning string as a valid success result and validates it as a string when present. New regression tests cover valid and malformed response payloads.

The remaining Phase 3 work is limited to source-level gates: safe durable idempotency for eligible mutation flows (without unsafe payload-hash deduplication), broader cross-module reference/side-effect protection, additional failure-injection coverage for uncovered mutation families, both-client reporting/export parity, and final exact-head green CI plus consistent handover metadata. Do not mark Phase 3 complete until these repository-verifiable gates are closed.


### Phase 3 WBS archive reference safeguards — 2026-12-05

Main WBS and Activity archive APIs now invoke a cross-module preflight before persisting archive state. It blocks archive while governed Progress Update, Financial Monitoring, Team Workload, Risk, Quality, EVM, active CPM dependency or Unified Action references remain, and fails closed when matching records have missing/inconsistent project ownership. Active-child archive checks remain in force. Regression coverage executes the preflight helper with mocked sheet data. Exact-head CI on 8327957efdcbe0491cdd5be067d3d921a943f34d passed Project Controls 521/521, Project Health 175/175 and PMO Snapshot Integrity 188/188 (884 total, zero failures).


### Phase 3 source verification checkpoint — 2026-12-05

At PR head 601c23c6aefbf6dd3f217fb33cb700723a667815, all three GitHub Actions workflows passed: Project Controls 521/521, Project Health 175/175, PMO Snapshot Integrity 188/188 (884 total, zero failures). The latest source/test implementation head is 8327957efdcbe0491cdd5be067d3d921a943f34d. The API response registry contains 100 endpoint-specific contracts across 107 application API declarations; the remaining seven declarations are retired/disabled or success-only endpoints without richer response payloads. The four live runtime acceptance activities listed above are explicitly excluded at the user's direction and remain unverified. Source-level Phase 3 work is still open for durable idempotency, broader reference/side-effect coverage, additional failure injection and any remaining static client parity gaps.


### Phase 3 Unified Action source-reference safeguards — 2026-12-05

Issue deletion now fails closed while an Issues Unified Action references the record, and Weekly Report deletion fails closed while a Weekly_Reports Unified Action references the report. These additions close two identified dangling-source paths in the governed delete matrix. Exact-head CI at 41166d4d01fc6c6a025e32fd8a6a895eb264ce36 passed Project Controls 523/523, Project Health 175/175 and PMO Snapshot Integrity 188/188 (886 total, zero failures).


### Exact PR-head CI refresh — 2026-12-05

The documentation head `22effd58e26d4a038c80a1025f5fa6cef2bf70a9` has now passed all three free GitHub Actions workflows: Project Controls run #47454385399, Project Health run #47454385357, and PMO Snapshot Integrity run #47454385486. The latest source/test implementation checkpoint `41166d4d01fc6c6a025e32fd8a6a895eb264ce36` passed 523 + 175 + 188 tests (886 total). The V2 response registry contains 100 endpoint-specific contracts across 107 application API declarations.

This closes the stale exact-head CI/documentation synchronization item only. Phase 3 remains in progress because safe durable idempotency for eligible legacy mutations, broader cross-module reference/side-effect coverage, additional failure-injection coverage, and any remaining two-client parity gaps still require implementation and regression evidence. User-excluded deployed Apps Script/Google identity/browser/Sheets migration acceptance remains unverified and out of scope. PR #105 remains Draft/open/unmerged; no production deployment or live data changes.


### Phase 3 mutation rollback and failure-injection gate — 2026-12-05

Expanded source-only rollback tests across the shared record save/delete audit helpers and EVM persistence helpers. New injected-failure cases cover a partially applied update whose before-image restoration also fails, a partially deleted row whose reinsertion fails, a partially persisted EVM create whose compensation fails, and an EVM update whose before-image write fails. Each test asserts that incomplete compensation is surfaced as an explicit hard failure rather than reported as a successful rollback. Existing change-set tests continue to cover reverse-order multi-operation compensation, partial create/update/delete writes, rollback failure journaling, and the Prepared/Rollback_Failed replay blocks. Governance tests verify that write endpoints acquire the ScriptLock before refreshing permissions and project assignments.

At exact PR head `a20bb6daea4462c16eb2c1b171f2114c13b8ba74`, all three free GitHub Actions workflows passed: Project Controls 528/528, Project Health 175/175 and PMO Snapshot Integrity 188/188 (891 total, zero failures). This is deterministic Node/mock/static evidence, not a live Apps Script contention test. Real concurrent Google-account execution and deployed runtime checks remain in the user's excluded live-acceptance scope. Item 2 (mutation rollback and failure-injection coverage) is closed for the source-level families exercised here; broader endpoint parity and idempotency remain separate gates.


### Idempotency gate clarification — 2026-12-05

- Approved change-set replay is now fingerprint-bound in both Apps Script and the Node transaction engine. The canonical validated request fingerprint is persisted in the durable change-set journal; exact retries replay without repeating writes/audit, while changed-payload reuse and committed journals without fingerprints fail closed. Node regression coverage exercises those cases.
- Ordinary legacy CRUD mutations are **not** declared idempotent. V2 `requestId` is correlation-only and the current client does not provide a stable per-intent retry key. Safe generalization remains open until a stable caller key, durable receipt/result ledger, request-fingerprint conflict check and endpoint-specific ambiguous-failure recovery are implemented together. Do not substitute payload-hash deduplication or a fresh UUID per attempt.


### Change-set idempotency verification — 2026-12-05

The Node transaction engine now matches the Apps Script change-set adapter: canonical SHA-256 request fingerprints are persisted in the journal and checked before replay or recovery decisions. Exact committed retries do not repeat writes/audit; changed or unverifiable transaction-ID reuse is rejected; matching Prepared journals remain blocked for reconciliation. Tests cover exact replay, changed payload, missing fingerprint and Prepared-state mismatch. Exact source/test head `5a79354b8ff97243aa3803cc6d9f3585f7bce28e`: Project Controls 532/0, Project Health 175/0, PMO Snapshot Integrity 188/0 (895 passed, 0 failed). This closes change-set idempotency parity; ordinary legacy CRUD retry idempotency remains open and explicitly unsupported until a stable client-intent key and durable receipt/result design are added.


### Cross-module active-reference and archive/delete parity follow-up — 2026-12-05

The source audit found that historical Weekly Reports retained a Main WBS link but were not included in the Main WBS archive/delete preflight. It also found that several write paths checked project ownership without rejecting an archived WBS/execution target. The following source safeguards and regression tests are now in place:

- Main WBS archive and delete preflight now treats Weekly Report references as governed historical links; missing/inconsistent project ownership fails closed.
- Shared WBS reference validation rejects archived Main WBS and legacy Sub WBS targets for generic change sets, Team Workload, Procurement and Financial Monitoring create/update paths.
- Activity creation/update, Progress Log create/update/review and Weekly Report create/update reject archived hierarchy targets, preventing new writes or progress side effects against archived nodes.
- VM regression coverage verifies archived WBS rejection, Main WBS archive blocking while Weekly Reports retain references, and fail-closed behavior for missing ownership.

Exact source/test head: `570be021e38aad24f4bb6bee9c4f0fef1f5dc0d3`.
- Project Controls: **535 passed / 0 failed** — run [#47476066737](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066737).
- Project Health: **175 passed / 0 failed** — run [#47476066734](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066734).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476066814](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066814).
- Total: **898 passed / 0 failed**.

This is an incremental closure of identified reference/side-effect gaps, not proof that every module/reference family is exhausted. Continue the remaining cross-module inventory and side-effect audit before closing the broader Phase 3 gate. Deployed Apps Script, real identity, browser and spreadsheet migration checks remain explicitly unverified and excluded.


### Risk registry reference validation follow-up — 2026-12-05

The generic Project Controls Risk save endpoint now invokes the shared WBS reference validator before persistence. Risk create/update therefore rejects missing, cross-project, archived or parent-inconsistent Main/Sub WBS references instead of relying only on client-side selection or delete-time protection. A regression test verifies that validation runs before the audited write.

Exact source/test head: `49d011ac67324a897feebc3745541223ec9ade62`.
- Project Controls: **536 passed / 0 failed** — run [#47476300215](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476300215).
- Project Health: **175 passed / 0 failed** — run [#47476299969](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476299969).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476299967](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476299967).
- Total: **899 passed / 0 failed**.

This closes the Risk registry write-path gap only. Continue the wider reference matrix audit for any additional source-linked module types and delete/archive/restore side effects before declaring the cross-module gate complete.


### Unified Action source-delete coverage expansion — 2026-12-05

The Unified Action source registry was used as the authoritative list of supported source modules. The generic Project Controls delete path now resolves a record's source module from its database tab and ID column, then blocks deletion while a matching Unified Action remains linked. Coverage includes Change Management, Approvals, Document Control, Quality Management records, WBS Schedule Activities, Weekly Reports and Meetings, in addition to the existing Risk and Issue guards. A regression test exercises the table/ID-to-source-module mapping and verifies the generic delete path invokes the reference check.

Exact source/test head: `9a9b9bb47a9ddf1bc1a64e483bd2595aef52325c`.
- Project Controls: **537 passed / 0 failed** — run [#47476566687](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566687).
- Project Health: **175 passed / 0 failed** — run [#47476566669](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566669).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476566665](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566665).
- Total: **900 passed / 0 failed**.

This closes the generic-delete protection for the source-module types listed above. It does not imply that every cross-module reference outside the Unified Action source registry has been exhausted; continue the foreign-key, archive/restore and transaction side-effect audit.


### Quality and Earned Value archived-reference parity — 2026-12-05

The next source audit identified that quality governance WBS lookup and EVM evidence validation checked project ownership but did not consistently reject archived WBS ancestors. Quality Inspection/NCR creation also accepted Activity references without verifying that the Activity and its Main WBS parent were active. Unified Action creation could target an archived source record.

Implemented:
- Quality WBS reference validation rejects archived Main WBS and legacy Sub WBS records, and verifies the legacy Sub WBS has exactly one same-project, active Main WBS parent.
- Quality Inspection and NCR Activity references now require an active Activity with an active, same-project Main WBS parent.
- Earned Value evidence validates the active state of its execution Main WBS, explicit Main WBS and legacy Sub WBS references, including legacy Sub WBS parent ownership/existence/active state.
- New Unified Actions cannot target archived source records.
- Regression tests cover archived WBS/Activity ancestry, invalid legacy parent links and archived Unified Action sources.

Exact source/test head: `105330f0b0807dceed047c9dc763afdaf2776713`.
- Project Controls: **539 passed / 0 failed** — run [#47477551837](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551837).
- Project Health: **175 passed / 0 failed** — run [#47477551924](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551924).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47477551882](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551882).
- Total: **902 passed / 0 failed**.

The source audit remains open for remaining module reference families and archive/restore/re-parent/transaction side effects. This increment does not claim that all cross-module relationships are exhaustively covered.


### Activity and Main WBS archive-state write-path parity — 2026-12-05

The audit identified two additional bypasses around the governed archive workflow:
- Ordinary Activity updates could still edit an archived Activity, and Activity schedule edits could select an archived predecessor.
- Ordinary Main WBS save always wrote `Is_Archived: FALSE`, so an update could unintentionally restore an archived Main WBS outside the explicit restore workflow. It also did not reject saves under an archived project.

The write paths now reject those cases. Main WBS saves require an existing, active project and reject edits to archived Main WBS records; Activity saves reject updates to archived Activities and reject archived predecessor Activities. Explicit archive/restore remains handled by the dedicated governed endpoints. Regression coverage was added.

Exact source/test head: `4ad90e08d8cd1fd046e37d228d3c05c746ccea54`.
- Project Controls: **540 passed / 0 failed** — run [#47477918750](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918750).
- Project Health: **175 passed / 0 failed** — run [#47477918757](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918757).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47477918740](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918740).
- Total: **903 passed / 0 failed**.

Item 4 remains open for continued foreign-key and side-effect inventory. This increment closes the listed Activity/Main WBS bypasses only; it does not establish universal archived-project read-only enforcement across every module.


### Archived-project mutation boundary — 2026-12-05

A cross-module write-path review found that project archive status was not enforced centrally by the permission gate, allowing an Administrator or another authorized role to potentially mutate child records after project archival. `assertPermission_` now rejects create/edit/approve/delete/import/export operations for an archived project across project modules, including for Administrators. Project view remains available, and the Projects module remains writable so authorized users can restore the project. A regression test covers the Administrator path, read-only access, and the restore exception.

Exact source/test head: `761abd181eada2c56bf7410bee3eb3e161645bfd`.
- Project Controls: **541 passed / 0 failed** — run [#47478124886](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124886).
- Project Health: **175 passed / 0 failed** — run [#47478124901](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124901).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47478124884](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124884).
- Total: **904 passed / 0 failed**.

This closes the central permission-gate bypass for archived project mutations. It does not replace the remaining module-by-module review of references, restore behavior and transaction side effects.


### Cross-module reference and side-effect audit continuation — 2026-12-05

The next audit pass extended beyond WBS/execution and Financial-to-EVM links into account ownership, document evidence, change-control history and quality dependencies.

Source safeguards added:
- The shared project-reference preflight now treats a matching foreign-key row with an explicit different Project_ID as an ownership-integrity error instead of silently ignoring it. Missing ownership remains blocking. This avoids hiding duplicate-ID or corrupt cross-project references during delete preflight.
- Activity deletion now blocks on all remaining CPM dependency references, including inactive/historical dependencies. Archive remains available when the dependency is inactive; physical deletion requires removing the dependency through the CPM workflow.
- Permanent user deletion now blocks while Tasks, Unified Actions or Quality Actions still refer to the account by user ID or email, and while a pending Change Approval is assigned to the user's email. Reassign governed ownership first or deactivate the account instead.
- Document Register deletion now checks evidence references in Change Requests, Unified Actions, Quality Inspections/NCRs/Actions/Acceptance and EVM evidence/actual-cost/period-control records, plus document revision supersedes links. Missing/inconsistent ownership and malformed evidence JSON fail closed.
- Generic registry deletion now protects Change Requests referenced by approval stages, EVM cost baselines or change-set journals; Quality Inspections referenced by NCRs; NCRs referenced by Quality Actions; and Quality Acceptance records referenced by EVM evidence. Change Approval stages are protected as controlled governance history.

Regression coverage was added for each new safeguard, including foreign-project FK mismatch, inactive CPM dependency retention, user ID/email references, pending approval assignment, nested document evidence references, malformed evidence metadata, and change-control/quality dependencies.

Source/test head: f4f9d8a7a58908dfe06ec7366746fd3748e951e4.
Exact-head free GitHub Actions:
- Project Controls: **544 passed / 0 failed** — run [#47481025276](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47481025276).
- Project Health: **175 passed / 0 failed** — run [#47481025269](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47481025269).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47481025320](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47481025320).
- Total: **907 passed / 0 failed**.

This closes the newly identified source gaps only. The wider cross-module reference matrix and transaction-side-effect audit remains open; do not mark Item 4 complete until remaining module families and restore/re-parent paths have been checked. All evidence is source-level Node/mock/static testing. The user's four runtime exclusions remain unverified and out of scope.


### Cross-module delete, transaction and database-transfer audit expansion — 2026-12-05

The audit continued across the remaining destructive paths, project-data transfer and hierarchy progress side effects.

Additional source safeguards:
- Shared project-reference checks now fail closed for matching foreign-owned references in Unified Actions and EVM Actual Cost links, as well as ordinary project-scoped foreign keys and CPM dependencies. A same-ID reference with a different Project_ID is treated as an integrity fault, not silently ignored.
- Main WBS deletion now recalculates project progress after the audited delete. If recalculation fails, the deleted WBS record is restored, only the newly-created delete audit row is removed, and the prior progress roll-up is recalculated. Activity deletion now uses the same compensation helper.
- Generic Change Set deletion of Main WBS and Activities is disabled so it cannot bypass the dedicated roll-up-safe deletion workflow. Generic Project Controls deletion is also blocked for Main WBS, legacy Sub WBS, Activities, Sub-Activities and Tasks.
- Generic registry deletion now protects approved Document Revisions, submitted/in-review/decided Change Requests and accepted Quality Inspections. Quality Acceptance records are protected from permanent deletion because they drive accepted-quantity progress.
- Start Fresh now clears the Phase 3 Sub-Activities and Tasks tables as well as the other project-scoped Phase 3 tables, while retaining organization-level Project Calendar definitions.
- Database import now checks full project-data tab coverage before backup or writes. It rejects imports when a populated source/target project-data tab is missing on the other side, preventing stale child rows or silent omission of populated Phase 3 hierarchy/governance tables.

Regression tests cover Main WBS delete rollback, generic-delete bypasses, Start Fresh child-table coverage, partial import coverage, status normalization and foreign-owned CPM/Unified Action/EVM references.

Exact PR #105 head: fae1dc251f5c4efd1d380c97d5cf40bb3346d5e2.
All three exact-head PR workflows passed:
- Project Controls: **547 passed / 0 failed** — run [#47482188305](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188305).
- Project Health: **175 passed / 0 failed** — run [#47482188391](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188391).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47482188396](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188396).
- Total: **910 passed / 0 failed**.

The broader Item 4 audit remains open until the remaining reference families and transaction side effects have been checked. The four runtime activities excluded by the user remain unverified: live Google identity/role authorization, deployed Apps Script behavior, browser acceptance, and disposable Google Sheets migration/restore rehearsal. No production deployment or live spreadsheet mutation was performed.

### Phase 3 continuation — cross-module audit, restore safety, rollback and client parity — 2026-12-05

The source-only cross-module audit was extended through the supported project-reference families and destructive paths. Reviewed links include execution hierarchy and CPM dependencies; Progress Updates and Weekly Reports; Financial Monitoring and EVM Actual Cost provenance; Team Workload and WBS references; Risks and Issues to Unified Actions; Document Register evidence and revision supersedes links; Change Requests, approval stages, cost baselines and change-set journals; Quality Inspections, NCRs, Quality Actions and Quality Acceptance; user ownership/assignee references; and project calendar assignment history. Matching references with missing or foreign project ownership fail closed where the guarded workflow requires project ownership. Generic deletion cannot bypass governed hierarchy, quality or change-control retention rules.

Additional corrections in this continuation:
- Restoring Sub-Activities and Tasks now resolves the current parent under ScriptLock, rejects conflicting stored ancestry, and fills missing legacy ancestry from the verified parent.
- Ordinary Sub-Activity and Task save endpoints reject archived records; only the explicit archive/restore workflow can restore them.
- Activity save now snapshots prior audit IDs before the first Activity/dependency write. An audit-history read failure therefore cannot strand a changed Activity, dependency set or progress roll-up.
- The Presentation client Gantt now includes the same administrator project-calendar setup/status, assigned-weight and earned-weight columns, and earned-weight summary as the main client.
- Added regression tests for restore ancestry mismatch/repair, archived-save bypass prevention, Activity audit snapshot ordering, and main/Presentation Gantt parity.

Latest implementation/test head: `9b54d3fbf15817c740b40d83bc3f7668a38b2c97`.
Exact PR-head free GitHub Actions:
- Project Controls: **551 passed / 0 failed** — run [#47485935770](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935770).
- Project Health: **175 passed / 0 failed** — run [#47485935725](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935725).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47485935731](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935731).
- Total: **914 passed / 0 failed**.

**Remaining explicit limitation:** durable idempotency for ordinary legacy mutations is not implemented. V2 requestId remains correlation-only. No payload-hash deduplication or per-retry generated key was introduced because neither reliably identifies the same user intent. A durable idempotency key requires a stable caller-supplied intent key and a replay/ledger contract across the mutation boundary. This remains a source-level design gate unless explicitly moved to a later phase; do not describe it as completed.

The four user-approved runtime exclusions remain unverified and outside this source-only work: real Google account identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance, and disposable Google Sheets migration/restore rehearsal. No production deployment, live spreadsheet mutation, paid service, paid runner or billing change was performed.

### Consolidated Phase 3 closeout checkpoint — 2026-12-05

The ordered source work is complete for the currently supported cross-module reference families, restore/re-parent paths, transaction side effects, rollback tests and main/Presentation interface parity. This includes the final database-transfer guard regression for Start Fresh and import coverage. The audit does not claim deployed or live-data acceptance.

Final implementation/test head: `199918cf4c02f0140c757ceb2ab6e34de22c43d3`.
All three required workflows passed on that exact PR head:
- Project Controls: **551 passed / 0 failed** — run [#47486145907](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145907).
- Project Health: **175 passed / 0 failed** — run [#47486145919](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145919).
- PMO Snapshot Integrity: **189 passed / 0 failed** — run [#47486145911](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145911).
- Total: **915 passed / 0 failed**.

**Phase 3 is not yet declared source-level complete.** One source-level design gate remains: safe durable idempotency for eligible legacy mutations. It cannot be closed safely without a stable caller-supplied per-intent key and durable replay/ledger contract. V2 requestId remains correlation-only; payload-hash deduplication and fresh-per-retry keys remain prohibited. Do not silently waive this gate or mark it passed.

The four user-approved runtime exclusions remain unverified and out of scope: real Google identity/role acceptance, deployed Apps Script runtime, browser acceptance, and disposable Google Sheets migration/restore rehearsal. No production deployment, live spreadsheet mutation, paid service, paid runner or billing change was performed.


## 23. Phase 3 source-level closeout and Phase 4 carry-forward — 2026-12-05

**Status: Phase 3 source-level work is complete within the user's approved source-only scope.** The remaining durable-idempotency design gate is formally deferred to Phase 4 by the user's explicit approval in this conversation; it is not claimed as implemented or passed in Phase 3.

Phase 3 completion evidence is the final exact-PR-head verification recorded below. The completed source scope includes the cross-module reference and side-effect audit for the supported families, restore/re-parent safeguards, transaction compensation and failure-injection coverage, API response-contract inventory, and main/Presentation Gantt parity. The four runtime activities explicitly excluded by the user remain unverified and are not represented as passed: (1) real Google account identity/role authorization, (2) deployed Apps Script runtime behavior, (3) browser acceptance of dashboards/Gantt/reports/exports, and (4) disposable Google Sheets migration/restore rehearsal.

**Phase 4 carry-forward — durable mutation idempotency (required):** implement a stable caller-supplied key representing one user intent, persisted in a durable ledger atomically with the eligible mutation; define replay behavior for completed/in-progress/failed requests, key scope and expiry/retention, payload conflict handling, authorization and project scoping, concurrency/locking, rollback and partial-write recovery, response replay, and migration/compatibility for legacy clients. V2 `requestId` remains correlation-only until this contract is implemented. Do not use payload-hash deduplication or generate a new key for each retry. Add source tests for same-key replay, concurrent duplicate submissions, same key with conflicting payload, crash/partial-write recovery, ledger retention and legacy-client behavior. This is a Phase 4 requirement, not a Phase 3 defect silently waived.

**Final PR #105 head before this documentation update:** `369fbd8e2f9a75e7e5981a1f0cfbccfd1b32e4c1`. The final post-documentation head and its three exact-head CI run IDs are recorded in the subsequent verification update. PR #105 remains Draft/open/unmerged. No production deployment, live spreadsheet mutation, paid service, paid runner or billing change was performed.


### Exact-head closeout verification — documentation checkpoint 0120cc97d3bb2c870dc6fef30de5c30a11c1abff — 2026-12-05

All three free GitHub Actions workflows passed on this exact documentation checkpoint:
- Project Controls: **551 passed / 0 failed** — run [#47486571239](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571239).
- Project Health: **175 passed / 0 failed** — run [#47486571240](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571240).
- PMO Snapshot Integrity: **189 passed / 0 failed** — run [#47486571245](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571245).
- Total: **915 passed / 0 failed**.

This checkpoint verifies the Phase 3 source-only closeout documentation and the Phase 4 durable-idempotency carry-forward. The user-excluded runtime activities remain unverified and out of scope. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation.


### Integration browser probe — authentication boundary — 2026-12-05

A read-only Playwright smoke probe was added under `.github/scripts/integration-browser-smoke.cjs` and `.github/workflows/phase3-integration-browser-smoke.yml`. It targets only the published PMS-VRY integration Google Site and the integration Apps Script web-app URL supplied for testing. The endpoint is supplied through the `GAS_TEST_WEB_APP_URL` Actions secret; the workflow never prints its value. The workflow uses a GitHub-hosted Ubuntu 24.04 runner and pinned Playwright/Chromium, with a seven-day report artifact.

Run [#47493153948](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47493153948) successfully installed the browser and executed both navigation probes. Both targets returned a Google sign-in/access gate in the unauthenticated runner, so neither application UI was accepted or validated. The run is a **blocked/negative access-boundary result**, not a browser acceptance pass and not evidence that either application is broken. No login automation, access-control bypass, form submission, application mutation or deployment was attempted. The short-lived report is attached to that run's artifact.

This result confirms that authenticated browser acceptance still requires a legitimate Google session and remains among the four explicitly excluded runtime activities. The source-level Phase 3 closeout and its three required CI workflows are separate from this probe. No production deployment, live spreadsheet mutation, paid service, paid runner or billing change occurred.

## Future database release gate — final clean installation after Phase 5

**Decision:** Do not treat the current Phase 1–3 fresh-database initializer as the final production database. The intended clean installation is to be generated only after **Phases 4 and 5 are complete**, using the final approved Phase 1–5 architecture. This is a planned release gate so the first clean database does not become obsolete when later-phase modules are introduced.

### During Phase 4 and Phase 5
- Maintain one canonical, source-controlled, versioned database schema manifest as part of each phase's implementation.
- Update the manifest whenever a phase adds or changes a database tab, ordered headers/columns, data types, required fields, identifiers, relationships, indexes, validation rules, status values, or static configuration.
- Keep schema changes aligned with the corresponding Apps Script APIs, web interface, permissions/RBAC, reporting, and migration logic.
- Record compatibility and migration requirements for existing databases separately from fresh-install provisioning.
- Add automated checks that detect schema drift between the manifest and the source implementation. Do not assume the Phase 3 migration list is a complete schema inventory.

### Phase 5 completion / final database initialization gate
After Phase 5 source implementation is complete:
1. Audit the complete Phase 1–5 source tree and reconcile every module/API/UI reference to its required database tables, columns, relationships, and static configuration.
2. Finalize and version the canonical Phase 1–5 schema manifest.
3. Implement or finalize the Administrator-only **Create Fresh Phase 1–5 Database** action inside the existing PMO Database Tools interface.
4. Create a separate new Google Spreadsheet from that manifest. Do not clear, overwrite, or automatically repoint the currently connected database.
5. Create every required Phase 1–5 tab with exact ordered headers and required schema metadata. Seed only approved non-transactional defaults, such as role-permission definitions and system settings.
6. Leave all project and operational records empty: projects, WBS, activities, sub-activities, tasks, assignments, schedules, progress, financial/EVM entries, procurement, risks/issues, quality, change control, approvals, meetings/actions, document records, reports, audit history, and other transaction/history tables.
7. Establish the first Administrator only through the trusted owner-controlled bootstrap. Do not copy existing users, credentials, sessions, or historical audit entries into the new database.
8. Run schema completeness, header/order, relationship, RBAC/static-seed, empty-operational-table, repeat-run safety, and failure-recovery tests.
9. Perform the authorized disposable-spreadsheet runtime rehearsal and read-only post-initialization audit before any controlled database cutover.
10. Document the new spreadsheet ID/location, schema version, initialization report, validation evidence, backup/recovery approach, and separately approved cutover procedure. Never switch the live application database pointer automatically.

### Acceptance criteria
- The clean database contains the complete approved Phase 1–5 architecture and every required module.
- No project, activity, task, financial, operational, or historical transaction records are inherited.
- Only explicitly approved static configuration is seeded; first-Administrator setup is controlled and auditable.
- Existing live database and backups remain untouched during creation and validation.
- The initializer is idempotent and fails closed on a populated/unexpected target; reruns cannot erase or reseed an initialized database.
- The existing **Start Fresh Database** action remains a distinct in-place reset with its documented preservation behavior. It must not be presented as equivalent to creating a new clean Phase 1–5 database.
- The final initializer and its runtime acceptance are not considered complete merely because source-level tests pass.

**Scheduling rule:** Keep this as a Phase 5 completion / release-preparation gate. Continue recording schema changes during Phases 4 and 5, but defer final full-system database generation until the Phase 5 schema is stable and audited.

## Phase 4 carry-forward register — PRs #106 and #107 (2026-12-05)

The following work is formally carried into the Phase 4 workstream. The original draft PRs are retained as historical source branches and are **not** merged directly because PR #106 targets an obsolete Phase 3 branch and PR #107's initial regression test failed CI.

### CF-04-01 — Project Overview V2 response contract (from PR #107)
- Correct the apiGetProjectOverviewData response schema in Security.gs to require weeklyNarratives, matching the actual endpoint payload; remove the stale weeklyReports response requirement.
- Align the V2 response-schema fixture and add a focused regression test proving the endpoint and validator agree.
- Ensure the regression test locates the endpoint boundary reliably and does not depend on a literal escaped newline.
- Run all three repository CI workflows on the Phase 4 branch before considering the correction validated.
- Only after CI passes, prepare the correction for the controlled TEST Apps Script synchronization workflow. Do not deploy to production or change any spreadsheet data.
- PR #107 remains open/draft until the Phase 4 implementation is validated and consolidated.

### CF-04-02 — Full Phase 1–5 fresh database architecture (from PR #106)
- Carry forward docs/modernization/FRESH_DATABASE_INITIALIZATION_SPEC.md as the governing design input, correcting its scope to the final combined Phase 1–5 architecture.
- During Phase 4, build and maintain the canonical, versioned schema manifest: every tab, exact ordered headers, types, required/optional fields, identifiers, relationships, indexes, validation/status rules, static configuration, and module ownership.
- Reconcile the manifest against Apps Script source, API contracts, web interface, RBAC, reports, migrations, and every Phase 4 schema change. Phase 5 must add its own schema changes before the manifest is frozen.
- Add automated schema-drift and completeness checks. Do not infer completeness from the existing spreadsheet or the Phase 3 migration alone.
- After Phase 5 is complete, implement and verify a separate Create Fresh Phase 1–5 Database action in the existing Administrator-only Database Tools interface. It must create a new spreadsheet, seed only approved static configuration, leave operational/history tables empty, and securely bootstrap the first Administrator.
- Keep this distinct from Start Fresh Database, template copy, import, and backup. Never clear, overwrite, or automatically repoint the existing database. Do not run the final initializer during Phase 4.
- Runtime rehearsal on a disposable spreadsheet remains a separate user-authorized release gate; source CI must not be described as runtime acceptance.

### Phase 4 sequencing and acceptance
1. Finish CF-04-01, including all CI checks and TEST Apps Script synchronization after validation.
2. Start the canonical Phase 1–5 schema manifest and schema-drift tests for CF-04-02.
3. Continue the existing Phase 4 durable mutation-idempotency work and cross-module workflow integration.
4. Carry forward all Phase 4/5 schema additions into the final manifest; only then implement the fresh-database generator as a Phase 5 completion gate.

Both carry-forwards remain subject to the repository's zero-cost constraint. No paid service, paid runner, billing activation, production deployment, or live database mutation is authorized by this roadmap update.


## Phase 4 kickoff and Item 1 implementation evidence — 2026-12-05

**Phase 4 is active** on the working branch pms-modernization/phase4-integration-workflow through draft PR #108. No merge, production deployment, Apps Script synchronization, or live spreadsheet modification is authorized.

### Repository baseline and carry-forward verification
- PR #108 is open, draft, unmerged, and reported mergeable; its base is main.
- PR #108 carries forward the Project Overview V2 response-contract correction from #107 (weeklyNarratives) and the Phase 1–5 fresh-database specification from #106.
- The fresh database remains a Phase 5 finalization gate. The existing live database, its pointer, and its operational data must remain untouched.
- The PR description's 918 passing test count belongs to the earlier Phase 4 code/test commit, not the current Phase 4 head. Re-run all workflows against the exact implementation head before recording new evidence.

### Item 1 — Durable mutation idempotency (implementation started)
Source changes on the Phase 4 branch:
- Database.gs: add API_Request_Ledger to the additive security migration with ordered columns for request identity, scope, actor, project, idempotency key, payload fingerprint, state, replay response, timestamps, expiry, and failure detail.
- Security.gs: add an explicit eligible-mutation allowlist and opt-in durable request processing. The key is caller-supplied and distinct from the V2 correlation requestId; actor, endpoint, project scope, and key form the ledger scope. Same-key/same-payload completed requests replay the stored response. Same-key/different-payload requests conflict. Requests already in progress or indeterminate are never executed again automatically.
- index.html: expose .withIdempotencyKey(key) on the V2 RPC proxy and pass the optional key as a separate fifth gateway argument. Existing callers remain compatible and legacy calls without a key retain legacy behavior.
- tests/api-v2-idempotency.test.js: deterministic Node tests cover replay, conflicting payload, interrupted mutation/indeterminate state, lock scope, key validation, retention, positional project scope, explicit client opt-in, and endpoint eligibility.
- Initial implementation commits: 7d21bf68de054dd025ec4a86d05c56b6de0b2705 (ledger schema), efe58c16fccd6e6d487d75498eabbe85d8b0f4ac (gateway), 426a25a561fd176f2fb921c66a064636086f90fa (project scope/client opt-in), d165653f43366e47cd9f6b7c1730407f9d9491b2 (RPC client), 7a7d4a038f72a6cec4fcf70b3e9a7bbd6ea0bdd2 (expiry behavior), and f87f2f5487d2514eec28df90b1c703145294fb8e (tests).

### Item 1 — explicit remaining engineering gates
This is an initial safe opt-in layer, not yet a claim of complete transactionally coupled idempotency:
- The ledger reservation and each business mutation are separate Google Sheets writes. A shared ScriptLock serializes cooperating requests, but a process interruption can leave an IN_PROGRESS/INDETERMINATE row after zero, partial, or complete business effects. Such keys are blocked from automatic replay and require a read-only reconciliation procedure; no unsafe automatic retry is permitted.
- Wire stable per-intent keys into actual create/update/delete UI actions. A new key must be created once per user intent and reused for retries; it must not be generated afresh on each retry. The generic RPC client only exposes the explicit opt-in hook at this checkpoint.
- Add controlled recovery/reconciliation and retention cleanup for expired completed entries; never auto-expire or delete unresolved in-progress/indeterminate entries.
- Extend the eligible endpoint matrix only after reviewing each endpoint's argument contract, authorization, project scope, side effects, and response size.
- Add tests for concurrent duplicate requests under a lock-aware fake, lock contention/timeouts, malformed/corrupt ledger rows, ledger write failures before mutation, response persistence failures after mutation, and cross-project scope isolation.
- Verify the additive migration's schema behavior with source-level tests. Do not run the migration against the user's live spreadsheet.

**Validation status at this checkpoint:** implementation commits are present on the Phase 4 branch. Exact-head GitHub Actions results for the new idempotency test suite are pending; no live Apps Script/Sheets runtime validation has been performed. The 90-day policy currently permits a completed key to be reused after expiry by reinitializing its ledger row; unresolved states remain protected. Source-only evidence must not be described as Apps Script runtime acceptance.


### Item 1 source checkpoint — exact-head CI verified (2026-12-05)

At PR #108 head d9f307bad564c892bd3e0c05c981aeb41daf2225, all three source-level workflows passed:
- Project Controls: 564 passed / 0 failed — run #47512045974.
- Project Health: 188 passed / 0 failed — run #47512046006.
- PMO Snapshot Integrity: 190 passed / 0 failed — run #47512045933.
- Total: 942 passed / 0 failed.

The idempotency test suite is now included in Project Controls and Project Health CI. The ledger-only migration runPMPhase4IdempotencyMigration_() is available and does not call DriveApp, create a Drive backup, clear sheets, or repoint the database. It was not executed. The broader runPMSecurityMigration_() also contains the ledger schema addition but retains its existing Drive backup behavior.

**Item 1 remains in progress, not complete.** The server-side opt-in protocol and explicit key transport are implemented, but existing mutation form handlers have not yet been comprehensively wired to create one stable key per user intent and reuse it after transport failures. The separate ledger reservation and business mutation are serialized under ScriptLock but are not one atomic Sheets transaction; uncertain outcomes remain INDETERMINATE and must be reconciled, never automatically replayed. Continue endpoint-by-endpoint UI integration, transaction recovery design, concurrency/failure tests, and compatibility audit before closing Item 1.


### Item 1 expanded integration checkpoint — 2026-12-05

At Phase 4 PR #108 head 8ccebff03a81388c02ad03b5384102495302a607, all required source-level workflows passed:
- Project Controls: 571 passed / 0 failed — run #47513746314.
- Project Health: 195 passed / 0 failed — run #47513746300.
- PMO Snapshot Integrity: 190 passed / 0 failed — run #47513746334.
- Total: 956 passed / 0 failed.

Further Item 1 implementation completed at this checkpoint:
- The idempotency allowlist now covers reviewed Project/WBS/Activity/Task, Gantt, baseline, progress, weekly report, workload, procurement, financial, governance/change, document control, quality, PMO digest/escalation/snapshot, client-presentation, and EVM mutation endpoints. Destructive database reset/import, user credential/admin operations, and external digest email dispatch remain deliberately excluded pending separate side-effect and authorization review.
- Both index.html and Presentation.html now pass stable, endpoint-specific intent keys for every UI call that targets an allowlisted mutation. The browser key is persisted in localStorage (sessionStorage fallback), scoped by active project, endpoint, and calling UI intent; it is cleared after a definitive server response and retained for indeterminate/in-progress outcomes or transport failures.
- The shared gateway lock now wraps the mutation and the eligible APIs that acquire ScriptLock have been made lock-reentrant. This includes previously unconditional baseline/delete locks and the EVM mutation endpoints in EVM.gs. Tests enforce lock ownership and conditional release for every allowlisted endpoint.
- Project baseline creation now returns a compact response without Snapshot_JSON, allowing safe response replay without returning the full stored baseline snapshot to the client.
- Regression coverage now includes replay, conflicting payload, interrupted/indeterminate state, duplicate ledger scopes, project isolation, reservation failure, in-progress replay protection, retention expiry, exact schema/header behavior, UI key coverage, endpoint eligibility, and lock reentrancy.

**Remaining Item 1 gates:** validate under Apps Script runtime on a disposable non-production spreadsheet; add lock-contention/concurrent-request tests using a more faithful lock fake; exercise ledger completion-write failure and response serialization edge cases; define an operator reconciliation workflow for INDETERMINATE rows; implement bounded cleanup of expired completed ledger rows; and review the intentionally excluded destructive/admin/email/file-creation endpoints before deciding whether they belong in the allowlist. The live database migration was not run. The dedicated ledger-only migration is available for a separately authorized disposable test spreadsheet and does not call DriveApp.


### Phase 4 Item 1 — source-level completion checkpoint (2026-12-05)

**Durable mutation idempotency source work is complete for the reviewed allowlist.** The latest implementation covers Project/WBS/Activity/Task, Gantt, baseline, progress, weekly reports, workload, procurement, financial, governance/change, document control, quality, PMO digest/escalation/snapshot, client-presentation, and EVM mutation APIs. Destructive database reset/import, credential/admin identity operations, backup/template file creation, and external digest email delivery remain excluded until their side effects and authorization boundaries receive separate review.

Implementation evidence:
- API_Request_Ledger schema and additive migration, plus a separate ledger-only migration that does not call DriveApp, create a Drive backup, clear sheets, or repoint the database. Neither migration was executed.
- V2 gateway uses caller-supplied keys distinct from correlation request IDs, actor/endpoint/project/key scope, payload conflict detection, completed-response replay, 90-day replay expiry, 40,000-character response cap, and bounded cleanup of up to 20 expired COMPLETED rows per request. IN_PROGRESS and INDETERMINATE rows are never automatically retried or deleted.
- Both index.html and Presentation.html supply endpoint-specific intent keys for every UI call targeting an allowlisted mutation. Keys persist in localStorage with sessionStorage fallback, scoped by active project, endpoint and UI handler intent; transport failures and unresolved outcomes retain the key.
- Every allowlisted mutation that acquires ScriptLock recognizes an already-held gateway lock and releases only locks it owns. EVM and Governance mutation endpoints were included in this lock audit. Baseline creation now returns a compact response without Snapshot_JSON.
- Added PHASE4_IDEMPOTENCY_RECONCILIATION_RUNBOOK.md. It explicitly forbids retrying unresolved requests before read-only business/audit reconciliation.
- Added regression tests for replay, conflicting payloads, actor/project isolation, in-progress and indeterminate blocking, ledger reservation/completion failures, lock timeout, schema mismatch, duplicate ledger scopes, response size, retention cleanup, endpoint lock reentrancy, and UI key coverage.

**Runtime release limitation:** no deployed Apps Script runtime or disposable spreadsheet rehearsal was performed, per the user's access restriction. The test suite's lock fake verifies lock ownership and in-progress blocking but is not a true parallel Apps Script execution test. The runbook's reconciliation steps are not runtime-rehearsed. These remain explicitly outstanding release limitations, not hidden assumptions.

### Phase 4 Item 7 — Phase 1–5 schema manifest inventory

Created docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json. It currently lists 48 tables: all 45 DB_CONFIG.TABS entries plus Escalations, PMO_Snapshots and Client_Presentations. It records 29 source-defined header arrays/record shapes and explicitly flags 19 legacy or partial tables whose exact ordered base headers are not declared in current source. It is marked DRAFT_INCOMPLETE and is not authorized for fresh database initialization. Tests compare DB_CONFIG coverage and declared migration header arrays to the manifest. Phase 5 must recover and verify the missing legacy headers, finalize the complete manifest, and make the fresh initializer consume it.

Source audit also found that the Phase 19 snapshot sheet initializer referenced an undefined PHASE19_HEADERS_ constant. Code.gs now defines the 13 ordered PMO snapshot headers, and the manifest test verifies that definition.


### Exact-head validation — 2026-12-05

At PR #108 head 6ccc53520b8aa405b3758d3b46566b0c4d258a3d, all three GitHub Actions workflows passed on the same head:
- Project Controls: 585 passed / 0 failed — run #47515268446.
- Project Health: 203 passed / 0 failed — run #47515264831.
- PMO Snapshot Integrity: 190 passed / 0 failed — run #47515268380.
- Total: 978 passed / 0 failed.

Item 1 is closed for source-level implementation on the reviewed allowlist. Runtime deployment, disposable-spreadsheet rehearsal, and true parallel Apps Script contention tests remain release limitations because the required access is unavailable and were intentionally not attempted. Phase 4 as a whole remains open; the Phase 1–5 schema manifest is a draft with 19 legacy/partial header definitions still requiring approved source evidence.


### Phase 4 Item 2 — cross-module transaction checkpoint (2026-12-05)

Source audit found that apiCreateProject inserted the project and creator assignment, then wrote the audit entry without compensating all earlier writes if the audit step failed. It now treats project, creator assignment, and audit as one compensating workflow: any failure attempts to remove every newly written row, including a partially written assignment identified by its generated ID; rollback failures are surfaced explicitly. Behavioral tests cover successful creation, assignment failure after row append, and audit failure after row append.

The audit also confirmed that the reviewed Governance and Quality mutations use the shared saveRecordAndAuditUnderLock_ path, while EVM writes use the EVM-specific persist-and-audit helpers; project calendar and execution-hierarchy helpers preserve their own lock ownership. Long-running AI client-deck generation was removed from the global idempotency lock allowlist because it performs external generation before its final sheet write and could hold the global ScriptLock too long. The non-mutating WBS-depth compatibility endpoint was also removed from the mutation allowlist. Database backup/template file creation, database reset/import, and email delivery remain separately excluded for external/destructive side-effect review.

At PR #108 head c880d7dfb9344e79effa8d8ed3fac6ca041e2f06, all three workflows passed: Project Controls 588/588, Project Health 203/203, and PMO Snapshot Integrity 190/190 (981 total, zero failures). Continue the remaining cross-module side-effect audit before closing Item 2.

### Phase 4 Item 2 — Activity/dependency compensation hardening (2026-12-05)

A targeted failure-path audit found a rollback-order defect in `apiSaveActivity`: when dependency synchronization or progress roll-up failed, cleanup of a newly-created dependency ran outside a guarded compensation step. If that cleanup itself threw, restoration of the Activity row, previously-active dependency rows, and derived project progress would be skipped.

The failure handler now:
- Executes each compensation independently and records rollback failures rather than aborting the remaining cleanup.
- Restores or removes the Activity row as appropriate.
- Removes the newly-created dependency by ID, restores every previously captured dependency row, and attempts to recalculate project progress even if an earlier compensation failed.
- Preserves the original failure in the surfaced error and appends all compensation failures when rollback is incomplete.

Added `tests/activity-transaction-compensation.test.js` and included it in Project Controls CI. The regression test verifies that all compensation actions are isolated behind the best-effort wrapper and that incomplete rollback is explicitly surfaced.

**Validation:** code and test changes are committed on the Phase 4 branch. Exact-head GitHub Actions validation for the resulting PR head is pending; do not treat this source change as runtime acceptance. The broader Item 2 cross-module audit remains in progress, including multi-record workflows outside Activity/dependency synchronization.

A second cross-module integration gap was found in the quality-to-progress workflow. `apiRecordQualityAcceptance` persisted an Accepted quantity and its audit entry, but did not invoke the progress engine even though Accepted Quantity-Based Accomplishment consumes `QUALITY_ACCEPTANCE` rows. Consequently, project/WBS progress could remain stale until an unrelated execution-record save or manual recalculation.

The endpoint now recalculates project progress immediately after the acceptance is persisted. If recalculation fails, it removes the newly-created acceptance and its corresponding audit entry through the existing best-effort execution rollback helper, then attempts to restore the prior progress roll-up. The response includes the resulting `rollSummary`. Added a regression assertion to `tests/accepted-quality-progress-apps-script.test.js`; this test is already part of Project Controls CI.

This closes the identified source-level quality-acceptance-to-progress integration gap. Runtime behavior remains unverified because no deployed Apps Script runtime or disposable spreadsheet rehearsal is available.

### Phase 4 Item 2 — exact-head source validation (2026-12-05)

At PR #108 head `bb8b5958261d1129314953f0bcda2bf63c40cd2f`, all three required GitHub Actions workflows passed:
- Project Controls: **592 passed / 0 failed** — run #47520912289.
- Project Health: **203 passed / 0 failed** — run #47520912302.
- PMO Snapshot Integrity: **190 passed / 0 failed** — run #47520912285.
- Total: **985 passed / 0 failed**.

The Project Controls suite includes the Activity compensation and accepted-quality progress integration regressions. This is source-level Node/mock/static validation only. Item 2 remains in progress while the remaining multi-module workflows and side effects are audited; no Apps Script runtime or spreadsheet rehearsal was performed.


### Phase 4 Item 2 — WBS, execution hierarchy, scheduling and progress integration checkpoint (2026-12-05)

Completed the current source-level audit slice for Main WBS, Activity, Sub-Activity, Task, schedule dependencies, CPM metadata, and project progress:

- Confirmed the progress calculator supports Activity-only execution: Activities roll directly to Main WBS and Project without requiring Sub-Activities or Tasks. When child execution records exist, the hierarchy calculator derives parent progress from immediate children and keeps leaf-reported progress separate from calculated parent progress.
- Confirmed direct Tasks under Main WBS, Activity, and Sub-Activity are supported alongside mixed-depth execution branches. Regression coverage checks weighted roll-ups, manual sibling allocations, quantity/duration weighting, accepted-quantity leaf rules, valid zero progress, and unavailable progress for missing inputs.
- Confirmed Sub-Activity/Task parent resolution, ancestry validation, cross-project ownership checks, re-parenting safeguards, archive/restore guards, and dependency-reference checks are present in the source-level contract and test suite.
- Fixed a CPM response defect for legacy Task rows that have ancestry columns but no explicit Parent_Type/Parent_ID: the CPM builder now preserves the inferred immediate parent type and ID in its node metadata rather than emitting blank parent metadata after validating the inferred relationship.
- Found and closed an archived-project mutation gap. Activity, Sub-Activity, Task, WBS restore, execution-dependency, Daily Progress Log, and Quality Acceptance write paths now reject archived projects. The guard runs after the relevant project-scoped authorization check on the mutation paths, and is not embedded in the shared parent resolver used by read-only CPM/Gantt operations.
- Added tests/execution-project-state.test.js and a legacy-Task CPM metadata regression to tests/revised-execution-hierarchy.test.js; updated test fixtures and CI to execute the archived-project guard tests.

**Exact-head validation:** at PR #108 head 42afc0a288c8f294650fa0c9f6bc51d798687681, all three required GitHub Actions workflows passed:
- Project Controls: **595 passed / 0 failed** — run #47524497175.
- Project Health: **203 passed / 0 failed** — run #47524497180.
- PMO Snapshot Integrity: **190 passed / 0 failed** — run #47524497158.
- Total: **988 passed / 0 failed**.

This checkpoint is source-level Node/mock/static validation only. It does not prove deployed Apps Script runtime behavior, real account authorization, live spreadsheet writes, or browser acceptance. No migration, deployment, merge, or production database change was performed. The broader Phase 4 Item 2 cross-module audit remains open; continue reviewing remaining reporting, EVM, quality, financial, and transaction side effects before closing it.


### Phase 4 Item 2 — Daily Progress Log and execution-node boundary (2026-12-05)

The cross-module review found that the Daily Progress Log interface/API currently links schedule synchronization to Activity records only; it does not expose Sub-Activity or Task selectors. In a deeper execution hierarchy, synchronizing an approved log directly to an Activity that has active Sub-Activities or direct Tasks would write a parent value that the hierarchy progress engine subsequently derives from its children. That could make the log appear synchronized while its progress value does not govern the roll-up.

The API now fails closed when a Daily Progress Log attempts to synchronize to a non-leaf Activity. The same leaf check runs again at approval/review time, and approval of a progress log now also rejects archived projects. The two client interfaces label the control as leaf-Activity-only. Logs may still be recorded as field notes without schedule synchronization; progress for deeper execution nodes is maintained on the relevant Sub-Activity or Task record, with Quality Acceptance also available for accepted-quantity progress methods.

**Remaining limitation:** child-target Daily Progress Log entry is not implemented in this checkpoint. Do not represent the Daily Progress Log module as supporting direct Sub-Activity/Task progress entry until its schema, API, approval flow, and both client forms are extended together. This is an explicit follow-up for the remaining Item 2 audit, not a runtime acceptance claim.

At code head 8070358c04ad7f3a3b1b9a6da932ba87bbcac8f3, all three required workflows passed: Project Controls **597/597**, Project Health **203/203**, and PMO Snapshot Integrity **190/190** (**990 passed / 0 failed**). This validates the source-level leaf-sync guard and its regression tests only.


### Phase 4 Item 2 — Quality Acceptance to EVM child-node revalidation (2026-12-05)

The EVM source audit confirmed that earned-value evidence can be submitted against Activity, Sub-Activity, or Task execution nodes and that its submission path validates the node ancestry. It also found that the review path revalidated the linked Quality Acceptance record without passing the evidence's Sub_Activity_ID and Task_ID. That left the review-time comparison less specific than the submission-time comparison.

The EVM review path now passes the full Activity/WBS/Sub-Activity/Task reference tuple back into Quality Acceptance validation. Added a regression test to ensure the child execution IDs are revalidated at approval.

**Exact-head validation:** at code head 4accbb3aef47c2b621c7b01f5e7236c66bf970f8, all three required workflows passed: Project Controls **598/598**, Project Health **203/203**, and PMO Snapshot Integrity **190/190** (**991 passed / 0 failed**).

**Remaining cross-module traceability boundaries:** Daily Progress Log schedule synchronization is still Activity-only and is now guarded against syncing to non-leaf Activities; child-target log entry remains unimplemented. Quality Inspection and NCR records remain Activity/WBS-scoped in the current declared schema, while Quality Acceptance and EVM earned-value evidence support Sub-Activity/Task references. These are documented scope/traceability limitations for the remaining Item 2 review.


### Phase 4 Item 2 — Archived-project quality workflow protection (2026-12-05)

Extended the archived-project mutation guard across the complete Quality workflow, not only Quality Acceptance. Quality Inspection creation/results, NCR creation/transitions, Quality Action creation/transitions/verification, and Quality Acceptance now reject archived projects after the relevant project-scoped authorization checks. Test fixtures were updated and the new execution-project-state regression suite verifies each quality endpoint has the guard.

At code head cfac32cc7c9d2f08c5ad7ff168d4d1b1c557a122, all three required GitHub Actions workflows passed: Project Controls **599/599**, Project Health **203/203**, and PMO Snapshot Integrity **190/190** (**992 passed / 0 failed**).


### Phase 4 — Financial Monitoring / EVM source-provenance guard
- The EVM Actual Cost workflow can link a transaction to a Financial Monitoring item and validates the linked cost category during submission/review.
- A cross-module integrity gap was identified: after an EVM Actual Cost transaction had been submitted or approved, the referenced Financial Monitoring item's Cost_Category could still be changed, leaving the source relationship inconsistent.
- The apiSaveFinancialItem endpoint and approved Change Set cost-update adapter both reject Cost_Category changes while any non-rejected EVM Actual Cost transaction references that Financial_ID within the same project. Other financial fields remain editable through their existing permission-checked paths.
- Added regression tests in tests/evm-apps-script-api.test.js and tests/change-set-apps-script.test.js to cover both mutation routes.
- Source-level only; runtime Sheets behavior remains unverified under the user's no-live-testing constraint.


### Phase 4 — EVM archived-project state alignment
- The EVM project guard previously checked only the Is_Archived flag, while other Phase 4 mutation guards also treat Project_Status = Archived as archived state.
- EVM project authorization now rejects either archived representation, consistently blocking EVM mutations and reads against archived projects.
- Added source-level regression coverage in tests/evm-apps-script-api.test.js. Runtime validation remains excluded.


### Phase 4 — EVM cumulative source completeness fail-closed check
- The approved EV/AC period source collector previously skipped any record whose Control_Period was not present in the cumulative period map before validating its transaction date. This could silently omit a backdated or in-period approved record carrying an invalid/mismatched period key from cumulative EV or AC totals.
- The collector now validates the record date first, excludes only records dated after the selected as-of date, and rejects any on-or-before-status-date record that cannot be matched to its approved baseline control period/date range.
- Added regression tests for mismatched EV and AC control-period keys; updated the future-period fixture to use a genuinely future transaction date.
- Source-level tests only; no live EVM calculations or Sheets data were modified.


### Phase 4 — Portfolio financial exception count availability
- Portfolio controls aggregation previously returned zero projects over budget/over-committed whenever the corresponding per-project values were all null, including when financial monitoring was unavailable for every project.
- `projectsOverBudget` and `projectsOverCommitted` now remain null when no project has a known financial exception state; they return a numeric count (including a legitimate zero) when at least one project has an available state.
- Added regression tests for all-unavailable and mixed available/unavailable portfolios.


### Phase 4 — Change Set archived-project state alignment
- The Change Set preflight and lock-held project recheck previously rejected `Is_Archived` but did not reject `Project_Status = Archived`, unlike the other Phase 4 project mutation guards.
- Both the initial Change Set project guard and the in-lock revalidation now reject either archived representation; the in-lock check remains authoritative against state changes between preflight and execution.
- Added regression coverage for both guard locations.


### Phase 4 — Portfolio progress type validation
- The portfolio dashboard progress normalizer previously used JavaScript numeric coercion directly. Boolean `false`/`true` and empty arrays could therefore be interpreted as legitimate 0%/1%/0% values instead of unavailable data.
- Progress values are now accepted only from numeric values or decimal numeric strings, and must remain finite and within 0–100. Boolean, array, object, malformed string, and out-of-range values remain unavailable (`null`).
- Added regression tests for boolean, array, and object inputs; existing tests continue to cover real numeric zero and numeric strings.


### Phase 4 — Portfolio API KPI progress normalization
- A follow-up audit found that `apiGetPortfolioData` still used direct `Number(...)` coercion when calculating average progress and ahead/behind project counts, even after the dashboard display normalizer was hardened. Boolean and array values could therefore contaminate the upstream portfolio KPIs.
- The Apps Script API now uses the same strict numeric/decimal-string, finite, 0–100 validation policy before counting progress coverage or calculating KPI values. Invalid values are excluded from progress coverage rather than coerced.
- Added a regression guard to the portfolio dashboard test suite for the Apps Script endpoint's progress normalization path.


### Phase 4 — Weekly Report archived-project and input guards
- Weekly Report create/update and delete endpoints did not consistently reject a project whose archive state was represented by `Project_Status = Archived` or `Is_Archived`, leaving a mutation path open after project archival.
- Both endpoints now validate the owning project after module authorization and reject archived projects. The save endpoint also normalizes a null/undefined payload before reading `Report_ID`, avoiding an uncontrolled property-access exception on malformed requests.
- Added regression coverage for the archived-project guards on both endpoints.


### Phase 4 — PMO threshold digest financial coverage wording
- The alert-threshold digest previously described an empty Financial_Monitoring dataset as `0 row(s) unavailable` and could state that no threshold exceptions were detected, even though the financial source had no records (`financialData.status = no_records`).
- The digest now explicitly labels this state as no financial records available and treats it as incomplete source coverage when deciding whether a no-alert result can be presented as complete.
- Added regression coverage for the no-records financial coverage path.


### Phase 4 — Portfolio API strict module permission checks
- The `apiGetPortfolioData` endpoint previously used truthiness for module view permissions. A non-boolean value such as the string `"false"` could be treated as granted access and cause restricted module rows to be read and included in the portfolio response.
- Portfolio module access now requires `ctx.isAdmin === true` or an explicit `view === true` for the relevant module. The Administrator assignment-data path also requires an explicit boolean administrator flag.
- Added a source-level regression guard to ensure the portfolio API does not revert to truthy permission checks.


### Phase 4 — Executive dashboard and PMO digest authorization parity
- The executive dashboard and threshold digest used truthiness for module view permissions. A malformed non-boolean value such as the string `"false"` could therefore be treated as permission and cause restricted workload, financial, procurement, progress, or weekly-report records to be read or included in reporting.
- Both reporting endpoints now require `ctx.isAdmin === true` or an explicit `module.view === true` for each module. The unified PMO digest inherits the hardened source endpoints.
- Added source-level regression assertions covering all affected module permission checks and rejecting the previous truthy-permission pattern.
- No live Sheets data, deployment, or email dispatch was performed.


### Phase 4 — Change Set archived-target protection
- A follow-up transaction-boundary review found that the Change Set executor checked the owning project's archive state but did not independently reject an already archived target record during an update.
- The adapter now checks the target record's `Is_Archived` state before applying an allowlisted generic update. Archived records must use their controlled restore/workflow path rather than being edited indirectly through a Change Set.
- Added regression coverage proving the archived-record guard precedes the update write.
- This is source-level validation only; no live Sheets transaction or restore rehearsal was performed.


### Phase 4 — Archived-project guard verification for operational and financial records
- Follow-up review of `Security.gs` confirmed that `assertPermission_` already rejects archived projects for every non-view project-module action, including Team Workload, Procurement, and Financial Monitoring, before evaluating module permissions.
- The extra project-state helper briefly added during the audit was redundant and has been removed to avoid duplicate project reads. The endpoint-level archive policy remains enforced by the shared authorization boundary.
- Regression coverage is focused on the actual gap found: authorization now precedes caller-supplied target-record reads.


### Phase 4 — Operational record authorization-before-read ordering
- The same save-endpoint review found that Team Workload, Procurement, and Financial Monitoring save APIs looked up caller-supplied record IDs before checking the caller's create/edit permission. This could reveal whether a record ID existed or belonged to another project before authorization.
- The endpoints now determine the requested action from the presence of the supplied ID, authorize that action first, enforce the archived-project guard, and only then read and validate the target record.
- Added regression coverage for authorization-before-target-read ordering across all three endpoints.
- No live data was accessed or modified.


### Phase 4 — Additional project-record authorization-before-read checks
- Extended the authorization-order audit beyond operational and financial records. Project Controls registry, Daily Progress Log, and Weekly Report save APIs also looked up caller-supplied IDs before checking create/edit permission.
- These endpoints now derive the intended create/edit action from the supplied ID, authorize that action first, and only then read and validate the target record.
- Added regression checks for all three endpoints. The separate Gantt quick-update endpoint remains a distinct review item because its current API signature does not include Project_ID and must resolve the project from the Activity.


### Phase 4 — Interactive Gantt quick-edit authorization boundary
- The Gantt quick-edit API accepted only an Activity_ID and read the Activity before deriving its project and checking permission. That prevented authorization from being completed before the target read.
- The API now requires the active Project_ID, authorizes WBS Schedule edit access and project assignment before reading the Activity, verifies the Activity belongs to that project, and rejects archived Activity targets.
- Both PMO clients now pass their selected project ID. Regression tests cover authorization-before-read, cross-project target validation, archived target rejection, and both client call sites.


### Phase 4 — Execution hierarchy authorization-before-read ordering
- The same audit found that Sub-Activity and Task save APIs read the project and target execution row before applying the privileged WBS permission check.
- Both endpoints now authorize the requested create/edit action first, validate active project state through the shared execution guard, and only then read and validate the target Sub-Activity or Task.
- Added regression coverage for the required authorization → project-state → target-read sequence.


### Exact-head CI checkpoint — executive reporting and transaction-boundary audit
At head `011bed457062c2ad3a64848ee9f9279b0b491546`, all three required workflows passed:
- Project Controls: **618 passed / 0 failed** — [run #47577786826](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47577786826)
- Project Health: **210 passed / 0 failed** — [run #47577786678](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47577786678)
- PMO Snapshot Integrity: **190 passed / 0 failed** — [run #47577786621](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47577786621)
- Total: **1,018 passed / 0 failed**.

These are source-level Node/mock/static checks only. They do not constitute deployed Apps Script runtime, browser acceptance, or disposable-spreadsheet migration/restore rehearsal.


### Phase 4 — Change Set uncertain commit-journal boundary
- The rollback review identified a dangerous ambiguity: if all Change Set operations and the audit entry succeeded but the final `Committed` journal write threw after a possible partial persist, the general catch path would roll back the data. A partially persisted `Committed` status could then incorrectly replay as success after the data had been rolled back.
- The executor now distinguishes failure of the final commit-journal write from failures during the operation sequence. Once all operations and the audit entry have succeeded, an uncertain final journal write does **not** trigger automatic rollback. The error explicitly requires Administrator reconciliation; a persisted `Committed` state replays as committed, while a remaining `Prepared` state blocks automatic retry.
- Added runtime-mocked regression coverage for both outcomes: the journal write throws before persistence and after a simulated partial persistence.
- Earlier operation failures continue through reverse-order compensation and retain the existing `Rolled_Back` / `Rollback_Failed` handling.


### Phase 4 Item 2 — Activity write included in compensation boundary
- A further transaction audit found that the Activity create/update write occurred before the dependency/progress compensation `try` block. A Sheets write that partially persisted and then threw could therefore leave the Activity row changed without invoking dependency restoration or project-progress reconciliation.
- Moved the Activity write into the existing compensation boundary. On update failures, the before-image is restored; on create failures, the generated ID is recovered from the record object (the insert helper assigns it before the Sheets write) and any partially persisted row is removed. Existing best-effort compensation continues across dependency rows and project progress even when one rollback action fails.
- Added a source-level regression test requiring the Activity write, dependency synchronization, and progress recalculation to share the same compensation boundary. This does not replace live Sheets failure-injection testing.

- Follow-up within the same Activity transaction: audit-write failure compensation previously restored the entire dependency collection inside one rollback callback, so one failing row restore could skip later rows. The audit-failure path now attempts deletion of the newly created dependency and restoration of each prior dependency independently, recording all failures. Added a regression assertion for per-row best-effort compensation.


### Phase 4 Item 2 — Execution dependency partial-write compensation
- The execution-hierarchy dependency editor recorded a dependency before-image only after the Sheets update helper returned. If a multi-column update partially persisted and then threw, the failing dependency itself was absent from the rollback list.
- The editor now registers each managed dependency's original row before attempting its update. Newly created dependency IDs are also recovered from the mutable record object if the insert helper assigns the ID and then throws during persistence. Compensation therefore includes the operation that failed mid-write, not only earlier completed operations.
- Added a mocked partial-write regression that mutates a dependency row and throws before the update helper returns, then verifies the original row is restored. Live Sheets failure-injection remains unperformed.


### Phase 4 Item 7 — Fresh schema header-gap classification
- Reconciled the manifest's 19 legacy/partial header definitions against the fresh-database architecture policy. Eighteen tables remain genuine required fresh-initialization header blockers; the nineteenth (`Sub_WBS`) is a retired, optional compatibility/archive tab and is explicitly not required or populated in a fresh database.
- The manifest now records `freshInitializationRequired: false` for `SUB_WBS`, enumerates the 18 unresolved required header tables, and distinguishes required gaps from optional compatibility metadata. The fresh-database specification now lists the exact 18 table names requiring approved Phase 1/2 ordered-header evidence.
- This is a classification correction, not recovery of the missing ordered headers. The manifest remains `DRAFT_INCOMPLETE` and is not authorized for fresh initialization. No header order was inferred or fabricated.


### Phase 4 Item 3 — Portfolio global-viewer flag strictness
- The executive dashboard and threshold digest already required `ctx.isGlobalViewer === true`, but the portfolio API still used a truthy check when deciding whether a caller could see every project. Aligned the portfolio API with the strict boolean scope contract so malformed truthy values cannot widen project visibility.
- Added a regression assertion that rejects the prior truthy project-scope check. This is a source-level authorization consistency check; real identity and role behavior remain outside the current validation boundary.


### Phase 4 Item 2 — Change Set unknown journal-state fail-closed handling
- The Change Set executor explicitly blocked `Prepared` and `Rollback_Failed` journals and replayed `Committed` journals, but any other prior status could fall through and be overwritten by a new `Prepared` attempt. That was unsafe for blank, unknown, or partially written journal states.
- The executor now blocks all unrecognized prior states and permits a retry from `Rolled_Back` only when the journal contains a non-empty original failure message and a parseable empty `Rollback_Errors_JSON` array. Malformed or incomplete rollback evidence requires Administrator reconciliation.
- Added regression cases for unknown/in-progress statuses and incomplete or non-empty rollback evidence. No journal records were changed; this is source-level recovery hardening.


### Phase 4 continuation — 2026-12-06 transaction, reference and reconciliation follow-up
- Archived-project read-only guards now cover Team Workload, Procurement, Financial Monitoring, generic Project Control Registry mutations, and dedicated WBS deletion. The shared Project Controls Registry save API validates supplied WBS references for Milestones, Deliverables, Permits, Risks, Issues, Repository Links, and Approvals; WBS archive/delete preflights now protect those references.
- User creation compensates a partially persisted profile even when generated-ID insertion throws before returning. Bulk row updates now invalidate the affected table cache.
- Change Set reconciliation reuses an exact prior decision audit after uncertain journal writes, rejects missing/conflicting audit evidence, and verifies all intended journal fields before reporting success. Partial journal state remains blocked for controlled Administrator review.
- Exact tested source head `61ca93a948c166f6c410447bd867e5fc0251b375`: Project Controls **658**, Project Health **222**, PMO Snapshot Integrity **193**; **1,073 passed / 0 failed**. Runs: [#3495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192325), [#2523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192313), [#4169](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192322).
- Remaining source review includes specialized Governance transition policy, EVM lifecycle and remaining import/reset/rollback paths, and the final reporting consistency pass. Phase 5 still has 18 required ordered legacy-header gaps; no schema headers are to be guessed.
- PR #108 remains open/draft/unmerged. No live database, production deployment, or paid service was used; deployed runtime, identity, browser, and disposable-sheet checks remain excluded/unverified.


### Phase 4 continuation — reset/import idempotency safety — 2026-12-06
- Prevented stale completed API responses from replaying after Start Fresh or database import. Completed ledger rows are changed to `RESET_INVALIDATED`; their stored response is cleared. `IN_PROGRESS` and `INDETERMINATE` rows remain blocked and are preserved.
- Database import now excludes the source spreadsheet's API_Request_Ledger and preserves the target instance's request history. The target ledger is snapshotted, completed responses are invalidated after import, and the snapshot is restored if import rollback is required.
- Exact test head `d28b9461ecbc245e9decc9fa08db46a459e86fcb`: Project Controls **662**, Project Health **224**, PMO Snapshot Integrity **193**; **1,079 passed / 0 failed**. Runs [#3523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795590), [#2548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795561), [#4197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795559).
- No reset/import execution, live Sheets changes, deployment, or paid service was performed. Phase 4 source review remains open; the 18 authoritative schema header gaps remain a Phase 5 blocker.


## 2026-12-08 — Phase 4 source-level release-gate reconciliation

This dated addendum supersedes earlier Phase 4 roadmap notes that described the durable-idempotency client wiring and test coverage as still pending. It does not waive runtime acceptance or change the approved five-phase sequence.

### Durable idempotency — source-level status

- The explicit server allowlist contains 60 eligible mutation endpoints. Read-only and authentication endpoints remain excluded.
- Both PMO clients (index.html and Presentation.html) supply stable per-intent keys for their eligible mutation call sites. The dedicated idempotency regression suite includes a guard that verifies this client wiring.
- The dedicated suite contains 34 tests covering same-key replay, payload conflict, unresolved-state blocking, ScriptLock use and timeout, actor/project/endpoint scope, ledger uniqueness, reservation failure, completion-write failure, oversize responses, bounded cleanup, reset/import invalidation, and preservation of unresolved rows.
- The documented 90-day retention policy and bounded cleanup are covered by source-level tests. Expired INDETERMINATE rows are not automatically deleted or replayed.
- The operator reconciliation procedure is manual by design in this release: there is no automated endpoint to resolve or rewrite INDETERMINATE ledger rows. Do not add one without a separate authorization and transaction design review.

### Exact validation boundary

- Latest application/test source head: ae2de743a6f4320b7074fab0fad1d01cb6e0f4c0.
- Project Controls: 738/738; Project Health: 237/237; PMO Snapshot Insert Integrity: 221/221 — **1,196 passed / 0 failed**.
- The current PR #108 head is 3ef1402d4006e3c58bc3d935bcdbcab8020c51ec. The three commits after the tested application/test head modify only the Phase 4 audit log, transaction regression matrix, and source release-gate review. All three GitHub Actions workflows also completed successfully on the current PR head.
- This is Node/VM/mock/static validation. Actual concurrent duplicate submissions, ScriptLock contention and interruption behavior in deployed Apps Script/Google Sheets, browser behavior, and live data rollback remain unverified. The existing runbook's manual reconciliation rules remain in force.

### Branch reconciliation note

- main contains two commits after the Phase 4 branch's merge base: 806b5275f2126d2fa35c3e4f63c74137e885d778 added tests/governance-project-state.test.js, and 2f88c33ef67aa072f6f1c430d23a4840e3a595b0 removed that file from the default branch.
- Phase 4 retains the Governance regression test as part of its source-level coverage. Preserve this test when reconciling the branch; do not blindly apply the default-branch deletion over the Phase 4 test suite.
- PR #108 remains Draft/Open/Unmerged. Continue the approved Phase 4 audit and branch reconciliation before merge. Do not deploy, migrate, or modify production data as part of this source-only work.



## 2026-12-08 — Phase 4 carry-forward security fixes and regression evidence

- Holistic branch reconciliation found PR #5's formula-injection mitigation had not reached main or Phase 4. It is now implemented on the Phase 4 branch: imported text beginning with =, +, -, or @ after optional whitespace is prefixed as literal text before the import plan is stored. Numeric, Boolean, date, null, and ordinary text values remain unchanged.
- The current client-deck generator already prevents same-second ID collisions by checking existing IDs and allocating a suffix under the deck ScriptLock before the provided-ID insert. A regression now protects this implementation; PR #26's UUID approach is superseded by this lock-based strategy.
- Added the public client-deck regression file to the Project Controls workflow and added import sanitizer tests to the existing database reset/import suite.
- Exact PR #108 tested head: b6af923689bf17726e212c14935676d2a16648a6. Project Controls 750/750; Project Health 237/237; PMO Snapshot Insert Integrity 222/222; **1,209 passed / 0 failed**. Runs: [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910334), [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910776), [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910378).
- This remains source-level validation only. Live Google Sheets formula interpretation, actual import rollback, deployed Apps Script concurrency, and browser acceptance remain unverified. PR #108 remains Draft/Open/Unmerged.



## 2026-12-08 — reporting/export identity reconciliation

- Extended the existing visible-row identity safeguards to the remaining reviewed Procurement/Financial project-module report exports and Procurement/Financial CSV exports. The portfolio project CSV now also rejects duplicate visible Project_ID values before serialization.
- All checks run after permission and project visibility filtering, so hidden project rows are not used to disclose cross-project identities.
- Exact tested source/test head: 07a485511df827de6f445400d338aa6432cedb28. Project Controls 754/754; Project Health 237/237; PMO Snapshot Insert Integrity 222/222 — **1,213 passed / 0 failed**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058168) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058180) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058434).
- This closes the reviewed source-level export identity gap. Live Sheets corruption scenarios, deployed Apps Script, browser, and migration/restore acceptance remain unverified.


## 2026-12-08 — Phase 4 Administrator account lifecycle rollback audit

The remaining Administrator account lifecycle rollback review was continued on PR #108.

- User-profile update rollback now uses unique identity and exact after-image verification before restoring the before-image.
- User create/update project-assignment rollback validates persisted after-images and non-transaction fields, verifies created IDs globally, and only deletes/restores rows that still match the transaction's expected state.
- User activation/deactivation restores only the transaction-owned status fields after comparing the current profile against the before-image and expected write values.
- User creation verifies the created profile before deletion and recovers a persist-then-throw generated-ID append only when the row matches the exact insert payload.
- Password credential creation exposes its generated insert image to the outer transaction; cleanup deletes only the exact credential created by that operation and confirms it is absent afterward.
- Exact tested source/test head: `e1d713ef8ba8ae9f381e053261237bfce75740de`. Project Controls **776/776**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,253 passed / 0 failed**.
- These remain Node/VM/mock/static tests. Live Apps Script/Sheets rollback and real manual-edit concurrency are unverified.

**Next Phase 4 work:** finish the final source-level endpoint/cache/release-gate reconciliation, refresh the handover documentation, and generate the Phase 4 source handover archive. Do not begin Phase 5 implementation until those Phase 4 artifacts are ready. The 18 authoritative legacy-header gaps remain documented as a Phase 5 fresh-database evidence dependency, not a reason to guess schema headers.


## 2026-12-08 — Phase 4 source-level handover checkpoint

The pending Phase 4 source-level audit/remediation and handover deliverables carried by PR #108 have been assembled:

- Cross-module audit log, transaction regression matrix, and source release-gate review consolidated.
- Administrator account lifecycle rollback review completed at source level, including profile, assignment, status, and credential creation compensation.
- Handover index added at `docs/modernization/PHASE4_HANDOVER_INDEX.md`.
- Reproducible source handover workflow added at `.github/workflows/build-phase4-handover.yml`; GitHub Actions package build [#48085264877](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48085264877) succeeded.
- Exact application/test head `e1d713ef8ba8ae9f381e053261237bfce75740de` passed **1,253/1,253** source-level tests across the three existing workflows.

**Boundary:** live Apps Script/Sheets, real identity, browser, deployment, migration, and restore acceptance remain unverified. PR #108 remains Draft/Open/Unmerged; no production data was changed. Phase 5 implementation has not started. The 18 authoritative legacy-header definitions remain a separate Phase 5 fresh-database evidence dependency.


## 2026-12-09 — source-schema approval and guarded first-Administrator bootstrap

- Corrected canonical manifest structure so the 47 required fresh-initialization tables are separate from the optional retired `Sub_WBS` compatibility tab. The runtime projection already used this split; canonical JSON and runtime are now aligned.
- Source/header validation covers all 45 `DB_CONFIG.TABS` entries, three auxiliary tables, 47 required ordered header arrays, all 18 formerly unresolved source-contract tables, and every declared `Database.gs` migration header list.
- Approved the source-derived schema as `SOURCE_SCHEMA_APPROVED` / `authoritativeForFreshInitialization=true`. This approval is limited to guarded creation of a separate fresh spreadsheet. `liveDatabaseMutationAuthorized=false`; it does not authorize binding, repointing, migrating, or changing an existing/production database.
- Added `FreshDatabaseAdminBootstrap.gs`: owner-only editor entry point, explicit fresh spreadsheet ID, Drive-owner and fresh-name verification, exact identity/audit/auth header checks, empty Users/auth/audit stores, seeded role-permission matrix validation, initial active Administrator rows, readback, audit evidence, allowlist merge, one-time property cleanup, and exact-after-image rollback.
- Added six bootstrap regression cases covering non-authoritative manifest rejection, owner identity, successful bootstrap, partial allowlist-write compensation, wrong target rejection, and property-cleanup rollback. Corrected an email-regex escaping defect discovered by the first CI run; the subsequent PR run passed.
- Exact tested source/test head: `8423c70f973e18be85a8650ab856c6edc8c7894f`.
- Project Controls: **816 passed / 0 failed** — [run #48298389798](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389798).
- Project Health: **243 passed / 0 failed** — [run #48298389821](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389821).
- PMO Snapshot Insert Integrity: **237 passed / 0 failed** — [run #48298390291](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298390291).
- **Total: 1,296 passed / 0 failed.** Phase 4 source handover package succeeded — [run #48298389770](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389770).
- Follow-up documentation commits record the source-schema approval and deployment boundaries. No Apps Script source was synchronized to Google; no spreadsheet was created, modified, or repointed; no WebApp deployment or live runtime acceptance was performed.

**Next gate:** validate the approved initializer and bootstrap in an isolated TEST Apps Script/Google Sheet, then prove the WebApp's execution identity and explicit database binding before publishing a TEST WebApp version. Production remains untouched.


## 2026-12-09 follow-up — approved source schema and first Administrator bootstrap

This supersedes earlier PR-body statements that 18 required legacy headers remain unresolved or that the schema must remain non-authoritative pending historical workbook recovery.

- The owner confirmed that Apps Script source and persisted-data contracts are authoritative, and Google Sheets must adapt. The canonical manifest now has **47 required ordered-header tables** plus one optional retired `Sub_WBS` compatibility tab. All 18 formerly unresolved table contracts have source-derived definitions; there are zero required header gaps.
- Canonical JSON and `DatabaseSchemaManifest.gs` now share version `2026-12-09-source-first-2` and exact table/optional/seed-policy parity. Automated tests verify all 45 DB_CONFIG entries, 3 auxiliary tables, all 18 source contracts, and every declared migration header list.
- Manifest status is `SOURCE_SCHEMA_APPROVED`, `authoritativeForFreshInitialization=true`; `liveDatabaseMutationAuthorized=false`. Approval permits only guarded creation of a separate fresh spreadsheet. It does not authorize binding, repointing, migration, or changes to an existing/production database.
- Added `FreshDatabaseAdminBootstrap.gs`, a manual owner-only editor operation that targets an explicit guarded fresh-database ID, verifies ownership and empty authentication stores, creates/readbacks initial Administrator rows, audits the operation, updates the trusted email allowlist, and compensates exact partial writes. It does not create password credentials or change the database binding.
- Six dedicated bootstrap tests pass, including owner checks, manifest fail-closed behavior, successful creation, partial allowlist rollback, wrong-target rejection, and one-time property cleanup rollback. An initial email-regex escaping failure was corrected before the latest passing run.
- Latest tested PR source/test head: `53671a871abaa982d9b57c7bbfc87a1adaf6475c`. Project Controls **816/816** — [PR run #48298867012](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298867012); PMO Snapshot Integrity **237/237** — [PR run #48298868491](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298868491). Project Health **247/247** passed on the immediately preceding source head `8423c70f973e18be85a8650ab856c6edc8c7894f`; no Health source or test files changed afterward. The latest handover package succeeded — [run #48298860269](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298860269).
- No Apps Script source synchronization, Google Sheets creation/modification, WebApp deployment, database binding change, production mutation, or paid service occurred. TEST runtime identity and browser acceptance remain outstanding.

**Next gate:** run the approved fresh initializer and first-Administrator bootstrap only in an isolated TEST project/spreadsheet, then verify owner-executed WebApp database binding and deploy a TEST WebApp version. Production remains untouched.


## 2026-12-10 — user deactivation and assignment consistency

- Corrected `apiToggleUserStatus()` so deactivation updates the user profile and every related active or internally inconsistent `Project_Assignments` row under the same script lock. Assignment status is set to `Inactive`, `Is_Active` to `FALSE`, and `Last_Updated` to the transaction timestamp.
- Added exact, case-sensitive header preflight for the source-defined `Users.Is_Active` and `Project_Assignments` fields. A mismatch such as `Is_active` now fails clearly before mutation instead of being silently ignored by the generic update helper.
- Added fresh read-back verification for the Users row and each changed assignment. Transaction compensation restores only the fields owned by this operation and refuses to overwrite unrelated concurrent changes.
- Reactivation restores the user account only; historical project assignments remain inactive and require explicit reassignment. This avoids reviving assignments that may have been intentionally revoked.
- The Users administration table now has regression coverage requiring visible `Active` and `Inactive` badge text.
- Exact tested source/test head: `4a503d7eb550e198d9c61e5fa032c432eff837a5`.
- Project Controls: **850 passed / 0 failed** — [PR run #5058](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129595).
- Project Health: **243 passed / 0 failed** — [PR run #3629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129439).
- PMO Snapshot Insert Integrity: **239 passed / 0 failed** — [PR run #5643](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129529).
- **Total: 1,332 passed / 0 failed.** Phase 4 handover package build succeeded — [PR run #691](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129458).
- These are source-level Node/VM/mock/static checks, not deployed Apps Script or live Google Sheets acceptance. No TEST source sync, Script Property change, database initialization/binding, WebApp deployment, production mutation, or paid service occurred.


## 2026-12-10 — canonical project-assignment access and lifecycle separation

This checkpoint supersedes the earlier blanket statement that every related assignment's `Assignment_Status` is set to `Inactive` during user deactivation.

- Added the canonical `isProjectAssignmentActive_()` policy across project-assignment reads and synchronization paths: access requires an `Active` lifecycle state and an enabled `Is_Active` flag. Blank lifecycle status remains compatible only for legacy rows; terminal and unknown states fail closed.
- User deactivation disables operational `Is_Active` flags on active or inconsistent related assignments. It transitions `Assignment_Status` to `Inactive` only when the prior state is `Active` or blank. `Completed`, `Revoked`, `Removed`, and unknown lifecycle values are preserved rather than rewritten.
- The transaction verifies each row against its own intended after-image and compensates only transaction-owned fields. Checkbox values are compared semantically, while rollback restores the exact original stored value and preserves unrelated changes.
- User reactivation still does not revive historical project assignments; explicit reassignment is required.
- Exact tested source/test head: `0d773b663fb88c54d870ae4c4bbfa5641c539d46`.
- Project Controls: **854/854 passed** — [run #48485078663](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078663).
- Project Health: **247/247 passed** — [run #48485078746](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078746).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48485078719](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078719).
- **Total: 1,336 passed / 0 failed.** Handover package build succeeded — [run #48485078681](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078681); artifact SHA-256: `9c9c4cd5ce4b10356756f950dc806709511de5b9f6a3b8855baffcd8869aa1c4`.
- These remain source-level Node/VM/mock/static checks. No TEST source synchronization, database mutation, TEST WebApp deployment, LIVE change, production mutation, merge, or paid service occurred.


## 2026-12-10 — preserve assignment lifecycle history during user profile edits

- Corrected `apiUpdateUser()` so email/role synchronization updates only assignments that satisfy the canonical operational-access policy `isProjectAssignmentActive_()`.
- Completed, revoked, removed, and unknown lifecycle rows are no longer rewritten when a user profile changes. Active and legacy-blank active rows remain synchronized; requested project changes continue through `syncUserProjectAssignments_()`, which creates a new active assignment rather than reviving a terminal row.
- Added a regression test that checks the operational-assignment guard and confirms historical lifecycle states are excluded from profile synchronization.
- Exact tested source/test head: `916e6c6c3edcfd756cae2c770745cde19c93c47c`.
- Project Controls: **855/855 passed** — [run #48487013403](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013403).
- Project Health: **247/247 passed** — [run #48487013352](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013352).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487013386](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013386).
- **Total: 1,337 passed / 0 failed.** Handover package build succeeded — [run #48487013359](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013359); artifact SHA-256: `c1fb44b9ab409f68e5fb857f3efe0e4a5fa23927393821e04594defb9e34bac4`.
- These remain source-level Node/VM/mock/static validations. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — unified assignment authorization and protected deletion history

- Extended the canonical `isProjectAssignmentActive_()` rule into `Security.gs` authentication-context construction. User administration, project-assignment synchronization, and authenticated project scope now share one fail-closed rule: only Active (or legacy-blank) lifecycle state with an enabled `Is_Active` flag grants project scope. Unknown lifecycle values no longer become active merely because they are not on a denylist.
- Hard deletion now refuses accounts with any Project_Assignments history. The account must be deactivated instead, preserving assignment lifecycle records and their attribution. Existing governed-work and pending-approval deletion guards remain in force. The UI confirmation text now explains this boundary.
- Regression coverage includes the canonical authentication-scope policy and the hard-delete assignment-history guard.
- Exact tested source/test head: `5c96f767dd4de38ac6e9e4b5ed0ec1b7ad654aac`.
- Project Controls: **857/857 passed** — [run #48487713158](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713158).
- Project Health: **247/247 passed** — [run #48487713044](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713044).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487713047](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713047).
- **Total: 1,339 passed / 0 failed.** Handover package build succeeded — [run #48487713052](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713052); artifact SHA-256: `16c0dbfc94645381dca799549fe1fc0f9077dba66c8509cdbea2162fd14bff67`.
- These are source-level Node/VM/mock/static validations only. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — credential and session persistence verification

- Password credential creation now invalidates the credential-table cache and verifies the exact inserted `Credential_ID`, username, user link, active flag, password salt/hash, and metadata before the user-creation transaction can commit. Username uniqueness remains enforced inside the atomic generated-ID insertion callback.
- Administrator password reset now verifies the persisted credential after-image (all original fields plus the reset patch) before revoking sessions or writing the success audit event. Mismatches enter the existing compensation path; no password material is included in error text.
- Shared `revokeUserAuthSessions_()` now re-reads each targeted session under the mutation lock and verifies the exact `Revoked_At` transaction timestamp and unchanged session identity fields. A mismatch enters the same rollback path, so user deactivation, role/email changes, and password resets cannot report success on an unverified session revocation.
- Regression tests cover credential insert read-back, reset after-image verification, and session revocation after-image verification.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48488468314](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468314).
- Project Health: **247/247 passed** — [run #48488386275](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488386275).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48488476223](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488476223).
- **Total: 1,342 passed / 0 failed.** Handover package build succeeded — [run #48488468310](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468310); artifact SHA-256: `309c653815dcb6ab70828dc8f58e21611f10e97a332eb69d2f9218954e2dde7c`.
- All validations remain source-level Node/VM/mock/static checks. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared save/audit persisted after-image verification

- `saveRecordAndAuditUnderLock_()` now re-reads the created or updated business record while the transaction lock is held and verifies the persisted identity and every field in the intended write image before appending the success audit event.
- A missing, ambiguous, or mismatched after-image fails the transaction before the audit append. Existing compare-before-restore compensation runs; if the row no longer matches the transaction-owned after-image, the helper refuses speculative deletion/restoration and surfaces incomplete compensation for Administrator review.
- Checkbox-like fields are compared semantically, and Date values in `findRecordRowById_()` are formatted using the spreadsheet timezone so persisted read-back comparisons do not depend on the Apps Script project timezone.
- Added regression coverage for successful create read-back and for refusing to overwrite a mismatched created row.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48489514872](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514872).
- Project Health: **247/247 passed** — [run #48489514849](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514849).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48489514888](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514888).
- **Total: 1,342 passed / 0 failed.** Handover package succeeded — [run #48489514884](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514884); artifact SHA-256: `628b02e9478e6b500003f662d7f90c85ad4d4035ba2508a2593a7aa3631357d8`.
- These remain source-level Node/VM/mock/static validations only. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared delete after-image and compare-before-restore protection

- `deleteRecordWithAuditRollbackUnderLock_()` now verifies that the target row is absent after deletion and before writing the success audit. A no-op or incomplete delete can no longer be reported as successful.
- On rollback, an existing same-ID row is treated as already restored only when every captured field matches the before-image. A same-ID replacement with different content is preserved and reported for Administrator reconciliation rather than overwritten.
- If the target is absent, the helper restores the captured row and verifies the restored after-image. Checkbox-like fields are compared semantically and Date values use the spreadsheet timezone.
- Added regression tests for a delete operation that leaves the row in place and for a same-ID replacement that must not be overwritten during compensation.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48489819408](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819408).
- Project Health: **247/247 passed** — [run #48489819528](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819528).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48489819550](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819550).
- **Total: 1,342 passed / 0 failed.** Handover package succeeded — [run #48489810487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489810487); artifact SHA-256: `aaaad1630f8e020636e8968c2c919078074f011c8f0b6f081f6c4b031ca05c51`.
- These remain source-level Node/VM/mock/static validations only. No TEST synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — EVM create/update after-image and safe compensation

- EVM create persistence now re-reads the generated-ID row and verifies every intended field before audit append. On failure, it deletes only when the current row still matches the exact transaction insert image; a same-ID replacement or changed row is preserved for Administrator reconciliation.
- EVM update persistence now verifies every patched field before audit append. Its compensation compares each transaction-owned field against before/after images, restores only fields still matching the transaction after-image, and verifies the restored before-image. Unrelated edits remain preserved.
- Added regression coverage for EVM create after-image mismatch, safe refusal to delete a changed same-ID row, and EVM update after-image mismatch before audit.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48490253971](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490253971).
- Project Health: **247/247 passed** — [run #48490254051](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490254051).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48490253946](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490253946).
- **Total: 1,344 passed / 0 failed.** Handover package succeeded — [run #48490254024](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490254024); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — Change Set domain write and rollback read-back

- The Apps Script Change Set adapter now verifies persisted create and update after-images before returning success to the coordinator. A no-op, missing, ambiguous, or mismatched row fails the operation before the commit journal can advance.
- Immediate create compensation deletes only a partial row that matches the intended create image and verifies that the row is absent afterward.
- Change Set delete compensation now verifies the restored before-image. The shared rollback restore path verifies the restored snapshot after update or insert, preserving the existing same-ID replacement protection.
- Added regression coverage for create/update after-image checks and restored before-image verification. Existing delete read-back and same-ID replacement tests were retained.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48490683011](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490683011).
- Project Health: **247/247 passed** — [run #48490682967](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490682967).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48490682944](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490682944).
- **Total: 1,354 passed / 0 failed.** Handover package succeeded — [run #48490683060](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490683060); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — durable idempotency reservation and completion verification

- `dispatchIdempotentMutationV2_()` now re-reads and verifies the full `IN_PROGRESS` ledger reservation before dispatching the business mutation. A missing, ambiguous, or mismatched reservation stops before business execution.
- The `COMPLETED` state and serialized replay response are re-read and verified before the gateway returns success. A completion call that throws after persisting the exact expected after-image is treated as durable success.
- A no-op or mismatched completion write is converted to a verified `INDETERMINATE` state, clearing any unsafe replay response. The recovery path only changes a ledger row whose immutable request identity still matches the reservation; it refuses speculative repair if the row identity/status has changed.
- Regression coverage includes no-op reservation, no-op completion, completion persisted-then-thrown, and corrupted completed-response after-image.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48491240081](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240081).
- Project Health: **247/247 passed** — [run #48491240000](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240000).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48491240197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240197).
- **Total: 1,354 passed / 0 failed.** Handover package succeeded — [run #48491239897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491239897); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — assignment lifecycle integrity and WBS regression gate

- `syncUserProjectAssignments_()` now fails closed before any assignment write if a user's active `Project_Assignments` history contains multiple active rows for the same project, or an active row has a missing project/assignment identity. It also blocks duplicate active `Assignment_ID` values. The helper no longer silently chooses one row while leaving another active.
- This preserves the lifecycle model: `Users.Is_Active` controls the user's overall account, while `Project_Assignments.Assignment_Status` and `Project_Assignments.Is_Active` govern project-specific access and retain inactive history. Reactivating a user does not silently revive prior project assignments; explicit reassignment is required.
- Added regression coverage proving duplicate active assignment preflight runs before writes.
- Updated an outdated WBS rollback test assertion to match the existing complete before-image comparison, rather than an obsolete literal field comparison.
- Exact tested source/test head: `28fd6ce9b6a173a3253e42c3187d0d7daec02951`.
- Project Controls: **873/873 passed** — [run #48495124820](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124820).
- Project Health: **247/247 passed** — [run #48495124889](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124889).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48495124903](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124903).
- **Total: 1,359 passed / 0 failed.** Handover package build succeeded — [run #48495124927](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124927); artifact SHA-256: `8f41db3f2c49a965aed0b1ff64ef5d12a5fd113900fe88e3c1c84862712f84d2`.
- Validation is source-level Node/VM/mock/static CI only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — Progress Log save/review after-image verification and compensation

- Added `progressPersistedFieldsMatch_()` to verify persisted Progress Log and linked Activity fields while normalizing spreadsheet checkbox, numeric and Date read-back representations.
- Progress Log create and update now verify their intended field after-images before appending success audit entries. Schedule-linked Activity progress is verified before project progress roll-up.
- Progress Log review now verifies the persisted decision and linked Activity patch before continuing. On failure it restores only fields still matching the transaction-owned after-image, preserves unrelated concurrent edits, removes only audit rows created by the failed attempt, and recalculates hierarchy progress after Activity restoration.
- Added regression coverage for review/save after-image verification, compare-before-restore behavior, and checkbox/numeric/date normalization. Updated the older review-compensation test to assert safe compare-before-restore behavior instead of the removed unconditional overwrite.
- Exact tested source/test head: `16350148b2a9ea57273fb837238bb5a0ff54d31a`.
- Project Controls: **876/876 passed** — [run #48496023723](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023723).
- Project Health: **247/247 passed** — [run #48496023761](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023761).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48496023851](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023851).
- **Total: 1,362 passed / 0 failed.** Handover package build succeeded — [run #48496023771](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023771); artifact SHA-256: `dcd7f0508b769791140b80f3c9c704be5a42e3b81876073701bb834d14499d23`.
- These are source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared save compensation read-back verification

- The shared `saveRecordAndAuditUnderLock_()` compensation path now verifies the restored update before-image after applying a rollback patch. A helper that returns without persisting the restoration is reported as incomplete rollback.
- For failed creates, the helper now invalidates the table cache and verifies that the generated-ID row is durably absent after compensating deletion. A no-op or partial delete can no longer be treated as successful compensation.
- Added regression tests for a non-persisting update restoration and a no-op create compensation delete.
- Exact tested source/test head: `618bd340edb14f0fb1ad35ff5e719767236b055d`.
- Project Controls: **876/876 passed** — [run #48496345778](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345778).
- Project Health: **247/247 passed** — [run #48496345363](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345363).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48496345360](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345360).
- **Total: 1,362 passed / 0 failed.** Handover package build succeeded — [run #48496345505](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345505); artifact SHA-256: `291f7455e4b8dbb15250401e1b888ccebd754db2a2f6b97a8a99b9610312b499`.
- Validation remains source-level Node/VM/mock/static CI only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 Phase 4 hierarchy milestone

Adopt **Project → Module → Activity → Task → Sub-Task** as the strict execution hierarchy. Preserve stable internal table and ID identifiers where safe (`Main_WBS`, `Sub_Activities`, `Tasks`) while updating user-facing labels and enforcing immediate-parent rules. The only permitted chain is Module → Activity → Task → Sub-Task. Task and Sub-Task levels are optional; Activity and Task may remain executable leaves. The canonical database manifest, fresh-database generator, and read-only schema audit must carry the same hierarchy contract. The user will synchronize source files to a TEST Apps Script project and manually run Apps Script editor/database commands only after the branch is declared ready. No live spreadsheet mutation, deployment, or merge is authorized by this milestone.
