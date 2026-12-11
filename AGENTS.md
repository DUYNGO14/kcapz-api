# KCAPS Backend — AGENTS.md

> Quy chuẩn bắt buộc cho lập trình viên và coding agent làm việc trên KCAPS API.
> Phạm vi: backend NestJS. Đặt file này tại root repository.

## 1. Mục tiêu và quyết định kiến trúc

KCAPS là nền tảng thương mại điện tử bàn phím, gồm Storefront và Admin Dashboard, quản lý sản phẩm, biến thể, tồn kho, đơn hàng, nội dung mô tả theo block và keyboard sound test.

- MUST: Modular Monolith, feature-based modules, layered architecture, TypeScript strict.
- MUST: NestJS + Prisma + Supabase PostgreSQL; Prisma Migrate quản lý schema nghiệp vụ.
- MUST: Custom Auth do NestJS quản lý. Không dùng Supabase Auth hoặc auth.users cho danh tính ứng dụng.
- MUST: JWT access token, opaque refresh token rotation, bcrypt, RBAC/permissions.
- MUST: REST API, class-validator/class-transformer cho DTO, Zod cho config và schema động, OpenAPI, Oxlint, Prettier, Vitest/Supertest.
- SHOULD: Supabase Storage cho ảnh/audio; SMTP cho email khi được triển khai; NestJS Logger và NestJS Observe cho logging/monitoring.
- Không thêm Redis, BullMQ, microservices, CQRS, DDD hoặc abstraction không có nhu cầu cụ thể. Không đổi stack, package manager, major version hay kiến trúc khi chưa được đồng ý.
- MUST = bắt buộc; SHOULD = mặc định ưu tiên, ngoại lệ cần giải thích; MAY = tùy nhu cầu.

### 1.1 Stack thực tế theo package.json cung cấp

- NestJS 11, Express, TypeScript 5.9, ESM (`type: module`), Prisma 7 + `@prisma/adapter-pg` + `pg`, Supabase PostgreSQL.
- Auth: `@nestjs/passport`, `passport-local`, `passport-jwt`, `@nestjs/jwt`, `bcrypt`, `cookie-parser`, `csrf-csrf`, `@nestjs/throttler`. Không dùng Supabase Auth.
- Validation: `class-validator`, `class-transformer`, Zod 4. Config: `@nestjs/config`, dotenv. Swagger: `@nestjs/swagger`. Monitoring: `@nestjs/observe`.
- Testing: Vitest 4, Supertest, `@vitest/coverage-v8`; lint: Oxlint + oxlint-tsgolint; format: Prettier. Không thêm Jest/ESLint.
- `@supabase/server` có trong manifest; kiểm tra API và mục đích thực tế trước khi dùng, không giả định thay thế Storage SDK. Email provider, Helmet và Storage client chưa được xác nhận; chỉ thêm dependency khi có task và được duyệt.
- Version ranges trong manifest không chứng minh phiên bản đã cài; lockfile và runtime là nguồn xác nhận. Không tự nâng major hoặc đổi package manager.

## 2. Cách làm việc với repository

1. Đọc AGENTS.md, README, package.json, lockfile, tsconfig, Oxlint config, Prisma config/schema và module liên quan trước khi sửa.
2. Kiểm tra implementation hiện có; tái sử dụng pattern nhất quán. Không ghi đè thay đổi không liên quan hoặc tự ý refactor diện rộng.
3. Với task nhiều bước, lập kế hoạch ngắn: phạm vi, file, schema/API impact, test. Thực hiện thay đổi nhỏ nhất đủ đáp ứng yêu cầu.
4. Không suy đoán API thư viện theo phiên bản khác; kiểm tra version đang cài và tài liệu tương ứng. Dùng package manager theo lockfile.
5. Không tạo file/folder rỗng, code placeholder, mock production hoặc dependency chỉ để dự phòng. Không tự ý xóa dữ liệu, reset DB, deploy hoặc chạy migration production.
6. Sau khi sửa, chạy các script lint, typecheck, test, build phù hợp đang có trong package.json. Báo đúng kết quả đã chạy, lỗi còn lại và migration/env cần bổ sung; không tuyên bố test pass nếu chưa chạy.
7. Nếu quy chuẩn mâu thuẫn với code hiện tại, chỉ sửa trong phạm vi task; ghi rõ khác biệt và đề xuất migration/refactor riêng. Không tự ý sửa AGENTS.md để hợp thức hóa thay đổi.

