# NT Store · Nối frontend cho khách xem hàng và các vấn đề còn mở

**Backend đã kiểm tra tại `2bd7bb0`.** Có thể bắt đầu làm trang xem hàng cho khách vãng lai bằng React và TypeScript. Repo tại mốc này mới có `apps/api`. Khách cần có trang web, sản phẩm và ảnh thật để xem. Chưa có bản web được triển khai hay nghiệm thu trên trình duyệt.

| Phạm vi | Đánh giá | Việc cần làm |
| --- | --- | --- |
| Danh mục, tìm kiếm, lọc, chi tiết, chọn màu và size | Có thể nối API ngay | Dựng [CAT-04](../../specs/catalog/CAT-04-search-product.md) và thực hiện checklist mục 2 |
| Xem giá và tồn | Có dữ liệu theo từng SKU tại lúc truy vấn | Tải lại để cập nhật. Chưa có WebSocket |
| Giỏ, đăng nhập và mua mô phỏng | Có thể phát triển và thử nội bộ | Ưu tiên A1–A3 trước khi mời khách đặt. Không có thanh toán, giao hàng hay kết nối kho thật |
| Quản trị, doanh số | Không chặn trang xem hàng | Theo dõi A4–A6 và các giới hạn vận hành ở mục 4 |

## 1. Ba API công khai cho bản đầu

Không cần đăng nhập hay gửi token. Đối chiếu [OpenAPI](../api/15-tickets.openapi.yaml), [CAT-01](../../specs/catalog/CAT-01-taxonomy.md) và [CAT-06](../../specs/catalog/CAT-06-public-read.md).

| Màn hình | Lời gọi | Cách dùng |
| --- | --- | --- |
| Bộ lọc | `GET /api/v1/catalog/filters` | Dùng ID từ danh mục và môn thể thao do API trả về |
| Danh sách | `GET /api/v1/products?q=giay&page=1&limit=20` | Có thể thêm `categoryId`, `sportId`, `maxPrice`. Đọc `items`, `page`, `limit`, `total`. Danh mục cha bao gồm danh mục con |
| Chi tiết | `GET /api/v1/products/{productId}` | Dùng ID từ danh sách. Đọc ảnh chung và ảnh từng SKU, giá, màu, size và tồn. Mẫu bị ẩn hoặc không còn bán trả 404 |

**Giá và tồn phải đi cùng SKU.** Ví dụ trong [test AT-02](../../apps/api/test/integration/catalog-public-read.test.mjs), G41 có giá 500.000 ₫, còn 5. G42 có giá 550.000 ₫, còn 0. Cả hai đều có `sellable=true` vì còn mở bán. Khi chọn G42, vẫn hiện giá và báo hết hàng. Khi mở chức năng mua, yêu cầu `sellable && available >= quantity` với số lượng nguyên dương, backend kiểm tra lại khi đặt. Bộ lọc giá chỉ cần một SKU phù hợp, các SKU khác của mẫu vẫn có thể đắt hơn.

**Hai quyết định UI còn mở** theo [DR Q-03](../architecture/design-requirements.md). Đề xuất hiện “Từ …” với giá SKU đang bán thấp nhất trước khi chọn size. Nếu đổi màu làm size đang chọn không còn tồn tại, bỏ lựa chọn size và yêu cầu chọn lại. Không tự chọn size khác. Cần duyệt trước khi coi đây là tiêu chí bắt buộc.

## 2. Checklist trước khi gửi link xem hàng

- [ ] Chạy PostgreSQL và migration theo [README](../../README.md). Migration nạp danh mục và môn. Chuẩn bị thêm mẫu cùng ít nhất một SKU đều `ACTIVE`, nhập tồn có lý do để có hàng còn bán. Test dùng dữ liệu riêng, không tạo sản phẩm cho web.
- [ ] Dùng ảnh đã kiểm tra, có ảnh dự phòng khi thiếu ảnh hoặc tải lỗi. Web hoặc máy chủ ảnh cần phục vụ đường dẫn `/images/...`. API chỉ trả `imageRef`.
- [ ] Dùng URL tương đối `/api/v1/...`. Khi phát triển, cấu hình proxy của web chuyển `/api` đến `http://127.0.0.1:3000` nếu dùng cổng mặc định. Khi chia sẻ bản demo, dùng HTTPS cùng origin, thử từ thiết bị khác. Không gửi địa chỉ loopback cho khách.
- [ ] Thử không đăng nhập, lọc theo môn và danh mục, tìm không dấu, bỏ lọc và chuyển trang. Phân biệt danh sách rỗng, sản phẩm 404 và API 503. `/health` hoạt động chưa chứng minh database đã sẵn sàng.
- [ ] Thử G41 → G42 hết hàng → G41, ảnh theo SKU, phụ kiện không có size, và sản phẩm vừa ngừng bán. Kiểm tra thao tác bàn phím, chiều rộng 360 px và 1280 px.
- [ ] Bản chỉ xem chưa cần hiển thị nút đặt hàng. Khi chưa có WebSocket, cho phép tải lại và tránh mô tả tồn là dữ liệu thời gian thực. Không công khai API quản trị chỉ vì web ẩn nút.
- [ ] Nếu muốn giới hạn demo ở chế độ chỉ đọc, cấu hình proxy chỉ chuyển tiếp các GET công khai cần thiết và kiểm tra từ bên ngoài. Đây là đề xuất triển khai bản demo.

