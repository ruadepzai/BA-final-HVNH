import { DEPARTMENT_LABELS, ROLES_BY_DEPARTMENT, ROLE_LABELS } from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PaginatedResult } from '@/types/common';
import type {
  CreateStaffPayload,
  StaffAccount,
  StaffAccountView,
  StaffListFilter,
  TempPasswordResult,
  UpdateStaffPayload,
} from '@/types/staff';
import { generateSalt, generateTempPassword, hashPassword } from '@/utils/security';
import { normalizeVietnameseText } from '@/utils/string';
import {
  validateLockReason,
  validateSearchKeyword,
  validateStaffFullName,
  validateVietnamesePhone,
} from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

// TODO(open-question): Page size mặc định chưa chốt trong tài liệu (docs/OPEN_QUESTIONS.md mục 6).
export const DEFAULT_STAFF_PAGE_SIZE = 10;

/**
 * Xem trước mã nhân viên tiếp theo (NVxxxx) sẽ được cấp khi tạo tài khoản mới.
 */
export function getNextEmployeeCodeSync(): string {
  return `NV${String(mockDb.nextStaffSequence).padStart(4, '0')}`;
}

function toStaffView(account: StaffAccount): StaffAccountView {
  return {
    id: account.id,
    employeeCode: account.employeeCode,
    fullName: account.fullName,
    phone: account.phone,
    department: account.department,
    role: account.role,
    status: account.status,
    isTempPassword: account.isTempPassword,
    tempPasswordExpiresAt: account.tempPasswordExpiresAt,
    lockReason: account.lockReason,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

function assertStaffManager(callerId: string): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, 'MANAGE_STAFF_ACCOUNTS')) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

export interface StaffListResult extends PaginatedResult<StaffAccountView> {
  totalInSystem: number;
}

export interface GetStaffListOptions {
  simulateError?: boolean;
}

/**
 * 1.2.7 – Xem, tìm kiếm và lọc danh sách tài khoản nhân viên.
 */
export async function getStaffList(
  callerId: string,
  filter: StaffListFilter = {},
  options: GetStaffListOptions = {},
): Promise<StaffListResult> {
  await simulateNetworkDelay();
  assertStaffManager(callerId);

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  const keywordError = validateSearchKeyword(rawKeyword);
  if (keywordError) {
    throw new ServiceError('VALIDATION', keywordError, { keyword: keywordError });
  }

  const normalizedKeyword = normalizeVietnameseText(rawKeyword);
  const totalInSystem = mockDb.staffAccounts.length;

  const filtered = mockDb.staffAccounts.filter((staff) => {
    if (filter.department && filter.department !== 'ALL' && staff.department !== filter.department) {
      return false;
    }
    if (filter.status && filter.status !== 'ALL' && staff.status !== filter.status) {
      return false;
    }
    if (normalizedKeyword) {
      const matchName = normalizeVietnameseText(staff.fullName).includes(normalizedKeyword);
      const matchPhone = normalizeVietnameseText(staff.phone).includes(normalizedKeyword);
      if (!matchName && !matchPhone) return false;
    }
    return true;
  });

  const pageSize = filter.pageSize ?? DEFAULT_STAFF_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const startIndex = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(startIndex, startIndex + pageSize).map(toStaffView),
    total,
    page: safePage,
    pageSize,
    totalPages,
    totalInSystem,
  };
}

/**
 * 1.2.1 – Tạo tài khoản nhân viên mới + sinh mã NVxxxx và mật khẩu tạm 24h.
 */
