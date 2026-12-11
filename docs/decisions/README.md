# Architecture Decision Records

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

ADR ghi lại lý do và trade-off, không thay thế AGENTS.md. Status: PROPOSED, ACCEPTED, SUPERSEDED, DEPRECATED. ACCEPTED ở đây là lựa chọn kiến trúc đã thống nhất trong tài liệu/quyết định trao đổi, không phải xác nhận code đã triển khai.

| ADR                                   | Quyết định                                              | Status   |
| ------------------------------------- | ------------------------------------------------------- | -------- |
| [0001](0001-modular-monolith.md)      | Modular Monolith                                        | ACCEPTED |
| [0002](0002-prisma-supabase.md)       | Prisma + Supabase PostgreSQL                            | ACCEPTED |
| [0003](0003-custom-authentication.md) | Custom Auth                                             | ACCEPTED |
| [0004](0004-esm-typescript.md)        | ESM TypeScript                                          | ACCEPTED |
| [0005](0005-vitest-oxlint.md)         | Vitest + Oxlint                                         | ACCEPTED |
| [0006](0006-defer-mfa.md)             | Defer MFA; require email OTP for selected account flows | ACCEPTED |

ADR mới dùng số tăng dần, ghi Context, Decision, Alternatives, Consequences, Trade-offs. Khi thay đổi quyết định, tạo ADR mới và liên kết ADR bị supersede; không xóa lịch sử. Các lựa chọn chưa duyệt đánh dấu PROPOSED.
