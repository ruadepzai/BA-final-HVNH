import type { OrderStatus } from './common';

export type OrderType = 'ONLINE' | 'COUNTER_PREORDER' | 'COUNTER_DIRECT';

export type PickupMethod = 'AT_STORE' | 'DELIVERY';

export type ReconciliationResultStatus = 'PENDING' | 'MATCHED' | 'MISMATCHED' | null;

export interface OrderCostumeLine {
  id: string;
  costumeId: string;
  costumeCode: string;
  costumeName: string;
  size: string;
  quantity: number;
  /** Snapshot giá thuê & mức cọc chốt lúc tạo đơn (AC 3.1.2 AC4 & AC 4.3.3). */
  unitPricePerDay: number;
  unitDeposit: number;
  isAccessory?: boolean;
  thumbnailUrl?: string;
}

export interface RentalOrderRecord {
  id: string;
  orderCode: string;
  orderType: OrderType;
  status: OrderStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerPhone: string;
  pickupMethod: PickupMethod;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string | null;
  expectedPickupAt: string;
  expectedReturnAt: string;
  rentalDays: number;
  rentalSubtotal: number;
  discount: number;
  scheduleDeposit: number;
  securityDeposit: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  holdExpiresAt: string | null;
  billImageUrl: string | null;
  billUploadedAt?: string | null;
  reconciliationStatus: ReconciliationResultStatus;
  reconciliationNote: string | null;
  cancelReason: string | null;
  cancelledBy?: string | null;
  cancelledAt: string | null;
  createdByStaffCode: string | null;
  createdByStaffName: string | null;
  items: OrderCostumeLine[];
  actualHandoverAt: string | null;
  handoverByStaffCode: string | null;
  handoverByStaffName: string | null;
  actualReturnAt: string | null;
  returnByStaffCode: string | null;
  returnByStaffName: string | null;
  returnNote: string | null;
  createdAt: string;
}

export interface ReturnLineConditionInput {
  costumeId: string;
  size: string;
  normalQuantity: number;
  damagedQuantity: number;
  lostQuantity: number;
}

export interface ConfirmReturnPayload {
  orderId: string;
  returnNote: string;
  /** Hỗ trợ sẵn cho nhánh 6.1.3 khi kích hoạt phân loại Bình thường/Lỗi/Mất (6.1.4 GĐ2). */
  lineConditions?: ReturnLineConditionInput[];
}