## 3. Cấu trúc repository

```text
kcaps-api/
├── .github/workflows/
├── prisma/
│   ├── schema/
│   │   ├── schema.prisma
│   │   ├── user.prisma
│   │   ├── auth.prisma
│   │   ├── session.prisma
│   │   └── rbac.prisma
│   ├── migrations/
│   ├── seeds/
│   └── seed.ts
├── src/
│   ├── config/
│   ├── common/
│   │   ├── constants/
│   │   ├── decorators/
│   │   ├── exceptions/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── types/
│   │   └── utils/
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── mail/
│   │   ├── storage/
│   │   └── logging/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── sessions/
│   │   ├── roles/
│   │   ├── permissions/
│   │   ├── audit-logs/
│   │   └── health/
│   ├── app.module.ts
│   └── main.ts
├── test/
│   ├── e2e/
│   ├── integration/
│   ├── fixtures/
│   └── helpers/
├── docs/
│   ├── architecture/
│   ├── api/
│   └── decisions/
├── scripts/
├── vitest.config.ts            # nếu repo sử dụng
├── vitest.config.e2e.ts
├── .env.example
├── AGENTS.md
├── README.md
├── Dockerfile
├── docker-compose.yml
├── prisma.config.ts
└── package.json
```

Đây là cấu trúc đích, không phải yêu cầu tạo tất cả thư mục ngay. Tên/path Prisma schema và migrations phải khớp cấu hình Prisma đang sử dụng.

## 4. Module convention

Module đơn giản:

```text
users/
├── users.module.ts
├── users.controller.ts
├── users.service.ts
├── dto/
│   ├── update-profile.dto.ts
│   └── user-response.dto.ts
└── users.service.spec.ts
```

Module phức tạp (chỉ tạo phần cần dùng):

```text
auth/
├── auth.module.ts
├── auth.controller.ts
├── auth.service.ts
├── dto/
│   ├── register.dto.ts
│   └── login.dto.ts
├── services/
│   ├── password.service.ts
│   ├── token.service.ts
│   └── verification.service.ts
├── strategies/jwt.strategy.ts
├── guards/auth.guard.ts
├── decorators/public.decorator.ts
├── types/access-token-payload.type.ts
├── repositories/                # optional
└── auth.service.spec.ts
```

- Controller: HTTP routing, DTO, status code; không truy vấn Prisma, không chứa business logic.
- Service: nghiệp vụ, authorization theo resource, transaction boundary, điều phối các dependency.
- Repository: optional cho query phức tạp/tái sử dụng; không tạo wrapper CRUD 1:1 vô nghĩa. Có thể nhận transaction client khi cần.
- DTO: request/response contract, validation và Swagger metadata nhất quán. Không trả trực tiếp Prisma model chứa dữ liệu nhạy cảm.
- Infrastructure: technical integration; không quyết định khách có được đặt hàng, cấp role hay refund hay không.
- Config: parse env, typed config; không chứa nghiệp vụ.
- Common: utility thuần và cross-cutting concerns thực sự dùng chung; không trở thành nơi chứa code không biết đặt đâu.
- Guard/strategy/decorator gắn với auth hoặc RBAC đặt trong module sở hữu; common chỉ dành cho thành phần thực sự generic. Không tạo hai bản cùng chức năng.
- Module phải export public service cần thiết, import module sở hữu dependency; không truy cập repository nội bộ của module khác. Tránh circular dependency và forwardRef; không dùng barrel file gây vòng lặp. Global module chỉ dùng có lý do (config/database), không biến mọi provider thành global.

