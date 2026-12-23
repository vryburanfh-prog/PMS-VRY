# WP-FIN01-A — Financial & Procurement Source-to-Consumer Audit

**Status:** Workstream A source audit completed; Workstream B policy design pending programme-owner decisions  
**Work package:** WP-FIN01 — Financial Data Integrity & Earned Value Management Readiness  
**Date:** 2026-12-20  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Pull request:** #109 (open / draft / unmerged)  
**Audit boundary:** Repository source, schema manifest, existing governance records and regression-test inventory only. No live workbook, Apps Script runtime, browser, identity/role, or production validation was performed.

## 1. Executive conclusion

The current application has useful source-level protections: schema-v5 header inspection, explicit alias mappings, conflicting-value and identity diagnostics, write-compatibility gating, project-scoped module permissions, and a single Financial_Monitoring source for committed-cost aggregation. The existing design deliberately refuses to collapse procurement quantity stages or treat logistics/manufacturing/payment statuses as interchangeable.

However, the current financial/procurement model is **not EVM-ready**. It does not provide a cost-loaded, time-phased Performance Measurement Baseline (PMB), a governed status-date/period close, cost-account ownership, per-record currency, transaction-level actual-cost provenance, or approved EV earning rules. WBS progress and weighted execution remain physical/management progress, not monetary EV.

The audit also identifies source-level consumer risks that should be addressed in policy/design before implementation:
1. Financial budget and actual values are aggregated without currency normalization or a confirmed single-currency constraint.
2. Budget and actual aggregation commonly coerces missing or invalid values to zero, unlike the stricter committed-cost helper.
3. The combined Procurement/Financial workspace endpoint requires both module view permissions even though other consumers and exports gate the modules separately.
4. Portfolio and executive totals are calculated from financial rows without a documented currency grouping rule.
5. Existing project-level Contract_Value, Approved_Budget and Currency are not a substitute for the missing cost-account/time-phased financial record contract.
6. Procurement cost fields and delivery status required by the current form are absent from the schema-v5 physical contract; the UI correctly disables full create/edit rather than silently mapping unlike legacy fields.
7. Existing Financial Monitoring fields such as Remaining_Budget, Forecast_Cost, Cost_Variance, Payment_Milestone and Payment_Status remain distinct legacy concepts; their ownership and calculation semantics are not fully governed by the current canonical form.

These are audit findings and design gaps, not authority to alter data or implement new financial rules.

## 2. Evidence base and source references

Reviewed the active branch at commit `242a166e77feb3b114c9566a663f75ea324c262f`, including:
- `DatabaseSchema.gs` — schema-v5 ordered headers.
- `Database.gs` — physical table names.
- `Code.gs` — Phase 10 schema adapter, project/portfolio data, executive dashboard, alert thresholds, scoped CSV exports, procurement/financial CRUD and PMO snapshot metrics.
- `index.html` — Procurement/Financial workspace, compatibility warnings, table columns, forms and submission handlers.
- `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md` — approved single-source committed-cost rule.
- `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md` — previous source/consumer contract findings.
- `WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md` and `WP-SI04_PROGRESS_MEASUREMENT_GOVERNANCE_AUDIT.md` — baseline and progress boundaries.
- `WP-FIN01_FINANCIAL_DATA_AND_EVM_READINESS_PROPOSAL.md` — approved audit scope.

Useful source locations:
- `DatabaseSchema.gs:52-56` — Procurement_Logistics, Financial_Monitoring and PMO_Snapshots physical headers.
- `Code.gs:5625-5700` — schema header inspection, alias contract and write compatibility.
- `Code.gs:5852-5895` — alias normalization and committed-cost aggregation.
- `Code.gs:6048-6140` — project-scoped combined Procurement/Financial read endpoint and summary calculations.
- `Code.gs:6301-6375` — procurement save path.
- `Code.gs:6447-6535` — financial save path.
- `Code.gs:640-862` — portfolio KPI feed and financial totals.
- `Code.gs:6624-6865` — executive dashboard and report text.
- `Code.gs:6880-7050` — scoped CSV export routing and audit.
- `Code.gs:7130-7245` — financial burn/overrun and procurement alert calculations.
- `Code.gs:8329-8490` — PMO snapshot metric calculation and capture.
- `index.html:5580-5611` — combined workspace data load.
- `index.html:5652-6015` — financial/procurement display, compatibility gates and forms.
- `index.html:6190-6335` — form edit/submit handlers.

