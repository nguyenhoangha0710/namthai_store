# CAT-07 · Tải ảnh lên

[Module Catalog](MODULE.md) · operationId `uploadImage`, `getUploadedImage` · Quyết định CAT-Q2, CAT-Q19.

## 1. Mục tiêu

Admin chọn ảnh từ máy hoặc điện thoại khi tạo, sửa mẫu. Không cần link và không cần deploy lại. Dán link `https://` vẫn dùng được.

## 2. Luồng

1. Web thu ảnh về cạnh dài tối đa 1.400 px, đổi sang JPEG rồi gửi từng ảnh tới `POST /api/v1/admin/images`. Body là chính file ảnh.
2. Server kiểm tra nguồn gửi, loại nội dung (415), dung lượng (quá 1 MiB trả 400), phiên và vai trò, rồi xét những byte đầu của file. Không phải JPEG, PNG, WebP thì trả 422 với `field` là `image`, dù Content-Type ghi gì.
3. Lưu vào bảng `pictures` với khóa là SHA-256 của nội dung. Gửi lại cùng file thì không thêm dòng.
4. Trả 201 với `imageRef` dạng `/images/uploads/<hash>`. Web đưa vào danh sách ảnh. Ảnh chỉ thuộc mẫu sau khi admin lưu mẫu.
5. Ai cũng xem được `GET /images/uploads/<hash>`. Trình duyệt giữ ảnh một năm vì nội dung ở một địa chỉ không đổi. Không có ảnh thì trả 404 và không được giữ lại.

## 3. Giới hạn đã biết

Ảnh đã gỡ khỏi mẫu hoặc tải lên mà không lưu mẫu vẫn nằm trong database. Chưa có bước dọn.

## 4. Kiểm chứng

| Mức | Tình huống | Kỳ vọng |
| --- | --- | --- |
| Unit | JPEG, PNG, WebP, HTML, SVG, GIF, file rỗng, quá 1 MiB | Chỉ nhận ba loại đầu |
| PostgreSQL | Tải lên, xem lại, gắn vào mẫu, tải lại cùng file | Đúng từng byte, đúng loại, một dòng |
| PostgreSQL | Khách, người chưa đăng nhập, sai Origin | 403, 401, 403. Không ghi |
| HTTP | Gửi JSON hoặc SVG vào đường tải ảnh, gửi ảnh vào đường khác | 415 |
