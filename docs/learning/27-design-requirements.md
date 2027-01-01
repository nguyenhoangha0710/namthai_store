# Bài 27 · Viết Design Requirements cho NT Store

**Mục tiêu** · Đọc một yêu cầu trong [SRS 1.1](../requirements/05-srs.md), viết ra trách nhiệm của từng thành phần và chỉ được cách chứng minh thiết kế đúng. Thực hành trên [DR v0.1](../../specs/00-common/design-requirements.md) và [ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md).

## 1. Tại sao cần thêm DR?

Admin đang xem G41 có 5 đôi, giữ 2. Admin muốn xuất thủ công 3 đôi vì chuyển sang trưng bày. Ngay trước lúc lưu, khách đặt thêm 1 đôi thành công. Nếu chỉ kiểm tra trên màn hình, sau khi xuất sẽ còn 2 đôi cho 3 đôi đã hứa với khách. Câu “kiểm tra tồn hợp lệ” bỏ sót **thời điểm kiểm tra**.

**Design Requirement** là một yêu cầu đặt lên thiết kế để hệ thống thực hiện được một yêu cầu nguồn. Với NT Store, DR ghi rõ thành phần chịu trách nhiệm, thời điểm kiểm tra, ràng buộc dữ liệu và kết quả quan sát được. Chi tiết vừa đủ khi hai người viết hai cách triển khai vẫn cho cùng kết quả nghiệp vụ.

| Tài liệu | Câu hỏi | Ví dụ G41 |
| --- | --- | --- |
| SRS · FR-19 | Admin làm được gì? | Nhập hoặc xuất thủ công theo SKU, bắt buộc có lý do |
| Business Rule · BR-017 | Điều gì luôn phải đúng? | Hiện có sau điều chỉnh ≥ đang giữ |
| [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md) | Đã chọn cách bảo vệ dữ liệu nào? | Kiểm tra có điều kiện khi ghi, số dư và lịch sử cùng giao dịch |
| DR-INV-LG-01.01 | Thành phần nào thực thi, lúc nào, nếu vi phạm thì sao? | Inventory xét lượng giữ tại lúc ghi, từ chối xuất nếu thiếu và không ghi biến động |
| [OpenAPI](../api/15-tickets.openapi.yaml) · adjustInventory | Hai phía trao đổi gì? | Gửi delta và reason. Nếu thấp hơn lượng giữ, nhận 409 BELOW_RESERVED |
| Task dự kiến | Developer cần làm phần nào? | Cài đặt phép cập nhật có điều kiện và kiểm thử cạnh tranh trên PostgreSQL |
| Ca kiểm tra bổ sung | Đưa thiết kế vào tình huống nào? | Lượng giữ tăng từ 2 lên 3 trước khi lệnh xuất 3 ghi vào DB. Sau từ chối phải còn 5, giữ 3, khả dụng 2 |

DR là quy ước tài liệu của dự án. Ta học cách WMS nối yêu cầu nguồn → nhóm thiết kế → quy tắc con → bước xử lý. Tài liệu giao module sẽ mô tả đầu vào và sản phẩm bàn giao ở bài 28. Tài liệu task sẽ mô tả cách triển khai và bộ test cụ thể.

## 2. Viết một dòng DR trong năm bước

1. **Tìm căn cứ** trong SRS, ADR, ca nghiệm thu và hợp đồng liên quan. Nếu còn hai kết quả hợp lý cho cùng đầu vào, ghi câu hỏi mở.
2. **Chọn một trách nhiệm**. UI cho biết khách thấy và làm được gì. API mô tả giao tiếp. LG ghi quy tắc xử lý. DB giữ các ràng buộc phải đúng dù nhiều lệnh đến cùng lúc.
3. **Viết điều kiện và hành vi** bằng chủ ngữ cụ thể. Thử mẫu “Khi …, thành phần … phải … dựa trên … tại thời điểm …”.
4. **Viết kết quả có thể kiểm tra**. Khi từ chối, ghi rõ dữ liệu và tác động nào phải giữ nguyên. Nếu có nhiều bước phụ thuộc thứ tự thì đánh số P01, P02 như luồng tạo phiếu ở mục 7.2 của DR.
5. **Nối với bằng chứng**. Chọn AT phù hợp hoặc ghi rõ ca cần bổ sung. Test phải có dữ liệu đầu vào và kết quả đủ để phát hiện lỗi.

### Mẫu có thể sao chép

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-[module]-[loại]-[nhóm].[số] | FR / BR / NFR và ADR nếu có | Khi …, thành phần … phải … Nếu … thì … Giữ nguyên … | AT liên quan và phép thử bổ sung nếu cần |

Ví dụ `DR-INV-LG-01.01` thuộc Inventory, xử lý nghiệp vụ, nhóm 01, yêu cầu con 01. Dùng mã ổn định để liên kết task, review và test. Khi thêm một dòng, cấp mã mới, giữ nguyên mã đã được tham chiếu.

## 3. Cùng phân rã FR-19

