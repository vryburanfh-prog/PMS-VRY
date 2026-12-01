# Phase 1 Acceptance Checklist

**Phase:** Stabilization, audit, security, data integrity  
**Status:** Active; targeted code remediations CI-validated, runtime acceptance pending.  
**Current branch:** `pms-modernization/phase1-atomic-id-inventory`  
**Stack:** PR #100 → PR #102. Both open; neither merged/deployed.

## Implemented and CI-validated

- [x] Snapshot insertion lock, header-aware collision scan, locked ID-based deletion, and bulk cache invalidation (PR #100).
- [x] Atomic generated-ID insert helper and caller-supplied-ID insert helper.
- [x] All 19 generated-ID call sites across `Code.gs` and `Security.gs` migrated; static gate prevents legacy allocator call sites.
- [x] Baseline revision allocation and live source-table snapshot capture occur under the insertion lock.
- [x] Password login failure counters and lockout state update under ScriptLock.
- [x] User email and credential username uniqueness checks execute under the insertion lock.
- [x] User creation rolls back the new user row if credential creation fails.
- [x] Google ID-token claims are safely parsed and validated (audience, authorized party, subject, issuer, verified email, expiry, issued-at bounds).
- [x] CSV formula-prefix defense has regression tests and preserves numeric negative values.
- [x] Targeted XSS hardening across registry, WBS/schedule, project/portfolio, progress logs (including daily-log table output), weekly reports/print exports, workload, procurement, financials, governance audit, and portfolio roll-up renderers. Additional daily-log regression assertions included in successful consolidated CI run #46661087415; subsequent source-syntax correction is awaiting its own CI confirmation.
- [x] Inline script syntax regression test, mocked-runtime tests, and consolidated Node CI passed on commit `ee676f4627d96c4ac2d0357aa1f6cebd0ba1eeac`.

## Still open / acceptance work

- [x] Remediate identified Presentation.html registry/filter/WBS/workspace dynamic HTML sinks and add regression tests. CI run #669 passed for expanded Presentation security regression checks, including Project Register edit payload and report print-view escaping; full source/taint audit and runtime/browser validation remain pending.
- [ ] Real Apps Script runtime tests using an isolated non-production spreadsheet.
- [ ] Concurrent create tests for generated IDs, supplied project IDs, baseline revisions, and username/email uniqueness.
- [ ] Validate cache invalidation, failure/lock release, and project deletion against Apps Script runtime.
- [ ] Backup/restore and rollback test.
- [x] Remediate concurrent last-trusted-Administrator deletion race by moving the active-admin check and target re-read under the same ScriptLock; regression assertion passed in CI run #46661087415. Live Apps Script concurrency validation remains pending.
- [ ] Review consolidated PR diff and resolve any findings.
- [ ] PR #100 merged into main after review.
- [ ] PR #102 rebased/stack base updated and merged only after PR #100 and Phase 1 acceptance.
- [ ] No production deployment until acceptance and review.

### Source syntax follow-up (2026-12-01)

Direct inspection of the current PR source found two literal `\\n` sequences in `Presentation.html` that would break JavaScript parsing in the `startEditProject` and controls-registry renderer functions. Corrected in commit `ca9cc4cfa9900af8ee99a2bcdce0010dcd9ffe3c`. The existing CI run #46661087415 validates Node regression tests but does not parse the full HTML application's inline JavaScript; rerun/extend syntax validation for the corrected head before treating this item as closed.

## Runtime test guide

See `PHASE1_RUNTIME_TEST_PLAN.md` for the isolated runtime test matrix and evidence requirements.


### Live Apps Script runtime testing access constraint (2026-12-01)

ChatGPT's available Google Drive integration is disabled by administrator policy (`DISABLED_BY_ADMIN` / `NOT_AVAILABLE`), and no direct Apps Script execution/deployment connector is available in this session. Therefore, the live spreadsheet/script cannot be opened or modified from this session and production/live concurrency tests cannot be run here. Continue with source review, mock/runtime harness tests, and CI; isolated live Apps Script validation remains a hard Phase 1 acceptance blocker until authorized connector access is available. Do not run destructive tests against the live database.
