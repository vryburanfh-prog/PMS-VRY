# WP-SI02 — User, Assignment, Authentication and Permission Field Contract Inventory
**Status:** Initial source-backed inventory; role-matrix and identity compatibility checks open  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** Users (10), Project_Assignments (12), Auth_Credentials (10), Auth_Sessions (9), Role_Permissions (10) — 51 fields

Security-sensitive values are not reproduced in this document. This inventory describes field purpose and source behavior only; it does not inspect or disclose password hashes, salts, token hashes, emails, IPs, or session values.

## 1. Users — 10 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `User_ID` | Text ID | Generated as USR sequence for new user; primary key. | Essential |
| `Email` | Text / email identity | Optional only for non-Administrator password-login accounts; if present, syntax and uniqueness are checked. | Essential identity / operational |
| `Full_Name` | Text | Required; length limit enforced. | Essential |
| `Position` | Text | Optional free text. | Operational |
| `Department` | Text | Optional free text. | Operational |
| `Role_Name` | Controlled text | Required; normalized against six supported system roles. | Essential authorization identity |
| `Is_Active` | Boolean-like flag | New user writes TRUE; login requires active user; deactivation writes FALSE and revokes sessions. | Operational lifecycle |
| `Created_At` | Timestamp | Server-set at creation. | Historical metadata |
| `Updated_At` | Timestamp | Server-set at create/update/status change. | Historical metadata |
| `Assigned_Project_IDs` | Legacy list / text | Legacy compatibility field; current user create/update writes normalized `Project_Assignments` rows. Migration may backfill normalized rows from this field only when no active normalized assignment exists. | Compatibility |

### Users source contract findings

- New user requires Full_Name and a supported Role_Name, plus either a valid Google email or a complete username/password pair. Administrator accounts are Google-authentication-only.
- Email is lowercased and unique when present. A non-Administrator password-only account may have blank Email; its username resides in Auth_Credentials.
- Current source writes/reads `Role_Name` and `Department` as physical fields. `Role_ID` and `Department_Or_Team` appear as compatibility request/response aliases in Code.gs but are not physical headers in the schema-v2 Users manifest.
- New user starts Is_Active TRUE. Login checks Users.Is_Active. Deactivation writes FALSE and revokes sessions; reactivation writes TRUE.
- Project access is resolved from normalized Project_Assignments. `Assigned_Project_IDs` is a legacy fallback/migration source, not the current normalized assignment writer.
- User deletion is a destructive server operation that removes sessions, credentials, assignments and the Users row after writing a DELETE_USER audit record; historical Audit_Logs are retained. No deletion was performed as part of WP-SI02.

## 2. Project_Assignments — 12 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Assignment_ID` | Text ID | Generated as ASG sequence; primary key. | Essential |
| `Project_ID` | Text foreign key | Required; requested Project_ID must exist before assignment. | Essential relationship |
| `User_Email` | Text / email identity | Set from current Users.Email; supports legacy matching when User_ID is absent. | Essential identity mirror / Compatibility |
| `Project_Role` | Controlled text | Set from normalized Users.Role_Name; current writer mirrors Assigned_Role. | Compatibility / role mirror |
| `Assigned_At` | Timestamp | Set at assignment creation. | Historical metadata |
| `Is_Active` | Boolean-like flag | New rows write TRUE; removed assignments write FALSE. Blank is treated active for legacy rows. | Operational lifecycle |
| `User_ID` | Text foreign key | Set from Users.User_ID; preferred identity link. | Essential relationship |
| `Assigned_Role` | Controlled text | Set from normalized Users.Role_Name; current writer mirrors Project_Role. | Compatibility / role mirror |
| `Assignment_Status` | Controlled text | New rows write Active; removed assignments write Inactive. Blank is treated active for legacy rows; inactive/revoked/removed/false/0 values are inactive. | Operational lifecycle |
| `Assigned_By` | Text / actor | Set to assigning actor email when known. | Historical metadata |
| `Assignment_Date` | Timestamp | Current writer sets the same timestamp as Assigned_At. | Compatibility / timestamp mirror |
| `Last_Updated` | Timestamp | Updated when assignment is changed or deactivated. | Historical metadata |

### Project_Assignments source contract findings