Một yêu cầu chức năng thường đi qua nhiều lớp. Đọc mục 5 trong DR và thử kiểm tra riêng từng lớp.

| Điểm cần quyết định | Dòng DR | Cách kiểm tra |
| --- | --- | --- |
| Ai được ghi và nhận dữ liệu gì? | DR-INV-API-01.01 | Thử khách thường, lý do chỉ có dấu cách và delta bằng 0 |
| Dữ liệu nào luôn hợp lệ? | DR-INV-DB-01.01 | Ràng buộc ngăn lượng giữ âm hoặc cao hơn tồn hiện có |
| Khi nào quyết định cho xuất? | DR-INV-LG-01.01 | Tạo lượt giữ mới giữa lúc xem và lúc ghi |
| Lịch sử gặp lỗi thì sao? | DR-INV-LG-01.02 | Cho số dư hợp lệ, ép lỗi ghi ADJUST, đọc lại bằng giao dịch khác |
| Server đã ghi nhưng trình duyệt mất phản hồi? | DR-INV-UI-01.02 | Quan sát trình duyệt không tự gửi lệnh xuất lần hai |

Ví dụ dữ liệu gửi tới `POST /api/v1/admin/inventory/{skuId}/adjustments` theo hợp đồng đang review.

```json
{ "delta": -3, "reason": "Chuyển sang trưng bày" }
```

Mỗi dòng dưới đây bắt đầu độc lập với 5 đôi hiện có. Giả sử đúng quyền và lý do hợp lệ.

| Đang giữ lúc ghi | Lệnh | Kết quả kỳ vọng | Hiện có / giữ / khả dụng sau xử lý |
| ---: | --- | --- | --- |
| 2 | Xuất 3 | 201, ghi một ADJUST | 2 / 2 / 0 |
| 3 | Xuất 3 | 409 BELOW_RESERVED, không ghi ADJUST | 5 / 3 / 2 |
| 2 | Nhập 2 | 201, ghi một ADJUST | 7 / 2 / 5 |
| 2 | Xuất 3, lỗi khi lưu lịch sử | Rollback, không báo thành công hoặc phát số dư mới | 5 / 2 / 3 |

Cả bốn ca giữ nguyên doanh số. Khi admin xác nhận ticket giữ 2 đôi, quy tắc khác được áp dụng. Đó là FULFILL theo DR-ORD-LG-02.02, giảm đồng thời hiện có và đang giữ, phiếu đi vào doanh số. Không xuất tay lần nữa.

## 4. Viết DR cho một hành vi giao diện

Câu “chọn size dễ dùng” chưa cho biết mở trang lần đầu thấy gì. Từ FR-03 và quyết định của chủ shop ở bài 27, viết hai yêu cầu độc lập.

- **DR-CAT-UI-01.02** · Với mẫu nhiều size, chờ khách chọn. Chưa chọn thì chưa cho thêm giỏ hoặc Mua ngay.
- **DR-CAT-UI-01.03** · Chọn G42 đã hết hàng vẫn thấy giá 550.000 ₫ theo AT-02 và bị chặn mua. Quay lại G41 thấy đúng 500.000 ₫ và tình trạng của G41.

Chưa có quyết định về cách hiển thị giá trước khi chọn. Đưa câu hỏi vào Q-03 thay vì tự chọn giá thấp nhất. Các vị trí nút và bố cục vẫn thuộc [wireframe nháp](../../specs/02-catalog/features/20-uc01-feature-spec.md).

## 5. Checklist review trước khi giao task

- [ ] Có nguồn đang hiệu lực và một kết quả quan sát được cho mỗi dòng.
- [ ] Thành phần xử lý đúng ranh giới module. Tên trường và mã lỗi khớp hợp đồng.
- [ ] Đã xét biên bằng, dưới hoặc trên ngưỡng và thử truy cập trực tiếp khi liên quan đến quyền.
- [ ] Với lệnh ghi, phân biệt từ chối trước ghi, rollback trước commit và mất phản hồi sau commit.
- [ ] Tách quyết định đã chốt, đề xuất mở và mục tiêu tham khảo. Không biến ca dự kiến thành kết quả đã chạy.

## 6. Bài tập review

1. Kho có 5, đang giữ 2. Admin xuất 3 có lý do. **A** Từ chối vì hết khả dụng. **B** Cho xuất vì tồn mới bằng lượng giữ. **C** Hủy ticket để xuất.
2. Điện thoại đã gửi lệnh xuất. Server có thể đã commit nhưng phản hồi bị mất. **A** Gửi lại ngay. **B** Báo thành công. **C** Báo chưa rõ kết quả và đối soát trước khi quyết định.
3. Với FR-12, viết một dòng DR cho trường hợp B hủy ticket đã hoàn tất của A. Nêu thứ tự kiểm tra, phản hồi và tác động lên kho. Tự đối chiếu với AT-78 sau khi viết.

Khi review xong, dùng một module để học cách xác định mục tiêu, đầu vào, phạm vi, phụ thuộc và sản phẩm bàn giao ở bài 28.