## 3. Sáu vấn đề đã tái hiện trong review

Các mục dưới đây còn mở. A1, A2, A6 cần thống nhất yêu cầu. A3, A4, A5 là sai lệch xử lý hoặc hợp đồng. Mỗi mục có cách tái hiện và tiêu chí đề xuất để kiểm tra sau khi sửa.

### A1 · Cao · Đổi biến thể sau khi khách chọn

- **Catalog, Cart, Orders, Inventory.** Thêm size 41 vào giỏ, tạo một phiếu khác đang giữ size 41, admin đổi SKU thành 42 và giữ giá. Gửi checkout cũ được 201 với size 42. Phiếu đã tạo vẫn ghi 41, cả hai dùng chung số dư kho.
- [ProductEditor](../../apps/api/src/modules/catalog/application/product-editor.ts#L39) cho đổi màu, size. [PlaceOrder](../../apps/api/src/application/ordering/place-order.ts#L46) kiểm tra giá và trạng thái rồi chụp biến thể hiện tại. Hai spec riêng lẻ chưa xử lý tình huống này.
- **Đề xuất trước khi mở đặt hàng.** Chỉ sửa màu, size khi SKU còn nháp và chưa phát sinh kho. Tạo SKU khác khi đổi biến thể đã bán. Nếu cần sửa trực tiếp, bổ sung phiên bản biến thể và yêu cầu khách xác nhận lại khi thay đổi.
- [ ] Kiểm tra cả mua ngay và từ giỏ. Không tạo ticket sai size hoặc màu, không giữ hàng khi cần xác nhận lại. Gửi lại đúng lần mua đã thành công vẫn trả phiếu cũ.

### A2 · Trung bình · Tồn thay đổi trong lúc thêm giỏ

- **Cart, Inventory.** Còn 1, tạm dừng trước lúc ghi giỏ sau khi đã đọc tồn. Admin xuất 1, tiếp tục ghi giỏ. API trả 200 với `quantity=1`, `available=0`. Đặt mua sau đó trả đúng 409. Chưa thấy bán vượt tồn trong ca này.
- [EditCart](../../apps/api/src/modules/cart/application/edit-cart.ts#L33) khóa giỏ theo khách. [ShopSupply](../../apps/api/src/application/shopping/shop-supply.ts#L14) đọc tồn trước lúc ghi. [MyCart](../../apps/api/src/application/shopping/my-cart.ts#L41) đọc lại khi trả kết quả.
- [ ] Chốt mốc kiểm tra. Nếu buộc hợp lệ lúc ghi, thống nhất thứ tự khóa Catalog → Inventory → Cart với checkout và kiểm tra lại. Nếu chấp nhận giỏ vừa hết hàng, web phải cảnh báo, cho sửa hoặc xóa. Thử đồng thời cho cả thêm và sửa. Giỏ không giữ hàng.

### A3 · Trung bình · Refresh trả JWT đã hết hạn

- **Identity.** Đăng nhập lúc `2027-01-01T00:00:00.500Z`, refresh khi còn 400 ms trước hạn 7 ngày. API trả 200, token hết hạn sớm hơn giờ gọi 100 ms, gọi `/me` ngay trả 401.
- [Chính sách phiên](../../apps/api/src/modules/identity/domain/session-policy.ts#L19) làm tròn xuống giây. [RefreshSession](../../apps/api/src/modules/identity/application/refresh-session.ts#L34) vẫn xoay token.
- [ ] Từ chối trước khi xoay nếu JWT sau làm tròn đã hết hạn. Không làm tròn vượt hạn phiên. Với đồng hồ cố định, mọi refresh 200 phải gọi được `/me`.

### A4 · Trung bình, hiếm ở quy mô hiện tại · Mất chính xác tiền VND

- **Reporting, Orders.** Với dữ liệu thử 9.008 phiếu × 1.000 đơn vị × 1 tỷ đồng và một phiếu 1 đồng, SQL trả `9008000000000001`, API trả `9008000000000000`.
- [TypeOrmCompletedTickets](../../apps/api/src/modules/orders/infrastructure/typeorm/typeorm-completed-tickets.ts#L32) chuyển tổng thành Number. Tổng cả kỳ không có giới hạn như một ticket.
- [ ] Chọn trả chuỗi thập phân chính xác hoặc xác định trần và lỗi khi vượt. Đồng bộ OpenAPI, cổng đọc và web. So sánh với SQL quanh `Number.MAX_SAFE_INTEGER`. Giữ test ngày Việt Nam và giá chốt.

### A5 · Thấp · Mã SKU khác quy tắc OpenAPI

- **Catalog.** PATCH mã `ß1` trả 200 và lưu `SS1`. [sku.ts](../../apps/api/src/modules/catalog/domain/sku.ts#L15) viết hoa trước khi kiểm tra tập ký tự gốc.
- [ ] Trim, kiểm tra ASCII đúng schema rồi mới viết hoa. Thử cả tạo và sửa. Giữ ` g41 ` → `G41`, từ chối `ß1` với 422 và giữ nguyên lịch sử.

### A6 · Thấp · Đường dẫn ảnh sau chuẩn hóa

- **Catalog và web.** PATCH ảnh `/images/../manual.pdf` trả 200. Trình duyệt chuẩn hóa thành `/manual.pdf`. [product.ts](../../apps/api/src/modules/catalog/domain/product.ts#L61) kiểm tra tiền tố. Không có bằng chứng API đọc file máy chủ.
- [ ] Chốt yêu cầu ảnh local vẫn nằm dưới `/images/` sau chuẩn hóa. Kiểm tra ảnh hợp lệ, đường dẫn trống, đoạn cha và nhánh ảnh HTTPS. Trước khi sửa, chỉ dùng ảnh đã kiểm tra cho demo.

## 4. Clean Code và giới hạn vận hành

| Mã | Vị trí | Việc còn mở |
| --- | --- | --- |
| CC01 | [Transactions](../../apps/api/src/database/transactions.ts#L57) | Tách lỗi dữ liệu trái ràng buộc khỏi lỗi driver để tránh báo nhầm 503. Thử riêng trường hợp giỏ thiếu SKU và database mất kết nối |
| CC02 | [Cổng giao dịch Orders](../../apps/api/src/application/ordering/ports/unit-of-work.ts#L16) | Thu hẹp kiểu phụ thuộc của `goods` và `cart` về đúng thao tác cần dùng. Kiểm tra thay thế bằng đối tượng giả trong TypeScript |
| CC03 | [PlaceOrder](../../apps/api/src/application/ordering/place-order.ts#L49), [ViewStock](../../apps/api/src/application/stock/view-stock.ts#L23) | Giảm ép kiểu sau khi tra Map hoặc lấy phần tử đầu. Báo rõ dữ liệu thiếu thay vì che mất giả định |
| CAT-Q14 | [Catalog](../../specs/catalog/MODULE.md) | WebSocket chưa có. Khi triển khai, thử sự kiện sau commit, rollback, thứ tự revision, nối lại và đồng bộ dữ liệu |
| IDN-Q18 | [Identity](../../specs/identity/MODULE.md) | Trước khi mở đăng nhập qua reverse proxy, chốt cách lấy IP từ proxy tin cậy để khách không dùng chung hạn mức |
| INV-Q7 | [Inventory](../../specs/inventory/MODULE.md) | Chưa có API đối soát lịch sử. Không tự gửi lại lệnh điều chỉnh khi mất phản hồi |
| ORD-Q7 | [Orders](../../specs/orders/MODULE.md) | Bản học giữ hàng đến khi xử lý hoặc hủy. Chốt lại giới hạn giữ hàng trước khi nhận đơn thật |

## 5. Bằng chứng và phạm vi kiểm tra

- Lần review tại `2bd7bb0` chạy `npm run check` với PostgreSQL 17, đạt 259/259 test. Kiểm tra tĩnh OpenAPI đạt 32 operation. Sáu ca A1–A6 chạy riêng ngoài CI, chưa được thêm vào bộ test chính thức.
- Lần kiểm tra nối web đã build lại API và chạy riêng 11/11 test đạt, bỏ qua 0, gồm [danh mục](../../apps/api/test/integration/catalog-taxonomy.test.mjs) và [xem sản phẩm](../../apps/api/test/integration/catalog-public-read.test.mjs). Dữ liệu nằm trong PostgreSQL tạm đã dọn sau khi chạy.
- Có thể chạy lại từ gốc repo sau khi đặt `NT_TEST_DATABASE_URL` trỏ đến database thử riêng. Không dùng database có dữ liệu thật. Nếu thiếu biến này, phần tích hợp PostgreSQL bị bỏ qua.

```powershell
npm run build --workspace=@nt/api
node --test apps/api/test/integration/catalog-taxonomy.test.mjs apps/api/test/integration/catalog-public-read.test.mjs
```

Chưa xác minh dữ liệu của cửa hàng, ảnh trên máy chủ, giao diện trình duyệt hoặc môi trường công khai. Các đề xuất trong file này chưa thay đổi đặc tả đã duyệt.
