# WP-MDB07 — Cross-Project Team Workload and Executive Dashboard Audit

**Status:** Audited — deferred from single-Project conversion sequence  
**Date:** 2026-12-26  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Team Workload — `apiGetTeamWorkloadData(projectId)`

The endpoint is not a simple single-Project read. It returns the selected Project's assignment list and a cross-Project utilization roll-up across every Project visible to the caller. Its current source reads include CENTRAL `Projects`, PROJECT-owned `Team_Workload`, and PROJECT-owned `Module` / `Activity` WBS labels.

The current legacy `allWorkload` read assumes one workbook contains all Projects. In the multi-database model, Team_Workload is owned by each PROJECT database. A correct conversion therefore requires fan-out to every visible/assigned Project context, not just the selected Project context.

The resource roll-up groups employees by `(Employee_ID || Employee_Name).toLowerCase()`. Global Employee_ID uniqueness is not established, and Employee_Name is not a safe cross-Project identity key. A mechanical per-Project conversion could either undercount utilization or incorrectly merge different people.

**Decision:** do not convert this endpoint as a single-Project read and do not merge people by name. Defer until the cross-Project source coverage and employee identity contract are explicitly resolved.

## 2. Executive Dashboard — `apiGetExecutiveDashboardData(activeProjectId)`

The endpoint is also a multi-Project aggregation. Its current dependencies include CENTRAL Projects and PROJECT-owned Module/Activity/Task, Team_Workload, Progress_Updates, Weekly_Reports, Financial_Monitoring and Procurement_Logistics. It groups cross-Project workload using `Employee_ID || Employee_Name`.

The current implementation also uses legacy Phase 11 active-workbook readers and `getPhase10StorageContract_()`, which inspects the active workbook. Converting this dashboard requires explicit per-Project context fan-out, source coverage/failure behavior, project-local progress evidence, manifest-derived Phase 10 normalization contracts, and a safe employee identity strategy.

**Decision:** defer mechanical conversion. Do not source project-local tables from one workbook or silently publish partial portfolio totals.

## 3. Already context-bound read services

Static source review confirms the following endpoints already use typed CENTRAL/PROJECT contexts and the trusted resolver pattern; no changes were made in this audit:
- `apiGetProjectRegisterData()`
- `apiGetProjectWbsAndSchedule()`
- `apiGetGanttAndBaselines()`
- `apiGetProjectEmployeeDirectory()`
- `apiGetProjectReferenceNames()`

Their existing source and UI contracts were left untouched.

## 4. Operational boundary

This was a read-only source audit. No source changes, test changes, schema changes, live Google operations, migrations, merges, deployments or cutovers were performed.

**Next:** continue with shared typed-reader compatibility and the remaining bounded single-Project read services. Keep the two cross-Project dashboards deferred until identity and source coverage are settled.
