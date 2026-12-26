# WP-MDB07 — Read-Only Endpoint Candidate Screening

**Status:** Static dependency screening complete; no additional endpoint selected  
**Date:** 2026-12-26  
**Branch:** `pms-multidb/project-isolated-databases`  
**Authority:** MDB03 endpoint/storage authorization findings and MDB06 portfolio aggregation/security decisions

## 1. Purpose

After three narrow read-only service pilots, screen the next candidate endpoints without prematurely converting multi-source or portfolio-wide services. This is a static source review only. No source endpoint was changed by this screening.

## 2. Candidate assessment

| Candidate | Current direct sources / behavior | Risk / dependency | Disposition |
|---|---|---|---|
| `apiGetProjectOverviewData(projectId)` | CENTRAL Project profile plus Module, Activity, Task, Deliverables, Risks, Issues, Milestones, Weekly_Reports and Approvals (10 source tables); composite source-permission check; 15 KB function body and several roll-up/approval helpers | Cross-module permissions and approval/report semantics; hidden helper dependencies must be traced individually. Not a bounded single-permission service. | Defer; do not partially convert. |
| `apiGetTeamWorkloadData(projectId)` | Projects, Team_Workload, Module and Activity; constructs project-wide employee utilization across visible projects. Employee key is `Employee_ID || Employee_Name`. | MDB06 has not proven global Employee_ID uniqueness and explicitly prohibits cross-project merging by Employee_Name. A project-local conversion would change the meaning of the portfolio-wide roll-up; leaving legacy cross-project rows in place risks mixing project databases. | BLOCKED pending separately authorized global Employee_ID uniqueness/stability evidence and a portfolio aggregation design. |
| `apiGetProjectRegisterData(filters)` | Reads all Module, Activity and Task rows plus central Projects; iterates projects and invokes per-project WBS permissions/progress calculations. | Requires multi-project registry fan-out, per-project authorization, common watermarks and completeness behavior. A subset-only result or partial project read must not be presented as a complete portfolio register. | Defer to the portfolio read-model/aggregation increment; not a single-project pilot. |
| `apiGetScheduleRiskData(filters)` | Uses composite permissions and `safePhase15Rows_` across Projects, Activity/WBS, Task, Milestones, Deliverables and Permits. | The safe Phase 15 source adapters and project ownership of aliases need a separate helper-level audit before routing. | Defer pending a complete helper/source map. |

## 3. MDB06 decision gates carried forward

- Do not merge personnel across projects by Employee_Name.
- Treat global Employee_ID uniqueness and stability as NOT PROVEN until a complete authorized source audit establishes it.
- Portfolio denominators include all authorized/visible projects; missing or unavailable sources cannot be silently omitted or treated as zero.
- Preserve explicit PARTIAL / UNAVAILABLE / STALE / INCOMPATIBLE_SCHEMA coverage semantics where the accepted portfolio model requires them.
- Project data remains locally owned; cross-database record identity remains Project_ID + Entity_Type + Record_ID.
- Central authorization must precede PROJECT registry detail access and PROJECT database open.

## 4. Existing bounded pilots

The following current read-only pilots remain the reference pattern for a single-project service:
1. `apiGetProjectEmployeeDirectory(projectId)`: `Team_Workload.view`; reads PROJECT `Team_Workload`.
2. `apiGetGanttAndBaselines(projectId)`: `Gantt_Chart.view`; central Projects plus PROJECT Module/Activity/Task/Progress_Updates/Schedule_Dependencies/Project_Baselines.
3. `apiGetProjectWbsAndSchedule(projectId)`: `WBS_Schedule.view`; central Projects plus PROJECT Module/Activity/Task/Schedule_Dependencies/Progress_Updates.

All three resolve the server-selected PROJECT context and have two-project local-ID collision coverage. The Gantt and WBS endpoints inject PROJECT-local progress evidence into the shared projection; they do not issue a second hidden global Progress_Updates read.

## 5. Next step recommendation

Do not convert any of the four screened candidates in this increment. The next bounded piece of work should be a **static design/audit of the legacy RPC authentication gateway transition** or a narrowly selected read-only endpoint whose storage, permission and helper dependencies are fully local to one project. The gateway transition and another endpoint conversion must not be performed together.

No native Node run, Apps Script execution, browser test, GitHub Actions run, live Google resource access, migration, merge, deployment or cutover was performed.
