# WP-SI01 Source-Owned Tab Reader / Writer / Consumer Crosswalk

**Status:** Static source crosswalk complete; runtime and external/manual use remain unverified.  
**Date:** 2026-12-19  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source set inspected:** `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, `Presentation.html`.

## 1. Method and scope

This crosswalk combines:
- all 25 `DB_CONFIG.TABS` mappings in Database.gs;
- direct references to those constants in server functions;
- dynamic Phase 10/11/12/14/18/19/22 tab resolvers;
- the seven generic Project Controls registry configurations;
- the public Client Presentation token endpoint;
- UI calls in index.html and Presentation.html;
- generic Database.gs persistence and schema/import/reset consumers.

It is a complete **static source-level inventory of the identified principal readers, writers and consumers**. It is not a runtime trace of every indirect call or external/manual spreadsheet consumer. Apps Script dynamic behavior, third-party integrations and live workbook usage were not executed or observed.

## 2. Cross-cutting persistence and lifecycle paths

| Concern | Principal source functions | Tables / scope |
|---|---|---|
| Generic read | `getTableRecords_`, `getCachedTableRecords_` | Any configured core tab; cache only Role_Permissions and System_Settings |
| Generic write | `insertRecord_`, `insertRecords_`, `updateRecordById_`, `deleteRecordsByIds_` | Any configured core tab by physical header names |
| Audit | `writeAuditLog_` | Appends Audit_Logs for mutations, exports and recovery markers |
| Security context | `getCurrentUserContext_`, `buildAuthenticatedUserContext_`, `getEffectiveRolePermissions_` | Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments |
| Schema/template | `getPMSDatabaseSchema_`, `validatePMSDatabaseSchema_`, `createPMSDatabaseTemplateFromSchema_` | All 28 source-owned tabs |
| Import | `buildDatabaseImportPreflight_`, `apiPreviewDatabaseImportFromGoogleSheet`, `apiImportDatabaseFromGoogleSheet` | 25 configured DB_CONFIG.TABS; optional ancillary and workbook-only tabs excluded |
| Reset | `apiStartFreshDatabase` | Explicit 19-tab operational allowlist; sensitive auth/permission/settings/audit tables preserved; optional ancillary tables excluded |
| Project Controls registries | `CONTROLS_REGISTRY_CONFIG`, `apiGetProjectControlRegistry`, `apiSaveProjectControlRecord`, `apiDeleteProjectControlRecord` | Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals |
| Project report | `apiGetProjectModuleReportData` | Cross-module read consumer; selected module permissions and project scope apply |
| System readiness | `apiGetSystemReadinessStatus` | Read-only checks across source-owned tabs and audit state |

## 3. Core and application-owned tab crosswalk

| Physical tab | Principal readers | Principal writers / mutations | Main consumers and UI/API paths |
|---|---|---|---|
| `Users` | `getCurrentUserContext_`, `apiGetBootstrapData`, `apiGetUsersList`, `apiGetRoleAccessAdminData` | `apiCreateUser`, `apiUpdateUser`, `apiToggleUserStatus`, `apiAdminDeleteUser` | Authentication, Users Admin UI, employee directory and assignment resolution |
| `Auth_Credentials` | Password authentication, `apiGetUsersList`, user administration | `createPasswordCredential_`, `apiCreateUser`, `apiUpdateUser`, `apiAdminResetPassword`, `apiAdminDeleteUser` | Password login, reset, credential status and user access administration |
| `Auth_Sessions` | `findValidAuthSession_`, `getCurrentUserContext_`, session revocation paths | Login session creation, logout/revocation, `revokeUserAuthSessions_`, `apiAdminDeleteUser` | Authentication/session validation; no browser UI receives raw session rows |
| `Role_Permissions` | `getEffectiveRolePermissions_`, `buildAuthenticatedUserContext_`, `apiGetRoleAccessAdminData` via `resolvePhase12TabName_('roles')` | `seedDefaultPermissions_`, `applyManagementViewAllPagesPolicy_`, additive migration | Server permission ceilings, module/action authorization, Role Access Admin UI |
| `Project_Assignments` | `getUserAssignedProjectIds_`, bootstrap, Users Admin, Portfolio scope | `syncUserProjectAssignments_`, project creator assignment, user update/delete assignment reconciliation | Project visibility, user-project scope, Portfolio, project authorization |
| `Audit_Logs` | `getProjectPreArchiveStatusFromAudit_`, `getProgressLogApplicationAuditState_`, `apiGetSystemReadinessStatus` | `writeAuditLog_` from application mutations, export, import, archive, dependency, Progress Log, snapshot and presentation actions | Audit history, archive restore status, Progress Log idempotency/order, operational recovery |
| `System_Settings` | `apiGetBootstrapData`, `apiGetSystemReadinessStatus` | No direct application writer found in reviewed source | Approved non-sensitive bootstrap preferences (currently `enable_financial_module`); likely administrator/manual configuration |
| `Projects` | Project Register, Overview, Portfolio, Executive Dashboard, WBS, Gantt, report and reference APIs | `apiCreateProject`, `apiUpdateProjectLocked_`, `apiArchiveProjectLocked_`, WBS roll-up and archive state paths | Project Register, Overview, Portfolio, Executive Dashboard, Gantt, reports, snapshots and presentation scope |
| `Module` | Overview, WBS Schedule, Gantt, baselines, reports, project references, presentation generation | `apiSaveMainWbsLocked_`, archive/delete/reparent helpers, baseline/quick-update paths | Main WBS/Module level in the approved Project → Module → Activity → Task hierarchy |
| `Activity` | Overview, WBS Schedule, Gantt, baselines, reports, project references, presentation generation | `apiSaveSubWbsLocked_`, archive/delete/reparent helpers, Activity execution transition | Activity/Sub-WBS level; valid direct Module → Task paths remain supported |
| `Task` | Overview, WBS Schedule, Gantt, Progress Log, baseline, reports, presentation generation | `apiSaveActivityLocked_`, Task progress update, archive/delete, Activity reparent compensation, Progress Log apply | Task execution, effective progress/weight, orphan validation, Gantt and progress roll-up |
| `Schedule_Dependencies` | Dependency projection, WBS Schedule, Gantt, baseline capture | `apiSaveActivityLocked_` dependency sync, delete/reconciliation helpers | Canonical predecessor/successor relationship; Task predecessor columns are compatibility mirrors |
| `Project_Baselines` | `apiGetGanttAndBaselines` | `apiCreateProjectBaselineLocked_` | Gantt baseline comparison and revision history |
| `Progress_Updates` | `apiGetProgressAndWeeklyReports`, `apiGetProjectModuleReportData`, WBS delete preflight | `apiSaveProgressLogLocked_`, `apiReviewProgressLogLocked_` | Daily Progress Log UI, approval/review, explicit apply to Task/leaf Activity, weekly/report consumers |
| `Milestones` | Project Overview/Portfolio, schedule risk, Escalations, presentation scope/generation, project report | Generic Project Controls registry save/delete | Milestones registry, project KPIs, risk/alert/presentation consumers |
| `Deliverables` | Project Overview/Portfolio, schedule risk, Escalations, presentation scope/generation, project report | Generic Project Controls registry save/delete | Deliverables registry, project KPIs, risk/alert/presentation consumers |
| `Permits` | Portfolio, schedule risk, Escalations, presentation scope/generation, project report | Generic Project Controls registry save/delete | Permits registry, project KPIs, risk/alert/presentation consumers |
| `Risks` | Project Overview/Portfolio, schedule risk, Escalations, presentation scope/generation, project report | Generic Project Controls registry save/delete | Risks registry, project health, alert and presentation consumers |
| `Issues` | Project Overview/Portfolio, presentation generation, project report | Generic Project Controls registry save/delete | Issues registry, project health, presentation and report consumers |
| `Repository_Links` | Project module report and registry read | Generic Project Controls registry save/delete | Repository registry and project report; no separate dashboard roll-up identified |
| `Weekly_Reports` | `apiGetProgressAndWeeklyReports`, Project Overview, Executive Dashboard, project report | `apiSaveWeeklyReport`, `apiDeleteWeeklyReport` | Weekly Report UI, Overview narrative, Executive Dashboard and canonical CSV/print consumers |
| `Team_Workload` | Portfolio, reference names, employee directory, workload, Executive Dashboard, Alert Thresholds, Escalations, report | `apiSaveTeamWorkloadAssignment`, `apiDeleteTeamWorkloadAssignment` | Workload UI, employee assignment, allocation KPIs and cross-module alerts |
| `Approvals` | Portfolio and project module report; registry read | Generic Project Controls registry save/delete | Approvals registry and Portfolio/project report consumers |
| `Procurement_Logistics` | Phase 10, Portfolio, Executive Dashboard, Alert Thresholds, Escalations, readiness, scoped CSV/reconciliation export, project report | `apiSaveProcurementItem`, `apiDeleteProcurementItem` | Procurement UI, finance/procurement summary, alerts, report and export |
| `Financial_Monitoring` | Phase 10, Portfolio, Executive Dashboard, Alert Thresholds, Escalations, readiness, scoped CSV/reconciliation export, project report | `apiSaveFinancialItem`, `apiDeleteFinancialItem` | Financial UI, canonical committed aggregation, project/portfolio summary, PMO Digest and snapshots |
| `Escalations` (optional) | `readPhase18RowsSafe_`, `apiGetEscalationsData` | `apiUpsertEscalationItem`, `ensurePhase18Sheet_` | Escalations UI, Dashboard/Alert/Digest/Snapshot consumers; lazy-created Phase 18 table |
| `PMO_Snapshots` (optional) | `readPhase19RowsSafe_`, `apiGetSnapshotsAndTemplatesData` | `apiCapturePmoSnapshot`, `ensurePhase19Sheet_` | PMO snapshot history, report templates, current project/portfolio snapshot metrics; lazy-created Phase 19 table |
| `Client_Presentations` (optional) | `readSheetObjectsSafe_`, `apiGetPresentationScopeOptions`, `apiGetPublishedClientDeckByToken` | `apiGenerateClientPresentation`, `ensureClientPresentationsSheet_` | Client Presentation UI and Presentation.html; published bearer-token endpoint is the documented public exception |

## 4. Dynamic resolver crosswalk

| Resolver | Tables | Principal readers / consumers |
|---|---|---|
| `resolvePhase10TabName_` | Procurement_Logistics, Financial_Monitoring | Phase 10 Financial/Procurement API and reconciliation |
| `resolvePhase11TabName_` | Procurement_Logistics, Financial_Monitoring, Weekly_Reports, Team_Workload, Projects, Audit_Logs | Executive Dashboard, Project Overview/report, safe canonical readers |
| `resolvePhase12TabName_` | Role_Permissions, Users, Team_Workload, Procurement_Logistics, Financial_Monitoring, Projects | Role Access Admin and scoped CSV export |
| `resolvePhase14TabName_` | Procurement_Logistics, Financial_Monitoring, Team_Workload, Projects | Alert Thresholds and downstream Digest/Snapshot |
| `resolvePhase15TabName_` | Module, Activity, Task, Milestones, Deliverables, Permits | Schedule Risk and Cross-Module Work |
| `resolvePhase18TabName_` | Escalations | Phase 18 ensure/read/upsert |
| `resolvePhase19TabName_` | PMO_Snapshots | Phase 19 ensure/read/capture |
| `CLIENT_DECKS_SHEET_` | Client_Presentations | Phase 22 ensure/read/generate/published token read |

## 5. UI and presentation consumers

- `index.html` calls the project, WBS, Gantt, baseline, progress, weekly report, Project Controls registry, workload, Procurement/Financial, Executive, Alert, Schedule Risk, Digest, Escalation, Snapshot, system-readiness, presentation and user-admin APIs listed above.
- `Presentation.html` calls `apiGetPublishedClientDeckByToken` using the published share token.
- The public `?page=deck&token=...` / `action=getDeck&token=...` route is an intentional bearer-token exception. It is not a general database API; token format and PUBLISHED status are checked before returning a deck snapshot.

## 6. External/manual use uncertainties

1. `Roles` and `Import_Export_History` exist in the supplied workbook but no application reader/writer/creation path was found. They remain workbook-only and must be preserved.
2. `System_Settings` has an application reader but no direct writer in the reviewed source; administrator/manual/external updates may exist.
3. Actual active bound spreadsheet headers, row coexistence, manual edits, formulas, protections and external connectors were not inspected.
4. Generic Spreadsheet edits outside Apps Script are not serialized by ScriptLock and may race with application operations.
5. The three optional ancillary tables are lazily created; the supplied workbook did not contain all three.
6. Start Fresh clears only its explicit 19-tab allowlist; the optional ancillary preservation policy remains unchanged.
7. The public Client Presentation token route is intentionally accessible to anyone holding a valid published token; share-token secrecy/revocation remains an operational control.

## 7. Exit-gate disposition

This satisfies the static source-level inventory requirement in Section 5 of the approved recovery plan. It does not claim live/external consumer completeness. The remaining Progress Log apply and User CRUD recovery procedure is documented separately in `WP-SI01_MUTATION_RECOVERY_CROSSWALK.md`.
