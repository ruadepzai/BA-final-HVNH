import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { AuditLogEntry } from '@/types/auditLog';
import type { PermissionKey } from '@/types/auth';
import type { OrderStatus, PaginatedResult } from '@/types/common';
import type { CustomerProfile } from '@/types/customer';
import type { PickupMethod, RentalOrderRecord } from '@/types/handover';
import type {
  CancelRequestRecord,
  PaymentRecord,
  ReconciliationTransaction,
} from '@/types/payment';
import type { StaffAccount } from '@/types/staff';
import { isoFromNowHours, parseStrictVietnameseDate } from '@/utils/date';
import {
  HOLD_DURATION_HOURS,
  calculateOrderPricing,
  calculateRentalDays,
  validateRentalDateTimeRange,
} from '@/utils/pricing';
import { normalizeVietnameseText } from '@/utils/string';
import {
  MAX_SEARCH_KEYWORD_LENGTH,
  validateStaffFullName,
  validateVietnamesePhone,
} from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { getLatestCancelRequestByOrderIdSync } from './cancelApprovalService';
import { applyInventoryTransition } from './costumeService';
import { checkMultipleLinesStock } from './customerCatalogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { sweepExpiredPendingDepositOrders } from './depositService';
import { mockDb } from './mockDb';
import {
  getLatestReconciliationByOrderIdSync,
  getOrderPaymentsSync,
} from './paymentService';

export const INTERNAL_ORDER_PAGE_SIZE = 10; // Đồng bộ 10 dòng mỗi trang trên toàn hệ thống

function assertStaffWithPermission(
  callerId: string,
  permission: PermissionKey,
): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, permission)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

export type OrderDateFilterField = 'PICKUP' | 'RETURN';

export interface InternalOrderListFilter {
  keyword?: string;
  status?: OrderStatus | 'ALL';
  dateField?: OrderDateFilterField;
  fromDate?: string;
  toDate?: string;
  pickupDateOnly?: string;
  returnDateOnly?: string;
  page?: number;
  pageSize?: number;
}

export interface InternalOrderListResult extends PaginatedResult<RentalOrderRecord> {
  totalInSystem: number;
}

/**
 * 4.3.4 – Tìm kiếm & lọc danh sách đơn thuê nội bộ:
 * - Sắp theo thời điểm nhận tăng dần (nhận sớm hiện trước).
 * - Lọc Từ ngày / Đến ngày trên ngày nhận HOẶC ngày trả (AC 4.3.4 AC2.4 & AC3.3).
 * - Hỗ trợ điều kiện lọc sẵn từ thông báo 7.1.2 (pickupDateOnly / returnDateOnly / status).
 */
export async function getInternalOrderList(
  callerId: string,
  filter: InternalOrderListFilter = {},
  options: { simulateError?: boolean } = {},
): Promise<InternalOrderListResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();
  assertStaffWithPermission(callerId, 'VIEW_ORDERS');

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  if (rawKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
    throw new ServiceError('VALIDATION', MESSAGES.orders.keywordMaxError, {
      keyword: MESSAGES.orders.keywordMaxError,
    });
  }

  let parsedFrom: dayjs.Dayjs | null = null;
  let parsedTo: dayjs.Dayjs | null = null;

  if (filter.fromDate && filter.fromDate.trim() !== '') {
    parsedFrom = parseStrictVietnameseDate(filter.fromDate);
    if (!parsedFrom) {
      throw new ServiceError('VALIDATION', MESSAGES.validation.invalidDate, {
        fromDate: MESSAGES.validation.invalidDate,
      });
    }
  }
  if (filter.toDate && filter.toDate.trim() !== '') {
    parsedTo = parseStrictVietnameseDate(filter.toDate);
    if (!parsedTo) {
      throw new ServiceError('VALIDATION', MESSAGES.validation.invalidDate, {
        toDate: MESSAGES.validation.invalidDate,
      });
    }
  }
  if (parsedFrom && parsedTo && parsedTo.isBefore(parsedFrom, 'day')) {
    throw new ServiceError('VALIDATION', MESSAGES.validation.toDateBeforeFromDate, {
      toDate: MESSAGES.validation.toDateBeforeFromDate,
    });
  }

  const normalizedKw = normalizeVietnameseText(rawKeyword);
  const totalInSystem = mockDb.orders.length;

  const filtered = mockDb.orders
    .filter((order) => {
      if (filter.status && filter.status !== 'ALL' && order.status !== filter.status) {
        return false;
      }

      if (normalizedKw) {
        const matchCode = normalizeVietnameseText(order.orderCode).includes(normalizedKw);
        const matchName = normalizeVietnameseText(order.customerName).includes(normalizedKw);
        const matchPhone = normalizeVietnameseText(order.customerPhone).includes(normalizedKw);
        if (!matchCode && !matchName && !matchPhone) return false;
      }

      const pickupDay = dayjs(order.expectedPickupAt);
      const returnDay = dayjs(order.expectedReturnAt);

      if (filter.pickupDateOnly) {
        const target = parseStrictVietnameseDate(filter.pickupDateOnly);
        if (target && !pickupDay.isSame(target, 'day')) return false;
      }

      if (filter.returnDateOnly) {
        const target = parseStrictVietnameseDate(filter.returnDateOnly);
        if (target && !returnDay.isSame(target, 'day')) return false;
      }

      if (parsedFrom || parsedTo) {
        const inRange = (d: dayjs.Dayjs): boolean => {
          if (parsedFrom && d.isBefore(parsedFrom, 'day')) return false;
          if (parsedTo && d.isAfter(parsedTo, 'day')) return false;
          return true;
        };
        const targetDate = filter.dateField === 'RETURN' ? returnDay : pickupDay;
        if (!inRange(targetDate)) return false;
      }

      return true;
    })
    // AC 4.3.4 AC2.2: Sắp theo thời điểm nhận tăng dần (đơn nhận sớm hiện trước)
    .sort(
      (a, b) =>
        dayjs(a.expectedPickupAt).valueOf() - dayjs(b.expectedPickupAt).valueOf(),
    );

  const pageSize = filter.pageSize ?? INTERNAL_ORDER_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  return {
    items: filtered
      .slice(startIndex, startIndex + pageSize)
      .map((o) => ({ ...o, items: o.items.map((i) => ({ ...i })) })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalInSystem,
  };
}

