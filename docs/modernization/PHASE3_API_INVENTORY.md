# Phase 3 — Apps Script API and Module Integration Inventory

**Baseline inspected:** `main` at `d1e2c704e7e906d88d9a3a4c29635e2243edc2ca`  
**Inventory type:** Static source inventory of Apps Script RPC functions across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`, the private API allowlist, security/dispatch entry points in `Security.gs`, and endpoint-level authorization patterns.  
**Status:** Endpoint names and allowlist coverage are cross-checked on the Phase 3 branch. This remains a static source audit: detailed payload schemas, delegated call graphs, runtime authorization, and all transaction/rollback paths are not yet fully verified. The complete function signatures and parameter names are tracked in [PHASE3_API_SIGNATURES.md](PHASE3_API_SIGNATURES.md) and its machine-readable [JSON manifest](PHASE3_API_SIGNATURES.json).

## 1. API surface and security boundary

The current Phase 3 branch contains **103 application `api*` declarations across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`**: 102 private dashboard RPC methods plus the intentionally public tokenized client-deck reader. The private allowlist contains 103 names, including `apiLoginWithGoogleCredential` from `Security.gs`, the 10 EVM operations, and the approved change-set transaction endpoint; password login and logout are explicit dispatcher exceptions. The signature manifest also records five security/dispatch declarations, for 108 declarations total. `tests/api-auth-coverage.test.js` verifies private API/allowlist synchronization and authentication-wrapper coverage.

Important distinctions:

- These are primarily Google Apps Script client/server RPC functions, not a separately deployed public REST service.
- Authentication wrapping is not a substitute for module-level authorization. Each endpoint or delegated helper must still enforce project assignment, module/action permission, privileged role, or administrator access.
- `apiGetPublishedClientDeckByToken` is an intentional public tokenized exception; it must remain narrowly scoped to published client-deck content and validate its token/status.
- `apiGetPortfolioControlsSummary` delegates to the permission-aware portfolio data path; it does not introduce a separate public permission bypass.
- Project/module permissions and response shapes vary across legacy and newer endpoints. A future common contract must be additive and backwards-compatible, not a wholesale response rewrite.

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

This remains an additive migration. `Security.gs` now provides the opt-in `apiDispatchV2` gateway, which wraps allowlisted legacy results in the version-1 `success/data/error/meta` envelope and normalizes errors to stable codes with request IDs and retryability metadata. Legacy `apiDispatch` remains unchanged. V2 adoption is opt-in; endpoint-specific nested schemas and caller migration are not yet universal.

## 5. Remaining common-contract adoption gaps

The following are requirements for the Phase 3 API contract, not claims that every endpoint currently lacks every control:

1. **Envelope adoption:** the V2 envelope and stable error-code mapping exist; migrate callers incrementally while preserving legacy response compatibility.
2. **Schema version:** define endpoint-specific nested request/response schemas, version policy, and backward-compatibility/deprecation rules.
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

- [ ] Complete nested request/response schemas, validation constraints, and stable error semantics by endpoint family; the V2 envelope is available but adoption remains opt-in.
- [ ] Verify effective permission and project-ownership behavior for every endpoint, including dynamic registry/module configurations and delegated calls.
- [ ] Trace record ID generation and foreign-key validation for each source/consumer relationship.
- [ ] Extend explicit idempotency and transaction metadata to retryable legacy mutations; retain the implemented change-set journal/compensation boundary.
- [ ] Complete cross-module source-to-consumer traceability and regression fixtures for Activity ↔ Dependency ↔ Progress ↔ WBS ↔ Project ↔ Baseline, governance/quality, and EVM.
- [ ] Reconcile the API signature manifest and endpoint inventory whenever declarations or parameters change.
- [ ] Obtain deployed Apps Script/runtime and disposable-spreadsheet migration acceptance separately; automated Node CI does not certify live Sheets behavior.

