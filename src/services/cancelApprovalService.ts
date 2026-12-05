import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PaginatedResult } from '@/types/common';
import type { RentalOrderRecord } from '@/types/handover';
import type { CancelRequestRecord, CancelRequestStatus } from '@/types/payment';
import type { StaffAccount } from '@/types/staff';
import { normalizeVietnameseText } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { applyInventoryTransition } from './costumeService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { sweepExpiredPendingDepositOrders } from './depositService';
import { mockDb } from './mockDb';
import {
  pushCustomerNotification,
  pushInternalNotification,
} from './notificationHooks';

export const CANCEL_REQUEST_PAGE_SIZE = 10; // Đồng bộ 10 dòng mỗi trang trên toàn hệ thống

/**
 * Kiểm tra thẩm quyền duyệt yêu cầu hủy đơn kinh doanh (4.4.3):
 * Theo docs/04 R49–R50: Chủ cửa hàng và Trưởng bộ phận Kinh doanh.
 * Trưởng bộ phận khác (Kho, Chăm sóc trang phục) không thuộc thẩm quyền duyệt yêu cầu hủy đơn kinh doanh (AC 4.4.3 AC1.1 & AC1.4).
 */
export function isSalesCancelApprover(
  staff: Pick<StaffAccount, 'department' | 'role'> | null | undefined,
): boolean {
  if (!staff) return false;
  if (staff.role === 'OWNER') return true;
  if (staff.role === 'DEPARTMENT_HEAD' && staff.department === 'SALES_CS') return true;
  return false;
}

function assertStaffActive(callerId: string): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  return caller;
}

export function getLatestCancelRequestByOrderIdSync(
  orderId: string,
): CancelRequestRecord | null {
  const list = mockDb.cancelRequests
    .filter((req) => req.orderId === orderId)
    .sort((a, b) => new Date(b.proposedAt).getTime() - new Date(a.proposedAt).getTime());
  return list[0] ? { ...list[0] } : null;
}

export function getPendingCancelRequestCountSync(): number {
  return mockDb.cancelRequests.filter((req) => req.status === 'PENDING').length;
}

/**
 * 4.4.2 – Đề xuất hủy đơn (Chờ xác nhận hoặc Đã đặt chưa giao):
 * - Quyền: PROPOSE_CANCEL_ORDER (Chủ cửa hàng, Trưởng bộ phận Kinh doanh, NV Kinh doanh theo docs/04 R49).
 * - Lý do bắt buộc, tối đa 500 ký tự.
 * - Đơn phải ở Chờ xác nhận hoặc Đã đặt (docs/04 STT 50 & AC 4.3.5) và chưa có đề xuất Chờ duyệt.
 * - Giữ nguyên trạng thái đơn & tồn kho; gửi TB-N2 cho Trưởng BP Kinh doanh & Chủ cửa hàng; ghi nhật ký PROPOSE_CANCEL_ORDER.
 */
export async function proposeCancelOrder(
  callerId: string,
  orderId: string,
  reason: string,
): Promise<CancelRequestRecord> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffActive(callerId);
  if (!hasPermission(caller.department, caller.role, 'PROPOSE_CANCEL_ORDER')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  // TODO(open-question): Cho phép cả Chờ xác nhận & Đã đặt theo docs/04 STT 50 & AC 4.3.5 (docs/OPEN_QUESTIONS.md mục 21).
  if (order.status !== 'PENDING_CONFIRMATION' && order.status !== 'BOOKED') {
    throw new ServiceError(
      'CONFLICT',
      MESSAGES.cancelApproval.invalidStatusForProposeError,
    );
  }

  const existingPending = mockDb.cancelRequests.find(
    (req) => req.orderId === order.id && req.status === 'PENDING',
  );
  if (existingPending) {
    throw new ServiceError('CONFLICT', MESSAGES.cancelApproval.alreadyPendingError);
  }

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new ServiceError('VALIDATION', MESSAGES.cancelApproval.proposeReasonRequired, {
      reason: MESSAGES.cancelApproval.proposeReasonRequired,
    });
  }
  if (trimmedReason.length > 500) {
    throw new ServiceError('VALIDATION', MESSAGES.cancelApproval.proposeReasonMax, {
      reason: MESSAGES.cancelApproval.proposeReasonMax,
    });
  }

  const nowIso = new Date().toISOString();
  const request: CancelRequestRecord = {
    id: `cancel-req-${mockDb.nextCancelRequestSequence++}`,
    orderId: order.id,
    orderCode: order.orderCode,
    orderStatusAtRequest: order.status,
    customerName: order.customerName,
    scheduleDepositPaid: order.paidAmount,
    reason: trimmedReason,
    status: 'PENDING',
    proposedByStaffId: caller.id,
    proposedByStaffCode: caller.employeeCode,
    proposedByStaffName: caller.fullName,
    proposedAt: nowIso,
    reviewedByStaffId: null,
    reviewedByStaffCode: null,
    reviewedByStaffName: null,
    reviewedAt: null,
    reviewReason: null,
    depositHandlingNote: null,
  };

  mockDb.cancelRequests.unshift(request);

  // AC-7.1.2-03.2 (ĐX-25): Không gửi TB-N2 cho chính người đề xuất nếu người đó là Chủ cửa hàng hoặc Trưởng BP Kinh doanh
  const tbN2Targets: Array<'OWNER' | 'SALES_HEAD'> = [];
  if (caller.role !== 'OWNER') {
    tbN2Targets.push('OWNER');
  }
  if (!(caller.role === 'DEPARTMENT_HEAD' && caller.department === 'SALES_CS')) {
    tbN2Targets.push('SALES_HEAD');
  }

  if (tbN2Targets.length > 0) {
    pushInternalNotification(tbN2Targets, {
      code: 'TB-N2',
      title: MESSAGES.deposit.tbN2Title,
      content: MESSAGES.deposit.tbN2Content(order.orderCode, trimmedReason),
      targetPath: `/admin/orders?tab=cancel-requests&requestId=${request.id}`,
      dedupKey: `TB-N2:${request.id}`,
    });
  }

  recordAuditLog({
    actorId: caller.id,
    actorCode: caller.employeeCode,
    actorName: caller.fullName,
    eventType: 'PROPOSE_CANCEL_ORDER',
    target: order.orderCode,
    content: `Đề xuất hủy đơn ${order.orderCode}. Lý do: ${trimmedReason}`,
  });

  return { ...request };
}

