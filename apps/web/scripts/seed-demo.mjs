// Fills an empty catalog with demo goods through the admin API, so every rule still applies.
// Names, prices, stock and pictures are made up. They are not what the shop sells.
import console from 'node:console';
import process from 'node:process';

/* global fetch */

const API = process.env.NT_API_URL ?? 'http://127.0.0.1:3000/api/v1';
const ORIGIN = process.env.NT_WEB_ORIGIN ?? 'http://localhost:5173';
const { NT_ADMIN_EMAIL: email, NT_ADMIN_PASSWORD: password } = process.env;

const shoe = (name, category, sport, code, price, colors, sizes = [39, 40, 41, 42]) => ({
  ...{ name, category, sports: [sport], code, price, colors, sizes },
  description: 'Hàng mẫu để chạy thử web. Tên, giá và ảnh không phải hàng thật của shop.',
});
const gear = (name, category, sports, code, price, image) => ({
  ...{ name, category, sports, code, price, sizes: [null] },
  colors: [[null, image]],
  description: 'Hàng mẫu để chạy thử web. Tên, giá và ảnh không phải hàng thật của shop.',
});
const CLOTHES = ['M', 'L', 'XL'];

const GOODS = [
  shoe('Giày trắng kẻ tím', 'Giày đá bóng', 'Đá bóng', 'TKT', 520000, [
    ['Trắng tím', 'giay-trang-ke-tim'],
    ['Trắng hồng', 'giay-trang-ke-tim-hong'],
    ['Trắng nâu', 'giay-trang-ke-tim-nau'],
    ['Trắng xanh lá', 'giay-trang-ke-tim-xanh-la'],
  ]),
  shoe('Giày hồng', 'Giày đá bóng', 'Đá bóng', 'GH', 480000, [
    ['Hồng', 'giay-hong'],
    ['Xanh ngọc', 'giay-hong-xanh-ngoc'],
    ['Tím', 'giay-hong-tim'],
  ]),
  shoe('Giày xanh ngọc', 'Giày đá bóng', 'Đá bóng', 'GXN', 560000, [
    ['Xanh ngọc', 'giay-xanh-ngoc'],
    ['Hồng', 'giay-xanh-ngoc-hong'],
    ['Cam', 'giay-xanh-ngoc-cam'],
  ]),
  shoe('Giày đỏ trắng', 'Giày cầu lông', 'Cầu lông', 'GDT', 450000, [
    ['Đỏ trắng', 'giay-do-trang'],
    ['Xanh lá', 'giay-do-trang-xanh-la'],
    ['Xanh dương', 'giay-do-trang-xanh-duong'],
  ]),
  shoe('Giày tím dạ quang', 'Giày cầu lông', 'Cầu lông', 'GTD', 590000, [
    ['Tím', 'giay-tim-da-quang'],
    ['Hồng', 'giay-tim-da-quang-hong'],
    ['Xanh lá', 'giay-tim-da-quang-xanh-la'],
  ]),
  shoe('Giày xanh da trời', 'Giày bóng chuyền', 'Bóng chuyền', 'GXT', 530000, [
    ['Xanh da trời', 'giay-xanh-da-troi'],
    ['Tím', 'giay-xanh-da-troi-tim'],
    ['Hồng', 'giay-xanh-da-troi-hong'],
  ]),
  shoe('Giày xanh dương', 'Giày bóng chuyền', 'Bóng chuyền', 'GXD', 610000, [
    ['Xanh dương', 'giay-xanh-duong'],
    ['Đỏ', 'giay-xanh-duong-do'],
    ['Xanh lá', 'giay-xanh-duong-xanh-la'],
  ]),
  shoe('Giày hồng cam', 'Giày chạy bộ', 'Chạy bộ', 'GHC', 640000, [
    ['Hồng cam', 'giay-hong-cam'],
    ['Xanh ngọc', 'giay-hong-cam-xanh-ngoc'],
    ['Tím', 'giay-hong-cam-tim'],
  ]),
  {
    // The sizes and prices of AT-02: 41 costs 500.000, 42 costs 550.000 and is sold out.
    ...shoe('Giày trắng kẻ xanh', 'Giày đá bóng', 'Đá bóng', 'G', 500000, []),
    colors: [['Trắng', 'giay-trang-ke-xanh', 'giay-trang-ke-xanh-mui', 'giay-trang-ke-xanh-got']],
    sizes: [39, 40, 41, 42, 43],
    skuCode: (size) => `G${size}`,
    priceOf: { 42: 550000, 43: 550000 },
    stockOf: { 42: 0, 39: 1 },
  },
  shoe(
    'Bộ SAOVIET SV01',
    'Đồ đá bóng',
    'Đá bóng',
    'SV01',
    180000,
    [
      ['Đỏ', 'do-saoviet-sv01'],
      ['Xanh lá', 'do-saoviet-sv01-xanh-la'],
      ['Xanh dương', 'do-saoviet-sv01-xanh-duong'],
    ],
    CLOTHES,
  ),
  shoe(
    'Áo RIKI SWAY',
    'Đồ đá bóng',
    'Đá bóng',
    'RIKI',
    160000,
    [
      ['Xanh', 'ao-riki-sway'],
      ['Tím', 'ao-riki-sway-tim'],
      ['Hồng', 'ao-riki-sway-hong'],
    ],
    CLOTHES,
  ),
  shoe(
    'Áo AMAC ACE',
    'Đồ cầu lông',
    'Cầu lông',
    'ACE',
    150000,
    [
      ['Xanh', 'ao-amac-ace'],
      ['Tím', 'ao-amac-ace-tim'],
      ['Đỏ', 'ao-amac-ace-do'],
    ],
    CLOTHES,
  ),
  gear('Bóng đá số 4', 'Bóng', ['Đá bóng'], 'BONG4', 250000, 'bong-da-so-4'),
  gear('Quả cầu lông', 'Phụ kiện', ['Cầu lông'], 'CAU', 190000, 'qua-cau-long'),
  gear('Bó gối', 'Phụ kiện', [], 'BOGOI', 120000, 'bo-goi'),
  gear('Băng keo thể thao', 'Băng keo', [], 'BK', 35000, 'bang-keo'),
  gear('Tất đá bóng', 'Tất', ['Đá bóng'], 'TAT', 45000, 'tat-da-bong'),
  {
    ...gear('Túi đựng giày', 'Phụ kiện', [], 'TUI', 90000, 'tui-dung-giay'),
    draft: true,
  },
];

