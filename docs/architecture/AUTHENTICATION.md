# Custom Authentication

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

NestJS sở hữu danh tính; Passport Local kiểm tra credentials, Passport JWT xác thực access token. Không dùng Supabase Auth. Bcrypt hiện là dependency đã chọn; không tự thay bằng Argon2id.

## Auth data model (schema implemented; APIs not implemented)

- `User` stores canonical lowercase/trimmed unique email, status, verification and soft-delete timestamps. `UserCredential` is a separate optional one-to-one row for `passwordHash`; never place the hash in `users` or return it from APIs.
- `Session` stores client type, absolute expiry, revocation and activity timestamps. `RefreshToken` stores only a unique lowercase SHA-256 hex digest, `usedAt`/`revokedAt`, and a unique predecessor link. Keep used rows for reuse detection; atomically claim a token before rotation.
- `VerificationToken` stores a purpose-bound HMAC-SHA-256 OTP digest, optional `targetEmail`, expiry, attempt limit, and consumed/revoked timestamps. Consumption and failed-attempt increments must use atomic conditional updates.
- `AuthAccount` and `LoginAttempt` are schema-only P1 expansion points. OAuth tokens are not persisted. MFA models are out of the current scope.
- Schema and seed live under `prisma/schema` and `prisma/seed.ts`. The first SQL migration is an offline draft, not applied. Seed creates role/permission catalogs only; it creates no user, password, or bootstrap admin.

Canonical email is also checked by a PostgreSQL constraint. Email remains globally unique after user soft deletion; a future deletion workflow must anonymize it before reuse. Audit actor/target foreign keys use `SET NULL`, preserving the audit row after physical user removal.

## Password và token

- Bcrypt cost tối thiểu 10, benchmark; kiểm tra tối đa 72 byte UTF-8, không trim/truncate password. Không lưu plaintext.
- Access JWT: đề xuất 15 phút customer / 5 phút admin, claims `sub`, `sid`, `jti`, `iss`, `aud`, `iat`, `exp`; kiểm tra signature, algorithm allowlist, issuer, audience, expiry.
- Refresh opaque random >=32 bytes từ CSPRNG, chỉ lưu SHA-256 hash unique. Session absolute TTL đề xuất 30 ngày customer / 24 giờ admin. TTL cấu hình, không kéo dài vô hạn.
- Web giữ access token trong memory; refresh cookie HttpOnly, Secure production, SameSite/domain/path theo topology. Không lưu refresh token localStorage hoặc trả trong JSON.

## Register/login

Normalize email, unique constraint; tạo user + CUSTOMER trong transaction. Gửi registration verification OTP after commit. Login uses email and password only; Google Login and refresh do not require an extra OTP. Keep generic credential responses; enforce account status and verified-email policy. Auth guard mặc định bảo vệ API; public route khai báo rõ.

## Refresh

```mermaid
sequenceDiagram
 participant C as Client
 participant A as Auth API
 participant D as PostgreSQL
 C->>A: Refresh cookie + CSRF
 A->>D: Validate session, user, claim token atomically
 alt Valid unused token
 D-->>A: Commit used token + replacement
 A-->>C: New access token + Set-Cookie
 else Reused token
 A->>D: Commit session family revocation
 A-->>C: 401, login again
 else Invalid or expired
 A-->>C: 401
 end
```

Client single-flight, xử lý nhiều tab/retry; concurrency test bắt buộc. Không throw bên trong transaction khiến revoke bị rollback. Protected API kiểm tra session và trạng thái user để logout/ban có hiệu lực với JWT cũ.

## Email OTP, recovery và đổi email

Registration verification, forgot-password and email-change codes are short numeric OTPs generated with `crypto.randomInt()`. Store only `HMAC-SHA-256(secret, purpose-bound OTP context)` using a dedicated secret outside the database. Do not use plain SHA-256 for low-entropy codes. Bind purpose and target email; enforce short expiry, `attemptCount < maxAttempts`, single-use atomic consume, and atomic failure increments. Resend must be rate limited by IP and identifier, apply a cooldown, and revoke any still-valid code for the same user/purpose/target before issuing another. Use generic public responses to prevent enumeration; never log or return OTPs outside the email delivery channel.

Login uses email/password without OTP. Google Login does not require an additional KCAPS OTP; OIDC still requires state, PKCE, nonce where applicable and identity validation. Refresh does not require OTP. Password reset revokes sessions and does not automatically log in. Changing email requires verification of the new address before replacing the current canonical email.

MFA/2FA, TOTP, authenticator apps, MFA guards and recovery codes are deferred Future Enhancements and are not MVP or production gates for this stage.

Xem [Auth API](../api/AUTH_API.md), [Security](SECURITY.md), [Implementation Plan](../plans/AUTH_IMPLEMENTATION_PLAN.md).
