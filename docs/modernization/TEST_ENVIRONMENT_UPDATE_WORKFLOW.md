# Controlled Test Environment Update Workflow

**Status:** Added to the Phase 4 integration branch as the intended test-release operating procedure. This document does not authorize production deployment, a destructive database reset, or a fresh-database initialization.

## Objective

Provide one repeatable, zero-paid-service workflow from the single active development branch to the isolated PMS-VRY test Apps Script project and its designated test Google Sheet.

The intended sequence is:

1. Validate the selected source branch and test target.
2. Synchronize Apps Script server and HTML source.
3. Pull the remote source back and compare it with the branch.
4. Preflight the test spreadsheet and select an explicitly approved migration.
5. Back up the test spreadsheet where the migration requires it.
6. Execute only the approved additive migration against the test database.
7. Verify schema, headers, preserved records, and migration report.
8. Create/update a test web-app deployment only after the source and database gates pass.
9. Run runtime/browser acceptance checks and record defects against the same active branch.

## Current automation

The existing manual GitHub Actions workflow is:

`.github/workflows/push-phase3-to-integration-test.yml`

Despite its historical filename, it is the Phase 4 integration-test source push. It:
- accepts only `pms-modernization/phase4-integration-workflow`;
- requires an explicit test-target confirmation;
- requires the test Script ID, test Spreadsheet ID, and clasp credentials as repository secrets;
- clones and verifies the configured Apps Script project identity;
- overlays root-level `.gs` and `.html` files while preserving the cloned test project's manifest and script identity;
- pushes the source and pulls it back for content comparison.

This workflow currently synchronizes source only. It does **not** migrate or reset Google Sheets data, publish a web-app deployment, or perform runtime acceptance. A successful source sync must not be reported as a successful database migration or web-app deployment.

## Database migration gate

Database changes must be a separate, explicitly selected operation. Before execution:

- Confirm the Apps Script project is bound/configured to the intended test spreadsheet; never infer this solely from a secret being present.
- Confirm the spreadsheet ID against the designated test target using an authorized, read-only check.
- Identify the exact migration function and version, its affected tabs/columns, expected row-preservation behavior, and rollback/recovery procedure.
- Create and verify a recoverable backup when the migration runbook requires one.
- Refuse to run if target identity, schema prerequisites, trusted administrator requirements, or backup checks fail.
- Run the migration only on the test target and capture its structured report.
- Verify required tabs and ordered headers, preserved populated values, row counts, and migration-specific invariants.
- Stop on partial failure. Do not improvise destructive rollback by deleting tabs or columns.

The existing additive `runPMSecurityMigration_()` is not interchangeable with a fresh database initializer. Its runbook requires a disposable test copy, trusted-administrator readiness, and a backup. It must be run only after those prerequisites are verified.

### Fresh database initialization remains blocked

`FRESH_DATABASE_INITIALIZATION_SPEC.md` and `PHASE1_5_DATABASE_SCHEMA_MANIFEST.json` identify the manifest as `DRAFT_INCOMPLETE`. Some legacy tabs lack authoritative ordered headers. Therefore:
- do not run a fresh-database initializer;
- do not guess or invent missing headers;
- do not repurpose `apiStartFreshDatabase` as a migration;
- do not clear or replace the existing test or production database;
- finalize the full Phase 1–5 schema inventory only after the required legacy evidence and Phase 5 schema work are complete.

## Test web-app deployment gate

Source synchronization does not publish a new web-app version. After database migration and verification:

- confirm the test Script ID and test deployment target;
- record the current test deployment/version before changing it;
- create a new version/deployment or update the test deployment using a controlled, reviewed action;
- retain the previous known-good test version for rollback;
- verify the returned deployment/version details and test URL;
- run sign-in, role/access, core module, database read/write, and denied-access smoke tests.

Do not publish to production from this test workflow. Production remains a separate release decision requiring explicit owner approval, backup, and release checklist completion.

## Acceptance record

For every test update, record:
- branch and commit SHA;
- target Script ID and Spreadsheet ID (never print credentials or tokens);
- source push and pull-back verification result;
- migration name/version, backup reference, report, and schema/data verification result, or a clear statement that no migration was run;
- test deployment/version and URL, or a clear statement that no deployment was published;
- runtime/browser test results and unresolved defects.

## Cost and safety boundary

Use GitHub Actions and native Apps Script, Google Sheets, and Drive capabilities already available to the user. Do not introduce paid runners, paid APIs, subscriptions, or external database services. Respect free quotas and Drive storage limits. Never print clasp credentials, tokens, password hashes, or sensitive user records in workflow logs.

## Implementation status

- [x] Existing manual test-only source push workflow identified and documented.
- [x] Branch/target confirmation and source pull-back verification retained.
- [x] Database migration and fresh-database safety gates documented.
- [x] Test deployment and acceptance gates documented.
- [ ] Automated test-spreadsheet identity/read-only preflight.
- [ ] Approved additive migration execution and structured result verification.
- [ ] Controlled test web-app version/deployment step.
- [ ] End-to-end runtime acceptance automation.

The unchecked items are implementation work, not capabilities already delivered. Until they are implemented and tested, the operator must perform those later stages separately and manually. No spreadsheet or Apps Script project is modified merely by adding this procedure.
