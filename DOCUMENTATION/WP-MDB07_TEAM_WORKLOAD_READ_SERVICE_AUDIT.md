# WP-MDB07 — Team Workload Read-Service Dependency Audit

**Status:** Audited — conversion blocked pending identity contract  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetTeamWorkloadData(projectId)`

## 1. Current behavior

The existing read endpoint returns:
- assignments for the selected Project_ID;
- a deduplicated `resourceRollup` across all projects visible to the current role;
- Module and Activity labels for the selected project;
- Team Workload capability flags.

The current resource aggregation reads every legacy Team_Workload row, filters to visible projects, then groups by:
`(Employee_ID || Employee_Name).toLowerCase()`.

It subsequently combines active allocation percentages, assignment counts, project IDs, and assignment details under that cross-project person key.

## 2. Multi-database identity risk

The accepted architecture has not proven that `Employee_ID` is globally unique across project databases. A local Employee_ID can therefore collide between two projects. Falling back to Employee_Name is also not a valid identity rule and can merge different people with the same name. The accepted cross-database record identity is project-scoped; no global person-identity registry or approved stable Person_ID is currently part of the target schema.

Directly replacing the legacy reads with project-context reads while preserving the existing grouping would risk combining unrelated people and utilization values across projects. Changing the key to `Project_ID + Employee_ID` would avoid collisions but change the meaning of the current cross-project utilization rollup and potentially UI expectations.

## 3. Decision

**Do not convert this endpoint in the current increment.** Keep it on the legacy read path until a separate accepted identity decision establishes one of:
- proven global Employee_ID uniqueness with evidence and governance; or
- an approved stable global Person_ID and authoritative mapping; or
- an explicitly accepted project-local identity model with a revised utilization aggregation contract and UI semantics.

Do not use Employee_Name as a cross-project identity. Do not create a central employee registry or schema extension as an incidental part of this endpoint conversion.

## 4. Verification

Read-only source inspection confirmed the cross-project key and grouping behavior. No source modification, test modification, database operation, schema change or UI change was made to this endpoint.

This is an explicit blocker, not a failed implementation. Revisit only after the person-identity contract is separately decided and accepted.
