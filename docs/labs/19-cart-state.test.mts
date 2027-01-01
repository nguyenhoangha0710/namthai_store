// Bài 19. Chạy từ NT Store bằng node --test docs/labs/19-cart-state.test.mts
// Chỉ minh họa state và dữ liệu gửi đi. Không có HTTP, React hay cơ sở dữ liệu.
import test from 'node:test';
import assert from 'node:assert/strict';

type Line = Readonly<{skuId: number; quantity: number; priceVnd: number}>;
type Quote = Readonly<{priceVnd: number; available: number; sellable: boolean; revision: number}>;
type Choice = Readonly<{skuId: number; quantity: number; expectedPrice: number}>;
type Attempt = Readonly<{accountId: number; key: string; items: readonly Choice[]}>;
type Model = Readonly<{
  accountId: number;
  quotes: ReadonlyMap<number, Quote>;
  choices: readonly Choice[];
  pending?: Attempt;
}>;

const cart: Line[] = [
  {skuId: 41, quantity: 2, priceVnd: 500000},
  {skuId: 70, quantity: 1, priceVnd: 20000},
  {skuId: 42, quantity: 1, priceVnd: 500000},
];

function start(accountId: number): Model {
  const quotes = new Map<number, Quote>();
  for (const row of cart) {
    quotes.set(row.skuId, {
      priceVnd: row.priceVnd, available: row.skuId === 42 ? 1 : 5, sellable: true, revision: 1,
    });
  }
  return {accountId, quotes, choices: []};
}

// Chọn lượng đang thấy trên thiết bị. Chưa tạo phiếu hoặc gọi API.
// expectedPrice là mốc giá đã xem để phát hiện thay đổi trước khi xác nhận.
function toggle(s: Model, row: Line): Model {
  if (s.pending) return s;
  const rest = s.choices.filter(it => it.skuId !== row.skuId);
  if (rest.length !== s.choices.length) return {...s, choices: rest};
  const quote = s.quotes.get(row.skuId);
  if (!quote) throw new Error('MISSING_QUOTE');
  const choice = {skuId: row.skuId, quantity: row.quantity, expectedPrice: quote.priceVnd};
  return {...s, choices: [...s.choices, choice]};
}

// Ví dụ chỉ mô phỏng một kết nối. Lúc reconnect cần bỏ sự kiện của luồng cũ.
function update(s: Model, skuId: number, next: Quote): Model {
  const last = s.quotes.get(skuId);
  if (last && last.revision >= next.revision) return s;
  return {...s, quotes: new Map(s.quotes).set(skuId, next)};
}

function summary(s: Model) {
  let totalVnd = 0;
  const changed: number[] = [];
  const blocked: number[] = [];
  for (const item of s.choices) {
    const q = s.quotes.get(item.skuId);
    if (!q) throw new Error('MISSING_QUOTE');
    totalVnd += q.priceVnd * item.quantity;
    if (q.priceVnd !== item.expectedPrice) changed.push(item.skuId);
    if (!q.sellable || q.available < item.quantity) blocked.push(item.skuId);
  }
  return {totalVnd, changed, blocked};
}

// Giao diện phải gửi đúng báo giá được hiển thị khi khách bấm đồng ý.
// Nếu tín hiệu mới hơn đã đến, phát hiện lại chênh lệch thay vì chấp nhận thay.
function acknowledge(s: Model, seen: ReadonlyMap<number, Quote>): Model {
  if (s.pending) return s;
  return {...s, choices: s.choices.map(i => ({...i, expectedPrice: seen.get(i.skuId)!.priceVnd}))};
}

function begin(s: Model, key: string): Model {
  if (s.pending) return s;
  if (!s.choices.length) throw new Error('EMPTY');
  const {changed, blocked} = summary(s);
  if (blocked.length) throw new Error('UNAVAILABLE');
  if (changed.length) throw new Error('PRICE_CHANGED');
  const items = s.choices.map(item => ({...item}));
  return {...s, pending: {accountId: s.accountId, key, items}};
}

// Lần gửi đầu và retry đều đọc snapshot. Không đưa accountId vào body.
function request(s: Model) {
  const p = s.pending;
  if (!p || s.accountId !== p.accountId) throw new Error('NO_OWN_ATTEMPT');
  return {
    headers: {'Idempotency-Key': p.key},
    body: {purchaseSource: 'CART', items: p.items},
  };
}

const selected = () => toggle(toggle(start(1), cart[0]), cart[1]);
const newPrice = {priceVnd: 550000, available: 5, sellable: true, revision: 2};

test('Chỉ tính dòng đã chọn, bỏ chọn không sửa giỏ gốc', () => {
  const s = selected();
  assert.equal(summary(s).totalVnd, 1020000);
  assert.equal(summary(toggle(s, cart[0])).totalVnd, 20000);
  assert.equal(cart.length, 3);
  assert.throws(() => begin(start(1), 'M1'), /EMPTY/);
});

test('G42 không chọn vừa hết, vẫn được đặt G41 và K', () => {
  const s = update(selected(), 42, {...newPrice, available: 0});
  assert.deepEqual(request(begin(s, 'M1')).body.items.map(i => i.skuId), [41, 70]);
});

test('Đổi giá làm đổi tổng nhưng cần khách xác nhận lại', () => {
  const s = update(selected(), 41, newPrice);
  assert.equal(summary(s).totalVnd, 1120000);
  assert.throws(() => begin(s, 'M1'), /PRICE_CHANGED/);
  const approved = acknowledge(s, s.quotes);
  assert.equal(request(begin(approved, 'M2')).body.items[0].expectedPrice, 550000);
});

test('Khách đồng ý 550.000 khi máy vừa nhận 560.000, vẫn phải hỏi lại', () => {
  const shown = update(selected(), 41, newPrice);
  const later = update(shown, 41, {...newPrice, priceVnd: 560000, revision: 3});
  assert.throws(() => begin(acknowledge(later, shown.quotes), 'M2'), /PRICE_CHANGED/);
});

test('Không nhận revision cũ hoặc trùng, không tự giảm số lượng', () => {
  const s = update(selected(), 41, {...newPrice, available: 1});
  assert.equal(update(s, 41, newPrice), s);
  assert.equal(update(s, 41, {...newPrice, revision: 1}), s);
  assert.equal(s.choices[0].quantity, 2);
  assert.throws(() => begin(s, 'M1'), /UNAVAILABLE/);
});

test('Giỏ tải lại từ thiết bị khác không thay lượng đã chọn trên máy này', () => {
  const row = {...cart[0], quantity: 1};
  const s = toggle(start(1), row);
  row.quantity = 3;
  assert.equal(request(begin(s, 'M1')).body.items[0].quantity, 1);
});

test('Mất phản hồi, dù giá đổi và kho hết vẫn retry đúng M1', () => {
  const sent = begin(selected(), 'M1');
  const after = update(sent, 41, {...newPrice, available: 0});
  const retried = request(begin(after, 'M2'));
  assert.deepEqual(retried, request(sent));
  assert.equal(retried.headers['Idempotency-Key'], 'M1');
  assert.equal(retried.body.items[0].expectedPrice, 500000);
});

test('Đổi tài khoản xóa lựa chọn, không được retry yêu cầu của A dưới tài khoản B', () => {
  const a = begin(selected(), 'M1');
  const b = start(2);
  assert.equal(b.choices.length, 0);
  assert.throws(() => request(b), /NO_OWN_ATTEMPT/);
  assert.throws(() => request({...a, accountId: 2}), /NO_OWN_ATTEMPT/);
});
