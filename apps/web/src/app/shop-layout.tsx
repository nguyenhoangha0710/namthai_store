import { type ReactNode, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../features/auth/session-context.tsx';
import { useCart } from '../features/cart/queries.ts';
import { childrenOf } from '../features/catalog/product-view.ts';
import { useTaxonomy } from '../features/catalog/queries.ts';
import type { Account, Category } from '../shared/api/schema';
import { SHOP } from '../shared/shop.ts';
import { Notice } from '../shared/ui/notice.tsx';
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
  const roots = childrenOf(taxonomy?.categories ?? [], null);
  const count = cart?.items.length ? ` (${cart.items.length})` : '';
  const overVideo = pathname === '/' && !menuOpen;
  const categoryLinks = <CategoryLinks roots={roots} />;
  const accountLinks = (
    <AccountLinks account={account} count={count} onSignOut={() => void signOut()} />
  );

  return (
    <div className="shop">
      <a className="skip" href="#noi-dung">
        Tới nội dung
      </a>
      <header className={overVideo ? 'header header-over' : 'header'}>
        <BackButton />
        <Logo />
        <nav className="header-nav wide-only" aria-label="Danh mục">
          <Link to="/san-pham">Tất cả</Link>
          {categoryLinks}
        </nav>
        <div className="wide-only">
          <SearchForm />
        </div>
        <div className="header-account wide-only">{accountLinks}</div>
        <div className="header-account narrow-only">
          {account?.role !== 'ADMIN' && <Link to="/gio-hang">Giỏ{count}</Link>}
          <button
            type="button"
            className="link"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? 'Đóng' : 'Menu'}
          </button>
        </div>
      </header>
      {menuOpen && (
        <nav className="menu narrow-only" aria-label="Menu">
          <SearchForm />
          <Link to="/san-pham">Tất cả sản phẩm</Link>
          {categoryLinks}
          {accountLinks}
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
    <button type="button" className="link header-back" onClick={back}>
      <span aria-hidden="true">‹</span> Quay lại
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

type AccountLinksProps = {
  readonly account: Account | undefined;
  readonly count: string;
  readonly onSignOut: () => void;
};

function AccountLinks({ account, count, onSignOut }: AccountLinksProps) {
  const isAdmin = account?.role === 'ADMIN';
  return (
    <>
      {isAdmin && <Link to="/quan-tri/phieu">Trang quản trị</Link>}
      {!isAdmin && <Link to="/gio-hang">Giỏ hàng{count}</Link>}
      {account && !isAdmin && <Link to="/phieu-cua-toi">Phiếu của tôi</Link>}
      {account ? (
        <button type="button" className="link" onClick={onSignOut}>
          Đăng xuất
        </button>
      ) : (
        <Link to="/dang-nhap">Đăng nhập</Link>
      )}
    </>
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
        <p>
          <a href={SHOP.zalo}>Zalo {SHOP.phone}</a>
          <a href={SHOP.facebook}>Facebook</a>
          <a href={SHOP.tiktok}>TikTok</a>
        </p>
      </section>
    </footer>
  );
}
