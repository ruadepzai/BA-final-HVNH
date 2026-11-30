import type {
  CustomerNotificationItem,
  InternalNotificationItem,
} from '@/types/notification';
import { mockDb } from './mockDb';

type NotificationListener = () => void;

const listeners = new Set<NotificationListener>();

export function subscribeNotificationChanges(listener: NotificationListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitNotificationChange(): void {
  listeners.forEach((listener) => listener());
}

export function pushInternalNotification(
  roleBuckets: Array<'OWNER' | 'SALES_HEAD' | 'ACCOUNTANT' | 'WAREHOUSE_STAFF'>,
  payload: Omit<InternalNotificationItem, 'id' | 'createdAt' | 'isRead'>,
): void {
  const createdAt = new Date().toISOString();
  let insertedAny = false;

  for (const bucket of roleBuckets) {
    if (!mockDb.notificationsByRole[bucket]) {
      mockDb.notificationsByRole[bucket] = [];
    }
    if (
      payload.dedupKey &&
      mockDb.notificationsByRole[bucket].some((item) => item.dedupKey === payload.dedupKey)
    ) {
      continue;
    }

    mockDb.notificationsByRole[bucket].unshift({
      id: `noti-${mockDb.nextNotificationSequence++}`,
      ...payload,
      createdAt,
      isRead: false,
    });
    insertedAny = true;
  }

  if (insertedAny) {
    emitNotificationChange();
  }
}

export function pushCustomerNotification(
  customerId: string,
  payload: Omit<CustomerNotificationItem, 'id' | 'customerId' | 'createdAt' | 'isRead'>,
): void {
  const customer = mockDb.customers.find((c) => c.id === customerId);
  // AC-7.1.1-01.2: Chỉ gửi thông báo trong ứng dụng cho khách có tài khoản đăng nhập
  if (!customer || !customer.hasLoginAccount) return;

  if (
    payload.dedupKey &&
    mockDb.customerNotifications.some(
      (item) => item.customerId === customerId && item.dedupKey === payload.dedupKey,
    )
  ) {
    return;
  }

  mockDb.customerNotifications.unshift({
    id: `cnoti-${mockDb.nextNotificationSequence++}`,
    customerId,
    ...payload,
    createdAt: new Date().toISOString(),
    isRead: false,
  });
  emitNotificationChange();
}

export function getUnreadCustomerNotificationCount(customerId: string): number {
  return mockDb.customerNotifications.filter(
    (item) => item.customerId === customerId && !item.isRead,
  ).length;
}
