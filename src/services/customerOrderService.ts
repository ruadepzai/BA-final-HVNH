import { MESSAGES } from '@/constants/messages';
import type { CartLineItem } from '@/types/cart';
import type { CustomerProfile } from '@/types/customer';
import type { PickupMethod, RentalOrderRecord } from '@/types/handover';
import { isoFromNowHours } from '@/utils/date';
import {
  HOLD_DURATION_HOURS,
  calculateOrderPricing,
  calculateRentalDays,
  validateRentalDateTimeRange,
} from '@/utils/pricing';
import { validateStaffFullName, validateVietnamesePhone } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { applyInventoryTransition } from './costumeService';
import { checkMultipleLinesStock } from './customerCatalogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { sweepExpiredPendingDepositOrders } from './depositService';
import { mockDb } from './mockDb';

export function getCustomerProfileByIdSync(customerId: string): CustomerProfile | null {
  const found = mockDb.customers.find((c) => c.id === customerId);
  return found ? { ...found } : null;
}

export function getPendingDepositOrderForCustomerSync(
  customerId: string,
): { id: string; orderCode: string } | null {
  sweepExpiredPendingDepositOrders();
  const found = mockDb.orders.find(
    (order) =>
      order.customerId === customerId &&
      order.orderType === 'ONLINE' &&
      order.status === 'PENDING_DEPOSIT' &&
      !order.billImageUrl,
  );
  return found ? { id: found.id, orderCode: found.orderCode } : null;
}

export interface CreateOnlineOrderPayload {
  items: CartLineItem[];
  expectedPickupAt: string;
  expectedReturnAt: string;
  pickupMethod: PickupMethod;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  agreedPolicy: boolean;
}

/**
 * 4.1.5 – Đặt đơn thuê trực tuyến:
 * - Kiểm tra giỏ không rỗng, thời gian nhận/trả (08:30–20:30, <= 7 ngày), thông tin người nhận, ô đồng ý chính sách.
 * - Kiểm tra giới hạn tối đa 1 đơn Chờ cọc chưa tải bill của khách (AC 4.1.5 AC10.2).
 * - Kiểm tra lại tồn kho từng dòng (4.1.4), trừ Sẵn sàng → Đang giữ chỗ (HOLD_ONLINE), giữ chỗ 3 giờ.
 */
