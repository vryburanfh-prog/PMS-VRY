# Phase 3 — Apps Script API and Module Integration Inventory

**Baseline inspected:** `main` at `d1e2c704e7e906d88d9a3a4c29635e2243edc2ca`  
**Inventory type:** Static source inventory of Apps Script RPC functions across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`, the private API allowlist, security/dispatch entry points in `Security.gs`, and endpoint-level authorization patterns.  
**Status:** Endpoint names and allowlist coverage are cross-checked on the Phase 3 branch. The opt-in V2 gateway has top-level argument count/type schemas for 105 endpoints, including password login, Google credential login and logout. Both the main `index.html` client and `Presentation.html` dashboard route every browser RPC through V2; together they reference 93 distinct API endpoints, with 53 used by Presentation and all 53 overlapping the main client set. Regression tests check schema coverage and call-site arity for both. No direct browser call to legacy `apiDispatch` remains; the server-side dispatcher is retained as V2's compatibility execution layer. This is still a static source audit: the approved change-set endpoint validates its nested contract after project authorization, and V2 validates targeted nested field schemas for Sub-Activity, Task, execution dependencies, EVM Earned Value Evidence, EVM Actual Cost, Quality Acceptance, Change Requests, Approval Stages, Team Workload, Procurement, Financial Monitoring, Unified Actions, Quality Inspection, Quality NCR, and Quality corrective actions, EVM cost-baseline creation, EVM period-control submission, and EVM period calculation, meeting creation, Daily Progress Log submission, and Weekly Report submission, and document revision creation, with regression coverage. These targeted schemas do not constitute complete endpoint-family coverage; response schemas, delegated call graphs, deployed runtime authorization, complete foreign-key families, and all transaction/rollback paths are not fully verified. The complete function signatures and parameter names are tracked in [PHASE3_API_SIGNATURES.md](PHASE3_API_SIGNATURES.md) and its machine-readable [JSON manifest](PHASE3_API_SIGNATURES.json).

## 1. API surface and security boundary

The current Phase 3 branch contains **103 application `api*` declarations across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`**: 102 private dashboard RPC methods plus the intentionally public tokenized client-deck reader. The private allowlist contains 103 names, including `apiLoginWithGoogleCredential` from `Security.gs`, the 10 EVM operations, and the approved change-set transaction endpoint; password login and logout remain explicit dispatcher exceptions. The V2 schema registry separately includes all three authentication endpoints (`apiLoginWithGoogleCredential`, `apiLoginWithPassword`, and `apiLogout`) so their browser calls receive the same top-level contract validation. The signature manifest also records five security/dispatch declarations, for 108 declarations total. `tests/api-auth-coverage.test.js` verifies private API/allowlist synchronization and authentication-wrapper coverage.

Important distinctions:

- These are primarily Google Apps Script client/server RPC functions, not a separately deployed public REST service.
- Authentication wrapping is not a substitute for module-level authorization. Each endpoint or delegated helper must still enforce project assignment, module/action permission, privileged role, or administrator access.
- `apiGetPublishedClientDeckByToken` is an intentional public tokenized exception; it must remain narrowly scoped to published client-deck content and validate its token/status.
- `apiGetPortfolioControlsSummary` delegates to the permission-aware portfolio data path; it does not introduce a separate public permission bypass.
- Project/module permissions and response shapes vary across legacy and newer endpoints. The common V2 contract is additive and backwards-compatible; legacy response migration remains staged and incomplete.

## 2. Endpoint inventory by domain

### Identity, bootstrap, and administration
- `apiGetSessionContext`
- `apiGetBootstrapData`
- `apiCreateUser`
- `apiUpdateUser`
- `apiAdminResetPassword`
- `apiAdminDeleteUser`
- `apiToggleUserStatus`
- `apiGetUsersList`

Primary guard families: authenticated session context, `Users_Admin` permissions, trusted Administrator checks, and database-transfer Administrator checks for sensitive administrative operations.

### Project register and portfolio
- `apiGetProjectOverviewData`
- `apiGetPortfolioData`
- `apiGetProjectRegisterData`
- `apiCreateProject`
- `apiUpdateProject`
- `apiArchiveProject`

Root identity: `Project_ID`. Project register access also uses page-access and project-ownership helpers. Portfolio and project overview reads must retain module-specific permission gates for their derived sections.

### WBS, schedule, Gantt, and baselines
- `apiGetProjectWbsAndSchedule`
- `apiSetWbsRecordArchived`
- `apiDeleteWbsRecord`
- `apiSaveMainWbs`
- `apiSaveSubWbs`
- `apiSaveProjectWbsDepth`
- `apiSaveActivity`
- `apiGetGanttAndBaselines`
- `apiGetProjectCalendar`
- `apiAssignProjectCalendar`
- `apiCreateProjectCalendarVersion`
- `apiGetGovernanceData`
- `apiSaveMeetingRecord`
- `apiTransitionMeetingRecord`
- `apiSaveChangeRequest`
- `apiRecordChangeApproval`
- `apiTransitionChangeRequest`
- `apiUpsertUnifiedAction`
- `apiTransitionUnifiedAction`
- `apiCreateDocumentRevision`
- `apiApproveDocumentRevision`
- `apiAcknowledgeDocumentTransmittal`
- `apiSubmitDocumentRevisionForReview`
- `apiRejectDocumentRevision`
- `apiSaveQualityInspection`
- `apiCreateQualityNcr`
- `apiTransitionQualityNcr`
- `apiCreateQualityAction`
- `apiTransitionQualityAction`
- `apiVerifyQualityAction`
- `apiRecordQualityAcceptance`
- `apiRecordQualityInspectionResult`
- `apiCreateProjectBaseline`
- `apiRecalculateWeightedProgress`
- `apiQuickUpdateGanttActivity`

Core identities: `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Baseline_ID`, and baseline revision. Dependencies link activities through `Predecessor_ID` and `Successor_ID` within a project. Mutating endpoints must validate project ownership and preserve the shared ScriptLock/rollback pattern.

### Progress and weekly reporting
- `apiGetProgressAndWeeklyReports`
- `apiSaveProgressLog`
- `apiReviewProgressLog`
- `apiSaveWeeklyReport`
- `apiDeleteWeeklyReport`

