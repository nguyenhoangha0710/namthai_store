# [Tên module] · Module Specification

**Mã** [Mã module] · **Phiên bản** [v0.1] · **Trạng thái** [Nháp / Đang review / Đã duyệt]

**Nguồn** [Phiên bản SRS, DR, hợp đồng] · **Người duyệt** [Tên hoặc vai trò, ngày nếu đã duyệt]

> Khi dùng mẫu, thay các phần trong ngoặc vuông và bỏ hướng dẫn này. Chọn mức chi tiết đủ để xác định ranh giới, ai dùng kết quả và cách nghiệm thu. Ghi “không áp dụng” kèm lý do cho phần dễ gây hiểu lầm. Liên kết đến nguồn chi tiết, tránh duy trì hai bản hợp đồng.

## 1. Mục tiêu và phạm vi

[Viết một câu mô tả ai cần kết quả gì và vì sao. Cho một tình huống đạt mục tiêu.]

| Trong phạm vi | Thuộc nơi khác hoặc để sau | Chủ trách nhiệm / căn cứ |
| --- | --- | --- |
| [Trách nhiệm và điểm kết thúc] | [Hành vi dễ bị làm nhầm] | [Module hoặc nguồn] |

## 2. Đầu vào và căn cứ

| Nguồn và trạng thái | Mã hoặc liên kết | Quyết định ảnh hưởng tới module |
| --- | --- | --- |
| [SRS đã duyệt] | [UC, FR, BR, NFR] | [Hành vi và giới hạn] |
| [Thiết kế] | [ADR, DR, sơ đồ, OpenAPI và phiên bản] | [Quy tắc kiến trúc hoặc phần còn review] |
| [Nghiệm thu] | [AT] | [Dữ liệu thử và kết quả quan sát được] |

## 3. Tính năng và trách nhiệm

| Tính năng | Ai kích hoạt và đầu vào lúc chạy | Kết quả, điều kiện từ chối và tác động | DR / AT |
| --- | --- | --- | --- |
| [Tên ổn định] | [Actor, sự kiện, dữ liệu, quyền] | [Thành công, lỗi, điều phải giữ nguyên] | [Mã nguồn] |

[Chỉ dẫn tới Feature Spec khi có. Ghi rõ đâu là đề xuất. Chia task và thứ tự triển khai trong tài liệu riêng khi cần.]

## 4. Giao tiếp và phụ thuộc

| Bên gọi → bên cung cấp | Cổng hoặc operationId | Dữ liệu qua ranh giới | Cách xử lý khi thất bại |
| --- | --- | --- | --- |
| [Web / module / tác vụ khởi tạo → module] | [HTTP, gọi nội bộ, sự kiện] | [Dữ liệu được nhận và trả, phạm vi quyền] | [Từ chối, thử lại, đối soát] |

[Phân biệt chiều phụ thuộc mã nguồn với chiều trả kết quả. Nêu điều phối liên module, dữ liệu cấm chia sẻ và các phụ thuộc kỹ thuật. Liên kết OpenAPI cho schema và mã lỗi.]

## 5. Dữ liệu và tính nhất quán

| Dữ liệu sở hữu | Một bản ghi đại diện cho gì? | Ràng buộc và vòng đời |
| --- | --- | --- |
| [Thực thể / bảng logic] | [Đơn vị dữ liệu, định danh] | [Duy nhất, tham chiếu, khi tạo và kết thúc] |

[Liệt kê dữ liệu chỉ đọc qua hợp đồng của module khác. Với module chỉ đọc, chỉ ra nguồn dữ liệu và thời điểm tính kết quả. Với lệnh ghi, nêu phạm vi transaction, kết quả khi rollback, gửi trùng, cạnh tranh và tác động sau commit.]

## 6. Luồng quan trọng và yêu cầu chất lượng

[Chọn luồng dễ sai nhất. Viết thứ tự kiểm tra, nhánh lỗi và trạng thái cuối. Thêm sơ đồ nếu giúp hiểu thứ tự. Gắn NFR với điều kiện đo, ngưỡng đã duyệt hoặc tính chất cần giữ. Nêu dữ liệu nhạy cảm, cách kiểm soát truy cập và việc không được làm.]

## 7. Sản phẩm bàn giao và nghiệm thu

| Mã | Sản phẩm | Bằng chứng cần có | Tiêu chí đạt và nguồn |
| --- | --- | --- | --- |
| [Mã module-D1] | [Thiết kế, migration, API, giao diện, kiểm thử hoặc hướng dẫn] | [Diff, ví dụ, kết quả chạy, ảnh, báo cáo] | [Điều kiện đo được, AT / kiểm tra bổ sung] |

[Phân biệt tài liệu đã có với sản phẩm còn phải xây. Ghi rõ giới hạn kiểm tra tĩnh, kiểm thử tích hợp và phần cần nghiệm thu liên module.]

## 8. Quyết định và câu hỏi còn mở

| Mã và trạng thái | Vấn đề / quyết định | Phạm vi bị ảnh hưởng | Ai chốt và nơi cần cập nhật |
| --- | --- | --- | --- |
| [Q-… / RV-…] | [Một tình huống cụ thể] | [Phần cần chờ, phần có thể tiếp tục] | [Chủ dự án, tài liệu nguồn, hợp đồng, AT] |

**Kết luận review** · [Ghi phiên bản được duyệt, phần được chuyển sang đặc tả tính năng, phần còn chờ và lý do. Chỉ ghi đã nghiệm thu nếu có bằng chứng chạy thực tế.]