## 5. Dependency rules

```mermaid
flowchart TD
  HTTP[Controller] --> S[Feature Service]
  S --> R[Optional Repository]
  S --> I[Infrastructure]
  R --> I
  I --> E[External Systems]
```

Module A gọi public service của module B thông qua Nest DI, không gọi controller B. Infrastructure không import feature module; common và config không phụ thuộc feature module. Interface ở phía consumer khi cần thay thế provider; TypeScript interface không tồn tại runtime, dùng Symbol/string injection token hoặc abstract class cho Nest DI. Không thêm interface/repository cho mọi class chỉ để theo SOLID.

## 6. Naming và TypeScript

| Đối tượng               | Quy tắc              | Ví dụ                                |
| ----------------------- | -------------------- | ------------------------------------ |
| Folder/file             | kebab-case           | `sound-profiles`, `token.service.ts` |
| Class/type/interface    | PascalCase           | `AuthService`, `AccessTokenPayload`  |
| Function/variable       | camelCase            | `findByEmail`, `userId`              |
| Constant/enum value     | UPPER_SNAKE_CASE     | `ACCESS_TOKEN_TTL`, `CUSTOMER`       |
| Database tables/columns | snake_case           | `refresh_tokens`, `created_at`       |
| Prisma models/fields    | PascalCase/camelCase | `RefreshToken`, `createdAt`          |
| API routes              | plural kebab-case    | `/sound-profiles`, `/users/me`       |
| Permission              | resource.action      | `product.create`, `user.assign_role` |

- Strict TypeScript; không dùng `any`, `@ts-ignore`, non-null assertion hoặc type cast để né lỗi. Dùng `unknown` và narrowing cho dữ liệu chưa tin cậy.
- Ưu tiên async/await, constructor injection, readonly dependency, early return, hàm có một trách nhiệm. Không swallow lỗi, không dùng console.log production.
- Không hardcode secret, role ID, URL môi trường hoặc magic number. Constant/config có tên rõ ràng. Không log raw request body/header chứa bí mật.
- Dùng import theo convention hiện có; nếu dùng alias `@/` phải cấu hình đồng bộ build, test và runtime. Không ép dùng alias nếu chưa hỗ trợ.
- Oxlint/Prettier config của repo là nguồn chuẩn format; không reformat file ngoài phạm vi.
- Comment giải thích tại sao (security invariant, trade-off), không lặp lại code.

### ESM và TypeScript

- Tuân thủ `type: module` và tsconfig hiện có. Nếu NodeNext chạy output trực tiếp bằng Node, relative imports dùng hậu tố `.js` tương ứng output; không ép quy tắc này nếu build pipeline khác.
- Không dùng require/module.exports tùy tiện. Dùng `import type` cho type-only imports khi phù hợp; không loại bỏ runtime imports cần cho Nest DI/decorator metadata.
- Prisma 7: generator/output, adapter và connection config phải khớp `prisma.config.ts`, schema và lockfile; không sao chép mẫu Prisma cũ. Không commit generated client nếu repo quy định generate khi build.
- Vitest phải tương thích với decorator metadata của NestJS; kiểm tra transform/config hiện có và DI thực tế, không giả định Vite tự phát metadata.

## 7. REST API contract

