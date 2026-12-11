# Project Audit — KCAPS API

**Audit date:** 2026-12-11 (Asia/Saigon)  
**Scope:** repository source, package manifest/lockfile, configuration, architecture/API/ADR/plan documentation, and non-database quality scripts.  
**Source changes:** none. Documentation synchronization only.  
**Database safety:** no database connectivity, migration, reset, seed, or deploy command was run. E2E was also skipped because its app bootstrap includes integrations and no isolated environment was verified.

## Executive assessment

The repository is an early NestJS foundation, not yet a commerce backend or Custom Auth implementation. It has a root welcome endpoint, Prisma 7 adapter wrapper, Supabase server admin wrapper, Swagger setup, and Observe instrumentation. There are no business models, migrations, feature modules, auth endpoints, guards, DTOs, or authorization controls. The accepted Modular Monolith, Prisma/PostgreSQL, ESM, and Custom Auth decisions remain consistent as target architecture; implementation is too small to establish most architecture controls.

**Architecture compliance: partial / not ready to begin production Auth implementation.** Framework, module separation, ESM imports, Prisma 7 configuration, and chosen tooling are present. Security/configuration gaps and a credential-like environment template must be addressed first. Supabase Auth is called by the connection-check utility, contrary to the project constraint, although it is not currently used to authenticate application requests.

## Repository inventory and implementation status

| Area                | Verified implementation                                                                                                         | Status                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| HTTP app            | `src/main.ts`, `src/app.module.ts`, root `GET /` welcome message                                                                | Implemented starter only                                                                  |
| API prefix/contract | No `/api/v1` prefix, global validation pipe, response envelope, or global error filter                                          | Not implemented; docs are target contract                                                 |
| Swagger             | OpenAPI document mounted at `/api` outside production                                                                           | Partially implemented; route schemas/auth/production policy not established               |
| Prisma              | Prisma 7 `prisma-client` generator, ESM output, `@prisma/adapter-pg`; lazy singleton client and disconnect hook                 | Foundation implemented; no Nest lifecycle init hook or typed config                       |
| Database schema     | One schema with PostgreSQL datasource and generator only                                                                        | No models or migrations                                                                   |
| Supabase            | `@supabase/server` admin client wrapper; connection-check calls Admin API `listUsers`                                           | Wrapper exists; no Storage implementation; Auth use in utility conflicts with requirement |
| Custom Auth         | No auth/user/session/RBAC source, schema, endpoints, or tests                                                                   | Not started                                                                               |
| Validation/security | Dependencies declared, but no DTOs, Zod env schema, global auth, CORS, CSRF, rate limit, or helmet/security headers setup found | Not implemented/mostly unverified                                                         |
| Logging/monitoring  | Observe module configured with placeholder fallback values; default Nest logging remains                                        | Instrumentation wiring exists; safe redaction/configuration unverified                    |
| Tests               | 2 unit spec files, 1 e2e spec; current unit tests cover welcome response and Prisma client lazy/reuse behavior                  | Very limited coverage; no Auth/security/database invariants                               |
| CI/docs             | No workflow files found; README had Nest starter material and overstated Supabase integration/config details                    | Documentation synchronized in this change; CI unverified/absent in inventory              |

“Not found” describes this checkout inventory, not proof that external infrastructure is absent.

## Architecture and configuration review

- **Structure and dependencies:** actual `src/` is flat by infrastructure concern (`prisma`, `supabase`) plus starter app files. No feature modules exist. This is not a dependency-rule violation by itself; the target tree explicitly allows creating only needed folders. No cross-feature dependency pattern can yet be evaluated.
- **TypeScript/ESM:** `type: module`, `NodeNext`, `strict: true`, decorator metadata, and `.js` relative imports are aligned. `isolatedModules` is enabled. No typecheck script exists; build is the available compiler check.
- **Prisma 7:** `prisma.config.ts` points to `prisma/schema/schema.prisma` and `DIRECT_URL`; schema uses `prisma-client` ESM output and PostgreSQL datasource without inline URL, consistent with Prisma 7 config. Generated client resides under `prisma/src/generated/prisma`, outside the documented target path; this is a configuration choice, not inherently an error. No migration history or domain schema exists.
- **Prisma lifecycle/config:** service lazily constructs one client and disconnects on module destroy. It reads `process.env` directly, has no `OnModuleInit` connection check, and its module does not establish async config validation. `ConfigModule` is registered after Prisma/Supabase imports and falls back to `.env.example`; avoid treating the example file as runtime credentials/configuration.
- **Supabase Auth boundary:** `src/check-connections.ts` invokes Supabase Admin Auth `listUsers`. This is not a Nest application identity flow, but it still uses the Supabase Auth API and conflicts with the explicit “do not use Supabase Auth” constraint. Remove that check or replace it with a non-Auth API check before claiming compliance. Do not add `auth.users`.
- **Security baseline:** no global authentication/authorization, input validation, CORS policy, cookie/CSRF setup, throttling setup, safe error format, or explicit request-size/security-header policy was found. This is acceptable for a starter only; it blocks exposing business/admin APIs.
- **Test harness:** Vitest config resolves tsconfig paths and tests Nest DI in unit tests; observed unit tests pass. Current coverage includes generated Prisma internals and is not a meaningful Auth/business coverage measure. E2E configuration exists but was not exercised. No database safety or connection target was established.
- **Lock/runtime:** lockfile v3 is present; `npm ci` compatibility is expected from manifest/lock but was not tested. Installed packages resolve within manifest ranges; observed versions include Nest 11.2.12, Prisma/client/adapter 7.10.1, TypeScript 5.9.3, Vitest 4.1.12, Oxlint 1.97.0, and Node 26.10.0. These are observations from this workspace, not a declared supported Node runtime. Nest CLI 12 is a dev tool alongside Nest runtime 11 and built successfully here.

