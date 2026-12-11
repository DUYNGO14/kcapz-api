# KCAPS API

NestJS 11 backend for the KCAPS commerce platform. The current implementation is a backend foundation: a welcome route, Prisma 7 PostgreSQL adapter, versioned API setup, environment validation, global validation/error handling, health checks, Swagger, throttling, and NestJS Observe configuration. Custom Auth and commerce APIs are not implemented.

## Runtime and tooling

- Node.js ESM and TypeScript 5.9 strict mode
- NestJS 11 + Express
- Prisma 7 with `@prisma/adapter-pg` and PostgreSQL (Supabase is the intended host)
- Vitest/Supertest, Oxlint, Prettier

Check `package.json` and `package-lock.json` for declared and resolved versions. The Prisma schema defines the 12-model Custom Auth/RBAC database model; migration drafts include a forward-only MFA removal/OTP update and have not been applied by this task. Target database migration status is unverified. Auth endpoints and services are not implemented.

## Setup

Install from the lockfile:

```bash
npm ci
```

Copy `.env.example` to `.env` for local development and replace the local database values with credentials for an approved non-production database. The example contains placeholders only. Never commit `.env` or provider credentials. `DATABASE_URL` is used by the runtime adapter and `DIRECT_URL` by Prisma CLI configuration. Prisma generation, unit tests, and the liveness endpoint do not connect to a database.

## Commands

```bash
npm run start:dev
npm run db:generate
npm run lint
npm test
npm run test:cov
npm run test:e2e
npm run build
```

`npm run db:check` performs a read-only PostgreSQL `SELECT 1` through Prisma. Run it only against an explicitly approved non-production environment. No migration, reset, seed, or deploy command is part of routine setup.

## Prisma database workflow

Prisma CLI reads `DIRECT_URL` from `.env`; the application uses `DATABASE_URL`. Set both to connection strings for the intended PostgreSQL database. `dotenv/config` does not expand references such as `${SUPABASE_PASSWORD}`, so use complete URLs with URL-encoded passwords. Do not paste connection strings or passwords into chat or commit them.

Run the local, database-independent checks first:

```bash
npx prisma format
npx prisma validate
npm run db:generate
```

Before connecting, confirm `DIRECT_URL` points to an isolated development/test database. Check which migrations Prisma sees:

```bash
npx prisma migrate status
```

The checked-in migration history includes a follow-up migration that drops the schema-only MFA tables and the session MFA column. Review that SQL and verify migration status and any existing MFA data before applying it. Back up data that must be retained. Do not run this migration blindly against a database that may contain data, and never use `migrate reset` on a shared or production database.

Only after confirming the target is a safe development database and reviewing pending migrations, apply them with:

```bash
npx prisma migrate dev
```

Then open Prisma Studio to browse the tables:

```bash
npx prisma studio
```

Optional: seed the role and permission catalog on a confirmed development/test database:

```bash
npm run db:seed
```

The seed requires `NODE_ENV=development` or `test` and an `AUTH_SEED_CONFIRMATION` value matching `NON_PRODUCTION:<host:port>/<database>` for the `DATABASE_URL` target. It creates role/permission records only; it does not create a Super Admin user. Do not seed an unverified target.

`migrate status` and Prisma Studio connect to the configured database but do not apply migrations. `migrate dev` changes the database. Production migration/deployment must use a separately reviewed and approved process.

## API and operations

- Business APIs use `/api/v1`; health probes are `/health` (liveness) and `/health/ready` (PostgreSQL readiness).
- Swagger is available beneath `/api/v1/docs` outside production.
- CORS origins are configured by `CORS_ORIGINS` as a comma-separated exact-origin allowlist.
- Validation rejects unknown DTO fields. Errors use a safe envelope and request ID.
- Throttling is in-memory and suitable for a single instance only.
- Observe is disabled unless production and both Observe credentials are configured.

The project does not yet implement authentication or authorization flows. The planned Custom Auth uses Passport, JWT, bcrypt, opaque refresh-token rotation, sessions and dynamic RBAC. Registration, password recovery and email changes require email OTP; login, Google Login and refresh do not require a separate OTP. TOTP/MFA is deferred as a Future Enhancement. See [Project Audit](docs/audits/PROJECT_AUDIT.md) and [Remediation Report](docs/audits/REMEDIATION_REPORT.md) for historical verified status and open gates.

## Security

NestJS owns application identity; Supabase Auth is not used. Supabase is the intended PostgreSQL host; no Storage client has been implemented. Previously exposed provider credentials require manual revocation/rotation; see the remediation report. Do not include replacement values in source or documentation.
