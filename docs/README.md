# Tài liệu NT Store

[Chạy dự án](../README.md) · [Quy ước cho AI](../AGENTS.md) · [Tóm tắt nghiệp vụ](requirements/README.md)

**Khi code**, đọc [SPEC chung](../specs/SPEC.md), MODULE của phần đang sửa và một file tính năng. Dùng mục lục này để tra đúng yêu cầu hoặc quyết định khi cần. **Khi học**, dùng số đầu tên tệp để tìm lại tài liệu cũ. Số tệp và số bài trong một số tiêu đề đầu khóa khác nhau.

[Review backend và checklist nối frontend cho khách xem hàng](reviews/storefront-readiness.md) · API công khai, các ca đã tái hiện và việc còn mở.

## Đặc tả đang làm việc

| Phạm vi | Tài liệu | Trạng thái |
| --- | --- | --- |
| Toàn cửa hàng | [SRS 1.1](requirements/05-srs.md) · [Nghiệm thu](requirements/04-kiem-thu-nghiem-thu.md) | Căn cứ nghiệp vụ. Mục tiêu thời gian NFR-06 còn tham khảo |
| Sáu module | [Design Requirements](architecture/design-requirements.md) | Bản nháp v0.1, quyết định và câu hỏi mở ở mục 10 |
| Identity | [Module Specification](../specs/identity/MODULE.md) · [Chính sách xác thực](adr/adr-006-authentication-authorization.md) | [Đăng ký](../specs/identity/IDN-01-register.md) và [cấp admin](../specs/identity/IDN-07-bootstrap-admin.md) dùng PostgreSQL. [Phiên](../specs/identity/IDN-05-session.md) có [test quy tắc thời hạn](../apps/api/test/unit/identity-session/session-policy.test.mjs) |
| Catalog | [Module Specification](../specs/catalog/MODULE.md) · [UC-01 · Tìm và chọn SKU](../specs/catalog/CAT-04-search-product.md) | Backend quản lý mẫu, SKU và xem hàng công khai dùng PostgreSQL. Giao diện ở [Web](../specs/web/MODULE.md) |
| Inventory | [Module Specification](../specs/inventory/MODULE.md) | Backend xem tồn, nhập và xuất kho có lý do dùng PostgreSQL. Giao diện ở [Web](../specs/web/MODULE.md) |
| Cart | [Module Specification](../specs/cart/MODULE.md) | Backend xem giỏ, thêm, sửa và xóa dòng dùng PostgreSQL. Giao diện ở [Web](../specs/web/MODULE.md) |
| Orders | [Module Specification](../specs/orders/MODULE.md) | Backend đặt mua mô phỏng, xem phiếu, hủy, xác nhận và từ chối dùng PostgreSQL. Giao diện ở [Web](../specs/web/MODULE.md) |
| Reporting | [Module Specification](../specs/reporting/MODULE.md) | Backend báo cáo doanh số theo ngày xác nhận dùng PostgreSQL. Giao diện ở [Web](../specs/web/MODULE.md) |
| API | [OpenAPI và WebSocket](api/15-tickets.openapi.yaml) · [15 · Cách đọc hợp đồng](api/15-api-design-contract.md) | Bản 0.4.0-review. [Script kiểm tra](api/15-check-contract.py) chỉ kiểm tra tĩnh |

## Yêu cầu và nghiệp vụ

- [01 · Phạm vi và quyết định của shop](requirements/01-yeu-cau-nghiep-vu.md) · [02 · Ca sử dụng](requirements/02-ca-su-dung.md) · [03 · Mô hình dữ liệu nghiệp vụ](requirements/03-mo-hinh-du-lieu.md)
- [04 · Kịch bản nghiệm thu](requirements/04-kiem-thu-nghiem-thu.md) · [05 · SRS](requirements/05-srs.md)
- **Lịch sử SRS 1.0** · [06 · Biên bản review](requirements/archive/06-review-srs.md) · [07 · Final Review](requirements/archive/07-final-review.md). Khi triển khai dùng SRS 1.1 ở trên.

## Thiết kế và quyết định kiến trúc

Mở cột giữa để học cách thiết kế. Cột cuối dẫn tới các quyết định đã duyệt và giữ nguyên mã ADR gốc.

