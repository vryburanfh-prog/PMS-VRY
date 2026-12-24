# WP-MDB01 — Allowlisted API Authorization Matrix

**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** Static source review; no runtime validation.

## 1. Method

All 81 names in `Security.gs:PMS_API_ALLOWLIST_` were resolved to source declarations across Code.gs and supporting modules. For each endpoint, the source function and any direct `api...Locked_` delegate were inspected for operation-level guards. The shared dispatcher also authenticates non-login/non-logout calls and installed wrappers guard allowlisted direct calls.

This is a guard-presence inventory, not proof that the deployed script matches this source or that every permission decision is semantically correct in live execution. Composite permission helpers and custom WBS/phase helpers are included where called.

## 2. Endpoint-by-endpoint matrix

| API endpoint | Source | Line | Direct/delegated authorization guards | Notes |
|---|---|---:|---|---|
| `apiAdminDeleteUser` | `Code.gs` | 408 | `assertAdministrator_()` |  |
| `apiAdminResetPassword` | `Code.gs` | 379 | `assertAdministrator_()` |  |
| `apiArchiveProject` | `Code.gs` | 3219 | `assertPermission_('Projects', 'edit', pid)` |  |
| `apiAuditDatabaseCompleteness` | `DatabaseManagementAudit.gs` | 6 | `assertPermission_('Projects', 'view', pid || null)`; `assertDatabaseTransferAdmin_()`; `assertPrivilegedManagementRole_(pid || null)` |  |
| `apiBuildUnifiedPmoDigest` | `Code.gs` | 7524 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Progress', 'Weekly_Reports', 'WBS_Schedule'])`; `assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics'])`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits'])` |  |
| `apiCapturePmoSnapshot` | `PmoSnapshots.gs` | 214 | `assertPermission_('Projects', 'edit', targetPid || null)`; `assertPrivilegedManagementRole_(targetPid || null)`; `assertPhase19PortfolioSnapshotScope_(targetPid, ctx)` |  |
| `apiCreateDatabaseBackupCopy` | `Code.gs` | 8897 | `assertDatabaseTransferAdmin_()` |  |
| `apiCreateDatabaseTemplateCopy` | `Code.gs` | 8976 | `assertDatabaseTransferAdmin_()` |  |
| `apiCreateProject` | `Code.gs` | 1023 | `assertPermission_('Projects', 'create', null)`; `assertPermission_('WBS_Schedule', 'edit', null)` |  |
| `apiCreateProjectBaseline` | `Code.gs` | 3458 | `assertPermission_('WBS_Schedule', 'approve', projectId)` |  |
| `apiCreateUser` | `Code.gs` | 237 | `assertPermission_('Users_Admin', 'create', null)` |  |
| `apiDeleteFinancialItem` | `Code.gs` | 6483 | `assertPermission_('Financials', 'delete', pid)` |  |
| `apiDeleteProcurementItem` | `Code.gs` | 6383 | `assertPermission_('Procurement', 'delete', pid)` |  |
| `apiDeleteProjectControlRecord` | `ProjectControlsRegistry.gs` | 381 | `assertPermission_(cfg.module, 'delete', pid)` |  |
| `apiDeleteTeamWorkloadAssignment` | `Code.gs` | 5583 | `assertPermission_('Team_Workload','delete',pid)` |  |
| `apiDeleteProgressLog` | `Code.gs` | 4432 | `assertPermission_('Progress', 'edit', pid)`; `assertPermission_('Progress', 'delete', pid)` |  |
| `apiDeleteWbsRecord` | `Code.gs` | 1646 | `assertPrivilegedWbsRole_(projectId, 'delete')`; `assertRecordProjectOwnership_(existing, projectId, type + ' record')` |  |
| `apiDeleteWeeklyReport` | `Code.gs` | 5180 | `assertPermission_('Weekly_Reports', 'delete', pid)` |  |
| `apiDispatchPmoDigestEmail` | `Code.gs` | 7627 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)` |  |
| `apiExportPhase10ReconciliationReport` | `Code.gs` | 5817 | `assertPermission_('Procurement_Logistics', 'view', pid)`; `assertPermission_('Financial_Monitoring', 'view', pid)` |  |
| `apiExportScopedDatasetCsv` | `Code.gs` | 6903 | `assertPermission_('Team_Workload', 'export', pid)`; `assertPermission_('Projects', 'view', pid || null)`; `assertPermission_('WBS_Schedule', 'view', pid)`; `resolvePhase10PermCtx_('export', pid, ['Procurement_Logistics', 'Procurement', 'Procurement & Logistics'])`; `resolvePhase10PermCtx_('export', pid, ['Financial_Monitoring', 'Financials', 'Financial Monitoring'])` |  |
| `apiGenerateClientPresentation` | `ClientPresentation.gs` | 153 | `assertPermission_('Projects', 'edit', pid)`; `assertPermission_('Client_Presentation_Export', 'export', pid)`; `assertPrivilegedManagementRole_(pid)`; `assertCompositeSourcePermissions_(ctx, requiredPresentationModules)` |  |
| `apiGetAlertThresholdsData` | `Code.gs` | 7100 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics'])` |  |
| `apiGetBootstrapData` | `Code.gs` | 31 | `getCurrentUserContext_()` |  |
| `apiGetClientProjectOptions` | `Code.gs` | 700 | `assertPermission_('Projects', 'view', null)`; `assertProjectAssignment_(ctx, projectId)`; `getCurrentUserContext_()` |  |
| `apiGetDatabaseLifecycleHistory` | `Code.gs` | 8436 | `assertDatabaseTransferAdmin_()` |  |
| `apiRepairDatabaseSchemaV8` | `DatabaseSchemaRepair.gs` | 119 | `assertDatabaseTransferAdmin_()` | Admin transfer guard; source enable flag is true despite hard-gate comment. |
| `apiGetCrossModuleWorkData` | `Code.gs` | 7681 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits'])` |  |
| `apiGetDigestTriggerStatus` | `PmoDigestTriggers.gs` | 134 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)` |  |
| `apiGetEscalationsData` | `PmoEscalations.gs` | 217 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits', 'Team_Workload', 'Financial_Monitoring', 'Procurement_Logistics'])` |  |
| `apiGetExecutiveDashboardData` | `Code.gs` | 6570 | `assertPermission_('Projects', 'view', pid || null)`; `assertCompositeSourcePermissions_(ctx, ['Team_Workload', 'Progress', 'Weekly_Reports', 'WBS_Schedule'])` | Financial/Procurement data are conditional on their permissions; audit log rows are returned only to admins. |
| `apiGetGanttAndBaselines` | `Code.gs` | 3327 | `assertPermission_('Gantt_Chart', 'view', projectId)` |  |
| `apiGetPortfolioData` | `Code.gs` | 735 | `assertPermission_('Portfolio', 'view', null)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Risks', 'Issues', 'Deliverables'])` |  |
| `apiGetPresentationScopeOptions` | `ClientPresentation.gs` | 67 | `assertPermission_('Projects', 'view', pid)`; `assertPermission_('Client_Presentation_Export', 'view', pid)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Permits', 'Milestones', 'Deliverables', 'Risks'])` |  |
| `apiGetProcurementFinancialData` | `Code.gs` | 6062 | `assertPermission_('Procurement_Logistics', 'view', pid)`; `assertPermission_('Financial_Monitoring', 'view', pid)` |  |
| `apiGetProgressAndWeeklyReports` | `Code.gs` | 4071 | `assertPermission_('Progress', 'view', pid)`; `assertCompositeSourcePermissions_(progCtx, ['WBS_Schedule'])` |  |
| `apiGetProjectControlRegistry` | `ProjectControlsRegistry.gs` | 79 | `assertPermission_(cfg.module, 'view', projectId)` |  |
| `apiGetProjectEmployeeDirectory` | `Code.gs` | 5323 | `assertPermission_('Team_Workload', 'view', pid)` |  |
| `apiGetPmoDigestDispatchLedger` | `DigestDispatchLedger.gs` | 21 | `assertPermission_('Projects','view',pid||null)`; `assertAdministrator_()` |  |
| `apiGetProjectModuleReportData` | `Code.gs` | 10140 | `assertPermission_(spec[0], 'view', pid)`; `assertPermission_(spec[0], 'export', pid)`; `assertPermission_('WBS_Schedule', 'view', pid)` |  |
| `apiGetProjectOverviewData` | `Code.gs` | 529 | `assertPermission_('Projects', 'view', projectId)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Deliverables', 'Risks', 'Issues', 'Milestones', 'Weekly_Reports'])` | Approvals are separately gated by ctx.permissions.Approvals.view (admins bypass); composite source checks cover other returned modules. |
| `apiGetProjectReferenceNames` | `Code.gs` | 5299 | `assertProjectAssignment_(ctx, pid)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Team_Workload'])`; `getCurrentUserContext_()` |  |
| `apiGetProjectRegisterData` | `Code.gs` | 921 | `assertPermission_('WBS_Schedule', 'view', pid)`; `assertPageAccess_('Project_Register')` | Page gate + per-project WBS_Schedule.view; no explicit Projects.view check (policy alignment review). |
| `apiGetProjectWbsAndSchedule` | `Code.gs` | 3068 | `assertPermission_('WBS_Schedule', 'view', projectId)` |  |
| `apiGetRoleAccessAdminData` | `Code.gs` | 6873 | `assertPermission_('Projects', 'view', pid || null)` |  |
| `apiGetScheduleRiskData` | `Code.gs` | 7356 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)`; `assertCompositeSourcePermissions_(ctx, ['WBS_Schedule', 'Milestones', 'Deliverables', 'Permits'])` |  |
| `apiGetSessionContext` | `Code.gs` | 24 | `getCurrentUserContext_()` |  |
| `apiGetSnapshotsAndTemplatesData` | `PmoSnapshots.gs` | 179 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)` | Indirect source checks via computePhase19CurrentMetrics_ and downstream dashboard/alert/schedule/escalation APIs. |
| `apiGetSystemReadinessStatus` | `Code.gs` | 7857 | `assertPermission_('Projects', 'view', pid || null)`; `assertPrivilegedManagementRole_(pid || null)` |  |
| `apiGetTeamWorkloadData` | `Code.gs` | 5342 | `assertPermission_('Team_Workload', 'view', pid)` |  |
| `apiGetUsersList` | `Code.gs` | 8179 | `assertPermission_('Users_Admin', 'view', null)` |  |
| `apiImportDatabaseFromGoogleSheet` | `Code.gs` | 10136 | `assertDatabaseTransferAdmin_()` | Delegates to restore endpoint. |
| `apiLoginWithGoogleCredential` | `Security.gs` | 490 | None in function body | Authentication entry point; existing session not required. |
| `apiMigrateDatabaseSchemaV7` | `Code.gs` | 8256 | `assertDatabaseTransferAdmin_()` |  |
| `apiPreviewDatabaseRestoreFromGoogleSheet` | `Code.gs` | 9903 | `assertDatabaseTransferAdmin_()` |  |
| `apiQuickUpdateGanttActivity` | `Code.gs` | 3937 | `assertPermission_('WBS_Schedule', 'edit', pid)`; `assertRecordProjectOwnership_(parentMain, pid, 'Task parent Module')`; `assertRecordProjectOwnership_(parentSub, pid, 'Task parent Activity')` |  |
| `apiReconcilePmoDigestDispatch` | `DigestDispatchLedger.gs` | 33 | `assertPermission_('Projects','edit',pid&&pid!=='PORTFOLIO'?pid:null)`; `assertAdministrator_()` |  |
| `apiRecalculateWeightedProgress` | `Code.gs` | 3722 | `assertPermission_('WBS_Schedule', 'approve', projectId)` |  |
| `apiRestoreDatabaseFromGoogleSheet` | `Code.gs` | 9939 | `assertDatabaseTransferAdmin_()` | Admin transfer guard; server signature has no independent confirmation parameter. |
| `apiReviewProgressLog` | `Code.gs` | 4508 | `assertPermission_('Progress', 'approve', pid)` |  |
| `apiSaveActivity` | `Code.gs` | 2544 | `assertPermission_('WBS_Schedule', 'approve', inputPayload.Project_ID)`; `assertPermission_('WBS_Schedule', 'approve', payload.Project_ID)`; `assertPermission_('Dependencies', isUpdate ? 'edit' : 'create', payload.Project_ID)`; `assertScheduleActivityPermission_(inputPayload.Project_ID, isUpdate ? 'edit' : 'create', existing)`; `assertRecordProjectOwnership_(existing, inputPayload.Project_ID, 'Activity record')`; `assertRecordProjectOwnership_(activityMain, payload.Project_ID, 'Activity Main WBS')`; `assertRecordProjectOwnership_(activitySub, payload.Project_ID, 'Activity Sub WBS')`; `assertRecordProjectOwnership_(activeParentSub, payload.Project_ID, 'Task parent Activity')`; `assertRecordProjectOwnership_(activeParentMain, payload.Project_ID, 'Task parent Module')`; `assertRecordProjectOwnership_(predecessorRecord, payload.Project_ID, 'Predecessor activity')` |  |
| `apiSaveDigestTriggerConfig` | `PmoDigestTriggers.gs` | 214 | `assertPermission_('Projects', 'view', pid || null)`; `assertPermission_('Projects', 'view', targetPid)` |  |
| `apiSaveFinancialItem` | `Code.gs` | 6432 | `assertPermission_('Financials',isUpdate?'edit':'create',pid)`; `assertRecordProjectOwnership_(existing,pid,'Financial item')` |  |
| `apiSaveMainWbs` | `Code.gs` | 1715 | `assertPermission_('WBS_Schedule', 'approve', payload.Project_ID)`; `assertPrivilegedWbsRole_(payload.Project_ID, isUpdate ? 'edit' : 'create')`; `assertRecordProjectOwnership_(existing, payload.Project_ID, 'Main WBS record')` |  |
| `apiSaveProcurementItem` | `Code.gs` | 6329 | `assertPermission_('Procurement', isUpdate ? 'edit' : 'create', pid)`; `assertRecordProjectOwnership_(existing, pid, 'Procurement item')` |  |
| `apiSaveProgressLog` | `Code.gs` | 4231 | `assertPermission_('Progress', isUpdate ? 'edit' : 'create', pid)`; `assertRecordProjectOwnership_(existing, pid, 'Progress log')`; `assertRecordProjectOwnership_(findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID)`; `assertRecordProjectOwnership_(progressSub, pid, 'Progress Sub WBS')`; `assertRecordProjectOwnership_(progressActivity, pid, 'Progress activity')` |  |
| `apiSaveProjectControlRecord` | `ProjectControlsRegistry.gs` | 303 | `assertPermission_(cfg.module, isUpdate ? 'edit' : 'create', pid)`; `assertRecordProjectOwnership_(existing, pid, registryKey + ' record')` |  |
| `apiSaveProjectWbsDepth` | `Code.gs` | 2456 | `assertPrivilegedWbsRole_(projectId, 'edit')` |  |
| `apiSaveSubWbs` | `Code.gs` | 2063 | `assertPermission_('WBS_Schedule', 'approve', payload.Project_ID)`; `assertPrivilegedWbsRole_(payload.Project_ID, isUpdate ? 'edit' : 'create')`; `assertRecordProjectOwnership_(existing, payload.Project_ID, 'Sub WBS record')`; `assertRecordProjectOwnership_(parentMain, payload.Project_ID, 'Parent Main WBS')` |  |
| `apiSaveTeamWorkloadAssignment` | `Code.gs` | 5525 | `assertPermission_('Team_Workload',isUpdate ? 'edit' : 'create',pid)`; `assertRecordProjectOwnership_(existing,pid,'Workload assignment')` |  |
| `apiSaveWeeklyReport` | `Code.gs` | 5015 | `assertPermission_('Weekly_Reports', isUpdate ? 'edit' : 'create', pid)`; `assertPermission_('WBS_Schedule', 'view', pid)`; `assertRecordProjectOwnership_(existing, pid, 'Weekly report')`; `assertRecordProjectOwnership_(findRecordRowById_(DB_CONFIG.TABS.MAIN_WBS, 'Main_WBS_ID', payload.Main_WBS_ID)` |  |
| `apiSetWbsRecordArchived` | `Code.gs` | 1404 | `assertPrivilegedWbsRole_(projectId, 'edit')`; `assertRecordProjectOwnership_(existing, projectId, type + ' record')`; `assertRecordProjectOwnership_(parentMain, pid, 'Parent Module')`; `assertRecordProjectOwnership_(parentMain, pid, 'Task parent Module')`; `assertRecordProjectOwnership_(parentSub, pid, 'Task parent Activity')` |  |
| `apiStartFreshDatabase` | `Code.gs` | 8608 | `assertDatabaseTransferAdmin_()` | Admin transfer guard; source enable flag is true despite UI saying disabled. |
| `apiToggleUserStatus` | `Code.gs` | 451 | `assertPermission_('Users_Admin', 'edit', null)` |  |
| `apiUpdateLeafActivityProgress` | `Code.gs` | 1954 | `assertPrivilegedWbsRole_(pid, 'edit')`; `assertRecordProjectOwnership_(parentMain, pid, 'Parent Module')` |  |
| `apiVerifyDatabaseIntegrity` | `DatabaseIntegrityVerification.gs` | 41 | `assertDatabaseTransferAdmin_()` |  |
| `apiUpdateChildlessModuleProgress` | `Code.gs` | 3869 | `assertPrivilegedWbsRole_(pid, 'edit')`; `assertRecordProjectOwnership_(module, pid, 'Module')` |  |
| `apiUpdateProject` | `Code.gs` | 1144 | `assertPermission_('Projects', 'edit', projectId)`; `assertPermission_('WBS_Schedule', 'approve', projectId)` |  |
| `apiUpdateUser` | `Code.gs` | 316 | `assertAdministrator_()` |  |
| `apiUpsertEscalationItem` | `PmoEscalations.gs` | 334 | `assertPermission_('Projects', 'edit', targetPid)`; `assertPrivilegedManagementRole_(targetPid || null)` |  |
| `apiVoidWeeklyReport` | `Code.gs` | 5237 | `assertPermission_('Weekly_Reports', 'delete', pid)` |  |

