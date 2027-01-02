import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { RequireRole } from '../features/auth/guards.tsx';
import { useAccount } from '../features/auth/session-context.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { Logo } from './logo.tsx';
import { ShopLayout } from './shop-layout.tsx';
import { useSignOut } from './use-sign-out.ts';

const PAGES = [
  { to: '/quan-tri/phieu', label: 'Phiếu đặt mua' },
  { to: '/quan-tri/san-pham', label: 'Sản phẩm' },
  { to: '/quan-tri/ton-kho', label: 'Tồn kho' },
  { to: '/quan-tri/bao-cao', label: 'Báo cáo doanh số' },
];

export function AdminLayout() {
  const account = useAccount();
  const { key } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [key]);
  const { signOut, failed } = useSignOut();

  // Everyone else gets the shop around the login redirect or the refusal.
  if (account?.role !== 'ADMIN') return <ShopLayout outlet={<RequireRole role="ADMIN" />} />;

  return (
    <div className={menuOpen ? 'admin admin-menu-open' : 'admin'}>
      <aside className="sidebar">
        <Logo to="/quan-tri/phieu" note="Quản trị" />
        <button
          type="button"
          className="link narrow-only"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? 'Đóng' : 'Menu'}
        </button>
        <nav aria-label="Quản trị">
          {PAGES.map(({ to, label }) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
          <span className="sidebar-gap" />
          <Link to="/">Xem web bán hàng</Link>
          <button type="button" className="link" onClick={() => void signOut()}>
            Đăng xuất
          </button>
        </nav>
      </aside>
      <main className="admin-main" hidden={menuOpen}>
        {failed && (
          <Notice title="Chưa đăng xuất được" tone="bad">
            Kiểm tra mạng rồi bấm Đăng xuất lại. Bạn vẫn đang đăng nhập.
          </Notice>
        )}
        <RequireRole role="ADMIN" />
      </main>
    </div>
  );
}
