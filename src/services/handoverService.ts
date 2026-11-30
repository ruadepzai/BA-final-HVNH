import { MAX_RETURN_NOTE_LENGTH } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PermissionKey } from '@/types/auth';
import type { ConfirmReturnPayload, RentalOrderRecord } from '@/types/handover';
import type { StaffAccount } from '@/types/staff';
import { formatDateTime } from '@/utils/date';
import { recordAuditLog } from './auditLogService';
import { applyInventoryTransition } from './costumeService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

function assertCaller(callerId: string, permission: PermissionKey): StaffAccount {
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

function cloneOrder(order: RentalOrderRecord): RentalOrderRecord {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
  };
}

/**
 * Danh sách đơn thuê mẫu phục vụ truy cập vào màn Chi tiết đơn & Module 6.1.
 */
export async function getOrdersForHandoverDemo(
  callerId: string,
): Promise<RentalOrderRecord[]> {
  await simulateNetworkDelay(160);
  assertCaller(callerId, 'VIEW_ORDERS');
  return mockDb.orders.map(cloneOrder);
}

export async function getOrderDetailById(
  callerId: string,
  orderId: string,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay(140);
  assertCaller(callerId, 'VIEW_ORDERS');
  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
  }
  return cloneOrder(order);
}

// Khóa xử lý theo orderId nhằm chống bấm lặp đồng thời (AC 6.1.1 AC5 & AC 6.1.2 AC5)
const inFlightOrderLocks = new Set<string>();

/**
 * 6.1.1 & 6.1.3 (Nhánh A) – Xác nhận giao trang phục:
 * - Kiểm tra quyền NV Kho / Trưởng BP Kho.
 * - Kiểm tra đơn đang ở trạng thái Đã đặt và Còn phải thanh toán === 0.
 * - Giao dịch nguyên tử (6.1.3): Đã đặt → Đang thuê, Đã để riêng → Đang cho thuê, lưu Giờ giao thực tế + ghi nhật ký.
 */
export async function confirmOrderHandover(
  callerId: string,
  orderId: string,
): Promise<RentalOrderRecord> {
  if (inFlightOrderLocks.has(orderId)) {
    const current = mockDb.orders.find((o) => o.id === orderId);
    if (current) return cloneOrder(current);
  }
  inFlightOrderLocks.add(orderId);

  try {
    await simulateNetworkDelay();
    const caller = assertCaller(callerId, 'CONFIRM_HANDOVER');

    const order = mockDb.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
    }

    if (order.status !== 'BOOKED') {
      throw new ServiceError('VALIDATION', MESSAGES.handover.notBookedError);
    }

    if (order.remainingAmount > 0) {
      throw new ServiceError('VALIDATION', MESSAGES.handover.blockedPaymentWarning);
    }

    const orderSnapshot = cloneOrder(order);
    const handoverAtIso = new Date().toISOString();

    try {
      // 6.1.3 AC2: Chuyển Đã để riêng → Đang cho thuê
      applyInventoryTransition(
        'HANDOVER',
        order.items.map((item) => ({
          costumeId: item.costumeId,
          size: item.size,
          quantity: item.quantity,
        })),
      );

      order.status = 'RENTING';
      order.actualHandoverAt = handoverAtIso;
      order.handoverByStaffCode = caller.employeeCode;
      order.handoverByStaffName = caller.fullName;
    } catch {
      // Hoàn tác trạng thái đơn nếu đồng bộ thất bại (AC 6.1.3 AC1.3)
      Object.assign(order, orderSnapshot);
      throw new ServiceError('LOAD_ERROR', MESSAGES.handover.atomicFailureError);
    }

    recordAuditLog({
      actorId: caller.id,
      actorName: caller.fullName,
      actorCode: caller.employeeCode,
      eventType: 'CONFIRM_HANDOVER',
      target: order.orderCode,
      content: `Xác nhận giao trang phục đơn ${order.orderCode} lúc ${formatDateTime(handoverAtIso)}. Trạng thái: Đã đặt → Đang thuê.`,
    });

    return cloneOrder(order);
  } finally {
    inFlightOrderLocks.delete(orderId);
  }
}