## 3. Physical schema and field lineage

### 3.1 Project Register

| Physical field | Current role / consumer | Audit conclusion |
|---|---|---|
| `Project_ID` | Project key; scopes Financial_Monitoring and Procurement_Logistics rows | Confirmed relationship key. |
| `Contract_Value` | Project commercial value; project create/update form and project record | Not a cost baseline and not interchangeable with Approved_Budget or financial line-item budget. |
| `Approved_Budget` | Project-level approved budget; project form / project register | Project-level field, not currently the aggregation source for the Financial Monitoring summary. Reconciliation rule with financial line items is undefined. |
| `Currency` | Project-level currency; project form / project record | No currency field exists on Financial_Monitoring or Procurement_Logistics schema-v5 rows. Cannot safely aggregate multiple projects unless the programme establishes a single-currency constraint or currency conversion policy. |
| `Contract_Start_Date`, `Contract_Completion_Date`, actual/forecast dates | Project schedule context | Not a time-phased budget distribution or EVM status-date series. |

Source observation: project creation currently defaults omitted `Currency` to `USD` in `apiCreateProject`. This is a source default, not evidence that USD is the correct currency for every project. WP-FIN01 must not infer or bulk-change existing currencies.

### 3.2 Financial_Monitoring — schema-v5 physical contract (12 fields)

| Physical field | Current API/UI mapping | Current consumer/use | Gap / control |
|---|---|---|---|
| `Financial_Record_ID` | Approved read/write identity alias for API `Financial_ID` | CRUD identity, diagnostics, exports | Preserve identity; duplicate/conflicting identities block safe mutation. |
| `Project_ID` | Exact | Project scope, dashboard/portfolio grouping | Confirmed relationship. |
| `Budget_Category` | Approved alias for `Cost_Category` | Financial category and reporting label | Category taxonomy/owner not governed. |
| `Approved_Budget` | Approved alias for `Budget_Amount` | Budget totals, variance and burn | No currency, period, cost-account, baseline revision or time-phased allocation. |
| `Actual_Expenditure` | Approved alias for `Actual_Spend` | Actual totals, variance and burn | No transaction date, posting period, source reference, accrual/payment distinction or audit provenance at transaction level. |
| `Committed_Cost` | Approved alias for `Committed_Amount` | Shared committed-cost aggregation | SI-D08 defines Financial_Monitoring as the only source; Procurement values are not substituted. No PO-level reconciliation link or commitment lifecycle. |
| `Remaining_Budget` | No canonical form mapping | Legacy physical display/export where present | Whether stored, calculated, or reconciled against budget/commitment/actual is not established. |
| `Forecast_Cost` | No canonical form mapping | Legacy physical display/export where present | Forecast method, as-of date, remaining-cost estimate and approval are not established. |
| `Cost_Variance` | No canonical form mapping | Legacy physical display/export where present | Distinct from current calculated `Budget_Amount - Actual_Spend`; no approved semantic equivalence. |
| `Payment_Milestone` | No canonical form mapping | Legacy physical display/export where present | Not a WBS identifier, cost account or EVM earning rule. |
| `Payment_Status` | No canonical form mapping | Legacy physical display/export where present | Payment workflow state, not canonical `Financial_Status`; must not be mapped without approval. |
| `Remarks` | Exact | Form/table and exports | Free text; not a substitute for transaction evidence or approvals. |

Canonical form fields `Main_WBS_ID`, `Line_Item_Description`, and `Financial_Status` are not present in the schema-v5 financial header list. The adapter does not invent physical destinations. Full create/edit compatibility therefore remains false on this physical contract until an explicitly approved schema/semantic decision is made.

### 3.3 Procurement_Logistics — schema-v5 physical contract (17 fields)

