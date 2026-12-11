# ADR 0004 — ESM + TypeScript

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

- Status: ACCEPTED (kiến trúc mục tiêu)
- Date: 2026-12-11 (ngày ghi tài liệu)

## Context
Manifest có type: module và TypeScript 5.9.

## Decision
Giữ ESM, strict TS; import/extension theo tsconfig và build runtime, kiểm tra decorator metadata.

## Alternatives considered
CommonJS; bundler riêng; migration sang runtime khác.

## Consequences
Nhất quán Node ESM; cần đồng bộ build, generated Prisma client, Vitest và DI.

## Trade-offs
Không ép .js extension nếu pipeline khác; không dùng alias chưa cấu hình.

## Verification
Đối chiếu implementation, lockfile và test trong repository; không coi ADR là bằng chứng đã triển khai.
