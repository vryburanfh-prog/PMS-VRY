# WP-CR03 — Frontend / Backend / API Contract Reconciliation

**Programme:** Production Cutover & Readiness Diagnostics  
**Status:** Readiness endpoint contract reconciled and exact-head regression verification completed  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope classification:** Bounded API contract reconciliation for the existing Production Cutover & Readiness Diagnostics feature.

## 1. Objective and scope boundary

WP-SI07 previously completed the broad application-wide frontend/API inventory and source-level request/response reconciliation. WP-CR03 reuses that evidence rather than repeating the 71-method audit or inventing new findings.

This work package reconciles the expanded `apiGetSystemReadinessStatus(activeProjectId)` response introduced by WP-CR01/WP-CR02 against its exact frontend consumer.

Included:
- Optional Project request context and server-side authorization.
- Spreadsheet/schema/trigger read-only dependencies.
- Backend response field names, types, nullability and cross-field invariants.
- Frontend response validation, rendering, checklist generation and failure handling.
- Stale Project/request callback behavior.
- Focused contract regression tests and API matrix addendum.

Excluded:
- Re-audit of the complete 71-method application API inventory already closed under WP-SI07.
- Any change to business API behavior outside System Readiness.
- Live Apps Script execution, live Google Sheets inspection, browser/accessibility/mobile acceptance, identity/role runtime tests, trigger execution, deployment, merge or production cutover.

## 2. Request contract

**Endpoint:** `apiGetSystemReadinessStatus(activeProjectId)`

- `activeProjectId` is optional. Blank means global management context.
- Backend requires the privileged management role and `Projects.view`; a supplied Project ID is checked against the caller's assignment scope.
- The endpoint performs read-only reads of the master spreadsheet metadata, canonical schema, sheet inventory, first-row headers and current-user-visible project triggers.
- It does not create tabs, migrate headers, repair rows, write audit entries or modify workbook state.

## 3. Response contract

### 3.1 Envelope and identity

- `success: true`
- `spreadsheetName`, `spreadsheetId`, `userEmail`, `role`
- `isGlobalViewer`, `assignedProjectsCount`, `totalSheetsInWorkbook`

### 3.2 Canonical schema result

- `schemaVersion`, `totalSchemaTabs`
- `schemaValid`
- `missingCriticalTabs`, `missingRequiredTabNames[]`
- `missingOptionalTabs`, `missingOptionalTabNames[]`
- `headerIssueTabs`
- `headerMismatchDetails[]`: `tab`, `expectedHeaderCount`, `actualHeaderCount`, `missingHeaders[]`, `extraHeaders[]`, `orderMismatch`
- `duplicateHeaderDetails[]`: `tab`, `headers[]`
- `blankHeaderDetails[]`: `tab`, `columns[]`
- `extraWorkbookTabs`, `extraWorkbookTabNames[]`
- `tabChecks[]`: `key`, `tabName`, `label`, `critical`, `present`, `headersMatch`

Invariants:
- `missingCriticalTabs === missingRequiredTabNames.length`.
- `missingOptionalTabs === missingOptionalTabNames.length`.
- `extraWorkbookTabs === extraWorkbookTabNames.length`.
- The unique union of header mismatch, duplicate-header and blank-header tab names equals `headerIssueTabs`.
- `schemaValid` is true exactly when there are no missing required tabs and no header-issue tabs. Missing optional tabs and extra workbook tabs are informational, not schema failures.
- Missing-tab name arrays must agree with the corresponding required/optional entries in `tabChecks`.
- Header-issue detail must reference a present schema tab whose `headersMatch` value is false.

### 3.3 Trigger inventory

- `triggerCheckAvailable: true` requires `activeProjectTriggers` to be a non-negative integer.
- `triggerCheckAvailable: false` requires `activeProjectTriggers: null`.
- The list is limited to triggers visible to the current user. It is not represented as a project-wide inventory across all users and does not verify trigger execution.

## 4. Frontend consumer reconciliation

| Consumer | Contract behavior |
|---|---|
| `openCutoverReadinessModal()` | Sends the selected Project ID; increments a request sequence; ignores stale responses and responses for a Project that is no longer selected. |
| `isConfirmedSystemReadinessResponse_()` | Fails closed on missing fields, wrong types, invalid nullability, duplicate tab keys, mismatched counts/names, inconsistent schema status or header-detail/tab-check disagreement. |
| `renderCutoverReadinessContent_()` | Renders structural status only, all canonical tabs, exact header exceptions, informational extra tabs, and current-user trigger count/unavailable state. |
| `buildCutoverChecklistText_()` | Copies the same structural counts and exceptions while keeping operational acceptance items explicitly unchecked. |
| Failure callback | Displays an escaped error message. Stale failures and Project-context changes cannot overwrite the current panel. |

All header names and workbook tab names are escaped before HTML rendering. The frontend does not infer that a structurally valid database is production-ready.

## 5. Source changes and tests

- Backend: `SOURCE_CODE/Code.gs` returns the expanded schema details and nullable trigger state.
- Frontend: `SOURCE_CODE/index.html` validates cross-field consistency before rendering.
- Tests: `tests/production_readiness_diagnostics.test.js` now exercises the actual frontend response validator against a valid response and deliberately inconsistent schema/header/missing-tab summaries.
- Existing Database Schema Regression workflow is reused; no additional workflow was created.

## 6. Verification boundary

The broad application API inventory and prior nested consumer review are inherited from WP-SI07 and remain source-level evidence. The new tests establish the readiness endpoint's mock/source contract only. They do not establish live Apps Script response behavior, real user role context, actual Google Sheets headers, browser rendering or trigger execution.

## 7. Exit criteria

- [x] Existing WP-SI07 API inventory reused; no duplicate 71-method audit.
- [x] Readiness request, authorization and Project-scope behavior reconciled.
- [x] Backend response fields and types documented.
- [x] Frontend validator checks cross-field consistency and fails closed.
- [x] Trigger count nullability and current-user visibility scope documented.
- [x] Stale success/failure callback behavior reconciled.
- [x] Focused contract regression added.
- [x] Exact-head Database Schema Regression passes (run 51218254065; 60/60 passed, 0 failed, 0 skipped).
- [x] API contract matrix and tracking records updated with final evidence.

## 8. Exit conclusion

The readiness endpoint and its frontend consumer now share a stricter typed contract. The UI rejects internally inconsistent response summaries rather than rendering a misleading structural status. WP-CR03 is closed at source/contract and regression level. Database Schema Regression passed 60/60 (run 51218254065); the associated Progress Log Lifecycle Governance Regression also passed (run 51218254013). The existing WP-SI07 application-wide API inventory remains closed and was not repeated. No live operational acceptance is claimed.


Source/test checkpoint details:
- Backend response details: `2e6c734b0a941fa0b33a13efd9d62884bbcc9aed`
- Frontend header exception UI: `99b110ecd0b113c8d439c1a09a5dc3e2eda8fbb5`
- Frontend contract consistency: `e953f5653082da568336c29125243d6f9993c850`
- Regression contract tests: `2e485fc90183c685f30828e58e62d4787e3f65f2`
- Database Schema Regression: run `51218254065`, 60/60 passed, 0 failures/skips.
- Progress Log Lifecycle Governance Regression: run `51218254013`, success.
