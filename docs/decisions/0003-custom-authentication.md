# ADR 0003 — Custom Authentication

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

- Status: ACCEPTED (kiến trúc mục tiêu)
- Date: 2026-12-11 (ngày ghi tài liệu)

## Context
Người dùng quyết định tự code Auth thay vì Supabase Auth.

## Decision
Passport Local/JWT, Nest JWT, bcrypt, opaque refresh rotation, session DB, RBAC; admin MFA trước production.

## Alternatives considered
Supabase Auth; Keycloak; JWT refresh stateless.

## Consequences
Chủ động danh tính và quyền; tự chịu trách nhiệm password, recovery, CSRF, session revocation, audit.

## Trade-offs
Tăng chi phí bảo mật/kiểm thử; TTL và cookie topology cần duyệt; không tự thay bcrypt.

## Verification
Đối chiếu implementation, lockfile và test trong repository; không coi ADR là bằng chứng đã triển khai.
