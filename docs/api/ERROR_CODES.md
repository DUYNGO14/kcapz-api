# Error code catalog

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Danh mục đề xuất; tên ổn định cho frontend i18n, không phụ thuộc message tiếng Anh. Chỉ thêm code khi có use case/test.

| Code                        | HTTP | Ý nghĩa                                                   |
| --------------------------- | ---- | --------------------------------------------------------- |
| VALIDATION_ERROR            | 400  | input không hợp lệ                                        |
| INVALID_CREDENTIALS         | 401  | login thất bại, không phân biệt email/password            |
| UNAUTHORIZED                | 401  | thiếu hoặc sai token                                      |
| SESSION_INVALID             | 401  | session/token hết hạn, revoked hoặc reuse                 |
| FORBIDDEN                   | 403  | thiếu permission                                          |
| ACCOUNT_DISABLED            | 403  | account không active sau xác thực                         |
| EMAIL_VERIFICATION_REQUIRED | 403  | chưa đạt policy xác thực email                            |
| CSRF_INVALID                | 403  | CSRF/Origin không hợp lệ                                  |
| RESOURCE_NOT_FOUND          | 404  | resource không có hoặc không được nhìn thấy               |
| CONFLICT                    | 409  | xung đột dữ liệu an toàn để công khai                     |
| ROLE_CHANGE_FORBIDDEN       | 403  | role assignment vi phạm policy                            |
| OTP_INVALID                 | 400  | OTP sai, hết hạn, đã dùng/thu hồi hoặc sai purpose/target |
| OTP_ATTEMPTS_EXCEEDED       | 429  | đã vượt số lần nhập OTP cho phép                          |
| RATE_LIMITED                | 429  | vượt rate limit                                           |
| INTERNAL_ERROR              | 500  | lỗi ngoài dự kiến                                         |

Public register/forgot/resend dùng phản hồi chung tránh account enumeration. Refresh reuse ghi audit nội bộ nhưng response chung SESSION_INVALID. Không phân biệt account tồn tại qua message, status hoặc timing dễ quan sát. Error details không chứa input nhạy cảm. Xem [Error handling](../architecture/ERROR_HANDLING.md).
