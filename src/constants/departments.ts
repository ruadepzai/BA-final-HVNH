import type { DepartmentCode, StaffRoleCode } from '@/types/auth';

export const DEPARTMENT_LABELS: Record<DepartmentCode, string> = {
  OWNER: 'Chủ cửa hàng',
  SALES_CS: 'Kinh doanh và chăm sóc khách hàng',
  WAREHOUSE_DELIVERY: 'Kho và giao nhận',
  COSTUME_CARE: 'Chăm sóc trang phục',
  FINANCE_ACCOUNTING: 'Tài chính và kế toán',
};

export const ROLE_LABELS: Record<StaffRoleCode, string> = {
  OWNER: 'Chủ cửa hàng',
  DEPARTMENT_HEAD: 'Trưởng bộ phận',
  STAFF: 'Nhân viên',
  ACCOUNTANT: 'Kế toán',
  CASHIER: 'Thu ngân',
};

/**
 * 4 bộ phận được phép chọn khi tạo tài khoản nhân viên mới (AC 1.2.1 mục 2).
 * Không tạo thêm tài khoản thuộc bộ phận Chủ cửa hàng.
 */
export const CREATABLE_DEPARTMENTS: DepartmentCode[] = [
  'SALES_CS',
  'WAREHOUSE_DELIVERY',
  'COSTUME_CARE',
  'FINANCE_ACCOUNTING',
];

export const ALL_DEPARTMENTS: DepartmentCode[] = [
  'OWNER',
  'SALES_CS',
  'WAREHOUSE_DELIVERY',
  'COSTUME_CARE',
  'FINANCE_ACCOUNTING',
];

/**
 * Vai trò hợp lệ phụ thuộc Bộ phận (AC 1.2.1 mục 2.3 & docs/04 STT 18).
 */
export const ROLES_BY_DEPARTMENT: Record<DepartmentCode, StaffRoleCode[]> = {
  OWNER: ['OWNER'],
  SALES_CS: ['DEPARTMENT_HEAD', 'STAFF'],
  WAREHOUSE_DELIVERY: ['DEPARTMENT_HEAD', 'STAFF'],
  COSTUME_CARE: ['DEPARTMENT_HEAD'],
  FINANCE_ACCOUNTING: ['ACCOUNTANT', 'CASHIER'],
};

/**
 * Nhãn vai trò đầy đủ hiển thị tại đầu menu trái ("Vai trò: <tên vai trò>").
 */
export function getRoleDisplayLabel(department: DepartmentCode, role: StaffRoleCode): string {
  if (role === 'OWNER') return ROLE_LABELS.OWNER;
  if (role === 'ACCOUNTANT') return ROLE_LABELS.ACCOUNTANT;
  if (role === 'CASHIER') return ROLE_LABELS.CASHIER;
  if (department === 'SALES_CS') {
    return role === 'DEPARTMENT_HEAD' ? 'Trưởng bộ phận Kinh doanh' : 'NV Kinh doanh';
  }
  if (department === 'WAREHOUSE_DELIVERY') {
    return role === 'DEPARTMENT_HEAD' ? 'Trưởng bộ phận Kho' : 'NV Kho';
  }
  if (department === 'COSTUME_CARE') {
    return 'Trưởng bộ phận Chăm sóc trang phục';
  }
  return ROLE_LABELS[role];
}