## Documentation inconsistencies found and synchronized

1. `README.md` was mostly upstream Nest starter text and described a Supabase Admin API check as a normal setup verification. It now documents the actual starter implementation, safe command boundaries, and absent Auth/API features.
2. Auth implementation plan described all milestones as future work without repository evidence. It now records M0 findings/results and carries verified remediation items forward; Auth remains not started.
3. Architecture/API/ADR/roadmap docs had a repeated banner saying the repository/lockfile had not been inspected. Those banners now point to this audit and retain planned/unverified status where implementation evidence is absent.
4. Architecture/API contracts remain intended designs, not deployed behavior. Accepted ADRs are decisions, not implementation proof. No architecture decision was changed.

## Findings by priority

### P0 — Immediate credential exposure

- `.env.example` contains values that look like live Observe and Supabase credentials rather than placeholders. Their validity cannot be established in this audit, and values are intentionally omitted here. Treat them as compromised: revoke/rotate corresponding credentials if valid, replace with placeholders, and review repository/history exposure before any deployment. Do not rely on `.gitignore` to protect an example template.

### P1 — Resolve before Custom Auth implementation or deployment

- Supabase Admin Auth API is called in `src/check-connections.ts`, contrary to the no-Supabase-Auth decision. Remove this dependency from connection checking; application identity must be owned by NestJS.
- Runtime config uses raw `process.env`; `.env.example` is included as a `ConfigModule` fallback. There is no fail-fast typed environment validation, and current template values are unsafe.
- The backend has no authentication, authorization, request validation, or security boundary. Keep business/admin APIs out of scope until these controls are implemented and tested.
- No Auth schema or migrations exist; current schema is generator/datasource only. Auth plan must begin with model/migration design after the foundation/security gate.

### P2 — Address in foundation/auth readiness

- `npm run lint` fails in the current Windows workspace because Oxlint cannot spawn `oxlint-tsgolint`'s `tsgolint.exe` (`spawnSync ... UNKNOWN`). Root cause was not determined; type-aware lint is not verified.
- No runtime support matrix is declared; workspace is Node 26.10.0. Confirm supported LTS/runtime before CI/deployment and test installed native packages there.
- E2E and database integration safety are unverified; no test DB target was established. Existing e2e spec boots full `AppModule` and its external integrations.
- Coverage is 87.5% statements for the current measured files, but the report includes generated Prisma internals and only 3 tests. It must not be read as broad project/security coverage.
- Security/error/API docs describe controls/contracts not present in code; this audit and revised plan distinguish the target from implementation. Add operational evidence as features land.
- README previously lacked accurate project setup/status and described a Supabase Auth Admin API probe. Corrected in this documentation update.

### P3 — Maintainability / later scope

- `src/` is currently a minimal starter rather than the feature-oriented target layout; introduce feature folders only when implementing their feature, as the architecture docs specify.
- Health endpoint, response/error envelope, pagination policy, and richer OpenAPI contract are not implemented. They are not blockers until the corresponding routes/features are introduced, but must be reconciled before publishing those contracts.
- No CI workflow was found in the inspected file inventory; establish quality gates before team/release automation is relied upon.

## Command results

Commands run from the package scripts using installed workspace dependencies; no database command was invoked.

| Command                     | Result               | Details                                                                                          |
| --------------------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| `npm.cmd --version`         | PASS                 | npm 11.19.1                                                                                      |
| `npm.cmd ls --depth=0`      | PASS                 | Dependencies installed; resolved versions recorded above                                         |
| `npm.cmd run lint`          | FAIL / blocked       | Oxlint type-aware mode could not spawn `tsgolint.exe`; no lint pass claim                        |
| `npm.cmd test`              | PASS                 | 2 files, 3 tests passed; pretest ran local `prisma generate` only                                |
| `npm.cmd run test:cov`      | PASS (limited scope) | 2 files, 3 tests; 87.5% statements, 100% branches, 66.66% functions, 87.5% lines in reported set |
| `npm.cmd run build`         | PASS                 | Nest build succeeded; prebuild ran local `prisma generate` only                                  |
| `npm run test:e2e`          | NOT RUN              | Full app/integrations, DB safety not confirmed                                                   |
| `npm run db:check`          | NOT RUN              | Would connect to PostgreSQL and call Supabase Admin Auth API                                     |
| migration/reset/seed/deploy | NOT RUN              | Explicitly out of audit scope                                                                    |

