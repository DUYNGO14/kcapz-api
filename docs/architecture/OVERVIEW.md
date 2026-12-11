# Kiến trúc KCAPS API

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

KCAPS là hệ thống thương mại điện tử bàn phím gồm Storefront, Admin Dashboard, catalog, nội dung động và nghe thử âm gõ. Kiến trúc mục tiêu: Modular Monolith, feature-based, layered; một backend NestJS, một PostgreSQL. Không dùng Supabase Auth.

```mermaid
flowchart TD
 S[Storefront] --> API[NestJS REST API]
 A[Admin Dashboard] --> API
 API --> F[Feature modules]
 F --> P[Prisma 7]
 P --> D[Supabase PostgreSQL]
 F --> I[Infrastructure adapters]
 I --> ST[Supabase Storage]
 I --> M[SMTP]
```

| Thành phần | Lựa chọn |
|---|---|
| Runtime | Node.js, ESM, TypeScript strict |
| Backend | NestJS 11, Express |
| Database | Prisma 7, adapter-pg, pg, Supabase PostgreSQL |
| Auth | Passport Local/JWT, Nest JWT, bcrypt, opaque refresh token |
| Validation | class-validator/class-transformer cho DTO; Zod cho env và JSON động |
| Quality | Oxlint type-aware, Prettier, Vitest, Supertest |
| Monitoring | NestJS Logger / Observe |

Storage và SMTP là mục tiêu tích hợp, chưa xác nhận implementation. Không thêm Redis, queue hoặc microservices trước khi có nhu cầu đo được.

## Ranh giới
Module sở hữu nghiệp vụ và public service; infrastructure quản lý kết nối kỹ thuật. Controller không truy vấn DB. Service điều phối transaction và kiểm tra quyền sở hữu. Không truy cập repository nội bộ module khác.

## Tài liệu liên quan
- [Cấu trúc](PROJECT_STRUCTURE.md), [Database](DATABASE.md), [Auth](AUTHENTICATION.md), [RBAC](AUTHORIZATION.md).
- [Security](SECURITY.md), [Errors](ERROR_HANDLING.md), [Testing](TESTING.md).
- [ADR](../decisions/README.md), [API](../api/API_CONVENTIONS.md), [Roadmap](../plans/ROADMAP.md).