export async function createOnlineOrder(
  customerId: string,
  payload: CreateOnlineOrderPayload,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const customer = mockDb.customers.find((c) => c.id === customerId);
  if (!customer) {
    throw new ServiceError('UNAUTHORIZED', 'Vui lòng đăng nhập tài khoản khách.');
  }

  if (!payload.items || payload.items.length === 0) {
    throw new ServiceError('VALIDATION', MESSAGES.customerPortal.cartEmptyText);
  }

  const fieldErrors: Record<string, string> = {};

  const timeErrors = validateRentalDateTimeRange(
    payload.expectedPickupAt,
    payload.expectedReturnAt,
  );
  if (timeErrors.expectedPickupAt) {
    fieldErrors.expectedPickupAt = timeErrors.expectedPickupAt;
  }
  if (timeErrors.expectedReturnAt) {
    fieldErrors.expectedReturnAt = timeErrors.expectedReturnAt;
  }

  if (!payload.pickupMethod) {
    fieldErrors.pickupMethod = MESSAGES.orders.validation.pickupMethodRequired;
  }

  const nameErr = validateStaffFullName(payload.receiverName);
  if (nameErr) {
    fieldErrors.receiverName = MESSAGES.orders.validation.receiverNameInvalid;
  }

  const phoneErr = validateVietnamesePhone(payload.receiverPhone);
  if (phoneErr) {
    fieldErrors.receiverPhone = MESSAGES.orders.validation.receiverPhoneInvalid;
  }

  if (payload.pickupMethod === 'DELIVERY') {
    const trimmedAddr = payload.deliveryAddress.trim();
    if (!trimmedAddr) {
      fieldErrors.deliveryAddress = MESSAGES.orders.validation.deliveryAddressRequired;
    } else if (trimmedAddr.length > 255) {
      fieldErrors.deliveryAddress = MESSAGES.orders.validation.deliveryAddressMax;
    }
  }

  if (!payload.agreedPolicy) {
    fieldErrors.agreedPolicy = MESSAGES.customerPortal.policyRequiredError;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  // AC 4.1.5 AC10.2: Chặn nếu khách đang có đơn Chờ cọc chưa tải bill
  const hasPendingDepositOrder = mockDb.orders.some(
    (order) =>
      order.customerId === customer.id &&
      order.orderType === 'ONLINE' &&
      order.status === 'PENDING_DEPOSIT' &&
      !order.billImageUrl,
  );
  if (hasPendingDepositOrder) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerPortal.pendingDepositLimitError,
    );
  }

  // AC 4.1.4 AC4 & AC 4.1.5 AC10.1: Kiểm tra lại số còn cho thuê tại thời điểm đặt đơn
  const stockErrors = checkMultipleLinesStock(payload.items);
  if (Object.keys(stockErrors).length > 0) {
    throw new ServiceError(
      'VALIDATION',
      Object.values(stockErrors)[0],
      stockErrors,
    );
  }

  // Chốt snapshot đơn giá và mức cọc từ danh mục hiện tại
  const snapshotLines = payload.items.map((item, idx) => {
    const model = mockDb.costumeModels.find((c) => c.id === item.costumeId);
    return {
      id: `line-${mockDb.nextOrderSequence}-${idx + 1}`,
      costumeId: item.costumeId,
      costumeCode: model?.code ?? item.costumeCode,
      costumeName: model?.name ?? item.costumeName,
      size: item.size,
      quantity: item.quantity,
      unitPricePerDay: model?.pricePerDay ?? item.unitPricePerDay,
      unitDeposit: model?.depositAmount ?? item.unitDeposit,
      isAccessory: model?.category === 'ACCESSORY',
      thumbnailUrl: model?.images[0]?.url ?? item.thumbnailUrl,
    };
  });

  const rentalDays = calculateRentalDays(
    payload.expectedPickupAt,
    payload.expectedReturnAt,
  );
  const pricing = calculateOrderPricing({
    items: snapshotLines,
    rentalDays,
    orderType: 'ONLINE',
    paidAmount: 0,
    status: 'PENDING_DEPOSIT',
  });

  // Giữ chỗ 3 giờ: Sẵn sàng → Đang giữ chỗ (3.1.6 / 4.2.1)
  applyInventoryTransition(
    'HOLD_ONLINE',
    snapshotLines.map((line) => ({
      costumeId: line.costumeId,
      size: line.size,
      quantity: line.quantity,
    })),
  );

  const orderCode = `DT${String(mockDb.nextOrderSequence).padStart(6, '0')}`;
  const orderId = `order-${mockDb.nextOrderSequence}`;
  mockDb.nextOrderSequence += 1;

  const newOrder: RentalOrderRecord = {
    id: orderId,
    orderCode,
    orderType: 'ONLINE',
    status: 'PENDING_DEPOSIT',
    customerId: customer.id,
    customerCode: customer.customerCode,
    customerName: customer.fullName,
    customerPhone: customer.phone,
    pickupMethod: payload.pickupMethod,
    receiverName: payload.receiverName.trim(),
    receiverPhone: payload.receiverPhone.trim(),
    deliveryAddress:
      payload.pickupMethod === 'DELIVERY' ? payload.deliveryAddress.trim() : null,
    expectedPickupAt: payload.expectedPickupAt,
    expectedReturnAt: payload.expectedReturnAt,
    rentalDays: pricing.rentalDays,
    rentalSubtotal: pricing.rentalSubtotal,
    discount: pricing.discount,
    scheduleDeposit: pricing.scheduleDeposit,
    securityDeposit: pricing.securityDeposit,
    totalAmount: pricing.totalAmount,
    paidAmount: 0,
    remainingAmount: pricing.remainingAmount,
    holdExpiresAt: isoFromNowHours(HOLD_DURATION_HOURS),
    billImageUrl: null,
    reconciliationStatus: null,
    reconciliationNote: null,
    cancelReason: null,
    cancelledAt: null,
    createdByStaffCode: null,
    createdByStaffName: null,
    items: snapshotLines,
    actualHandoverAt: null,
    handoverByStaffCode: null,
    handoverByStaffName: null,
    actualReturnAt: null,
    returnByStaffCode: null,
    returnByStaffName: null,
    returnNote: null,
    createdAt: new Date().toISOString(),
  };

  mockDb.orders.unshift(newOrder);
  return { ...newOrder, items: newOrder.items.map((i) => ({ ...i })) };
}

