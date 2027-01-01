# Nam Thái Store

Website bán đồ thể thao với một kho và quy trình mua hàng mô phỏng. Hiện có khung NestJS, `GET /health` và quy tắc thời hạn phiên. API đăng nhập, PostgreSQL và giao diện chưa được tích hợp.

**[Mục lục tài liệu](docs/README.md)** · [SRS 1.1](docs/requirements/05-srs.md) · [Đặc tả Identity](specs/identity/MODULE.md) · [OpenAPI](docs/api/15-tickets.openapi.yaml) · [Quy ước cho AI](AGENTS.md)

## Chạy API cục bộ

Dùng Node.js 26 và npm 11 tại thư mục gốc. Chạy `npm ci` khi cài sạch.

```powershell
npm ci
npm run check
npm run start:api
```

Mở [GET /health](http://127.0.0.1:3000/health), mong đợi `{"status":"ok"}`. Dừng bằng Ctrl+C. Xem [hướng dẫn khởi chạy](docs/learning/25-project-initialization.md) nếu cần kiểm tra môi trường.

## Khi làm một tính năng

Đọc [SPEC chung](specs/SPEC.md) → [Identity](specs/identity/MODULE.md) → đúng tính năng, chẳng hạn [IDN-05 · Hiệu lực phiên](specs/identity/IDN-05-session.md) hoặc [IDN-01 · Đăng ký](specs/identity/IDN-01-register.md). Mở tài liệu chi tiết theo mã tham chiếu khi cần.

| Cần tìm | Mở ở đây |
| --- | --- |
| Shop hoạt động thế nào? | [Tóm tắt và truy vết nghiệp vụ](docs/requirements/README.md) · [Ca nghiệm thu](docs/requirements/04-kiem-thu-nghiem-thu.md) |
| Module nào xử lý? | [Ranh giới module](docs/adr/adr-002-module-boundaries.md) · [Cách tổ chức code](docs/adr/adr-003-to-chuc-ma-nguon.md) |
| Hành vi nào đang được thiết kế? | [Yêu cầu thiết kế](docs/architecture/design-requirements.md) · [Identity](specs/identity/MODULE.md) · [Catalog UC-01](specs/catalog/CAT-04-search-product.md) |
| Đọc một ví dụ đã có code | [Quy tắc hết hạn phiên](apps/api/src/modules/identity/domain/session-policy.ts) · [Unit test](apps/api/test/unit/identity-session/session-policy.test.mjs) |

## Kiểm tra và review

Chạy riêng test phiên bằng `npm run test:feature --workspace=@nt/api -- identity-session`. Chạy `npm run check` để kiểm tra định dạng, lint, kiểu, build và test các workspace.

Khi push nhánh `feat/<tên>` hoặc `feature/<tên>` chưa có PR, [Feature units](.github/workflows/feature-unit.yml) chọn test theo tên nhánh. Khi mở hoặc cập nhật PR vào main, [NT Store CI](.github/workflows/ci.yml) chạy thêm kiểm tra hợp đồng và các bài thực hành. Xem [hướng dẫn CI](docs/learning/26-github-actions.md) và [mẫu PR](.github/pull_request_template.md). Chủ dự án review trước khi merge. Chưa thiết lập deploy.