**Last verified source-code checkpoint (2026-12-04):** commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` passed Project Controls 367/367, Project Health 171/171, and PMO Snapshot Integrity 174/174. New source/test changes after that commit include change-set request fingerprints/compensation, EVM period-close validation, EVM baseline definition hashes/revision-sequence checks, governance permission refresh under lock, approved baseline sequencing, and V2 error metadata, and default-off billable Gemini presentation calls with deterministic local fallback; current head `66930f44a516e260075d5cc7356ba82a0ce75a41` has no fresh CI runs attached. These are source-level automated checks, not deployed-runtime acceptance.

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
| `apiToggleUserStatus` | `userId, setActive, reason` |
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
| Financial source records | `apiSaveFinancialItem`, `apiDeleteFinancialItem`, `apiGetProcurementFinancialData` | Portfolio financial controls; future EVM source adapter | Budget, commitment, and actual spend remain separate. Aggregate finance fields are not substitutes for time-phased PV, objective EV, or period AC. |
| Approved time-phased EVM contract | `calculateApprovedEvmPeriod` (Node adapter only) | Project-controls calculation contract | Requires approved baseline revision, period PV from baseline, objective EV evidence, AC source, currency, and as-of date. No operational Apps Script EVM record source currently exists; EVM must remain unavailable rather than fabricated. |
| Change request + approval stages | `apiSaveChangeRequest`, `apiRecordChangeApproval`, `apiTransitionChangeRequest` | Baseline linkage, action register, document/quality/schedule/financial impact review | Draft → Submitted → InReview → Approved/Rejected. Approval requires complete assigned stages and the next immutable baseline revision. **Approved status currently links a prepared baseline; it does not atomically apply a change set to source modules.** |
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

- Build and test a structured, versioned change-set payload plus a lock-protected compensating apply operation before claiming approved change propagation is implemented. The current impact assessment is a governance checklist, not a machine-executable patch set.
- Add a governed time-phased cost baseline and period actual-cost/earned-value evidence source before enabling operational EVM in Apps Script.
- Complete endpoint-specific nested request/response schemas, stable error codes, and idempotency/transaction metadata for the remaining legacy RPC families.
- Rehearse the additive schema migration and all workflows on a disposable spreadsheet copy, then perform real-identity Apps Script and browser acceptance before production release. This gate remains waived/unperformed under the current no-live-testing constraint.

## 6. Versioned change-set payload foundation

A pure validation contract is now available in `src/change-set-contract.js`, with focused regression coverage in `tests/change-set-contract.test.js`. It defines schema `pms-vry.change-set` version 1, links a change request to a sequential immutable baseline revision, restricts mutations to the seven assessed governance domains, requires unique operation IDs, and enforces optimistic record revisions for updates/deletes. The validator performs no spreadsheet writes.

This closes the payload-definition/validation foundation only. It does **not** implement an Apps Script transaction executor, before-image journal, compensating rollback, or approved multi-module propagation. Those remain explicit release gates. The dedicated test file is included in the Project Controls CI workflow; the latest run on this branch passed 272 tests with zero failures.

## 9. Common RPC envelope foundation (additive; adoption pending)

`src/api-contract.js` defines the version-1 common response contract and stable error-code vocabulary. Success responses preserve explicit `0`, `false`, `null`, and empty arrays in `data`; errors use `data: null` and a stable `error.code/message/retryable` object. Every envelope carries contract, schema version, and endpoint metadata. Four focused tests cover both paths and reject inconsistent envelopes.

This is a pure Node-side contract helper. Existing Apps Script RPCs have **not** all been migrated to return it; legacy response shapes must remain compatible until each client call site is migrated and tested. Endpoint-specific nested request/response schemas, authorization mapping, idempotency, and transaction metadata remain required. Do not claim universal API contract completion based on this helper alone.


## 12. Governed EVM spreadsheet schema foundation — 2026-12-04

The additive `runPMSecurityMigration_` now provisions four EVM-specific tables after its existing pre-migration spreadsheet backup and required-sheet preflight:

- `EVM_Cost_Baselines`: immutable approved cost-baseline identity/revision, explicit currency, BAC, and time-phased PV periods.
- `EVM_Earned_Value_Evidence`: period-dated, method-labelled EV amounts with evidence references and an explicit approval lifecycle.
- `EVM_Actual_Costs`: period-dated actual-cost transactions with currency, source linkage, evidence references, and an explicit approval lifecycle.
- `EVM_Period_Snapshots`: persisted period calculation provenance and PV/EV/AC plus SPI/CPI, variance, and forecast outputs.

These tables are intentionally separate from aggregate `Financial_Monitoring` totals. Existing financial records do not have sufficient period dates, transaction-level approval, or currency provenance to serve as EVM actual-cost inputs. Existing Quality Acceptance quantities are not converted into EV amounts without an approved measurement/value mapping.

The migration is additive and repeatable under the existing backup-first migration function; it has **not** been run against a live spreadsheet. No EVM endpoint is enabled by this schema commit alone. Validation, approval, project scoping, idempotency, and atomic period-snapshot APIs remain implementation work.


## 13. Apps Script EVM operations and independent period reconciliation — 2026-12-04

Added `EVM.gs` source APIs for draft time-phased baseline creation/approval, EV evidence submission/review, actual-cost submission/review, period-control submission/approval, project-scoped EVM snapshot calculation, and project EVM data retrieval. Mutations use the Apps Script ScriptLock, `assertPermission_` on Financials, existing record helpers, and the existing audit log. Submitter/approver separation is enforced.

The additional `EVM_Period_Controls` table stores an independently reviewed declaration of actual-cost ledger completeness (period/as-of/currency, record count, total, reconciliation note and supporting documents). Approval reconciles the declaration against the actual-cost ledger. Snapshot calculation requires this approved control and rechecks that the ledger still matches, so later edits invalidate the old certification rather than silently changing the historical calculation.

Baseline revisions must supersede the latest approved baseline and reference an approved change request. EV and AC dates must fall inside the approved time-phased period; currencies must match. The APIs are source-only and require runtime integration testing after deployment. No live spreadsheet migration has been run.


### Earned Value Management — Phase 3 operational APIs

`EVM.gs` adds 10 authenticated RPC endpoints: `apiCreateEvmCostBaseline`, `apiApproveEvmCostBaseline`, `apiCreateEvmEarnedValueEvidence`, `apiReviewEvmEarnedValueEvidence`, `apiCreateEvmActualCost`, `apiReviewEvmActualCost`, `apiSubmitEvmPeriodControl`, `apiApproveEvmPeriodControl`, `apiCalculateEvmPeriod`, and `apiGetEvmProjectData`. They use Financial Monitoring permissions, project assignment checks, the Apps Script ScriptLock for mutations, and existing audit helpers. The endpoints are added to the private API dispatcher allowlist. Runtime deployment and integration verification remain outstanding.


EVM status-date policy: a snapshot is accepted only at the approved time-phased control-period end date. The current baseline schema stores period-level planned value, not a daily/weekly PV curve; therefore the API refuses mid-period status dates instead of silently assuming linear planned-value accrual.


### Approved change-set transaction

`ChangeSet.gs` adds `apiApplyApprovedChangeSet`, which validates the versioned change-set contract, rechecks Approvals permission under ScriptLock, requires an approved project-owned change request and complete approval stages, verifies source/target baseline provenance, preflights every target revision, writes a durable transaction journal, applies the allowlisted module operations, writes an audit event, and compensates in reverse order on failure. The additive migration provisions `Change_Set_Journal` and backfills `Record_Revision` plus change provenance columns on the seven canonical module tables. Approved document revisions and quality workflow decisions are excluded from direct change-set mutation.


### Versioned RPC response boundary

`Security.gs` adds the opt-in `apiDispatchV2` gateway. It dispatches existing allowlisted RPC methods through the existing token-authenticated `apiDispatch` path, then wraps legacy endpoint results in the common `pms-vry.apps-script-rpc` version 1 envelope. Errors are normalized to stable codes (`AUTHENTICATION_REQUIRED`, `PERMISSION_DENIED`, `PROJECT_NOT_FOUND`, `RECORD_NOT_FOUND`, `VALIDATION_ERROR`, `CONFLICT`, `SCHEMA_UNAVAILABLE`, `DEPENDENCY_UNAVAILABLE`, `TRANSACTION_FAILED`, or `INTERNAL_ERROR`) with a request ID and retryability flag. The legacy `apiDispatch` remains unchanged for backwards compatibility; client migration to V2 is opt-in and can be staged module by module.


Period-close completeness now covers both the earned-value evidence ledger and the actual-cost ledger. Each control-period approval reconciles the declared EV evidence count/amount and AC transaction count/amount against the approved source rows. Once approved, late EV/AC entries into that closed period are blocked; corrections require a separately governed adjustment process. Cumulative EVM snapshots require every prior control period to have an approved EV/AC completeness control.


Cumulative EVM basis: for a selected period-end status date, PV is the sum of approved time-phased planned values from project start through the selected period; EV and AC are summed from the same cumulative set of closed, approved periods. SPI and CPI are cumulative indices, and EAC uses `BAC / cumulative CPI` when CPI is defined and positive. The snapshot records its cumulative metric basis and forecast method.


A follow-up audit tightened source provenance: every Actual Cost transaction is now explicitly bound to the exact approved cost-baseline ID and revision. Submission, independent review, period-close reconciliation, and cumulative snapshot selection all enforce that linkage. Earned Value evidence is likewise filtered by the exact approved baseline revision, preventing same-named periods or legacy records from leaking across a rebaseline.


Rejected EV/AC submissions remain in the audit trail but are excluded from the approved EVM calculation basis and snapshot source-ID lists. A period cannot be closed or calculated while any source row remains unreviewed; the period reconciliation counts and totals only Approved rows. This allows a rejected submission to be corrected and resubmitted without permanently blocking the period.


Source-link deduplication is enforced within a baseline revision: an accepted Quality Acceptance record cannot be credited twice as EV, and a Financial Monitoring source cannot be entered twice as an EVM Actual Cost transaction. Rejected submissions may be replaced; approved or still-pending source links remain reserved.


The project-controls drilldown now consumes the latest validated cumulative EVM snapshot returned by `apiGetProjectControlsInputs` and displays SPI, CPI, EAC, ETC and VAC with the snapshot status date and explicit baseline currency. It displays EVM only when both schedule and financial-monitoring permissions are granted; otherwise it reports the module as restricted/unavailable without leaking EVM data.