Core identities: `Log_ID`, `Activity_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, and weekly report identity. Progress log review can update the linked activity and trigger WBS/project roll-up; this is a cross-module transaction and must remain auditable and compensating on failure.

### Project reference data and team workload
- `apiGetProjectReferenceNames`
- `apiGetProjectEmployeeDirectory`
- `apiGetTeamWorkloadData`
- `apiSaveTeamWorkloadAssignment`
- `apiDeleteTeamWorkloadAssignment`

Reference reads must remain scoped to the assigned project and the source module permissions. Workload assignments must retain stable project/person/assignment identity and must not be treated as schedule progress unless a separately approved resource-performance rule exists.

### Procurement and financial monitoring
- `apiGetProcurementFinancialData`
- `apiSaveProcurementItem`
- `apiDeleteProcurementItem`
- `apiSaveFinancialItem`
- `apiDeleteFinancialItem`

Core identities include project-scoped procurement and financial record IDs. The source contract must preserve explicit currency, quantity, unit cost, commitment, and actual-spend semantics. Financial Monitoring and Procurement permissions must be checked independently.

### PMO reporting, controls, alerts, and presentation
- `apiGetExecutiveDashboardData`
- `apiGetRoleAccessAdminData`
- `apiExportScopedDatasetCsv`
- `apiGetAlertThresholdsData`
- `apiGetScheduleRiskData`
- `apiBuildUnifiedPmoDigest`
- `apiDispatchPmoDigestEmail`
- `apiGetDigestTriggerStatus`
- `apiSaveDigestTriggerConfig`
- `apiGetEscalationsData`
- `apiUpsertEscalationItem`
- `apiGetSnapshotsAndTemplatesData`
- `apiCapturePmoSnapshot`
- `apiGetCrossModuleWorkData`
- `apiGetSystemReadinessStatus`
- `apiGetPresentationScopeOptions`
- `apiGenerateClientPresentation`
- `apiGetPublishedClientDeckByToken`
- `apiGetProjectModuleReportData`

These endpoints combine source modules for reports, PMO snapshots, escalations, digest generation, exports, and client presentations. Their output must distinguish restricted, unavailable, empty, stale, and genuine zero values. Public client-deck access is token-limited and must not expose internal project records, raw metrics, or presenter-only notes.

### Project-controls and portfolio intelligence
- `apiGetProjectControlsInputs`
- `apiGetPortfolioControlsSummary`
- `apiGetProjectControlRegistry`
- `apiSaveProjectControlRecord`
- `apiDeleteProjectControlRecord`

Phase 2 project-controls endpoints are read-only for calculations and explicitly carry module access/coverage metadata. Project-control registry mutations remain separate, permission-aware write operations. The current `apiGetProjectControlsInputs()` response also carries `Progress_Method`, `mainWbs`, and `subWbs` under WBS Schedule permission so downstream controls calculations can reproduce the selected project hierarchy/method. It returns accepted quality quantities only when Quality Management view permission is granted; the `Accepted Quantity-Based Accomplishment` method is unavailable without that permission. The Gantt endpoint now carries a permission-gated server CPM summary.

### Database transfer and backup
- `apiStartFreshDatabase`
- `apiCreateDatabaseBackupCopy`
- `apiCreateDatabaseTemplateCopy`
- `apiImportDatabaseFromGoogleSheet`

These are privileged destructive/administrative operations. They require explicit database-transfer Administrator authorization under the operation lock and must preserve backup/rollback/audit guarantees.

## 3. Existing cross-module write coupling

The current source already has important integration paths that Phase 3 must preserve and formalize:

| Operation | Source mutation | Downstream synchronization |
|---|---|---|
| Activity create/update | Activity and dependency rows | Dependency validation/synchronization, progress roll-up, audit |
| Gantt quick update | Activity dates/progress/status | Project progress roll-up, audit |
| Progress log save/review | Progress log and approval state | Linked activity quantity/progress/status/dates, WBS/project roll-up, audit |
| Weighted progress recalculation | Sub WBS, Main WBS, Project progress | Multi-level derived progress and audit |
| Baseline capture | Project_Baselines snapshot | Captures Main/Sub WBS, activities, active dependencies |
| Approved change-set | Approved change request/stage and source/target baseline provenance | Lock-protected, revision-preflighted allowlisted mutation with durable journal, audit, reverse-order compensation, and recovery block on uncertain rollback; dedicated document/quality decisions remain in their own workflows |

## 4. Versioned metadata introduced on modern controls endpoints

The following endpoints now expose an additive `meta` object while preserving their existing top-level fields for current clients:

- `apiGetGanttAndBaselines()`: contract `pms-vry.apps-script-rpc`, schemaVersion 1, endpoint key, CPM duration unit `working-days`, and `calendarApplied: false`.
- `apiGetProjectControlsInputs()`: schemaVersion 1, as-of date, selected `Progress_Method`, percentage convention `percent-0-100`, CPM duration unit, and explicit no-calendar flag.
- `apiGetPortfolioControlsSummary()`: schemaVersion 1 and as-of date, including its empty-portfolio response.

This remains an additive migration. `Security.gs` provides the `apiDispatchV2` gateway, which validates top-level argument arity/types for 105 endpoints, wraps allowlisted legacy results in the version-1 `success/data/error/meta` envelope, converts legacy `success:false` results into stable error envelopes, and normalizes thrown errors to stable codes with safe request IDs and retryability metadata. Both dashboard clients (`index.html` and `Presentation.html`) now route every browser RPC, including login, session bootstrap and logout, through V2 while preserving the existing success/failure callback contract. No direct browser call to legacy `apiDispatch` remains; the server-side dispatcher is retained behind V2 for compatibility. The approved change-set endpoint validates its nested request after project authorization. The V2 pre-auth gateway additionally validates targeted nested field shapes for EVM Earned Value Evidence, EVM Actual Cost, Change Requests, and Approval Stages; broader endpoint-family schemas and response schemas remain incomplete.

## 5. Remaining common-contract adoption gaps

The following are requirements for the Phase 3 API contract, not claims that every endpoint currently lacks every control:

1. **Envelope adoption:** both dashboard clients now use the V2 envelope and stable error-code mapping; preserve compatibility while migrating the remaining authentication/bootstrap and any other legacy callers.
2. **Schema version:** complete endpoint-specific nested request/response schemas, version policy, and backward-compatibility/deprecation rules; current V2 validation covers top-level arity/types plus targeted nested schemas for four EVM/Change Management mutation endpoints.
3. **Identity:** define canonical project-scoped record keys and parent/foreign-key ownership rules.
4. **Permission metadata:** standardize which modules/actions were authorized and which sections are restricted; never infer permission from a client request.
5. **Value semantics:** standardize absent, null/unavailable, empty list, false, and numeric zero; date-only strings, timezone, currency, and 0–100 percentage units.
6. **Derived data:** identify source records, calculation method/version, baseline revision, and status date for every derived value.
7. **Mutation contract:** extend endpoint-specific idempotency keys, lock scope, transaction/compensation metadata, audit events, and rollback failure reporting beyond the change-set transaction adapter.
8. **Cross-module synchronization:** finish endpoint-by-endpoint ownership/direction mapping and prove synchronization behavior; approved baseline mutations must go through the controlled change-set path.
9. **Coverage and freshness:** expose restricted, incomplete, stale, and missing-source counts separately from clean/zero values.
10. **Testing:** add contract tests for authorization, project ownership, malformed keys, partial failures, rollback, and cross-module consistency.

## 6. Initial architecture decisions

- Keep Google Apps Script + Google Sheets as the current platform; do not introduce a paid integration platform, external database, API gateway, or third-party API.
- Keep calculations pure and deterministic where practical, with thin Apps Script adapters for sheet reads/writes and permission checks.
- Keep a single source of truth for each record. Consumers read through the owning module's authorized adapter; derived dashboards do not become alternate masters.
- Use explicit orchestration for multi-module transactions. Avoid an event bus until actual scale/need justifies it.
- Preserve current legacy endpoint names and response fields while introducing additive contract metadata and shared validation helpers.
- Do not allow automatic baseline mutation. Approved baseline-affecting changes must use the implemented controlled change-set path, with dedicated document-revision and quality decisions retained in their owning workflows.

## 7. Remaining audit tasks

- [ ] Complete nested request/response schemas, validation constraints, and stable error semantics by endpoint family; the V2 envelope is adopted by both dashboard clients, while authentication/bootstrap exceptions remain.
- [ ] Verify effective permission and project-ownership behavior for every endpoint, including dynamic registry/module configurations and delegated calls.
- [ ] Trace record ID generation and foreign-key validation for each source/consumer relationship.
- [ ] Extend explicit idempotency and transaction metadata to retryable legacy mutations; retain the implemented change-set journal/compensation boundary.
- [ ] Complete cross-module source-to-consumer traceability and regression fixtures for Activity ↔ Dependency ↔ Progress ↔ WBS ↔ Project ↔ Baseline, governance/quality, and EVM.
- [ ] Reconcile the API signature manifest and endpoint inventory whenever declarations or parameters change.
- [ ] Obtain deployed Apps Script/runtime and disposable-spreadsheet migration acceptance separately; automated Node CI does not certify live Sheets behavior.

**CI checkpoint (2026-12-04):** Project Controls passed **413/413**, Project Health passed **171/171**, and PMO Snapshot Integrity passed **177/177** on the same source/test head `a513618f37e85f0a61c8ddb1c131e6a4ad184f98` (runs [#47254153058](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254153058), [#47254153054](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254153054), [#47254152963](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254152963)). These are source-level checks, not deployed-runtime acceptance.

**Important:** the inventory is a static source map. It does not establish live Google Sheets schema correctness, real-user authorization behavior, or deployed Apps Script runtime acceptance.

## 8. Appendix A — RPC function signature index

The following legacy RPC index records JavaScript entry-point parameter names; it is not the complete 108-declaration signature manifest. The machine-readable manifest is authoritative for the full declaration set across `Code.gs`, `Governance.gs`, `EVM.gs`, `ChangeSet.gs`, and `Security.gs`. This human-readable appendix is a navigation aid; payload object properties, field types, required/optional rules, response schemas, error codes, and delegated authorization remain separate audit items.

| RPC endpoint | Entry-point parameters |
|---|---|
| `apiGetSessionContext` | `—` |
| `apiGetBootstrapData` | `—` |
| `apiCreateUser` | `userPayload` |
| `apiUpdateUser` | `userId, payload` |
| `apiAdminResetPassword` | `userId, newPassword` |
| `apiAdminDeleteUser` | `userId, confirmationText` |
| `apiToggleUserStatus` | `userId, setActive, reason (optional)` |
| `apiGetProjectOverviewData` | `projectId` |
| `apiGetPortfolioData` | `filters` |
| `apiGetProjectRegisterData` | `filters` |
| `apiCreateProject` | `payload` |
| `apiUpdateProject` | `projectId, updates, reason` |
| `apiArchiveProject` | `projectId, archiveFlag, reason` |
| `apiGetProjectWbsAndSchedule` | `projectId` |
| `apiSetWbsRecordArchived` | `recordType, recordId, projectId, archiveFlag, reason` |
| `apiDeleteWbsRecord` | `recordType, recordId, projectId, reason` |
| `apiSaveMainWbs` | `payload` |
| `apiSaveSubWbs` | `payload` |
| `apiSaveProjectWbsDepth` | `projectId, depth` |
| `apiSaveActivity` | `payload` |
| `apiGetGanttAndBaselines` | `projectId` |
| `apiGetProjectCalendar` | `projectId` |
| `apiAssignProjectCalendar` | `projectId, calendarId, calendarVersion, expectedAssignmentVersion` |
| `apiCreateProjectCalendarVersion` | `definition, changeReason` |
| `apiGetGovernanceData` | `projectId` |
| `apiSaveMeetingRecord` | `projectId, payload` |
| `apiTransitionMeetingRecord` | `projectId, meetingId, nextStatus, payload` |
| `apiSaveChangeRequest` | `projectId, payload` |
| `apiRecordChangeApproval` | `projectId, changeRequestId, stagePayload` |
| `apiTransitionChangeRequest` | `projectId, changeRequestId, nextStatus, reason, approvedBaselineId` |
| `apiUpsertUnifiedAction` | `projectId, payload` |
| `apiTransitionUnifiedAction` | `projectId, actionId, nextStatus` |
| `apiCreateDocumentRevision` | `projectId, payload` |
| `apiApproveDocumentRevision` | `projectId, documentRecordId, reviewerComments` |
| `apiAcknowledgeDocumentTransmittal` | `projectId, documentRecordId, recipientEmail, receiptComments` |
| `apiSubmitDocumentRevisionForReview` | `projectId, documentRecordId` |
| `apiRejectDocumentRevision` | `projectId, documentRecordId, reviewerComments` |
| `apiSaveQualityInspection` | `projectId, payload` |
| `apiCreateQualityNcr` | `projectId, payload` |
| `apiTransitionQualityNcr` | `projectId, ncrId, nextStatus, evidenceIds, verificationPassed` |
| `apiCreateQualityAction` | `projectId, payload` |
| `apiTransitionQualityAction` | `projectId, qualityActionId, nextStatus` |
| `apiVerifyQualityAction` | `projectId, qualityActionId, evidenceIds, verificationPassed` |
| `apiRecordQualityAcceptance` | `projectId, payload` |
| `apiRecordQualityInspectionResult` | `projectId, inspectionId, resultValue, inspectionDate, inspector, evidenceIds` |
| `apiCreateProjectBaseline` | `projectId, baselineName, remarks` |
| `apiRecalculateWeightedProgress` | `projectId, newProgressMethod` |
| `apiQuickUpdateGanttActivity` | `activityId, updates` |
| `apiGetProjectControlRegistry` | `projectId, registryKey` |
| `apiSaveProjectControlRecord` | `projectId, registryKey, payload` |
| `apiDeleteProjectControlRecord` | `projectId, registryKey, recordId` |
| `apiGetProgressAndWeeklyReports` | `projectId` |
| `apiSaveProgressLog` | `projectId, payload, applyToSchedule` |
| `apiReviewProgressLog` | `projectId, logId, decision, applyToSchedule` |
| `apiSaveWeeklyReport` | `projectId, payload` |
| `apiDeleteWeeklyReport` | `projectId, reportId` |
| `apiGetProjectReferenceNames` | `projectId` |
| `apiGetProjectEmployeeDirectory` | `projectId` |
| `apiGetTeamWorkloadData` | `projectId` |
| `apiSaveTeamWorkloadAssignment` | `projectId, payload` |
| `apiDeleteTeamWorkloadAssignment` | `projectId, assignmentId` |
| `apiGetProcurementFinancialData` | `projectId` |
| `apiSaveProcurementItem` | `projectId, payload` |
| `apiDeleteProcurementItem` | `projectId, procurementId` |
| `apiSaveFinancialItem` | `projectId, payload` |
| `apiDeleteFinancialItem` | `projectId, financialId` |
| `apiGetExecutiveDashboardData` | `activeProjectId` |
| `apiGetRoleAccessAdminData` | `projectId` |
| `apiExportScopedDatasetCsv` | `datasetKey, projectId` |
| `apiGetAlertThresholdsData` | `activeProjectId, options` |
| `apiGetScheduleRiskData` | `activeProjectId, options` |
| `apiBuildUnifiedPmoDigest` | `activeProjectId, options` |
| `apiDispatchPmoDigestEmail` | `recipientEmail, subjectLine, digestBody, activeProjectId` |
| `apiGetDigestTriggerStatus` | `activeProjectId` |
| `apiSaveDigestTriggerConfig` | `payload, activeProjectId` |
| `apiGetEscalationsData` | `activeProjectId` |
| `apiUpsertEscalationItem` | `payload, activeProjectId` |
| `apiGetSnapshotsAndTemplatesData` | `activeProjectId` |
| `apiCapturePmoSnapshot` | `payload, activeProjectId` |
| `apiGetCrossModuleWorkData` | `activeProjectId, options` |
| `apiGetSystemReadinessStatus` | `activeProjectId` |
| `apiGetPresentationScopeOptions` | `projectId` |
| `apiGenerateClientPresentation` | `config` |
| `apiGetPublishedClientDeckByToken` | `token` |
| `apiGetUsersList` | `—` |
| `apiStartFreshDatabase` | `confirmationText` |
| `apiCreateDatabaseBackupCopy` | `—` |
| `apiCreateDatabaseTemplateCopy` | `—` |
| `apiImportDatabaseFromGoogleSheet` | `sourceSpreadsheetId` |
| `apiGetProjectModuleReportData` | `projectId, moduleKey` |
| `apiGetProjectControlsInputs` | `projectId` |
| `apiGetPortfolioControlsSummary` | `filters` |

**Completeness check:** 92 source declarations across `Code.gs` and `Governance.gs`, 92 unique documented endpoint names, no missing or unknown names at the time this appendix was generated. Re-run this comparison whenever an RPC endpoint is added, renamed, or removed.

## 9. Appendix B — Direct guard-reference review

A static scan of the current 92 top-level endpoint bodies found 82 with a direct recognized `assert*` authorization/ownership call and 10 requiring explicit delegated or intentional-path review. This is a triage aid, not a runtime security certification.

| Endpoint | Observed source behavior | Review disposition |
|---|---|---|
| `apiGetSessionContext` | Calls `getCurrentUserContext_()` and returns a failure response unless the context is authenticated. | Explicit authentication check; retain session-context regression coverage. |
| `apiGetBootstrapData` | Calls `getCurrentUserContext_()`, filters client-visible settings to an explicit key allowlist, and gates user/assignment rows on `Users_Admin.view`. | Explicit authentication and module gating; continue reviewing returned context fields for sensitive data. |
| `apiSaveProjectWbsDepth` | Uses `assertPrivilegedWbsRole_(projectId, 'edit')`. | Specialized role guard; not a generic `assertPermission_` call. |
| `apiAssignProjectCalendar` | Delegates to `assignProjectCalendarToProject_()`. | Delegated helper enforces WBS Schedule edit permission, project assignment, lock, calendar-version existence, and assignment compare-and-set. |
| `apiGetPublishedClientDeckByToken` | Validates a 32-character hexadecimal bearer token, requires `PUBLISHED` status, and projects presentation fields only; internal `rawMetrics` and speaker notes are omitted. | Intentional public tokenized exception; retain token lifecycle, status, projection, and HTML-hardening tests. |
| `apiStartFreshDatabase` | Uses `assertDatabaseTransferAdmin_()` inside the destructive-operation lock. | Specialized Administrator/database-transfer guard; retain confirmation, lock, backup, and rollback coverage. |
| `apiCreateDatabaseBackupCopy` | Uses `assertDatabaseTransferAdmin_()` inside the operation lock. | Specialized Administrator/database-transfer guard; retain backup rollback/audit coverage. |
| `apiCreateDatabaseTemplateCopy` | Uses `assertDatabaseTransferAdmin_()` inside the operation lock. | Specialized Administrator/database-transfer guard; retain template-copy rollback coverage. |
| `apiImportDatabaseFromGoogleSheet` | Checks `assertDatabaseTransferAdmin_()` before opening the source and rechecks inside the mutation lock. | Specialized Administrator/database-transfer guard; retain source validation and rollback coverage. |
| `apiGetPortfolioControlsSummary` | Delegates initial project scoping to `apiGetPortfolioData`, then derives module reads from the returned permission context. | Delegated authorization path; retain permission-denial and cross-project scoping tests. |

This static scan does not establish actual Apps Script runtime identity behavior, spreadsheet-level isolation, or every delegated helper's full call graph. Dynamic registry configuration and controlled runtime verification remain residual audit items.


## 10. Delegated and specialized authorization regression coverage — 2026-12-04

The following previously manual/intentional authorization paths now have focused automated coverage in `tests/api-delegated-auth.test.js`, `tests/api-auth-coverage.test.js`, `tests/project-calendar-apps-script.test.js`, and `tests/phase3-database-reset.test.js`:

- Session context and bootstrap fail closed for unauthenticated callers; bootstrap settings are allowlisted, user credentials are redacted, and user/assignment rows are omitted without `Users_Admin.view`.
- The legacy fixed WBS-depth endpoint requires the privileged WBS guard and remains read-only.
- Project calendar assignment delegates to the WBS Schedule edit permission and project-assignment check before its lock-protected compare-and-set write.
- Portfolio controls delegates its project scope to `apiGetPortfolioData` and does not read project module records for an empty authorized portfolio.
- Database backup/template/reset/import operations retain Administrator authorization under their operation locks; the public client-deck endpoint remains a narrow bearer-token exception.

Latest affected Project Controls CI passed **267/267** and PMO Snapshot Integrity passed **174/174** on commit `507f8411e25bd50ca0a4af454fcce7c920a30aaa`; Project Health last passed **170/170** on the immediately preceding branch head. Counts overlap and are not unique tests. These checks do not replace real-identity Apps Script runtime verification.


## 11. Canonical module ownership and API dependency map

The integration model is an explicit, permission-aware call graph inside Apps Script. It does not require a paid API gateway, external event bus, or separate integration platform.

| Owning source / record | Authoritative APIs | Consumers / derived views | Direction and invariant |
|---|---|---|---|
| Project calendar catalog + assignment history | `apiCreateProjectCalendarVersion`, `apiAssignProjectCalendar`, `apiGetProjectCalendar` | `apiGetGanttAndBaselines`, schedule baselines, Gantt renderers | Immutable calendar version → project assignment (compare-and-set) → CPM date mapping. No implicit workweek or default holidays. |
| WBS activities + dependencies | `apiSaveMainWbs`, `apiSaveSubWbs`, `apiSaveActivity`, `apiGetProjectWbsAndSchedule` | CPM, Gantt, project controls, progress, baselines, reports | Activity/dependency rows are the schedule source of truth; relationship type and lag are explicit; cross-project links and cycles fail closed. |
| Progress logs + accepted quantities | `apiSaveProgressLog`, `apiReviewProgressLog`, `apiRecordQualityAcceptance`, `apiRecalculateWeightedProgress` | Activity actuals, WBS/project roll-ups, Gantt, project controls, weekly reports | Progress is method-specific. Accepted quantity contributes only when explicitly selected and Quality Management permission is present; source acceptance rows are not rewritten by roll-up. |
| Approved schedule baseline | `apiCreateProjectBaseline` | Baseline drift, schedule forecast, change control, project-controls summary | Immutable snapshot captures WBS, activities, active dependencies, and exact calendar identity/version/hash. New baseline revision does not mutate prior snapshots. |
| Financial source records | `apiSaveFinancialItem`, `apiDeleteFinancialItem`, `apiGetProcurementFinancialData`, EVM cost-baseline/EV/AC APIs | Portfolio financial controls and EVM ledgers | Budget, commitment, and actual spend remain separate. Aggregate finance fields are not substitutes for time-phased PV, objective EV, or period AC; the EVM ledger supplies the separately reviewed period basis. |
| Approved time-phased EVM contract | `EVM.gs` operational RPCs plus `calculateApprovedEvmPeriod` | Project-controls calculation and EVM snapshot | Requires approved baseline revision, period PV from baseline, objective EV evidence, independently reconciled AC source, explicit currency, and approved period-end status date. Operational Apps Script source APIs exist; deployment/migration acceptance remains outstanding. |
| Change request + approval stages | `apiSaveChangeRequest`, `apiRecordChangeApproval`, `apiTransitionChangeRequest`, `apiApplyApprovedChangeSet` | Baseline linkage, action register, controlled source-record propagation | Draft → Submitted → InReview → Approved/Rejected. Submission/approval/execution verify the latest consecutive approved baseline pair. Approved status alone is not applied; the single change-set journal transaction must reach Committed. Field-level and foreign-key controls for several domains remain open. |
| Document revisions + transmittals | `apiCreateDocumentRevision`, `apiSubmitDocumentRevisionForReview`, `apiApproveDocumentRevision`, `apiAcknowledgeDocumentTransmittal` | Change requests, inspection/NCR/CAPA/acceptance evidence, action register | Approved revisions are immutable; evidence references must resolve to a unique approved document revision in the same project. |
| Meetings, risks, issues, approvals, quality | `apiSaveMeetingRecord`, `apiTransitionMeetingRecord`, `apiUpsertUnifiedAction`, quality lifecycle APIs | Unified Action Register, project reporting, progress acceptance | Actions are tracking projections linked to one owning source record; they do not replace or silently update the source module. |

### Core schedule/progress call sequence

1. `apiSaveActivity` validates the project/WBS identity and dependency contract, then persists the activity/dependency mutation under the shared lock.
2. `buildAppsScriptCpmSummary_` computes FS/SS/FF/SF relationships, signed whole-working-day lag/lead, float, and critical membership from the authoritative activity/dependency rows.
3. `apiGetGanttAndBaselines` resolves the assigned immutable calendar version and maps CPM offsets to date-only Gantt forecasts when a valid baseline anchor exists.
4. `apiGetProjectWbsAndSchedule` and `apiGetProjectControlsInputs` expose permission-scoped schedule/progress inputs; clients must not calculate a second independent critical path or silently replace unavailable values.
5. `apiSaveProgressLog` / `apiReviewProgressLog` and quality acceptance writes update their owning evidence records; `apiRecalculateWeightedProgress` derives WBS/project roll-ups using the selected method and compensates partial writes.
6. `apiCreateProjectBaseline` captures an immutable schedule snapshot and exact calendar version; baseline drift and change control read this snapshot rather than rewriting it.

### Remaining integration gates

- Positive per-domain field allowlists now restrict generic change-set updates to descriptive/administrative metadata; generic creates are disabled until required fields and side effects are validated. Dedicated Financial Monitoring and Procurement writes now validate their Main WBS references against the active project; Team Workload writes validate Main/Sub WBS ownership and parent consistency before persistence. Dedicated Financial Monitoring deletion now blocks linked EVM Actual Cost records, and Risk registry deletion blocks linked Unified Actions. Sub WBS re-parenting is blocked while Activities, Financial Monitoring, Team Workload, Risks, Quality records or EVM evidence still reference the Sub WBS, preventing stale Main/Sub hierarchy pairs. The legacy Activity form now synchronizes only its own marked single-predecessor dependency and preserves independent CPM links for the same successor; conflicting attempts to edit an independently managed link are rejected. Activity saves also recalculate method-specific Sub WBS, Main WBS and Project progress under the same ScriptLock, and restore the prior hierarchy roll-up if dependency synchronization or audit writing fails. Dedicated Activity deletion now recalculates the same roll-up after the audited delete and restores the Activity record, removes the failed delete audit entry, and restores the prior roll-up if recalculation fails. Weekly Report, Activity, Sub WBS, Quality, EVM, and change-set paths retain their respective project-reference checks. Delete preflight protects Main WBS references across WBS, schedule, financial, workload, risk, quality and EVM rows; Activity references across CPM dependencies, EVM evidence, quality records and Unified Actions; Financial Monitoring to EVM Actual Cost links; and Risk to Unified Action links. Matching references with missing project ownership fail closed. Quality NCR links are also checked before Main WBS, Activity or inspection rollback deletion. Generic document/quality deletes remain restricted. Remaining foreign-key families and broader dependency/CPM/progress side-effect integration remain release gates.
- The lock-protected change-set transaction and operational EVM APIs are implemented at source level; their migration and deployed-runtime acceptance remain outstanding.
- Complete endpoint-specific nested request/response schemas, stable error semantics, and idempotency/transaction metadata for remaining API families. V2 currently validates top-level argument arity/types for 105 endpoints and is adopted by every browser RPC in the main `index.html` client and the `Presentation.html` dashboard.
- Rehearse the additive schema migration and all workflows on a disposable spreadsheet copy, then perform real-identity Apps Script and browser acceptance before production release. This gate remains waived/unperformed under the current no-live-testing constraint.

## 6. Versioned change-set payload foundation

A pure validation contract is available in `src/change-set-contract.js`, with regression coverage in `tests/change-set-contract.test.js`. It defines schema `pms-vry.change-set` version 1, links a change request to a sequential immutable baseline revision, restricts mutations to seven assessed domains, requires unique operation IDs, enforces optimistic record revisions for updates/deletes, and rejects caller-supplied identity/system/workflow fields. Document revision and quality inspection-request creation, plus their approval/transmittal/result/evidence decisions, remain on dedicated APIs.

`ChangeSet.gs` now provides the lock-protected Apps Script executor, project/approval/baseline rechecks, one transaction ID per change request, durable before-image journal, source-record writes, audit attempt event, reverse-order compensation, and explicit Rolled_Back/Rollback_Failed recovery states. Positive per-domain field allowlists restrict generic updates to descriptive/administrative metadata; generic creates are disabled pending required-field and side-effect validation. Delete preflight protects Main WBS references across WBS, schedule, financial, workload, risk, quality and EVM rows; Activity references across CPM dependencies, EVM evidence, quality records and Unified Actions; Financial Monitoring to EVM Actual Cost links; and Risk to Unified Action links. Generic document/quality deletes remain restricted. The adapter has not been exercised against a deployed spreadsheet. Remaining foreign-key validation and broader dependency/CPM side-effect integration remain release gates.

## 9. Common RPC envelope and top-level request schema foundation (additive; adoption pending)

`src/api-contract.js` defines the version-1 common response contract and stable error-code vocabulary. Success responses preserve explicit `0`, `false`, `null`, and empty arrays in `data`; errors use `data: null` and a stable `error.code/message/retryable` object. Every envelope carries contract, schema version, and endpoint metadata. Four focused tests cover both paths and reject inconsistent envelopes.

`Security.gs` exposes `apiDispatchV2` and a request schema registry for 105 endpoints. It validates argument count and primitive/container types, plus targeted nested field schemas for EVM Earned Value Evidence, EVM Actual Cost, Change Requests, and Approval Stages, before forwarding to the existing token-authenticated legacy dispatcher. Caller request IDs are restricted to a safe 1–80 character identifier; invalid IDs are replaced with a generated ID. Both the main `index.html` PMO client and `Presentation.html` dashboard route every browser RPC, including login/session bootstrap/logout, through V2 and unwrap the envelope to preserve legacy success/failure callback behavior. No direct browser call to legacy `apiDispatch` remains. Regression coverage checks schema coverage and call-site arity for all 93 distinct browser endpoints (53 in Presentation, all overlapping the main client). Broader endpoint-specific nested payload/response schemas, delegated authorization mapping outside these dashboard clients, idempotency, and transaction metadata remain required. Do not claim universal API contract completion based on this gateway alone.


## 12. Governed EVM spreadsheet schema foundation — 2026-12-04

The additive `runPMSecurityMigration_` now provisions four EVM-specific tables after its existing pre-migration spreadsheet backup and required-sheet preflight:

- `EVM_Cost_Baselines`: immutable approved cost-baseline identity/revision, explicit currency, BAC, and time-phased PV periods.
- `EVM_Earned_Value_Evidence`: period-dated, method-labelled EV amounts with evidence references and an explicit approval lifecycle.
- `EVM_Actual_Costs`: period-dated actual-cost transactions with currency, source linkage, evidence references, and an explicit approval lifecycle.
- `EVM_Period_Snapshots`: persisted period calculation provenance and PV/EV/AC plus SPI/CPI, variance, and forecast outputs.

These tables are intentionally separate from aggregate `Financial_Monitoring` totals. Existing financial records do not have sufficient period dates, transaction-level approval, or currency provenance to serve as EVM actual-cost inputs. Existing Quality Acceptance quantities are not converted into EV amounts without an approved measurement/value mapping.

The migration is additive and repeatable under the existing backup-first migration function; it has **not** been run against a live spreadsheet. Ten authenticated Apps Script EVM endpoints now implement baseline creation/approval, EV evidence submit/review, AC submit/review, independent period-control submit/approval, cumulative snapshot calculation and project retrieval. Baseline hash/revision validation, exact baseline/source linkage, period-close completeness and period-end/currency checks are implemented at source level. Deployed runtime and migration acceptance remain outstanding.


## 13. Apps Script EVM operations and independent period reconciliation — 2026-12-04

Added `EVM.gs` source APIs for draft time-phased baseline creation/approval, EV evidence submission/review, actual-cost submission/review, period-control submission/approval, project-scoped EVM snapshot calculation, and project EVM data retrieval. Mutations use the Apps Script ScriptLock, `assertPermission_` on Financials, existing record helpers, and the existing audit log. Submitter/approver separation is enforced.

The additional `EVM_Period_Controls` table stores an independently reviewed declaration of actual-cost ledger completeness (period/as-of/currency, record count, total, reconciliation note and supporting documents). Approval reconciles the declaration against the actual-cost ledger. Snapshot calculation requires this approved control and rechecks that the ledger still matches, so later edits invalidate the old certification rather than silently changing the historical calculation.

Baseline revisions must supersede the latest approved baseline and reference an approved change request. EV and AC dates must fall inside the approved time-phased period; currencies must match. The APIs are source-only and require runtime integration testing after deployment. No live spreadsheet migration has been run.


### Earned Value Management — Phase 3 operational APIs

`EVM.gs` adds 10 authenticated RPC endpoints: `apiCreateEvmCostBaseline`, `apiApproveEvmCostBaseline`, `apiCreateEvmEarnedValueEvidence`, `apiReviewEvmEarnedValueEvidence`, `apiCreateEvmActualCost`, `apiReviewEvmActualCost`, `apiSubmitEvmPeriodControl`, `apiApproveEvmPeriodControl`, `apiCalculateEvmPeriod`, and `apiGetEvmProjectData`. They use Financial Monitoring permissions, project assignment checks, the Apps Script ScriptLock for mutations, and existing audit helpers. The endpoints are added to the private API dispatcher allowlist. Runtime deployment and integration verification remain outstanding.


EVM status-date policy: a snapshot is accepted only at the approved time-phased control-period end date. The current baseline schema stores period-level planned value, not a daily/weekly PV curve; therefore the API refuses mid-period status dates instead of silently assuming linear planned-value accrual.


### Approved change-set transaction

`ChangeSet.gs` adds `apiApplyApprovedChangeSet`, which validates the versioned contract, rechecks Approvals permission/project assignment/active-project status under ScriptLock, requires an approved project-owned change request and complete approval stages, verifies the latest consecutive source/target baseline pair, preflights target revisions, and writes a durable transaction journal. It enforces one change-set ID per request, requires fingerprinted committed journal state before releasing a subsequent request/baseline, applies the allowlisted module operations, records an audit attempt, and compensates in reverse order on failure. The additive migration provisions `Change_Set_Journal` and backfills `Record_Revision` plus change provenance columns on the seven canonical module tables. Caller-controlled system/workflow fields are rejected; positive per-domain update allowlists are enforced; generic create operations are disabled pending domain-specific required-field and side-effect validation; delete preflight protects known WBS/CPM/EVM links. Remaining foreign-key/side-effect coverage and deployed runtime acceptance remain incomplete.


### Versioned RPC response boundary

`Security.gs` adds the `apiDispatchV2` gateway and a top-level request schema registry for 105 endpoints. It validates argument count and primitive/container types, then dispatches allowlisted RPC methods through the token-authenticated server-side `apiDispatch` compatibility layer and wraps legacy results in the common `pms-vry.apps-script-rpc` version 1 envelope. Caller request IDs are restricted to safe characters and length; invalid values are replaced. These request IDs are correlation identifiers only, not idempotency keys: a retry of an arbitrary legacy mutation is not deduplicated by the V2 gateway. Errors are normalized to stable codes (`AUTHENTICATION_REQUIRED`, `PERMISSION_DENIED`, `PROJECT_NOT_FOUND`, `RECORD_NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `SCHEMA_UNAVAILABLE`, `DEPENDENCY_UNAVAILABLE`, `TRANSACTION_FAILED`, or `INTERNAL_ERROR`) with a request ID and retryability flag. Both dashboard clients route every browser RPC, including login/session bootstrap/logout, through V2; no direct browser call to legacy `apiDispatch` remains. The approved change-set endpoint invokes its nested validator after project authorization; the V2 gateway validates top-level argument shape and targeted nested schemas for four EVM/Change Management mutation endpoints before dispatch. Other endpoint-specific nested payload/response schemas, delegated authorization mapping outside these clients, and endpoint-wide idempotency remain incomplete.