export async function createStaffAccount(
  callerId: string,
  payload: CreateStaffPayload,
): Promise<{ account: StaffAccountView; tempPasswordResult: TempPasswordResult }> {
  await simulateNetworkDelay();
  const caller = assertStaffManager(callerId);

  const fieldErrors: Record<string, string> = {};
  const nameErr = validateStaffFullName(payload.fullName);
  if (nameErr) fieldErrors.fullName = nameErr;

  const phoneErr = validateVietnamesePhone(payload.phone);
  if (phoneErr) fieldErrors.phone = phoneErr;

  if (!payload.department || payload.department === 'OWNER') {
    fieldErrors.department = MESSAGES.validation.requiredSelect('bộ phận');
  }

  const allowedRoles = payload.department ? ROLES_BY_DEPARTMENT[payload.department] ?? [] : [];
  if (!payload.role || !allowedRoles.includes(payload.role)) {
    fieldErrors.role = MESSAGES.validation.requiredSelect('vai trò');
  }

  const trimmedPhone = payload.phone.trim();
  if (!fieldErrors.phone) {
    const duplicated = mockDb.staffAccounts.some((s) => s.phone === trimmedPhone);
    if (duplicated) {
      // AC 1.2.1 mục 3.4: Không nêu mã nhân viên đang dùng số đó
      fieldErrors.phone = MESSAGES.validation.phoneDuplicated;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  // TODO(open-question): Định dạng NVxxxx (4 chữ số) theo AC 1.2.1 (docs/OPEN_QUESTIONS.md mục 2).
  const employeeCode = `NV${String(mockDb.nextStaffSequence).padStart(4, '0')}`;
  const id = `staff-${mockDb.nextStaffSequence}`;
  mockDb.nextStaffSequence += 1;

  const tempPassword = generateTempPassword();
  const salt = generateSalt(16);
  const passwordHash = await hashPassword(tempPassword, salt);
  const nowIso = new Date().toISOString();

  const newAccount: StaffAccount = {
    id,
    employeeCode,
    fullName: payload.fullName.trim(),
    phone: trimmedPhone,
    department: payload.department,
    role: payload.role,
    status: 'ACTIVE',
    passwordHash,
    passwordSalt: salt,
    isTempPassword: true,
    tempPasswordExpiresAt: null,
    lockReason: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  mockDb.staffAccounts.push(newAccount);

  // AC 1.2.1 mục 7: Ghi nhật ký "Tạo tài khoản", không ghi mật khẩu dưới bất kỳ dạng nào
  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'CREATE_ACCOUNT',
    target: employeeCode,
    content: `Tạo tài khoản nhân viên ${newAccount.fullName} (Bộ phận: ${DEPARTMENT_LABELS[newAccount.department]}, Vai trò: ${ROLE_LABELS[newAccount.role]}).`,
  });

  return {
    account: toStaffView(newAccount),
    tempPasswordResult: {
      employeeCode,
      fullName: newAccount.fullName,
      phone: newAccount.phone,
      tempPassword,
      expiresAt: null,
    },
  };
}

/**
 * 1.2.2 – Chỉnh sửa thông tin tài khoản nhân viên.
 */
export async function updateStaffAccount(
  callerId: string,
  payload: UpdateStaffPayload,
): Promise<{ account: StaffAccountView; changed: boolean }> {
  await simulateNetworkDelay();
  const caller = assertStaffManager(callerId);

  const existing = mockDb.staffAccounts.find((s) => s.id === payload.id);
  if (!existing) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
  }

  const fieldErrors: Record<string, string> = {};
  const nameErr = validateStaffFullName(payload.fullName);
  if (nameErr) fieldErrors.fullName = nameErr;

  const phoneErr = validateVietnamesePhone(payload.phone);
  if (phoneErr) fieldErrors.phone = phoneErr;

  const nextDepartment = existing.role === 'OWNER' ? existing.department : payload.department;
  const nextRole = existing.role === 'OWNER' ? existing.role : payload.role;

  if (existing.role !== 'OWNER') {
    if (!nextDepartment || nextDepartment === 'OWNER') {
      fieldErrors.department = MESSAGES.validation.requiredSelect('bộ phận');
    }
    const allowedRoles = nextDepartment ? ROLES_BY_DEPARTMENT[nextDepartment] ?? [] : [];
    if (!nextRole || !allowedRoles.includes(nextRole)) {
      fieldErrors.role = MESSAGES.validation.requiredSelect('vai trò');
    }
  }

  const trimmedPhone = payload.phone.trim();
  if (!fieldErrors.phone) {
    const duplicated = mockDb.staffAccounts.some(
      (s) => s.id !== existing.id && s.phone === trimmedPhone,
    );
    if (duplicated) {
      fieldErrors.phone = MESSAGES.validation.phoneDuplicated;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const trimmedName = payload.fullName.trim();
  const changes: string[] = [];
  const roleChanges: string[] = [];

  if (existing.fullName !== trimmedName) {
    changes.push(`Họ tên: ${existing.fullName} → ${trimmedName}`);
  }
  if (existing.phone !== trimmedPhone) {
    changes.push(`Số điện thoại: ${existing.phone} → ${trimmedPhone}`);
  }
  if (existing.department !== nextDepartment) {
    const text = `Bộ phận: ${DEPARTMENT_LABELS[existing.department]} → ${DEPARTMENT_LABELS[nextDepartment]}`;
    changes.push(text);
    roleChanges.push(text);
  }
  if (existing.role !== nextRole) {
    const text = `Vai trò: ${ROLE_LABELS[existing.role]} → ${ROLE_LABELS[nextRole]}`;
    changes.push(text);
    roleChanges.push(text);
  }

  // AC 1.2.2 mục 3.3: Nếu không có thay đổi nào thì không ghi nhật ký
  if (changes.length === 0) {
    return { account: toStaffView(existing), changed: false };
  }

  existing.fullName = trimmedName;
  existing.phone = trimmedPhone;
  existing.department = nextDepartment;
  existing.role = nextRole;
  existing.updatedAt = new Date().toISOString();

  // AC 1.2.2 mục 6: Ghi "Sửa thông tin" kèm giá trị cũ → mới; nếu đổi Bộ phận/Vai trò ghi thêm "Đổi vai trò"
  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'UPDATE_ACCOUNT',
    target: existing.employeeCode,
    content: `Sửa thông tin tài khoản ${existing.employeeCode}: ${changes.join('; ')}.`,
  });

  if (roleChanges.length > 0) {
    recordAuditLog({
      actorId: caller.id,
      actorName: caller.fullName,
      actorCode: caller.employeeCode,
      eventType: 'CHANGE_ROLE',
      target: existing.employeeCode,
      content: `${roleChanges.join('; ')}.`,
    });
  }

  return { account: toStaffView(existing), changed: true };
}

