import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MESSAGES } from '@/constants/messages';
import { getPermissionsForStaff } from '@/constants/permissions';
import {
  changeStaffPassword as changeStaffPasswordService,
  loginStaff as loginStaffService,
  readLatestStaffSession,
} from '@/services/authService';
import {
  changeCustomerPassword as changeCustomerPasswordService,
  loginCustomer as loginCustomerService,
  readLatestCustomerSession,
} from '@/services/customerAuthService';
import { sweepExpiredPendingDepositOrders } from '@/services/depositService';
import { getNotificationsForStaff, mockDb } from '@/services/mockDb';
import {
  getUnreadCustomerNotificationCount,
  subscribeNotificationChanges,
} from '@/services/notificationHooks';
import { generateScheduledNotifications } from '@/services/notificationService';
import type {
  AuthenticatedStaff,
  DemoCustomerSession,
  PermissionKey,
} from '@/types/auth';
import type { CartLineItem } from '@/types/cart';
import type { InternalNotificationItem } from '@/types/notification';
import { AuthContext, type AddToCartResult, type AuthContextValue } from './useAuth';

const STAFF_SESSION_STORAGE_KEY = 'tdd_staff_session_id';
const CUSTOMER_SESSION_STORAGE_KEY = 'tdd_customer_session_id';

function loadInitialStaffSession(): AuthenticatedStaff | null {
  try {
    const savedId = window.sessionStorage.getItem(STAFF_SESSION_STORAGE_KEY);
    if (!savedId) return null;
    return readLatestStaffSession(savedId);
  } catch {
    return null;
  }
}

function loadInitialCustomerSession(): DemoCustomerSession | null {
  try {
    const savedId = window.sessionStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY);
    if (!savedId) return null;
    return readLatestCustomerSession(savedId);
  } catch {
    return null;
  }
}

function isSameStaffSession(
  a: AuthenticatedStaff | null,
  b: AuthenticatedStaff | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.employeeCode === b.employeeCode &&
    a.fullName === b.fullName &&
    a.phone === b.phone &&
    a.department === b.department &&
    a.role === b.role &&
    a.status === b.status &&
    a.mustChangePassword === b.mustChangePassword
  );
}

