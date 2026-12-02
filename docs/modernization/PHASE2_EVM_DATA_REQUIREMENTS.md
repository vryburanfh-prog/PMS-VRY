# Phase 2 — Earned Value Management Data Requirements

**Status:** Data contract required before live EVM integration.  
**Date:** 2026-12-02

## Why current financial fields are insufficient

The existing Financial Monitoring fields for budget, commitments, and actual spend provide useful budget-control indicators. They do not establish time-phased Planned Value (PV), Earned Value (EV), and Actual Cost (AC) for a consistent control period. Therefore, they cannot safely produce SPI, CPI, EAC, ETC, or VAC by themselves.

## Minimum approved data contract

| Data element | Required meaning |
|---|---|
| Project_ID | Authorized project identity |
| Control_Period_Start / End | Defined reporting period and cutoff |
| Approved_Baseline_ID / Revision | The cost/schedule baseline governing the period |
| BAC | Approved Budget at Completion, with approved scope and currency |
| PV | Budgeted cost of work scheduled through the cutoff |
| EV | Budgeted cost of work actually performed through the cutoff |
| AC | Actual cost incurred for the same scope and cutoff |
| Currency_Code | Explicit ISO currency; never inferred |
| Cost_Code / WBS / Activity_ID | Traceable mapping to approved project scope |
| Data_Source / Approval_Reference | Provenance and approval of the source values |

## Measurement rules that must be agreed

- How budget is distributed over time and mapped to activities/WBS.
- How physical progress is measured and converted to EV.
- Which costs are included in AC (invoices, accruals, commitments, labor, taxes, etc.).
- Whether AC is cash-paid or accrued/incurred cost.
- How multi-currency costs and exchange rates are handled.
- The reporting cutoff, project timezone, and treatment of late adjustments.
- How baseline revisions affect historical periods and reforecasting.
- Which EAC forecasting formula is the organization standard (for example, BAC/CPI versus remaining work plus ETC).
- Who approves baseline budgets, EV measurement, period close, and reforecast overrides.

## Standard calculations once inputs are approved

- SPI = EV / PV
- CPI = EV / AC
- EAC and ETC must follow the selected, documented forecasting method.
- VAC = BAC − EAC

A ratio with a zero or unavailable denominator must be reported as unavailable, never as zero, infinity, or a guessed value.

## Data-quality and security requirements

- Reject negative, non-finite, mismatched-currency, duplicate, or cross-project records.
- Require the same approved baseline revision and control-period cutoff across PV/EV/AC comparisons.
- Preserve project and Financial Monitoring permission checks.
- Retain source-row provenance for audit and reconciliation.
- Keep calculations read-only; do not write forecasts into approved baseline records.
- Show missing period coverage as incomplete, not as a green/healthy result.

## Current Phase 2 boundary

The dependency-free EVM calculator is implemented and unit-tested. Live PMS integration remains intentionally unavailable until the data contract and approved time-phased source are defined. No schema migration or financial data transformation is included in PR #104.