| Physical field | Current API/UI mapping | Current consumer/use | Gap / control |
|---|---|---|---|
| `Procurement_ID` | Exact identity | CRUD, diagnostics, exports | Duplicate identity checks and recovery protections apply. |
| `Project_ID` | Exact | Project scope | Confirmed relationship. |
| `Related_Main_WBS_ID` | Candidate read compatibility for canonical `Main_WBS_ID`; not finalized as semantic equivalence | WBS display/relationship | Requires explicit relationship approval before canonical mapping. |
| `Related_Sub_WBS_ID` | Legacy-only | Historical relationship | No approved canonical Activity mapping. |
| `Item_Description` | Exact | Procurement form/table | Required description. |
| `Item_Category` | Legacy-only | Display where present | Category taxonomy not governed. |
| `Supplier_Or_Vendor` | Approved read alias for `Vendor_Or_Carrier` | Procurement display | Supplier and carrier may differ; alias is only partial compatibility. |
| `Purchase_Order_Number` | Approved read alias for `PO_Or_Reference` | PO/reference display | PO/reference distinction and uniqueness rules not fully governed. |
| `Required_Quantity` | Legacy stage quantity | Display only | Must not be treated as ordered, delivered or total quantity. |
| `Ordered_Quantity` | Legacy stage quantity | Display only | Must not be collapsed with other quantity stages. |
| `Delivered_Quantity` | Legacy stage quantity | Display only | Receipt evidence/acceptance is not established by this quantity alone. |
| `Outstanding_Quantity` | Legacy field | Display only | Not silently recalculated from other stages. |
| `Manufacturing_Status` | Legacy status | Display/alert context | Distinct from logistics and delivery state. |
| `Expected_Delivery_Date` | Exact | Form/table and logistics | Operational schedule date; no receipt/acceptance evidence. |
| `Actual_Delivery_Date` | Legacy-only | Display where present | Actual delivery date is not itself proof of accepted goods/services. |
| `Logistics_Status` | Legacy status | Delay alerts | Not equivalent to canonical `Delivery_Status`. |
| `Remarks` | Exact | Form/table | Free text. |

Canonical form fields `Quantity`, `Unit_Cost`, `Total_Cost`, and `Delivery_Status` are not present in the schema-v5 Procurement header list. The current adapter does not derive Quantity from the four legacy quantity stages or map Manufacturing_Status/Logistics_Status to Delivery_Status. Full create/edit is disabled when these canonical fields cannot be safely stored.

## 4. Adapter, validation and mutation controls

### Confirmed source protections
- Physical headers are inspected read-only; duplicate headers and unsupported identity layouts raise schema-contract errors.
- Approved aliases are explicit and narrow. Conflicting populated canonical/legacy values are surfaced rather than silently selecting a winner.
- Diagnostics are project-scoped and report alias conflicts, identity conflicts and duplicate identity groups.
- The reconciliation CSV contains metadata/row references and field names, not financial cell values; CSV cells are escaped against formula execution.
- Write compatibility is evaluated against the actual physical headers. Unsupported nonblank canonical values fail closed; legacy-only fields omitted from a patch are preserved.
- Procurement and Financial CRUD operations use a script lock, project ownership checks, audit writes and compensating recovery paths for uncertain primary writes.
- Financial committed-cost aggregation uses one helper and one source: Financial_Monitoring `Committed_Amount` or approved legacy alias `Committed_Cost`. Missing field, alias conflict or nonnumeric populated values return unavailable/null; Procurement is not consulted.
- Scoped CSV export checks the corresponding module's export permission, scopes records to the selected project, serializes before recording export audit, and withholds a success response if audit persistence is uncertain.

