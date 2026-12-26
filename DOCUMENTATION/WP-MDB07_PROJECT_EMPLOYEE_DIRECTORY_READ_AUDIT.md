# WP-MDB07 Project Employee Directory Read Audit

**Date:** 2026-12-26  
**Endpoint:** `apiGetProjectEmployeeDirectory(projectId)`  
**UI caller:** `loadResponsibleEmployeeOptions_(targetInput)` in `SOURCE_CODE/index.html`  
**Decision:** ALREADY PROJECT-CONTEXT-BOUND — no source conversion required.

## Scope and evidence

Static inspection covered the endpoint implementation in `SOURCE_CODE/Code.gs`, its lazy UI autocomplete caller and response validator in `SOURCE_CODE/index.html`, the typed context reader and project resolver in `SOURCE_CODE/MultiDatabaseAuthorization.gs`, and the existing F61 frontend API-alignment tests in `tests/wp_si07_frontend_api_alignment.test.js`.

## Findings

1. The endpoint rejects a blank Project_ID before creating or resolving a project context.
2. It obtains the request-scoped CENTRAL context and authenticated user context from `getOrCreatePmsCentralRequestContext_()`.
3. It calls `resolveProjectDatabaseContext_(centralContext, authenticatedUserContext, pid, 'Team_Workload', 'view')`. The resolver performs the CENTRAL-backed Team_Workload.view authorization/assignment checks and verifies the unique project registry, active/verified state, terminal provisioning evidence and PROJECT database binding before opening the selected PROJECT workbook.
4. It asserts the returned context is PROJECT and reads `Team_Workload` only through `getPmsContextTableRecords_(projectContext, 'Team_Workload')`. The typed reader checks that the table belongs to the PROJECT role manifest and validates the physical header contract. There is no active-workbook or client-supplied spreadsheet-ID fallback.
5. The result is filtered to the requested `Assigned_Project_ID` and excludes Cancelled, Released and Inactive assignments. Employee-name grouping occurs only inside this one Project response; it is not a cross-Project identity merge.
6. The response is a minimal autocomplete projection (name, employeeId, position), not a full workload record. It does not expose the employee's other Project assignments or central identity data.
7. The UI lazily calls the endpoint for text inputs whose metadata indicates a responsible/owner/person field. It validates the response envelope and required employee fields, checks that the selected Project still matches the request, clears stale suggestions on malformed responses, and permits retry after failure. Existing F61 tests cover identity-bound response validation, late-response isolation and malformed-envelope recovery.
8. The existing name-keyed grouping means two distinct people with the same normalized name within one Project collapse to one suggestion. This is inherited display/autocomplete behavior, not a cross-Project database-routing defect. No change is proposed in this bounded multi-database read audit; any correction would require a separate response/UI compatibility decision.

## Decision

No source or test conversion is needed. The endpoint already satisfies the MDB07 read-routing pattern for this single-Project use case. Do not create a duplicate conversion or alter generic readers. No permissions, schema, identity policy, UI behavior, or data were changed.

## Verification classification

- Static source and UI call-graph audit: completed.
- Existing F61 test source reviewed; tests were **not executed** in this audit.
- Native Node, GitHub Actions, Apps Script runtime, browser, live Sheets/Drive/Script Properties: not run.
- No live database read/write, migration, merge, deployment or cutover operation occurred.

## Next bounded action

Continue the one-endpoint-at-a-time audit of any remaining service that is not already context-bound. Keep portfolio-wide Team Workload and Executive Dashboard deferred until global employee identity and portfolio completeness/provenance contracts are resolved. Avoid repeating already-converted or already-context-bound endpoints.
