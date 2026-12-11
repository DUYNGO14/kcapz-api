# Authorization & RBAC

> **Trạng thái:** đây là quy ước/đề xuất kiến trúc; implementation được đối chiếu trong [Project Audit](../audits/PROJECT_AUDIT.md) (11-12-2026). Chi tiết chưa có bằng chứng trong audit vẫn là PLANNED/UNVERIFIED.

Nguồn quyền: database hiện hành, không tin role từ client hoặc claims cũ. Role và permission nhiều-nhiều qua user_roles, role_permissions. Global AuthGuard xác thực; PermissionsGuard kiểm tra quyền; service kiểm tra ownership/phạm vi dữ liệu.

| Role        | Phạm vi mục tiêu                                     |
| ----------- | ---------------------------------------------------- |
| CUSTOMER    | Profile, session, đơn hàng của mình                  |
| STAFF       | Xử lý đơn hàng/tồn kho theo permission               |
| ADMIN       | Quản lý catalog, content, media, user theo quyền cấp |
| SUPER_ADMIN | Quản trị quyền và cấu hình nhạy cảm                  |

Role matrix chi tiết cần duyệt trước seed. Permission dạng `resource.action`, ví dụ user.read, user.ban, user.assign_role, role.update, product.create, content.publish, audit_log.read.

### Seed baseline (schema task)

The current idempotent catalog seed uses a conservative initial map: `SUPER_ADMIN` receives every seeded permission; `ADMIN` receives `user.read`, `user.update`, `user.ban`, `session.read`, `session.revoke`, `audit_log.read`, `role.read`, and `permission.read`; `STAFF` receives `user.read`; `CUSTOMER` receives no admin permission. Only `SUPER_ADMIN` receives `user.assign_role`. These are catalog mappings, not implemented authorization: role hierarchy, ownership scoping, permission enforcement and protected-role rules still belong in the future Auth/RBAC services and must be reviewed before production.

The seed does not create or assign a SUPER_ADMIN user. Secure bootstrap remains a separate audited operation; no default password or credential is present.

## Invariants

- Default deny ở protected/admin endpoints; route public phải rõ ràng. Không coi authenticated là admin.
- Không cho client gán role/status qua register/update profile; không cấp quyền vượt phạm vi actor.
- Chặn sửa/xóa protected role và hạ quyền super admin cuối cùng; transaction/lock chống race.
- Kiểm tra account active, session active và permission hiện hành. Ownership kiểm tra theo resource ID; không chỉ dựa vào UI. MFA is not part of the current authorization flow.
- 401 khi identity không hợp lệ; 403 khi thiếu quyền; 404 nếu policy cần che giấu resource.
- Audit actor, target, action, outcome, requestId, trước/sau đã lọc; không log bí mật. Cache chỉ khi có invalidation an toàn.

## Acceptance

Customer không gọi được admin API; staff thiếu permission bị từ chối; role downgrade có hiệu lực với JWT đang sống; user không xem/sửa session người khác; không tự nâng quyền; concurrent demotion không xóa super admin cuối cùng.
