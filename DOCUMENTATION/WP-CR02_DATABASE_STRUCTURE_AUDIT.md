# WP-CR02 — Database Structure Audit

**Programme:** Production Cutover & Readiness Diagnostics  
**Status:** Source/reference audit and exact-head regression verification completed  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope classification:** Read-only schema and reference-workbook audit; diagnostic detail improvement only. No physical schema/data mutation.

## 1. Objective

Verify the current application-owned database structure contract, compare the available sample workbook against that contract, identify known differences without guessing at legacy-field equivalence, and make the readiness diagnostic show actionable header exceptions.

## 2. Approved baseline

The current approved `DatabaseSchema.gs` manifest is schema version 8:

- 30 application-owned tabs.
- 469 ordered headers.
- 25 required `DB_CONFIG.TABS` tables.
- Five optional/lazy-created application-owned tabs: `Escalations`, `Escalation_Project_Links`, `PMO_Snapshots`, `Client_Presentations`, and `PMO_Digest_Dispatches`.
- `Roles` and `Import_Export_History` remain workbook-only and are not added to the application schema.

The canonical manifest is authoritative for source-owned headers. The schema validator is read-only and does not append, rename, reorder or delete headers.

## 3. Reference workbook inspection

Inspected the saved user-provided `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` (556,138 bytes). This is a reference workbook, not proof of the currently bound/live Google Sheet.

### 3.1 Workbook-level observations

- 29 visible worksheets.
- 424 nonblank header cells.
- 514 non-empty data rows; no row values are reproduced in this audit.
- Zero formula cells.
- Zero duplicate or blank header cells in the sample.
- Three Excel data-validation rules: two in Projects and one in Schedule_Dependencies.
- 24 Excel table objects; five sheets have no Excel table object.
- No hidden worksheets.
- Frozen panes and preformatted ranges are present. These are workbook presentation/configuration details, not application header contracts.

Excel table objects, frozen panes, column widths, formatting and data validations are recorded as sample metadata only. Their presence/absence is not treated as a Google Sheets application-schema pass/fail requirement.

### 3.2 Tab coverage

- 27 application-owned tabs are represented in the sample.
- Three optional schema-v8 tabs are absent: `Escalation_Project_Links`, `PMO_Snapshots`, and `PMO_Digest_Dispatches`.
- Two workbook-only tabs are present: `Roles` and `Import_Export_History`. They remain preserved and excluded from the application-owned schema.
- The sample's 27 shared application-owned tabs contain 408 header cells. The current schema expects 430 headers across those same tabs.

### 3.3 Exact schema-v8 header differences

Eight shared tabs differ from the current canonical schema. Across them, 31 expected headers are absent and nine legacy/unexpected headers remain. The net count difference is 22 headers.

| Tab | Missing canonical headers | Unexpected / legacy headers |
|---|---|---|
| Escalations | `Scope_Type` | — |
| Projects | `Rollup_Weight_Basis` | — |
| Activity | `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure` | — |
| Task | `Progress_Measurement_Method` | — |
| Progress_Updates | `Evidence_Reference` | — |
| Weekly_Reports | `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`, `Snapshot_Source`, `Snapshot_As_Of` | — |
| Procurement_Logistics | `Main_WBS_ID`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Unit_Of_Measure`, `Unit_Cost`, `Total_Cost`, `Delivery_Status` | `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Supplier_Or_Vendor`, `Purchase_Order_Number` |
| Financial_Monitoring | `Financial_ID`, `Main_WBS_ID`, `Cost_Category`, `Line_Item_Description`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Financial_Status`, `Transaction_Date` | `Financial_Record_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost` |

These are sample-workbook differences only. They do not establish that the live Google Sheet has these headers.

## 4. Semantic and migration boundary

- The approved schema-v8 Procurement and Financial contracts are governed by the programme-owner-approved WP-SI08 design.
- The legacy Procurement aliases and fields are not all semantically equivalent to canonical fields. In particular, staged quantities, Unit Cost/Total Cost, and Manufacturing/Delivery/Logistics statuses must not be collapsed or guessed.
- Financial legacy identity and monetary aliases are preserved by the approved adapter. `Committed_Cost` is not automatically equated with canonical `Committed_Amount`.
- No header append, rename, reorder, backfill, historical rewrite, automatic mapping or migration is authorized by this audit.
- The prior user-reported read-only live audit (2026-12-22) said Procurement_Logistics and Financial_Monitoring each existed with a header row only and zero data rows. This is user-provided evidence; this work package did not independently inspect the live spreadsheet or re-run that audit.

## 5. Diagnostic improvement

The existing read-only readiness endpoint now returns actionable schema comparison detail:
- Expected and actual header counts for each mismatched tab.
- Missing canonical headers and unexpected headers.
- Same-count order mismatch indicator.
- Duplicate header values and blank header column positions.
- Names of missing required tabs, missing optional tabs and extra workbook tabs.

The readiness panel displays a dedicated **Header Contract Exceptions** section. Additional workbook tabs remain informational; optional application tabs remain distinct from required-tab failures. All dynamic header names are HTML-escaped before display.

No schema manifest, database record, live workbook or data value was changed.

Source/test checkpoints:
- Backend: `2e6c734b0a941fa0b33a13efd9d62884bbcc9aed`
- Frontend: `99b110ecd0b113c8d439c1a09a5dc3e2eda8fbb5`
- Regression tests: `efb44837b6c285da44a33c773ac9a7eff281fa33`
- CI: Database Schema Regression run `51217828962` (59/59); associated Progress Log Lifecycle Governance Regression run `51217828935` (success).

## 6. Known diagnostic limitations

The source schema is an ordered-header contract, not a complete row-level data-quality contract. This work package does not validate:
- Field data types, requiredness, defaults or per-field semantic constraints for every table.
- Row-level primary-key uniqueness or foreign-key integrity.
- Formula correctness, calculated-column coverage or data-validation parity.
- Spreadsheet protections, sharing, ownership, named ranges, column widths, frozen panes or filter views.
- Live workbook state, Apps Script runtime, deployment, browser acceptance or trigger execution.

These limits are carried forward to WP-CR03/WP-CR04 and the user's final operational acceptance; they are not silently represented as passing.

## 7. Exit criteria

- [x] Current schema-v8 manifest and required/optional classification confirmed.
- [x] Reference workbook metadata inspected without exposing row values.
- [x] Exact sample-to-schema header differences identified.
- [x] Legacy/alias differences kept separate from canonical schema decisions.
- [x] No physical schema or data mutation performed.
- [x] Readiness API exposes actionable header mismatch detail.
- [x] Frontend displays escaped, tab-specific header exceptions.
- [x] Exact-head Database Schema Regression passes (run 51217828962; 59/59 passed, 0 failed, 0 skipped).
- [x] Tracking records updated with final CI evidence.

## 8. Provisional conclusion

The reference workbook is not schema-v8-conformant: eight shared tabs differ, three optional application tabs are absent, and two workbook-only tabs remain. This is not a finding that the live database is non-conformant. The diagnostic now has the capability to report actual live header differences when the user runs it in the final operational acceptance stage.

WP-CR02 is closed at source/reference-audit and regression level. Database Schema Regression passed 59/59 (run 51217828962); the associated Progress Log Lifecycle Governance Regression also passed (run 51217828935). No schema change, live repair or migration is authorized.
