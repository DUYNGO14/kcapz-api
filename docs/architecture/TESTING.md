# Testing & quality gates

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Stack theo manifest: Vitest 4, Supertest, coverage-v8, Oxlint type-aware, Prettier. Không thêm Jest/ESLint. Xác minh lockfile/runtime và decorator metadata NestJS trong Vitest; test DI thực tế.

| Loại        | Vị trí              | Phạm vi                                              |
| ----------- | ------------------- | ---------------------------------------------------- |
| Unit        | colocated *.spec.ts | service, guards, token policy; mock network/DB       |
| Integration | test/integration    | Prisma real test DB, transaction, unique constraints |
| E2E         | test/e2e            | HTTP contract, cookies, CSRF, auth, RBAC             |

## Commands từ package.json

```bash
npm run db:generate
npm run lint
npm run test
npm run test:cov
npm run build
# Chi khi DB test da duoc xac nhan an toan:
npm run test:e2e
npm run db:check
```

`db:check` có build và chạy check-connections; kiểm tra env trước. `typecheck` chưa có trong manifest cung cấp; không giả định script tồn tại. `npm audit` khi được phép truy cập registry; không tự fix/upgrade. Không dùng production DB, không reset/seed/migrate ngoài quy trình đã duyệt.

## Auth test matrix

| Nhóm                  | Ca bắt buộc                                                                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Register/login        | duplicate, invalid credentials, bcrypt byte limit, registration OTP, enumeration                                                            |
| JWT                   | expired, tampered, wrong issuer/audience/algorithm, revoked session                                                                         |
| Refresh               | rotation, replay, concurrent refresh, absolute expiry, rollback safety                                                                      |
| RBAC                  | missing permission, ownership, downgrade, self-escalation, last super admin                                                                 |
| Recovery/email change | OTP wrong purpose/target, expiry, max attempts, replay, resend cooldown/revocation, race-safe consume, revoke sessions after password reset |
| Web                   | CSRF missing/invalid, disallowed Origin, cookie attributes, rate limit                                                                      |
| Future MFA            | only test if a later ADR brings MFA into scope                                                                                              |

Fixtures không dùng secret thật; fake mail; deterministic clocks khi cần. CI dùng lockfile, generate, lint, test, build; integration/e2e chạy với isolated DB. Không tuyên bố pass khi chưa chạy; ghi command, exit status, blocker và coverage thực tế.
