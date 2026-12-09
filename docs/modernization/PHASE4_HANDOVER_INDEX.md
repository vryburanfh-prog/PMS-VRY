# PMS-VRY Phase 4 Handover Index

**Repository:** [vryburanfh-prog/PMS-VRY](https://github.com/vryburanfh-prog/PMS-VRY)  
**Consolidation PR:** [#108 — Phase 4 integration and workflow improvements](https://github.com/vryburanfh-prog/PMS-VRY/pull/108)  
**PR state:** Draft / Open / Unmerged  
**Application/schema/test validation head:** `e1526e7778e65b5e6d79624eb7cb4e4dd8864190`  
**Canonical schema version:** `2026-12-09-source-first-3` — 47 required source-derived tables, zero optional compatibility tabs, zero required header gaps.  
**Handover package workflow:** [Build Phase 4 Source Handover Package](https://github.com/vryburanfh-prog/PMS-VRY/actions/workflows/build-phase4-handover.yml).

## Handover contents

The downloadable `PMS-VRY-Phase4-Source-Handover.zip` contains:

- `appsscript/`: repository-root Apps Script `.gs` source and HTML application templates.
- `src/`: supporting calculation, adapter, dashboard, and contract modules.
- `tests/`: regression suites and test fixtures.
- `docs/`: modernization roadmap, Phase 4 cross-module audit log, transaction regression matrix, source release-gate review, Change Set and idempotency runbooks, source-derived database schema manifest, fresh database initialization specification, and TEST environment workflow.
- `.github/`: CI workflows and supporting repository scripts.

## Automated validation evidence

The exact application/schema/test head `e1526e7778e65b5e6d79624eb7cb4e4dd8864190` passed all three free GitHub Actions workflows:

| Workflow | Result |
|---|---:|
| Project Controls | 816 / 816 |
| Project Health | 243 / 243 |
| PMO Snapshot Insert Integrity | 236 / 236 |
| **Total** | **1,295 passed / 0 failed** |

The handover package build also succeeded on PR head `98b8fd705be3d8baad65c1749077edb626b2d5c8`; subsequent changes to the transaction matrix, fresh-database specification, and handover metadata are documentation/workflow metadata updates only. A fresh package build is triggered by the current handover metadata update.

## Schema and hierarchy disposition

- Active hierarchy: **Project → Main WBS → Activity → Sub-Activity → Task**.
- The retired Sub-WBS tab, API, form fields, foreign-key headers, archive path, and legacy parent fallback are absent from active runtime source.
- The manifest has 47 required ordered-header tables (44 `DB_CONFIG.TABS` plus 3 auxiliary tables), zero optional compatibility tabs, and zero `Sub_WBS_ID` / `Related_Sub_WBS_ID` fields.
- Schema status is `SOURCE_SCHEMA_APPROVED` and `authoritativeForFreshInitialization=true`, but approval permits guarded creation of a separate fresh spreadsheet only. `liveDatabaseMutationAuthorized=false`.
- The source-sync workflow checks the existing TEST project's `appsscript.json` and refuses to push unless `webapp.executeAs = USER_DEPLOYING`. It does not change the manifest or publish a WebApp deployment.

## Important limitations

- These are Node, VM, mock, and static checks. They do not prove live Apps Script runtime behavior, real Google identity/authorization, deployed browser behavior, Google Sheets concurrency, or actual backup/import/restore behavior.
- The handover ZIP is a source archive, not a ready-to-deploy clasp project. The repository has no `appsscript.json` or `.clasp.json`; no Script ID, spreadsheet ID, OAuth credential, repository secret, Script Property value, or deployment credential is included.
- The isolated `PMS-VRY-INTEGRATION-TEST` Apps Script project and spreadsheet remain separate from production. No source sync, spreadsheet initialization, database binding, TEST WebApp deployment, or live acceptance has been performed.
- No unresolved legacy header gaps remain in the source-derived schema. Phase 5 implementation has not started.

## Phase boundary and disposition

Phase 4 source-level retirement, schema reconciliation, regression coverage, and handover documentation are assembled. PR #108 remains Draft/Open/Unmerged. No production deployment, clasp synchronization, migration, live spreadsheet modification, or production data change was performed.

Live runtime and deployment acceptance remain separate release gates and are explicitly unverified. Production remains untouched.

## Artifact retention

The GitHub Actions artifact is retained for 30 days from its build. Download and store a permanent copy in your secure project records if required.
