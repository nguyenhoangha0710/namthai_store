# Nam Thái Store

Website bán đồ thể thao với một kho và quy trình mua hàng mô phỏng. Hiện có khung NestJS, `GET /health`, API đăng ký, đăng nhập, làm mới phiên, đăng xuất và xem tài khoản hiện tại, cùng lệnh tạo admin đầu tiên. Dữ liệu lưu trong PostgreSQL. Chưa có giao diện.

**[Mục lục tài liệu](docs/README.md)** · [SRS 1.1](docs/requirements/05-srs.md) · [Đặc tả Identity](specs/identity/MODULE.md) · [OpenAPI](docs/api/15-tickets.openapi.yaml) · [Quy ước cho AI](AGENTS.md)

## Chạy API cục bộ

Dùng Node.js 26 và npm 11 tại thư mục gốc. Chạy `npm ci` khi cài sạch.

```powershell
npm ci
npm run check
npm run start:api
```

Mở [GET /health](http://127.0.0.1:3000/health), mong đợi `{"status":"ok"}`. Dừng bằng Ctrl+C. Xem [hướng dẫn khởi chạy](docs/learning/25-project-initialization.md) nếu cần kiểm tra môi trường.

Các API tài khoản cần PostgreSQL. Tạo sẵn hai database trống `nt_store` và `nt_store_test`, rồi đặt biến môi trường trong terminal. Không đưa mật khẩu vào Git. Mật khẩu có ký tự đặc biệt phải được mã hóa dạng URL.

```powershell
$env:NT_DATABASE_URL = 'postgres://<user>:<mật khẩu>@127.0.0.1:5432/nt_store'
$env:NT_WEB_ORIGIN = 'http://localhost:5173'
$env:NT_JWT_SECRET = node -e "console.log(crypto.randomBytes(32).toString('base64'))"
npm run migration:run --workspace=@nt/api
npm run start:api
```

`NT_WEB_ORIGIN` là địa chỉ web được phép gửi lệnh ghi. Thiếu biến này thì mọi lệnh ghi bị trả 403. Thiếu `NT_DATABASE_URL` thì API vẫn chạy, riêng các API tài khoản trả 503. `NT_JWT_SECRET` là khóa ký access JWT. Giữ cùng một khóa giữa các lần chạy, đổi khóa thì JWT đã cấp hết dùng được. Thiếu khóa thì đăng nhập, làm mới và `GET /me` trả 503.

Tạo admin đầu tiên một lần cho mỗi database. Chạy lại khi đã có admin thì lệnh bỏ qua.

```powershell
$env:NT_ADMIN_EMAIL = '<email admin>'
$env:NT_ADMIN_PASSWORD = '<mật khẩu từ 15 ký tự>'
npm run admin:bootstrap --workspace=@nt/api
Remove-Item Env:NT_ADMIN_EMAIL, Env:NT_ADMIN_PASSWORD
```

## Khi làm một tính năng

Đọc [SPEC chung](specs/SPEC.md) → [Identity](specs/identity/MODULE.md) → đúng tính năng, chẳng hạn [IDN-05 · Hiệu lực phiên](specs/identity/IDN-05-session.md) hoặc [IDN-01 · Đăng ký](specs/identity/IDN-01-register.md). Mở tài liệu chi tiết theo mã tham chiếu khi cần.

| Cần tìm | Mở ở đây |
| --- | --- |
| Shop hoạt động thế nào? | [Tóm tắt và truy vết nghiệp vụ](docs/requirements/README.md) · [Ca nghiệm thu](docs/requirements/04-kiem-thu-nghiem-thu.md) |
| Module nào xử lý? | [Ranh giới module](docs/adr/adr-002-module-boundaries.md) · [Cách tổ chức code](docs/adr/adr-003-to-chuc-ma-nguon.md) |
| Hành vi nào đang được thiết kế? | [Yêu cầu thiết kế](docs/architecture/design-requirements.md) · [Identity](specs/identity/MODULE.md) · [Catalog](specs/catalog/MODULE.md) · [Inventory](specs/inventory/MODULE.md) · [Cart](specs/cart/MODULE.md) · [Orders](specs/orders/MODULE.md) · [Reporting](specs/reporting/MODULE.md) |
| Đọc một ví dụ đã có code | [Quy tắc hết hạn phiên](apps/api/src/modules/identity/domain/session-policy.ts) · [Unit test](apps/api/test/unit/identity-session/session-policy.test.mjs) |

## Kiểm tra và review

Chạy riêng test phiên bằng `npm run test:feature --workspace=@nt/api -- identity-session`. Chạy `npm run check` để kiểm tra định dạng, lint, kiểu, build và test các workspace. Đặt `NT_TEST_DATABASE_URL` trỏ vào `nt_store_test` để chạy cả test PostgreSQL, nếu thiếu thì nhóm test này bị bỏ qua.

Khi push nhánh `feat/<tên>` hoặc `feature/<tên>` chưa có PR, [Feature units](.github/workflows/feature-unit.yml) chọn test theo tên nhánh. Khi mở hoặc cập nhật PR vào main, [NT Store CI](.github/workflows/ci.yml) chạy thêm kiểm tra hợp đồng và các bài thực hành. Xem [hướng dẫn CI](docs/learning/26-github-actions.md) và [mẫu PR](.github/pull_request_template.md). Chủ dự án review trước khi merge. Chưa thiết lập deploy.
