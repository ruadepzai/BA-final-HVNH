import { MESSAGES } from '@/constants/messages';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';
import { recordAuditLog } from './auditLogService';
import { applyInventoryTransition } from './costumeService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';
import {
  pushCustomerNotification,
  pushInternalNotification,
} from './notificationHooks';

export const MAX_BILL_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_BILL_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

export function validateBillFileMeta(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  const lowerName = file.name.toLowerCase();
  const hasValidExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png');
  const hasValidMime =
    file.type === '' ? hasValidExt : ALLOWED_BILL_MIME_TYPES.has(file.type.toLowerCase());

  if (!hasValidExt || !hasValidMime || file.size > MAX_BILL_SIZE_BYTES) {
    return MESSAGES.deposit.fileInvalidError;
  }
  return null;
}

/**
 * 4.2.2 – Quét tự động (idempotent) các đơn Chờ cọc đã quá 3 giờ chưa tải bill:
 * - Kiểm tra lại kép: status === 'PENDING_DEPOSIT', chưa có bill, và now >= holdExpiresAt.
 * - Chuyển trạng thái sang CANCELLED trước khi hoàn kho để đảm bảo không cộng trùng khi chạy lặp (AC 4.2.2 AC3.3).
 * - Hoàn tồn kho RELEASE_HOLD (Đang giữ chỗ → Sẵn sàng), gửi TB-K2 và ghi nhật ký AUTO_CANCEL_EXPIRED.
 */
export function sweepExpiredPendingDepositOrders(): RentalOrderRecord[] {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiredOrders: RentalOrderRecord[] = [];

  for (const order of mockDb.orders) {
    if (order.status !== 'PENDING_DEPOSIT') continue;
    if (order.billImageUrl) continue;
    if (!order.holdExpiresAt) continue;

    const expiresMs = new Date(order.holdExpiresAt).getTime();
    if (Number.isNaN(expiresMs) || nowMs < expiresMs) continue;

    // Chuyển trạng thái ngay để đảm bảo idempotent (chỉ hoàn tồn đúng 1 lần)
    order.status = 'CANCELLED';
    order.cancelReason = MESSAGES.deposit.autoCancelReason;
    order.cancelledBy = MESSAGES.deposit.autoCancelActorName;
    order.cancelledAt = nowIso;
    order.holdExpiresAt = null;
    order.remainingAmount = 0;

    applyInventoryTransition(
      'RELEASE_HOLD',
      order.items.map((item) => ({
        costumeId: item.costumeId,
        size: item.size,
        quantity: item.quantity,
      })),
    );

    pushCustomerNotification(order.customerId, {
      code: 'TB-K2',
      title: MESSAGES.deposit.tbK2Title,
      content: MESSAGES.deposit.tbK2Content(order.orderCode),
      targetPath: `/my-orders/${order.id}`,
      dedupKey: `TB-K2:${order.id}`,
    });

    recordAuditLog({
      actorId: 'SYSTEM',
      actorCode: 'SYSTEM',
      actorName: MESSAGES.deposit.autoCancelActorName,
      eventType: 'AUTO_CANCEL_EXPIRED',
      target: order.orderCode,
      content: `Hệ thống tự động hủy đơn ${order.orderCode} do quá 3 giờ chưa tải bill giữ chỗ.`,
    });

    expiredOrders.push({ ...order, items: order.items.map((i) => ({ ...i })) });
  }

  return expiredOrders;
}

/**
 * 4.2.6 – Chuyển trạng thái đơn sang Đã đặt khi cọc giữ lịch được xác nhận (idempotent):
 * - Đơn online: sau khi Kế toán đánh dấu đối soát Khớp (5.1.2).
 * - Đơn đặt trước tại quầy: sau khi nhân viên ghi nhận đủ cọc giữ lịch (5.1.1).
 * - Tự động giảm Đang giữ chỗ → tăng Đã để riêng (CONFIRM_DEPOSIT), gửi TB-K1 và ghi nhật ký AUTO_CONFIRM_BOOKED.
 */
export function confirmOrderBookedInternal(
  order: RentalOrderRecord,
  triggerLabel: string,
): RentalOrderRecord {
  if (order.status === 'BOOKED') {
    // AC 4.2.6 AC3.3: Idempotent — không cộng trừ lặp nếu đã ở Đã đặt
    return { ...order, items: order.items.map((i) => ({ ...i })) };
  }

  if (order.status !== 'PENDING_CONFIRMATION' && order.status !== 'PENDING_DEPOSIT') {
    throw new ServiceError('CONFLICT', MESSAGES.deposit.notPendingConfirmationError);
  }

  applyInventoryTransition(
    'CONFIRM_DEPOSIT',
    order.items.map((item) => ({
      costumeId: item.costumeId,
      size: item.size,
      quantity: item.quantity,
    })),
  );

  order.status = 'BOOKED';
  order.holdExpiresAt = null;

  pushCustomerNotification(order.customerId, {
    code: 'TB-K1',
    title: MESSAGES.deposit.tbK1Title,
    content: MESSAGES.deposit.tbK1Content(
      order.orderCode,
      formatDateTime(order.expectedPickupAt),
      formatVndNumber(order.remainingAmount),
    ),
    targetPath: `/my-orders/${order.id}`,
    dedupKey: `TB-K1:${order.id}`,
  });

  recordAuditLog({
    actorId: 'SYSTEM',
    actorCode: 'SYSTEM',
    actorName: MESSAGES.deposit.autoCancelActorName,
    eventType: 'AUTO_CONFIRM_BOOKED',
    target: order.orderCode,
    content: `Hệ thống tự động chuyển đơn ${order.orderCode} sang Đã đặt (${triggerLabel}).`,
  });

  return { ...order, items: order.items.map((i) => ({ ...i })) };
}