export interface CancelRequestListFilter {
  keyword?: string;
  status?: CancelRequestStatus | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface CancelRequestListResult extends PaginatedResult<CancelRequestRecord> {
  totalInSystem: number;
  pendingCount: number;
}

/**
 * 4.4.3 – Danh sách yêu cầu hủy đơn (chỉ Chủ cửa hàng và Trưởng bộ phận Kinh doanh).
 */
export async function getCancelRequestList(
  callerId: string,
  filter: CancelRequestListFilter = {},
): Promise<CancelRequestListResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffActive(callerId);
  if (!isSalesCancelApprover(caller)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const rawKeyword = filter.keyword ?? '';
  if (rawKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
    throw new ServiceError('VALIDATION', MESSAGES.orders.keywordMaxError, {
      keyword: MESSAGES.orders.keywordMaxError,
    });
  }

  const normalizedKw = normalizeVietnameseText(rawKeyword);
  const totalInSystem = mockDb.cancelRequests.length;
  const pendingCount = mockDb.cancelRequests.filter((r) => r.status === 'PENDING').length;

  const filtered = mockDb.cancelRequests
    .filter((req) => {
      if (filter.status && filter.status !== 'ALL' && req.status !== filter.status) {
        return false;
      }
      if (normalizedKw) {
        const hay = `${req.orderCode} ${req.customerName} ${req.proposedByStaffName}`;
        if (!normalizeVietnameseText(hay).includes(normalizedKw)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => new Date(b.proposedAt).getTime() - new Date(a.proposedAt).getTime());

  const pageSize = filter.pageSize ?? CANCEL_REQUEST_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map((r) => ({ ...r })),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalInSystem,
    pendingCount,
  };
}

export interface CancelRequestDetailResult {
  request: CancelRequestRecord;
  order: RentalOrderRecord;
}

export async function getCancelRequestDetail(
  callerId: string,
  requestId: string,
): Promise<CancelRequestDetailResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffActive(callerId);
  if (!isSalesCancelApprover(caller)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const request = mockDb.cancelRequests.find((r) => r.id === requestId);
  if (!request) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  const order = mockDb.orders.find((o) => o.id === request.orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  return {
    request: { ...request },
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
  };
}

export interface ReviewCancelRequestPayload {
  requestId: string;
  decision: 'APPROVED' | 'REJECTED';
  reviewReason: string;
  depositHandlingNote?: string;
}

/**
 * 4.4.3 – Duyệt hoặc Từ chối yêu cầu hủy đơn:
 * - Quyền: Chủ cửa hàng & Trưởng bộ phận Kinh doanh (ai duyệt trước xong trước — docs/04 R49–R50).
 * - Yêu cầu không còn PENDING → báo "Yêu cầu đã được xử lý." (docs/04 STT 51).
 * - Bắt buộc lý do (≤ 500 ký tự) trên cả Duyệt & Từ chối (docs/04 STT 51).
 * - Khi Duyệt đơn đã có cọc giữ lịch (paidAmount > 0): bắt buộc Ghi chú xử lý cọc ≤ 500 ký tự (docs/04 STT 52).
 * - Duyệt thành công → đơn sang CANCELLED, trả tồn kho (RELEASE_HOLD nếu PENDING_CONFIRMATION, CANCEL_BOOKED nếu BOOKED),
 *   gửi TB-K3 cho khách có tài khoản, ghi nhật ký APPROVE_CANCEL_ORDER.
 * - Từ chối → giữ nguyên đơn & tồn kho, ghi nhật ký REJECT_CANCEL_ORDER.
 */
export async function reviewCancelRequest(
  callerId: string,
  payload: ReviewCancelRequestPayload,
): Promise<CancelRequestDetailResult> {
  await simulateNetworkDelay();
  sweepExpiredPendingDepositOrders();

  const caller = assertStaffActive(callerId);
  if (!isSalesCancelApprover(caller)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const request = mockDb.cancelRequests.find((r) => r.id === payload.requestId);
  if (!request) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  if (request.status !== 'PENDING') {
    throw new ServiceError('CONFLICT', MESSAGES.cancelApproval.alreadyProcessedError);
  }

  const order = mockDb.orders.find((o) => o.id === request.orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  const trimmedReviewReason = payload.reviewReason.trim();
  const fieldErrors: Record<string, string> = {};

  if (!trimmedReviewReason) {
    fieldErrors.reviewReason =
      payload.decision === 'REJECTED'
        ? MESSAGES.cancelApproval.rejectReasonRequired
        : MESSAGES.cancelApproval.approveReasonRequired;
  } else if (trimmedReviewReason.length > 500) {
    fieldErrors.reviewReason = MESSAGES.cancelApproval.proposeReasonMax;
  }

  const hasPaidDeposit = order.paidAmount > 0;
  const trimmedDepositNote = (payload.depositHandlingNote ?? '').trim();

  if (payload.decision === 'APPROVED') {
    if (order.status !== 'PENDING_CONFIRMATION' && order.status !== 'BOOKED') {
      throw new ServiceError('CONFLICT', MESSAGES.cancelApproval.alreadyProcessedError);
    }
    // TODO(open-question): Bắt buộc Ghi chú xử lý cọc khi đơn đã có cọc theo docs/04 STT 52 (docs/OPEN_QUESTIONS.md mục 22).
    if (hasPaidDeposit && !trimmedDepositNote) {
      fieldErrors.depositHandlingNote = MESSAGES.cancelApproval.depositHandlingRequired;
    } else if (trimmedDepositNote.length > 500) {
      fieldErrors.depositHandlingNote = MESSAGES.cancelApproval.depositHandlingMax;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const nowIso = new Date().toISOString();

  if (payload.decision === 'REJECTED') {
    request.status = 'REJECTED';
    request.reviewedByStaffId = caller.id;
    request.reviewedByStaffCode = caller.employeeCode;
    request.reviewedByStaffName = caller.fullName;
    request.reviewedAt = nowIso;
    request.reviewReason = trimmedReviewReason;

    recordAuditLog({
      actorId: caller.id,
      actorCode: caller.employeeCode,
      actorName: caller.fullName,
      eventType: 'REJECT_CANCEL_ORDER',
      target: order.orderCode,
      content: `Từ chối đề xuất hủy đơn ${order.orderCode}. Lý do: ${trimmedReviewReason}`,
    });

    return {
      request: { ...request },
      order: { ...order, items: order.items.map((i) => ({ ...i })) },
    };
  }

  // Nhánh APPROVED: trả tồn kho theo trạng thái hiện tại của đơn
  const transitionKind =
    order.status === 'PENDING_CONFIRMATION' ? 'RELEASE_HOLD' : 'CANCEL_BOOKED';

  applyInventoryTransition(
    transitionKind,
    order.items.map((item) => ({
      costumeId: item.costumeId,
      size: item.size,
      quantity: item.quantity,
    })),
  );

  order.status = 'CANCELLED';
  order.holdExpiresAt = null;
  order.cancelReason = request.reason;
  order.cancelledBy = `${caller.fullName} (${caller.employeeCode})`;
  order.cancelledAt = nowIso;
  order.remainingAmount = 0;

  request.status = 'APPROVED';
  request.reviewedByStaffId = caller.id;
  request.reviewedByStaffCode = caller.employeeCode;
  request.reviewedByStaffName = caller.fullName;
  request.reviewedAt = nowIso;
  request.reviewReason = trimmedReviewReason;
  request.depositHandlingNote = trimmedDepositNote || null;

  pushCustomerNotification(order.customerId, {
    code: 'TB-K3',
    title: MESSAGES.deposit.tbK3Title,
    content: MESSAGES.deposit.tbK3Content(order.orderCode, request.reason),
    targetPath: `/my-orders/${order.id}`,
    dedupKey: `TB-K3:${order.id}:${request.id}`,
  });

  recordAuditLog({
    actorId: caller.id,
    actorCode: caller.employeeCode,
    actorName: caller.fullName,
    eventType: 'APPROVE_CANCEL_ORDER',
    target: order.orderCode,
    content: `Duyệt hủy đơn ${order.orderCode}. Lý do duyệt: ${trimmedReviewReason}${
      trimmedDepositNote ? `. Xử lý cọc: ${trimmedDepositNote}` : ''
    }`,
  });

  return {
    request: { ...request },
    order: { ...order, items: order.items.map((i) => ({ ...i })) },
  };
}
