# PMS-VRY Clean TEST Database Scaffold

**Status: NOT READY FOR LIVE PMS BINDING.** This is a schema-discovery scaffold, not a certified operational database.

## Contents
- Blank workbook tabs use the exact names listed in `DB_CONFIG.TABS` on the Phase 4 source baseline, plus Escalations, PMO_Snapshots, and Client_Presentations.
- Header rows are included only where exact additive headers were explicitly found in the reviewed Phase 4 migration or source header constants.
- `SCHEMA_MANIFEST` identifies tabs with verified additive headers and tabs intentionally left blank.
- No user accounts, credentials, sessions, projects, financial records, audit history, or operational data are included.

## Important limitations
1. The Phase 4 audit previously recorded **18 unresolved authoritative legacy-header gaps**. This package does not guess their identities or column names.
2. Some populated header rows are additive migration columns, not complete canonical schemas.
3. Blank tabs are deliberate placeholders. They are not proof that the PMS can operate without those schemas.
4. **Do not bind this workbook to the PMS web app or use it for live testing** until all pending headers are reconciled against authoritative historical/source definitions and schema acceptance tests pass.

## Source baseline
- Repository: `vryburanfh-prog/PMS-VRY`
- Source branch: `pms-modernization/phase4-integration-workflow`
- Source commit: `93bd529168d122d63d5a3df0060c99c44ab007e7`
- Template branch: `pms-test-database-template`

## Download
The GitHub Actions workflow builds an Excel workbook and uploads it as an artifact named **PMS-VRY-Clean-TEST-Database-Scaffold**. Open the repository's Actions tab, select **Build Clean TEST Database Template**, open the latest successful run, and download the artifact.

## Next safe steps
1. Download and retain this workbook as a disposable schema-review copy.
2. Resolve all 18 legacy-header gaps from authoritative historical schema/source records.
3. Complete pending sheet headers and validate required columns, uniqueness, compatibility, and API contracts.
4. Only then upload/convert it to Google Sheets and bind a separate TEST Apps Script project.
5. Keep the existing TEST spreadsheet and production spreadsheet untouched.
