# Security baseline

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Áp dụng trước production; không coi dependency đã cài là bằng chứng control đã hoạt động.

| Rủi ro               | Control                                               | Kiểm chứng                         |
| -------------------- | ----------------------------------------------------- | ---------------------------------- |
| Credential theft     | bcrypt, TLS, không log password                       | test hash và log redaction         |
| Token replay         | rotation, hash, revoke family                         | concurrent/reuse test              |
| CSRF                 | csrf-csrf, Origin allowlist, cookie policy            | request thiếu/sai token bị từ chối |
| XSS                  | CSP/security headers, validate content, encode output | kiểm tra headers và renderer       |
| Brute force          | throttler theo IP và identifier                       | 429, không lockout DoS dễ dàng     |
| IDOR                 | ownership ở service                                   | cross-user requests                |
| Privilege escalation | RBAC DB, audit                                        | role change/last admin tests       |
| Injection            | Prisma parameterization, DTO allowlist                | malformed input test               |
| Secret leakage       | env validation, redact logs, least privilege          | kiểm tra response/log/config       |

## Cookie/CORS

Xác định domain Storefront/Admin/API trước khi chọn SameSite; production HTTPS, Secure, HttpOnly cho refresh cookie; path/domain tối thiểu. Cross-origin credential request chỉ cho origin cụ thể, không wildcard. CSRF token bound session hoặc pre-auth context phù hợp, kiểm tra Origin cho cookie-auth endpoints gồm login/refresh/logout theo contract. Cookie clear cùng attributes. Trusted proxy theo topology thực tế.

## Database và Storage

Runtime role tối thiểu quyền, migration role riêng; không expose DB URL/Supabase secret. Tắt Data API nếu không dùng; nếu expose thì giới hạn grants/RLS. Storage private cho dữ liệu nhạy cảm, signed URL có TTL và ownership; validate file size/type/content/object key. Không tin client MIME. Chưa chọn Storage SDK; xác minh API và mục đích trước khi thêm dependency.

## Ops

Zod fail-fast env; .env.example chỉ placeholder. Redact Authorization, Cookie, Set-Cookie, password/token/OTP/reset link. The OTP HMAC secret must be independent from database credentials and held in the secret manager/environment. NestJS Observe không được nhận dữ liệu nhạy cảm. Rate limit memory chỉ phù hợp một instance; shared state khi scale. Helmet/SMTP dependency cần duyệt trước khi thêm. MFA is deferred and any future dependency requires separate approval. Health không lộ config; Swagger production hạn chế truy cập.

Tham chiếu: [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/).
