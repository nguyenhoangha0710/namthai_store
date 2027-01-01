# CAT-01 · Danh mục và môn

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `catalog-taxonomy`. UC-01, FR-01, FR-02, DR-CAT-API-01.01, AT-01.

## Phạm vi và phụ thuộc

Trả danh mục và môn để web dựng bộ lọc và để admin chọn khi tạo mẫu. Không cần đăng nhập. Không có thao tác tạo, sửa, xóa. Cần CAT-Q1 ở [MODULE](MODULE.md).

Migration của tính năng này tạo toàn bộ bảng Catalog và nạp dữ liệu ban đầu.

| Nhóm | Loại con |
| --- | --- |
| Giày | Giày đá bóng, Giày cầu lông, Giày bóng chuyền, Giày chạy bộ, Giày gym |
| Đồ thể thao | Đồ đá bóng, Đồ cầu lông, Đồ bóng chuyền, Đồ bộ, Áo khoác, Áo giữ nhiệt |
| Phụ kiện | Balo, Tất, Băng keo, Bóng, Chai xịt khử mùi |

Môn: Đá bóng, Cầu lông, Bóng chuyền, Chạy bộ, Gym.

## Luồng và công việc

1. `GET /catalog/filters` đọc hai bảng, trả `categories` và `sports` theo ID tăng dần. Danh mục gốc có `parentId` null. Trả mọi danh mục kể cả khi chưa có hàng.
2. Database chặn danh mục tự làm cha và tên môn trùng. Dữ liệu chỉ đổi qua migration, nên chưa viết kiểm tra chu trình nhiều cấp.
3. Lỗi lưu trữ trả 503.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| PostgreSQL | Chạy migration từ database trống và từ bản Identity hiện tại | Đủ bảng, đủ dữ liệu ban đầu, tài khoản cũ còn nguyên |
| PostgreSQL | Chạy lùi rồi chạy lại migration | Không lỗi, không nhân đôi dữ liệu |
| HTTP · AT-01 | Gọi không có token | 200 đúng schema Taxonomy, mọi parentId trỏ tới danh mục có trong danh sách |
| HTTP | Mất kết nối database | 503 |

Lệnh: `npm run test:feature --workspace=@nt/api -- catalog-taxonomy`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
