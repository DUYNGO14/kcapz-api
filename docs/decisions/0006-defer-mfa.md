# ADR 0006 — Defer MFA from Current Authentication Scope

- Status: ACCEPTED
- Date: 2026-12-12
- Supersedes: the pre-production MFA requirement stated in ADR 0003 and earlier baseline documents.

## Context

KCAPS is defining its Custom Authentication MVP. MFA/2FA would add authenticator enrollment, challenge state, recovery codes, operational key handling and extra account recovery paths. None of those flows is implemented. Email OTP is still required for registration verification, password recovery and email changes, and has different purposes and lifecycle from MFA.

## Decision

Defer TOTP, authenticator apps, MFA guards, recovery codes and MFA-specific session state to Future Enhancements. They are not required for MVP or the current production readiness gate.

Keep Custom Authentication with Passport, JWT, bcrypt, opaque refresh-token rotation, session management and dynamic RBAC. Email OTP is required for registration verification, forgot-password and email change. Login with email/password, Google Login and refresh do not require a separate KCAPS OTP.

Generate numeric OTPs with `crypto.randomInt()`. Persist only HMAC-SHA-256 digests using a dedicated secret held outside the database. Bind codes to purpose and target email; enforce short expiry, maximum attempts, resend cooldown/rate limits, revocation of superseded codes and atomic one-time consumption. Do not log or return OTP values.

## Alternatives considered

- Require admin MFA before production: deferred due to current MVP scope; revisit through a new ADR if risk or product requirements change.
- Use email OTP as MFA: rejected; email verification/recovery codes are not a second factor for login.
- Use Supabase Auth: rejected by the accepted Custom Auth decision.

## Consequences

Remove MFA models and the session MFA timestamp from the active Prisma schema. Keep the existing initial migration immutable and add a forward migration draft to remove the unused schema objects and add OTP lifecycle fields. Do not apply it until target migration status is checked and any existing MFA data is reviewed/backed up.

The auth implementation plan must include OTP abuse controls and tests. No MFA-specific dependencies or controllers/guards are added in this decision.

## Future review

Reconsider MFA only with a concrete threat/product requirement, a new ADR, migration/data-retention plan, recovery policy and test plan.