- This is the normalized project-membership table. Readers match a user by User_ID or, for legacy rows, User_Email.
- Effective assignment is active only when both status and flag checks pass: Assignment_Status blank defaults active; Is_Active blank defaults active; an explicit inactive/revoked/removed/false/0 status or false flag makes it inactive.
- Current writer sets both Project_Role and Assigned_Role to the normalized user role, both Assigned_At and Assignment_Date to the same timestamp, and both Assignment_Status and Is_Active to active/inactive states. The code does not yet declare one field in each pair as the sole canonical field.
- Assignment rows are updated when role/email/project membership changes. User deletion removes the user's assignment rows; they are not an immutable history ledger.
- Project_ID is checked against existing Projects before user creation/update. Duplicate active assignment prevention and cross-table identity uniqueness need continued audit.
- `Assigned_Project_IDs` in Users is not the current assignment writer; do not use both as independent sources of truth.

## 3. Auth_Credentials — 10 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Credential_ID` | Text ID | Generated as CRD sequence. | Essential |
| `User_ID` | Text foreign key | Required; references Users.User_ID. | Essential relationship |
| `Username` | Text / login identifier | Lowercased and unique; required for password-login credential. | Essential identity |
| `Password_Salt` | Secret material | Generated per credential; used in password hashing. Never expose in reports/UI. | Security secret |
| `Password_Hash` | Secret verifier | Derived from password and salt; raw password is not stored. Never expose in reports/UI. | Security secret |
| `Is_Active` | Boolean-like flag | New credential writes TRUE; disabled when the user is converted to Administrator. | Operational lifecycle |
| `Failed_Attempts` | Number / integer | Starts at 0; increments on failed login; resets on successful login/password reset. | Security control state |
| `Locked_Until` | Timestamp | Blank when unlocked; failed-attempt threshold sets a temporary lock; cleared on success/reset. | Security control state |
| `Created_At` | Timestamp | Server-set on credential creation. | Historical metadata |
| `Updated_At` | Timestamp | Server-set on credential creation, failed login, successful login, reset or status change. | Historical metadata |

### Auth_Credentials source contract findings

- Hybrid auth helper creates the sheet/header row when absent and appends missing expected headers; it does not delete/reorder existing columns.
- Credential creation is tied to a Users row and requires a unique username. Administrator roles cannot use password login.
- Password hash/salt are secret fields; all future inventory, export, reconciliation and diagnostics must redact their values.
- Failed_Attempts and Locked_Until implement a lockout state; successful login and password reset clear both.
- Changing a user to Administrator disables any active password credential. User deletion removes credential rows. Password reset revokes the user's sessions.
- `Password_Updated_At` is not a physical schema field; current source uses Created_At/Updated_At.

## 4. Auth_Sessions — 9 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Session_ID` | Text ID | Generated as SES sequence. | Essential |
| `Token_Hash` | Secret verifier | SHA-256-derived web-safe hash of bearer token; raw token is returned once to client and is not stored in the sheet. Never expose. | Security secret |
| `User_ID` | Text foreign key | Required; references Users.User_ID. | Essential relationship |
| `Username` | Text / login identity | Populated for password login; blank for Google OAuth. | Operational identity context |
| `Identity_Email` | Text / email identity | Populated for Google OAuth; blank for password login. | Operational identity context |
| `Auth_Method` | Controlled text | Current values PASSWORD or GOOGLE_OAUTH. | Operational authentication context |
| `Created_At` | Timestamp | Server-set on session creation. | Historical metadata |
| `Expires_At` | Timestamp | Server-set from configured session lifetime; expired sessions are invalid. | Security lifecycle |
| `Revoked_At` | Timestamp | Blank while active; set on logout, user deactivation, role/email change or explicit revocation. | Security lifecycle |

### Auth_Sessions source contract findings

- Only Token_Hash is stored; session lookup hashes the supplied token and compares against the Token_Hash column.
- A session is invalid when Revoked_At is populated or Expires_At is missing/expired.
- Logout revokes the current session; deactivation, role/email changes and password reset revoke all user sessions. User deletion removes session rows.
- The physical schema does not include Last_Activity, User_Agent or IP_Address; do not infer that these are captured or retained.
- Session sheet/header creation is additive. No live authentication/session test was performed.

