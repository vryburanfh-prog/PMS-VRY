# WP-MDB07-06C — API Allowlist and Authorization Inventory

**Status:** Static inventory and source-level regression guard complete  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Sources:** 12 server-side source modules plus `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_allowlist_authorization.test.js`

## 1. Objective and disposition

This increment maps every public method in `PMS_API_ALLOWLIST_` to its defined source function and authorization path. It also identifies dispatcher exceptions, direct-call wrapper behavior, intentionally public tokenized routes and public API aliases that are outside the closed allowlist.

**Result:** all 81 allowlisted method names resolve to one source function across the 12 audited server-side modules. The source-level category map is internally complete: no allowlisted method falls into an unclassified category.

This is a static source/call-graph audit. It does not prove every branch is dynamically exercised, authorize new API exposure, or migrate legacy domain data access.

## 2. Authorization category summary

| Category | Methods | Intended gate |
|---|---:|---|
| Module/action | 42 | `assertPermission_(module, action, projectId)`, ordinarily with project assignment |
| Composite module/action | 15 | `assertCompositeSourcePermissions_` for each contributing module, plus the applicable operation gate |
| Administrator | 5 | `assertAdministrator_` and, where appropriate, a separate module gate |
| Database-transfer Administrator | 11 | `assertDatabaseTransferAdmin_` |
| PROJECT context resolver | 5 | Central-authenticated principal, module/action + assignment authorization, central registry/journal checks, then exact PROJECT context |
| Authenticated bootstrap/session | 2 | Valid authenticated principal; these endpoints return bootstrap/session context rather than mutate domain data |
| Google credential login exception | 1 | Explicit credential-verification and CENTRAL session-issuance lifecycle |
| **Total** | **81** | **Closed allowlist** |

The four context-bound PROJECT services are:
- `apiGetProjectEmployeeDirectory` — `Team_Workload.view`
- `apiGetGanttAndBaselines` — `Gantt_Chart.view`
- `apiGetProjectWbsAndSchedule` — `WBS_Schedule.view`
- `apiGetProjectRegisterData` — the `Project_Register` page gate and per-project resolver.

They are the only allowlisted endpoint handlers in this inventory that use the new PROJECT registry resolver for their domain read path. Other endpoint handlers may use legacy `assertPermission_` and `assertProjectAssignment_`; this does not make their storage reads multi-database aware.

## 3. Complete category membership

### Administrator — 5
`apiAdminDeleteUser`, `apiAdminResetPassword`, `apiGetPmoDigestDispatchLedger`, `apiReconcilePmoDigestDispatch`, `apiUpdateUser`.

### Module/action — 42
`apiArchiveProject`, `apiCreateProject`, `apiCreateProjectBaseline`, `apiCreateUser`, `apiDeleteFinancialItem`, `apiDeleteProcurementItem`, `apiDeleteProjectControlRecord`, `apiDeleteTeamWorkloadAssignment`, `apiDeleteProgressLog`, `apiDeleteWbsRecord`, `apiDeleteWeeklyReport`, `apiExportPhase10ReconciliationReport`, `apiExportScopedDatasetCsv`, `apiGetClientProjectOptions`, `apiGetDigestTriggerStatus`, `apiGetProcurementFinancialData`, `apiGetProjectControlRegistry`, `apiGetProjectModuleReportData`, `apiGetRoleAccessAdminData`, `apiGetSystemReadinessStatus`, `apiGetTeamWorkloadData`, `apiGetUsersList`, `apiQuickUpdateGanttActivity`, `apiRecalculateWeightedProgress`, `apiReviewProgressLog`, `apiSaveActivity`, `apiSaveDigestTriggerConfig`, `apiSaveFinancialItem`, `apiSaveMainWbs`, `apiSaveProcurementItem`, `apiSaveProgressLog`, `apiSaveProjectControlRecord`, `apiSaveProjectWbsDepth`, `apiSaveSubWbs`, `apiSaveTeamWorkloadAssignment`, `apiSaveWeeklyReport`, `apiSetWbsRecordArchived`, `apiToggleUserStatus`, `apiUpdateLeafActivityProgress`, `apiUpdateChildlessModuleProgress`, `apiUpdateProject`, `apiVoidWeeklyReport`.

