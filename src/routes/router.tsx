import { lazy } from 'react';
import { Navigate, createBrowserRouter } from 'react-router-dom';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { InternalLayout } from '@/layouts/InternalLayout';
import ForbiddenPage from './ForbiddenPage';
import {
  RequireCustomerAuth,
  RequireCustomerForcedPasswordChange,
  RequireForcedPasswordChange,
  RequirePermission,
  RequireStaffAuth,
} from './RouteGuards';
import { RouteSuspense } from './RouteSuspense';

// Module 1.2 & 2.1
const StaffLoginPage = lazy(() => import('@/features/auth/StaffLoginPage'));
const ChangePasswordPage = lazy(() => import('@/features/auth/ChangePasswordPage'));
const StaffProfilePage = lazy(() => import('@/features/auth/StaffProfilePage'));
const StaffListPage = lazy(() => import('@/features/staff/StaffListPage'));
const AuditLogListPage = lazy(() => import('@/features/audit-logs/AuditLogListPage'));
const NotFoundPage = lazy(() => import('./NotFoundPage'));

// Module 3.1 – Quản lý danh mục trang phục và số lượng
const CostumesPage = lazy(() => import('@/features/costumes/CostumesPage'));
const CostumeFormPage = lazy(() => import('@/features/costumes/CostumeFormPage'));
const CostumeInventorySetupPage = lazy(
  () => import('@/features/costumes/CostumeInventorySetupPage'),
);

// Module 3.2 – Quản lý chăm sóc trang phục
const ProcessingCostumeListPage = lazy(
  () => import('@/features/care/ProcessingCostumeListPage'),
);

// Module 4.1 – Quản lý đặt thuê trực tuyến (Phía Khách)
const CustomerCatalogPage = lazy(
  () => import('@/features/customer-portal/CustomerCatalogPage'),
);
const CustomerCostumeDetailPage = lazy(
  () => import('@/features/customer-portal/CustomerCostumeDetailPage'),
);
const CustomerCartPage = lazy(
  () => import('@/features/customer-portal/CustomerCartPage'),
);
const CustomerCheckoutPage = lazy(
  () => import('@/features/customer-portal/CustomerCheckoutPage'),
);
const CustomerOrdersPage = lazy(
  () => import('@/features/customer-portal/CustomerOrdersPage'),
);
const CustomerOrderDetailPage = lazy(
  () => import('@/features/customer-portal/CustomerOrderDetailPage'),
);

// Module 4.3 – Quản lý đơn thuê (Nội bộ)
const OrderListPage = lazy(() => import('@/features/orders/OrderListPage'));
const OrderCreatePage = lazy(() => import('@/features/orders/OrderCreatePage'));
const OrderDetailPage = lazy(() => import('@/features/orders/OrderDetailPage'));

// Module 5.1 – Quản lý thanh toán và đối soát
const ReconciliationPage = lazy(
  () => import('@/features/payments/ReconciliationPage'),
);

// Module 6.1 – Quản lý bàn giao và nhận lại trang phục
const OrderHandoverPage = lazy(() => import('@/features/handover/OrderHandoverPage'));
const OrderReturnPage = lazy(() => import('@/features/handover/OrderReturnPage'));

// Module 1.1 – Quản lý hồ sơ và tài khoản khách
const CustomerLoginPage = lazy(
  () => import('@/features/customer-account/CustomerLoginPage'),
);
const CustomerRegisterPage = lazy(
  () => import('@/features/customer-account/CustomerRegisterPage'),
);
const CustomerProfilePage = lazy(
  () => import('@/features/customer-account/CustomerProfilePage'),
);
const CustomerChangePasswordPage = lazy(
  () => import('@/features/customer-account/CustomerChangePasswordPage'),
);
const CustomerListPage = lazy(() => import('@/features/customers/CustomerListPage'));
const CustomerDetailPage = lazy(() => import('@/features/customers/CustomerDetailPage'));

// Module 7.1 – Quản lý thông báo
const CustomerNotificationsPage = lazy(
  () => import('@/features/notifications/CustomerNotificationsPage'),
);
const InternalNotificationsPage = lazy(
  () => import('@/features/notifications/InternalNotificationsPage'),
);

