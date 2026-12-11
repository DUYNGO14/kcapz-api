# Database & Prisma

Prisma 7 multi-file schema is the source for application tables. PostgreSQL is hosted by Supabase; application identity is owned by NestJS and never uses `auth.users` or Supabase Auth. `PrismaService` uses the existing `@prisma/adapter-pg` adapter.

## Auth and RBAC entity relationship

```mermaid
erDiagram
  USERS ||--o| USER_CREDENTIALS : authenticates
  USERS ||--o{ SESSIONS : owns
  SESSIONS ||--o{ REFRESH_TOKENS : rotates
  REFRESH_TOKENS o|--o| REFRESH_TOKENS : predecessor_successor
  USERS ||--o{ VERIFICATION_TOKENS : receives
  USERS ||--o{ USER_ROLES : assigned
  ROLES ||--o{ USER_ROLES : assigned_to
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : granted_by
  USERS o|--o{ AUDIT_LOGS : actor
  USERS o|--o{ AUDIT_LOGS : target
  USERS ||--o{ AUTH_ACCOUNTS : links
  USERS o|--o{ LOGIN_ATTEMPTS : identifies
```

## Models and invariants

| Model/table                                 | Purpose and important constraints                                                                                                                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User` / `users`                            | UUID identity, canonical lowercase/trimmed email with global unique constraint, status, verification timestamp and `deletedAt` soft-delete marker. Check constraint rejects non-normalized email.                               |
| `UserCredential` / `user_credentials`       | Separate one-to-one password record; only `passwordHash` is stored, never plaintext. Unique `userId`; physical user deletion cascades credential removal.                                                                       |
| `Session` / `sessions`                      | User, client type, absolute expiry, revocation and last-active timestamps; indexes support user/revocation and expiry lookups.                                                                                                  |
| `RefreshToken` / `refresh_tokens`           | Unique 64-character lowercase SHA-256 hex hash; issue/expiry/use/revoke timestamps and an optional unique predecessor link for a non-branching rotation chain. Tokens must remain recorded after use so replay can be detected. |
| `VerificationToken` / `verification_tokens` | Unique HMAC-SHA-256 OTP digest, purpose, optional target email, expiry, attempt count/limit, and consumed/revoked timestamps. Atomic conditional updates enforce single use and attempt limits.                                 |
| `Role`, `Permission`                        | UUID catalog with unique stable codes. Permissions use `resource.action` codes.                                                                                                                                                 |
| `UserRole`, `RolePermission`                | Many-to-many join models with composite primary keys; reverse-side indexes support role and permission lookups.                                                                                                                 |
| `AuditLog` / `audit_logs`                   | Actor/target, action, outcome, request ID and JSONB metadata. User FKs use `ON DELETE SET NULL`, so physical user deletion cannot cascade-delete audit records.                                                                 |
| `AuthAccount` (P1)                          | Provider identity, unique `(provider, providerAccountId)` and user index; no provider tokens are stored.                                                                                                                        |
| `LoginAttempt` (P1)                         | Nullable user, SHA-256 identifier hash, optional PostgreSQL `inet` address and timestamp; composite indexes support rate/abuse review. Identifier hashing must use a keyed HMAC in application code to resist email guessing.   |

All model IDs are UUIDs. PostgreSQL table/column names are snake_case via `@@map`/`@map`; Prisma model/field names remain PascalCase/camelCase. All timestamps use `Timestamptz(6)`. `AuditLog.metadata` is JSONB. RBAC joins use composite keys rather than synthetic IDs.

## Email and soft delete

The application must normalize email with trim + lowercase before lookup/insert. The unique index is global, including soft-deleted users. Soft delete therefore retains the address; if product policy later permits reuse, a reviewed anonymization flow must replace the email with a unique non-identifying value before deletion. Do not replace the global unique constraint with an unmodeled partial index without an ADR and migration review.

## Token rotation and single use

Refresh tokens are CSPRNG opaque values at the API edge; only lowercase SHA-256 hex is stored. A token's session identifies its revocation family. `predecessorId` is unique, preventing two successor rows for one predecessor. Claim/rotate must use an atomic conditional write; on reuse, commit session-family revocation before returning unauthorized. Never delete used refresh rows as routine cleanup before the replay-detection retention window expires.

Verification-token uniqueness prevents duplicate HMAC digests. OTP is generated with `crypto.randomInt()` and stored as HMAC-SHA-256 using a dedicated secret outside the database; an unkeyed hash is insufficient for a short numeric OTP. Single-use is enforced by atomic `UPDATE ... WHERE consumed_at IS NULL AND revoked_at IS NULL AND expires_at > now() AND attempt_count < max_attempts`. Wrong-attempt increments must also be atomic and capped. Bind purpose and `targetEmail`; resend requires cooldown/rate limits and revoking the prior active code for the same user/purpose/target. Schema fields alone do not implement those application controls. Reset/change-password flows must revoke relevant sessions in the same database transaction.

## Indexes, foreign keys, and SQL checks

The schema declares indexes for common user/session/token lookups, every FK query path, role joins, audit actor/target/action chronology, and login-attempt windows. Primary and unique indexes enforce identity uniqueness, OTP digest uniqueness, join uniqueness, and a linear refresh predecessor chain.

The draft migration adds SQL `CHECK` constraints Prisma's schema language does not express: canonical nonempty email, nonempty password hash, future session/token expiry relative to creation/issue, valid 64-character lowercase hex for refresh, verification HMAC and login identifier digests, and valid OTP attempt bounds. These SQL-only checks must be retained when creating later migrations and reviewed against the target PostgreSQL version.

| Relation                                                                         | Delete behavior                                                                                             |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| User to credentials, sessions, verification tokens, role joins and auth accounts | Cascade on physical deletion; routine account deletion is soft delete.                                      |
| Session to refresh-token rows                                                    | Cascade on physical session deletion; ordinary logout sets revocation timestamps and retains token history. |
| Role/permission to join rows                                                     | Cascade; authorization services must still protect system roles and last-super-admin invariants.            |
| Audit log to actor/target user                                                   | Set null; the audit record survives.                                                                        |
| Login attempt to user                                                            | Set null; attempt history survives user removal.                                                            |

## Seed catalog

The idempotent seed creates `SUPER_ADMIN`, `ADMIN`, `STAFF`, and `CUSTOMER`, permission catalog entries for user/session/role/permission/audit management, and mappings. Initial mapping is default-deny: SUPER_ADMIN receives all seeded permissions; ADMIN receives user read/update/ban, session read/revoke and audit/role/permission read; STAFF receives `user.read`; CUSTOMER receives no admin permission. ADMIN cannot assign roles; only SUPER_ADMIN gets `user.assign_role`. This baseline does not create a user or password.

`npm run db:seed` requires `NODE_ENV=development|test` and an explicit `AUTH_SEED_CONFIRMATION` matching `NON_PRODUCTION:<database-host:port>/<database-name>`. Confirm the target independently before setting it. The configured seed command compiles `prisma/seed.ts` and the generated Prisma TypeScript client into ignored `dist/` JavaScript before executing it; this is necessary because generated `.ts` files use `.js` specifiers intended for compiled ESM output. No database seed was run during schema implementation.

## Migration workflow and current status

- `prisma.config.ts` points to the multi-file `prisma/schema` directory and `prisma/migrations`.
- The original migration SQL draft is preserved unchanged. A forward migration draft removes the schema-only MFA tables/session field and adds OTP lifecycle columns. Neither migration was applied or database status checked during this task; do not assume whether another environment has applied them.
- Before applying the forward migration, check migration status against the intended non-production database and inspect/export any MFA rows. If MFA data exists, decide retention or secure archival before scheduling the table drops. Never apply the draft blindly to production.
- Run `prisma migrate dev` only after the target has been confirmed as isolated development/test and its URL is reviewed without printing it. Never run `migrate reset`, production `migrate deploy`, or seed on an unconfirmed target.
- The forward migration drops MFA tables and session state. If either table contains data, first export and securely retain it if policy requires; confirm the application has no MFA dependency, take a verified backup, then apply the reviewed migration in a controlled non-production rollout. Production rollout requires its own approval and data-retention decision.
- After review/application on an approved development DB, run Prisma drift/status checks and integration tests; review SQL-only constraints in future migrations.

The migration draft does not establish DB connectivity, grants, TLS, RLS, or production readiness. Prisma access does not automatically apply end-user RLS. Use least-privilege runtime/migration DB roles and restrict the Supabase Data API when it is not needed. No Auth model uses Supabase Auth.
