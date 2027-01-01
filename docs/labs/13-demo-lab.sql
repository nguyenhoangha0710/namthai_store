-- Chạy ngay sau 13-schema-lab.sql trong cùng database trống dùng cho bài học.
-- Thời gian UTC, dữ liệu giả. Các giá trị demo không phải thông tin đăng nhập.
BEGIN;
INSERT INTO accounts VALUES (1,'a@example.test','demo','CUSTOMER'),(2,'admin@example.test','demo','ADMIN');
INSERT INTO categories VALUES (1,NULL,'Giày'),(2,1,'Giày đá bóng'),(3,NULL,'Phụ kiện');
INSERT INTO sports VALUES (1,'Đá bóng'),(2,'Cầu lông');
INSERT INTO products VALUES (10,2,'Giày sân cỏ A',NULL,'ACTIVE'),(20,3,'Băng keo B',NULL,'ACTIVE');
INSERT INTO product_sports VALUES (10,1),(20,1),(20,2);
INSERT INTO skus VALUES (41,10,'Trắng','41',500000,'ACTIVE'),
 (42,10,'Trắng','42',500000,'ACTIVE'),(70,20,NULL,NULL,20000,'ACTIVE');
INSERT INTO product_images VALUES (1,10,NULL,'anh-chung.webp',1),(2,10,41,'anh-size-41.webp',2);
INSERT INTO sku_codes(code,sku_id,valid_from) VALUES
 ('G41',41,'2026-01-01T00:00:00Z'),('G42',42,'2026-01-01T00:00:00Z'),('K',70,'2026-01-01T00:00:00Z');
INSERT INTO inventory(sku_id) SELECT id FROM skus;
UPDATE inventory SET on_hand=CASE sku_id WHEN 41 THEN 5 WHEN 42 THEN 1 ELSE 8 END;
INSERT INTO stock_events(sku_id,actor_id,kind,delta_hand,delta_held,occurred_at,reason)
 SELECT sku_id,2,'ADJUST',on_hand,0,'2026-01-01T00:01:00Z','Nhập đầu kỳ' FROM inventory;
INSERT INTO carts VALUES (1);
INSERT INTO cart_items VALUES (1,41,2),(1,70,1);
COMMIT;
-- Checkbox không ghi vào DB. A gửi mã M1, nguồn CART và hai dòng đã chọn.
-- Trước khi tạo phiếu, tìm theo (khách từ phiên, request_key). Lần đầu chưa có kết quả.
SELECT id,status,purchase_source FROM tickets WHERE customer_id=1 AND request_key='M1';

-- Dữ liệu mẫu cố định, đã kiểm tra giá và tồn. Đây không phải thuật toán checkout tổng quát.
BEGIN;
UPDATE inventory SET reserved=reserved+2 WHERE sku_id=41 AND on_hand-reserved>=2;
UPDATE inventory SET reserved=reserved+1 WHERE sku_id=70 AND on_hand-reserved>=1;
INSERT INTO tickets VALUES (1,1,'M1','CART','PENDING','2026-01-01T16:59:00Z',NULL);
-- VALUES chỉ mô tả nội dung gửi lên, tồn tại trong câu lệnh này.
WITH requested(sku_id,qty,expected_price) AS (VALUES (41,2,500000),(70,1,20000))
INSERT INTO ticket_items
 SELECT 1,s.id,r.qty,s.price_vnd,p.name,k.code,s.color,s.size_label
 FROM requested r JOIN skus s ON s.id=r.sku_id
 JOIN products p ON p.id=s.product_id JOIN sku_codes k ON k.sku_id=s.id AND k.valid_to IS NULL
 WHERE s.status='ACTIVE' AND p.status='ACTIVE' AND s.price_vnd=r.expected_price;
INSERT INTO ticket_events(ticket_id,actor_id,kind,occurred_at) VALUES (1,1,'CREATED','2026-01-01T16:59:00Z');
INSERT INTO stock_events(sku_id,ticket_id,actor_id,kind,delta_hand,delta_held,occurred_at)
 SELECT sku_id,1,1,'RESERVE',0,qty,'2026-01-01T16:59:00Z' FROM ticket_items WHERE ticket_id=1;
-- Chỉ CART mới tiêu thụ giỏ. Xóa dòng đủ nhỏ trước, rồi trừ phần còn lại.
DELETE FROM cart_items AS c WHERE c.customer_id=1 AND EXISTS (
 SELECT 1 FROM tickets t JOIN ticket_items i ON t.id=i.ticket_id
 WHERE t.id=1 AND t.customer_id=c.customer_id AND t.purchase_source='CART'
 AND i.sku_id=c.sku_id AND i.qty>=c.qty);
UPDATE cart_items AS c SET qty=c.qty-i.qty FROM tickets t JOIN ticket_items i ON i.ticket_id=t.id
 WHERE t.id=1 AND t.purchase_source='CART' AND t.customer_id=c.customer_id AND c.sku_id=i.sku_id;
