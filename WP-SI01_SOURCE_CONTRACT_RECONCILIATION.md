# WP-SI01 Source-to-Sheet Field Contract Reconciliation

**Review date:** 2026-12-19  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Review type:** Static source inspection only. No Apps Script execution, browser test, or live Google Sheets inspection.

## Purpose and interpretation

This document records a field-level comparison between the code-defined manifest in `DatabaseSchema.gs` and the record objects constructed by the corresponding server APIs in `Code.gs`. The manifest is a provisional header inventory, not an approved operational schema. The supplied workbook is reference evidence only; it does not establish the live spreadsheet's actual headers.

The generic persistence helpers in `Database.gs` serialize record objects against the physical first-row headers. An object property without an exact matching header is omitted on insert/update. ID lookups and updates require the requested ID column to exist.

## Verified record-builder parity

| Physical tab | API record builder | Builder fields | Manifest headers | Builder keys absent from manifest |
|---|---|---:|---:|---|
| `Module` | `apiSaveMainWbsLocked_` | 22 | 27 | None |
| `Activity` | `apiSaveSubWbsLocked_` | 26 | 31 | None |
| `Task` | `apiSaveActivityLocked_` | 28 | 31 | None |
| `Progress_Updates` | `apiSaveProgressLogLocked_` | 13 | 13 | None |
| `Project_Baselines` | `apiCreateProjectBaselineLocked_` | 8 | 8 | None |
| `Team_Workload` | `apiSaveTeamWorkloadAssignment` | 15 | 15 | None |
| `Weekly_Reports` | `apiSaveWeeklyReport` | 25 | 25 | `Management_Support_Needed` |
| `Procurement_Logistics` | `apiSaveProcurementItem` | 12 | 17 | 7 fields (below) |
| `Financial_Monitoring` | `apiSaveFinancialItem` | 10 | 12 | 8 fields (below) |

This comparison checks literal record-object keys, not every dynamic payload property, report projection, import alias, or downstream consumer. The Project Controls registries use a generic pass-through API and require a separate per-form field audit.

## Confirmed cross-layer discrepancies

### Weekly Reports — one mismatched field

The server builder and UI use `Management_Support_Needed`, while the workbook-derived manifest has `Management_Support_Required`. The server record builder includes the former and not the latter. With the workbook header layout, the API field is not persisted by the generic row serializer. The UI also reads/writes `Management_Support_Needed`.

**Disposition:** preserve both names in the evidence record; do not rename the workbook column or introduce an alias until the intended semantic mapping and historical data impact are established.

### Procurement — seven Phase 10 fields absent from workbook contract

API/UI record fields absent from the workbook-derived `Procurement_Logistics` header list:
- `Main_WBS_ID`
- `PO_Or_Reference`
- `Vendor_Or_Carrier`
- `Quantity`
- `Unit_Cost`
- `Total_Cost`
- `Delivery_Status`

The workbook retains distinct supplier/PO/quantity-stage/manufacturing/logistics fields, including `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, and `Logistics_Status`. Portfolio summary code still consumes workbook-style `Logistics_Status`, while Phase 10 uses `Delivery_Status`.

### Financial Monitoring — eight Phase 10 fields absent from workbook contract

API/UI record fields absent from the workbook-derived `Financial_Monitoring` header list:
- `Financial_ID`
- `Main_WBS_ID`
- `Cost_Category`
- `Line_Item_Description`
- `Budget_Amount`
- `Committed_Amount`
- `Actual_Spend`
- `Financial_Status`

The workbook has `Financial_Record_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, and `Payment_Status`. Older portfolio summary consumers still read workbook-style budget and expenditure fields. This is a competing contract, not a simple column-order difference.

**Conditional persistence consequence:** if a live sheet has the workbook header layout, Phase 10 financial create can generate a `Financial_ID` that the row serializer does not persist. Later lookup/update/delete by `Financial_ID` will fail because the ID column is absent. Procurement's shared `Procurement_ID` can persist, but the seven missing fields will be omitted.

### Users — compatibility aliases are present in the builder but absent from the manifest

The `apiCreateUser` record object contains 11 keys; `Department_Or_Team` and `Role_ID` are absent from the 10-header workbook-derived Users manifest. These keys are passed to the generic insert helper and therefore are not persisted against that header layout. Their purpose and response compatibility must be traced before changing either contract.

## Verified areas with exact record-key parity

The reviewed Module, Activity, Task, Progress Log, Project Baseline, and Team Workload record builders have no literal record-object keys missing from their corresponding manifest headers. This is positive static parity evidence only; it does not validate types, requiredness, formulas, enumerations, relationships, or live data.

## Additional known enum / operational discrepancies

- Workbook validation and archive API support `Project_Status = Archived`, while the Project Register dropdown omits `Archived`; `Is_Archived` is also maintained. No enum or archive behavior changed.
- Template creation remains blocked by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`.
- The import path still covers configured tabs only; ancillary-table inclusion and failure recovery remain separate unresolved concerns.
- The WBS Leaf regression's Task authorization failure is tracked independently from schema regression.

## Required next audit steps

1. Complete per-form and per-consumer field mapping for all six Project Controls registries: Milestones, Deliverables, Permits, Risks, Issues, Repository, and Approvals.
2. Trace Users create/update/read/list/authentication consumers for `Role_ID` and `Department_Or_Team`.
3. Trace all weekly-report summary, export, and historical readers for both management-support names.
4. Complete field mapping for Projects, System_Settings, Role_Permissions, Project_Assignments, Audit_Logs, Dependencies, and ancillary tabs.
5. Trace every legacy Procurement and Financial reader, writer, roll-up, export, and migration path.
6. Produce an explicit canonical contract proposal and backward-compatibility mapping. Do not edit headers, append aliases, migrate live data, or unblock template generation without evidence and the required approval boundary.

## Safety and verification status

No source record builder or physical schema was changed during this audit step. No live Google Sheet was inspected or mutated. No template was created. All live-runtime implications remain **Not Tested / Pending User Acceptance**.
