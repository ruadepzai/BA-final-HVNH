import { createContext, useContext } from 'react';
import type {
  AuthenticatedStaff,
  DemoCustomerSession,
  PermissionKey,
} from '@/types/auth';
import type { CartLineItem } from '@/types/cart';
import type { InternalNotificationItem } from '@/types/notification';

export interface AddToCartResult {
  ok: boolean;
  error?: string;
}

export interface AuthContextValue {
  staffUser: AuthenticatedStaff | null;
  staffPermissions: Set<PermissionKey>;
  hasStaffPermission: (permission: PermissionKey) => boolean;
  loginStaff: (phone: string, password: string) => Promise<AuthenticatedStaff>;
  changeOwnPassword: (
    oldPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<void>;
  logoutStaff: () => void;
  refreshStaffSession: () => AuthenticatedStaff | null;
  internalNotifications: InternalNotificationItem[];
  unreadInternalNotificationCount: number;
  unreadCustomerNotificationCount: number;
  customerUser: DemoCustomerSession | null;
  loginCustomerAccount: (phone: string, password: string) => Promise<DemoCustomerSession>;
  changeOwnCustomerPassword: (
    oldPassword: string,
    newPassword: string,
    confirmPassword: string,
  ) => Promise<DemoCustomerSession>;
  refreshCustomerSession: () => DemoCustomerSession | null;
  loginDemoCustomer: (customerId?: string) => void;
  logoutCustomer: () => void;
  toggleDemoCustomerLogin: () => void;
  cartItems: CartLineItem[];
  cartLineCount: number;
  addToCart: (item: CartLineItem, availableStock: number) => AddToCartResult;
  updateCartItemQuantity: (
    costumeId: string,
    size: string,
    quantity: number,
    availableStock: number,
  ) => AddToCartResult;
  removeCartItem: (costumeId: string, size: string) => void;
  clearCart: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  }
  return ctx;
}
