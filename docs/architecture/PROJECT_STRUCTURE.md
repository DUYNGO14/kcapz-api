# Cấu trúc repository

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

```text
kcaps-api/
├── AGENTS.md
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
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   ├── pipes/
│   │   ├── exceptions/
│   │   └── types/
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
├── prisma.config.ts
└── package.json
```

Chỉ tạo folder khi có implementation. Đường dẫn schema/migrations phải khớp Prisma config thực tế.

## Mẫu feature
```text
auth/
├── auth.module.ts
├── auth.controller.ts
├── auth.service.ts
├── dto/
├── services/
├── strategies/
├── guards/
├── decorators/
├── types/
└── auth.service.spec.ts
```

Repository tùy chọn cho query phức tạp, không tạo wrapper CRUD vô nghĩa. Guards/decorators đặc thù thuộc module sở hữu; common chỉ dành cho thành phần thực sự dùng chung. Infrastructure không import feature. Config parse env và không chứa nghiệp vụ. Dùng DI token runtime cho interface khi cần adapter thay thế.

## Naming
File/folder kebab-case, class/type PascalCase, function/field camelCase, constant UPPER_SNAKE_CASE, bảng/cột snake_case qua Prisma mapping. Permission `resource.action`. ESM import theo tsconfig; NodeNext chạy trực tiếp output thường cần `.js` cho relative import. Không thêm alias khi build/test/runtime chưa đồng bộ.

Nguồn quy chuẩn: [AGENTS.md](../../AGENTS.md).
