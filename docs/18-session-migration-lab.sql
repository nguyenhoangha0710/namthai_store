-- Bài 18 • Chỉ dùng PostgreSQL trong kết nối thử riêng. Chạy cả file một lần.
-- Tất cả bảng đều là TEMP. Toàn bộ bài nằm trong một transaction sẽ rollback.
BEGIN;

SET LOCAL search_path = pg_temp, pg_catalog;

-- V001. Mô hình trước khi đổi cơ chế xác thực, rút gọn cho bài tập.
CREATE TEMP TABLE accounts (
  id bigint PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('CUSTOMER', 'ADMIN'))
);

CREATE TEMP TABLE sessions (
  id bigint PRIMARY KEY,
  account_id bigint NOT NULL REFERENCES accounts(id),
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);

INSERT INTO accounts VALUES (1, 'CUSTOMER'), (2, 'ADMIN');

INSERT INTO sessions VALUES
  (1, 1, '2027-01-01 09:00Z', '2027-01-08 09:00Z', NULL),
  (2, 1, '2027-01-01 09:00Z', '2027-01-08 09:00Z', NULL),
  (3, 2, '2027-01-01 09:00Z', '2027-01-01 17:00Z', NULL);

-- V002. Mở rộng, điền dữ liệu, rồi thêm ràng buộc. Dữ liệu lịch sử ở đây là giả.
SAVEPOINT before_v2;

ALTER TABLE sessions ADD COLUMN sid uuid, ADD COLUMN last_activity_at timestamptz;

UPDATE sessions SET sid = gen_random_uuid(), last_activity_at = created_at;

ALTER TABLE sessions
  ALTER COLUMN sid SET NOT NULL,
  ADD UNIQUE (sid),
  ALTER COLUMN last_activity_at SET NOT NULL,
  ADD CHECK (created_at < expires_at),
  ADD CHECK (last_activity_at >= created_at AND last_activity_at < expires_at);

CREATE TEMP TABLE refresh_tokens (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES sessions(id),
  token_hash bytea NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL,
  consumed_at timestamptz,
  CHECK (consumed_at IS NULL OR consumed_at >= issued_at)
);

CREATE UNIQUE INDEX one_unused_per_session
  ON refresh_tokens(session_id) WHERE consumed_at IS NULL;

-- Dữ liệu bytea tượng trưng cho digest. Không phải token hay mã xác thực thật.
INSERT INTO refresh_tokens(session_id, token_hash, issued_at)
SELECT id, decode('0' || id::text, 'hex'), created_at FROM sessions;

-- Chỉ kiểm tra trạng thái DB sau khi thư viện đã xác minh JWT và khớp sub, sid.
-- Biến t là đồng hồ thử UTC, không nhận từ client.
CREATE FUNCTION pg_temp.usable(who bigint, t timestamptz)
RETURNS boolean LANGUAGE sql AS $$
  SELECT EXISTS (
    SELECT 1 FROM sessions s JOIN accounts a ON a.id = s.account_id
    WHERE s.id = who AND s.revoked_at IS NULL
      AND t >= s.created_at AND t < s.expires_at
      AND (a.role <> 'ADMIN' OR t < s.last_activity_at + interval '30 minutes')
  )
$$;

DO $$
BEGIN
  IF NOT pg_temp.usable(1, '2027-01-08 08:59:59Z') OR pg_temp.usable(1, '2027-01-08 09:00Z') THEN
    RAISE EXCEPTION 'customer absolute deadline';
  END IF;
  IF NOT pg_temp.usable(3, '2027-01-01 09:29:59Z') OR pg_temp.usable(3, '2027-01-01 09:30Z') THEN
    RAISE EXCEPTION 'admin idle deadline';
  END IF;
  -- Trường hợp riêng của admin vừa có tương tác hợp lệ lúc 16:55.
  UPDATE sessions SET last_activity_at = '2027-01-01 16:55Z' WHERE id = 3;
  IF NOT pg_temp.usable(3, '2027-01-01 16:59:59Z') OR pg_temp.usable(3, '2027-01-01 17:00Z') THEN
    RAISE EXCEPTION 'admin absolute deadline';
  END IF;
  UPDATE sessions SET revoked_at = '2027-01-01 09:05Z' WHERE id = 1;
  IF pg_temp.usable(1, '2027-01-01 09:06Z') OR NOT pg_temp.usable(2, '2027-01-01 09:06Z') THEN
    RAISE EXCEPTION 'logout must target only one session';
  END IF;
  BEGIN
    INSERT INTO refresh_tokens(session_id,token_hash,issued_at)
    VALUES (2,decode('04','hex'),'2027-01-01 09:06Z');
    RAISE EXCEPTION 'second unused token accepted';
  EXCEPTION WHEN unique_violation THEN
    IF NOT EXISTS (SELECT FROM refresh_tokens WHERE session_id=2 AND consumed_at IS NULL) THEN
      RAISE EXCEPTION 'missing token';
    END IF;
  END;
  UPDATE refresh_tokens SET consumed_at='2027-01-01 09:07Z'
    WHERE session_id=2 AND token_hash=decode('02','hex') AND consumed_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'rotation failed'; END IF;
  INSERT INTO refresh_tokens(session_id, token_hash, issued_at)
  VALUES (2,decode('04','hex'),'2027-01-01 09:07Z');
  UPDATE refresh_tokens SET consumed_at='2027-01-01 09:08Z'
    WHERE session_id=2 AND token_hash=decode('02','hex') AND consumed_at IS NULL;
  IF FOUND THEN RAISE EXCEPTION 'old token consumed twice'; END IF;
  -- Mô phỏng nhánh phát hiện đúng token đã dùng và thu hồi phiên đó.
  UPDATE sessions SET revoked_at='2027-01-01 09:08Z' WHERE id=2 AND EXISTS (
    SELECT FROM refresh_tokens WHERE session_id=2 AND token_hash=decode('02','hex') AND consumed_at IS NOT NULL
  );
  IF pg_temp.usable(2, '2027-01-01 09:09Z') THEN RAISE EXCEPTION 'replay'; END IF;
END
$$;

SELECT 'PASS V002' AS checks, count(*) AS original_rows FROM sessions;

ROLLBACK TO SAVEPOINT before_v2;

DO $$
BEGIN
  IF to_regclass('pg_temp.refresh_tokens') IS NOT NULL OR
     EXISTS (SELECT FROM pg_attribute WHERE attrelid='pg_temp.sessions'::regclass
             AND attname IN ('sid','last_activity_at') AND NOT attisdropped) OR
     (SELECT count(*) FROM sessions WHERE revoked_at IS NULL) <> 3 THEN
    RAISE EXCEPTION 'rollback did not restore V001';
  END IF;
END
$$;

SELECT 'PASS V001 restored' AS checks;

ROLLBACK;
