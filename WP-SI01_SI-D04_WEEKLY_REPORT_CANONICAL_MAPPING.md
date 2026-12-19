# SI-D04 — Weekly Report Canonical / Legacy Field Mapping

**Disposition:** Source-level implementation complete; runtime/browser/live Sheets acceptance remains pending.  
**Work package:** WP-SI01 — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source/test checkpoint:** `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`

## Canonical field contract

| Canonical field | Read-only legacy aliases |
|---|---|
| `Ongoing_Activities` | `Activities_Completed`, `Ongoing_Tasks` |
| `Pending_Activities` | `Pending_Tasks` |
| `Accomplishments` | `Key_Accomplishments` |
| `Issues_Encountered` | `Major_Concerns`, `Risks_and_Issues` |
| `Next_Steps` | `Planned_Activities` |
| `Management_Attention_Required` | `Management_Support_Required`, `Management_Support_Needed` |

**Precedence:** a populated canonical value wins. If it is blank, the read adapter uses the first nonblank documented legacy alias. For issue narratives, distinct legacy concern/risk values are combined only when the canonical Issues_Encountered field is blank. Pending Activities is not used as a fallback for Next Steps.

## Implemented

### Server write path

- Added `normalizeWeeklyReportRecord_` as the single canonical/legacy projection helper.
- `apiSaveWeeklyReport` accepts canonical fields and legacy request aliases for backward compatibility.
- The persisted update/create payload writes canonical fields only: Ongoing_Activities, Pending_Activities, Accomplishments, Issues_Encountered, Next_Steps and Management_Attention_Required, alongside the other canonical report fields.
- Legacy aliases such as Activities_Completed, Planned_Activities, Key_Accomplishments, Major_Concerns, Risks_and_Issues, Management_Support_Required and Management_Support_Needed are not written by the new save path.
- Existing update behavior writes only supplied object keys. Omitted legacy columns remain unchanged; there is no bulk historical rewrite.

### Read and consumer paths

- `apiGetProgressAndWeeklyReports` applies the canonical read adapter to historical Weekly_Reports rows.
- `apiGetProjectOverviewData` applies the same adapter before selecting the latest current-week narrative. Canonical Accomplishments, Ongoing Activities, Issues Encountered, Management Attention and Next Steps are used.
- The Weekly Reports cards and edit form read canonical properties.
- The form submits canonical properties.
- The print view reads canonical properties.
- CSV export uses an explicit canonical field list instead of exporting inconsistent legacy aliases.
- Pending Activities and Next Steps remain separate fields throughout the Overview and Weekly Reports consumers.

### Physical schema and history

- No physical headers were added, removed, renamed or reordered.
- Existing legacy columns remain in the schema for historical compatibility.
- No historical Weekly_Reports row was rewritten or migrated.
- No live spreadsheet was inspected or changed.

## Regression evidence

Passing workflows on the source/test checkpoint:

| Workflow | Run | Result |
|---|---:|---:|
| Weekly Report Contract Regression | #5 | 5 passed, 0 failed |
| WBS Leaf Regression | #189 | 95 passed, 0 failed |
| WBS Consumer Parity Regression | #8 | 102 passed, 0 failed |
| Project Progress Integrity Regression | #33 | 11 passed, 0 failed |
| Database Schema Regression | #109 | 48 passed, 0 failed |
| Composite Permission Regression | #27 | 15 passed, 0 failed |

Weekly Report coverage verifies canonical precedence, legacy fallback, legacy request compatibility, canonical-only writes, normalized read paths, Overview field separation, canonical UI submit/display/edit/print/export, and retention of existing schema headers.

## Boundaries

No live Sheets, Apps Script runtime, browser rendering, user role, production report, physical schema migration, historical backfill, deployment, merge, paid service or destructive test was performed. Browser and live-data acceptance remains reserved for the user's final acceptance stage.

## Disposition and next work

SI-D04 is **Source-level implementation complete**. WP-SI01 remains **In Progress**.

**Next approved sequence:** SI-D05 and SI-D06 together — dependency representation/reconciliation and Project archive/restore status preservation. Follow the approved recovery plan; do not start SI-D07 or SI-D08 out of sequence.

## Superseding next-work note — 2026-12-19

SI-D04 remains **Source-level implementation complete**. The earlier next-sequence sentence above is historical and superseded; SI-D05 and SI-D06 are now complete. The current approved next finding is **SI-D07 only** — import preflight, explicit table coverage, uncertain-state detection and controlled restore/recovery. See the latest DEVELOPMENT_STATUS.md, WP-SI01_DECISION_AND_RECOVERY_PLAN.md and NEXT_SESSION_CONTINUATION_PROMPT.md.
