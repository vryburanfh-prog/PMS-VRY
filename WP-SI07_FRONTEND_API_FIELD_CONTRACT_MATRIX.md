# WP-SI07 Frontend–API Field-Level Contract Matrix

**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Basis:** current `index.html` call sites and server function signatures across Code.gs, Database.gs, DatabaseSchema.gs, DigestDispatchLedger.gs, ProgressMeasurement.gs and Security.gs.

This is a source-level working contract, not live acceptance. Requiredness is stated only where server code explicitly enforces it. `payload` fields not listed as required may be optional, defaulted, preserved, or conditionally required. A thrown validation/permission error is a failed server call; the UI must not treat it as success.

## 1. Frontend API inventory

| Domain | Method | Signature | UI calls | Source |
|---|---|---|---:|---|
| Project and portfolio | `apiGetProjectRegisterData` | `apiGetProjectRegisterData(filters)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetProjectOverviewData` | `apiGetProjectOverviewData(projectId)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetPortfolioData` | `apiGetPortfolioData(filters)` | 1 | `Code.gs` |
| Project and portfolio | `apiCreateProject` | `apiCreateProject(payload)` | 1 | `Code.gs` |
| Project and portfolio | `apiUpdateProject` | `apiUpdateProject(projectId, updates, reason)` | 1 | `Code.gs` |
| Project and portfolio | `apiArchiveProject` | `apiArchiveProject(projectId, archiveFlag, reason, restoreStatus)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetExecutiveDashboardData` | `apiGetExecutiveDashboardData(activeProjectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiGetProjectWbsAndSchedule` | `apiGetProjectWbsAndSchedule(projectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSetWbsRecordArchived` | `apiSetWbsRecordArchived(recordType, recordId, projectId, archiveFlag, reason)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiDeleteWbsRecord` | `apiDeleteWbsRecord(recordType, recordId, projectId, reason)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveMainWbs` | `apiSaveMainWbs(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveSubWbs` | `apiSaveSubWbs(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveActivity` | `apiSaveActivity(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiGetGanttAndBaselines` | `apiGetGanttAndBaselines(projectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiCreateProjectBaseline` | `apiCreateProjectBaseline(projectId, baselineName, remarks)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiRecalculateWeightedProgress` | `apiRecalculateWeightedProgress(projectId, newProgressMethod)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiUpdateLeafActivityProgress` | `apiUpdateLeafActivityProgress(projectId, subWbsId, updates)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiQuickUpdateGanttActivity` | `apiQuickUpdateGanttActivity(activityId, updates)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProjectControlRegistry` | `apiGetProjectControlRegistry(projectId, registryKey)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveProjectControlRecord` | `apiSaveProjectControlRecord(projectId, registryKey, payload)` | 1 | `Code.gs` |
| Project controls and reports | `apiDeleteProjectControlRecord` | `apiDeleteProjectControlRecord(projectId, registryKey, recordId)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProgressAndWeeklyReports` | `apiGetProgressAndWeeklyReports(projectId)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveProgressLog` | `apiSaveProgressLog(projectId, payload, applyToSchedule)` | 1 | `Code.gs` |
| Project controls and reports | `apiReviewProgressLog` | `apiReviewProgressLog(projectId, logId, decision, applyToSchedule)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveWeeklyReport` | `apiSaveWeeklyReport(projectId, payload)` | 1 | `Code.gs` |
| Project controls and reports | `apiDeleteWeeklyReport` | `apiDeleteWeeklyReport(projectId, reportId)` | 1 | `Code.gs` |
| Project controls and reports | `apiVoidWeeklyReport` | `apiVoidWeeklyReport(projectId, reportId, reason)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProjectModuleReportData` | `apiGetProjectModuleReportData(projectId, moduleKey)` | 1 | `Code.gs` |
| Project controls and reports | `apiExportScopedDatasetCsv` | `apiExportScopedDatasetCsv(datasetKey, projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetProjectEmployeeDirectory` | `apiGetProjectEmployeeDirectory(projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetTeamWorkloadData` | `apiGetTeamWorkloadData(projectId)` | 1 | `Code.gs` |
| People and administration | `apiSaveTeamWorkloadAssignment` | `apiSaveTeamWorkloadAssignment(projectId, payload)` | 1 | `Code.gs` |
| People and administration | `apiDeleteTeamWorkloadAssignment` | `apiDeleteTeamWorkloadAssignment(projectId, assignmentId)` | 1 | `Code.gs` |
| People and administration | `apiGetRoleAccessAdminData` | `apiGetRoleAccessAdminData(projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetUsersList` | `apiGetUsersList()` | 2 | `Code.gs` |
| People and administration | `apiToggleUserStatus` | `apiToggleUserStatus(userId, setActive, reason)` | 2 | `Code.gs` |
| People and administration | `apiAdminResetPassword` | `apiAdminResetPassword(userId, newPassword)` | 1 | `Code.gs` |
| People and administration | `apiUpdateUser` | `apiUpdateUser(userId, payload)` | 1 | `Code.gs` |
| People and administration | `apiCreateUser` | `apiCreateUser(userPayload)` | 1 | `Code.gs` |
| People and administration | `apiAdminDeleteUser` | `apiAdminDeleteUser(userId, confirmationText)` | 1 | `Code.gs` |
| Finance and procurement | `apiGetProcurementFinancialData` | `apiGetProcurementFinancialData(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiExportPhase10ReconciliationReport` | `apiExportPhase10ReconciliationReport(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiGetProjectReferenceNames` | `apiGetProjectReferenceNames(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiSaveProcurementItem` | `apiSaveProcurementItem(projectId, payload)` | 1 | `Code.gs` |
| Finance and procurement | `apiDeleteProcurementItem` | `apiDeleteProcurementItem(projectId, procurementId)` | 1 | `Code.gs` |
| Finance and procurement | `apiSaveFinancialItem` | `apiSaveFinancialItem(projectId, payload)` | 1 | `Code.gs` |
| Finance and procurement | `apiDeleteFinancialItem` | `apiDeleteFinancialItem(projectId, financialId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetAlertThresholdsData` | `apiGetAlertThresholdsData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetScheduleRiskData` | `apiGetScheduleRiskData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiBuildUnifiedPmoDigest` | `apiBuildUnifiedPmoDigest(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetPmoDigestDispatchLedger` | `apiGetPmoDigestDispatchLedger(activeProjectId,limit)` | 1 | `DigestDispatchLedger.gs` |
| PMO, digest and escalation | `apiReconcilePmoDigestDispatch` | `apiReconcilePmoDigestDispatch(requestKey,resolution,reason,evidenceReference)` | 1 | `DigestDispatchLedger.gs` |
| PMO, digest and escalation | `apiDispatchPmoDigestEmail` | `apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId, digestOptions, requestKey)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetDigestTriggerStatus` | `apiGetDigestTriggerStatus(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiSaveDigestTriggerConfig` | `apiSaveDigestTriggerConfig(payload, activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetEscalationsData` | `apiGetEscalationsData(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiUpsertEscalationItem` | `apiUpsertEscalationItem(payload, activeProjectId)` | 2 | `Code.gs` |
| PMO, digest and escalation | `apiGetSnapshotsAndTemplatesData` | `apiGetSnapshotsAndTemplatesData(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiCapturePmoSnapshot` | `apiCapturePmoSnapshot(payload, activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetCrossModuleWorkData` | `apiGetCrossModuleWorkData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetSystemReadinessStatus` | `apiGetSystemReadinessStatus(activeProjectId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetSessionContext` | `apiGetSessionContext()` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetBootstrapData` | `apiGetBootstrapData()` | 2 | `Code.gs` |
| Database, presentation and session | `apiCreateDatabaseBackupCopy` | `apiCreateDatabaseBackupCopy()` | 1 | `Code.gs` |
| Database, presentation and session | `apiCreateDatabaseTemplateCopy` | `apiCreateDatabaseTemplateCopy()` | 1 | `Code.gs` |
| Database, presentation and session | `apiRestoreDatabaseFromGoogleSheet` | `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiPreviewDatabaseRestoreFromGoogleSheet` | `apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiMigrateDatabaseSchemaV7` | `apiMigrateDatabaseSchemaV7(confirmationText)` | 1 | `Code.gs` |
| Database, presentation and session | `apiStartFreshDatabase` | `apiStartFreshDatabase(confirmationText)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetPresentationScopeOptions` | `apiGetPresentationScopeOptions(projectId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGenerateClientPresentation` | `apiGenerateClientPresentation(config)` | 1 | `Code.gs` |

## 2. Field-level mutation contracts

### Project / portfolio

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiCreateProject(payload)` | Fields: `Project_ID`, `Project_Name`, `Client`, `Project_Manager`, `Project_Category`, `Project_Description`, `Project_Location`, `Contract_Start_Date`, `Contract_Completion_Date`, `Actual_Start_Date`, `Actual_Completion_Date`, `Forecast_Completion_Date`, `Contract_Value`, `Approved_Budget`, `Currency`, `Priority`, `Project_Status`, `Project_Health`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Progress_Method`, `Rollup_Weight_Basis`, `WBS_Hierarchy_Depth`, `Project_Team`, `Remarks`. Direct progress overrides are rejected; progress method and roll-up basis are validated. | `Projects:create` + WBS edit; `Projects`, `Project_Assignments`. |
| `apiUpdateProject(projectId, updates, reason)` | Partial project updates + audit reason; server controls progress overrides and allowed project fields. | Project edit; `Projects`; ownership check. |
| `apiArchiveProject(projectId, archiveFlag, reason, restoreStatus)` | Explicit archive boolean, reason; restore status applies only to restore path. | Project lifecycle permission; `Projects` + audit. |
| `apiGetProjectRegisterData(filters)` / `apiGetPortfolioData(filters)` | Read filters include `includeArchived`; portfolio filters: `client`, `health`, `manager`, `priority`, `projectId`, `search`, `status`. | Portfolio/WBS view and assignment filtering; Projects plus portfolio source tabs. |

### WBS / schedule / progress

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveMainWbs(payload)` | Required `Project_ID`, nonblank `Module_Name`; update ID `Main_WBS_ID`; dates validated as pairs, duration nonnegative, progress bounded; weight change requires approval. | Privileged WBS create/edit; `Main_WBS`; existing hidden fields preserved. |
| `apiSaveSubWbs(payload)` | Required object and `Project_ID`; parent `Parent_Main_WBS_ID`; Activity identity/name; date/progress/execution checks; reparent and weight changes require approval. | Privileged WBS create/edit; `Sub_WBS`; record Project ownership. |
| `apiSaveActivity(payload)` | Task identity `Activity_ID`, `Project_ID`, `Sub_WBS_ID`; schedule dates/duration; dependency relation `Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`; progress/weight fields. Cross-Project Task move rejected; archived Task must be restored before editing; ambiguous legacy dependency changes rejected. | Schedule activity create/edit; `Activities`, `Schedule_Dependencies`; execution lock. |
| `apiSetWbsRecordArchived(...)` / `apiDeleteWbsRecord(...)` | Exact `recordType`, `recordId`, `projectId`, reason; archive intent for archive call. | Server validates type, permission and Project ownership; typed identity-bound result; WBS tables and dependent lifecycle records. |
| `apiCreateProjectBaseline(projectId, baselineName, remarks)` | Project ID, baseline name, optional remarks. | Baseline governance; `Baselines`. |
| `apiUpdateLeafActivityProgress(..., updates)` | `Actual_Progress`, `Status`, `Remarks`; percentage 0–100 and execution-mode constraints. | Progress/schedule edit; Activity/WBS records. |

### Project controls / Progress Logs / Weekly Reports

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveProjectControlRecord(projectId, registryKey, payload)` | Object payload; keys must belong to `getProjectControlFieldContract_(cfg)`; registry ID and Project ID are server-owned; WBS links validated. | Registry-specific create/edit; configured registry tab; shared mutation lock. |
| `apiDeleteProjectControlRecord(projectId, registryKey, recordId)` | Exact Project, registry and record identity. | Registry delete permission; typed `DELETED` result must match entity/record/Project. |
| `apiSaveProgressLog(projectId, payload, applyToSchedule)` | `Log_ID` on update; `Log_Date` defaults server-side; quantity, unit, measured progress and narrative validated; approved/rejected logs immutable; team members may edit only their own submitted logs. | Progress create/edit; `Progress_Updates`; optional explicit schedule application. |
| `apiReviewProgressLog(projectId, logId, decision, applyToSchedule)` | Exact log ID; decision enum; apply flag. | Reviewer authority; self-approval prohibited; cancellation/no-op must not mutate. |
| `apiSaveWeeklyReport(projectId, payload)` | `Report_ID` on update; period/content; `Corrects_Report_ID` must identify a voided report in same Project and cannot self-reference. | Weekly Reports create/edit + WBS view; `Weekly_Reports`; correction lifecycle lock. |
| `apiDeleteWeeklyReport(...)` / `apiVoidWeeklyReport(projectId, reportId, reason)` | Exact Project/report; void requires reason. | Delete/void governance; `Weekly_Reports`; void is retained state, not delete. |

### People / workload / finance / procurement

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveTeamWorkloadAssignment(projectId, payload)` | Required `Employee_Name`; optional identity/role/team/scope fields, `Main_WBS_ID`, `Sub_WBS_ID`, allocation percentage, dates/status/remarks. Numeric allocation validated; Project ID server-owned. | Team Workload create/edit; `Team_Workload`; shared execution lock. |
| `apiSaveProcurementItem(projectId, payload)` | `Procurement_ID` on update; `Item_Description`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, `Expected_Delivery_Date`, `Delivery_Status`, `Main_WBS_ID`, `Remarks`; numeric/date/reference validation. | Procurement create/edit; `Procurement`; Phase-10 lock. |
| `apiSaveFinancialItem(projectId, payload)` | `Financial_ID` on update; `Line_Item_Description`, `Cost_Category`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Financial_Status`, `Main_WBS_ID`, `Remarks`; numeric/balance validation. | Financial create/edit; `Financial_Monitoring`; Phase-10 lock. |
| `apiDeleteProcurementItem(...)` / `apiDeleteFinancialItem(...)` | Project + exact item ID. | Procurement/Financial delete permissions and record ownership. |

### PMO / digest / snapshots / escalations

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiBuildUnifiedPmoDigest(activeProjectId, options)` | Project scope + bounded digest options; server assembles preview. | Project view; scope-filtered cross-module reads. |
| `apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId, digestOptions, requestKey)` | Recipient, subject, options and stable request key; UI supplies empty body to request server-side generation. | Dispatch authorization; `PMO_Digest_Dispatches`; duplicate suppression and uncertain-outcome reconciliation. |
| `apiGetPmoDigestDispatchLedger(activeProjectId, limit)` / `apiReconcilePmoDigestDispatch(requestKey, resolution, reason, evidenceReference)` | Project scope + bounded limit; reconciliation requires exact key, allowed resolution, reason and evidence. | Read: Project view; reconcile: Project edit/admin governance; durable ledger. |
| `apiSaveDigestTriggerConfig(payload, activeProjectId)` | Config payload schedule/recipient/enabled fields; server normalizer validates. | Project digest administration; trigger config/status source. |
| `apiUpsertEscalationItem(payload, activeProjectId)` | Required `Title`; `Scope_Type` = `PROJECT` or `PORTFOLIO`; project scope needs `Project_ID`; portfolio scope uses normalized `Linked_Project_IDs`; severity/owner/status/dates/notes validated. | Project edit or privileged portfolio authority; `Escalations` + `Escalation_Project_Links`; lock. |
| `apiCapturePmoSnapshot(payload, activeProjectId)` | Project scope; optional exact `Idempotency_Key` max 200 characters; replay of same key returns prior record; same key with different scope conflicts. | Privileged management + Project edit; `PMO_Snapshots`, deterministic SHA-256 Snapshot_ID, `Request_Key`. |

### Database / presentation / user administration

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId)` / `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` | Source spreadsheet ID; schema/header/data preflight; backup-first restore. | Administrator-only; source/destination tabs and restore journal. |
| `apiMigrateDatabaseSchemaV7(confirmationText)` | Exact phrase `MIGRATE SCHEMA V7`; only recognized v6 header layouts. | Administrator-only; complete backup verified before first mutation; journal distinguishes NOT_APPLIED / PARTIAL_UNKNOWN / COMPLETE. |
| `apiStartFreshDatabase(confirmationText)` | Exact phrase `START FRESH`; destructive reset confirmation. | Administrator-only; backup-first; preserves protected identity/system data. |
| `apiGenerateClientPresentation(config)` | Project, selected focus/modules/WBS IDs, audience and presentation options; server validates selected identities and export scope. | Project edit + presentation export; `Client_Presentations`. |
| `apiCreateUser(userPayload)` / `apiUpdateUser(userId, payload)` | User identity, display name, role, auth mode and assignments; exact fields/uniqueness validated by server. | Users_Admin create/edit; `Users`, `Auth_Credentials`, `Project_Assignments`; last-Administrator protection. |
| `apiToggleUserStatus(userId, setActive, reason)` / `apiAdminResetPassword(userId, newPassword)` / `apiAdminDeleteUser(userId, confirmationText)` | User ID; explicit boolean/reason; password policy; exact delete confirmation. | Administrator-only; session revocation, auth/user tabs and audit. |

## 3. Cross-cutting rules

| Area | Contract |
|---|---|
| Identity / scope | Server resolves record identity and Project ownership; browser Project ID is never authorization. |
| Dates / duration | Valid date pairs, nonnegative durations; server timestamps are authoritative. |
| Progress | Percentages 0–100; progress method and roll-up basis are server-validated. |
| Numeric values | Workload, procurement and finance values must be finite and within server constraints; F02/F03 currency policy remains WP-FIN01. |
| Enums | Scope, decision, status, dependency and progress-method values must match supported server enums. |
| Mutation response | Require typed success and matching record/entity/Project identity where the UI contract specifies it. |
| Error handling | Validation/permission exceptions are failures; preserve user input and do not refresh as if successful. |
| Concurrency | Mutations use workflow-specific shared locks; digest/restore/migration uncertain states must not be blindly retried. |
| Audit | Admin, approval, delete/archive, reconciliation, restore and migration operations are audited where implemented. |

## 4. Remaining exactness checks before WP-SI07 exit

1. Enumerate every `CONTROLS_REGISTRY_CONFIG` registry field and requiredness against its UI form and `validateProjectControlRecord_` validator.
2. Complete exact Progress Log quantity/unit fields and Weekly Report period/content constraints from their validators and schema headers.
3. Enumerate all digest-trigger and presentation-config fields, enum values and maximum lengths.
4. Capture exact response property schemas for all 71 private API methods, especially read-model payloads, and standardize dispatcher failure envelopes.
5. Cross-check all field lists against schema-v7 ordered headers and import/restore preflight. No live spreadsheet changes are authorized by this document.

## 5. Dormant compatibility endpoints and residual limits

- Retain `apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId)` as a non-UI alias to canonical restore; no separate import implementation.
- Retain `apiSaveProjectWbsDepth(projectId, depth)` as a guarded fixed-depth compatibility endpoint returning `depth: 2, fixed: true`; do not reintroduce configurable depth in the active UI.
- Retention is a recommendation, not an owner-approved deprecation decision.
- Apps Script runtime, browser accessibility/responsiveness, live Sheets, actual identity/role enforcement, concurrent multi-user behavior, Drive backup/restore, email delivery, triggers, export/print rendering and operator acceptance remain unverified.

## 6. Exact Project Controls registry contracts

All registry payloads are allowlisted against the ordered header contract for their schema tab. The API generates the record ID and Project ID; those two values are not caller-authoritative. Existing fields omitted from an update are preserved. The server-enforced required fields and dynamic registry source tabs are:

| UI registry key | Schema tab | Generated ID | Explicitly required fields |
|---|---|---|---|
| Milestones | `Milestones` | `Milestone_ID` | `Milestone_Name` |
| Deliverables | `Deliverables` | `Deliverable_ID` | `Deliverable_Description` |
| Permits | `Permits` | `Permit_ID` | `Permit_Name`, `Government_Agency` |
| Risks | `Risks` | `Risk_ID` | `Risk_Description`, `Probability`, `Impact_Level` |
| Issues | `Issues` | `Issue_ID` | `Issue_Subject` |
| Repository | `Repository_Links` | `Repository_ID` | `Repository_Name`, `Repository_URL` |
| Approvals | `Approvals` | `Approval_ID` | `Approval_Description` |

Additional enforced value contracts:

- Enumerated fields: `Milestone_Status` = Pending / In Progress / Completed / Delayed / Missed; `Approval_Status` = Not Submitted / Under Internal Review / Submitted to Client / Approved / Approved with Comments / Rejected / Pending Submission / Submitted / Under Review / Approved with Conditions; `General_Status` = Not Started / In Progress / Submitted / Approved / Delayed / Closed; `Permit_Status` = Not Started / Preparing Docs / Submitted / Under Review / Approved / Issued / Expired / Rejected; `Current_Status` = Open / Mitigating / Monitoring / Escalated / Closed; `Issue_Status` = Open / In Progress / Escalated / Resolved / Closed; `Priority` = Low / Medium / High / Critical.
- Repository metadata: `Cloud_Storage_Provider` = Google Drive / SharePoint / OneDrive / Dropbox / Box / Other; `Access_Classification` = Internal Team / Client Shared / Confidential / Restricted / Public / Reference.
- Approval category: Design / Technical; Budget / Change Order; Schedule Baseline; Procurement / Award; Contractual; Other.
- Risk probability and impact are integers 1–5 when supplied. Risk rating is calculated server-side from these values; the client must not authoritatively set `Risk_Rating`.
- Date fields, when supplied, must be real calendar dates in `YYYY-MM-DD`: Baseline_Date, Forecast_Date, Actual_Date, Internal_Submission_Date, Client_Submission_Date, Actual_Submission_Date, Submission_Date, Expected_Approval_Date, Actual_Approval_Date, Validity_Start_Date, Expiration_Date, Target_Resolution_Date, Due_Date, Resolution_Date and Required_Approval_Date.
- Repository URLs must be valid HTTP or HTTPS URLs.
- WBS references must be active and belong to the same Project; Activity reference requires its parent Module; selected Activity must belong to that Module.

## 7. Exact Progress Log and Weekly Report contracts

### Progress Logs

Server-created record fields are: `Log_ID`, `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Log_Date`, `Quantity_Accomplished`, `Reported_Progress_Pct`, `Submitted_By`, `Submitted_By_Email`, `Approval_Status`, `Approved_By`, `Notes`, `Evidence_Reference`.

- Required scope: Project ID; at least a valid execution target consistent with the active hierarchy and measurement method.
- `Log_Date` defaults to the current script-timezone date when omitted.
- Quantity method requires a finite nonnegative cumulative `Quantity_Accomplished`, validated against the target's quantity baseline.
- Manual percentage and milestone methods require an explicit numeric `Reported_Progress_Pct` and supporting evidence (Evidence_Reference or Notes); method-specific validation applies.
- Task selection must match its actual Module/Activity parent; Activity-only logs are accepted only when that Activity has no active Tasks.
- A correction is a new log referencing `Correction_Of_Log_ID`, only for an Approved/Rejected original, with the same execution scope. Approved/Rejected logs are immutable.
- All new submissions are saved as `Submitted`; review and schedule application are separate permission-checked actions.

### Weekly Reports

Required: `Reporting_Week` and `Reporting_Period`; period consistency is validated. `Report_ID` identifies an update. Optional/source fields include `Main_WBS_ID`, `Ongoing_Activities`, `Accomplishments`, `Pending_Activities`, `Issues_Encountered`, `Mitigation_Measures`, `Next_Steps`, `Responsible_Team_Lead`, `Snapshot_Source`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Project_Status`, `Management_Attention_Required` and `Remarks`.