Period-close completeness now covers both the earned-value evidence ledger and the actual-cost ledger. Each control-period approval reconciles the declared EV evidence count/amount and AC transaction count/amount against the approved source rows. Once approved, late EV/AC entries into that closed period are blocked; corrections require a separately governed adjustment process. Cumulative EVM snapshots require every prior control period to have an approved EV/AC completeness control.


Cumulative EVM basis: for a selected period-end status date, PV is the sum of approved time-phased planned values from project start through the selected period; EV and AC are summed from the same cumulative set of closed, approved periods. SPI and CPI are cumulative indices, and EAC uses `BAC / cumulative CPI` when CPI is defined and positive. The snapshot records its cumulative metric basis and forecast method.


A follow-up audit tightened source provenance: every Actual Cost transaction is now explicitly bound to the exact approved cost-baseline ID and revision. Submission, independent review, period-close reconciliation, and cumulative snapshot selection all enforce that linkage. Earned Value evidence is likewise filtered by the exact approved baseline revision, preventing same-named periods or legacy records from leaking across a rebaseline.


Rejected EV/AC submissions remain in the audit trail but are excluded from the approved EVM calculation basis and snapshot source-ID lists. A period cannot be closed or calculated while any source row remains unreviewed; the period reconciliation counts and totals only Approved rows. This allows a rejected submission to be corrected and resubmitted without permanently blocking the period.