PowerShell blocked `npm` shim due execution policy, so commands used `npm.cmd`. No `typecheck` script is defined. Test and build commands generated the Prisma client in the workspace; they did not contact a database.

## Remediation order before Custom Auth

1. Revoke/rotate any valid credentials exposed through `.env.example`; replace all values with inert placeholders and review Git history/access.
2. Remove Supabase Auth `listUsers` from the connection check; verify no auth.users/Supabase Auth use remains.
3. Separate local runtime config from examples; add typed/fail-fast validation and safe placeholder-only env documentation. Never load the example as a fallback secrets source.
4. Declare and validate the supported Node runtime; resolve the Oxlint/tsgolint Windows execution issue and make lint reproducible.
5. Agree baseline CORS, validation, safe error handling, request ID/log redaction, throttling and Swagger exposure; implement only foundation controls needed before Auth.
6. Provision/identify an isolated non-production test database and verify the connection target without running mutations; only then enable DB integration/E2E tests.
7. Start Auth M1 schema design, review migration SQL, then implement/register/login/session/RBAC milestones from [AUTH_IMPLEMENTATION_PLAN](../plans/AUTH_IMPLEMENTATION_PLAN.md). Keep admin MFA as a pre-production gate.

## Audit limitations

This audit verifies files and commands available in this checkout on 2026-12-11. It did not inspect external cloud settings, credential validity/history, production grants/RLS, CI hosted environments, or frontend topology. It did not run database/E2E checks. Credential values are deliberately not reproduced.

---

## Remediation status update — 2026-12-11

The original findings and command results above are retained as the **pre-remediation baseline**. Current implementation status is in [REMEDIATION_REPORT.md](REMEDIATION_REPORT.md). Do not use baseline “source changes: none” or baseline test results as current-state claims.

| Issue    | Severity | Current status     | Evidence / remaining action                                                                                                                                                                                                                                                                                                     |
| -------- | -------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CRED-001 | P0       | PARTIALLY_RESOLVED | `.env.example` sanitized; `.gitignore` covers `.env.*`. Credential-bearing lines were inadvertently rendered in terminal output during remediation inspection. Treat corresponding Observe and Supabase service-role credentials as exposed and rotate/revoke manually. Git history UNVERIFIED: this checkout has zero commits. |
| AUTH-001 | P1       | RESOLVED           | No Supabase Auth code remains in `src/`; Auth-only server client wrapper and dependency removed. Connectivity check uses Prisma `SELECT 1`.                                                                                                                                                                                     |
| CFG-001  | P1       | RESOLVED           | Zod validation and ConfigModule added; `.env.example` is not loaded as a fallback; production requires DATABASE_URL.                                                                                                                                                                                                            |
| DB-001   | P1       | PARTIALLY_RESOLVED | Prisma is ConfigService-backed, lazy, singleton, and disconnected at shutdown; `/health/ready` checks PostgreSQL. Actual DB connection/grants remain UNVERIFIED; no DB command was run.                                                                                                                                         |
| HTTP-001 | P1       | RESOLVED           | `/api/v1`, safe global error filter, strict ValidationPipe, request IDs, serialization, CORS allowlist, cookie parser, throttler and dev-only Swagger are wired. No global Auth guard or CSRF policy was added.                                                                                                                 |
| TOOL-001 | P2       | BLOCKED            | `tsgolint.exe` matches win32-x64 and is installed, but Windows Application Control blocks it; unsandboxed retry also failed. Keep type-aware lint enabled and obtain host-policy approval.                                                                                                                                      |
| OPS-001  | P2       | PARTIALLY_RESOLVED | Observe uses validated ConfigService values and is disabled unless production has both keys. External telemetry redaction remains UNVERIFIED.                                                                                                                                                                                   |

**Current checks:** `db:generate`, `test` (12/12), `test:cov` (81.75% statements; includes generated Prisma code), `test:e2e` (2/2 DB-independent checks), and `build` PASS. `lint` BLOCKED. `db:check` and all migration/seed/reset/deploy commands NOT RUN. No Auth feature has been implemented.

**Readiness:** PARTIALLY_RESOLVED, not ready to begin Custom Auth until manual credential rotation/exposure review and a clean type-aware lint run. Confirm an isolated DB before running database checks.