- Prefix `/api/v1`; route theo resource. Public route phải khai báo rõ `@Public()`; API mặc định authenticated. Admin route cần permission; MFA/2FA thuộc Future Enhancements, không nằm trong MVP.
- HTTP: 200 đọc/cập nhật, 201 tạo, 204 xóa không body; 400 invalid input, 401 chưa xác thực/token invalid, 403 thiếu quyền, 404 không tìm thấy, 409 conflict, 429 throttled, 500 unexpected.
- Dùng một global error filter; không lộ stack trace, SQL hay secret. Map lỗi unique constraint thành 409 phù hợp; không biến mọi exception thành 500.
- JSON success đề xuất `{ "data": ... }`; list có `{ "data": [...], "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }`; error có `{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid input", "details": [] }, "requestId": "..." }`. 204 không envelope. Nếu contract đã tồn tại, không phá tương thích; thống nhất trước khi đổi.
- Pagination có default 20, max 100 (cấu hình đề xuất). Sort/filter allowlist. Cursor pagination cho tập dữ liệu lớn nếu cần. Date/time trả ISO 8601 UTC; tiền tệ theo Decimal/string hoặc integer minor unit đã thống nhất, không dùng float cho tính tiền.
- Validate body, query, params bằng class-validator + class-transformer và Nest ValidationPipe; dùng Zod cho env, JSON blocks và external data. Reject hoặc strip unknown fields theo contract rõ ràng; không spread request body vào Prisma update. Validate UUID, enum, bounds. Không dùng đồng thời hai hệ validation cho cùng DTO nếu không cần.
- Swagger mô tả auth, request/response, lỗi, pagination; không đưa token thật vào ví dụ. Hạn chế truy cập Swagger production.

## 8. Prisma / PostgreSQL

- Prisma là đường truy cập dữ liệu nghiệp vụ duy nhất, trừ raw SQL có lý do rõ ràng. Parameterize raw query; không nối SQL từ input hoặc dùng unsafe query tùy tiện.
- Dùng PrismaService quản lý connection lifecycle và adapter theo version. Không khởi tạo PrismaClient ở từng request/module. Tách runtime database role và migration role; least privilege, TLS.
- Schema chia theo domain; `@@map`/`@map` khi cần snake_case. UUID cho ID mới nếu không có yêu cầu khác; unique/FK/check/index theo invariant và query pattern. Junction tables có composite unique hoặc composite PK. Thời gian lưu UTC; dùng Decimal hoặc integer phù hợp cho tiền.
- Select field cần thiết; không trả passwordHash/tokenHash/OTP digest hoặc OTP HMAC secret. Tránh N+1, truy vấn không giới hạn, include toàn bộ quan hệ. Index FK/filter phù hợp; kiểm tra query plan khi cần.
- Transaction cho invariant nhiều bước: đăng ký + role, refresh rotation, checkout, tồn kho. Không gọi SMTP/storage/payment mạng trong transaction DB. Xử lý retry/conflict khi cần; tránh race condition bằng conditional write, lock hoặc isolation phù hợp. Side effects có retry/idempotency nếu cần.
- Dev migration: `prisma migrate dev`; production: `prisma migrate deploy` qua quy trình được duyệt. `prisma generate` theo script repo. Không `migrate reset` hay `db push` lên production; không sửa migration đã apply. Review SQL, backup và kế hoạch rollback/forward fix khi thay đổi phá vỡ dữ liệu.
- Dùng connection URL cho runtime và migration theo Prisma version; direct/session pooler phù hợp server chạy dài hạn, transaction pooler chỉ khi cấu hình tương thích. Không commit URL thật.
- Supabase Auth không được sử dụng. Nếu không cần Data API, tắt hoặc giới hạn exposure; nếu vẫn expose schema, revoke quyền không cần thiết và bật RLS phù hợp. Không giả định Prisma tự áp dụng RLS theo end user.
- Seed idempotent, không có mật khẩu admin mặc định. Bootstrap admin qua cơ chế bảo mật có xác nhận và audit.

## 9. Custom Authentication — ưu tiên triển khai

### 9.1 Data ownership

