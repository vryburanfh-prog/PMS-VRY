# WP-SI08 — Procurement & Financial Monitoring Contract Alignment

**Status:** Source implementation and focused automated regression passed — final operational acceptance pending  
**Date opened:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Pull request:** #109 — Draft / Open / Unmerged  
**Authority:** Programme-owner-approved redesign of the unused Procurement_Logistics and Financial_Monitoring tabs, including the committed-amount accounting definition confirmed on 2026-12-23.

## 1. Purpose

Align the physical database manifest, Phase 10 storage adapter, save/read APIs, forms, derived calculations, import/restore compatibility and regression tests with the approved Procurement and Financial Monitoring header contracts. The governing quality target is a complete, consistent, reliable structure with no unnecessary fields or feature expansion.

## 2. Approved physical contracts

### Procurement_Logistics — 20 ordered headers

`Procurement_ID`, `Project_ID`, `Main_WBS_ID`, `PO_Or_Reference`, `Item_Description`, `Item_Category`, `Vendor_Or_Carrier`, `Required_Quantity`, `Ordered_Quantity`, `Unit_Of_Measure`, `Delivered_Quantity`, `Outstanding_Quantity`, `Unit_Cost`, `Total_Cost`, `Expected_Delivery_Date`, `Actual_Delivery_Date`, `Manufacturing_Status`, `Delivery_Status`, `Logistics_Status`, `Remarks`.

Rules:
- Required, ordered and delivered quantities remain distinct.
- Outstanding Quantity = Ordered Quantity − Delivered Quantity.
- Delivered Quantity may not exceed Ordered Quantity.
- Quantities and Unit Cost must be finite and non-negative.
- Total Cost = Ordered Quantity × Unit Cost, rounded to two decimal places; it is not a user-overridable amount.
- Expected and Actual Delivery Dates are separate.
- Manufacturing, Delivery and Logistics statuses remain separate.
- Module association is optional; if supplied, the Module must be active and belong to the same Project.

### Financial_Monitoring — 16 ordered headers