export interface UploadOrderBillPayload {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

/**
 * 4.2.4 – Khách tải bill chuyển khoản cho đơn trực tuyến Chờ cọc:
 * - Chặn nếu không phải chủ đơn, đơn đã hủy / quá hạn 3 giờ, đơn đã có bill, hoặc không ở Chờ cọc.
 * - Validate định dạng JPG/PNG ≤ 5 MB.
 * - Lưu bill + billUploadedAt, dừng đồng hồ đếm ngược, tự chuyển sang Chờ xác nhận (vì 4.2.5 bỏ hẳn theo docs/06 R16).
 * - Tạo giao dịch chờ đối soát (5.1.2), gửi TB-N1 cho Kế toán (docs/06 R10), ghi nhật ký UPLOAD_BILL.
 */
export async function uploadOrderBill(
  customerId: string,
  orderId: string,
  payload: UploadOrderBillPayload,
): Promise<RentalOrderRecord> {
  await simulateNetworkDelay();
  // Quét đơn hết hạn trước khi kiểm tra trạng thái (AC 4.2.2 AC4.2 & AC 4.2.4 AC3.2)
  sweepExpiredPendingDepositOrders();

  const order = mockDb.orders.find((o) => o.id === orderId);
  if (!order) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  if (order.customerId !== customerId) {
    throw new ServiceError('FORBIDDEN', MESSAGES.customerPortal.orderAccessDenied);
  }

  // Kiểm tra file trước khi kiểm tra trạng thái? Không — theo BPMN 4.2.4 Bước 4 kiểm tra trạng thái & hạn giữ chỗ trước
  if (order.orderType !== 'ONLINE') {
    throw new ServiceError('CONFLICT', MESSAGES.deposit.notPendingDepositUploadError);
  }
  if (order.status === 'CANCELLED') {
    throw new ServiceError('CONFLICT', MESSAGES.deposit.expiredUploadError);
  }
  if (order.billImageUrl) {
    throw new ServiceError('CONFLICT', MESSAGES.deposit.alreadyHasBillError);
  }
  if (order.status !== 'PENDING_DEPOSIT') {
    throw new ServiceError('CONFLICT', MESSAGES.deposit.notPendingDepositUploadError);
  }
  if (order.holdExpiresAt && Date.now() >= new Date(order.holdExpiresAt).getTime()) {
    sweepExpiredPendingDepositOrders();
    throw new ServiceError('CONFLICT', MESSAGES.deposit.expiredUploadError);
  }

  const fileError = validateBillFileMeta({
    name: payload.fileName,
    type: payload.mimeType,
    size: payload.sizeBytes,
  });
  if (fileError) {
    throw new ServiceError('VALIDATION', fileError, { billFile: fileError });
  }

  const nowIso = new Date().toISOString();

  // TODO(open-question): Theo docs/04 R41, STT 49 & docs/06 R16 (4.2.5 bỏ hẳn), tải bill tự chuyển sang Chờ xác nhận (docs/OPEN_QUESTIONS.md mục 19).
  order.billImageUrl = payload.dataUrl;
  order.billUploadedAt = nowIso;
  order.holdExpiresAt = null;
  order.status = 'PENDING_CONFIRMATION';
  order.reconciliationStatus = 'PENDING';
  order.reconciliationNote = null;

  // Tạo giao dịch chờ đối soát trong danh sách 5.1.2 của Kế toán
  mockDb.reconciliationTransactions.unshift({
    id: `rec-${mockDb.nextReconciliationSequence++}`,
    orderId: order.id,
    orderCode: order.orderCode,
    source: 'ONLINE_BILL',
    expectedAmount: order.scheduleDeposit,
    transferContent: `${MESSAGES.orders.qr.transferContentPrefix} ${order.orderCode}`,
    billImageUrl: payload.dataUrl,
    billUploadedAt: nowIso,
    paymentMethod: 'BANK_TRANSFER',
    collectedByStaffName: null,
    collectedAt: null,
    status: 'PENDING',
    reconciledByStaffId: null,
    reconciledByStaffCode: null,
    reconciledByStaffName: null,
    reconciledAt: null,
    note: null,
    createdAt: nowIso,
  });

  // Gửi TB-N1 cho Kế toán mở thẳng màn hình Đối soát giao dịch (5.1.2) theo US 7.1.2 đã chốt
  pushInternalNotification(['ACCOUNTANT'], {
    code: 'TB-N1',
    title: MESSAGES.deposit.tbN1Title,
    content: MESSAGES.deposit.tbN1Content(
      order.orderCode,
      formatVndNumber(order.scheduleDeposit),
    ),
    targetPath: '/admin/reconciliation',
    dedupKey: `TB-N1:${order.id}`,
  });

  // TODO(open-question): Nhật ký 4.2.4 ở trạng thái "Cân nhắc" trong docs/06 (docs/OPEN_QUESTIONS.md mục 26).
  recordAuditLog({
    actorId: order.customerId,
    actorCode: order.customerCode,
    actorName: order.customerName,
    eventType: 'UPLOAD_BILL',
    target: order.orderCode,
    content: `Khách hàng ${order.customerName} (${order.customerCode}) đã tải bill chuyển khoản cọc giữ lịch cho đơn ${order.orderCode}. Đơn chuyển sang Chờ xác nhận.`,
  });

  return { ...order, items: order.items.map((i) => ({ ...i })) };
}
