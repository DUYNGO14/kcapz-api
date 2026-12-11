# Foundation Remediation Report

**Date:** 2026-12-11  
**Scope:** remediation of the findings in `PROJECT_AUDIT.md`; source/config changes limited to the foundation; Custom Auth remains out of scope.  
**Database changes:** none. No migration, seed, reset, or deployment was run.

## Executive Summary

The exposed credential-like values were removed from `.env.example`, environment files are ignored safely, and the Supabase Admin Auth probe was removed. The app now has Zod environment validation, ConfigModule wiring, Prisma-backed readiness, API prefix, CORS allowlist validation, cookie parsing, throttling, safe exception responses, request IDs, response serialization, dev-only Swagger, and safe Observe configuration. Prisma client generation now targets the application `src/` tree, matching the Nest build root.

Unit tests, coverage, E2E checks that do not touch the database, Prisma generation, and build pass. Type-aware lint remains **BLOCKED**: Windows Application Control blocks `tsgolint.exe`. We did not disable type-aware lint or switch linters. Credentials previously present in the template have **not** been rotated, and Git history could not be reviewed because this checkout has no commits. Foundation is improved but **not ready to start Custom Auth** until credential rotation, type-aware lint, and isolated database gates are resolved.

> During the audit/remediation, terminal commands unintentionally rendered the existing credential-bearing lines in tool output before the file was sanitized. Treat the corresponding credentials as exposed. No values are repeated in this report.

## Issue Status

| Issue ID | Severity | Status             | Summary                                                                                                                                                                               |
| -------- | -------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CRED-001 | P0       | PARTIALLY_RESOLVED | Template sanitized and ignore rules improved; exposed credentials still require owner rotation/revocation. Git history has no commits and remains UNVERIFIED.                         |
| AUTH-001 | P1       | RESOLVED           | Removed Supabase Auth Admin `listUsers()` usage, wrapper, and unused `@supabase/server` dependency. Connectivity check uses Prisma PostgreSQL only.                                   |
| TOOL-001 | P2       | BLOCKED            | Correct Windows x64 optional package is present, but Windows Application Control blocks the executable.                                                                               |
| CFG-001  | P1       | RESOLVED           | Zod validation, ConfigModule, safe `.env` loading, and production DB requirement added.                                                                                               |
| DB-001   | P1       | PARTIALLY_RESOLVED | Singleton Prisma client now uses ConfigService and disconnect lifecycle; readiness uses safe `SELECT 1`. Actual DB connection remains UNVERIFIED.                                     |
| HTTP-001 | P1       | RESOLVED           | API prefix, validation, error filter, request ID, serializer, Swagger, CORS allowlist, cookie parser and throttling configured.                                                       |
| OPS-001  | P2       | PARTIALLY_RESOLVED | Observe disabled unless production and a complete key pair is configured; application logs avoid request/secret contents. Production telemetry redaction was not externally verified. |

## Root Cause

- `.env.example` had non-placeholder Observe and Supabase values. `.gitignore` ignored selected dotenv files but did not cover arbitrary `.env.*` names.
- `src/check-connections.ts` coupled a PostgreSQL connectivity test to Supabase Auth Admin `listUsers()`; `@supabase/server` had no Storage consumer.
- `oxlint-tsgolint` resolved the correct optional `win32-x64` package for the observed x64 Windows environment, but Windows Application Control prevented execution. The wrapper surfaced this as `spawnSync ... UNKNOWN`.
- The existing Prisma generator output was outside Nest's `rootDir`; a stale generated client under `src/generated` masked the mismatch in earlier builds.
- The starter had no validated config, shared app setup, health/readiness module, global validation/error handling, CORS/cookie/rate-limit configuration, or API prefix.

## Files Changed

- Credential/configuration: `.env.example`, `.gitignore`, `package.json`, `package-lock.json`.
- Removed Auth-only Supabase wrapper: `src/supabase/supabase.module.ts`, `src/supabase/supabase.service.ts`.
- Foundation: `src/config/environment.ts`, `src/configure-app.ts`, `src/common/filters/api-exception.filter.ts`, `src/common/middleware/request-id.middleware.ts`, `src/infrastructure/database/`, `src/modules/health/`, `src/app.module.ts`, `src/main.ts`, `src/check-connections.ts`.
- Prisma generator path: `prisma/schema/schema.prisma`.
- Tests: environment validation, application configuration, health readiness, updated Prisma service tests, and `test/app.e2e-spec.ts`.
- Documentation: this report, `docs/audits/PROJECT_AUDIT.md`, `docs/plans/ROADMAP.md`, `docs/plans/AUTH_IMPLEMENTATION_PLAN.md`, `docs/architecture/SECURITY.md`, and `README.md`.

`AGENTS.md` was not changed. No dependency was added or upgraded. `@supabase/server` was removed because its sole code use was Supabase Auth and it provided no implemented Storage feature.

## Implementation Details