/**
 * 1.2.3 – Khóa tài khoản nhân viên (kèm Lý do bắt buộc <= 500 ký tự).
 */
export async function lockStaffAccount(
  callerId: string,
  targetId: string,
  reason: string,
): Promise<StaffAccountView> {
  await simulateNetworkDelay();
  const caller = assertStaffManager(callerId);

  const target = mockDb.staffAccounts.find((s) => s.id === targetId);
  if (!target) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
  }
  if (target.role === 'OWNER') {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const reasonErr = validateLockReason(reason);
  if (reasonErr) {
    throw new ServiceError('VALIDATION', reasonErr, { reason: reasonErr });
  }

  const trimmedReason = reason.trim();
  target.status = 'LOCKED';
  target.lockReason = trimmedReason;
  target.updatedAt = new Date().toISOString();

  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'LOCK_ACCOUNT',
    target: target.employeeCode,
    content: `Khóa tài khoản ${target.fullName} (${target.employeeCode}). Lý do: ${trimmedReason}`,
  });

  return toStaffView(target);
}

/**
 * 1.2.3 – Mở khóa tài khoản nhân viên (không đổi mật khẩu, không có ô lý do).
 */
export async function unlockStaffAccount(
  callerId: string,
  targetId: string,
): Promise<StaffAccountView> {
  await simulateNetworkDelay();
  const caller = assertStaffManager(callerId);

  const target = mockDb.staffAccounts.find((s) => s.id === targetId);
  if (!target) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
  }

  target.status = 'ACTIVE';
  target.updatedAt = new Date().toISOString();

  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'UNLOCK_ACCOUNT',
    target: target.employeeCode,
    content: `Mở khóa tài khoản ${target.fullName} (${target.employeeCode}).`,
  });

  return toStaffView(target);
}

/**
 * 1.2.6 – Cấp mật khẩu tạm cho tài khoản nhân viên (kể cả tài khoản đang Bị khóa, trừ Chủ cửa hàng).
 */
export async function issueTempPasswordForStaff(
  callerId: string,
  targetId: string,
): Promise<TempPasswordResult> {
  await simulateNetworkDelay();
  const caller = assertStaffManager(callerId);

  const target = mockDb.staffAccounts.find((s) => s.id === targetId);
  if (!target) {
    throw new ServiceError('NOT_FOUND', 'Không tìm thấy tài khoản nhân viên.');
  }
  if (target.role === 'OWNER') {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const tempPassword = generateTempPassword();
  const salt = generateSalt(16);
  const passwordHash = await hashPassword(tempPassword, salt);

  target.passwordHash = passwordHash;
  target.passwordSalt = salt;
  target.isTempPassword = true;
  target.tempPasswordExpiresAt = null;
  target.updatedAt = new Date().toISOString();

  // AC 1.2.6 mục 8: Ghi "Cấp mật khẩu tạm", không ghi mật khẩu (không đặt hạn 24h theo chốt Lead #31)
  recordAuditLog({
    actorId: caller.id,
    actorName: caller.fullName,
    actorCode: caller.employeeCode,
    eventType: 'ISSUE_TEMP_PASSWORD',
    target: target.employeeCode,
    content: `Cấp mật khẩu tạm cho tài khoản ${target.fullName} (${target.employeeCode}).`,
  });

  return {
    employeeCode: target.employeeCode,
    fullName: target.fullName,
    phone: target.phone,
    tempPassword,
    expiresAt: null,
  };
}
