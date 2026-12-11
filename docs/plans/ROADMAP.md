# KCAPS roadmap

> **Status (2026-12-11):** Foundation remediation is PARTIALLY_RESOLVED. Auth is not implemented. See [Project Audit](../audits/PROJECT_AUDIT.md) for the baseline and [Remediation Report](../audits/REMEDIATION_REPORT.md) for current results.

Before Auth work, complete manual credential revocation, resolve the type-aware lint execution block, and establish an approved isolated database for integration tests. Do not treat a milestone as complete without implementation and verification evidence.

| Milestone           | Deliverable                                                    | Current state / gate                                                                                                                               |
| ------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0 Foundation       | config, DB adapter, validation, logging, health, quality gates | Most foundation implemented; generate/test/coverage/E2E/build pass; lint BLOCKED by host policy; provider rotation and DB verification remain open |
| M1 Auth data        | 12 Custom Auth/RBAC models, OTP schema, seed and migrations    | Schema/seed and forward migration draft exist; target migration status, isolated DB review and tests remain unverified                             |
| M2 Auth core        | register/login, bcrypt, JWT, guards, current user              | Not started; auth/security test matrix                                                                                                             |
| M3 Sessions         | refresh rotation/reuse, logout/revocation, CSRF                | Not started; concurrency/revocation tests                                                                                                          |
| M4 Account security | verification, reset/change password, status                    | Not started; replay/expiry/enumeration tests                                                                                                       |
| M5 Admin            | RBAC management, audit                                         | Not started; MFA/2FA deferred as Future Enhancement, not an MVP or production gate                                                                 |
| M6 Integration      | frontend contract, security review, CI, staging                | Not started; all quality and security gates                                                                                                        |
| M7 Media onward     | storage, catalog, content, sound, inventory, orders, payments  | Not started; prioritize only as product scope requires                                                                                             |

Do not create modules/dependencies before the feature requires them. Redis/queue only with concrete need. Update docs/API/ADR when approved decisions or contracts change. Production migration/deployment requires separate authorization and process.