- Environment schema validates Node mode, port range, PostgreSQL URL protocols, exact HTTP(S) CORS origins, paired Observe credentials, and production `DATABASE_URL`/CORS configuration. `.env.example` contains local-only placeholders; ConfigModule no longer loads it as a fallback.
- `.gitignore` ignores `.env.*` while allowing the placeholder `.env.example`.
- Prisma is initialized lazily through one injected service using ConfigService; it disconnects on Nest shutdown. `/ready` performs `SELECT 1`; `/health` is liveness-only and needs no DB.
- Shared application configuration sets `/api/v1`, cookie parsing, request ID correlation, CORS with credentials and an explicit origin allowlist, validation with unknown-field rejection, safe error envelopes, class serialization, and in-memory throttling.
- Swagger is available only outside production and mounted beneath the versioned prefix. No Auth guard or CSRF policy was added.
- Observe uses ConfigService, has no placeholder secrets, and is enabled only in production with both keys present.
- Prisma generation now writes to `src/generated/prisma`, which is ignored and under the Nest build root.
- `db:check` now checks PostgreSQL only via Prisma and emits generic connectivity messages without logging provider errors.

## Validation Results

| Check                               | Result              | Evidence / limit                                                                                                                                                                                     |
| ----------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm.cmd run db:generate`           | PASS                | Prisma Client 7.10.1 generated under ignored `src/generated/prisma`; no DB access.                                                                                                                   |
| `npm.cmd run lint`                  | BLOCKED             | `spawnSync ... tsgolint.exe UNKNOWN`; direct execution reports Windows Application Control policy blocked the executable. Retried outside sandbox with same result. Type-aware mode remains enabled. |
| `npm.cmd test`                      | PASS                | 5 files, 12 tests passed. Includes env, HTTP validation/error behavior, health readiness handling, and Prisma lifecycle checks.                                                                      |
| `npm.cmd run test:cov`              | PASS                | Same 12 tests; 81.75% statements, 68.42% branches, 78.78% functions, 86.02% lines. Report includes generated Prisma internals, so aggregate coverage is not a domain/security guarantee.             |
| `npm.cmd run test:e2e`              | PASS                | 1 file, 2 tests passed: versioned welcome route and DB-independent `/health`. No readiness/DB query executed.                                                                                        |
| `npm.cmd run build`                 | PASS                | Nest build succeeded after correcting Prisma generator output.                                                                                                                                       |
| `npx.cmd tsc --noEmit`              | PASS                | Supplemental strict TypeScript check; no script was added.                                                                                                                                           |
| `npm.cmd exec -- oxlint src/ test/` | PASS (supplemental) | Non-type-aware Oxlint checks pass; this does not replace the configured type-aware lint script.                                                                                                      |
| `npm.cmd run db:check`              | NOT RUN             | Requires a verified approved database target; none was established.                                                                                                                                  |
| Migrations, seed, reset, deploy     | NOT RUN             | Out of scope and explicitly prohibited.                                                                                                                                                              |

Observed toolchain: Node v26.10.0, npm 11.19.1, Windows x64; lockfile resolves the matching `oxlint-tsgolint` optional package. These observations do not establish supported production Node versions.

## Remaining Risks

- Credential rotation/revocation is not complete; no external service was contacted.
- No Git commits are available (`git rev-list --all --count` returned 0), so historical exposure cannot be inspected. All repository files were untracked at task start; no history rewrite was performed. `AGENTS.md` was left unchanged as required; its stack note still says `@supabase/server` is in the manifest and is now stale.
- Database connectivity, DB grants/RLS, TLS, production configuration, and readiness against an isolated test DB remain UNVERIFIED.
- Type-aware lint cannot run until the host policy permits the executable or the organization supplies an approved signed/allowed binary. Do not disable the rule.
- Throttling uses in-memory storage and is suitable only for a single instance. Trusted-proxy topology is not configured.
- No authentication, authorization, CSRF, production security headers, or MFA exists. Admin/business routes must not be exposed before those features are implemented.
- Observe telemetry redaction and production CORS origins require deployment-specific verification.

## Manual Actions Required

1. Revoke/rotate the previously exposed Observe app secret/key pair and Supabase service-role secret if they were valid. Do this in provider dashboards; do not paste replacements into source or this report.
2. Verify whether the same credentials were published through any remote repository, logs, or backups. History was not available in this checkout.
3. Ask the Windows endpoint/application-control administrator to approve the package's `tsgolint.exe` or provide an approved signed distribution, then rerun `npm.cmd run lint` without changing type-aware lint settings.
4. Confirm supported Node LTS/runtime and verify env values, PostgreSQL grants/TLS, and CORS origins in a non-production environment before a database connectivity check.

## Foundation Readiness

**PARTIALLY_RESOLVED — not ready to begin Custom Auth.** Core app configuration and non-database health/test behavior are in place, but credential rotation is a security gate and lint is not passing. Database readiness has not been tested against an approved isolated DB. Auth-specific CSRF, session, MFA, identity, and authorization controls remain future Auth work and were intentionally not introduced here.

## Recommended Next Steps

1. Complete the manual credential rotations and confirm exposure scope.
2. Resolve host policy for `tsgolint.exe` and obtain a clean type-aware lint result.
3. Validate production-like env and DB connectivity against an explicitly approved isolated database; run DB integration tests only then.
4. After these gates, begin Auth data-model design and review migration SQL. Keep Auth implementation in its dedicated approved task.
