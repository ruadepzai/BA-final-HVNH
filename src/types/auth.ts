export type DepartmentCode =
  | 'OWNER'
  | 'SALES_CS'
  | 'WAREHOUSE_DELIVERY'
  | 'COSTUME_CARE'
  | 'FINANCE_ACCOUNTING';

export type StaffRoleCode =
  | 'OWNER'
  | 'DEPARTMENT_HEAD'
  | 'STAFF'
  | 'ACCOUNTANT'
  | 'CASHIER';

/**
 * 6 cột vai trò nội bộ đúng theo ma trận phân quyền trong docs/04_phan-quyen-nhap-lieu.xlsx (sheet PHÂN QUYỀN).
 */
export type MatrixRoleColumn =
  | 'OWNER'
  | 'DEPARTMENT_HEAD'
  | 'SALES_STAFF'
  | 'WAREHOUSE_STAFF'
  | 'ACCOUNTANT'
  | 'CASHIER';

export type StaffStatus = 'ACTIVE' | 'LOCKED';

export type PermissionKey =
  | 'VIEW_ORDERS'
  | 'CREATE_COUNTER_ORDER'
  | 'PRINT_RENTAL_SLIP'
  | 'PROPOSE_CANCEL_ORDER'
  | 'APPROVE_CANCEL_ORDER'
  | 'VIEW_COSTUMES'
  | 'MANAGE_COSTUMES'
  | 'EDIT_COSTUME_INFO'
  | 'VIEW_PROCESSING_COSTUMES'
  | 'UPDATE_PROCESSING_COSTUMES'
  | 'VIEW_CUSTOMERS'
  | 'EDIT_CUSTOMER_PROFILE'
  | 'ISSUE_CUSTOMER_TEMP_PASSWORD'
  | 'RECORD_PAYMENT'
  | 'VIEW_RECONCILIATION'
  | 'PERFORM_RECONCILIATION'
  | 'CONFIRM_HANDOVER'
  | 'CONFIRM_RETURN'
  | 'MANAGE_STAFF_ACCOUNTS'
  | 'VIEW_AUDIT_LOGS'
  | 'CHANGE_OWN_PASSWORD'
  | 'VIEW_INTERNAL_NOTIFICATIONS';

export interface AuthenticatedStaff {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  department: DepartmentCode;
  role: StaffRoleCode;
  status: StaffStatus;
  mustChangePassword: boolean;
}

export interface DemoCustomerSession {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  mustChangePassword: boolean;
}