### Database-transfer Administrator — 11
`apiAuditDatabaseCompleteness`, `apiCreateDatabaseBackupCopy`, `apiCreateDatabaseTemplateCopy`, `apiGetDatabaseLifecycleHistory`, `apiRepairDatabaseSchemaV8`, `apiImportDatabaseFromGoogleSheet`, `apiMigrateDatabaseSchemaV7`, `apiPreviewDatabaseRestoreFromGoogleSheet`, `apiRestoreDatabaseFromGoogleSheet`, `apiStartFreshDatabase`, `apiVerifyDatabaseIntegrity`.

### Composite module/action — 15
`apiBuildUnifiedPmoDigest`, `apiCapturePmoSnapshot`, `apiDispatchPmoDigestEmail`, `apiGenerateClientPresentation`, `apiGetAlertThresholdsData`, `apiGetCrossModuleWorkData`, `apiGetEscalationsData`, `apiGetExecutiveDashboardData`, `apiGetPortfolioData`, `apiGetPresentationScopeOptions`, `apiGetProgressAndWeeklyReports`, `apiGetProjectOverviewData`, `apiGetScheduleRiskData`, `apiGetSnapshotsAndTemplatesData`, `apiUpsertEscalationItem`.

### Authenticated bootstrap/session — 2
`apiGetBootstrapData`, `apiGetSessionContext`.

### PROJECT context resolver — 5
`apiGetGanttAndBaselines`, `apiGetProjectEmployeeDirectory`, `apiGetProjectRegisterData`, `apiGetProjectReferenceNames`, `apiGetProjectWbsAndSchedule`.

### Google credential login exception — 1
`apiLoginWithGoogleCredential`.

## 4. Dispatcher, wrapper and lifecycle behavior

### Closed dispatcher

`apiDispatch(functionName, args, token)` permits only:
- the 81 names in `PMS_API_ALLOWLIST_`;
- `apiLoginWithPassword`;
- `apiLoginWithGoogleCredential`;
- `apiLogout`.

Unknown method names and recursive `apiDispatch` calls are rejected. Login/logout are explicit lifecycle exceptions, not ordinary allowlisted business methods.

### Direct-call guard

`installApiAuthenticationGuards_()` wraps every allowlisted method with an authenticated-user pre-check, except `apiLoginWithGoogleCredential`, which is handled by its dedicated credential-verification flow. Endpoint-specific page/module/action/admin checks remain in the server function/helper call path; the allowlist itself is not an authorization grant.

`apiGetBootstrapData` and `apiGetSessionContext` are the two authenticated-only context routes. Bootstrap conditionally includes User Admin data only when `Users_Admin.view` is true. They are not substitutes for endpoint-specific mutation or project-read permissions.

## 5. Non-allowlisted public API surface

The source scan found the following deliberately separate public methods:

| Method | Dispatcher allowlist | Treatment |
|---|---|---|
| `apiDispatch` | No | Dispatcher entrypoint; recursive dispatch is explicitly rejected |
| `apiLoginWithPassword` | No | Explicit dispatcher login exception |
| `apiLogout` | No | Explicit dispatcher logout exception |
| `apiGetPublishedClientDeckByToken` | No | Intentional public tokenized deck route invoked by `doGet`; validates a 32-hex share token, published status and sanitizes the deck payload |
| `apiPreviewDatabaseImportFromGoogleSheet` | No | Legacy public alias that delegates to `apiPreviewDatabaseRestoreFromGoogleSheet`; not referenced by `index.html` |

The import-preview alias is not an underscore-suffixed private helper. It is therefore a public Apps Script function outside the closed dispatcher allowlist and is not wrapped by `installApiAuthenticationGuards_()`. Its current body delegates to the allowlisted `apiPreviewDatabaseRestoreFromGoogleSheet`, whose path invokes `assertDatabaseTransferAdmin_()`; the delegated target therefore retains its gate. The alias has zero references in `index.html`, while the allowlisted restore-preview method has one UI reference.