### Confirmed source-level gaps / inconsistencies
1. **Combined read permission coupling:** `apiGetProcurementFinancialData` asserts both `Procurement_Logistics.view` and `Financial_Monitoring.view` before returning either dataset. The UI calls this one combined endpoint for both subtabs. Elsewhere, portfolio and executive consumers check the two view permissions independently, and scoped CSV exports authorize each module independently. A user authorized for only one of the two modules cannot use the combined workspace endpoint to access that permitted module. This is a source-level permission-composition defect if the documented separate module permissions are intended to be independently usable; it needs a permission test and an owner-approved endpoint/UI behavior before remediation.
2. **Budget/actual missing-value coercion:** Financial budget and actual totals use `Number(value) || 0` in the project Financial API, executive dashboard, portfolio feed and alert logic. Missing, blank and nonnumeric values can therefore be presented/calculated as zero. This differs from the stricter committed-cost availability contract. A null/invalid budget or actual should not be represented as a verified zero without an explicit data-quality rule.
3. **Currency-blind aggregation:** project and portfolio financial totals sum numeric values across Financial_Monitoring rows and across projects without attaching or grouping by currency. Project Register has a Currency field, but Financial_Monitoring and Procurement_Logistics do not. Until a single-currency constraint or FX policy is approved and enforced, cross-project totals are not safely comparable or additive.
4. **No actual-cost period/provenance:** Actual_Expenditure is an aggregate amount per financial line, not a dated transaction ledger. The source cannot reconstruct period-based AC, late postings, accruals, invoice/payment timing or auditable cost actuals by status date from this field alone.
5. **Procurement value is not a verified financial commitment:** current canonical Procurement value calculation uses `Total_Cost` or `Quantity × Unit_Cost`, but those fields are absent from schema-v5. Legacy quantity stages are not collapsed, and the Financial committed total deliberately does not read procurement. No automatic commitment-to-actual or PO-to-finance reconciliation is justified.
6. **Financial status mismatch:** the canonical UI/API expects `Financial_Status`, while the physical schema provides `Payment_Status`. They are not treated as equivalent. The UI compatibility gate correctly blocks full create/edit rather than overwriting or reinterpreting payment state.
7. **Project budget versus financial line items:** Project Register `Approved_Budget` and Financial_Monitoring `Approved_Budget` are separate fields at different levels. No explicit rule defines whether the Project value is a control total, informational contract budget, or sum of line-item budgets; reconciliation/double-counting prevention is required.
8. **Stored versus calculated variance/remaining/forecast:** legacy `Cost_Variance`, `Remaining_Budget`, `Forecast_Cost` are retained, while current API calculates variance as budget minus actual and burn as actual divided by budget. Their semantics and precedence are not aligned by an explicit contract.
9. **Composite alert/snapshot dependency:** the alert threshold endpoint requires Team_Workload, Financial_Monitoring and Procurement_Logistics view permissions as a composite source. PMO snapshot metrics call that endpoint. Consequently a user lacking either financial or procurement view may be unable to generate/read some snapshot metrics even where other consumers independently represent one module as restricted. The intended snapshot permission model should be made explicit.
10. **Currency default:** project creation defaults missing currency to USD. This must be confirmed as an intentional organizational default or replaced by an explicit required/selected currency rule; no historical values should be changed as part of this audit.

## 5. Source-to-consumer lineage matrix

