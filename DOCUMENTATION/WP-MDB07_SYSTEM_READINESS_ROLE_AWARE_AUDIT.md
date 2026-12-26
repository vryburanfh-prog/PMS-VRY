# WP-MDB07 — System Readiness Endpoint Role-Aware Audit

**Status:** Audited — conversion deferred pending a separate readiness contract/UI decision  
**Date:** 2026-12-26  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetSystemReadinessStatus(activeProjectId)`

## 1. Current source behavior

The endpoint currently:
- Calls `getMasterSpreadsheet_()` and treats one active workbook as the entire application database.
- Uses `getPMSDatabaseSchema_()` and `validatePMSDatabaseSchema_(ss)`, which validate the legacy single-workbook V8 schema.
- Builds a flat `tabChecks` inventory and reports one spreadsheet name/ID, one total sheet count and one schema validity result.
- Accepts activeProjectId for authorization scope, but does not resolve or inspect the selected PROJECT database.
- Separately checks current-user Apps Script trigger visibility and Phase 17 digest configuration. These are Apps Script operational checks, not database-role checks.

## 2. Multi-database contract mismatch

The accepted multi-database architecture has separate CENTRAL and PROJECT V9 role manifests, a CENTRAL registry, a provisioning journal, and a trusted PROJECT resolver. A single active workbook cannot establish readiness for both roles or verify every project's registry binding, schema family/contract/hash, physical manifest, provisioning evidence and spreadsheet identity.

Simply replacing `getMasterSpreadsheet_()` with the CENTRAL spreadsheet would still leave the selected PROJECT database unverified. Replacing the single V8 schema validator with one role manifest would also leave the other database role and the UI's flat tab inventory ambiguous.

## 3. Required design before implementation

A separate bounded decision is required for:
1. Whether the readiness view always reports CENTRAL and optionally the selected PROJECT, or supports a portfolio-wide registry health summary.
2. How the UI distinguishes CENTRAL-owned and PROJECT-owned tabs and displays project identity.
3. Which checks are read-only and non-invasive: physical manifest/header validation, registry uniqueness/lifecycle, provisioning journal terminal evidence, and spreadsheet identity.
4. How unavailable/unauthorized/unprovisioned PROJECT databases are represented without reporting them as valid or treating unknown as zero.
5. How Apps Script trigger/digest operational checks remain separate from CENTRAL/PROJECT database readiness.
6. How the existing response fields and UI are migrated without misleading legacy single-workbook status.

## 4. Decision

Do not mechanically convert `apiGetSystemReadinessStatus()` in this read-service sequence. Do not report CENTRAL-only validation as whole-system readiness. Do not enumerate or open every PROJECT database without a defined scope and failure/coverage contract.

No source, UI, schema, trigger, digest configuration, live Google resource or persisted record was changed in this audit.

**Next:** continue with another bounded business-data endpoint. Revisit System Readiness only after a separate role-aware diagnostic response and UI contract is approved.
