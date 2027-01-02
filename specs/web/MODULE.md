# Web · Giao diện bán hàng và quản trị

**Cấp 2 · WEB v0.1 · Bản nháp, có code, chờ review** · [Quy tắc chung](../SPEC.md) · [ADR-008](../../docs/adr/adr-008-frontend.md)

Một ứng dụng React + TypeScript trong `apps/web` phục vụ cả khách và admin. Web chỉ gọi [hợp đồng API](../../docs/api/15-tickets.openapi.yaml), không giữ quy tắc nghiệp vụ riêng. Giá, tồn và quyền do backend quyết định.

## 1. Trang

| Đường dẫn | Ai vào được | Module dữ liệu |
| --- | --- | --- |
| `/`, `/san-pham`, `/san-pham/:id` | Mọi người | [Catalog](../catalog/MODULE.md) |
| `/dang-nhap`, `/dang-ky` | Mọi người | [Identity](../identity/MODULE.md) |
| `/gio-hang`, `/phieu-cua-toi`, `/phieu-cua-toi/:id` | CUSTOMER | [Cart](../cart/MODULE.md), [Orders](../orders/MODULE.md) |
| `/quan-tri/phieu`, `/quan-tri/phieu/:id` | ADMIN | [Orders](../orders/MODULE.md) |
| `/quan-tri/san-pham`, `/moi`, `/:id` | ADMIN | [Catalog](../catalog/MODULE.md) |
| `/quan-tri/ton-kho` | ADMIN | [Inventory](../inventory/MODULE.md) |
| `/quan-tri/bao-cao` | ADMIN | [Reporting](../reporting/MODULE.md) |

Guard trên web chỉ để dẫn đúng trang. Backend vẫn kiểm tra quyền ở mọi API.

## 2. Tổ chức mã

`app` lắp ráp, `pages` ghép từng trang, `features` giữ từng tính năng, `shared` không nhập từ `features`. Kiểu dữ liệu API sinh từ OpenAPI bằng `npm run api:types --workspace=@nt/web`, không sửa tay.

## 3. Quy tắc chung

- Access token chỉ nằm trong bộ nhớ. `localStorage` chỉ có một mã ngẫu nhiên báo rằng máy này từng đăng nhập.
- Đổi tài khoản thì xóa dữ liệu riêng và bỏ phản hồi về muộn.
- Thử lại một lần đặt mua giữ nguyên khóa và nội dung. Thêm giỏ và điều chỉnh tồn không bao giờ tự gửi lại.
- Bộ lọc và số trang nằm trong URL. Đổi bộ lọc thì về trang 1.
- Nút chỉ có icon phải có `aria-label` và `title`. Icon vẽ bằng SVG trong `shared/ui/icon.tsx`, không thêm thư viện.
- Hàng nhóm sản phẩm và dải sản phẩm chạy chỉ có trên điện thoại. Dải dừng khi rê chuột, chạm hoặc chọn bằng bàn phím, và đứng yên khi máy bật giảm chuyển động.
- `ORDERING_OPEN` trong `shared/shop.ts` bật tắt nút Mua ngay và Đặt mua. Khi tắt, web hiện dòng liên hệ thay cho việc đặt. Khách vẫn xem hàng và thêm vào giỏ. Cờ này chỉ ở giao diện, API vẫn nhận phiếu.
- Giao diện chạy từ 360 px. Bảng quản trị thành thẻ trên điện thoại.

## 4. Đề xuất chờ chủ dự án chốt

Tài liệu chưa nói rõ các điểm này. Code đang làm theo cột “Đang làm”.

| Mã | Vấn đề | Đang làm |
| --- | --- | --- |
| WEB-Q1 | ADR-008 chỉ ghi công cụ build là đề xuất | Vite và `@vitejs/plugin-react` |
| WEB-Q2 | Giá trước khi chọn size (DR Q-03) | “Từ” cộng giá thấp nhất |
| WEB-Q3 | Size cũ khi đổi màu (DR Q-03) | Giữ size nếu màu mới có, không thì bỏ chọn |
| WEB-Q4 | Mẫu chỉ có một màu | Chọn sẵn màu đó. Size luôn để khách chọn |
| WEB-Q5 | Việc không đổi lại được | Hỏi lại trước khi xác nhận nhận hàng, từ chối, hủy phiếu |
| WEB-Q6 | Sau khi đăng ký | Tự đăng nhập rồi về trang đang xem |
| WEB-Q7 | Kỳ mặc định của báo cáo | 7 ngày gần nhất theo giờ Việt Nam |
| WEB-Q8 | Tick chọn trong giỏ và lần đặt chưa rõ kết quả khi tải lại trang | Không lưu. Khách xem Phiếu của tôi để biết kết quả |
| WEB-Q9 | Admin xem trang bán hàng | Xem được, không mua được |
| WEB-Q10 | Font chữ | Tải từ Google Fonts |

Giá và tồn chưa tự cập nhật khi trang đang mở vì WebSocket để sau (CAT-Q14). AT-66 và AT-69 chưa đạt.

## 5. WEB-DEMO · Diễn tập triển khai một tiến trình

- `npm run build` tạo React trong `apps/web/dist` và API trong `apps/api/dist`. `npm run start:demo` phục vụ cả hai cùng origin. Các lệnh dev hiện tại không thay đổi.
- Chỉ mở cổng khi có cấu hình hợp lệ, web đã build, PostgreSQL kết nối được và migration đã hoàn tất. Lần sau chỉ chạy migration còn thiếu. Dữ liệu mẫu và admin cần khởi tạo riêng.
- Trang React cho phép tải lại đường dẫn sâu. API và tài nguyên thiếu giữ 404. Kiểm tra Origin, X-NT-Request và vai trò hiện tại vẫn áp dụng.
- Test HTTP ở `apps/api/test/demo.test.mjs`. Diễn tập kết nối PostgreSQL, khởi động lại và quy trình phát hành theo [hướng dẫn demo](../../docs/deploy-demo.md).