| Table                         | Ownership/purpose                                                                                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| users                         | User profile, normalized unique email, password hash (nullable nếu OAuth-only), status, email verified timestamp |
| sessions                      | User session, client type, expiry, revokedAt, lastActiveAt                                                       |
| refresh_tokens                | Unique hash, sessionId, issuedAt, expiresAt, usedAt/revokedAt, predecessor nếu cần                               |
| verification_tokens           | HMAC-SHA-256 OTP digest, userId, purpose, targetEmail, expiry, attemptCount/maxAttempts, consumedAt/revokedAt    |
| roles / permissions           | Role và permission catalogs                                                                                      |
| user_roles / role_permissions | Join tables                                                                                                      |
| audit_logs                    | Security/admin audit                                                                                             |
| auth_accounts                 | Google/OIDC identity; unique provider + provider account ID                                                      |

Không sử dụng schema `auth.users`. Không lưu plaintext password, refresh token hoặc OTP. OTP chỉ lưu HMAC-SHA-256 digest với secret riêng trong secret manager/environment; không dùng hash không khóa cho OTP entropy thấp.

### 9.2 Password và token

- Dùng bcrypt hiện có; cost tối thiểu 10, benchmark trước khi chọn cost production. Reject password vượt 72 byte UTF-8 bằng Buffer.byteLength; không cắt ngắn. Argon2id chỉ thay thế khi được duyệt. Không tự viết crypto. Password không trim hoặc truncate âm thầm. Cho phép passphrase, kiểm soát length để tránh DoS; không ép đổi định kỳ vô lý.
- JWT access token đề xuất 15 phút customer / 5 phút admin; payload tối thiểu sub, sid, jti, iss, aud, iat, exp. Verify signature, algorithm allowlist, issuer, audience, expiry; quản lý key/rotation. Không đặt dữ liệu nhạy cảm hay danh sách permission làm nguồn quyền duy nhất trong JWT.
- Opaque refresh token sinh bằng CSPRNG >= 32 bytes; lưu SHA-256 hash unique. Rotate mỗi lần sử dụng; session absolute lifetime đề xuất 30 ngày customer / 24 giờ admin. Không kéo dài vô hạn khi refresh. TTL là quyết định đề xuất, cần config và review.
- Refresh transaction: validate token/session/user, atomically claim unused token bằng conditional update/lock, mark used, tạo replacement. Nếu phát hiện token đã dùng lại, revoke cả session/token family và commit việc thu hồi trước khi trả 401 (không throw làm rollback revoke). Không cấp token mới khi transaction thất bại. Kiểm thử concurrent refresh/reuse; client single-flight, xử lý nhiều tab/retry và yêu cầu login lại khi cần.
- Logout revoke session và xóa cookie; logout-all/reset password/ban thu hồi các session tương ứng. Kiểm tra session active và account status ở protected API để JWT cũ không tiếp tục truy cập. Không dựa riêng vào exp.
- Web: access token trong memory, refresh token HttpOnly Secure cookie, SameSite phù hợp topology; hạn chế domain/path. Cookie-authenticated endpoint có CSRF defense (Origin allowlist + CSRF token phù hợp), CORS credential allowlist, HTTPS. Không lưu refresh token trong localStorage hoặc trả nó trong JSON cho web. Cookie deletion dùng matching attributes. Nếu dùng SSR/BFF, review contract riêng.

### 9.3 Register, verification, password reset

