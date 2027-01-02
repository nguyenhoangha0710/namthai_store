import { type ReactNode, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../features/auth/session-context.tsx';
import { useCart } from '../features/cart/queries.ts';
import { childrenOf } from '../features/catalog/product-view.ts';
import { useTaxonomy } from '../features/catalog/queries.ts';
import type { Account, Category } from '../shared/api/schema';
import { SHOP } from '../shared/shop.ts';
import { Icon, type IconName } from '../shared/ui/icon.tsx';
import { Notice } from '../shared/ui/notice.tsx';
import { useScrolled } from '../shared/ui/use-scrolled.ts';
import { Logo } from './logo.tsx';
import { SearchForm } from './search-form.tsx';
import { useSignOut } from './use-sign-out.ts';

type ShopLayoutProps = {
  /** Replaces the matched page, for visitors who may not open it. */
  readonly outlet?: ReactNode;
};

export function ShopLayout({ outlet = <Outlet /> }: ShopLayoutProps) {
  const { pathname, key } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [key]);

  const account = useAccount();
  const { data: taxonomy } = useTaxonomy();
  const { data: cart } = useCart();
  const { signOut, failed } = useSignOut();
  const scrolled = useScrolled(0.7);
  const roots = childrenOf(taxonomy?.categories ?? [], null);
  const atHome = pathname === '/' && !menuOpen;
  const overVideo = atHome && !scrolled;
  const categoryLinks = <CategoryLinks roots={roots} />;
  const destinations = destinationsFor(account);

  return (
    <div className="shop">
      <a className="skip" href="#noi-dung">
        Tới nội dung
      </a>
      <header
        className={['header', atHome && 'header-home', overVideo && 'header-over']
          .filter(Boolean)
          .join(' ')}
      >
        <BackButton />
        <Logo />
        <nav className="header-nav wide-only" aria-label="Danh mục">
          <Link to="/san-pham">Tất cả</Link>
          {categoryLinks}
        </nav>
        <SearchForm />
        <div className="header-icons">
          {account?.role !== 'ADMIN' && <CartLink count={cart?.items.length ?? 0} />}
          {destinations.map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              className="icon-button wide-only"
              aria-label={label}
              title={label}
            >
              <Icon name={icon} />
            </Link>
          ))}
          {account && (
            <button
              type="button"
              className="icon-button wide-only"
              aria-label="Đăng xuất"
              title="Đăng xuất"
              onClick={() => void signOut()}
            >
              <Icon name="signOut" />
            </button>
          )}
          <button
            type="button"
            className="icon-button narrow-only"
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
          </button>
        </div>
      </header>
      {menuOpen && (
        <nav className="menu narrow-only" aria-label="Menu">
          <Link to="/san-pham">Tất cả sản phẩm</Link>
          {categoryLinks}
          {destinations.map(({ to, label, icon }) => (
            <Link key={to} to={to}>
              <Icon name={icon} /> {label}
            </Link>
          ))}
          {account && (
            <button type="button" className="link" onClick={() => void signOut()}>
              <Icon name="signOut" /> Đăng xuất
            </button>
          )}
        </nav>
      )}
      {failed && (
        <Notice title="Chưa đăng xuất được" tone="bad">
          Kiểm tra mạng rồi bấm Đăng xuất lại. Bạn vẫn đang đăng nhập.
        </Notice>
      )}
      <main id="noi-dung" hidden={menuOpen}>
        {outlet}
      </main>
      <Footer roots={roots} />
    </div>
  );
}

/** Shown by the styles only where the picture of a product takes the place of the logo. */
function BackButton() {
  const { key } = useLocation();
  const navigate = useNavigate();
  // The first page of a visit has nothing of the shop to go back to.
  const back = () => void (key === 'default' ? navigate('/san-pham') : navigate(-1));
  return (
    <button type="button" className="icon-button header-back" aria-label="Quay lại" onClick={back}>
      <Icon name="back" />
    </button>
  );
}

const categoryPath = ({ categoryId }: Category): string => `/san-pham?categoryId=${categoryId}`;

function CategoryLinks({ roots }: { readonly roots: readonly Category[] }) {
  return roots.map((category) => (
    <Link key={category.categoryId} to={categoryPath(category)}>
      {category.name}
    </Link>
  ));
}

type Destination = { readonly to: string; readonly label: string; readonly icon: IconName };

function destinationsFor(account: Account | undefined): readonly Destination[] {
  if (!account) return [{ to: '/dang-nhap', label: 'Đăng nhập', icon: 'user' }];
  return account.role === 'ADMIN'
    ? [{ to: '/quan-tri/phieu', label: 'Trang quản trị', icon: 'admin' }]
    : [{ to: '/phieu-cua-toi', label: 'Phiếu của tôi', icon: 'receipt' }];
}

function CartLink({ count }: { readonly count: number }) {
  const label = count > 0 ? `Giỏ hàng, ${count} loại` : 'Giỏ hàng';
  return (
    <Link to="/gio-hang" className="icon-button" aria-label={label} title="Giỏ hàng">
      <Icon name="cart" />
      {count > 0 && (
        // A new key starts the small jump again whenever the number changes.
        <span key={count} className="badge" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

function Footer({ roots }: { readonly roots: readonly Category[] }) {
  return (
    <footer className="footer">
      <section>
        <h2>NT STORE</h2>
        <p>{SHOP.address}</p>
      </section>
      <section>
        <h2>Danh mục</h2>
        <p>
          <CategoryLinks roots={roots} />
        </p>
      </section>
      <section>
        <h2>Liên hệ</h2>
        <p className="footer-links">
          <a href={SHOP.zalo}>
            <Icon name="chat" /> Zalo {SHOP.phone}
          </a>
          <a href={SHOP.facebook}>
            <Icon name="facebook" /> Facebook
          </a>
          <a href={SHOP.tiktok}>
            <Icon name="tiktok" /> TikTok
          </a>
        </p>
      </section>
    </footer>
  );
}
