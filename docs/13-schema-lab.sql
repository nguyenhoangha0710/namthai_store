-- NT Store | Bài 6 | SRS 1.1 | Mô hình thử nghiệm SQLite 3.37+.
-- Dùng một database trống trong bộ nhớ. Không phải migration của ứng dụng.
PRAGMA foreign_keys = ON;
BEGIN;
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY,
  email_key TEXT NOT NULL UNIQUE CHECK(length(trim(email_key))>0),
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('CUSTOMER','ADMIN'))
) STRICT;
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY,
  account_id INTEGER NOT NULL REFERENCES accounts(id),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
) STRICT;

-- Một loại chính, cây do Catalog kiểm tra chu trình nhiều cấp.
CREATE TABLE categories (
  id INTEGER PRIMARY KEY,
  parent_id INTEGER REFERENCES categories(id),
  name TEXT NOT NULL, CHECK(parent_id IS NULL OR parent_id<>id)
) STRICT;
CREATE TABLE sports (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE
) STRICT;
CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK(status IN ('DRAFT','ACTIVE','STOPPED'))
) STRICT;
CREATE TABLE product_sports (
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sport_id INTEGER NOT NULL REFERENCES sports(id),
  PRIMARY KEY(product_id,sport_id)
) STRICT;
CREATE INDEX by_sport ON product_sports(sport_id,product_id);
CREATE TABLE skus (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id),
  color TEXT CHECK(color IS NULL OR length(trim(color))>0),
  size_label TEXT CHECK(size_label IS NULL OR length(trim(size_label))>0),
  price_vnd INTEGER NOT NULL CHECK(price_vnd>=0),
  status TEXT NOT NULL CHECK(status IN ('DRAFT','ACTIVE','STOPPED')),
  UNIQUE(product_id,id)
) STRICT;
-- NULL biểu thị không áp dụng. Không cho hai biến thể cùng tổ hợp kể cả khi thiếu size.
CREATE UNIQUE INDEX one_combination ON skus(product_id,ifnull(color,''),ifnull(size_label,''));
CREATE TABLE product_images (
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku_id INTEGER,
  image_ref TEXT NOT NULL,
  position INTEGER NOT NULL CHECK(position>=1),
  UNIQUE(product_id,position),
  FOREIGN KEY(product_id,sku_id) REFERENCES skus(product_id,id)
) STRICT;
CREATE TABLE sku_codes (
  code TEXT PRIMARY KEY CHECK(length(trim(code))>0),
  sku_id INTEGER REFERENCES skus(id) ON DELETE SET NULL,
  valid_from TEXT NOT NULL,
  valid_to TEXT,
  CHECK(valid_to IS NOT NULL OR sku_id IS NOT NULL),
  CHECK(valid_to IS NULL OR valid_to>=valid_from)
) STRICT;
CREATE UNIQUE INDEX one_current_code ON sku_codes(sku_id) WHERE valid_to IS NULL;
CREATE TRIGGER keep_code BEFORE DELETE ON sku_codes
BEGIN SELECT RAISE(ABORT,'Code history is permanent'); END;
CREATE TRIGGER protect_code BEFORE UPDATE ON sku_codes
WHEN NEW.code<>OLD.code OR NEW.valid_from<>OLD.valid_from
  OR (NEW.sku_id IS NOT OLD.sku_id AND NEW.sku_id IS NOT NULL)
  OR (OLD.valid_to IS NOT NULL AND NEW.valid_to IS NOT OLD.valid_to)
BEGIN SELECT RAISE(ABORT,'Cannot reassign or reopen code'); END;
CREATE TRIGGER prevent_product_delete BEFORE DELETE ON products WHEN OLD.status<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'Only unused drafts'); END;
CREATE TRIGGER prevent_sku_delete BEFORE DELETE ON skus WHEN OLD.status<>'DRAFT'
BEGIN SELECT RAISE(ABORT,'Only unused drafts'); END;

CREATE TABLE carts (
  customer_id INTEGER PRIMARY KEY REFERENCES accounts(id)
) STRICT;
CREATE TABLE cart_items (
  customer_id INTEGER NOT NULL REFERENCES carts(customer_id),
  sku_id INTEGER NOT NULL REFERENCES skus(id),
  qty INTEGER NOT NULL CHECK(qty>0),
  PRIMARY KEY(customer_id,sku_id)
) STRICT;
-- Cả hai nguồn mua đều ghi thẳng vào ticket khi khách xác nhận.
-- Không lưu trạng thái checkbox. Khóa chống trùng dùng chung giữa hai nguồn.
CREATE TABLE tickets (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES accounts(id),
  request_key TEXT NOT NULL CHECK(length(trim(request_key))>0),
  purchase_source TEXT NOT NULL CHECK(purchase_source IN ('CART','BUY_NOW')),
  status TEXT NOT NULL CHECK(status IN ('PENDING','COMPLETED','CANCELLED','REJECTED')),
  created_at TEXT NOT NULL,
  closed_at TEXT,
  UNIQUE(customer_id,request_key),
  CHECK((status='PENDING' AND closed_at IS NULL) OR
        (status<>'PENDING' AND closed_at IS NOT NULL AND closed_at>=created_at))
) STRICT;
CREATE INDEX by_customer_time ON tickets(customer_id,created_at);
CREATE INDEX by_status_time ON tickets(status,closed_at);
CREATE TRIGGER customer_only BEFORE INSERT ON tickets
WHEN NOT EXISTS (SELECT 1 FROM accounts WHERE id=NEW.customer_id AND role='CUSTOMER')
BEGIN SELECT RAISE(ABORT,'Customer account required'); END;
CREATE TRIGGER begin_pending BEFORE INSERT ON tickets WHEN NEW.status<>'PENDING'
BEGIN SELECT RAISE(ABORT,'Ticket must begin pending'); END;
CREATE TRIGGER final_ticket BEFORE UPDATE ON tickets
WHEN OLD.status<>'PENDING' OR NEW.customer_id<>OLD.customer_id
  OR NEW.request_key<>OLD.request_key OR NEW.purchase_source<>OLD.purchase_source
  OR NEW.id<>OLD.id OR NEW.created_at<>OLD.created_at