export const router = createBrowserRouter([
  // Khu vực Khách hàng (Layout khách, responsive mobile – Module 4.1)
  {
    path: '/',
    element: <CustomerLayout />,
    children: [
      {
        index: true,
        element: (
          <RouteSuspense>
            <CustomerCatalogPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'costumes/:id',
        element: (
          <RouteSuspense>
            <CustomerCostumeDetailPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'login',
        element: (
          <RouteSuspense>
            <CustomerLoginPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'register',
        element: (
          <RouteSuspense>
            <CustomerRegisterPage />
          </RouteSuspense>
        ),
      },
      {
        path: 'force-change-password',
        element: (
          <RequireCustomerForcedPasswordChange>
            <RouteSuspense>
              <CustomerChangePasswordPage forced />
            </RouteSuspense>
          </RequireCustomerForcedPasswordChange>
        ),
      },
      {
        path: 'cart',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerCartPage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'checkout',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerCheckoutPage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'my-orders',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerOrdersPage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'my-orders/:id',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerOrderDetailPage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'profile',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerProfilePage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'change-password',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerChangePasswordPage forced={false} />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
      {
        path: 'notifications',
        element: (
          <RequireCustomerAuth>
            <RouteSuspense>
              <CustomerNotificationsPage />
            </RouteSuspense>
          </RequireCustomerAuth>
        ),
      },
    ],
  },

  // Đăng nhập & Đổi mật khẩu bắt buộc (không dùng InternalLayout có menu)
  {
    path: '/admin/login',
    element: (
      <RouteSuspense>
        <StaffLoginPage />
      </RouteSuspense>
    ),
  },
  {
    path: '/admin/force-change-password',
    element: (
      <RequireForcedPasswordChange>
        <RouteSuspense>
          <ChangePasswordPage forced />
        </RouteSuspense>
      </RequireForcedPasswordChange>
    ),
  },

  // Khu vực Nội bộ (InternalLayout + Auth Guard + Permission Guard)
  {
    path: '/admin',
    element: (
      <RequireStaffAuth>
        <InternalLayout />
      </RequireStaffAuth>
    ),
    children: [
      {
        index: true,
        // TODO(open-question): Trang mặc định sau đăng nhập nội bộ tạm chọn /admin/orders (docs/OPEN_QUESTIONS.md mục 11).
        element: <Navigate to="/admin/orders" replace />,
      },
      // Module 4.3 (Quản lý đơn thuê) & Module 6.1 (Giao nhận trang phục)
      {
        path: 'orders',
        element: (
          <RequirePermission permission="VIEW_ORDERS">
            <RouteSuspense>
              <OrderListPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'orders/new',
        element: (
          <RequirePermission permission="CREATE_COUNTER_ORDER">
            <RouteSuspense>
              <OrderCreatePage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'orders/:id',
        element: (
          <RequirePermission permission="VIEW_ORDERS">
            <RouteSuspense>
              <OrderDetailPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'orders/:id/handover',
        element: (
          <RequirePermission permission="CONFIRM_HANDOVER">
            <RouteSuspense>
              <OrderHandoverPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'orders/:id/return',
        element: (
          <RequirePermission permission="CONFIRM_RETURN">
            <RouteSuspense>
              <OrderReturnPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },

      // Module 3.1 – Mẫu trang phục & Số lượng trang phục
      {
        path: 'costumes',
        element: (
          <RequirePermission permission="VIEW_COSTUMES">
            <RouteSuspense>
              <CostumesPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'costumes/new',
        element: (
          <RequirePermission permission="MANAGE_COSTUMES">
            <RouteSuspense>
              <CostumeFormPage mode="create" />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'costumes/:id/edit',
        element: (
          <RequirePermission permission="EDIT_COSTUME_INFO">
            <RouteSuspense>
              <CostumeFormPage mode="edit" />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'costumes/:id/inventory',
        element: (
          <RequirePermission permission="EDIT_COSTUME_INFO">
            <RouteSuspense>
              <CostumeInventorySetupPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },

      // Module 3.2 – Trang phục đang xử lý
      {
        path: 'care',
        element: (
          <RequirePermission permission="VIEW_PROCESSING_COSTUMES">
            <RouteSuspense>
              <ProcessingCostumeListPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },

      // Module 1.1 – Quản lý hồ sơ khách hàng (nội bộ)
      {
        path: 'customers',
        element: (
          <RequirePermission permission="VIEW_CUSTOMERS">
            <RouteSuspense>
              <CustomerListPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'customers/:id',
        element: (
          <RequirePermission permission="VIEW_CUSTOMERS">
            <RouteSuspense>
              <CustomerDetailPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      // Module 5.1.2 – Đối soát cọc và chuyển khoản
      {
        path: 'reconciliation',
        element: (
          <RequirePermission permission="VIEW_RECONCILIATION">
            <RouteSuspense>
              <ReconciliationPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },

      // Module 1.2 & 2.1
      {
        path: 'staff',
        element: (
          <RequirePermission permission="MANAGE_STAFF_ACCOUNTS">
            <RouteSuspense>
              <StaffListPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'audit-logs',
        element: (
          <RequirePermission permission="VIEW_AUDIT_LOGS">
            <RouteSuspense>
              <AuditLogListPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      // Module 7.1.2 – Thông báo nội bộ
      {
        path: 'notifications',
        element: (
          <RequirePermission permission="VIEW_INTERNAL_NOTIFICATIONS">
            <RouteSuspense>
              <InternalNotificationsPage />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: 'profile',
        element: (
          <RouteSuspense>
            <StaffProfilePage />
          </RouteSuspense>
        ),
      },
      {
        path: 'change-password',
        element: (
          <RequirePermission permission="CHANGE_OWN_PASSWORD">
            <RouteSuspense>
              <ChangePasswordPage forced={false} />
            </RouteSuspense>
          </RequirePermission>
        ),
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
    ],
  },

  {
    path: '*',
    element: (
      <RouteSuspense>
        <NotFoundPage />
      </RouteSuspense>
    ),
  },
]);