Source-link deduplication is enforced within a baseline revision: an accepted Quality Acceptance record cannot be credited twice as EV, and a Financial Monitoring source cannot be entered twice as an EVM Actual Cost transaction. Rejected submissions may be replaced; approved or still-pending source links remain reserved.


The project-controls drilldown now consumes the latest validated cumulative EVM snapshot returned by `apiGetProjectControlsInputs` and displays SPI, CPI, EAC, ETC and VAC with the snapshot status date and explicit baseline currency. It displays EVM only when both schedule and financial-monitoring permissions are granted; otherwise it reports the module as restricted/unavailable without leaking EVM data.


## Revised execution hierarchy — 2026-12-04

The active hierarchy contract is **Project → Main WBS → Activity → Sub-Activity → Task**. `Activities_Schedule` remains the stable Activity-level table; the additive migration provisions `Sub_Activities` and `Tasks` with explicit parent and project keys, and sets `Execution_Hierarchy_Depth=4` plus `Execution_Hierarchy_Version=2` on projects. The retired `Sub_WBS` table is not a required migration input and is not read, written, backfilled, renamed, converted, or deleted by migration. It is consulted only by compatibility paths when a current Activity still has a historical `Sub_WBS_ID`. The legacy `apiSaveSubWbs` endpoint now rejects writes, and new Activity-to-Sub-WBS assignments are rejected.