export interface InternalOrderDetailResult {
  order: RentalOrderRecord;
  history: AuditLogEntry[];
  payments: PaymentRecord[];
  latestCancelRequest: CancelRequestRecord | null;
  latestReconciliation: ReconciliationTransaction | null;
}

/**
 * 4.3.5 – Xem chi tiết đơn thuê nội bộ kèm Lịch sử đơn từ nhật ký thao tác (2.1.2),
 * danh sách khoản thu (5.1.1), trạng thái đối soát (5.1.2) và đề xuất hủy (4.4.2–4.4.3).
 */
export async function getInternalOrderDetail(
  callerId: string,
  orderId: string,
): Promise<InternalOrderDetailResult> {
  await simulateNetworkDelay(150);
  sweepExpiredPendingDepositOrders();
  assertStaffWithPermission(callerId, 'VIEW_ORDERS');

  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
  }

  const history = mockDb.auditLogs
    .filter((entry) => entry.target === order.orderCode)
    .sort((a, b) => dayjs(b.timestamp).valueOf() - dayjs(a.timestamp).valueOf());

  return {
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
    history,
    payments: getOrderPaymentsSync(order.id),
    latestCancelRequest: getLatestCancelRequestByOrderIdSync(order.id),
    latestReconciliation: getLatestReconciliationByOrderIdSync(order.id),
  };
}

/**
 * 4.3.1 AC2 – Tìm khách hàng có sẵn theo SĐT (10 chữ số bắt đầu bằng 0).
 */
export async function findCustomerByPhone(
  callerId: string,
  phone: string,
): Promise<CustomerProfile | null> {
  await simulateNetworkDelay(140);
  assertStaffWithPermission(callerId, 'CREATE_COUNTER_ORDER');

  const trimmed = phone.trim();
  const phoneErr = validateVietnamesePhone(trimmed);
  if (phoneErr) {
    throw new ServiceError('VALIDATION', phoneErr, { phone: phoneErr });
  }

  const found = mockDb.customers.find((c) => c.phone === trimmed);
  return found ? { ...found } : null;
}

export interface CreateCounterOrderPayload {
  orderMode: 'COUNTER_PREORDER' | 'COUNTER_DIRECT';
  customerSelection:
    | { type: 'EXISTING'; customerId: string }
    | { type: 'NEW'; fullName: string; phone: string; address: string };
  items: { costumeId: string; size: string; quantity: number }[];
  expectedPickupAt: string;
  expectedReturnAt: string;
  pickupMethod: PickupMethod;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
}

/**
 * 4.3.1 (Đặt trước tại quầy) & 4.3.2 (Thuê trực tiếp tại quầy):
 * - Đặt trước: tạo trạng thái Chờ cọc, giữ chỗ 3h (HOLD_ONLINE), sinh QR, KHÔNG bị giới hạn 1 đơn Chờ cọc.
 * - Thuê trực tiếp: tạo thẳng Đã đặt, không giữ chỗ 3h, không QR, không cọc giữ lịch, chuyển Sẵn sàng → Đã để riêng (RESERVE_COUNTER).
 */
