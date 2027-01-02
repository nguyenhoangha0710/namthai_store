# CAT-03 · Quản lý SKU

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `catalog-admin-sku`. UC-06, FR-16, FR-17, FR-35, FR-36, BR-019, BR-026, BR-027, DR-CAT-LG-02.01, DR-CAT-DB-02.01, DR-CAT-LG-02.03, AT-18, AT-50, AT-51, AT-52.

## Phạm vi và phụ thuộc

Admin thêm SKU cho mẫu, đổi mã, màu, size, giá và trạng thái. Nhập hàng thuộc UC-07. Cần [CAT-02](CAT-02-admin-product.md). Áp dụng CAT-Q3, Q5, Q6, Q7, Q9, Q10, Q11, Q14, Q18.

Tạo SKU là ca sử dụng chung ở `apps/api/src/application/`, vì phải ghi cả Catalog và Inventory trong một giao dịch.

## Luồng và công việc

1. `createSku` khóa mẫu, không có thì 404. Ghi SKU, cấp mã, tạo số dư 0 hiện có và 0 giữ. Bất kỳ bước nào lỗi thì hoàn tác hết, mã chưa bị coi là đã dùng. Mặc định DRAFT. Trả 201 với `available` bằng 0. Thêm SKU được ở mọi trạng thái của mẫu.
2. Mã đã có trong lịch sử trả 409 SKU_CODE_TAKEN, dù mã đang dùng hay đã nghỉ, của SKU này hay SKU khác. Trùng màu và size trong mẫu trả 409 VARIANT_EXISTS. Trùng cả hai thì báo mã trước. Dựa vào ràng buộc của database để đúng cả khi hai yêu cầu đến cùng lúc.
3. `updateSku` chỉ đổi trường được gửi. Body rỗng trả 422. Gửi null cho màu hoặc size là bỏ thuộc tính đó.
4. Đổi mã thì đóng mã cũ và cấp mã mới cùng một thời điểm trong một giao dịch. ID, số dư và các liên kết giữ nguyên. Gửi lại đúng mã hiện hành thì không ghi gì.
5. Ngừng bán SKU ACTIVE cuối cùng của mẫu đang ACTIVE thì mẫu cũng chuyển STOPPED trong cùng giao dịch. Chuyển trạng thái sai trả 409 INVALID_CATALOG_STATE.
6. Đổi màu hoặc size của SKU khách đã có thể chọn trả 409 INVALID_CATALOG_STATE theo CAT-Q18. Các trường khác trong cùng yêu cầu cũng không được ghi.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| Domain | Mọi cặp trạng thái SKU, mẫu còn nháp và mẫu từng mở bán | Đúng CAT-Q9, CAT-Q10 |
| PostgreSQL + HTTP · AT-50 | Tạo G41 | 201, hiện có 0, giữ 0, available 0. Phần nhập 5 đôi kiểm ở [INV-02](../inventory/INV-02-adjust-stock.md) |
| PostgreSQL | Ép lỗi khi tạo số dư, rồi tạo lại đúng mã đó | Lần đầu 503 và không còn dòng nào. Lần sau 201 |
| PostgreSQL · AT-51 | Đổi G41 → NT41 → NT41B | Cùng skuId, lịch sử đủ ba mã, số dư không đổi. Phần giỏ và phiếu kiểm khi có Cart, Orders |
| PostgreSQL · AT-52 | Sau chuỗi trên, gán lại G41 cho chính nó, dùng NT41 cho SKU khác, tạo mới `nt41b` | Cả ba 409 SKU_CODE_TAKEN, không đổi dữ liệu |
| PostgreSQL | Hai yêu cầu cùng lúc tạo một mã, và cùng lúc tạo một tổ hợp | Đúng một thành công, bên kia 409 đúng mã lỗi |
| PostgreSQL | Hai SKU cùng thiếu size và cùng màu. “Trắng” và “trắng” | 409 VARIANT_EXISTS |
| PostgreSQL | Mẫu có hai SKU ACTIVE, hai admin cùng lúc ngừng mỗi người một SKU | Cả hai SKU và mẫu đều STOPPED |
| PostgreSQL + HTTP | SKU đang bán đổi 41 thành 42 kèm giá mới, rồi chỉ đổi giá | Lần đầu 409 và giữ nguyên dữ liệu. Lần sau 200 |
| HTTP | Mở lại SKU sau đó | SKU ACTIVE, mẫu vẫn STOPPED |
| HTTP | Giá 0, số lẻ, chữ. Mã có dấu cách ở giữa | 422 kèm tên trường |

Lệnh: `npm run test:feature --workspace=@nt/api -- catalog-admin-sku`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
