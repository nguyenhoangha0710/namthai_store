/** Facts about the shop that the pages show. Nothing here comes from the API. */
export const SHOP = {
  address: 'Đường Giải Phóng, xã Kbang, tỉnh Gia Lai',
  phone: '0379385856',
  zalo: 'https://zalo.me/0379385856',
  facebook: 'https://www.facebook.com/hoang.ha.557157',
  tiktok: 'https://www.tiktok.com/@hoangha7105',
  directions: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    'Đường Giải Phóng, xã Kbang, Gia Lai',
  )}`,
} as const;