The main and presentation clients align the WBS tree, Gantt, overview filters, progress-log Activity selector, and historical reference fields to the active hierarchy. Sub-Activity and Task save/archive APIs, child-level dependency handling, hierarchy progress roll-up, Quality Acceptance and EVM evidence references, baseline comparison, and schedule/overview display are now implemented in source with regression coverage. Activity-only projects continue to roll Activity progress directly to Main WBS and Project without requiring Tasks. This does not establish complete cross-module foreign-key coverage, full report/export parity, or deployed Apps Script runtime acceptance; those remain separate release gates.


## 3A. Expanded nested request schemas (2026-12-04)

V2 endpoint-specific nested field validation additionally covers workload assignment (`Employee_Name`, numeric allocation and WBS references), procurement (`Item_Description`, numeric quantity/unit/total costs and Main WBS), financial monitoring (`Cost_Category`, budget/committed/actual numeric values and Main WBS), Unified Actions (source module/record, title, owner, priority, due date, supported aliases), Quality Inspection (inspection type, optional Activity/WBS and evidence IDs), and Quality NCR (description, severity, optional inspection/Activity/WBS references). Regression tests cover valid aliases, required-field omissions, and invalid numeric types. Domain-level endpoint checks remain authoritative for ranges, project ownership, workflow and dates. This is partial nested-schema coverage, not a complete schema for every write endpoint or response.