| Chủ đề | Giải thích và sơ đồ | Quyết định |
| --- | --- | --- |
| Hệ thống | [08 · Tổng quan](architecture/08-system-design.md) · [11 · C4](architecture/11-c4-model.md) | [001 · Modular Monolith](adr/adr-001-kien-truc.md) |
| Tổ chức code | [09 · Module](architecture/09-module-boundaries.md) · [10 · Bốn tầng và SOLID](architecture/10-layered-clean-solid.md) | [002 · Phụ thuộc](adr/adr-002-module-boundaries.md) · [003 · Phân tầng](adr/adr-003-to-chuc-ma-nguon.md) |
| Đặt hàng | [12 · Checkout và vòng đời ticket](architecture/12-sequence-state-machine.md) | [004 · Giao dịch và gửi lặp](adr/adr-004-transaction-concurrency-idempotency.md) |
| Dữ liệu | [13 · ERD](architecture/13-database-design.md) · [14 · Chỉ mục](architecture/14-index-query-optimization.md) · [18 · Migration](architecture/18-data-access-migrations.md) | [007 · TypeORM](adr/adr-007-typeorm.md) |
| Công nghệ và tài khoản | [16 · Tech Stack](architecture/16-tech-stack.md) · [17 · Xác thực và phân quyền](architecture/17-authentication-authorization.md) | [006 · JWT và phiên](adr/adr-006-authentication-authorization.md) |
| Giao diện | [19 · Quản lý trạng thái](architecture/19-frontend-architecture-state.md) | [008 · Frontend](adr/adr-008-frontend.md) |
| Repository | [21 · Monorepo](learning/21-repository-architecture.md) · [22 · Workspace](learning/22-package-manager-workspace.md) | [009 · Repository](adr/adr-009-repository.md) · [010 · npm](adr/adr-010-npm-workspaces.md) |
| Phối hợp | [23 · Git](learning/23-git-strategy.md) · [24 · Làm việc với AI](learning/24-ai-assisted-development.md) | [011 · GitHub Flow](adr/adr-011-github-flow.md) |

**Mở nhanh hình** · [C4 Context](assets/nt-store-c4-context.png) · [C4 Containers](assets/nt-store-c4-containers.png) · [Checkout](assets/nt-store-checkout.png) · [Ticket](assets/nt-store-ticket-lifecycle.png) · [ERD lõi](assets/nt-store-erd.png) · [Logo](assets/nam-thai-store.png)

## Hướng dẫn và thực hành

- **Học viết spec** · [BRD, FR, NFR và BR](learning/huong-dan-phan-biet-yeu-cau.md) · [27 · Design Requirements](learning/27-design-requirements.md) · [28 · Module Specification](learning/28-module-specification.md) · [Ví dụ Identity dài](learning/28-identity-example.md) · [Mẫu module](../specs/templates/module.template.md) · [Mẫu tính năng](../specs/templates/feature.template.md)
- **Chạy dự án** · [25 · Khởi tạo NestJS](learning/25-project-initialization.md) · [26 · GitHub Actions](learning/26-github-actions.md)
- **Thử SQL** · [Schema SQLite](labs/13-schema-lab.sql) và [dữ liệu thử](labs/13-demo-lab.sql) chạy theo mục 6 của bài ERD. [Lab migration PostgreSQL](labs/18-session-migration-lab.sql) dùng database thử. Các file này chỉ phục vụ bài học.

Chạy từ gốc repo với Node 26, npm 11 và Python 3.12. Xem [phụ thuộc Python](../.github/requirements-ci.txt) cho kiểm tra hợp đồng.

```powershell
python docs/api/15-check-contract.py
python docs/labs/14-index-lab.py
node --test docs/labs/19-cart-state.test.mts
python docs/labs/22-workspace-lab.py
```

## Khi thêm tài liệu

Đặt yêu cầu trong `docs/requirements/`, thiết kế hệ thống trong `docs/architecture/`, quyết định đã duyệt trong `docs/adr/` và hợp đồng trong `docs/api/`. Bài học vào `docs/learning/`, mã minh họa vào `docs/labs/`, hình vào `docs/assets/`. Đặc tả dùng chung, đặc tả từng module và mẫu đặt trong `specs/` ở gốc. Cập nhật mục lục này và liên kết đến nội dung gốc.