BEGIN SELECT RAISE(ABORT,'Invalid ticket change'); END;
CREATE TABLE ticket_items (
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  sku_id INTEGER NOT NULL REFERENCES skus(id),
  qty INTEGER NOT NULL CHECK(qty>0),
  unit_price_vnd INTEGER NOT NULL CHECK(unit_price_vnd>=0),
  name_at_sale TEXT NOT NULL, code_at_sale TEXT NOT NULL,
  color_at_sale TEXT, size_at_sale TEXT,
  PRIMARY KEY(ticket_id,sku_id)
) STRICT;
CREATE TRIGGER single_direct_sku BEFORE INSERT ON ticket_items
WHEN EXISTS (SELECT 1 FROM tickets WHERE id=NEW.ticket_id AND purchase_source='BUY_NOW')
 AND EXISTS (SELECT 1 FROM ticket_items WHERE ticket_id=NEW.ticket_id)
BEGIN SELECT RAISE(ABORT,'BUY_NOW accepts one SKU'); END;
CREATE TRIGGER freeze_line BEFORE UPDATE ON ticket_items
BEGIN SELECT RAISE(ABORT,'Immutable snapshot'); END;
CREATE TRIGGER preserve_line BEFORE DELETE ON ticket_items
BEGIN SELECT RAISE(ABORT,'Immutable snapshot'); END;
CREATE TABLE ticket_events (
  id INTEGER PRIMARY KEY,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id),
  actor_id INTEGER NOT NULL REFERENCES accounts(id),
  kind TEXT NOT NULL CHECK(kind IN ('CREATED','COMPLETED','CANCELLED','REJECTED')),
  occurred_at TEXT NOT NULL, reason TEXT,
  CHECK(kind<>'REJECTED' OR length(trim(coalesce(reason,'')))>0),
  UNIQUE(ticket_id,kind)
) STRICT;
CREATE UNIQUE INDEX one_terminal_event ON ticket_events(ticket_id) WHERE kind<>'CREATED';

CREATE TABLE inventory (
  sku_id INTEGER PRIMARY KEY REFERENCES skus(id),
  on_hand INTEGER NOT NULL DEFAULT 0,
  reserved INTEGER NOT NULL DEFAULT 0,
  CHECK(reserved>=0 AND on_hand>=reserved)
) STRICT;
CREATE TRIGGER initial_stock BEFORE INSERT ON inventory
WHEN NEW.on_hand<>0 OR NEW.reserved<>0
BEGIN SELECT RAISE(ABORT,'New SKU begins at zero'); END;
CREATE TABLE stock_events (
  id INTEGER PRIMARY KEY,
  sku_id INTEGER NOT NULL REFERENCES inventory(sku_id),
  ticket_id INTEGER,
  actor_id INTEGER NOT NULL REFERENCES accounts(id),
  kind TEXT NOT NULL CHECK(kind IN ('ADJUST','RESERVE','RELEASE','FULFILL')),
  delta_hand INTEGER NOT NULL,
  delta_held INTEGER NOT NULL,
  occurred_at TEXT NOT NULL, reason TEXT,
  FOREIGN KEY(ticket_id,sku_id) REFERENCES ticket_items(ticket_id,sku_id),
  CHECK((kind='ADJUST' AND ticket_id IS NULL AND delta_held=0
         AND length(trim(coalesce(reason,'')))>0)
     OR (kind='RESERVE' AND ticket_id IS NOT NULL AND delta_hand=0 AND delta_held>0)
     OR (kind='RELEASE' AND ticket_id IS NOT NULL AND delta_hand=0 AND delta_held<0)
     OR (kind='FULFILL' AND ticket_id IS NOT NULL AND delta_hand=delta_held AND delta_held<0)),
  UNIQUE(ticket_id,sku_id,kind)
) STRICT;
CREATE UNIQUE INDEX one_exit_per_line ON stock_events(ticket_id,sku_id)
  WHERE kind IN ('RELEASE','FULFILL');
CREATE INDEX by_variant_time ON stock_events(sku_id,occurred_at);
COMMIT;