## 3B. Delegated authorization call paths

Targeted regression coverage now verifies that `apiBuildUnifiedPmoDigest` and `apiGetEscalationsData` establish privileged-management and project-view authorization before aggregating executive dashboard, alert-threshold, and schedule-risk API results. `apiGetPortfolioControlsSummary` is runtime-tested to delegate scope to `apiGetPortfolioData`, which owns portfolio authorization. This is a focused set of delegated paths; a complete endpoint/helper call graph and deployed Apps Script identity checks remain release gates.


## 3C. Phase 3 scoped CSV exports

`apiExportScopedDatasetCsv` now supports project-scoped `schedule`, `progress`, `weekly_reports`, `quality`, and `evm` datasets in addition to the existing portfolio, workload, procurement, and financial exports. Schedule exports combine Main WBS, Activities, Sub-Activities, Tasks, CPM dependencies and schedule baselines, project calendar assignments, milestones and deliverables; Quality combines inspections, NCRs, quality actions and acceptance; EVM combines cost baselines, EV evidence, Actual Cost, period controls and cumulative snapshots. Every new dataset requires its own module `export` permission before reads, filters rows to the selected project, tags combined rows with `Export_Record_Type`, and writes an audit entry. Both browser clients expose the same choices. CI tests cover scoping, permission-before-read behavior, audit logging and client parity. This does not replace endpoint-specific export acceptance against a deployed Apps Script project.


Scoped exports now return `missingTabs` when an expected source tab has not yet been migrated. The main and Presentation clients warn that the CSV is partial while still allowing available tables to be exported. Regression tests cover the missing-tab response and both-client warning behavior.


### V2 response-envelope invariants

`apiDispatchV2` validates already-versioned responses before pass-through: success responses require `error: null`; failure responses require `data: null` plus a stable uppercase error code, non-empty message, and boolean retryability. Malformed versioned payloads are normalized to the gateway's standard error envelope. Runtime tests cover valid success/failure and malformed envelope combinations. Endpoint-specific response payload schemas remain a separate open item.


Interactive Gantt updates (`apiQuickUpdateGanttActivity`) now have an endpoint-specific nested request schema for date fields, planned/actual progress, status, and critical-path boolean. V2 rejects incorrect field types before dispatch; domain-level range and scheduling validation remains in the endpoint. Regression coverage includes valid 0% actual progress and invalid date/numeric/boolean types.


The nested request-field validator supports boolean values explicitly; this is used by `apiQuickUpdateGanttActivity.Is_Critical`. The API rejects string values such as `'false'` rather than coercing them. Runtime tests also cover valid `Actual_Progress: 0` and malformed date/numeric/boolean values.


Project lifecycle RPCs now have nested V2 request schemas. `apiCreateProject` requires `Project_Name` and type-checks optional identity, client, descriptive, classification, manager/team/location, currency, date, status, budget and progress fields. `apiUpdateProject` type-checks the corresponding editable fields. Numeric validation preserves zero and rejects non-numeric values; authorization, domain ranges and endpoint field allowlists remain enforced by the project APIs.


### Execution hierarchy write schemas — 2026-12-04

`apiSaveMainWbs`, `apiSaveActivity`, `apiSaveSubActivity`, and `apiSaveTask` now have nested V2 field schemas in `Security.gs`. The schemas validate required identity/parent fields and optional scheduling, progress, quantity, weight, assignment, dependency and status values. Explicit 0 values remain valid. Task parent identifiers are optional in the gateway for update compatibility; new Task ancestry is still enforced by the domain API. See `tests/api-contract-dispatch.test.js` for regression coverage. Response payload schemas and deployed-runtime acceptance remain open.


### Exact-head verification — 2026-12-04

The execution hierarchy nested request schemas and their regression tests are verified on head `648975f8a4a965e1f58686c683fb519bb607ee2e`: Project Controls 470/0, Project Health 175/0, and PMO Snapshot Integrity 186/0. The Project Controls rerun includes the new Main WBS, Activity, Sub-Activity and Task request-schema cases. Subsequent commits require a new exact-head CI checkpoint.


### Hierarchy mutation response schemas — 2026-12-04

`validateApiV2Response_` now validates successful responses for `apiSaveMainWbs`, `apiSaveActivity`, `apiSaveSubActivity`, `apiSaveTask`, and `apiArchiveExecutionRecord`. Required record identity fields are checked before the V2 success envelope is returned. Malformed payloads are rejected and normalized through the stable error envelope. This is targeted response validation; other endpoint response schemas remain open.

Exact-head verification at `eebdc0cc09dd81e1604cba26ed07c7892cbd3f9a`: Project Controls 471/0, Project Health 175/0, PMO Snapshot Integrity 186/0.


### Expanded project-control response schemas — 2026-12-04

V2 response validation now covers successful saves for Main WBS, Activity, Sub-Activity, Task, Progress Log, Weekly Report, Team Workload Assignment and Financial Monitoring, plus execution dependency create/update/clear and child archive operations. It validates required record IDs and project/parent fields; dependency clearing explicitly allows a null dependency object. Weekly reports require either Reporting_Week or Reporting_Period. Exact-head CI at `9e99b6ea0e4771b03d6166120ff4901faa029989`: Project Controls 473/0, Project Health 175/0, PMO Snapshot Integrity 186/0.

### Stale update identifier handling

`apiSaveMainWbs` and `apiSaveActivity` no longer silently create replacement records when an update request contains an unknown record ID. Main WBS authorization and Activity project-scoped edit authorization now occur before the corresponding record lookup. New Task request schemas conditionally require parent type and ID, while Task updates retain persisted-parent compatibility.


### Governance, quality and EVM response validation — 2026-12-04

The V2 response registry covers mutation results for meeting records, change requests and approvals, Unified Actions, document revisions/transmittals, quality inspections/results/NCR/CAPA/acceptance, EVM cost baselines, EV evidence, Actual Cost and EVM period controls. It checks required response identity/status fields, including nonblank string identifiers and period-control reconciliation totals/counts. Exact source head `83044107734a2bd41ee0869aaf4dc897babeb321`: Project Controls 475/0, Project Health 175/0, PMO Snapshot Integrity 186/0. Response contracts for remaining endpoints remain open.


### Scoped CSV export reliability and response contract — 2026-12-04

`apiExportScopedDatasetCsv` now reads source tables strictly after authorization. Missing tabs are explicitly returned in `missingTabs` for every supported export family; failures reading an existing table now raise a source-specific error rather than returning a misleading empty dataset. The V2 response validator checks dataset, module, filename and CSV content strings, a finite numeric row count, and the missing-tabs array. Exact source head `b2d1870cccb7f777f052399795765bd23228e111`: Project Controls 478/0, Project Health 175/0, PMO Snapshot Integrity 186/0.


### Core project and schedule response schemas — 2026-12-04

Additional V2 response contracts validate Project create/update/archive, WBS archive/restore, project baseline creation, Gantt Activity quick updates and Procurement item saves. These contracts validate record identity, project ownership identifiers, required display fields, and boolean archive state. Exact source head `8e40abd256fb8d7dc21869934f09f3d60c565361`: Project Controls 479/0, Project Health 175/0, PMO Snapshot Integrity 186/0.


### Governance transition and delegated approval request schemas — 2026-12-05

