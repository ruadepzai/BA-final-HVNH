export type PaymentMethod = 'CASH' | 'BANK_TRANSFER';

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderCode: string;
  amount: number;
  method: PaymentMethod;
  collectedAt: string;
  collectedByStaffId: string;
  collectedByStaffCode: string;
  collectedByStaffName: string;
  isScheduleDeposit: boolean;
  reconciliationId: string | null;
}

export type ReconciliationSource = 'ONLINE_BILL' | 'COUNTER_TRANSFER';

export type ReconciliationTransactionStatus = 'PENDING' | 'MATCHED' | 'MISMATCHED';

export interface ReconciliationTransaction {
  id: string;
  orderId: string;
  orderCode: string;
  source: ReconciliationSource;
  expectedAmount: number;
  transferContent: string;
  billImageUrl: string | null;
  billUploadedAt: string | null;
  paymentMethod: PaymentMethod | null;
  collectedByStaffName: string | null;
  collectedAt: string | null;
  status: ReconciliationTransactionStatus;
  reconciledByStaffId: string | null;
  reconciledByStaffCode: string | null;
  reconciledByStaffName: string | null;
  reconciledAt: string | null;
  note: string | null;
  createdAt: string;
}

export type CancelRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CancelRequestRecord {
  id: string;
  orderId: string;
  orderCode: string;
  orderStatusAtRequest: 'PENDING_CONFIRMATION' | 'BOOKED';
  customerName: string;
  scheduleDepositPaid: number;
  reason: string;
  status: CancelRequestStatus;
  proposedByStaffId: string;
  proposedByStaffCode: string;
  proposedByStaffName: string;
  proposedAt: string;
  reviewedByStaffId: string | null;
  reviewedByStaffCode: string | null;
  reviewedByStaffName: string | null;
  reviewedAt: string | null;
  reviewReason: string | null;
  depositHandlingNote: string | null;
}