**Disposition:** retain as a documented compatibility exception pending an explicit source-compatibility decision. Do not add it to the allowlist merely to remove the scan finding, and do not remove it without confirming that no external scripts/clients depend on it. A separate narrow follow-up may remove or explicitly guard the alias after its compatibility status is accepted.

All underscore-suffixed locked mutation helpers found in the audited modules are excluded from the public allowlist and remain internal implementation functions.

## 6. Transitional storage and identity observations

1. **Bootstrap storage:** `apiGetBootstrapData` has a CENTRAL authenticated principal and reads password-login credential flags through the explicit CENTRAL helper. Its current System_Settings, Users and Project_Assignments display-data reads still use legacy generic readers. Do not redirect `getTableRecords_` globally; this endpoint needs a separate bounded ownership conversion so CENTRAL-owned rows are read centrally without moving unrelated project-domain readers.
2. **Legacy domain handlers:** the remaining module/composite endpoints predominantly use `assertPermission_` / `assertProjectAssignment_` but still read many tables via legacy generic helpers. This audit classifies authorization only; it does not certify multi-database storage isolation for those methods.
3. **Custom role ceilings:** in addition to the standard gates, the source uses privileged management, privileged WBS, portfolio escalation, Phase 12 Admin and Phase 17 Admin restrictions. These are additive constraints, not replacements for the underlying module/page/project checks.
4. **Page vs module:** the Project Register path is explicitly page-gated and then resolves each project. Other module handlers use module/action checks. The browser's route visibility is not an authorization source.

## 7. Regression evidence

Added `tests/multi_database_allowlist_authorization.test.js` with eight cases:
- exact allowlist count and uniqueness;
- function resolution across the 12 audited server modules;
- exact category membership/counts for all 81 methods;
- resolver use by all four PROJECT read services;
- dispatcher lifecycle exceptions and direct-call wrapper behavior;
- public published-deck token route;
- non-allowlisted import-preview compatibility alias and its delegated Admin gate;
- exclusion of underscore-suffixed locked helpers from the public allowlist.

The eight checked-in cases pass in the isolated compatibility harness using the latest fetched source/test blobs. This is static source/mock evidence, not native Node test-runner or deployed Apps Script runtime verification.

## 8. Scope and next decision

**06C disposition:** static allowlist inventory and source-level regression guard complete. No source endpoint, dispatcher allowlist, wrapper, login method or authorization rule was changed by this audit.

Open follow-ups are deliberately separate:
- Decide whether the unused public import-preview alias is to be retired or explicitly guarded, after external compatibility confirmation.
- Convert the bootstrap display-data reads from generic table access to explicit CENTRAL reads in a separate bounded source change.
- Keep the remaining legacy project-domain reads on their existing path until individually converted and tested. No global generic storage reroute.

The 06A request context, 06B CENTRAL auth lifecycle/storage, and 06D four-service request-context reuse are already present in source and have dedicated compatibility coverage. Native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge, deployment and cutover remain unperformed.


## 9. Fifth PROJECT read-service classification — 2026-12-26

`apiGetProjectReferenceNames` now uses the CENTRAL request context, performs a direct `Team_Workload.view` authorization/assignment check, then resolves the exact PROJECT context through `WBS_Schedule.view`. Its Module, Activity, Task and Team_Workload reads are project-local; Projects is read from CENTRAL. This is now a fifth PROJECT-resolver endpoint and is no longer classified as a legacy composite-helper endpoint.

The source-level allowlist category totals are updated to 42 module/action, 15 composite module/action, 5 Administrator, 11 database-transfer Administrator, 5 PROJECT resolver, 2 authenticated bootstrap/session and 1 Google credential login exception. The eight static inventory regression tests still pass. The non-allowlisted import-preview alias and its compatibility status are unchanged.