/**
 * 6.1.2 & 6.1.3 (Nhánh B) – Xác nhận nhận lại trang phục:
 * - GĐ1 theo AC 6.1.2: Chỉ nhập Ghi chú không bắt buộc (<= 500 ký tự); chuyển toàn bộ SL từ Đang cho thuê → Đang xử lý.
 * - Tầng service hỗ trợ sẵn tham số tùy chọn lineConditions (nhánh Mất trừ Tổng SL theo AC 6.1.3 AC4) cho GĐ2.
 * - TODO(open-question): Xem docs/OPEN_QUESTIONS.md mục 12 về mâu thuẫn AC 6.1.2 vs docs/04 & AC 6.1.3.
 */
export async function confirmOrderReturn(
  callerId: string,
  payload: ConfirmReturnPayload,
): Promise<RentalOrderRecord> {
  if (inFlightOrderLocks.has(payload.orderId)) {
    const current = mockDb.orders.find((o) => o.id === payload.orderId);
    if (current) return cloneOrder(current);
  }
  inFlightOrderLocks.add(payload.orderId);

  try {
    await simulateNetworkDelay();
    const caller = assertCaller(callerId, 'CONFIRM_RETURN');

    const order = mockDb.orders.find((o) => o.id === payload.orderId);
    if (!order) {
      throw new ServiceError('NOT_FOUND', 'Không tìm thấy đơn thuê.');
    }

    if (order.status !== 'RENTING') {
      throw new ServiceError('VALIDATION', MESSAGES.handover.notRentingError);
    }

    if (payload.returnNote.length > MAX_RETURN_NOTE_LENGTH) {
      throw new ServiceError('VALIDATION', MESSAGES.handover.returnNoteMaxError, {
        returnNote: MESSAGES.handover.returnNoteMaxError,
      });
    }

    const orderSnapshot = cloneOrder(order);
    const trimmedNote = payload.returnNote.trim();
    // Đảm bảo giờ nhận thực tế luôn sau giờ giao thực tế (AC 6.1.2 AC6)
    const nowMs = Date.now();
    const handoverMs = order.actualHandoverAt
      ? new Date(order.actualHandoverAt).getTime()
      : 0;
    const returnAtIso = new Date(Math.max(nowMs, handoverMs + 1000)).toISOString();

    try {
      if (payload.lineConditions && payload.lineConditions.length > 0) {
        // Nhánh tổng quát hỗ trợ đầy đủ 6.1.3 AC3 & AC4 (Bình thường/Lỗi → Đang xử lý; Mất → trừ Tổng SL)
        const processingItems = payload.lineConditions
          .map((line) => ({
            costumeId: line.costumeId,
            size: line.size,
            quantity: line.normalQuantity + line.damagedQuantity,
            latestReturnNote: trimmedNote || undefined,
          }))
          .filter((item) => item.quantity > 0);

        const lostItems = payload.lineConditions
          .map((line) => ({
            costumeId: line.costumeId,
            size: line.size,
            quantity: line.lostQuantity,
          }))
          .filter((item) => item.quantity > 0);

        if (processingItems.length > 0) {
          applyInventoryTransition('RETURN_TO_PROCESSING', processingItems);
        }
        if (lostItems.length > 0) {
          applyInventoryTransition('RETURN_LOST', lostItems);
        }
      } else {
        // Nhánh GĐ1 theo AC 6.1.2 AC3: Chuyển toàn bộ số lượng đơn từ Đang cho thuê → Đang xử lý
        applyInventoryTransition(
          'RETURN_TO_PROCESSING',
          order.items.map((item) => ({
            costumeId: item.costumeId,
            size: item.size,
            quantity: item.quantity,
            latestReturnNote: trimmedNote || undefined,
          })),
        );
      }

      order.status = 'RETURNED';
      order.actualReturnAt = returnAtIso;
      order.returnByStaffCode = caller.employeeCode;
      order.returnByStaffName = caller.fullName;
      order.returnNote = trimmedNote || null;
    } catch {
      Object.assign(order, orderSnapshot);
      throw new ServiceError('LOAD_ERROR', MESSAGES.handover.atomicFailureError);
    }

    const noteLogPart = trimmedNote ? ` Ghi chú: ${trimmedNote}` : '';
    recordAuditLog({
      actorId: caller.id,
      actorName: caller.fullName,
      actorCode: caller.employeeCode,
      eventType: 'CONFIRM_RETURN',
      target: order.orderCode,
      content: `Xác nhận nhận lại trang phục đơn ${order.orderCode} lúc ${formatDateTime(returnAtIso)}. Trạng thái: Đang thuê → Đã trả.${noteLogPart}`,
    });

    return cloneOrder(order);
  } finally {
    inFlightOrderLocks.delete(payload.orderId);
  }
}