function isSameCustomerSession(
  a: DemoCustomerSession | null,
  b: DemoCustomerSession | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.customerCode === b.customerCode &&
    a.fullName === b.fullName &&
    a.phone === b.phone &&
    a.mustChangePassword === b.mustChangePassword
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [staffUser, setStaffUser] = useState<AuthenticatedStaff | null>(() =>
    loadInitialStaffSession(),
  );
  const [customerUser, setCustomerUser] = useState<DemoCustomerSession | null>(() =>
    loadInitialCustomerSession(),
  );
  const staffUserRef = useRef<AuthenticatedStaff | null>(staffUser);
  const customerUserRef = useRef<DemoCustomerSession | null>(customerUser);

  useEffect(() => {
    staffUserRef.current = staffUser;
  }, [staffUser]);

  useEffect(() => {
    customerUserRef.current = customerUser;
  }, [customerUser]);
  // AC 4.1.5 AC2.4 & AC 4.1.9 AC4: Giỏ thuê chỉ lưu trong phiên đăng nhập khách, không giữ chỗ; đăng xuất là xóa giỏ
  const [cartItems, setCartItems] = useState<CartLineItem[]>([]);
  const [notificationRevision, setNotificationRevision] = useState(0);

  // 4.2.2 & 7.1 – Quét định kỳ đơn quá hạn giữ chỗ 3h + sinh thông báo lịch (TB-K4, TB-N3) & lắng nghe thay đổi thông báo
  useEffect(() => {
    sweepExpiredPendingDepositOrders();
    generateScheduledNotifications();
    const unsubscribe = subscribeNotificationChanges(() => {
      setNotificationRevision((rev) => rev + 1);
    });
    const timer = window.setInterval(() => {
      sweepExpiredPendingDepositOrders();
      generateScheduledNotifications();
    }, 15_000);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, []);

  const refreshStaffSession = useCallback((): AuthenticatedStaff | null => {
    const current = staffUserRef.current;
    if (!current) return null;
    const latest = readLatestStaffSession(current.id);
    if (!latest) {
      staffUserRef.current = null;
      setStaffUser(null);
      try {
        window.sessionStorage.removeItem(STAFF_SESSION_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return null;
    }
    setStaffUser((prev) => (isSameStaffSession(prev, latest) ? prev : latest));
    return latest;
  }, []);

  const loginStaff = useCallback(async (phone: string, password: string) => {
    const authenticated = await loginStaffService(phone, password);
    staffUserRef.current = authenticated;
    setStaffUser(authenticated);
    try {
      window.sessionStorage.setItem(STAFF_SESSION_STORAGE_KEY, authenticated.id);
    } catch {
      // ignore storage errors
    }
    return authenticated;
  }, []);

  const logoutStaff = useCallback(() => {
    staffUserRef.current = null;
    setStaffUser(null);
    try {
      window.sessionStorage.removeItem(STAFF_SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const changeOwnPassword = useCallback(
    async (oldPassword: string, newPassword: string, confirmPassword: string) => {
      if (!staffUser) return;
      await changeStaffPasswordService(
        staffUser.id,
        oldPassword,
        newPassword,
        confirmPassword,
      );
      if (staffUser.mustChangePassword) {
        logoutStaff();
      } else {
        refreshStaffSession();
      }
    },
    [staffUser, logoutStaff, refreshStaffSession],
  );

  const staffPermissions = useMemo<Set<PermissionKey>>(() => {
    if (!staffUser || staffUser.status === 'LOCKED' || staffUser.mustChangePassword) {
      return new Set<PermissionKey>();
    }
    return getPermissionsForStaff(staffUser.department, staffUser.role);
  }, [staffUser]);

  const hasStaffPermission = useCallback(
    (permission: PermissionKey): boolean => staffPermissions.has(permission),
    [staffPermissions],
  );

  const internalNotifications = useMemo<InternalNotificationItem[]>(() => {
    void notificationRevision;
    if (!staffUser || staffUser.mustChangePassword) return [];
    return getNotificationsForStaff(staffUser.department, staffUser.role).map((item) => ({
      ...item,
    }));
  }, [staffUser, notificationRevision]);

  const unreadInternalNotificationCount = useMemo(
    () => internalNotifications.filter((item) => !item.isRead).length,
    [internalNotifications],
  );

  const unreadCustomerNotificationCount = useMemo(() => {
    void notificationRevision;
    if (!customerUser || customerUser.mustChangePassword) return 0;
    return getUnreadCustomerNotificationCount(customerUser.id);
  }, [customerUser, notificationRevision]);

  const refreshCustomerSession = useCallback((): DemoCustomerSession | null => {
    const current = customerUserRef.current;
    if (!current) return null;
    const latest = readLatestCustomerSession(current.id);
    if (!latest) {
      customerUserRef.current = null;
      setCustomerUser(null);
      try {
        window.sessionStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return null;
    }
    setCustomerUser((prev) => (isSameCustomerSession(prev, latest) ? prev : latest));
    return latest;
  }, []);

  const loginCustomerAccount = useCallback(async (phone: string, password: string) => {
    const authenticated = await loginCustomerService(phone, password);
    customerUserRef.current = authenticated;
    setCustomerUser(authenticated);
    try {
      window.sessionStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, authenticated.id);
    } catch {
      // ignore storage errors
    }
    return authenticated;
  }, []);

  const changeOwnCustomerPassword = useCallback(
    async (oldPassword: string, newPassword: string, confirmPassword: string) => {
      if (!customerUser) {
        throw new Error(MESSAGES.customerAccount.invalidLoginError);
      }
      const updated = await changeCustomerPasswordService(
        customerUser.id,
        oldPassword,
        newPassword,
        confirmPassword,
      );
      // AC-1.1.3-04.3 & AC-1.1.3-05.3: Khách vẫn ở trạng thái đăng nhập sau khi đổi mật khẩu
      customerUserRef.current = updated;
      setCustomerUser(updated);
      try {
        window.sessionStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, updated.id);
      } catch {
        // ignore storage errors
      }
      return updated;
    },
    [customerUser],
  );

  const loginDemoCustomer = useCallback((customerId = 'cus-1') => {
    const found =
      mockDb.customers.find((c) => c.id === customerId && c.hasLoginAccount) ??
      mockDb.customers.find((c) => c.hasLoginAccount);
    if (!found) return;
    const session: DemoCustomerSession = {
      id: found.id,
      customerCode: found.customerCode,
      fullName: found.fullName,
      phone: found.phone,
      mustChangePassword: found.mustChangePassword,
    };
    customerUserRef.current = session;
    setCustomerUser(session);
    try {
      window.sessionStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, session.id);
    } catch {
      // ignore storage errors
    }
  }, []);

  const logoutCustomer = useCallback(() => {
    customerUserRef.current = null;
    setCustomerUser(null);
    setCartItems([]);
    try {
      window.sessionStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleDemoCustomerLogin = useCallback(() => {
    if (customerUser) {
      logoutCustomer();
    } else {
      loginDemoCustomer('cus-1');
    }
  }, [customerUser, loginDemoCustomer, logoutCustomer]);

  const addToCart = useCallback(
    (item: CartLineItem, availableStock: number): AddToCartResult => {
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        return {
          ok: false,
          error: MESSAGES.customerPortal.outOfStockSizeError(availableStock),
        };
      }
      const existing = cartItems.find(
        (line) => line.costumeId === item.costumeId && line.size === item.size,
      );
      const nextQty = (existing?.quantity ?? 0) + item.quantity;
      if (nextQty > availableStock) {
        return {
          ok: false,
          error: MESSAGES.customerPortal.outOfStockSizeError(availableStock),
        };
      }

      setCartItems((prev) => {
        const idx = prev.findIndex(
          (line) => line.costumeId === item.costumeId && line.size === item.size,
        );
        if (idx === -1) {
          return [...prev, { ...item }];
        }
        return prev.map((line, i) =>
          i === idx ? { ...line, quantity: line.quantity + item.quantity } : line,
        );
      });

      return { ok: true };
    },
    [cartItems],
  );

  const updateCartItemQuantity = useCallback(
    (
      costumeId: string,
      size: string,
      quantity: number,
      availableStock: number,
    ): AddToCartResult => {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > availableStock) {
        return {
          ok: false,
          error: MESSAGES.customerPortal.outOfStockSizeError(availableStock),
        };
      }
      setCartItems((prev) =>
        prev.map((line) =>
          line.costumeId === costumeId && line.size === size
            ? { ...line, quantity }
            : line,
        ),
      );
      return { ok: true };
    },
    [],
  );

  const removeCartItem = useCallback((costumeId: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((line) => !(line.costumeId === costumeId && line.size === size)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      staffUser,
      staffPermissions,
      hasStaffPermission,
      loginStaff,
      changeOwnPassword,
      logoutStaff,
      refreshStaffSession,
      internalNotifications,
      unreadInternalNotificationCount,
      unreadCustomerNotificationCount,
      customerUser,
      loginCustomerAccount,
      changeOwnCustomerPassword,
      refreshCustomerSession,
      loginDemoCustomer,
      logoutCustomer,
      toggleDemoCustomerLogin,
      cartItems,
      cartLineCount: cartItems.length,
      addToCart,
      updateCartItemQuantity,
      removeCartItem,
      clearCart,
    }),
    [
      staffUser,
      staffPermissions,
      hasStaffPermission,
      loginStaff,
      changeOwnPassword,
      logoutStaff,
      refreshStaffSession,
      internalNotifications,
      unreadInternalNotificationCount,
      unreadCustomerNotificationCount,
      customerUser,
      loginCustomerAccount,
      changeOwnCustomerPassword,
      refreshCustomerSession,
      loginDemoCustomer,
      logoutCustomer,
      toggleDemoCustomerLogin,
      cartItems,
      addToCart,
      updateCartItemQuantity,
      removeCartItem,
      clearCart,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