The V2 nested request registry now validates the object payloads for `apiTransitionMeetingRecord` and `apiRecordChangeApproval`. Meeting transition inputs validate optional cancellation reason, minutes and structured decisions while leaving status-dependent requiredness to the domain transition logic. Approval-stage inputs validate stage key/order, required role, assigned approver, status, decision/comments, delegation source, due date and skip reason, including the documented camelCase aliases. These contracts are gateway-level shape/type checks only; the Governance API remains responsible for workflow state, project assignment, approver identity/role matching, delegation authorization and decision immutability. Regression cases cover accepted aliases and malformed nested values. All three workflows passed on exact PR head `161d78a81b9573c77b2bcb79a3ee8554c49b4286`: Project Controls 494/0, Project Health 175/0, and PMO Snapshot Integrity 187/0.


### Change-request submission nested request schema — 2026-12-05

`apiSaveChangeRequest` now validates required Title and Rationale fields, optional Description, an object-shaped Impact Assessment and an array of supporting document IDs. The aliases accepted by the Governance API are explicitly represented. Project ownership, baseline provenance capture and document evidence authorization remain enforced by the domain API. Regression tests cover accepted aliases, missing rationale and invalid object/array types. All three workflows passed on exact PR head `161d78a81b9573c77b2bcb79a3ee8554c49b4286`: Project Controls 494/0, Project Health 175/0, and PMO Snapshot Integrity 187/0.


### Stale update identifier behavior — 2026-12-05

The following save APIs now reject a non-empty caller-supplied record ID when no matching record exists, returning a not-found error instead of silently treating the stale update as a create: `apiSaveProgressLog`, `apiSaveProjectControlRecord`, `apiSaveWeeklyReport`, `apiSaveTeamWorkloadAssignment`, `apiSaveProcurementItem`, and `apiSaveFinancialItem`. This reduces duplicate creation on stale-client retries. It is not a substitute for durable idempotency keys or deduplication tokens; those remain a separate Phase 3 gate.

Verified on code/test head `bd689429d632e53252330f8d94e2f9790b24463d`: Project Controls 496/0, Project Health 175/0, PMO Snapshot Integrity 187/0.

## 12. Change-set write-boundary compensation review — 2026-12-05

The Apps Script and Node change-set executors now register each operation's before-image before invoking its write adapter. This is required because a spreadsheet adapter can persist a mutation and then throw while flushing or returning. If that happens, reverse-order compensation now includes the currently attempted operation rather than only earlier operations whose calls returned.

Regression coverage injects post-mutation failures for update, create and delete operations and verifies the original record state is restored and the transaction journal is marked Rolled_Back. Exact-head Project Controls, Project Health and PMO Snapshot Integrity verification is recorded in the Phase 3 Roadmap.

This is a bounded improvement, not proof that all mutation families are transactional. Ordinary legacy mutation endpoints still do not have a universal durable idempotency-key ledger; the V2 requestId remains a correlation identifier. Additional injected-failure coverage is still required for execution-child saves, dependency changes, progress roll-ups, quality/EVM links and governance transactions. Deployed Apps Script and spreadsheet runtime behavior remain unverified.

## 13. Activity-only roll-up and archived ancestor validation — 2026-12-05

The progress regression suite now proves that Activities can remain the only execution reference beneath Main WBS: with no Sub-Activities or Tasks, reported Activity progress still rolls up through approved Activity weights to Main WBS and Project. The hierarchy continues to require the Main WBS parent; this change does not introduce an unsupported Activity-without-Main-WBS mode.

The execution-child parent resolver now validates archive state through the complete ancestry chain. A new child or an updated/restored child is rejected when its Activity parent or Main WBS ancestor is archived, including a Task created beneath a Sub-Activity whose Activity or Main WBS ancestor is archived. VM tests cover each ancestor failure case.

Exact-head CI on ccf6e97cb3c38487677320b2be9ec88ca46e9f2e passed Project Controls 503/503, Project Health 175/175 and PMO Snapshot Integrity 187/187 (0 failures). The additional test verifies that a failed Task re-parent/progress recalculation restores the previous parent ID, ancestry fields, task values and prior audit entry. This closes the identified archived-ancestor gap and adds activity-only roll-up and re-parent rollback evidence; it does not close the complete cross-module reference matrix, universal legacy mutation idempotency, all-family rollback injection, delegated authorization call-graph audit, remaining response schemas, or both-client reporting/export parity. Deployed Apps Script/Sheets runtime behavior remains unverified.


## 14. EVM write/audit compensation and delegated-call coverage — 2026-12-05

The EVM mutation family now uses shared ScriptLock-aware compensation helpers rather than writing source records and audit rows as unrelated steps. The create helper registers the generated ID on the record before the sheet adapter write, allowing compensation to remove a row even if the adapter persists and then throws. If audit persistence partially writes and then throws, the helper removes only audit IDs created by the failed attempt while preserving pre-existing audit history. The update helper snapshots the existing record, restores it on partial sheet-write or audit failure, and removes only newly created audit rows. Rollback failures are surfaced explicitly rather than reported as successful compensation.

The helpers are used by all nine EVM mutation endpoints: cost-baseline create/approve, Earned Value evidence create/review, Actual Cost create/review, period-control submit/approve, and EVM period snapshot calculation. Regression tests inject failures after a create write, after an audit write, and during an update write; they verify record restoration/removal and preservation of prior audit rows. A structural test prevents EVM mutation endpoints from bypassing the helpers.

V2 response validation now includes 89 endpoint-specific response schemas across the 107 application API declarations. Recent additions cover user administration, WBS deletion/depth, project calendar create/assign, Project Controls record saves, database backup/template/import, reviewed Progress Logs, calculated EVM snapshots, digest-trigger updates, escalation upserts, PMO snapshot capture, and approved change-set execution/replay. This is targeted coverage, not a complete response schema for every API; the remaining endpoints must be assessed individually for meaningful response payload contracts.

The direct API-to-API call graph in Code.gs contains six edges: PMO digest → executive dashboard/alert thresholds/schedule risk; digest-trigger save → digest-trigger status; escalations reader → alert thresholds/schedule risk; escalation upsert → escalations reader; PMO snapshot capture → snapshot reader; and portfolio-controls summary → portfolio data. Regression tests lock this full direct-delegation map and verify that delegated paths establish authorization first or use the portfolio reader's own authorization path. This closes the identified direct API delegation inventory, but it does not replace endpoint-by-endpoint authorization review for all internal helper calls or deployed real-identity acceptance.

Exact-head CI on 6030704b675ed1c91419088fb1c1d698671aff90 passed Project Controls 515/515, Project Health 175/175 and PMO Snapshot Integrity 187/187 (0 failures). Broader cross-module foreign-key/side-effect coverage, universal legacy mutation idempotency, additional rollback tests outside the covered EVM/change-set/execution/dependency/progress paths, remaining response contracts, both-client reporting/export parity, and deployed Apps Script runtime acceptance remain open.


## 15. Execution re-parenting reference safeguards — 2026-12-05

Parent changes are now treated as governed reference changes rather than ordinary field edits. Before an Activity changes Main WBS, a Sub-Activity changes Activity, or a Task changes parent type/ID/ancestry, the save API calls assertExecutionReparentSafe_. The guard checks the corresponding child execution rows, progress records where child identity is available, Quality inspection/acceptance/NCR records, EVM Earned Value evidence and Unified Actions. Matching records with a missing or inconsistent Project_ID fail closed; any matching governed reference blocks the re-parent operation until it is reassigned through its owning workflow. Stable CPM dependencies continue to reference the same execution-node ID and are not treated as stale merely because its parent changes.

The guard is wired into all three execution save APIs and covered by tests for Activity, Sub-Activity and Task reference cases, including inconsistent project ownership. Exact-head CI on 6c736ccd8832cf5671074271ee37bdb33a4a22a4 passed Project Controls 516/516, Project Health 175/175 and PMO Snapshot Integrity 187/187 (0 failures). This closes the identified execution hierarchy re-parenting gap only; the full cross-module reference matrix across every module and archive/delete path remains open.


### Latest exact-head verification — 2026-12-05

The re-parent protection and this inventory are present on the Phase 3 branch. Exact-head CI at f557d325f4e39cafb3a009920a5263635a2eb8a4 passed Project Controls 516/516, Project Health 175/175 and PMO Snapshot Integrity 187/187 (878 total, zero failures). Phase 3 remains open because the full cross-module matrix, universal legacy idempotency, additional rollback families, remaining meaningful response contracts, reporting/export parity and runtime acceptance have not all been closed.


## 16. Shared transaction helper compensation — 2026-12-05

saveRecordAndAuditUnderLock_ now handles a Sheets insert that partially persists and then throws by recovering the attempted ID from the mutated record object, then deleting the created row. For updates, it captures prior audit IDs before changing the source row. Audit cleanup is attempted only after the audit write has actually begun, and it removes only newly created audit IDs. This prevents a pre-audit read failure from turning old audit history into a deletion target.

deleteRecordWithAuditRollbackUnderLock_ is now covered by injected partial-delete and partial-audit tests. The new shared transaction test file covers partial create, partial update, create-audit failure, update-audit failure, partial delete, and delete-audit failure. Because these helpers are reused across governance, quality, project controls and other modules, the coverage strengthens multiple transaction families at once. EVM retains its dedicated compensation helpers; change-set and execution/dependency/progress flows retain their dedicated rollback logic.

