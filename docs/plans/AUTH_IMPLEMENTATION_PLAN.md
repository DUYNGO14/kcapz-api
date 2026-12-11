# Custom Auth implementation plan

> **Status (2026-12-11):** Auth has not started. Foundation remediation is PARTIALLY_RESOLVED; see [Remediation Report](../audits/REMEDIATION_REPORT.md). Do not start Auth until the manual credential and lint gates are closed.

## M0 — Foundation and remediation

- [x] Inspect manifest, lockfile, source, Prisma config/schema, TypeScript and Vitest config.
- [x] Replace credential-like values in `.env.example`; add dotenv ignore coverage. **Manual provider rotation remains open.**
- [x] Remove Supabase Auth Admin API usage, wrapper, and Auth-only dependency. PostgreSQL connection check uses Prisma `SELECT 1`.
- [ ] **BLOCKED:** make type-aware Oxlint run on this Windows host. Application Control blocks the installed `tsgolint.exe`; keep type-aware lint enabled.
- [x] Add Zod environment validation and ConfigModule; do not load `.env.example` as runtime fallback.
- [x] Add Prisma ConfigService wiring, lazy singleton and disconnect lifecycle, `/health` and DB-backed `/health/ready`.
- [x] Configure `/api/v1`, DTO validation, safe global exception envelope, request IDs, serialization, CORS allowlist, cookie parser, throttling, Swagger and Observe.
- [x] Add tests for config, validation/error handling, health readiness behavior, Prisma client lifecycle and DB-independent E2E routes.
- [ ] Confirm credential revocation and exposure history. This checkout has no commits, so Git history is unavailable.
- [ ] Verify DB connectivity and integration tests against an explicitly approved isolated non-production DB.
- **Evidence:** generate/build pass; unit tests 12/12; coverage 81.75% statements (includes generated Prisma internals); DB-independent E2E 2/2; lint blocked by Windows policy. No database connectivity or migration run.
- **Gate:** provider credential rotation confirmed; lint passes with type-aware mode; supported Node runtime declared; isolated test DB verified.

## M1 — Auth data model

- [x] Define P0 models `User`, `UserCredential`, `Session`, `RefreshToken`, `VerificationToken`, `Role`, `Permission`, `UserRole`, `RolePermission`, `AuditLog` in Prisma 7 multi-file schema.
- [x] Add schema-only P1 expansion models `AuthAccount`, `LoginAttempt`.
- [x] Add UUID IDs, snake_case mappings, timestamptz, JSONB audit metadata, FK policies, composite join PKs, unique constraints and query indexes.
- [x] Add normalized-email, token digest hex, OTP attempt-bound and token/session timestamp checks to the migration SQL drafts.
- [x] Add idempotent role/permission catalog seed with no user/password bootstrap and explicit non-production target confirmation.
- [x] Generate SQL offline for review; **migration has not been applied** because no isolated development/test database was confirmed.
- [x] Add an offline forward-only migration draft to remove deferred MFA tables/session field and add OTP lifecycle columns; the original migration remains unchanged.
- [ ] Confirm target migration status and inspect/export any MFA data before applying the forward migration to an approved development/test database.
- [ ] Review the initial role matrix with product/security owner before enabling the seed on a DB.
- [ ] Confirm an isolated development/test DB and apply the migration there; verify migration status/drift and DB constraints.
- [ ] Add DB integration tests for foreign keys, uniqueness, refresh rotation/reuse concurrency, token consume races, and audit survival on user deletion.
- **Gate:** role matrix approved; migration reviewed/applied only on a confirmed isolated DB; DB integration/concurrency tests pass. Never run against production in this task.

## M2 — Register, login, JWT

- [ ] Allowlisted DTOs, normalized email, bcrypt byte limit/cost benchmark.
- [ ] Register + CUSTOMER assignment transaction; generic public responses.
- [ ] Local/JWT strategies, global auth guard, explicit public marker, current-user access, status/session checks.
- **Gate:** duplicate, invalid credentials, token signature/issuer/audience/expiry tests.

## M3 — Sessions and refresh

- [ ] Opaque random refresh token, hash at rest, absolute session expiry.
- [ ] Atomic rotation and reuse family revocation committed before unauthorized response.
- [ ] Cookie/CSRF/Origin contract, logout/revocation and session ownership APIs.
- [ ] Agree frontend memory-token and single-flight/multi-tab behavior.
- **Gate:** reuse/concurrency/rollback, revoked session, CSRF and cookie tests.

## M4 — Email and recovery

- [ ] Approve SMTP provider/dependency before adding it; mail adapter and fake-mail tests.
- [ ] Registration verification, forgot-password and email-change flows with `crypto.randomInt()` OTPs stored as HMAC-SHA-256 using a dedicated secret, purpose/target binding, short expiry, atomic attempt limits, one-time consume, resend cooldown/rate limit and revocation of prior active codes.
- [ ] Email/password login, Google Login and refresh do not require an extra KCAPS OTP. Do not add OTP to login/refresh.
- [ ] Revoke sessions after reset; generic responses and throttling.
- **Gate:** replay/expiry, enumeration, mail failure tests.

## M5 — Authorization and user management

- [ ] DB-backed roles/permissions and ownership checks; admin policy and safe profile/admin DTOs.
- [ ] Audit admin role/status operations; block self-escalation and unsafe last-super-admin changes.
- **Gate:** IDOR, downgrade, escalation, banned-user and concurrency tests.

## M6 — Admin security and integration

- [ ] Agree frontend contract and error mapping. Google OIDC only if separately in scope; never auto-link on email alone.
- **Gate:** frontend contract and relevant auth security tests. MFA is not an MVP or production gate.

## M7 — Release gate

- [ ] Unit/integration/E2E, Oxlint, build, dependency review, OpenAPI and security review.
- [ ] Review secrets, logging, cookies, CORS/CSRF/rate limits, DB grants, backup and recovery.
- [ ] Approve staging migration/deployment separately; no production action without authorization.

## Decisions to settle before Auth implementation

Customer/admin TTLs; cookie domain/path/SameSite and CSRF bootstrap; OTP expiry/attempt/cooldown policy; role matrix; SMTP provider; supported Node runtime; frontend origin topology. The API documents are target contracts pending these decisions.

## Definition of Done

Register/login/logout/refresh/recovery and RBAC are implemented with session revocation; email OTP for registration, password recovery and email change has expiry, attempt limits, resend controls and atomic single-use; no OTP is required for login, Google Login or refresh; secrets are absent from API/logs; migration is reviewed; relevant tests/lint/build pass with recorded evidence; docs match implementation and unresolved risks are explicit.

## Future Enhancements

- MFA/2FA (TOTP, authenticator apps, MFA guards and recovery codes) is deferred. It is not required for MVP or current production readiness; add it only through a future ADR and scoped implementation plan.
