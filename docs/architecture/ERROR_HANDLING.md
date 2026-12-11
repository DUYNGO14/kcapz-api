# Error handling

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Một global exception filter chuẩn hóa lỗi HTTP, giữ status hợp lệ, gắn requestId. Controller/service dùng exception phù hợp; không catch rồi swallow hoặc đổi mọi lỗi thành 500.

```json
{"error":{"code":"VALIDATION_ERROR","message":"Invalid input","details":[{"field":"email","reason":"Invalid format"}]},"requestId":"example-request-id"}
```

Contract đề xuất, xem [API conventions](../api/API_CONVENTIONS.md) và [Error codes](../api/ERROR_CODES.md). Không trả stack trace, raw SQL, Prisma error detail, token hay secret. Details chỉ chứa field/reason an toàn.

| Nguồn | Mapping |
|---|---|
| DTO validation | 400 VALIDATION_ERROR |
| Invalid identity/session | 401 UNAUTHORIZED |
| Permission/status denied | 403 FORBIDDEN hoặc ACCOUNT_DISABLED |
| Missing accessible resource | 404 RESOURCE_NOT_FOUND |
| Unique conflict | 409 CONFLICT (không làm lộ account registration) |
| Throttling | 429 RATE_LIMITED |
| Unexpected error | 500 INTERNAL_ERROR |

Prisma unique violation chỉ map theo ngữ cảnh nghiệp vụ; không expose constraint name. Retry transaction conflict có giới hạn, không retry side effect không idempotent. Log nội bộ có requestId, safe context, severity; redact secrets. Mail failure sau commit không rollback user đã tạo; cho phép resend/retry an toàn.

Test: validation details, status preservation, unexpected error redaction, requestId correlation, no enumeration và 204 không body.