Exact-head CI on 708c5d2ab9129275c38b6bc0ba93131fea4466e9 passed Project Controls 516/516, Project Health 175/175 and PMO Snapshot Integrity 187/187 (878 total, 0 failures). This is broad shared-primitive coverage, not an exhaustive fault-injection certification of every business endpoint.


## 9. Response-contract expansion — 2026-12-05

The V2 response schema registry now contains **89 endpoint-specific response contracts**. In addition to mutation responses, stable read containers are validated for EVM project data, project calendar, module reports, project register, cross-module work, PMO snapshots, presentation scope, system readiness, governance data, Gantt/baseline reads, WBS/schedule reads, progress/weekly reports, workload, procurement/financial monitoring, executive dashboard, alert thresholds, schedule risk, digest-trigger status, escalations, employee directory, project reference maps, user list, portfolio data, project-control registry, and portfolio controls summary.

Read contracts validate stable container types and required keys while preserving intentional null/empty semantics. Restricted governance datasets may remain null; narrative strings may be empty when there is no content. The response validator remains additive and only validates endpoints with a registered schema. The remaining application endpoints without response schemas are not implicitly certified by this registry.

The expanded schema tests execute the validator against valid and malformed payloads. Latest exact-head CI checkpoint is recorded in the Phase 3 Source Handover and roadmap.


## 17. Additional endpoint response contracts and user-approved runtime exclusions — 2026-12-05

The response registry now contains **100 endpoint-specific contracts** (up from 96 at the previous source checkpoint). Four additional contracts validate:
- apiGetSessionContext: authenticated session context object
- apiRecalculateWeightedProgress: recalculation summary object
- apiGetPublishedClientDeckByToken: public deck container (the public API continues to emit presentation-ready slide fields only; internal raw metrics and presenter notes are not part of the response)
- apiStartFreshDatabase: backup name/URL, cleared-tab list, row count and preserved-system-data list

The digest-dispatch response contract also treats auditWarning as an optional string because an empty string is a valid successful outcome and must not be rejected as a missing required field. Regression coverage validates the four new response shapes and malformed container/number types.

The remaining APIs without dedicated response schemas are either retired/disabled (apiSaveSubWbs), success-only delete/reset helpers whose meaningful result is already constrained by the common success envelope, or an administrative password-reset success response. They are not represented as richer payload contracts.

**Runtime acceptance exclusions:** At the user's direction, the following are explicitly out of Phase 3 completion scope and will not be treated as pending tasks: real Google account identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance of dashboards/Gantt/reports/exports, and disposable Google Sheets migration/restore rehearsal. These remain unverified and must not be described as passed. Phase 3 source completion will be judged on repository code, static/mock regression coverage, and zero-cost GitHub Actions verification only.


## 18. WBS archive reference preflight — 2026-12-05

Main WBS and Activity archive operations now call assertWbsArchiveReferenceSafe_ before persisting the archive flag. Main WBS archive checks project-owned Progress Update, Financial Monitoring, Team Workload, Risk, Quality inspection/acceptance/NCR and EVM evidence references. Activity archive checks Progress Update, Quality inspection/acceptance/NCR and EVM evidence references, active CPM dependencies and Unified Actions. A matching row with missing or inconsistent Project_ID fails closed. Existing active-child checks remain in place, so parent archive still requires active child execution records to be archived or reassigned first.

The regression suite executes the helper with mocked sheet adapters and verifies cross-module financial references, inconsistent Quality ownership, active CPM dependencies and the no-reference path, plus the API wiring. Exact-head CI on 8327957efdcbe0491cdd5be067d3d921a943f34d passed Project Controls 521/521, Project Health 175/175 and PMO Snapshot Integrity 188/188 (884 total, zero failures).


## 19. Current source checkpoint — 2026-12-05

Current PR head at the time of this inventory update: 601c23c6aefbf6dd3f217fb33cb700723a667815. The latest source/test implementation head is 8327957efdcbe0491cdd5be067d3d921a943f34d. Exact-head PR workflows on 601c23c6aefbf6dd3f217fb33cb700723a667815 passed Project Controls 521/521, Project Health 175/175 and PMO Snapshot Integrity 188/188 (884 total, zero failures). The response registry contains 100 endpoint-specific contracts across 107 application API declarations; the remaining seven declarations are retired/disabled or success-only operations without richer response payloads. Runtime acceptance exclusions are documented in Section 17 and the Phase 3 Source Handover; they remain unverified and are out of the user's requested completion scope.


## 20. Unified Action source-reference delete safeguards — 2026-12-05

The deletion matrix now also protects two previously uncovered Unified Action source families. Deleting an Issue through apiDeleteProjectControlRecord invokes the shared delete preflight and is blocked while a Unified Action references that Issue. Deleting a Weekly Report through apiDeleteWeeklyReport is likewise blocked while a Weekly_Reports Unified Action references it. The change-set helper now handles the issue domain, and regression tests execute the issue preflight against a matching Unified Action plus verify Weekly Report API wiring.

Exact-head CI on 41166d4d01fc6c6a025e32fd8a6a895eb264ce36 passed Project Controls 523/523, Project Health 175/175 and PMO Snapshot Integrity 188/188 (886 total, zero failures).

## 21. Final Phase 3 source/test checkpoint — 2026-12-05

The endpoint inventory remains at **100 endpoint-specific response contracts across 107 application API declarations**. The remaining seven declarations are retired/disabled or success-only operations without richer payloads.

Additional source hardening since the prior inventory checkpoint:
- Restore-time execution ancestry is resolved and checked before Sub-Activity/Task restoration; missing legacy ancestry is normalized from the verified parent, while conflicting ancestry fails closed.
- Ordinary Sub-Activity and Task saves cannot implicitly unarchive records.
- Activity save captures prior audit IDs before Activity/dependency writes, closing an audit-read failure side-effect gap.
- Presentation Gantt now mirrors main-client calendar controls and earned-weight display/calculation.

Latest implementation/test head: `9b54d3fbf15817c740b40d83bc3f7668a38b2c97`. Exact PR-head CI: Project Controls **551/551**, Project Health **175/175**, PMO Snapshot Integrity **188/188**; total **914 passed, zero failures**. Runs: [Project Controls #47485935770](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935770), [Project Health #47485935725](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935725), [PMO Snapshot Integrity #47485935731](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935731).

Durable idempotency for eligible legacy mutations remains unresolved: V2 requestId is correlation-only, and no unsafe payload-hash or per-retry generated-key deduplication has been introduced. The four runtime acceptance exclusions remain unverified and outside the source-only completion scope.

## 22. Consolidated final implementation/test checkpoint — 2026-12-05

Final implementation/test head: `199918cf4c02f0140c757ceb2ab6e34de22c43d3`.
All three required PR workflows passed on that exact head: Project Controls **551/551**, Project Health **175/175**, and PMO Snapshot Integrity **189/189**; total **915 passed, zero failures**. Runs: [Project Controls #47486145907](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145907), [Project Health #47486145919](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145919), [PMO Snapshot Integrity #47486145911](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145911).

The response registry remains at 100 endpoint-specific contracts across 107 API declarations. The ordered source audit, restore/re-parent safeguards, rollback tests and main/Presentation Gantt parity work are complete for the supported source families. Durable idempotency for eligible legacy mutations remains a source-level design gate; V2 requestId remains correlation-only and must not be treated as an idempotency key. The four runtime acceptance exclusions remain unverified and out of scope.


## 22. Phase 3 closeout boundary and Phase 4 idempotency requirement — 2026-12-05

Phase 3 source-level work is **complete within the user's approved source-only scope**. The remaining durable-idempotency design gate is formally deferred to Phase 4 by explicit user approval; it is not implemented or considered passed in Phase 3.

For Phase 4, eligible legacy mutation endpoints must support a stable caller-supplied per-intent key backed by a durable replay ledger coupled to the mutation transaction. The design must define key scope, authorization/project isolation, same-key replay, conflicting payload behavior, in-progress/completed/failed states, response replay, retention/expiry, concurrent requests, partial-write/crash recovery, and compatibility for callers without keys. V2 `requestId` remains correlation-only. Payload-hash deduplication and fresh-per-retry keys are explicitly rejected. Add source-level regression coverage for duplicate replay, concurrent duplicates, payload conflict, partial persistence and ledger retention.

The four runtime acceptance exclusions remain unverified and outside the Phase 3 source-only completion scope: real Google identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance and disposable Google Sheets migration/restore rehearsal. They must not be represented as passed.


### Exact-head closeout verification — documentation checkpoint 0120cc97d3bb2c870dc6fef30de5c30a11c1abff — 2026-12-05

All three free GitHub Actions workflows passed on this exact documentation checkpoint:
- Project Controls: **551 passed / 0 failed** — run [#47486571239](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571239).
- Project Health: **175 passed / 0 failed** — run [#47486571240](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571240).
- PMO Snapshot Integrity: **189 passed / 0 failed** — run [#47486571245](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571245).
- Total: **915 passed / 0 failed**.

This checkpoint verifies the Phase 3 source-only closeout documentation and the Phase 4 durable-idempotency carry-forward. The user-excluded runtime activities remain unverified and out of scope. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation.
