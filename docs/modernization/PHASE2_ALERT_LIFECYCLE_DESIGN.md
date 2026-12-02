# Phase 2 — Early-Warning Lifecycle Design

**Status:** Design only; current Phase 2 alerts are read-only detections.  
**Date:** 2026-12-02

## Current behavior

The portfolio watchlist derives deterministic alerts from authorized, project-scoped records. Each alert has a stable project/rule key, code, severity, metric, observed value, and a short aggregate message. Data-access gaps are informational alerts, not evidence that a project is healthy. The current implementation does not persist alerts, assign owners, acknowledge alerts, send notifications, or change source records.

## Proposed lifecycle

1. **Detected** — a rule condition is observed in an authorized read-only refresh.
2. **Acknowledged** — an authorized project owner records that the alert has been reviewed.
3. **In progress** — an owner or action party is assigned, with an optional due date and action reference.
4. **Resolved** — the source condition is no longer true or an authorized reviewer records a valid resolution.
5. **Reopened** — a previously resolved condition becomes true again; preserve the prior history and create a new occurrence or increment a controlled recurrence counter.

Informational coverage alerts (for example, a module unavailable to the viewer) should not be treated as action items and should not be acknowledged as project exceptions.

## Proposed persistence fields

A future alert register should contain, at minimum:

- Alert_ID (generated atomically)
- Project_ID
- Rule_Code and Rule_Version
- Source_Module and Source_Record_ID when a record-level source exists
- Severity, Metric_Code, Observed_Value, and Status_Date
- First_Detected_At and Last_Observed_At
- Lifecycle_Status
- Owner_User_ID, Acknowledged_By, Acknowledged_At
- Due_Date, Resolved_By, Resolved_At
- Resolution_Code and Resolution_Notes
- Created_At, Updated_At, and audit correlation identifier

Use a stable deduplication key based on project, rule, and source record (or project/rule for aggregate rules). Do not copy confidential risk descriptions or issue narratives into a portfolio-wide alert register.

## Controls required before persistence

- Define who can create, view, assign, acknowledge, resolve, reopen, and suppress alerts.
- Define whether a source condition clearing automatically resolves an alert or only proposes resolution.
- Preserve a complete append-only audit history of lifecycle transitions.
- Apply the existing project-assignment and module-permission boundaries.
- Prevent duplicate alerts during concurrent refreshes with atomic ID allocation and a lock-protected deduplication check.
- Define retention, archival, and deletion policy.
- Keep notifications disabled until recipients, escalation rules, frequency limits, and approval are defined.
- Validate lifecycle transitions and last-admin/role constraints using regression tests before any schema migration.

## Not implemented

No Alert Register sheet, database migration, trigger, owner assignment, acknowledgement, resolution workflow, or email notification is created by Phase 2 PR #104. Current alerts remain ephemeral read-only indicators.
