# IDN-05 · Kiểm tra hiệu lực phiên

**Cấp 3 · Có code và unit test Domain · Spec chờ review** · Slug `identity-session`. FR-07, DR-IDN-LG-02.02, NFR-05. Áp dụng các mốc ở [Identity mục 6](MODULE.md).

## Phạm vi

[isSessionActive](../../apps/api/src/modules/identity/domain/session-policy.ts) nhận phiên với role, createdAt, revokedAt và lastActivityAt bắt buộc cho ADMIN, cùng thời điểm now do bên gọi cung cấp. Trả boolean. Không truy cập DB, đọc JWT, cập nhật hoạt động hoặc phát token. Kết quả true chỉ xác nhận điều kiện thời gian và thu hồi.

## Điều kiện và kiểm thử

| Dữ liệu thử độc lập | Kỳ vọng | Tham chiếu |
| --- | --- | --- |
| Một phiên đã thu hồi, phiên thứ hai cùng người còn hạn | false cho phiên thứ nhất, true cho phiên thứ hai | AT-73, phần Domain |
| Khách đăng nhập 01/01 lúc 09:00 UTC. Thử 08/01 ngay trước 09:00 một mili giây và đúng 09:00 | true rồi false | AT-74 |
| Admin hoạt động 09:20, kiểm tra 09:40 rồi ngay trước và đúng 09:50 | true, true, false. Kiểm tra không đổi mốc | AT-75 |
| Admin đăng nhập 09:00, hoạt động 16:55. Thử ngay trước và đúng 17:00 | true rồi false | AT-76 |

## Kiểm chứng

Chạy từ gốc repo `npm run test:feature --workspace=@nt/api -- identity-session` và xem [bốn unit test](../../apps/api/test/unit/identity-session/session-policy.test.mjs). Chạy `npm run check` trước khi bàn giao sửa đổi. Guard, logout và refresh cần integration test riêng để chứng minh ứng dụng thực sự kiểm tra phiên. Hàm thuần không tự hoàn tất AT-73 đến AT-76.
