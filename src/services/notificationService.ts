import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import type {
  CustomerNotificationItem,
  InternalNotificationItem,
  NotificationActionLink,
} from '@/types/notification';
import { formatDateTime } from '@/utils/date';
import { ServiceError, simulateNetworkDelay } from './delay';
import { sweepExpiredPendingDepositOrders } from './depositService';
import { getNotificationsForStaff, mockDb } from './mockDb';
import {
  emitNotificationChange,
  pushCustomerNotification,
  pushInternalNotification,
} from './notificationHooks';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * 7.1.1 (TB-K4) & 7.1.2 (TB-N3) – Quét sinh thông báo theo lịch (idempotent qua dedupKey):
 * - TB-K4: Đơn Đã đặt, khách có tài khoản, còn ≤ 24h tới Thời điểm nhận, và đơn được tạo/xác nhận
 *   khi còn ≥ 24h tới Thời điểm nhận (AC-7.1.1-05.4). Không gửi trùng nếu chạy lặp.
 * - TB-N3: Tổng hợp mỗi ngày cho NV Kho (số đơn Đang thuê đến hạn trả hôm nay & số đơn Đã đặt đến lấy ngày mai).
 *   Nếu cả hai số bằng 0 thì không tạo (AC-7.1.2-04.4).
 */
export function generateScheduledNotifications(): void {
  const now = dayjs();
  const nowMs = now.valueOf();

  // 1. TB-K4: Nhắc nhận trang phục trước 1 ngày (mốc 24h – docs/OPEN_QUESTIONS.md mục 32)
  for (const order of mockDb.orders) {
    if (order.status !== 'BOOKED') continue;

    const pickupMs = dayjs(order.expectedPickupAt).valueOf();
    const createdMs = dayjs(order.createdAt).valueOf();
    const msUntilPickup = pickupMs - nowMs;

    // Chỉ nhắc khi chưa qua giờ nhận và còn ≤ 24 giờ tới giờ nhận
    if (msUntilPickup <= 0 || msUntilPickup > TWENTY_FOUR_HOURS_MS) continue;
    // AC-7.1.1-05.4: Nếu đơn được xác nhận khi còn dưới 24h tới giờ nhận → chỉ có TB-K1, không tạo TB-K4
    if (pickupMs - createdMs < TWENTY_FOUR_HOURS_MS) continue;

    const place =
      order.pickupMethod === 'DELIVERY' && order.deliveryAddress
        ? order.deliveryAddress
        : MESSAGES.orders.pickupMethodLabels.AT_STORE;

    pushCustomerNotification(order.customerId, {
      code: 'TB-K4',
      title: MESSAGES.notifications.tbK4Title,
      content: MESSAGES.notifications.tbK4Content(
        order.orderCode,
        formatDateTime(order.expectedPickupAt),
        place,
      ),
      targetPath: `/my-orders/${order.id}`,
      dedupKey: `TB-K4:${order.id}:${order.expectedPickupAt}`,
    });
  }

  // 2. TB-N3: Tổng hợp hằng ngày cho NV Kho (docs/OPEN_QUESTIONS.md mục 30 & 32)
  const todayKey = now.format('YYYY-MM-DD');
  const tomorrow = now.add(1, 'day');

  const dueReturnTodayCount = mockDb.orders.filter(
    (order) =>
      order.status === 'RENTING' && dayjs(order.expectedReturnAt).isSame(now, 'day'),
  ).length;

  const pickupTomorrowCount = mockDb.orders.filter(
    (order) =>
      order.status === 'BOOKED' && dayjs(order.expectedPickupAt).isSame(tomorrow, 'day'),
  ).length;

  if (dueReturnTodayCount > 0 || pickupTomorrowCount > 0) {
    const secondaryLinks: NotificationActionLink[] = [];
    if (dueReturnTodayCount > 0) {
      secondaryLinks.push({
        label: MESSAGES.notifications.tbN3ReturnTodayLink(dueReturnTodayCount),
        targetPath: '/admin/orders?returnDate=today',
      });
    }
    if (pickupTomorrowCount > 0) {
      secondaryLinks.push({
        label: MESSAGES.notifications.tbN3PickupTomorrowLink(pickupTomorrowCount),
        targetPath: '/admin/orders?pickupDate=tomorrow',
      });
    }

    pushInternalNotification(['WAREHOUSE_STAFF'], {
      code: 'TB-N3',
      title: MESSAGES.notifications.tbN3Title,
      content: MESSAGES.notifications.tbN3Content(
        dueReturnTodayCount,
        pickupTomorrowCount,
      ),
      targetPath:
        dueReturnTodayCount > 0
          ? '/admin/orders?returnDate=today'
          : '/admin/orders?pickupDate=tomorrow',
      dedupKey: `TB-N3:${todayKey}`,
      secondaryLinks,
    });
  }
}

/**
 * 7.1.1 – Lấy danh sách thông báo của riêng khách đang đăng nhập (mới nhất trên cùng).
 */
export async function getCustomerNotifications(
  customerId: string,
): Promise<CustomerNotificationItem[]> {
  await simulateNetworkDelay(120);
  sweepExpiredPendingDepositOrders();
  generateScheduledNotifications();

  return mockDb.customerNotifications
    .filter((item) => item.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((item) => ({ ...item }));
}

/**
 * 7.1.1 – Đánh dấu thông báo khách đã đọc (giảm số chưa đọc đi 1, vẫn giữ trong danh sách).
 */
export async function markCustomerNotificationRead(
  customerId: string,
  notificationId: string,
): Promise<void> {
  const item = mockDb.customerNotifications.find(
    (n) => n.id === notificationId && n.customerId === customerId,
  );
  if (item && !item.isRead) {
    item.isRead = true;
    emitNotificationChange();
  }
}

/**
 * 7.1.2 – Lấy danh sách thông báo nội bộ theo vai trò của nhân viên đang đăng nhập (mới nhất trên cùng).
 */
export async function getInternalNotificationsForStaff(
  staffId: string,
): Promise<InternalNotificationItem[]> {
  await simulateNetworkDelay(120);
  sweepExpiredPendingDepositOrders();
  generateScheduledNotifications();

  const staff = mockDb.staffAccounts.find((s) => s.id === staffId);
  if (!staff) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (staff.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }

  return getNotificationsForStaff(staff.department, staff.role)
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((item) => ({
      ...item,
      secondaryLinks: item.secondaryLinks ? item.secondaryLinks.map((l) => ({ ...l })) : undefined,
    }));
}

/**
 * 7.1.2 – Đánh dấu thông báo nội bộ đã đọc (giảm số chưa đọc đi 1, giữ lại trong danh sách).
 */
export async function markInternalNotificationRead(
  staffId: string,
  notificationId: string,
): Promise<void> {
  const staff = mockDb.staffAccounts.find((s) => s.id === staffId);
  if (!staff) return;

  const list = getNotificationsForStaff(staff.department, staff.role);
  const item = list.find((n) => n.id === notificationId);
  if (item && !item.isRead) {
    item.isRead = true;
    emitNotificationChange();
  }
}