- Normalize email nhất quán; unique DB constraint chống đăng ký trùng. Customer role do server gán; không nhận role/status/verified từ public input.
- Email verification khi đăng ký, quên mật khẩu và đổi email dùng OTP gửi email; login bằng email/password, Google Login và refresh không yêu cầu OTP bổ sung. Sinh OTP bằng `crypto.randomInt()`, xác thực HMAC-SHA-256 bằng secret riêng, expiry ngắn, giới hạn attempts, gửi lại có cooldown/rate limit và thu hồi OTP cũ. Lưu digest, không lưu OTP rõ; consume bằng conditional atomic update chỉ khi chưa dùng/thu hồi/hết hạn và `attemptCount < maxAttempts`. Bind mục đích và `targetEmail`; tăng attempts atomically, response không tiết lộ tài khoản.
- Reset không tự login; revoke session sau reset. Không log OTP/link; frontend tránh referrer leakage. Gửi lại phải revoke các OTP còn hiệu lực cho cùng user/purpose/target trước khi tạo OTP mới.
- Forgot/resend/login error không tiết lộ tài khoản không cần thiết; rate limit theo IP và identifier, tránh lockout DoS; giới hạn cost bcrypt. Mail gửi sau commit; xử lý lỗi gửi và resend an toàn.
- OAuth/OIDC: state, PKCE, nonce khi áp dụng, validate issuer/audience/signature; không auto-link tài khoản chỉ vì email trùng. Account linking cần verified identity và policy rõ ràng. Redirect URL allowlist.
- MFA/2FA, TOTP, authenticator, recovery codes và MFA guard chưa thuộc MVP; chỉ xem xét như Future Enhancement qua ADR riêng.

### 9.4 RBAC

- Role mặc định CUSTOMER, STAFF, ADMIN, SUPER_ADMIN. Permission format resource.action. Deny by default; không dùng role từ request hoặc client UI để quyết định quyền.
- Global AuthGuard xác thực; Roles/PermissionsGuard kiểm tra quyền; service kiểm tra ownership và phạm vi dữ liệu. 401 invalid identity; 403 authenticated nhưng không được phép.
- Role/permission check dựa DB hiện hành; nếu thêm cache phải có invalidation an toàn. Kiểm tra thay đổi quyền ngay cả khi JWT cũ còn sống.
- Chặn tự nâng quyền, cấp quyền vượt phạm vi, sửa/xóa protected role, xóa/hạ quyền super admin cuối cùng; kiểm tra race condition với transaction. Admin endpoints audit actor, target, action, outcome, requestId; redact sensitive fields.

### 9.5 Auth API baseline

| Method    | Path (sau /api/v1)                            | Access                             |
| --------- | --------------------------------------------- | ---------------------------------- |
| POST      | /auth/register, /auth/login                   | Public, throttled                  |
| POST      | /auth/refresh                                 | Refresh cookie + CSRF              |
| POST      | /auth/logout                                  | Session/refresh + CSRF nếu cookie  |
| POST      | /auth/logout-all                              | Authenticated                      |
| POST      | /auth/verify-email, /auth/resend-verification | Email OTP/public, throttled        |
| POST      | /auth/forgot-password, /auth/reset-password   | Email OTP/public, throttled        |
| POST      | /auth/change-email, /auth/verify-email-change | Authenticated email OTP, throttled |
| POST      | /auth/change-password                         | Authenticated + reauth             |
| GET       | /auth/me                                      | Authenticated                      |
| GET/PATCH | /users/me                                     | Authenticated, own profile         |
| GET       | /sessions                                     | Own sessions                       |
| DELETE    | /sessions/:id                                 | Own session                        |
| GET       | /admin/users                                  | user.read + admin policy           |
| PATCH     | /admin/users/:id/status                       | user.ban + admin policy            |
| PUT       | /admin/users/:id/roles                        | user.assign_role + admin policy    |

## 10. Infrastructure conventions

- database/: PrismaModule/PrismaService, lifecycle, adapter. No business rules.
- mail/: SMTP transport, template rendering; feature service quyết định khi nào gửi email. Không gửi mail thật trong unit test.
- storage/: Supabase Storage provider; backend cấp signed URLs hoặc proxy theo quyền. Secret key backend only. Validate object key, owner, size, MIME/content, extension; không tin client MIME. Upload private mặc định cho tài nguyên nhạy cảm. Không lưu file binary trong PostgreSQL; lưu object key và metadata.
- logging/: NestJS Logger / Observe, structured logs, request ID, redact Authorization, Cookie, Set-Cookie, passwords, tokens, OTPs, keys; không log PII không cần thiết.
- cache/queue/payment chỉ thêm khi có feature. Provider interface + DI token khi có nhu cầu thay thế; không để business service import vendor SDK trực tiếp nếu đã có adapter.