COMMIT;
SELECT 'PENDING' AS step,sku_id,on_hand,reserved,on_hand-reserved AS available FROM inventory;

-- Sau khi đặt, đổi mã và giá. Dòng phiếu T1 phải giữ G41 và 500000.
BEGIN;
UPDATE sku_codes SET valid_to='2026-01-01T17:00:00Z' WHERE code='G41';
INSERT INTO sku_codes VALUES ('NT41',41,'2026-01-01T17:00:00Z',NULL);
UPDATE skus SET price_vnd=550000 WHERE id=41;
COMMIT;

-- Xác nhận lúc 00:01 ngày 02/01 theo giờ Việt Nam.
BEGIN;
UPDATE tickets SET status='COMPLETED',closed_at='2026-01-01T17:01:00Z'
 WHERE id=1 AND status='PENDING';
INSERT INTO ticket_events(ticket_id,actor_id,kind,occurred_at) VALUES (1,2,'COMPLETED','2026-01-01T17:01:00Z');
UPDATE inventory SET on_hand=on_hand-i.qty,reserved=reserved-i.qty
 FROM ticket_items AS i WHERE i.ticket_id=1 AND inventory.sku_id=i.sku_id;
INSERT INTO stock_events(sku_id,ticket_id,actor_id,kind,delta_hand,delta_held,occurred_at)
 SELECT sku_id,1,2,'FULFILL',-qty,-qty,'2026-01-01T17:01:00Z' FROM ticket_items WHERE ticket_id=1;
COMMIT;

-- A gửi lại M1, tìm theo đúng chủ và lần đặt mà không cần đọc giỏ.
SELECT id,status,purchase_source FROM tickets WHERE customer_id=1 AND request_key='M1';
SELECT code_at_sale,qty,unit_price_vnd,qty*unit_price_vnd AS line_total
 FROM ticket_items WHERE ticket_id=1;
SELECT sku_id,on_hand,reserved,on_hand-reserved AS available FROM inventory;
-- Tình huống độc lập BUY_NOW cho A có cùng G42 trong giỏ và B chưa có giỏ.
-- SAVEPOINT hoàn tác dữ liệu thử để giữ nguyên kết quả M1 cho các bài sau.
SAVEPOINT direct_example;
INSERT INTO accounts VALUES (3,'b@example.test','demo','CUSTOMER');
INSERT INTO cart_items VALUES (1,42,1);
INSERT INTO tickets VALUES (2,1,'M2','BUY_NOW','PENDING','2026-01-02T01:00:00Z',NULL),
                           (3,3,'M1','BUY_NOW','PENDING','2026-01-02T01:00:00Z',NULL);
WITH requests(ticket_id,sku_id) AS (VALUES (2,42),(3,70))
INSERT INTO ticket_items
 SELECT r.ticket_id,s.id,1,s.price_vnd,p.name,k.code,s.color,s.size_label
 FROM requests r JOIN skus s ON r.sku_id=s.id
 JOIN products p ON p.id=s.product_id JOIN sku_codes k ON k.sku_id=s.id AND k.valid_to IS NULL
 WHERE s.status='ACTIVE' AND p.status='ACTIVE';
INSERT INTO ticket_events(ticket_id,actor_id,kind,occurred_at)
 SELECT id,customer_id,'CREATED',created_at FROM tickets WHERE id IN (2,3);
UPDATE inventory SET reserved=reserved+1 WHERE sku_id IN (42,70) AND on_hand-reserved>=1;
INSERT INTO stock_events(sku_id,ticket_id,actor_id,kind,delta_hand,delta_held,occurred_at)
 SELECT i.sku_id,t.id,t.customer_id,'RESERVE',0,i.qty,t.created_at
 FROM tickets t JOIN ticket_items i ON i.ticket_id=t.id WHERE t.id IN (2,3);
-- A giữ nguyên 1 G42 trong giỏ. B không có giỏ. M1 của B khác M1 của A.
SELECT t.customer_id,t.request_key,t.purchase_source,i.sku_id,c.qty AS cart_qty
 FROM tickets t JOIN ticket_items i ON t.id=i.ticket_id
 LEFT JOIN cart_items c ON c.customer_id=t.customer_id AND c.sku_id=i.sku_id
 WHERE t.id IN (2,3) ORDER BY t.id;
ROLLBACK TO direct_example;
RELEASE direct_example;

-- Một ngày Việt Nam, cận đầu gồm, cận cuối loại trừ.
SELECT COUNT(DISTINCT t.id) AS ticket_count,COALESCE(SUM(i.qty),0) AS units,
       COALESCE(SUM(i.qty*i.unit_price_vnd),0) AS revenue_vnd
 FROM tickets t JOIN ticket_items i ON i.ticket_id=t.id
 WHERE t.status='COMPLETED' AND t.closed_at>='2026-01-01T17:00:00Z'
 AND t.closed_at<'2026-01-02T17:00:00Z';