| Source / field family | Storage / adapter | API / calculation | UI / report / export | Status |
|---|---|---|---|---|
| Project Contract_Value / Approved_Budget / Currency | `Projects` schema-v5 | Project CRUD; project/portfolio feeds | Project Register, portfolio/executive project data | Currency only at Project level; budget reconciliation rule missing. |
| Financial budget / category | `Financial_Monitoring`; `Budget_Category → Cost_Category`; `Approved_Budget → Budget_Amount` | Project financial summary, portfolio KPI, executive dashboard, burn/overrun alerts, PMO snapshot metrics | Financial table, executive report text, PMO snapshot, scoped Financial CSV, redacted schema reconciliation CSV | Reads exist; amount nullability/currency/time phasing unresolved. |
| Financial committed | `Committed_Cost → Committed_Amount` | Shared SI-D08 helper; executive and project summary; PMO snapshots | Committed cards/reports/snapshots; scoped Financial CSV | Single source and unavailable handling implemented; no PO reconciliation. |
| Financial actual | `Actual_Expenditure → Actual_Spend` | Variance/burn, executive and portfolio totals, alerts, PMO snapshot | Financial table, executive report, snapshot, scoped Financial CSV | Aggregate only; no dated actual-cost transaction provenance; invalid/missing coerced to zero in several consumers. |
| Forecast / remaining / stored variance | Legacy Financial_Monitoring fields | No confirmed single calculation/precedence contract | Conditional table columns and scoped CSV | Semantics unresolved; do not equate with EAC/ETC/VAC. |
| Payment milestone/status | Legacy Financial_Monitoring fields | No approved mapping into WBS/cost-account/financial status | Conditional table columns and scoped CSV | Payment workflow only; not EV evidence. |
| Procurement identity, PO, vendor, item | `Procurement_Logistics`; narrow aliases | Project Procurement API; executive procurement count | Procurement table, detail modal, scoped Procurement CSV | Read/display compatibility; semantic alias limits remain. |
| Procurement staged quantities and delivery/logistics | Legacy physical quantity/status fields | Logistics delay alerts; canonical delivery status availability summary | Procurement table columns when physical headers exist; scoped CSV | Stage quantities remain distinct; no canonical quantity/unit cost/total cost/delivery status in schema-v5. |
| Procurement Unit_Cost / Total_Cost / Delivery_Status | No schema-v5 physical destination | Canonical API calculation only if a compatible schema exists | Form expects fields; UI disables writes when unsupported | Not safely persisted in current schema-v5. |
| Financial/Procurement discrepancy metadata | Physical headers and scoped rows | Phase 10 schema diagnostics | Warning panels and redacted reconciliation CSV | Read-only and metadata-only; underlying cell values excluded. |
| Baseline / status date | `Project_Baselines` snapshot schema v2 | WBS/schedule baseline capture and comparison | Gantt/schedule baseline consumers | Includes Project progress config, Module/Activity/Task and active dependencies; excludes Financial and Procurement collections. |

## 6. Reporting, export and snapshot consumer audit

- **Project Portfolio:** Procurement and Financial visibility are separately detected. Financial budget/actual totals are aggregated only when the caller has Financial_Monitoring.view; Procurement counts/delays only when the caller has Procurement_Logistics.view. Financial totals remain currency-blind and missing/invalid values are coerced to zero.
- **Executive Dashboard:** reads financial and procurement source rows independently by permission. Financial budget/actual and committed metrics are emitted separately; committed uses the SI-D08 unavailable state. Portfolio budget/actual are summed from project rows without a currency dimension. Executive report text distinguishes restricted financial access and unavailable committed amounts.
- **Project Financial/Procurement workspace:** one combined endpoint requires both module view permissions. UI compatibility gates disable full create/edit when the physical headers cannot persist the canonical form. Existing records remain viewable and delete controls are permission-dependent.
- **Scoped CSV:** Financial and Procurement exports are separately authorized and project-scoped. Export serialization precedes the audit write; uncertain audit persistence prevents a verified-success response. Exported source rows can contain legacy physical fields; the separate reconciliation CSV is metadata-only.
- **Alert thresholds:** financial burn/overrun logic uses budget and actual fields; procurement delay logic uses separate manufacturing/logistics states. The endpoint is composite and requires workload, financial and procurement view permissions.
- **PMO snapshots:** current snapshot metrics consume Executive Dashboard and Alert Threshold data. Committed is preserved as null/unavailable when unavailable; the snapshot schema already has Total_Committed. Snapshot baseline is a point-in-time management summary, not a cost performance baseline.
- **Baseline snapshots:** current Project_Baselines schema-v2 snapshot contract includes Project progress policy, status date/capture time, Module/Activity/Task structure/weights and active dependencies. Financial/Procurement records and a time-phased PMB are outside the current baseline.

## 7. Confirmed defects, design gaps and operational risks

### A. Source-level defects / inconsistencies to remediate after policy approval
- Combined Procurement/Financial read endpoint requires both view permissions although the modules are otherwise independently permission-gated.
- Budget/actual null, blank and nonnumeric values are collapsed into zero in multiple calculations without a field-level availability/data-quality result.
- Financial aggregation is currency-blind at project/portfolio levels while currency exists only on the Project Register.

