"""Bài 8. Đọc schema NT Store và so sánh truy vấn trên SQLite trong bộ nhớ."""
from pathlib import Path
import sqlite3
from statistics import median
from time import perf_counter_ns

db = sqlite3.connect(":memory:")
db.executescript(Path(__file__).with_name("13-schema-lab.sql").read_text(encoding="utf-8-sig"))
db.executescript("""
WITH RECURSIVE n(x) AS (
  VALUES(1000) UNION ALL SELECT x+1 FROM n WHERE x<1999
)
INSERT INTO accounts
SELECT x, x || '@example.test', 'demo', 'CUSTOMER' FROM n;

WITH RECURSIVE n(x) AS (
  VALUES(0) UNION ALL SELECT x+1 FROM n WHERE x<99999
)
INSERT INTO tickets(id, customer_id, request_key, purchase_source, status, created_at)
SELECT x+1, 1000+x%1000, 'M'||x, 'BUY_NOW', 'PENDING',
       strftime('%Y-%m-%dT%H:%M:%SZ', '2026-01-01', '+'||x||' seconds')
FROM n;
ANALYZE;
""")

# Các đoạn SQL bên dưới là hằng số của bài thử. Chỉ truyền mã khách qua tham số.
def compare(label, source, columns="*", order="created_at DESC"):
    sql = f"SELECT {columns} FROM tickets {source} WHERE customer_id=? ORDER BY {order} LIMIT 10"
    args = (1024,)
    plan = db.execute("EXPLAIN QUERY PLAN " + sql, args).fetchall()
    print(label, " / ".join(row[3] for row in plan))
    rows = db.execute(sql, args).fetchall()  # Làm nóng
    samples = []
    for _ in range(21):
        start = perf_counter_ns()
        result = db.execute(sql, args).fetchall()
        samples.append((perf_counter_ns() - start) / 1e6)
        assert result == rows
    print("  median (ms)", round(median(samples), 4), "IDs", [r[0] for r in rows])
    return rows

print("SQLite", sqlite3.sqlite_version)
c = compare("C", "")  # Giữ nguyên schema để SQLite tự chọn
assert compare("C + id", "", "*", "created_at DESC, id DESC") == c
small = compare("Covering", "", "id, created_at", "created_at DESC, id DESC")
assert small == [(r[0], r[5]) for r in c]
a = compare("A", "NOT INDEXED")
db.execute("CREATE INDEX lab_customer ON tickets(customer_id)")
b = compare("B", "INDEXED BY lab_customer")
assert a == b == c and [r[0] for r in c] == list(range(99025, 89025, -1000))
# Thêm một ticket cùng thời điểm với ticket mới nhất.
db.execute("""INSERT INTO tickets (customer_id, request_key, purchase_source, status, created_at)
              SELECT customer_id, 'TIE', purchase_source, status, created_at
              FROM tickets WHERE id=99025""")
pair = db.execute("""SELECT id FROM tickets WHERE customer_id=1024
                     ORDER BY created_at DESC, id DESC LIMIT 2""").fetchall()
assert pair == [(100001,), (99025,)]
print("Tie", pair)
db.close()