# WP-SI02 Exit-Gate Audit — 2026-12-19

## 1. Purpose and decision

This document records the source-level exit position after implementation of the user-approved WP-SI02 decisions D01–D16 and completion of the final cross-suite source/mock CI reruns.

**Decision: WP-SI02 remains In Progress.** The approved D01–D16 implementation and its source/mock regression gate are complete, but three explicit residual matters remain. This document does not authorize additional source, schema, data, restore-scope or export-contract changes.

## 2. Exit-gate register

| Gate | Evidence / current position | Status |
|---|---|---|
| Schema-v2 field inventory | 28/28 source-owned tabs and 421/421 fields inventoried in the six field-contract inventories and coverage matrix. | Complete |
| Supplied workbook reconciliation | 27 shared tabs / 408 headers have exact ordered-name parity with the source manifest; optional PMO_Snapshots is absent. Workbook-only Roles and Import_Export_History remain uncertain. | Complete for supplied sample; external use unknown |
| Relationship inventory | First-pass relationship matrix covers all 28 manifest tabs, including direct Module→Task, three Progress_Updates target modes, dependencies, assignments, Project Controls, Procurement/Financial and ancillary references. | First pass complete; external/manual consumers not established |
| Approved D01–D16 implementation | Recorded in WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md. D01–D16 source implementation is complete, with explicit partial/compatibility behavior retained where documented. | Complete at source level |
| Cross-suite source/mock CI | WP-SI01 Consolidated Regression run 50490145974: success; Project Progress and Client Presentation Security Regression run 50490146021: success; WP-SI02 Source Integrity Regression run 50489830696: success. | Complete |
| External/manual workbook consumers | Repository and supplied sample cannot establish whether other workbooks, manual formulas, scripts, exports or external processes consume workbook-only tabs or legacy fields. No such external workbook was inspected. | Open — evidence unavailable |
| D10 / D17 full restore scope | Full 28-tab / 421-field application-owned restore is implemented at source level; optional ancillary tabs are included and workbook-only tabs are preserved. | Complete at source/mock level; live restore excluded |
| SI02-F20 / D18 scoped CSV contract | Exact supported keys only; unknown keys rejected, valid empty exports preserved, read/permission failures surfaced, audit uncertainty explicit. | Complete at source/mock level |

## 3. Approved implementation summary

The D01–D16 implementation includes schema-v2 Schedule Risk mappings and Task coverage; fail-closed aggregate availability; Project Controls and Team_Workload validation; Progress/WBS permission enforcement; Weekly Report validation/export parity; server-derived Digest dispatch; trigger replacement and scheduled audit controls; ancillary header/recovery and snapshot idempotency; import semantic checks; Start Fresh journaling and recovery behavior; audit redaction; canonical assignment status; preserved Activity predecessor/legacy WBS semantics; Client Presentation generation integrity; and HTML output encoding.

Important field semantics remain unchanged:
- Activity has Baseline_Finish_Date and Actual_Finish_Date only; it has no Forecast_Finish_Date.
- Task has Forecast_Finish_Date and Baseline_Finish_Date.
- Procurement Manufacturing_Status and Logistics_Status remain distinct; neither is inferred to be Delivery_Status.
- Financial committed amount uses the approved Committed_Amount / legacy Committed_Cost contract; unavailable is not coerced to zero.
- Direct Module→Task and the approved Task/Activity execution semantics remain supported.

## 4. Residual risk and decision boundaries

### 4.1 External/manual consumers

Classify unverified external/manual usage as **Unknown**, not None. Do not remove, rename, repurpose or rewrite workbook-only tabs, legacy fields, aliases or historical values on the basis of repository inspection alone.

### 4.2 Full restore

Do not describe the current 25-table importer as a complete spreadsheet restore. The existing full spreadsheet backup and the importer's configured replacement scope are different capabilities. A full 28-tab restore requires a separate evidence-backed design, explicit approval, deterministic source-only tests and a documented recovery contract before implementation. Do not execute backup/import/restore operations against live data during this programme.

### 4.3 SI02-F20

Do not change unknown CSV dataset-key behavior in this pass. A separate decision must authorize rejecting unsupported keys and defining the read-error response contract.

## 5. Acceptance boundary

The passing workflows establish source/mock regression only. They do not establish active Google Sheets headers or rows, live workbook consumer behavior, Apps Script runtime, browser acceptance, account identity/roles, email delivery, trigger execution, import/restore, Start Fresh or production acceptance.

No live Sheet operation, schema/header migration, historical rewrite, backup/import/restore, Start Fresh, trigger execution, email dispatch, deployment, merge, paid service or destructive test was performed for this exit review.

## 6. Next action

Keep WP-SI02 In Progress for the remaining external/manual workbook consumer evidence gate. D17 and D18 are now approved and implemented at source/mock level. External/manual workbook consumers remain Unknown unless the user supplies additional evidence. Do not start WP-SI03 until WP-SI02 has a recorded exit decision or the programme owner explicitly changes the sequence.

## 7. Source checkpoint

- Repository: `vryburanfh-prog/PMS-VRY`
- Branch: `pms-modernization/workspace-actions-and-compact-forms`
- Documentation checkpoint before this audit: `0754fe58bd9f3aa53e742409c2f8c0116ea4af16`
- CI-tested source/mock checkpoint for the final reruns: `8210de7a8b591d2f1751be2b21aad3f5e91ac3ba`
- The five commits between those checkpoints changed tracking/implementation documentation only; no application source, test or workflow files changed.


