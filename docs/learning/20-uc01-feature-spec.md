# Bài 20 · Từ SRS đến đặc tả tính năng UC-01

[Spec khi code CAT-04](../../specs/catalog/CAT-04-search-product.md)

**Bản nháp để review** · Tìm sản phẩm và chọn đúng SKU. Chưa duyệt wireframe, chưa triển khai.  
[Câu chuyện người dùng](../requirements/02-ca-su-dung.md) · [SRS](../requirements/05-srs.md) · [ADR-008](../adr/adr-008-frontend.md) · [Hợp đồng API](../api/15-tickets.openapi.yaml) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

## 1. Cách viết một Feature Spec

Đặt mình vào vai người kiểm thử. Nếu đọc xong mà hai người vẫn có thể đưa ra hai kết luận khác nhau về cùng một màn hình, hãy bổ sung ví dụ có kết quả quan sát được hoặc ghi câu hỏi cần duyệt.

| Tài liệu | Câu hỏi | Áp dụng cho size 42 |
| --- | --- | --- |
| SRS · FR-03 | Hệ thống phải làm gì? | Hiển thị giá và tình trạng theo đúng SKU |
| ADR-008 | Tổ chức frontend thế nào? | Giữ lựa chọn ở trang chi tiết, lấy giá và tồn từ bản đọc theo SKU |
| Feature Spec | Sau thao tác cụ thể, người dùng thấy gì và làm gì được? | Chọn 42 thấy 550.000 ₫ và Hết hàng. Không cho mua SKU này |
| Test case · AT-02 | Dùng dữ liệu và thao tác nào để phát hiện lỗi? | Đổi 41 → 42 → 41 để bắt lỗi còn hiển thị giá hoặc trạng thái cũ |

Viết tiêu chí theo **Given** (điều kiện ban đầu), **When** (hành động hoặc sự kiện), **Then** (kết quả có thể kiểm tra). Tránh câu mơ hồ như “chọn size hoạt động tốt”. Một tiêu chí có thể được kiểm tra bằng nhiều test.

## 2. Phạm vi UC-01

**User story** · Là người đang tìm giày đá bóng, tôi muốn chọn đúng màu và size để xem giá và biết còn hàng trước khi quyết định mua.

- Khách vãng lai, khách đăng nhập và admin đều xem được sản phẩm công khai. Có thể tìm theo tên, lọc theo môn, bỏ lọc, mở chi tiết, xem ảnh, mô tả và chọn biến thể. Phụ kiện chỉ có một SKU không size phải xem được mà không chọn size.
- Kết thúc khi biết SKU đang chọn và tình trạng bán. Tại điểm chuyển tiếp, mời khách vãng lai đăng nhập để mua, khách có quyền mua được đi tiếp khi hàng hợp lệ, admin không mua. Không ghi giỏ, giữ hàng hay tạo ticket trong UC-01.
- FR-01 đến FR-03, FR-40, FR-41 và phần hiển thị của NFR-01 là căn cứ. Những nội dung ghi **đề xuất** còn chờ chủ shop duyệt.

### Dữ liệu của AT-02

| Mẫu | Mã | Màu | Size | Giá | Có thể bán |
| --- | --- | --- | --- | ---: | ---: |
| Giày đá bóng | G41 | Trắng | 41 | 500.000 ₫ | 5 |
| Giày đá bóng | G42 | Trắng | 42 | 550.000 ₫ | 0 |
| Băng keo | K | Không áp dụng | Không áp dụng | 20.000 ₫ | 8 |

Riêng AT-02, đôi G42 cuối đã được giữ. SKU vẫn đang mở bán. Với các ca khác, khôi phục dữ liệu gốc theo AT tương ứng. Mã G41, G42 và K là mã hiển thị. Dùng skuId làm định danh khi chọn và nhận sự kiện vì mã SKU có thể đổi.

## 3. Wireframe chữ · đề xuất để duyệt

Danh sách ở 360 px, khi lọc theo môn. Ví dụ minh họa một thẻ sản phẩm.

```text
Nam Thái Store
[Tìm theo tên…        ] [Tìm]
[Môn · Đá bóng ▾]   [Bỏ lọc]

[Ảnh mẫu giày                 ]
Giày đá bóng
500.000 – 550.000 ₫
[Xem chi tiết]
```

Chi tiết cùng mẫu sau khi chọn size 42.

```text
[← Kết quả tìm kiếm]
[Ảnh giày trắng               ]
Giày đá bóng
Màu   [Trắng]
Size  [41] [42 · đang chọn]
G42   550.000 ₫
Hết hàng · Chọn size khác
[Thêm vào giỏ]   [Mua ngay]
    cả hai đang bị vô hiệu
```

Ở 1280 px, đề xuất đặt bộ lọc bên trái danh sách, ảnh bên trái thông tin khi xem chi tiết. Trên cả hai độ rộng, hiển thị trạng thái bằng chữ, có dấu focus rõ, không cuộn ngang toàn trang. Với K, bỏ hẳn hàng chọn size. Khi quay lại danh sách, giữ URL tìm kiếm trước đó.

**Đã chốt ở [bài 27](../architecture/design-requirements.md)** · Mẫu nhiều size chờ khách chọn, chưa cho thêm giỏ hay Mua ngay trước khi chọn. Size hết hàng vẫn xem được giá, chặn cả hai thao tác mua.

**Đề xuất cần duyệt** · Hiển thị khoảng giá của SKU công khai trước khi chọn. Nếu đổi màu khiến size cũ không tồn tại, bỏ chọn size và yêu cầu chọn lại. Không hiển thị giá của tổ hợp cũ như giá của tổ hợp mới.

