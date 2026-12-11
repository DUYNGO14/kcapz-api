# Auth API contract (mục tiêu)

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Base `/api/v1`. Chi tiết DTO dưới đây là đề xuất để implement, chưa phải endpoint đã chạy. Web refresh token chỉ qua HttpOnly cookie; access token trả JSON, client lưu memory. CSRF bootstrap mechanism và cookie topology phải thống nhất trước implementation.

| Method / path                  | Input chính                       | Success                                   | Access                           |
| ------------------------------ | --------------------------------- | ----------------------------------------- | -------------------------------- |
| POST /auth/register            | email,password,fullName?          | 202 generic                               | Public, throttled                |
| POST /auth/login               | email,password                    | 200 accessToken,expiresIn                 | Public, CSRF theo policy; no OTP |
| POST /auth/refresh             | refresh cookie, CSRF header       | 200 accessToken,expiresIn + rotate cookie | Refresh session                  |
| POST /auth/logout              | session/refresh + CSRF nếu cookie | 204                                       | Session                          |
| POST /auth/logout-all          | Bearer                            | 204                                       | Authenticated                    |
| POST /auth/verify-email        | email,code                        | 204                                       | Public, throttled OTP            |
| POST /auth/resend-verification | email                             | 202 generic                               | Public throttled                 |
| POST /auth/forgot-password     | email                             | 202 generic                               | Public throttled                 |
| POST /auth/reset-password      | email,code,newPassword            | 204                                       | Public, throttled OTP            |
| POST /auth/change-email        | newEmail,password?                | 202 generic; send OTP                     | Authenticated, throttled         |
| POST /auth/verify-email-change | newEmail,code                     | 204                                       | Authenticated, throttled OTP     |
| POST /auth/change-password     | currentPassword,newPassword       | 204                                       | Auth + reauth                    |
| GET /auth/me                   | none                              | 200 identity/roles/permissions            | Auth                             |
| GET /users/me                  | none                              | 200 profile                               | Own profile                      |
| PATCH /users/me                | allowed profile fields            | 200 profile                               | Own profile                      |
| GET /sessions                  | none                              | 200 safe session metadata                 | Own sessions                     |
| DELETE /sessions/:id           | UUID                              | 204                                       | Own session                      |
| GET /admin/users               | page,limit,filters                | 200 paginated                             | user.read + admin policy         |
| PATCH /admin/users/:id/status  | status                            | 200 safe user                             | user.ban + admin policy          |
| PUT /admin/users/:id/roles     | roleIds                           | 200 safe roles                            | user.assign_role + admin policy  |

Register 202 và generic responses là đề xuất chống enumeration; registration email verification required trước quyền cần tài khoản. OTP qua email dùng cho registration, forgot-password và email change. Login (email/password), Google Login và refresh không yêu cầu OTP riêng của KCAPS. Không gửi OTP/token thật trong response. Cookie clear attributes khớp set. Logout/reset/ban revoke session. `expiresIn` tính theo giây.

```json
{ "data": { "accessToken": "example-not-a-real-token", "expiresIn": 900 } }
```

```json
{
  "data": {
    "id": "example-uuid",
    "email": "customer@example.com",
    "roles": ["CUSTOMER"],
    "permissions": []
  }
}
```

P1: Google OIDC, role/permission administration và audit logs. MFA/2FA, TOTP, authenticator, MFA guard and recovery codes are deferred Future Enhancements and are not MVP/production gates. Error mapping xem [ERROR_CODES](ERROR_CODES.md). Không trả passwordHash, tokenHash, OTP digest/HMAC secret hoặc refresh token trong JSON.