### B. Business/data design gaps requiring programme-owner decisions
- Whether Project Approved_Budget is a control total or informational value relative to the sum of Financial_Monitoring budgets.
- Cost account / control account / work package ownership and WBS assignment granularity.
- Whether cost is assigned at Module, Activity, or Task level, including shared/indirect/overhead cost allocation.
- Whether the organization enforces one reporting currency per project/portfolio or needs governed FX rates and conversion dates.
- Definition of commitment, incurred/accrued actual, invoice, payment, forecast, and procurement receipt/acceptance.
- Actual-cost transaction granularity, source references, posting dates, accounting periods and late-posting treatment.
- Time-phased budget distribution and status-date/period close rules.
- Financial baseline versioning and change approval.
- How forecasts and stored legacy Remaining_Budget/Forecast_Cost/Cost_Variance are reconciled with future EVM outputs.

### C. Operational residual risks (not validated by source inspection)
- Apps Script runtime and Google Sheets concurrency/locking behavior.
- Actual physical workbook headers, formulas, data types, currencies, invalid values, duplicate rows and historical data distribution.
- Live Google identity, role permissions and project assignments.
- Browser rendering, accessibility and real user workflows.
- Live export download/rendering, trigger/email behavior and PMO snapshot operation.
- Import/restore, rollback and operator recovery against a real workbook.
- Production deployment and operator acceptance.

## 8. Recommended Workstream B design baseline (for owner decision)

The following is a recommended starting policy, not an approved application rule:

1. Keep Project Register contract value and approved budget distinct from the cost-loaded financial baseline. Establish one explicit reconciliation/control-total rule before totals are reported.
2. Treat a cost account/control account as the governed bridge between authorized WBS scope and financial budget/actuals. Do not assign cost automatically based only on a Module or a progress weight.
3. Establish one reporting currency per project as the simplest zero-cost baseline unless multi-currency operations are confirmed. If multi-currency is required, require transaction currency and approved FX source/date before portfolio aggregation.
4. Represent approved budget as a time-phased baseline by reporting period and control account. Preserve baseline revision and approval history; do not overwrite prior periods.
5. Treat commitments, actual incurred cost, invoices, payments and forecasts as separate measures. A PO/commitment is not actual cost; cash paid is not necessarily period AC; never double-count procurement and Financial_Monitoring.
6. Use actual-cost transactions or an explicitly governed periodized actual-cost ledger for AC. A single undated Actual_Expenditure total cannot support reliable period EVM.
7. Select EV earning rules by work type: physical quantity with verified units for measurable production; weighted milestones/deliverables for discrete work; 0/100 or 50/50 only where appropriate and approved; level-of-effort only for genuinely time-driven support work. Elapsed duration alone and raw time-phased spend do not earn EV.
8. Keep current WBS physical/weighted progress separate from monetary EV. EV is budgeted value of completed scope under the approved earning rule, not the stored WBS percentage relabelled.
9. Calculate PV, EV and AC only for a common approved status date and baseline revision. Return explicit unavailable/not-calculable reasons for missing/stale/invalid data or zero denominators.
10. Define forecast methods (EAC/ETC/VAC/TCPI) and their assumptions only after BAC, EV, AC and status-date policies are approved.

## 9. Standards alignment boundary

This workstream uses ISO 21508:2026 as current EVM guidance for structuring the policy discussion. The source audit does not establish ISO certification or conformity. The application must tailor controls to the organization's governance and data maturity; the standard does not prescribe this repository's database schema or approve any specific alias.

## 10. Workstream A exit recommendation

**Recommendation: close Workstream A as a source-level audit deliverable, subject to programme-owner review of the findings.** The audit is complete for the bounded repository/source scope. Workstream B should now resolve the cost structure, currency, actual-cost, time-phased budget, status-date, EV earning and baseline governance decisions. Any implementation must be separately scoped and approved after those decisions.

No application code, schema-v5 header, financial/procurement record, historical row, live workbook, deployment or merge was changed by this audit. No CI run is claimed for this documentation-only deliverable.