## 11. Quy tắc cho các module tương lai

| Module                       | Trách nhiệm                                            |
| ---------------------------- | ------------------------------------------------------ |
| products, categories, brands | Catalog, product variants, SKU                         |
| media                        | Metadata, quyền quản lý ảnh/audio, storage integration |
| content                      | Block-based product descriptions, publish workflow     |
| sound-profiles               | Keyboard layout, key mapping, audio metadata           |
| inventory                    | Stock, reservation, stock history                      |
| cart, orders                 | Cart, checkout, order state, price snapshot            |
| payments                     | Payment lifecycle, webhook verification, idempotency   |
| promotions, reviews          | Discount rules, customer reviews                       |

- Content: JSONB block document có schemaVersion, block type allowlist, validated props; không lưu arbitrary executable JS/HTML/CSS. Renderer frontend dùng design tokens cho light/dark, preview và published content chung renderer. Có kế hoạch migrate version.
- Sound: lưu mapping theo key code/layout, object key, metadata; audio ở storage/CDN, frontend preload và Web Audio API, không gọi backend mỗi lần nhấn phím.
- Commerce: server tính giá, discount, stock; không tin client price. Dùng transaction/conditional update chống oversell; snapshot giá khi đặt hàng. Checkout/payment idempotency; webhook verify signature và chống replay, không tin redirect thành công.
- Media: upload/delete cần kiểm tra ownership, reference và lifecycle; xử lý orphan file nếu DB/storage lỗi một phần.

## 12. Config và security baseline

- Validate env khi bootstrap, fail fast; dùng typed ConfigService. `.env.example` chỉ placeholder. Secrets qua environment/secret manager, không commit/log. Tách dev/staging/prod và database riêng.
- Env groups: NODE_ENV, PORT, DATABASE_URL, migration URL nếu cần, JWT signing/verification key, JWT_ISSUER, JWT_AUDIENCE, ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL, dedicated OTP_HMAC_SECRET, SMTP_*, SUPABASE_URL, SUPABASE_SECRET_KEY, STOREFRONT_URL, ADMIN_URL, LOG_LEVEL. Tên chính xác theo env schema, TTL có đơn vị rõ. Không commit secret value.
- HTTPS, security headers (Helmet nếu được duyệt bổ sung), CORS allowlist, request size limits, rate limit, safe error handling, dependency review. Trusted proxy config đúng topology, không tin X-Forwarded-For tùy ý. Rate limit in-memory chỉ phù hợp một instance; multi-instance cần shared state hoặc gateway.
- Không expose database/secret keys tới frontend. Validate input ở trust boundary; chống IDOR, injection, SSRF, XSS và mass assignment. Với URL do user cung cấp, không fetch tùy tiện.
- Health endpoint không tiết lộ config hoặc thông tin nhạy cảm. Liveness/readiness tách khi cần. Shutdown graceful và đóng connection.

## 13. Testing và CI

- Unit test: colocated `*.spec.ts`, mock external dependencies, kiểm tra business logic/guards.
- Integration: database test riêng, migrations thực, không kết nối production. E2E: Supertest, API contract + auth. Fixtures không chứa secret thật.
- Auth tests bắt buộc: duplicate registration, invalid credentials, token tampered/expired/wrong issuer/audience, refresh rotation/reuse/concurrency, revoked session, banned user, role downgrade, IDOR, privilege escalation, OTP attempts/expiry/replay/resend, enumeration, CSRF và rate limiting. MFA tests chỉ áp dụng nếu được duyệt như future scope.
- Mỗi bug fix có regression test phù hợp. Test cả happy path, boundary và failure path. Không bỏ test/disable lint để pass CI.
- CI: install bằng lockfile, Prisma generate, lint, typecheck, test, build; integration/e2e dùng isolated DB. Không deploy production khi check fail. Migration production là bước riêng có kiểm soát.

