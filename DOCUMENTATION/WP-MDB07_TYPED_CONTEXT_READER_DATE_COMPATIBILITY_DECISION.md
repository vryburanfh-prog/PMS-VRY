# WP-MDB07-07J — Typed Context Reader Date Compatibility

**Status:** Implemented — source / isolated compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source:** `SOURCE_CODE/MultiDatabaseAuthorization.gs` — `getPmsContextTableRecords_()`  
**Regression:** `tests/multi_database_context_reader_date_serialization.test.js`

## 1. Finding

The legacy `getTableRecords_()` adapter converts Date-valued cells to `yyyy-MM-dd` using the Apps Script project time zone. The new typed `getPmsContextTableRecords_()` adapter previously returned raw Date objects. This created a response-compatibility difference for every endpoint using the typed reader and could expose non-serializable Date objects through HTML-service responses.

## 2. Correction

The typed reader now applies the same Date conversion as the legacy reader while projecting manifest-defined columns:

- Date values are formatted with `Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd')`.
- Non-Date values remain unchanged.
- Blank-row omission, physical `_rowIndex`, manifest ownership, exact header count/order checks and typed context enforcement remain unchanged.
- The PROJECT/CENTRAL role manifest remains the authority for table ownership and header definitions.
- No generic legacy reader routing or active-workbook fallback was introduced.

This is a compatibility correction to the typed adapter, not a schema or business-rule change.

## 3. Regression evidence

Eight focused Node test cases were added. At source commit `cc227ca390180067e64ae645d273aceb95169347` and test checkpoint `89580fee41b4a98983ee3edecc6727eabc313771`, the committed reader source passed **8/8 deterministic behavior checks** in an isolated V8 compatibility harness.

Coverage includes Date serialization, non-Date value preservation, physical row indexes, blank-row omission, empty sheets, role-manifest ownership, missing-sheet rejection, and header-count/order mismatch rejection.

The checked-in Node test file was not run under the native Node test runner. GitHub checkout could not resolve `github.com` in the prior execution environment; no Actions run is claimed. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.

## 4. Operational boundary

No Apps Script runtime, browser, live Script Properties, Google Sheets/Drive, permission change, schema change, migration, trigger, email, merge, deployment or cutover operation was performed. No persisted record or live database changed.

**Disposition:** MDB07-07J is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
