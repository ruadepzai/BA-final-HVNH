import dayjs from 'dayjs';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PermissionKey } from '@/types/auth';
import type { PaginatedResult } from '@/types/common';
import type { RentalOrderRecord } from '@/types/handover';
import type {
  PaymentMethod,
  PaymentRecord,
  ReconciliationTransaction,
  ReconciliationTransactionStatus,
} from '@/types/payment';
import type { StaffAccount } from '@/types/staff';
import { parseStrictVietnameseDate } from '@/utils/date';
import { formatVndNumber, normalizeVietnameseText } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import {
  confirmOrderBookedInternal,
  sweepExpiredPendingDepositOrders,
} from './depositService';
import { mockDb } from './mockDb';

export const RECONCILIATION_PAGE_SIZE = 10; // Đồng bộ 10 dòng mỗi trang trên toàn hệ thống

function assertStaffPermission(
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

/**
 * Lấy danh sách khoản thu đã ghi nhận của 1 đơn (mới nhất trước – AC 5.1.1 AC4.3).
 */
export function getOrderPaymentsSync(orderId: string): PaymentRecord[] {
  return mockDb.payments
    .filter((p) => p.orderId === orderId)
    .sort((a, b) => new Date(b.collectedAt).getTime() - new Date(a.collectedAt).getTime())
    .map((p) => ({ ...p }));
}

export interface RecordPaymentPayload {
  orderId: string;
  amount: number;
  method: PaymentMethod;
}

export interface RecordPaymentResult {
  order: RentalOrderRecord;
  payment: PaymentRecord;
  payments: PaymentRecord[];
}

/**
 * 5.1.1 – Ghi nhận khoản thu trên đơn thuê:
 * - Chỉ vai trò có RECORD_PAYMENT (NV Kinh doanh, Kế toán, Thu ngân theo docs/04 R51).
 * - Không cho ghi nhận cho đơn Đã hủy hoặc đơn Online đang Chờ cọc / Chờ xác nhận.
 * - Kiểm tra số tiền nguyên > 0 & ≤ remainingAmount, hình thức Tiền mặt / Chuyển khoản.
 * - Cập nhật paidAmount & remainingAmount.
 * - Với đơn đặt trước tại quầy (COUNTER_PREORDER) đang Chờ cọc: nếu tổng thu ≥ scheduleDeposit → tự chuyển Đã đặt (4.2.6).
 * - Nếu hình thức Chuyển khoản tại quầy → tạo giao dịch Chưa đối soát ở 5.1.2 (không chặn đơn).
 */
export async function recordOrderPayment(
  callerId: string,
  payload: RecordPaymentPayload,
): Promise<RecordPaymentResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffPermission(callerId, 'RECORD_PAYMENT');
  const order = mockDb.orders.find((o) => o.id === payload.orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  if (order.status === 'CANCELLED') {
    throw new ServiceError('CONFLICT', MESSAGES.payments.cannotRecordCancelledError);
  }
  if (
    order.orderType === 'ONLINE' &&
    (order.status === 'PENDING_DEPOSIT' || order.status === 'PENDING_CONFIRMATION')
  ) {
    throw new ServiceError('CONFLICT', MESSAGES.payments.cannotRecordOnlinePendingError);
  }
  if (order.remainingAmount <= 0) {
    throw new ServiceError('CONFLICT', MESSAGES.payments.noRemainingReason);
  }

  const fieldErrors: Record<string, string> = {};
  if (typeof payload.amount !== 'number' || Number.isNaN(payload.amount)) {
    fieldErrors.amount = MESSAGES.payments.amountInvalid;
  } else if (!Number.isInteger(payload.amount)) {
    fieldErrors.amount = MESSAGES.payments.amountInvalid;
  } else if (payload.amount <= 0) {
    fieldErrors.amount = MESSAGES.payments.amountMustBePositive;
  } else if (payload.amount > order.remainingAmount) {
    fieldErrors.amount = MESSAGES.payments.amountExceedsRemaining;
  }

  if (payload.method !== 'CASH' && payload.method !== 'BANK_TRANSFER') {
    fieldErrors.method = MESSAGES.payments.methodRequired;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const nowIso = new Date().toISOString();
  const isPreorderDepositStage =
    order.orderType === 'COUNTER_PREORDER' && order.status === 'PENDING_DEPOSIT';

  let reconciliationId: string | null = null;
  if (payload.method === 'BANK_TRANSFER') {
    reconciliationId = `rec-${mockDb.nextReconciliationSequence++}`;
    mockDb.reconciliationTransactions.unshift({
      id: reconciliationId,
      orderId: order.id,
      orderCode: order.orderCode,
      source: 'COUNTER_TRANSFER',
      expectedAmount: payload.amount,
      transferContent: `${MESSAGES.orders.qr.transferContentPrefix} ${order.orderCode}`,
      billImageUrl: null,
      billUploadedAt: null,
      paymentMethod: 'BANK_TRANSFER',
      collectedByStaffName: `${caller.fullName} (${caller.employeeCode})`,
      collectedAt: nowIso,
      status: 'PENDING',
      reconciledByStaffId: null,
      reconciledByStaffCode: null,
      reconciledByStaffName: null,
      reconciledAt: null,
      note: null,
      createdAt: nowIso,
    });
  }

  const payment: PaymentRecord = {
    id: `pay-${mockDb.nextPaymentSequence++}`,
    orderId: order.id,
    orderCode: order.orderCode,
    amount: payload.amount,
    method: payload.method,
    collectedAt: nowIso,
    collectedByStaffId: caller.id,
    collectedByStaffCode: caller.employeeCode,
    collectedByStaffName: caller.fullName,
    isScheduleDeposit: isPreorderDepositStage,
    reconciliationId,
  };
  mockDb.payments.unshift(payment);

  order.paidAmount += payload.amount;
  order.remainingAmount = Math.max(0, order.totalAmount - order.paidAmount);

  recordAuditLog({
    actorId: caller.id,
    actorCode: caller.employeeCode,
    actorName: caller.fullName,
    eventType: 'RECORD_PAYMENT',
    target: order.orderCode,
    content: `Ghi nhận khoản thu ${formatVndNumber(payload.amount)} đ (${MESSAGES.payments.methodLabels[payload.method]}) cho đơn ${order.orderCode}. Còn phải thanh toán: ${formatVndNumber(order.remainingAmount)} đ.`,
  });

  // AC 5.1.1 AC5 & 4.2.6: Đơn đặt trước tại quầy ở Chờ cọc thu đủ cọc giữ lịch → tự chuyển Đã đặt
  if (isPreorderDepositStage && order.paidAmount >= order.scheduleDeposit) {
    confirmOrderBookedInternal(
      order,
      `Ghi nhận đủ cọc giữ lịch tại quầy (${MESSAGES.payments.methodLabels[payload.method]})`,
    );
  }

  return {
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
    payment: { ...payment },
    payments: getOrderPaymentsSync(order.id),
  };
}

export interface ReconciliationListFilter {
  keyword?: string;
  status?: ReconciliationTransactionStatus | 'ALL';
  date?: string;
  page?: number;
  pageSize?: number;
}

export interface ReconciliationListResult
  extends PaginatedResult<ReconciliationTransaction> {
  totalInSystem: number;
}

/**
 * 5.1.2 – Danh sách giao dịch cọc & chuyển khoản để đối soát:
 * - Quyền xem: VIEW_RECONCILIATION (Kế toán và Chủ cửa hàng — Chủ chỉ xem).
 * - Mới nhất trước, 20 dòng/trang, tìm mã đơn, lọc Trạng thái đối soát (mặc định PENDING ở UI), lọc Ngày.
 */
export async function getReconciliationList(
  callerId: string,
  filter: ReconciliationListFilter = {},
  options: { simulateError?: boolean } = {},
): Promise<ReconciliationListResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();
  assertStaffPermission(callerId, 'VIEW_RECONCILIATION');

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  if (rawKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
    throw new ServiceError('VALIDATION', MESSAGES.orders.keywordMaxError, {
      keyword: MESSAGES.orders.keywordMaxError,
    });
  }

  let parsedDate: dayjs.Dayjs | null = null;
  if (filter.date && filter.date.trim() !== '') {
    parsedDate = parseStrictVietnameseDate(filter.date);
    if (!parsedDate) {
      throw new ServiceError('VALIDATION', MESSAGES.validation.invalidDate, {
        date: MESSAGES.validation.invalidDate,
      });
    }
  }

  const normalizedKw = normalizeVietnameseText(rawKeyword);
  const totalInSystem = mockDb.reconciliationTransactions.length;

  const filtered = mockDb.reconciliationTransactions
    .filter((tx) => {
      if (filter.status && filter.status !== 'ALL' && tx.status !== filter.status) {
        return false;
      }
      if (normalizedKw && !normalizeVietnameseText(tx.orderCode).includes(normalizedKw)) {
        return false;
      }
      if (parsedDate) {
        const txDate = dayjs(tx.createdAt);
        if (!txDate.isSame(parsedDate, 'day')) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const pageSize = filter.pageSize ?? RECONCILIATION_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((tx) => ({ ...tx })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalInSystem,
  };
}

export interface ReconciliationDetailResult {
  transaction: ReconciliationTransaction;
  order: RentalOrderRecord;
}

export async function getReconciliationDetail(
  callerId: string,
  transactionId: string,
): Promise<ReconciliationDetailResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();
  assertStaffPermission(callerId, 'VIEW_RECONCILIATION');

  const tx = mockDb.reconciliationTransactions.find((t) => t.id === transactionId);
  if (!tx) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  const order = mockDb.orders.find((o) => o.id === tx.orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  return {
    transaction: { ...tx },
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
  };
}

export function getLatestReconciliationByOrderIdSync(
  orderId: string,
): ReconciliationTransaction | null {
  const matching = mockDb.reconciliationTransactions
    .filter((t) => t.orderId === orderId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return matching[0] ? { ...matching[0] } : null;
}

export interface ReconcileTransactionPayload {
  transactionId: string;
  result: 'MATCHED' | 'MISMATCHED';
  note?: string;
}

/**
 * 5.1.2 – Kế toán xác nhận kết quả đối soát (Khớp / Không khớp):
 * - Chỉ vai trò Kế toán (PERFORM_RECONCILIATION).
 * - Nếu đã MATCHED → báo "Giao dịch đã được đối soát."
 * - Nếu MATCHED:
 *   + Với ONLINE_BILL của đơn Chờ xác nhận: kiểm tra đơn vẫn ở Chờ xác nhận, cộng scheduleDeposit vào paidAmount,
 *     tạo PaymentRecord tương ứng, và tự chuyển đơn sang Đã đặt (4.2.6).
 *   + Với COUNTER_TRANSFER: chỉ đánh dấu đã đối soát (không cộng trùng tiền vì đã thu tại 5.1.1).
 * - Nếu MISMATCHED:
 *   + Bắt buộc ghi chú ≤ 500 ký tự (docs/04 STT 58: "Vui lòng nhập ghi chú.").
 *   + Đơn giữ nguyên Chờ xác nhận, không đổi tồn kho, không gửi thông báo tự động (docs/06 R14).
 */
export async function reconcileTransaction(
  callerId: string,
  payload: ReconcileTransactionPayload,
): Promise<ReconciliationDetailResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffPermission(callerId, 'PERFORM_RECONCILIATION');
  const tx = mockDb.reconciliationTransactions.find(
    (t) => t.id === payload.transactionId,
  );
  if (!tx) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  if (tx.status === 'MATCHED') {
    throw new ServiceError('CONFLICT', MESSAGES.reconciliation.alreadyReconciledError);
  }

  const order = mockDb.orders.find((o) => o.id === tx.orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  const nowIso = new Date().toISOString();

  if (payload.result === 'MISMATCHED') {
    // TODO(open-question): Bắt buộc ghi chú ≤ 500 ký tự theo docs/04 STT 58 & không gửi thông báo tự động theo docs/06 R14 (docs/OPEN_QUESTIONS.md mục 25).
    const trimmedNote = (payload.note ?? '').trim();
    if (!trimmedNote) {
      throw new ServiceError('VALIDATION', MESSAGES.reconciliation.mismatchNoteRequired, {
        note: MESSAGES.reconciliation.mismatchNoteRequired,
      });
    }
    if (trimmedNote.length > 500) {
      throw new ServiceError('VALIDATION', MESSAGES.reconciliation.mismatchNoteMax, {
        note: MESSAGES.reconciliation.mismatchNoteMax,
      });
    }

    tx.status = 'MISMATCHED';
    tx.note = trimmedNote;
    tx.reconciledByStaffId = caller.id;
    tx.reconciledByStaffCode = caller.employeeCode;
    tx.reconciledByStaffName = caller.fullName;
    tx.reconciledAt = nowIso;

    if (tx.source === 'ONLINE_BILL') {
      order.reconciliationStatus = 'MISMATCHED';
      order.reconciliationNote = trimmedNote;
    }

    recordAuditLog({
      actorId: caller.id,
      actorCode: caller.employeeCode,
      actorName: caller.fullName,
      eventType: 'RECONCILE_PAYMENT',
      target: order.orderCode,
      content: `Đối soát KHÔNG KHỚP giao dịch ${formatVndNumber(tx.expectedAmount)} đ của đơn ${order.orderCode}. Ghi chú: ${trimmedNote}`,
    });

    return {
      transaction: { ...tx },
      order: { ...order, items: order.items.map((i) => ({ ...i })) },
    };
  }

  // Nhánh MATCHED
  if (tx.source === 'ONLINE_BILL') {
    if (order.status !== 'PENDING_CONFIRMATION') {
      throw new ServiceError('CONFLICT', MESSAGES.deposit.notPendingConfirmationError);
    }

    tx.status = 'MATCHED';
    tx.note = null;
    tx.reconciledByStaffId = caller.id;
    tx.reconciledByStaffCode = caller.employeeCode;
    tx.reconciledByStaffName = caller.fullName;
    tx.reconciledAt = nowIso;

    order.reconciliationStatus = 'MATCHED';
    order.reconciliationNote = null;

    // Ghi nhận khoản thu cọc giữ lịch tương ứng để tổng đã thu & số còn phải thanh toán nhất quán (4.3.3 & 5.1.1)
    order.paidAmount += tx.expectedAmount;
    order.remainingAmount = Math.max(0, order.totalAmount - order.paidAmount);

    mockDb.payments.unshift({
      id: `pay-${mockDb.nextPaymentSequence++}`,
      orderId: order.id,
      orderCode: order.orderCode,
      amount: tx.expectedAmount,
      method: 'BANK_TRANSFER',
      collectedAt: nowIso,
      collectedByStaffId: caller.id,
      collectedByStaffCode: caller.employeeCode,
      collectedByStaffName: caller.fullName,
      isScheduleDeposit: true,
      reconciliationId: tx.id,
    });

    recordAuditLog({
      actorId: caller.id,
      actorCode: caller.employeeCode,
      actorName: caller.fullName,
      eventType: 'RECONCILE_PAYMENT',
      target: order.orderCode,
      content: `Đối soát KHỚP cọc giữ lịch ${formatVndNumber(tx.expectedAmount)} đ của đơn ${order.orderCode}.`,
    });

    // Tự động chuyển đơn sang Đã đặt + tồn kho Đang giữ chỗ → Đã để riêng + TB-K1 (4.2.6)
    confirmOrderBookedInternal(order, 'Đối soát Khớp bởi Kế toán');
  } else {
    // COUNTER_TRANSFER: tiền đã được cộng ở 5.1.1, Kế toán chỉ đánh dấu đã đối soát khớp với sao kê
    tx.status = 'MATCHED';
    tx.note = null;
    tx.reconciledByStaffId = caller.id;
    tx.reconciledByStaffCode = caller.employeeCode;
    tx.reconciledByStaffName = caller.fullName;
    tx.reconciledAt = nowIso;

    recordAuditLog({
      actorId: caller.id,
      actorCode: caller.employeeCode,
      actorName: caller.fullName,
      eventType: 'RECONCILE_PAYMENT',
      target: order.orderCode,
      content: `Đối soát KHỚP khoản chuyển khoản tại quầy ${formatVndNumber(tx.expectedAmount)} đ của đơn ${order.orderCode}.`,
    });
  }

  return {
    transaction: { ...tx },
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
  };
}