let accessToken;

async function call(method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Origin: ORIGIN,
      'X-NT-Request': '1',
      ...(body && { 'Content-Type': 'application/json' }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    body: body && JSON.stringify(body),
  });
  const answer = await response.json();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${answer.code}`);
  return answer;
}

const pathOf = (image) => `/images/${image}.jpg`;
const byName = (rows, name) => {
  const found = rows.find((row) => row.name === name);
  if (!found) throw new Error(`Không có "${name}" trong danh mục.`);
  return found;
};

async function addProduct(goods, { categories, sports }) {
  const { productId } = await call('POST', '/admin/products', {
    name: goods.name,
    description: goods.description,
    categoryId: byName(categories, goods.category).categoryId,
    sportIds: goods.sports.map((name) => byName(sports, name).sportId),
  });

  const images = [];
  for (const [colorIndex, [color, ...pictures]] of goods.colors.entries()) {
    let firstSku;
    for (const size of goods.sizes) {
      const parts = [goods.code, goods.colors.length > 1 && colorIndex + 1, size];
      const sku = await call('POST', `/admin/products/${productId}/skus`, {
        code: goods.skuCode?.(size) ?? parts.filter(Boolean).join('-'),
        color,
        size: size === null ? null : String(size),
        priceVnd: goods.priceOf?.[size] ?? goods.price,
        status: goods.draft ? 'DRAFT' : 'ACTIVE',
      });
      firstSku ??= sku.skuId;
      const delta = goods.stockOf?.[size] ?? 10;
      if (delta > 0 && !goods.draft) {
        const reason = 'Nhập hàng mẫu để chạy thử';
        await call('POST', `/admin/inventory/${sku.skuId}/adjustments`, { delta, reason });
      }
    }
    const skuId = goods.colors.length > 1 ? firstSku : null;
    images.push(...pictures.map((picture) => ({ imageRef: pathOf(picture), skuId })));
  }
  await call('PATCH', `/admin/products/${productId}`, {
    images,
    ...(!goods.draft && { status: 'ACTIVE' }),
  });
}

async function seed() {
  if (!email || !password) throw new Error('Đặt NT_ADMIN_EMAIL và NT_ADMIN_PASSWORD trước.');
  ({ accessToken } = await call('POST', '/sessions', { email, password }));
  const { total } = await call('GET', '/admin/products?limit=1');
  if (total > 0) {
    console.log(`Đã có ${total} sản phẩm nên không thêm hàng mẫu.`);
    return;
  }
  const taxonomy = await call('GET', '/catalog/filters');
  for (const goods of GOODS) await addProduct(goods, taxonomy);
  console.log(`Đã thêm ${GOODS.length} sản phẩm mẫu.`);
}

try {
  await seed();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
