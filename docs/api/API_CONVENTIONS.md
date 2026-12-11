# REST API conventions

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Contract mục tiêu `/api/v1`, JSON, plural kebab-case resources, OpenAPI. Nếu contract đã tồn tại, không phá tương thích nếu chưa duyệt.

```json
{"data":{"id":"example-id"}}
```
```json
{"data":[],"meta":{"page":1,"limit":20,"total":0,"totalPages":0}}
```
```json
{"error":{"code":"VALIDATION_ERROR","message":"Invalid input","details":[]},"requestId":"example-id"}
```

| HTTP | Ý nghĩa |
|---|---|
| 200 / 201 / 204 | thành công / tạo mới / không body |
| 400 / 401 / 403 | input sai / identity không hợp lệ / thiếu quyền |
| 404 / 409 | không tìm thấy / conflict |
| 429 / 500 | rate limit / unexpected error |

Pagination default 20 max 100 (đề xuất); sort/filter allowlist, UTC ISO 8601, Decimal string hoặc minor units đã thống nhất cho tiền. Validate params/body/query bằng class-validator + class-transformer, Zod cho env/structured data. Không mass assignment hoặc trả trực tiếp model nhạy cảm. Public endpoints khai báo rõ, protected mặc định; Bearer access token; cookie endpoints có CSRF. Swagger ghi schema, auth, status, lỗi; hạn chế production access.

Xem [Auth API](AUTH_API.md), [Error codes](ERROR_CODES.md).
