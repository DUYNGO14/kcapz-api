# ADR 0002 — Prisma + Supabase PostgreSQL

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

- Status: ACCEPTED (kiến trúc mục tiêu)
- Date: 2026-12-11 (ngày ghi tài liệu)

## Context
Cần relational DB, transaction cho đơn hàng và session.

## Decision
Prisma 7 + adapter-pg, PostgreSQL hosted Supabase; Prisma Migrate cho bảng nghiệp vụ; Storage tách riêng.

## Alternatives considered
Supabase Data API trực tiếp; TypeORM; tự host PostgreSQL.

## Consequences
Type-safe query và migration theo Git; cần quản lý pool, role, TLS, RLS/exposure.

## Trade-offs
Không tự nhận end-user RLS qua Prisma; kiểm soát quyền trong NestJS.

## Verification
Đối chiếu implementation, lockfile và test trong repository; không coi ADR là bằng chứng đã triển khai.