## 4. Hợp đồng và trạng thái màn hình

| Tình huống | Dữ liệu hoặc hành vi |
| --- | --- |
| Mở danh sách | GET /api/v1/catalog/filters lấy danh mục và môn. GET /api/v1/products lấy trang kết quả. Ví dụ ?q=giày&sportId=1 khi 1 là mã môn trong dữ liệu thử |
| Đổi điều kiện | Đồng bộ URL và khóa cache, về trang 1. API có q, sportId, categoryId, maxPrice, page, limit. Không gửi size. Không lọc riêng một trang để giả lập tìm toàn danh mục |
| Mở chi tiết | GET /api/v1/products/{productId}. Đọc skus, khớp các thuộc tính có áp dụng. Khi một SKU đã xác định, xét sellable và available. Khi available bằng 0, vẫn hiển thị giá của SKU |
| Đang tải, lỗi, trống | Đề xuất hiển thị đang tải. Nếu 503, giữ bộ lọc và cho thử lại. Nếu 200 với total bằng 0, hiển thị không có kết quả cùng nút bỏ lọc. Nếu chi tiết 404, báo không tìm thấy và cho quay lại |
| Đang xem SKU | sku.subscribe theo skuId đang xem. sku.updated thay giá trị tuyệt đối. Chỉ cập nhật đúng SKU và nhận revision mới trong cùng kết nối. Mất kết nối thì cảnh báo, nối lại phải đăng ký lại và nhận bản hiện hành |
| Ngừng bán | Mẫu ẩn không có trong danh sách, truy cập trực tiếp trả 404. Nếu SKU đang xem nhận sellable=false, chặn mua ngay cả khi available dương và làm mới dữ liệu liên quan |

## 5. Tiêu chí chấp nhận và kế hoạch kiểm thử

| Mã | Given | When | Then | Truy vết |
| --- | --- | --- | --- | --- |
| AC-01 | Khách chưa đăng nhập, có mẫu mở và mẫu ẩn | Lọc môn Đá bóng, mở mẫu đang bán | Chỉ thấy mẫu công khai khớp, xem được chi tiết, không bị buộc đăng nhập | FR-01, AT-01 |
| AC-02 | Mở mẫu nhiều size theo AT-02 | Quan sát lần đầu, chọn 41 → 42 → 41 | Ban đầu chưa chọn size, chặn thêm giỏ và Mua ngay. G41 còn hàng, G42 giá 550.000 ₫, hết hàng, chặn mua rồi G41 giá 500.000 ₫, còn hàng, cho khách có quyền đi tiếp | FR-03, AT-02 |
| AC-03 | K là SKU duy nhất của băng keo | Mở chi tiết sau khi xem giày | Thấy 20.000 ₫, còn hàng, không có yêu cầu chọn size, không còn mã giày | FR-03, AT-02 |
| AC-04 | Có tên khớp, đang có bộ lọc | Tìm tên có thật, đổi sang chuỗi không khớp rồi bỏ lọc | Thấy mẫu khớp, sau đó trạng thái trống và cuối cùng danh sách ban đầu | FR-02, AT-25 |
| AC-05 | Hai màn hình cùng xem G41 giá 500.000 ₫ | Nhận giá 550.000 ₫ rồi một revision cũ | Cả hai giữ giá 550.000 ₫, không cần tải lại, không đổi lựa chọn | FR-40, AT-66, AT-69 |
| AC-06 | Đang xem sản phẩm | Mất kết nối, kho thay đổi rồi nối lại | Có cảnh báo trong lúc mất kết nối. Nhận bản hiện hành, không áp dụng sự kiện của phiên kết nối cũ | FR-41, phần UC-01 của AT-68 |
| AC-07 | Màn hình 360 px rồi 1280 px | Dùng bàn phím tìm, mở chi tiết và chọn size | Thấy focus, đọc được tình trạng, không bị che thao tác chính hay cuộn ngang trang | NFR-01, phần UC-01 của AT-24 |

- **Unit** · Cho hai SKU cùng mẫu, kiểm tra ánh xạ từ thuộc tính sang SKU và điều kiện mua một đơn vị. Thử cả sellable=false khi available dương.
- **Component** · Dùng dữ liệu AT-02, đổi 41 → 42 → 41 và mở K. Kiểm tra nội dung hiển thị lẫn trạng thái nút, không chỉ kiểm tra biến nội bộ.
- **Integration** · Kiểm tra API danh mục với PostgreSQL, gồm mẫu ẩn, SKU hết và kết quả trống. Gửi sự kiện trùng, cũ và sự kiện sau khi kết nối lại qua adapter.
- **E2E** · Chạy trình duyệt qua API thực, tìm → mở → chọn → quay lại, kiểm tra URL và thao tác bàn phím. AT-24 còn phần đặt hàng cần kiểm chứng sau.

## 6. Bài review trước khi giao AI viết code

1. Khách mở mẫu nhiều size và chưa chọn. Hiển thị giá thế nào để tránh hiểu nhầm giá của một SKU cụ thể?
2. Khi đổi màu khiến size cũ không còn tồn tại, giao diện nên hướng dẫn khách chọn lại ra sao?
3. Giả sử G41 đang được chọn, G42 vừa có hàng trở lại. Viết một tiêu chí Given / When / Then để kiểm tra cả lựa chọn hiện tại và dữ liệu vừa thay đổi.

Sau khi duyệt, cập nhật spec và wireframe, ghi rõ câu nào trở thành quyết định rồi chia việc triển khai và kiểm thử. Không mở rộng bộ lọc size nếu chưa thống nhất yêu cầu và cập nhật API. Chưa có kết quả nghiệm thu UI ở bước này.