`Financial_ID`, `Project_ID`, `Main_WBS_ID`, `Cost_Category`, `Line_Item_Description`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Forecast_Cost`, `Remaining_Budget`, `Cost_Variance`, `Financial_Status`, `Payment_Milestone`, `Payment_Status`, `Transaction_Date`, `Remarks`.

Approved accounting definitions:
- **Committed Amount:** outstanding contractual or purchase commitments not yet recognized in Actual Spend. It must not include amounts already recognized as Actual Spend. Enter zero only when there are no outstanding commitments; a blank value means unknown and keeps dependent Remaining Budget/portfolio committed totals unavailable.
- **Remaining Budget:** Budget Amount − Actual Spend − Committed Amount. Negative values are allowed and indicate an over-allocation against the current budget.
- **Cost Variance:** Budget Amount − Forecast Cost. Positive is favorable; negative is unfavorable.
- The existing Budget − Actual metric remains a separate metric and is not renamed or replaced by Cost Variance.
- Financial Status and Payment Status remain distinct.
- Transaction Date is the date of the financial transaction; it is optional and is not a substitute for Payment Milestone.
- Forecast Cost may be blank; when absent, Cost Variance is unavailable rather than fabricated as zero.

## 3. Bounded scope

Included:
1. Schema-v8 manifest and exact ordered-header validation.
2. Phase 10 read/write adapter, explicit legacy aliases and fail-closed schema compatibility.
3. Procurement and Financial Monitoring save APIs, field validation and derived calculations.
4. Procurement and Financial Monitoring create/edit forms and record tables.
5. Server-side validation that an optional Module reference is active and belongs to the same Project.
5. Project-level Phase 10 summary calculations while preserving existing Budget − Actual and Burn % outputs.
6. Safe additive import mapping for exact schema-v7 Procurement/Financial layouts into schema-v8, withholding fields whose semantics are ambiguous.
7. Regression tests for calculations, invalid input, create/update/delete, rollback, permissions, schema compatibility and import/restore.

## 4. Explicit exclusions and controls

- No EVM implementation, monetary Earned Value, PV/EV/AC, CPI/SPI, time-phased budget or cost-account allocation.
- No changes to WBS hierarchy, progress methods, weights, schedule baselines or project IDs.
- No additional transaction-history tab, ERP/accounting integration, currency conversion or exchange-rate logic.
- No inferred or automatic mapping of legacy `Committed_Cost`, `Remaining_Budget` or `Cost_Variance` values where their historical semantics are not proven.
- No migration of historical Procurement/Financial rows. The user-reported live audit found both tabs empty (header row only).
- No live spreadsheet writes, Apps Script execution, deployment, merge, paid service or production operation.
- Preserve permission checks, mutation locking, audit logging, uncertain-write compensation and rollback behavior.
- Continue only on the existing modernization branch.

## 5. Exit audit / Definition of Done

1. Manifest header order and counts exactly match the approved 20/16 physical contracts.
2. Every canonical field is covered from physical header to adapter, API and UI.
3. Derived quantity and financial calculations are tested, including zero, negative, blank forecast and over-delivery cases.
4. No legacy alias is introduced without a documented semantic equivalence. Legacy `Committed_Cost` is intentionally not mapped to `Committed_Amount`.
5. Old schema writes fail closed; exact schema-v7 imports are additive and do not fabricate ambiguous financial values.
6. Dashboard and report metrics retain their existing meanings and do not double-count commitments.
7. Focused Phase 10, schema, import/restore and consolidated source regression suites pass on the exact tested source head; a final test-only API Dispatcher correction also passed.
8. Source lineage, residual risks, test evidence and next-session handoff are updated.
9. PR #109 remains Draft/Open/Unmerged. No live runtime, browser, Google Sheets or deployment acceptance is claimed.

## 6. Verification record

- User-supplied read-only Google Sheets audit (2026-12-22): both tabs exist, each contains only its header row, with zero data rows, zero formulas, zero validation rules and no duplicate headers/IDs.
- Schema-v8 and source implementation are complete at source level; focused automated regression is passing.
- Exact tested source/schema head: `a2b7f83850d030bce8f8bb48c69aa7216a5d3abb`; final test-only correction: `5a6fdcc6b3450025344e28ba97a1d338a137d085`.
- WP-SI01 337/337 (run `51114552333`), WP-SI02 196/196 (`51114552285`), WP-SI03 12/12 (`51114552311`), Database Schema 51/51 (`51114552334`), Database Import Preflight 25/25 (`51114552323`) and API Dispatcher 209/209 (`51114822105`) passed with zero failures and zero skipped tests.
- Live Apps Script, browser/keyboard/mobile and Google Sheets acceptance remain deferred to the user's final acceptance stage.

## 7. Handoff

Proceed to the final user-led operational acceptance stage: Apps Script runtime verification, browser/keyboard/mobile acceptance and live Google Sheets integration. Review any defects found there in the existing branch. Do not merge or deploy.


## Procurement & Financial form layout refinement — 2026-12-23

- Reused the existing operational form standardizer for Tabs 14 and 15, matching the grouped two-column form treatment already used by the other operational forms. Existing form IDs, field IDs, submission handlers, modal trigger behavior, validation and API contracts are preserved.
- Procurement sections: Item & Supplier Details; Quantities & Order Value; Delivery & Fulfillment; Remarks & Supporting Information.
- Financial sections: Cost Item Details; Budget & Cost Position; Payment & Transaction Details; Remarks & Supporting Information.
- Converted only long-form Item / Line Item Description and Remarks fields to compact, two-row, vertically resizable textareas. Numeric values, dates, selectors, statuses and reference fields remain single-line controls. Textareas span the form width for comfortable entry.
- Presentation-only change. No backend, calculations, permissions, schema, database headers, records, imports, or live Google Sheets behavior changed. No merge or deployment.


**Focused verification:** Test commit `be2ea8940340e56632055f2b84a8abd81c2d2ebf` passed WP-SI01 Consolidated **338/338** (run `51116779176`), Database Schema **52/52** (run `51116778997`), and Progress Log Lifecycle **22/22** (run `51116779141`); all zero failures/skips. Associated PR workflows also passed: Progress Log Lifecycle (`51116787676`), Project Controls Registry Mutation Recovery (`51116787784`), Weekly Report Mutation Recovery (`51116787590`) and Weekly Report Contract (`51116787596`). The verification is source/test-level only; browser visual/keyboard/mobile acceptance and live Apps Script/Google Sheets checks remain deferred.
