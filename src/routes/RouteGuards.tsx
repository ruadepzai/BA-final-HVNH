import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import type { PermissionKey } from '@/types/auth';
import ForbiddenPage from './ForbiddenPage';

/**
 * Bảo vệ các route nội bộ:
 * - Chưa đăng nhập hoặc tài khoản vừa bị khóa -> chuyển về /admin/login.
 * - Đang ở trạng thái bắt buộc đổi MK tạm (AC 1.2.4 mục 5 & AC 1.2.5 mục 5.3) -> chặn tuyệt đối, đưa về /admin/force-change-password.
 */
export function RequireStaffAuth({ children }: { children: ReactNode }) {
  const { staffUser } = useAuth();
  const location = useLocation();

  if (!staffUser) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (staffUser.mustChangePassword) {
    return <Navigate to="/admin/force-change-password" replace />;
  }

  return <>{children}</>;
}

/**
 * Bảo vệ riêng màn /admin/force-change-password: chỉ mở cho nhân viên vừa đăng nhập bằng MK tạm còn hạn.
 */
export function RequireForcedPasswordChange({ children }: { children: ReactNode }) {
  const { staffUser } = useAuth();

  if (!staffUser) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!staffUser.mustChangePassword) {
    return <Navigate to="/admin/orders" replace />;
  }

  return <>{children}</>;
}

/**
 * Kiểm tra quyền chi tiết theo ma trận docs/04; không đủ quyền hiển thị trang 403
 * (chặn cả truy cập trực tiếp bằng URL theo AC 2.1.1 mục 6).
 */
export function RequirePermission({
  permission,
  children,
}: {
  permission: PermissionKey;
  children: ReactNode;
}) {
  const { hasStaffPermission } = useAuth();

  if (!hasStaffPermission(permission)) {
    return <ForbiddenPage />;
  }

  return <>{children}</>;
}

/**
 * Bảo vệ các route yêu cầu Khách hàng đã đăng nhập (4.1.5 Giỏ thuê / Đặt đơn, 4.1.6–4.1.8 Đơn của tôi).
 * Chưa đăng nhập sẽ chuyển sang /login?redirect=<path hiện tại> rồi quay lại sau khi đăng nhập.
 */
export function RequireCustomerAuth({ children }: { children: ReactNode }) {
  const { customerUser } = useAuth();
  const location = useLocation();

  if (!customerUser) {
    const redirectTarget = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  if (customerUser.mustChangePassword) {
    return <Navigate to="/force-change-password" replace />;
  }

  return <>{children}</>;
}

/**
 * Bảo vệ riêng màn /force-change-password phía Khách: chỉ mở cho khách vừa đăng nhập bằng MK tạm (1.1.2 AC6 & 1.1.3 AC5).
 */
export function RequireCustomerForcedPasswordChange({
  children,
}: {
  children: ReactNode;
}) {
  const { customerUser } = useAuth();

  if (!customerUser) {
    return <Navigate to="/login" replace />;
  }

  if (!customerUser.mustChangePassword) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
