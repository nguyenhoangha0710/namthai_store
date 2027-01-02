import { createBrowserRouter, Navigate } from 'react-router';
import { RequireRole } from '../features/auth/guards.tsx';
import { AdminLayout } from './admin-layout.tsx';
import { AdminProductPage } from '../pages/admin/product-page.tsx';
import { AdminProductsPage } from '../pages/admin/products-page.tsx';
import { AdminReportPage } from '../pages/admin/report-page.tsx';
import { AdminStockPage } from '../pages/admin/stock-page.tsx';
import { AdminTicketPage } from '../pages/admin/ticket-page.tsx';
import { AdminTicketsPage } from '../pages/admin/tickets-page.tsx';
import { NewProductPage } from '../pages/admin/new-product-page.tsx';
import { CartPage } from '../pages/cart-page.tsx';
import { CrashPage } from '../pages/crash-page.tsx';
import { HomePage } from '../pages/home-page.tsx';
import { LoginPage } from '../pages/login-page.tsx';
import { MyTicketPage } from '../pages/my-ticket-page.tsx';
import { MyTicketsPage } from '../pages/my-tickets-page.tsx';
import { NotFoundPage } from '../pages/not-found-page.tsx';
import { ProductPage } from '../pages/product-page.tsx';
import { ProductsPage } from '../pages/products-page.tsx';
import { RegisterPage } from '../pages/register-page.tsx';
import { AccountBoundary } from './account-boundary.tsx';
import { ShopLayout } from './shop-layout.tsx';

export const router = createBrowserRouter([
  {
    element: <AccountBoundary />,
    errorElement: <CrashPage />,
    children: [
      {
        element: <ShopLayout />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/san-pham', element: <ProductsPage /> },
          { path: '/san-pham/:productId', element: <ProductPage /> },
          { path: '/dang-nhap', element: <LoginPage /> },
          { path: '/dang-ky', element: <RegisterPage /> },
          {
            element: <RequireRole role="CUSTOMER" />,
            children: [
              { path: '/gio-hang', element: <CartPage /> },
              { path: '/phieu-cua-toi', element: <MyTicketsPage /> },
              { path: '/phieu-cua-toi/:ticketId', element: <MyTicketPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: '/quan-tri',
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/quan-tri/phieu" replace /> },
          { path: 'phieu', element: <AdminTicketsPage /> },
          { path: 'phieu/:ticketId', element: <AdminTicketPage /> },
          { path: 'san-pham', element: <AdminProductsPage /> },
          { path: 'san-pham/moi', element: <NewProductPage /> },
          { path: 'san-pham/:productId', element: <AdminProductPage /> },
          { path: 'ton-kho', element: <AdminStockPage /> },
          { path: 'bao-cao', element: <AdminReportPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
