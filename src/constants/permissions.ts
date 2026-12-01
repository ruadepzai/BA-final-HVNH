import type {
  DepartmentCode,
  MatrixRoleColumn,
  PermissionKey,
  StaffRoleCode,
} from '@/types/auth';

/**
 * Ánh xạ Bộ phận × Vai trò sang đúng 6 cột vai trò trong ma trận docs/04_phan-quyen-nhap-lieu.xlsx (sheet PHÂN QUYỀN):
 * Chủ cửa hàng | Trưởng bộ phận | NV Kinh doanh | NV Kho | Kế toán | Thu ngân
 *
 * Lưu ý: KHÔNG tự suy "Kế toán = Trưởng bộ phận Tài chính"; Kế toán lấy đúng theo cột Kế toán.
 * TODO(open-question): Xem docs/OPEN_QUESTIONS.md mục 10 về ghi chú đầu bảng vs cột Kế toán.
 */
export function resolveMatrixRoleColumn(
  department: DepartmentCode,
  role: StaffRoleCode,
): MatrixRoleColumn {
  if (role === 'OWNER') return 'OWNER';
  if (role === 'DEPARTMENT_HEAD') return 'DEPARTMENT_HEAD';
  if (role === 'ACCOUNTANT') return 'ACCOUNTANT';
  if (role === 'CASHIER') return 'CASHIER';
  if (department === 'WAREHOUSE_DELIVERY') return 'WAREHOUSE_STAFF';
  return 'SALES_STAFF';
}

/**
 * Quyền cơ sở theo đúng 6 cột vai trò trong sheet PHÂN QUYỀN (docs/04).
 */
