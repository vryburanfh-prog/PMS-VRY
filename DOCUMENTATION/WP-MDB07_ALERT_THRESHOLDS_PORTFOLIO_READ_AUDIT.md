# WP-MDB07 Candidate Audit — Alert Thresholds Portfolio Read

**Disposition:** Deferred — do not convert in the current bounded read-service sequence  
**Date:** 2026-12-26  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetAlertThresholdsData(activeProjectId, options)`  
**UI caller:** Alert / threshold dashboard surface in `SOURCE_CODE/index.html`

## 1. Source-backed findings

The endpoint is not a single-Project read, even when an `activeProjectId` is supplied. The ID is used to mark focus alerts; the method still aggregates every project visible to the authenticated context.

The current source reads four domains through `safePhase14Rows_()`:
- Projects
- Team_Workload
- Financial_Monitoring
- Procurement_Logistics

The helper uses `getMasterSpreadsheet_()` and `getTableRecords_()`. Financial and procurement reads additionally enter `withPhase10MutationLock_()`. These are legacy active-workbook reads, not typed CENTRAL/PROJECT reads.

## 2. Blocking identity and ownership issue

The resource-overallocation rollup groups people by `(Employee_ID || Employee_Name).toLowerCase()` across multiple projects. The accepted multi-database identity gate does not establish global Employee_ID uniqueness, and Employee_Name is not a safe cross-project identity key. A mechanical switch from central generic readers to project readers would therefore create an unproven cross-project person merge.

The V9 role manifest places Team_Workload in each PROJECT database, while Projects is CENTRAL. Converting this endpoint requires a bounded multi-project portfolio aggregation implementation with explicit source coverage, unavailable-source behavior, provenance/watermark handling and a resolved person-identity contract. It cannot be handled as a simple single-project read-service conversion.

## 3. Decision

- Do not convert `apiGetAlertThresholdsData()` as part of MDB07-07G single-project service increments.
- Do not merge employee rows by Employee_Name or assume Employee_ID is globally unique.
- Do not use a global Team_Workload table as a substitute for project-local sources.
- Keep current endpoint and helper unchanged until the accepted identity and portfolio aggregation contracts can be implemented and tested as one bounded portfolio service.
- No threshold values, calculation rules, UI behavior, source code, schema or live data were changed in this audit.

**Next step:** continue only with another genuinely bounded CENTRAL-only or single-Project read endpoint. The Alert Thresholds portfolio read remains deferred to the separately mapped portfolio aggregation work.
