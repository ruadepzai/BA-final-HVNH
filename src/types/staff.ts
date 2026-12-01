import type { DepartmentCode, StaffRoleCode, StaffStatus } from './auth';

export interface StaffAccount {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  department: DepartmentCode;
  role: StaffRoleCode;
  status: StaffStatus;
  passwordHash: string;
  passwordSalt: string;
  isTempPassword: boolean;
  tempPasswordExpiresAt: string | null;
  lockReason: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Dữ liệu tài khoản nhân viên trả ra tầng UI (tuyệt đối không lộ passwordHash / passwordSalt).
 */
export interface StaffAccountView {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  department: DepartmentCode;
  role: StaffRoleCode;
  status: StaffStatus;
  isTempPassword: boolean;
  tempPasswordExpiresAt: string | null;
  lockReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffPayload {
  fullName: string;
  phone: string;
  department: DepartmentCode;
  role: StaffRoleCode;
}

export interface UpdateStaffPayload {
  id: string;
  fullName: string;
  phone: string;
  department: DepartmentCode;
  role: StaffRoleCode;
}

export interface StaffListFilter {
  keyword?: string;
  department?: DepartmentCode | 'ALL';
  status?: StaffStatus | 'ALL';
  page?: number;
  pageSize?: number;
}

export interface TempPasswordResult {
  employeeCode: string;
  fullName: string;
  phone: string;
  tempPassword: string;
  expiresAt: string | null;
}