export async function createCounterOrder(
  callerId: string,
  payload: CreateCounterOrderPayload,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay();
  const caller = assertStaffWithPermission(callerId, 'CREATE_COUNTER_ORDER');

  const fieldErrors: Record<string, string> = {};
  let customer: CustomerProfile | undefined;

  if (payload.customerSelection.type === 'EXISTING') {
    const existingCustomerId = payload.customerSelection.customerId;
    customer = mockDb.customers.find((c) => c.id === existingCustomerId);
    if (!customer) {
      throw new ServiceError('VALIDATION', MESSAGES.orders.create.customerNotFound);
    }
  } else {
    const newCus = payload.customerSelection;
    const nameErr = validateStaffFullName(newCus.fullName);
    if (nameErr) fieldErrors.customerFullName = nameErr;

    const phoneErr = validateVietnamesePhone(newCus.phone);
    if (phoneErr) fieldErrors.customerPhone = phoneErr;

    if (!phoneErr) {
      const existingByPhone = mockDb.customers.find(
        (c) => c.phone === newCus.phone.trim(),
      );
      if (existingByPhone) {
        fieldErrors.customerPhone = MESSAGES.orders.create.duplicateCustomerPhone(
          existingByPhone.customerCode,
          existingByPhone.fullName,
        );
      }
    }
  }

  if (!payload.items || payload.items.length === 0) {
    fieldErrors.items = MESSAGES.orders.validation.atLeastOneItem;
  }

  const timeErrors = validateRentalDateTimeRange(
    payload.expectedPickupAt,
    payload.expectedReturnAt,
    { allowCurrentMinute: payload.orderMode === 'COUNTER_DIRECT' },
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

  const receiverNameErr = validateStaffFullName(payload.receiverName);
  if (receiverNameErr) {
    fieldErrors.receiverName = MESSAGES.orders.validation.receiverNameInvalid;
  }

  const receiverPhoneErr = validateVietnamesePhone(payload.receiverPhone);
  if (receiverPhoneErr) {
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

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  // Kiểm tra tồn kho từng dòng (4.1.4 AC4)
  const stockErrors = checkMultipleLinesStock(payload.items);
  if (Object.keys(stockErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(stockErrors)[0], stockErrors);
  }

  // Nếu là khách mới, tạo hồ sơ khách độc lập (không cần tài khoản đăng nhập)
  if (!customer && payload.customerSelection.type === 'NEW') {
    const createdCustomer: CustomerProfile = {
      id: `cus-${mockDb.nextCustomerSequence}`,
      customerCode: `KH${String(mockDb.nextCustomerSequence).padStart(4, '0')}`,
      fullName: payload.customerSelection.fullName.trim(),
      phone: payload.customerSelection.phone.trim(),
      address: payload.customerSelection.address.trim(),
      hasLoginAccount: false,
      customerType: 'INDIVIDUAL',
      internalNote: '',
      idVerified: false,
      passwordHash: null,
      passwordSalt: null,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };
    mockDb.nextCustomerSequence += 1;
    mockDb.customers.push(createdCustomer);
    customer = createdCustomer;
  }

  if (!customer) {
    throw new ServiceError('VALIDATION', MESSAGES.orders.create.customerNotFound);
  }

  const snapshotLines = payload.items.map((item, idx) => {
    const model = mockDb.costumeModels.find((c) => c.id === item.costumeId);
    if (!model) {
      throw new ServiceError('NOT_FOUND', 'Không tìm thấy mẫu trang phục.');
    }
    return {
      id: `line-${mockDb.nextOrderSequence}-${idx + 1}`,
      costumeId: model.id,
      costumeCode: model.code,
      costumeName: model.name,
      size: item.size,
      quantity: item.quantity,
      unitPricePerDay: model.pricePerDay,
      unitDeposit: model.depositAmount,
      isAccessory: model.category === 'ACCESSORY',
      thumbnailUrl: model.images[0]?.url,
    };
  });

  const isDirect = payload.orderMode === 'COUNTER_DIRECT';
  const nextStatus: OrderStatus = isDirect ? 'BOOKED' : 'PENDING_DEPOSIT';
  const rentalDays = calculateRentalDays(
    payload.expectedPickupAt,
    payload.expectedReturnAt,
  );
  const pricing = calculateOrderPricing({
    items: snapshotLines,
    rentalDays,
    orderType: payload.orderMode,
    paidAmount: 0,
    status: nextStatus,
  });

  // Cập nhật tồn kho tự động theo 3.1.6:
  // - Đặt trước tại quầy (Chờ cọc): Sẵn sàng → Đang giữ chỗ
  // - Thuê trực tiếp tại quầy (Đã đặt): Sẵn sàng → Đã để riêng (không qua Đang giữ chỗ)
  applyInventoryTransition(
    isDirect ? 'RESERVE_COUNTER' : 'HOLD_ONLINE',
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
    orderType: payload.orderMode,
    status: nextStatus,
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
    holdExpiresAt: isDirect ? null : isoFromNowHours(HOLD_DURATION_HOURS),
    billImageUrl: null,
    reconciliationStatus: null,
    reconciliationNote: null,
    cancelReason: null,
    cancelledAt: null,
    createdByStaffCode: caller.employeeCode,
    createdByStaffName: caller.fullName,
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

  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'CREATE_ORDER',
    target: newOrder.orderCode,
    content: `Tạo ${MESSAGES.orders.orderTypeLabels[newOrder.orderType]} ${newOrder.orderCode} cho khách ${customer.fullName} (${customer.customerCode}).`,
  });

  return { ...newOrder, items: newOrder.items.map((i) => ({ ...i })) };
}