## 5. Role_Permissions — 10 fields

| Field | Type / shape | Requiredness, default or behavior | Preliminary classification |
|---|---|---|---|
| `Permission_ID` | Text ID | Generated as PRM sequence for seeded rows; primary key. | Essential |
| `Role_Name` | Controlled text | One of six supported system roles. | Essential authorization key |
| `Module_Name` | Controlled text / module key | Must match a canonical system module key. `Task` is the canonical WBS execution module key. | Essential authorization key |
| `Can_View` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Create` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Edit` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Delete` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Approve` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Import` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |
| `Can_Export` | Boolean-like flag | Per-action configured permission, capped by server role ceiling. | Operational authorization |

### Role_Permissions source contract findings

- Effective permission is the intersection of configured row values and the server-side role ceiling; a row cannot grant more than the role ceiling.
- Missing role/module rows inherit the server-side ceiling. Existing rows with blank action fields evaluate false until the additive seed fills blank fields. The seed inserts missing combinations and fills only blank flags; explicit TRUE/FALSE settings are preserved.
- Administrator has broad server-ceiling access except `Client_Presentation_Export`, which requires an explicit Role_Permissions grant even for Administrator.
- `Task` is the canonical module key in the permission catalogue and UI/server checks. Former module key rows in any deployed workbook require a separate, backed-up pre-deployment reconciliation; no live permission rows were inspected or changed.
- Six supported system roles are used by the source role policy. Module key `Client_Presentation_Export` is default-deny and separate from ordinary WBS/Projects permissions.
- Role_Permissions is configuration, not user-generated business history. Do not infer that the role ceiling is fully represented by rows alone.

## 6. Cross-table identity and lifecycle rules

1. Users.User_ID is the normalized user identity key. User.Email may be blank only for eligible non-Administrator password-only accounts.
2. Auth_Credentials.User_ID and Auth_Sessions.User_ID reference Users.User_ID. Credential Username is unique in Auth_Credentials.
3. Project_Assignments links User_ID (preferred) and User_Email (legacy matching) to Project_ID. Project_ID must exist in Projects.
4. Current assignment scope is resolved from Project_Assignments, not from Users.Assigned_Project_IDs as a second active writer.
5. Role_Permissions uses Role_Name + Module_Name as its logical role/module key; Permission_ID is its row identity.
6. User deactivation revokes sessions but does not delete assignment or credential rows; credential active state is separately checked at password login.
7. User deletion removes the user's Auth_Sessions, Auth_Credentials, Project_Assignments and Users rows after an audit record is written. Audit history remains, but the assignment table itself is not a permanent history store.

## 7. Open checks

1. Resolve the canonical field in each Project_Assignments duplicate pair: Project_Role/Assigned_Role, Assigned_At/Assignment_Date; confirm why both are needed and all readers before any future deprecation.
2. Confirm whether Assignment_Status and Is_Active are intentionally dual lifecycle gates; define conflict precedence and blank semantics for legacy rows.
3. Verify all Users.Assigned_Project_IDs migration/backfill and any fallback reader; confirm no current write path re-populates it.
4. Verify User_ID/User_Email identity matching and duplicate active assignments across email changes, missing User_ID values and restored users.
5. Review multi-step user create/update/delete partial-failure behavior and audit completeness without executing any live mutation.
6. Confirm all Auth_Credentials/Auth_Sessions writers/readers, secret redaction paths, credential lockout semantics and session revocation coverage. Do not copy or output credential/session values.
7. Verify Role_Permissions blank/missing row semantics, all six role ceilings, canonical Task key and Client_Presentation_Export default-deny behavior using source tests only.
8. Confirm the additive auth header initializer and role-permission seeder are never run against live data as part of this audit.

## 8. Validation status

- Header names/order: exact match to supplied sample for all five tables (51 fields).
- User, assignment, auth, session and permission source functions inspected.
- Security-sensitive cell values were not reproduced.
- No source code, schema, workbook header, row, credential, session or permission record was changed.
- No live Sheet, account, role, credential, session or identity operation was performed.

**Disposition:** Initial source-backed field contract is documented. Cross-consumer, migration, import/export, multi-step recovery and all-role permission regression review remain open; WP-SI02 remains In Progress.
