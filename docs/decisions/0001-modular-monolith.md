# ADR 0001 — Modular Monolith

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

- Status: ACCEPTED (kiến trúc mục tiêu)
- Date: 2026-12-11 (ngày ghi tài liệu)

## Context
KCAPS cần nhiều domain nhưng chưa có nhu cầu distributed deployment.

## Decision
Một NestJS app, feature-based modules, layered; DI và public service giữa module. Repository tùy nhu cầu.

## Alternatives considered
Microservices; Clean Architecture/DDD đầy đủ; monolith không phân module.

## Consequences
Dễ triển khai, transaction chung, giảm chi phí vận hành; phải giữ ranh giới module.

## Trade-offs
Scale toàn app trước; tách service chỉ khi có bằng chứng bottleneck.

## Verification
Đối chiếu implementation, lockfile và test trong repository; không coi ADR là bằng chứng đã triển khai.
