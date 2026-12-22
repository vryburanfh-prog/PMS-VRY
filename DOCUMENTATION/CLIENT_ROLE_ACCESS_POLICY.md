# Client Role Access Policy

**Date:** 2026-12-22  
**Status:** Implemented at source level; permission regression CI pending. No merge or deployment.

## Approved role definition

The **Client** system role mirrors the existing **Management** role's read-only project-workspace access, with two explicit exclusions:

- Tab 14 — Procurement & Logistics (Procurement_Logistics)
- Tab 15 — Financial Monitoring (Financial_Monitoring)

Client access is therefore:

- Tabs 1–13: view-only, including Approvals (Tab 13).
- Tabs 14–15: no access.
- Project Register, Users & Permissions, Audit Logs, and Excel Import/Export: no access.
- No create, edit, delete, approve, import, or export permissions.

## Implementation scope

- Added Client to the canonical supported system-role list and role normalization.
- Added a server-side permission ceiling that grants view-only access to the same project modules as Management except Procurement & Logistics and Financial Monitoring.
- Updated page authorization so Client can open WBS and Schedule (Tab 2), while Procurement and Financial Monitoring remain denied.
- Added Client to both Add User and Edit User role selectors.
- Added focused regression tests for the permission ceiling, page access, and role selectors.
- Extended the existing Composite Permission Regression workflow to execute the Client role tests.

## Security and data notes

- Frontend navigation visibility is derived from server-issued page access; direct tab selection is also checked.
- Backend module operations continue to use the server-side effective permission matrix. The Client ceiling denies the two excluded modules even if a Role_Permissions row is overly permissive.
- Existing project-assignment scoping remains in force.
- No database schema or existing user record is changed by this source update. Client permission rows can be added through the existing default permission seeding process; missing rows inherit the conservative server-side role ceiling.
- Existing Management, Administrator, Project Director, Project Manager, Assistant Project Manager, and Project Team Member policies are otherwise unchanged.

## Acceptance boundary

Source-level implementation and automated regression are separate from live Apps Script/browser acceptance. Verify a test Client account against tabs 1–13, attempt direct access to tabs 14–15, and verify that corresponding backend reads/actions are denied. Live Google Sheets/runtime verification remains part of the user's final acceptance stage.
