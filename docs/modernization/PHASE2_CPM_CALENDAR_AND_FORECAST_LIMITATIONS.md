# Phase 2 — CPM Calendar and Forecasting Limitations

**Status:** Documentation complete; advanced calendar and forecasting behavior remains intentionally limited until the required organizational rules and source data are approved.

## 1. Purpose

This document records what the current Phase 2 calculation layer can and cannot conclude about schedule dates, finish forecasts, earned value, health scores, and persistent alerts. It is an implementation boundary, not approval to enable new production behavior.

The governing rule is:

> Do not turn a duration, incomplete source value, aggregate financial total, or unapproved policy assumption into a calendar date, forecast, score, or actionable alert.

## 2. Current CPM capability

The dependency-free CPM calculation module validates activity identifiers, durations, dependency references, cycles, and the critical-path/float calculation.

The current relationship support is deliberately narrow:

- Finish-to-Start (FS) relationships only.
- Zero lag only.
- Activity durations are interpreted as baseline working-day units.
- The engine can calculate early/late positions, total float, and critical-path membership in those units.
- The synthetic CPM fixture is a deterministic calculation test; it is not a live project calendar or a production schedule forecast.

The native Apps Script CPM summary and the Node CPM module are separately implemented. The Node module is not imported directly into Apps Script.

## 3. Calendar limitations

The current CPM calculation does **not** apply:

- A project-specific working week or working hours per day.
- Weekend/non-working-day rules.
- Public holidays, company holidays, project shutdowns, or exceptional working days.
- Resource calendars or calendars assigned to individual activities.
- Time-zone conversion for schedule start/finish projections.
- Calendar-day or elapsed-hour lag/lead calculations.
- Relationship types other than FS.
- Constraints such as mandatory start/finish, start-no-earlier-than, or finish-no-later-than.
- Actual/forecast date reconciliation against a frozen baseline calendar.

A CPM duration of five working-day units therefore does **not** mean that the engine has established a finish date five calendar days after a start date. The engine must not publish a calendar finish date or a date-based schedule variance from those units alone.

The configured Apps Script project timezone may be used by reporting functions for their own cut-off or display rules. That does not supply a project work calendar and must not be treated as a CPM date-conversion rule.

## 4. Required calendar and dependency decisions

Before calendar-based finish dates or schedule forecasts are enabled, the organization must approve and version the following:

| Decision | Required definition |
|---|---|
| Project workweek | Working weekdays and normal working hours |
| Holiday calendar | Applicable national, local, company, and project holidays |
| Exceptions | Shutdowns, special working days, weather windows, vessel/offshore calendars, and approved overrides |
| Calendar assignment | Project-level, resource-level, and activity-level calendar precedence |
| Timezone | Project timezone, source timezone, storage convention, and display conversion |
| Relationship types | Supported FS, SS, FF, and SF semantics, if approved |
| Lag/lead | Unit (working days, calendar days, or hours), sign convention, and calendar applied |
| Constraints | Supported date constraints and conflict handling |
| Baseline governance | Approval, versioning, freeze date, and change-control rules |
| Actual dates | Source fields, validation, correction authority, and treatment of partial dates |

Calendar configuration must be explicit and versioned. A missing calendar, missing date, invalid date, or ambiguous timezone must produce an unavailable result or a clear validation error—not a guessed date.

## 5. Forecasting boundary

### 5.1 Schedule forecasts

Until the calendar decisions above are approved, Phase 2 may report validated CPM working-day calculations and source dates separately. It must not:

- Convert working-day positions into forecast calendar dates.
- Claim a forecast completion date from a duration-only calculation.
- Infer a schedule delay from an unapproved weekend/holiday assumption.
- Write calculated early/late dates or forecast values back to the approved baseline or source activity records.

A future baseline/current comparison must identify the baseline version, comparison cut-off, source date completeness, and calendar version used. If any required component is absent, the date forecast remains unavailable.

### 5.2 EVM forecasts

The EVM calculation engine is tested, but live PMS PV, EV, SPI, CPI, EAC, ETC, and VAC are not inferred from the current aggregate finance fields.

The current budget, commitment, and actual-spend values do not constitute an approved time-phased cost baseline. Before live EVM is enabled, the organization must approve a data contract covering:

- Approved, versioned budget at activity/WBS or control-account level.
- Time-phased planned value (PV) by control period.
- Earned-value rules and objective completion measurement for earned value (EV).
- Actual cost (AC) mapped to the same WBS/control accounts and periods.
- Currency, exchange-rate, tax, accrual, and cut-off conventions.
- Baseline changes and authorized budget transfers.
- Data provenance, reconciliation, approval, and audit ownership.
- Missing-period, partial-period, and restatement behavior.

Until those requirements exist, PV/EV/AC and derived SPI/CPI/EAC/ETC/VAC outputs must remain unavailable. Aggregate budget burn or committed amounts must not be relabeled as EVM.

## 6. Project-health scoring boundary

The generic weighted scoring engine is implemented and can validate explicit metric direction, threshold, weight, and point mappings. It is not a production policy.

Numeric project-health scores must remain disabled until the organization approves:

- Metric definitions and data sources.
- Direction of risk for each metric.
- Threshold bands and boundary inclusivity.
- Weights and normalization rules.
- Status-to-point mappings.
- Treatment of unavailable, stale, conflicting, or out-of-scope metrics.
- Policy owner, approval date, version, and review cadence.

A score must be withheld when a configured required metric is unavailable. The application must not invent default weights or thresholds.

## 7. Alert lifecycle boundary

The current early-warning calculations are deterministic and read-only. They do not create a persistent alert register, assign owners, send email, or schedule notifications.

Before persistent alerts are enabled, governance must define:

- Alert identity, deduplication, recurrence, and re-open behavior.
- Responsible owner and escalation path.
- Acknowledgment, action, resolution, closure, and override states.
- Severity, response targets, aging, and overdue escalation.
- Audit history, retention, access permissions, and reporting.
- Notification recipients, delivery channel, frequency, and opt-out rules.
- Handling of restricted or incomplete source data.

Coverage gaps must remain distinguishable from actionable warnings. A restricted or incomplete source must not be interpreted as a clean/no-alert result.

## 8. Read-only and release safeguards

The Phase 2 calculation and reporting layer remains read-only with respect to approved baselines and source project records.

The following are outside this checkpoint:

- Calendar or dependency schema migrations.
- Automatic baseline updates.
- Writing CPM forecast dates into Activities or Baseline tables.
- Inferring EVM values from aggregate financial totals.
- Enabling numeric health scores without approved policy.
- Creating a persistent alert register or enabling scheduled/email notifications.
- Production deployment or live spreadsheet modification.

## 9. Acceptance criteria for future enablement

A future calendar/forecast release must provide:

1. Approved, versioned calendar and dependency specifications.
2. Hand-calculated fixtures covering weekends, holidays, exceptions, timezone boundaries, and each approved relationship/lag type.
3. Tests for missing calendars, invalid dates, dependency cycles, conflicting constraints, and baseline-version changes.
4. A clear separation of working-day calculations from calendar-date projections.
5. Read-only baseline/current comparisons with traceable inputs and cut-off dates.
6. Explicit unavailable states whenever a required source or policy is incomplete.
7. Separate governance approval for EVM, health scoring, and persistent alerts.

**Current decision:** retain the existing FS/zero-lag working-day CPM scope; keep calendar finish-date forecasts, live EVM, numeric health scoring, and persistent alert management disabled until their respective data and governance gates are satisfied.
