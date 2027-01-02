# Catalog · Sản phẩm và SKU

**Cấp 2 · CAT v1.0 · Đã chốt CAT-Q1 đến CAT-Q19** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Backend đã có CAT-01, 02, 03, 05, 06 và 07. Giao diện web CAT-04 nằm ở [Web](../web/MODULE.md).

## 1. Trách nhiệm

Catalog sở hữu danh mục, môn, mẫu, ảnh, SKU, lịch sử mã, giá và trạng thái bán. Không gọi trực tiếp Inventory hay module nghiệp vụ khác. Khi cần số có thể bán hoặc số dư ban đầu, ca sử dụng chung ở `apps/api/src/application/products/` phối hợp hai module trong một giao dịch. Catalog và Inventory chỉ mở ra ngoài qua `catalog.persistence.ts` và `inventory.persistence.ts`. Ticket cũ thuộc Orders, không đổi theo Catalog.

## 2. Căn cứ

UC-01, UC-06 · FR-01, FR-02, FR-03, FR-16, FR-17, FR-22, FR-26, FR-35, FR-36 · BR-001, BR-013, BR-019, BR-026, BR-027, BR-028. Tra [DR mục 4](../../docs/architecture/design-requirements.md), [thiết kế dữ liệu](../../docs/architecture/13-database-design.md), [ADR-002](../../docs/adr/adr-002-module-boundaries.md), [ADR-007](../../docs/adr/adr-007-typeorm.md) và [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId.

## 3. Tính năng và thứ tự làm

Đường dẫn dùng tiền tố `/api/v1`. Làm từ trên xuống vì dòng sau cần dòng trước.

| Tính năng | operationId | Kiểm chứng |
| --- | --- | --- |
| [CAT-01 · Danh mục và môn](CAT-01-taxonomy.md) | getFilters · GET /catalog/filters | Phần bộ lọc của AT-01 |
| [CAT-02 · Quản lý mẫu](CAT-02-admin-product.md) | listAdminProducts, getAdminProduct, createProduct, updateProduct · /admin/products | AT-18, AT-22 |
| [CAT-03 · Quản lý SKU](CAT-03-admin-sku.md) | createSku, updateSku · /admin/products/{productId}/skus, /admin/skus/{skuId} | AT-18, AT-50, AT-51, AT-52 |
| [CAT-05 · Xóa bản nháp](CAT-05-delete-draft.md) | deleteProduct, deleteSku | AT-18, AT-19, AT-53 |
| [CAT-06 · API xem hàng công khai](CAT-06-public-read.md) | listProducts, getProduct · /products | AT-01, AT-02, AT-25 |
| [CAT-07 · Tải ảnh lên](CAT-07-upload-image.md) | uploadImage, getUploadedImage · /admin/images, /images/uploads/{hash} | CAT-Q19 |
| [CAT-04 · Tra cứu và chọn SKU trên web](CAT-04-search-product.md) | Giao diện dùng getFilters, listProducts, getProduct | Làm cùng web React |

## 4. Dữ liệu

| Bảng | Ràng buộc |
| --- | --- |
| categories | Cây theo parent_id, không tự làm cha. Tên bắt buộc |
| sports | Tên duy nhất |
| products | category_id bắt buộc, name, description, status |
| product_sports | Mỗi cặp mẫu và môn một dòng |
| skus | product_id, color, size_label, price_vnd, status. Một tổ hợp màu và size chỉ có một SKU trong mẫu, kể cả khi thiếu màu hoặc size |
| product_images | image_ref, position duy nhất trong mẫu. sku_id nếu có phải thuộc đúng mẫu |
| pictures | Ảnh admin tải lên. Khóa chính là SHA-256 của nội dung, kèm loại ảnh và bytes tối đa 1 MiB. Không có khóa ngoại tới product_images vì mẫu còn dùng được link ngoài |
| sku_codes | Mã là khóa chính trên toàn lịch sử. Mỗi SKU có một mã hiện hành. Không xóa, không mở lại, không gán sang SKU khác |
| inventory (thuộc Inventory) | sku_id, on_hand, reserved, 0 ≤ reserved ≤ on_hand. Xem CAT-Q3 |

## 5. Quy tắc chung

- Lệnh ghi kiểm tra theo thứ tự nguồn gửi (403 CSRF_REJECTED), kiểu nội dung (415), cú pháp JSON (400), phiên (401), vai trò (403 ADMIN_REQUIRED), ID trên đường dẫn (400), trường thừa (400), giá trị trường (422), tồn tại (404), trạng thái và trùng lặp (409). Lệnh đọc bỏ các bước không áp dụng.
- Mọi phản hồi của API quản trị dùng `Cache-Control: no-store`. Lỗi lưu trữ trả 503 và không ghi dở dang.
- Lệnh ghi khóa dòng mẫu trước khi đọc lại trạng thái. Nhờ đó một mẫu đang bán luôn còn ít nhất một SKU đang bán, kể cả khi hai admin thao tác cùng lúc.
- `available` bằng hiện có trừ đang giữ, đọc từ Inventory. `sellable` đúng khi cả mẫu và SKU đều ACTIVE.
- Mẫu hoặc SKU trong phản hồi luôn có SKU xếp theo skuId tăng dần và ảnh theo thứ tự admin gửi.

## 6. Quyết định đã chốt

Chủ dự án duyệt ngày 2027-01-01. Mỗi dòng là chỗ tài liệu từng thiếu hoặc mâu thuẫn.

| Mã | Vấn đề | Quy tắc |
| --- | --- | --- |
| CAT-Q1 | Không có API tạo danh mục và môn, tài liệu chỉ nêu ví dụ ở [yêu cầu mục 3](../../docs/requirements/01-yeu-cau-nghiep-vu.md) | Nạp sẵn bằng migration theo danh sách ở [CAT-01](CAT-01-taxonomy.md). Chưa làm màn hình sửa danh mục. Thêm bớt sau này bằng migration mới |
| CAT-Q2 | API chỉ nhận `imageRef` dạng chữ. Không có chỗ tải ảnh lên, không nêu dạng của chuỗi | `imageRef` là đường dẫn trong web bắt đầu bằng `/images/` hoặc địa chỉ `https://`, tối đa 500 ký tự. Dạng khác trả 422. Ảnh được chép vào thư mục web hoặc tải lên theo CAT-Q19. Tối đa 20 ảnh mỗi mẫu |
| CAT-Q3 | Tạo SKU phải tạo luôn số dư 0, nhưng Inventory chưa có code | Làm trước phần nhỏ của Inventory gồm bảng `inventory`, tạo số dư 0, đọc số có thể bán, xóa số dư của bản nháp. Nhập và xuất kho để ở UC-07. Cho tới lúc đó mọi SKU có `available` bằng 0 |
| CAT-Q4 | “Tìm theo tên” chưa nói về chữ hoa và dấu | Không phân biệt hoa thường và dấu tiếng Việt. `giay da bong` tìm thấy “Giày đá bóng”. Khớp một đoạn liền trong tên. `%` và `_` là ký tự thường. Lưu thêm cột tên đã bỏ dấu, không cần extension PostgreSQL. Áp dụng cho cả danh sách quản trị, vốn chỉ tìm theo tên mẫu |
| CAT-Q5 | Mã SKU chưa có quy tắc viết | Bỏ khoảng trắng hai đầu rồi viết hoa. Gồm A–Z, 0–9, dấu chấm, gạch ngang, gạch dưới, bắt đầu bằng chữ hoặc số, dài 1–50. `g41` và `G41` là một mã |
| CAT-Q6 | Chưa có giới hạn độ dài. Chưa rõ “Trắng” và “trắng” có trùng không | Bỏ khoảng trắng hai đầu. Tên mẫu 1–200 ký tự, mô tả tối đa 5.000, màu và size tối đa 50. Mô tả rỗng lưu thành null. Màu hoặc size rỗng trả 422, không áp dụng thì gửi null. So trùng màu và size không phân biệt hoa thường |
| CAT-Q7 | Hợp đồng cho phép giá 0 và không có giá tối đa | Giá SKU từ 1 đến 1.000.000.000 đồng. Ngoài khoảng trả 422. OpenAPI đã sửa cho SkuInput và SkuPatch |
| CAT-Q8 | UC-06 đòi có mô tả, ảnh, môn trước khi mở bán. Hợp đồng chỉ có lỗi thiếu SKU và cho phép mô tả null, ảnh và môn rỗng | Theo hợp đồng. Mở bán chỉ cần ít nhất một SKU ACTIVE. Phụ kiện như balo có thể không thuộc môn nào |
| CAT-Q9 | Chưa có bảng chuyển trạng thái. Hợp đồng chỉ cấm đưa hàng đã bán về nháp | DRAFT sang ACTIVE, rồi ACTIVE và STOPPED đổi qua lại. DRAFT sang STOPPED trả 409 INVALID_CATALOG_STATE, kể cả khi tạo SKU với STOPPED. Gửi lại trạng thái hiện tại thì giữ nguyên, không lỗi |
| CAT-Q10 | SKU phải ACTIVE trước thì mẫu mới mở được. Lab chặn xóa mọi SKU không còn DRAFT, nên bật nhầm SKU của mẫu nháp là không xóa được nữa | Khi mẫu còn DRAFT thì khách chưa từng thấy, nên SKU của mẫu được về DRAFT và xóa được cả mẫu. Từ lần đầu mẫu ACTIVE, mẫu không bao giờ về DRAFT, và SKU đã rời DRAFT cũng vậy |
| CAT-Q11 | Dừng SKU cuối thì mẫu dừng theo. Chưa nói chiều ngược lại | Mở lại SKU không tự mở lại mẫu. Admin mở mẫu bằng một thao tác riêng |
| CAT-Q12 | Chưa chia rõ 400, 404 và 422 cho tham số và ID | ID trên đường dẫn không phải số nguyên dương trả 400, không tồn tại trả 404. Tham số lọc sai trả 422 kèm tên trường. Tham số lạ bị bỏ qua vì link quảng cáo hay gắn thêm đuôi. Lọc theo ID không tồn tại hoặc trang quá cuối trả danh sách rỗng. Body trỏ tới danh mục, môn hoặc SKU ảnh không hợp lệ trả 422 |
| CAT-Q13 | IDN-Q3 đòi phân biệt admin thao tác với tải nền, hợp đồng chưa có dấu hiệu nào | Mọi lời gọi API quản trị đã qua kiểm tra quyền đều tính là hoạt động. Web gắn `X-NT-Background: 1` cho lần tải nền để không tính. Hạn 8 giờ vẫn giữ. OpenAPI đã có header này |
| CAT-Q14 | Đổi giá phải báo qua WebSocket sau commit, kênh này chưa có | Để WebSocket thành việc riêng sau UC-07. AT-66 và AT-69 chưa đạt trong đợt này. Khách thấy giá mới khi tải lại trang |
| CAT-Q15 | Hai admin sửa cùng một mẫu, hợp đồng không có số phiên bản | Người lưu sau ghi đè, chỉ trên những trường đã gửi. Không báo xung đột |
| CAT-Q16 | Xóa SKU nháp có ảnh gắn riêng, tài liệu chỉ ghi “dọn dữ liệu phụ” | Xóa luôn các ảnh gắn riêng với SKU đó khỏi mẫu. Ảnh chung giữ nguyên |
| CAT-Q17 | Danh sách quản trị chưa lọc được theo danh mục. Chủ dự án yêu cầu thêm ngày 2027-01-01 | `listAdminProducts` nhận `categoryId`, tính cả danh mục con như trang bán hàng. OpenAPI đã thêm tham số này |
| CAT-Q18 | Giỏ và phiếu trỏ tới SKU, nên đổi 41 thành 42 làm khách đặt nhầm size (A1 trong `docs/reviews/storefront-readiness.md`). Chủ dự án duyệt ngày 2027-01-02 | SKU đã rời DRAFT trong mẫu đã từng mở bán thì giữ nguyên màu và size, đổi thì trả 409 INVALID_CATALOG_STATE. Gửi lại đúng màu, size hoặc chỉ khác hoa thường thì được. Cần loại khác thì ngừng SKU cũ và tạo SKU mới |
| CAT-Q19 | Admin phải dán link vì không có chỗ tải ảnh lên. Ổ đĩa Render Free bị xóa mỗi lần deploy. Chủ dự án chọn lưu trong Neon ngày 2027-01-02 | Ảnh tải lên nằm trong bảng `pictures` của database. Nhận JPEG, PNG, WebP tối đa 1 MiB, web thu nhỏ trước khi gửi. Chi tiết ở [CAT-07](CAT-07-upload-image.md) |

Câu hỏi về giá trước khi chọn size và đổi màu làm mất size (DR Q-03) chỉ ảnh hưởng giao diện, để lại cho CAT-04.