/**
 * 4.1.6 – Xem danh sách "Đơn của tôi" (mọi trạng thái, mới tạo nhất lên trên, không phân trang).
 */
export async function getMyOrders(customerId: string): Promise<RentalOrderRecord[]> {
  await simulateNetworkDelay(150);
  sweepExpiredPendingDepositOrders();
  return mockDb.orders
    .filter((order) => order.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((order) => ({ ...order, items: order.items.map((i) => ({ ...i })) }));
}

/**
 * 4.1.7 – Xem chi tiết đơn của khách (chặn truy cập đơn của người khác bằng URL).
 */
export async function getMyOrderDetail(
  customerId: string,
  orderId: string,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay(140);
  sweepExpiredPendingDepositOrders();
  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
  }
  if (order.customerId !== customerId) {
    throw new ServiceError('FORBIDDEN', MESSAGES.customerPortal.orderAccessDenied);
  }
  return { ...order, items: order.items.map((i) => ({ ...i })) };
}

/**
 * 4.1.8 – Khách tự hủy đơn khi đang ở trạng thái Chờ cọc (chưa tải bill).
 * Chuyển sang Đã hủy ngay, ghi lý do "Khách tự hủy", trả lại số lượng giữ chỗ về Sẵn sàng, ghi nhật ký.
 */
export async function cancelMyPendingDepositOrder(
  customerId: string,
  orderId: string,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
  }
  if (order.customerId !== customerId) {
    throw new ServiceError('FORBIDDEN', MESSAGES.customerPortal.orderAccessDenied);
  }
  if (order.status !== 'PENDING_DEPOSIT' || order.billImageUrl) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerPortal.cancelNotPendingDepositError,
    );
  }

  // Trả số bộ đang giữ chỗ về Sẵn sàng (3.1.6 / 4.1.8 AC4.2)
  applyInventoryTransition(
    'RELEASE_HOLD',
    order.items.map((line) => ({
      costumeId: line.costumeId,
      size: line.size,
      quantity: line.quantity,
    })),
  );

  order.status = 'CANCELLED';
  order.cancelReason = MESSAGES.customerPortal.customerSelfCancelReason;
  order.cancelledBy = 'Khách hàng';
  order.cancelledAt = new Date().toISOString();
  order.holdExpiresAt = null;
  // AC 4.3.3 AC7.3 & Wireframe 4.1.7 mục 10: Đơn Đã hủy có Đã thu = 0 đ, Còn phải thanh toán = 0 đ
  order.paidAmount = 0;
  order.remainingAmount = 0;

  recordAuditLog({
    actorId: order.customerId,
    actorName: order.customerName,
    actorCode: order.customerCode,
    eventType: 'CUSTOMER_CANCEL_ORDER',
    target: order.orderCode,
    content: `Khách hàng ${order.customerName} (${order.customerCode}) tự hủy đơn ${order.orderCode} đang Chờ cọc. Lý do: Khách tự hủy.`,
  });

  return { ...order, items: order.items.map((i) => ({ ...i })) };
}
