# Phase 3 API Signature Inventory

**Generated:** 2026-12-03  
**Source files:** `Code.gs`, `Governance.gs`, `Security.gs`

The machine-readable inventory is [PHASE3_API_SIGNATURES.json](PHASE3_API_SIGNATURES.json). It records every top-level `api*` declaration, its source file, parameter names, and a preliminary static guard-path label.

## Coverage

- **103 application RPC declarations** across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`.
- **5 security/dispatch entry points** in `Security.gs`.
- **108 declarations total** in the manifest.
- The tokenized client-deck reader is explicitly labeled as a public bearer-token projection; it is not a private dashboard method.

## Interpretation

This inventory is a source-signature index, not a complete OpenAPI schema. Parameter names do not describe nested payload properties, return types, error contracts, idempotency, or side effects. Guard labels are static triage only; they do not certify runtime authorization. The separate [API inventory](PHASE3_API_INVENTORY.md) records delegated and specialized authorization paths.

The automated test `tests/api-signature-inventory.test.js` compares the JSON manifest against current Apps Script function declarations. Any API signature addition, removal, or parameter change must update the manifest in the same change.

## Remaining contract work

For each endpoint family, complete nested request/response field schemas, validation constraints, error codes, side effects, locking/idempotency behavior, and cross-module dependencies. Prioritize calendar/Gantt, progress/weekly reports, change approvals, unified actions, document control, quality records, and baseline operations.
