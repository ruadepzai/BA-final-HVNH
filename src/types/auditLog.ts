export type AuditEventType =
  | 'CREATE_ACCOUNT'
  | 'UPDATE_ACCOUNT'
  | 'CHANGE_ROLE'
  | 'LOCK_ACCOUNT'
  | 'UNLOCK_ACCOUNT'
  | 'ISSUE_TEMP_PASSWORD'
  | 'CHANGE_PASSWORD'
  | 'LOGIN'
  | 'CREATE_COSTUME'
  | 'UPDATE_COSTUME'
  | 'SET_INVENTORY'
  | 'COMPLETE_CARE'
  | 'CONFIRM_HANDOVER'
  | 'CONFIRM_RETURN'
  | 'CREATE_ORDER'
  | 'CUSTOMER_CANCEL_ORDER'
  | 'AUTO_CANCEL_EXPIRED'
  | 'UPLOAD_BILL'
  | 'AUTO_CONFIRM_BOOKED'
  | 'PROPOSE_CANCEL_ORDER'
  | 'APPROVE_CANCEL_ORDER'
  | 'REJECT_CANCEL_ORDER'
  | 'RECORD_PAYMENT'
  | 'RECONCILE_PAYMENT'
  | 'UPDATE_CUSTOMER_PROFILE'
  | 'ISSUE_CUSTOMER_TEMP_PASSWORD';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorCode: string;
  eventType: AuditEventType;
  target: string;
  content: string;
}

export interface AuditLogFilter {
  fromDate?: string | null;
  toDate?: string | null;
  actorId?: string | 'ALL';
  eventType?: AuditEventType | 'ALL';
  page?: number;
  pageSize?: number;
}