## 3. Review conclusions

- **81 / 81** allowlisted names resolve to source functions.
- **80** have direct or delegated operation-level authorization checks.
- `apiLoginWithGoogleCredential` is the expected login entry point and does not require an existing session.
- The dispatcher authenticates non-login/non-logout operations; allowlisted direct calls are wrapped.
- Project-scoped reads/writes generally combine module/action permissions with Project_ID assignment and/or record ownership. WBS endpoints use the privileged WBS role helper or schedule-activity helper.
- Composite endpoints explicitly enumerate source modules; several return paths also apply permission-specific response filtering (e.g. Approvals in Project Overview, Financial/Procurement and Audit Logs in Executive Dashboard).
- `apiGetProjectRegisterData()` is a policy alignment item: it uses the Project_Register page-access gate, assigned-project filtering and WBS_Schedule.view checks, but does not explicitly check Projects.view. Because module Role_Permissions can further restrict access independently of the static page-role map, confirm whether this is intentional.
- Destructive database endpoints are administrator-gated but their feature flags and user-facing safety claims are inconsistent (see consolidated findings register).

## 4. Public/non-allowlisted route

`apiGetPublishedClientDeckByToken()` is a separate public token route, not one of the 81 private allowlisted APIs. It validates the 32-hex token, requires PUBLISHED status and sanitizes the deck payload. It reads Client_Presentations from the active spreadsheet. This route needs its own token revocation and database-context design.

## 5. Remaining limits

No Apps Script runtime, live Google Sheets, deployed code, browser or role-specific acceptance was performed. No tests were run. No application source or test was changed.
