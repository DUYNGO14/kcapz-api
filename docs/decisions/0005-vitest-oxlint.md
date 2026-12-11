# ADR 0005 — Vitest + Oxlint

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

- Status: ACCEPTED (kiến trúc mục tiêu)
- Date: 2026-12-11 (ngày ghi tài liệu)

## Context
Manifest dùng Vitest, coverage-v8 và Oxlint type-aware.

## Decision
Dùng Vitest/Supertest, Oxlint/oxlint-tsgolint, Prettier; CI chạy scripts hiện có.

## Alternatives considered
Jest + ESLint; hai hệ tool song song.

## Consequences
Giảm trùng tooling; cần xác minh transform Nest decorators và tương thích versions.

## Trade-offs
Không tự thêm Jest/ESLint; coverage là chỉ báo, không thay thế test invariant.

## Verification
Đối chiếu implementation, lockfile và test trong repository; không coi ADR là bằng chứng đã triển khai.