const MATRIX_BASE_PERMISSIONS: Record<MatrixRoleColumn, PermissionKey[]> = {
  OWNER: [
    // Chủ cửa hàng xem mọi màn hình; nút thao tác theo tick X ở cột Chủ cửa hàng
    'VIEW_ORDERS',
    'CREATE_COUNTER_ORDER',
    'PRINT_RENTAL_SLIP',
    'PROPOSE_CANCEL_ORDER',
    'APPROVE_CANCEL_ORDER',
    'VIEW_COSTUMES',
    'VIEW_PROCESSING_COSTUMES',
    'VIEW_CUSTOMERS',
    'EDIT_CUSTOMER_PROFILE',
    'ISSUE_CUSTOMER_TEMP_PASSWORD',
    'VIEW_RECONCILIATION',
    'MANAGE_STAFF_ACCOUNTS',
    'VIEW_AUDIT_LOGS',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
  DEPARTMENT_HEAD: [
    // Quyền riêng được tick X ở cột Trưởng bộ phận (docs/04)
    'VIEW_ORDERS',
    'PROPOSE_CANCEL_ORDER',
    'APPROVE_CANCEL_ORDER',
    'VIEW_COSTUMES',
    'VIEW_PROCESSING_COSTUMES',
    'VIEW_CUSTOMERS',
    'ISSUE_CUSTOMER_TEMP_PASSWORD',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
  SALES_STAFF: [
    'VIEW_ORDERS',
    'CREATE_COUNTER_ORDER',
    'PRINT_RENTAL_SLIP',
    'PROPOSE_CANCEL_ORDER',
    'VIEW_COSTUMES',
    'VIEW_CUSTOMERS',
    'EDIT_CUSTOMER_PROFILE',
    'RECORD_PAYMENT',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
  WAREHOUSE_STAFF: [
    'VIEW_ORDERS',
    'VIEW_COSTUMES',
    'MANAGE_COSTUMES',
    'VIEW_PROCESSING_COSTUMES',
    'UPDATE_PROCESSING_COSTUMES',
    'VIEW_CUSTOMERS',
    'CONFIRM_HANDOVER',
    'CONFIRM_RETURN',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
  ACCOUNTANT: [
    // Lead chốt #10: Kế toán = Trưởng bộ phận Tài chính & Kế toán (không cấp lại MK khách)
    'VIEW_ORDERS',
    'VIEW_COSTUMES',
    'VIEW_PROCESSING_COSTUMES',
    'VIEW_CUSTOMERS',
    'RECORD_PAYMENT',
    'VIEW_RECONCILIATION',
    'PERFORM_RECONCILIATION',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
  CASHIER: [
    'VIEW_ORDERS',
    'VIEW_COSTUMES',
    'VIEW_CUSTOMERS',
    'RECORD_PAYMENT',
    'CHANGE_OWN_PASSWORD',
    'VIEW_INTERNAL_NOTIFICATIONS',
  ],
};

/**
 * Quyền kế thừa của Trưởng bộ phận cùng bộ phận (cập nhật theo chốt Lead #10, #24 & yêu cầu Kho).
 */
const DEPARTMENT_HEAD_INHERITED_PERMISSIONS: Partial<Record<DepartmentCode, PermissionKey[]>> = {
  SALES_CS: [
    'CREATE_COUNTER_ORDER',
    'PRINT_RENTAL_SLIP',
    'EDIT_CUSTOMER_PROFILE',
    'RECORD_PAYMENT',
  ],
  WAREHOUSE_DELIVERY: [
    'MANAGE_COSTUMES',
    'EDIT_COSTUME_INFO',
    'UPDATE_PROCESSING_COSTUMES',
    'CONFIRM_HANDOVER',
    'CONFIRM_RETURN',
  ],
  COSTUME_CARE: [],
};

export function getPermissionsForStaff(
  department: DepartmentCode,
  role: StaffRoleCode,
): Set<PermissionKey> {
  const column = resolveMatrixRoleColumn(department, role);
  const permissions = new Set<PermissionKey>(MATRIX_BASE_PERMISSIONS[column]);

  if (column === 'DEPARTMENT_HEAD') {
    const inherited = DEPARTMENT_HEAD_INHERITED_PERMISSIONS[department] ?? [];
    for (const perm of inherited) {
      permissions.add(perm);
    }
    // Chỉ Chủ cửa hàng và Trưởng bộ phận Kinh doanh được cấp lại MK khách & đề xuất/duyệt hủy đơn
    if (department !== 'SALES_CS') {
      permissions.delete('ISSUE_CUSTOMER_TEMP_PASSWORD');
      permissions.delete('PROPOSE_CANCEL_ORDER');
      permissions.delete('APPROVE_CANCEL_ORDER');
    }
    // Lead chốt: Trưởng bộ phận Kho không có Hồ sơ khách hàng
    if (department === 'WAREHOUSE_DELIVERY') {
      permissions.delete('VIEW_CUSTOMERS');
    }
  }

  return permissions;
}

export function hasPermission(
  department: DepartmentCode,
  role: StaffRoleCode,
  permission: PermissionKey,
): boolean {
  return getPermissionsForStaff(department, role).has(permission);
}

export interface InternalMenuItemConfig {
  key: string;
  label: string;
  path: string;
  requiredPermission: PermissionKey;
}

export interface InternalMenuGroupConfig {
  key: string;
  label: string;
  items: InternalMenuItemConfig[];
}

/**
 * Cấu trúc menu trái nội bộ tuân thủ tuyệt đối docs/01_design-system.md:
 * VẬN HÀNH | KHÁCH HÀNG | TÀI CHÍNH | HỆ THỐNG.
 * Không có "Chốt tiền mặt" và "Yêu cầu chờ duyệt".
 */
export const INTERNAL_MENU_GROUPS: InternalMenuGroupConfig[] = [
  {
    key: 'OPERATIONS',
    label: 'VẬN HÀNH',
    items: [
      {
        key: '/admin/orders',
        label: 'Đơn thuê',
        path: '/admin/orders',
        requiredPermission: 'VIEW_ORDERS',
      },
      {
        key: '/admin/costumes',
        label: 'Mẫu trang phục',
        path: '/admin/costumes',
        requiredPermission: 'VIEW_COSTUMES',
      },
      {
        key: '/admin/care',
        label: 'Trang phục đang xử lý',
        path: '/admin/care',
        requiredPermission: 'VIEW_PROCESSING_COSTUMES',
      },
    ],
  },
  {
    key: 'CUSTOMERS',
    label: 'KHÁCH HÀNG',
    items: [
      {
        key: '/admin/customers',
        label: 'Hồ sơ khách hàng',
        path: '/admin/customers',
        requiredPermission: 'VIEW_CUSTOMERS',
      },
    ],
  },
  {
    key: 'FINANCE',
    label: 'TÀI CHÍNH',
    items: [
      {
        key: '/admin/reconciliation',
        label: 'Đối soát',
        path: '/admin/reconciliation',
        requiredPermission: 'VIEW_RECONCILIATION',
      },
    ],
  },
  {
    key: 'SYSTEM',
    label: 'HỆ THỐNG',
    items: [
      {
        key: '/admin/staff',
        label: 'Tài khoản nhân viên',
        path: '/admin/staff',
        requiredPermission: 'MANAGE_STAFF_ACCOUNTS',
      },
      {
        key: '/admin/audit-logs',
        label: 'Nhật ký thao tác',
        path: '/admin/audit-logs',
        requiredPermission: 'VIEW_AUDIT_LOGS',
      },
    ],
  },
];
