# [Mã tính năng] · [Tên]

**Cấp 3 · [Trạng thái]** · Slug [tên dùng cho branch và test] · [UC, FR, BR, DR, AT]. Đặt cạnh MODULE.md cùng thư mục. Tham chiếu quy tắc chung theo mục.

## Phạm vi và phụ thuộc

[Actor, mục tiêu, điểm dừng, cổng phụ thuộc, trạng thái ban đầu, câu hỏi chặn phần nào.]

## Luồng và công việc

1. [Kiểm tra quyền, đầu vào và operationId nếu có.]
2. [Xử lý chính, các nhánh thay thế và lỗi theo thứ tự.]
3. [Nếu có ghi, xác định transaction, điều kiện khi ghi, gửi trùng, rollback và sau commit.]
4. [Kết quả quan sát được. Liệt kê những gì cần sửa hoặc bảo toàn ở từng tầng.]

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| [Unit, tích hợp, HTTP hoặc E2E] | [Dữ liệu và thao tác] | [Trạng thái, phản hồi và tác động bị cấm] |

[Lệnh đã có, test cần bổ sung, cách CI gọi, giới hạn còn lại. Chỉ đánh dấu hoàn tất khi có bằng chứng.]