- Snapshot source is normalized; system-WBS snapshots derive progress from the authoritative WBS projection, while user-attested snapshots require finite 0–100 planned and actual percentages.
- A correction report may reference only a previously Voided report in the same Project and cannot self-reference.
- Submitted/Approved/Voided lifecycle rules prevent editing finalized reports; Approved reports require a correction, Voided reports remain historical, and only Draft reports may be permanently deleted.

## 8. Exact digest trigger and presentation option contracts

### Scheduled digest trigger configuration

Payload keys: `enabled` (boolean), `frequency` (`DAILY` or fallback `WEEKLY`), `hourOfDay` (integer 0–23, default 8), `recipients` (comma/semicolon/whitespace-separated email list, maximum 50 valid addresses), and `projectId` (optional explicit Project scope). Enabling requires at least one valid recipient. Only Administrators may configure scheduled triggers. Replacement trigger is created and its UID verified before config commit and stale-trigger cleanup; audit failure is surfaced as a saved-but-audit-failed state.

### Client presentation configuration

Payload keys: `projectId` (required), `focusScope` (OVERALL / WBS / PERMITTING / MILESTONES_DELIVERABLES / CUSTOM), `wbsIds` (array capped at 200, each ID must belong to the Project), `customModules` (WBS / PERMITS / MILESTONES / DELIVERABLES / RISKS), `audienceTone` (default Executive Steering Committee), `customPrompt` (maximum 4,000 characters) and `deckTitle` (maximum 200 characters). Server requires privileged management role, Project edit, Client Presentation Export permission, and view permissions for every source module required by the selected focus scope. Issues are included with the Risks source module. Unknown custom modules are filtered, not treated as new data sources.