## 8. Follow-up proposal prepared — 2026-12-19

WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md was approved by the user for both D17 and D18 on 2026-12-19. Both are implemented at source/mock level and verified by the CI runs recorded in section 9. External/manual workbook consumer use remains Unknown.


## 9. D17 / D18 implementation and verification — 2026-12-19

Both D17 (full 28-tab restore) and D18 (strict scoped CSV contract) were explicitly approved by the user. Implementation is recorded in WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md and WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md.

- D17 now restores all 28 schema-v2 application-owned tabs / 421 ordered fields. Missing optional/lazy application tabs on either side block restore. Workbook-only Roles and Import_Export_History and unrelated destination tabs are preserved. Full backup must be re-opened through Drive before writes; per-tab start/completion audit entries and RST operation metadata support controlled recovery. The operation is sequential and non-atomic.
- D18 accepts only exact portfolio/workload/procurement/financials keys, rejects unknown/padded/case-mismatched keys, preserves valid empty datasets, propagates read/permission errors, and returns explicit uncertain non-download status if audit persistence fails after serialization.
- Explicit Restore API endpoints are available; former Import API names remain backward-compatible aliases.

Source/mock verification at commit 606693af12dc5ecf1a526373c57b32ac4e19664d:
- WP-SI02 Source Integrity Regression run 50493238453: success, 126/126.
- Database Import Preflight and Recovery Regression run 50493238509: success, 14/14.
- WP-SI01 Consolidated Source Regression run 50493238477: success, 230/230.
- Project Progress / Client Presentation Security run 50493238441: success.
- WBS Consumer Parity run 50493238408: success.
- WBS Leaf run 50493238375: success.
- Dependency and Archive Recovery run 50493238366: success.
- Weekly Report Contract run 50493238473: success.

All are free GitHub Actions source/mock checks. No live Sheets/Drive operations, runtime/browser/identity acceptance, backup/import/restore/Start Fresh, trigger execution, email, deployment or merge occurred. External/manual workbook consumers remain Unknown; WP-SI02 is not yet closed.



## 10. External consumer-integrity review — user confirmation and source audit (2026-12-19)

The programme owner supplied the following explicit external-consumer inventory:
- External Excel workbooks: **No**.
- External scripts/automations: **No**.
- External dashboards/reports: **No**.
- Manual copying/reporting into other files or templates: **No**.
- External use of workbook-only `Roles` and `Import_Export_History`: **No**.
- Additional details: none supplied.

This closes the user-confirmation portion of the external/manual consumer gate. It is recorded as **User-confirmed: no known external consumers**, not as a universal technical proof that no undocumented copy or integration exists.

Repository-side inspection at branch HEAD `e7db6403234b67733bb28f17f6a6dd4374a36032` covered `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, and `Presentation.html`. Spreadsheet I/O calls are in the Apps Script server files; the two HTML pages contain no direct SpreadsheetApp/sheet I/O calls. The schema documents 28 application-owned tabs / 421 ordered fields. `Roles` and `Import_Export_History` are not in the application schema/config and no application reader/writer path for them was found in the inspected files. Internal consumers include the app's WBS, portfolio, project overview, Gantt/baseline, weekly report, PMO, procurement/financial, presentation, import/restore and scoped CSV APIs. This is an application-source audit, not an external system scan or live workbook inspection.

### Superseding status correction
D17 and D18 were subsequently approved and implemented at source/mock level. Therefore older statements in this audit that D10 is still a 25-tab-only import gap or that SI02-F20 remains deferred are historical and superseded by the D17/D18 implementation evidence in the implementation log and follow-up proposal. Current source behavior is the 28-tab / 421-field restore contract and strict four-key CSV contract. No live Sheets/Drive operation was performed.

**Consumer gate disposition:** user confirmation complete; bounded repository-side inspection complete; no known external/manual consumer identified. Keep live runtime/browser/identity and production acceptance explicitly out of scope. A formal WP-SI02 exit decision is still required; do not start WP-SI03 automatically.


## 11. Formal WP-SI02 exit decision — approved by programme owner (2026-12-19)

**Decision: WP-SI02 is formally CLOSED** at the documented source/mock acceptance level. The programme owner explicitly approved closure and authorized continuation to the next package.

Closure basis:
- 28/28 schema-v2 application-owned tabs and 421/421 ordered fields inventoried.
- Supplied sample workbook: exact ordered-header parity across 27 shared tabs / 408 headers; optional PMO_Snapshots absent from sample as previously documented.
- Relationship matrix and source-backed consumer inventories completed.
- D17 full 28-tab restore and D18 strict scoped CSV contract approved, implemented and source/mock verified.
- External/manual consumer inventory confirmed by the owner: no known external Excel workbooks, scripts/automations, dashboards/reports, manual copying/reporting, or external use of Roles / Import_Export_History.
- Bounded source consumer scan found no application read/write path for workbook-only Roles or Import_Export_History.
- CI evidence and tested source checkpoint are recorded in section 9 and the implementation log.

Acceptance boundary: closure does not claim live Google Sheets/Drive restore, Apps Script runtime, browser, identity/role, trigger, email or production acceptance. These remain explicitly not tested and outside the agreed scope. No schema migration, live data mutation, deployment, merge, paid service or destructive test was performed.

**Successor authorization:** WP-SI03 — Scheduling & Gantt Standardization is now authorized and started on the same branch. WP-SI04 remains blocked until WP-SI03 receives its own formal exit decision.