### Scripts theo package.json hiện tại

- `npm run lint` (oxlint --type-aware), `npm run test`, `npm run test:cov`, `npm run test:e2e`, `npm run build`, `npm run db:generate`.
- `npm run db:check` chỉ chạy với môi trường được phép, không giả định an toàn trên production. Không chạy `npm run deploy` khi chưa được yêu cầu.
- `npm run format` sửa nhiều file; ưu tiên format file đã thay đổi để tránh diff ngoài phạm vi.
- Chưa có script typecheck riêng; có thể đề xuất `tsc --noEmit` sau khi kiểm tra tsconfig. Không tuyên bố đã chạy script chưa tồn tại.
- E2E dùng `vitest.config.e2e.ts`; giữ test config và lifecycle Prisma generate của repo.

## 14. Git, documentation và Definition of Done

- Conventional Commits: `feat(auth): implement refresh rotation`, `fix(users): prevent role escalation`, `test(auth): cover token reuse`, `docs(architecture): update module rules`.
- Không commit `.env`, keys, generated secret, logs, node_modules, build output; generated Prisma output theo convention repo. Không force-push hoặc sửa lịch sử nếu chưa được yêu cầu.
- README: setup, env, generate/migrate/seed, run, test. docs/architecture: module boundaries; docs/api: contract; docs/decisions: ADR cho quyết định lớn (context, decision, alternatives, consequences). Cập nhật tài liệu khi thay đổi contract/config/schema.
- Done khi: đúng phạm vi; validation/authorization; error handling; schema migration/seed nếu cần; không lộ secret; test phù hợp; lint/typecheck/build được kiểm tra; Swagger/docs/env cập nhật; báo rõ blocker hoặc test chưa chạy.

## 15. Thứ tự triển khai KCAPS

1. Foundation: config, Prisma, logging, validation, error filter, Swagger, health, security defaults.
2. Auth data: users, sessions, refresh/verification tokens, RBAC tables, audit logs, migration + seed.
3. Auth core: register/login, password service, JWT guard, current user, permissions nền tảng.
4. Session: refresh rotation, reuse detection, logout/revocation, CSRF và concurrency tests.
5. Account security: email verification, forgot/reset/change password, account status.
6. Admin: RBAC management, audit; Google OAuth nếu cần. MFA/2FA nằm ngoài MVP và cần ADR riêng trước khi đưa vào scope.
7. Integration: frontend contract, security review, tests, CI, staging.
8. Media → Catalog → Content → Sound Profiles → Inventory → Cart → Orders → Payments.

## 16. Báo cáo khi hoàn thành task (coding agent)

Trả lời ngắn gọn bằng tiếng Việt (trừ khi user yêu cầu ngôn ngữ khác):

- Thay đổi chính và file liên quan.
- Migration, env hoặc lệnh người dùng cần chạy (nếu có).
- Kết quả kiểm tra thực tế: pass/fail/not run và lý do.
- Rủi ro, giả định, blocker hoặc quyết định ngoài yêu cầu.

## 17. Trạng thái tài liệu

Đây là baseline thiết kế cho KCAPS, chưa đối chiếu với source code hiện có. Không coi tree là danh sách file đã tồn tại, không coi các snippet/TTL/endpoint là implementation đã kiểm thử. Package versions, frontend topology, cookie policy, database adapter, migration layout và SMTP provider cần xác nhận từ repository/môi trường khi triển khai. Các thay đổi đáng kể phải được ghi nhận trong ADR hoặc cập nhật tài liệu sau khi thống nhất.
