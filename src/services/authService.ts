import { MESSAGES } from '@/constants/messages';
import type { AuthenticatedStaff } from '@/types/auth';
import type { StaffAccount } from '@/types/staff';
import { isIsoExpired } from '@/utils/date';
import { generateSalt, hashPassword, verifyPassword } from '@/utils/security';
import { validatePasswordPolicy } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

function toAuthenticatedStaff(account: StaffAccount, mustChangePassword: boolean): AuthenticatedStaff {
  return {
    id: account.id,
    employeeCode: account.employeeCode,
    fullName: account.fullName,
    phone: account.phone,
    department: account.department,
    role: account.role,
    status: account.status,
    mustChangePassword,
  };
}

/**
 * 1.2.4 – Đăng nhập tài khoản nhân viên.
 * - Sai SĐT hoặc MK: báo lỗi chung, KHÔNG khóa tài khoản, KHÔNG ghi nhật ký.
 * - Đúng thông tin nhưng Bị khóa: báo tài khoản bị khóa.
 * - MK tạm quá 24h: báo hết hạn.
 * - MK tạm còn hạn: mở phiên bắt buộc đổi MK (chưa vào được chức năng nghiệp vụ).
 * - MK thường + Đang hoạt động: mở phiên + ghi nhật ký "Đăng nhập" với người làm là chính nhân viên.
 * TODO(open-question): Không tự động khóa sau 5 lần sai MK theo AC 1.2.3/1.2.4 (docs/OPEN_QUESTIONS.md mục 1).
 */
export async function loginStaff(
  phone: string,
  password: string,
): Promise<AuthenticatedStaff> {
  await simulateNetworkDelay();

  const trimmedPhone = phone.trim();
  const fieldErrors: Record<string, string> = {};
  if (!trimmedPhone) {
    fieldErrors.phone = MESSAGES.validation.requiredInput('số điện thoại');
  }
  if (!password) {
    fieldErrors.password = MESSAGES.validation.requiredInput('mật khẩu');
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const account = mockDb.staffAccounts.find((s) => s.phone === trimmedPhone);
  if (!account) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }

  const matched = await verifyPassword(password, account.passwordSalt, account.passwordHash);
  if (!matched) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }

  // AC 1.2.4 mục 4: Chỉ thông báo tài khoản bị khóa khi cả SĐT và MK đều đúng
  if (account.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.accountLocked);
  }

  if (account.isTempPassword) {
    if (isIsoExpired(account.tempPasswordExpiresAt)) {
      throw new ServiceError('EXPIRED', MESSAGES.auth.tempPasswordExpired);
    }
    return toAuthenticatedStaff(account, true);
  }

  // AC 1.2.4 mục 8: Ghi sự kiện "Đăng nhập" với người làm là chính nhân viên đăng nhập
  recordAuditLog({
    actorId: account.id,
    actorName: account.fullName,
    actorCode: account.employeeCode,
    eventType: 'LOGIN',
    target: account.employeeCode,
    content: 'Đăng nhập thành công vào hệ thống nội bộ.',
  });

  return toAuthenticatedStaff(account, false);
}

/**
 * 1.2.5 – Đổi mật khẩu tài khoản nhân viên (chế độ thường và chế độ bắt buộc).
 */
export async function changeStaffPassword(
  staffId: string,
  oldPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  await simulateNetworkDelay();

  const account = mockDb.staffAccounts.find((s) => s.id === staffId);
  if (!account) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (account.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }

  const fieldErrors: Record<string, string> = {};

  if (!oldPassword) {
    fieldErrors.oldPassword = MESSAGES.validation.requiredInput('mật khẩu cũ');
  }
  if (!newPassword) {
    fieldErrors.newPassword = MESSAGES.validation.requiredInput('mật khẩu mới');
  }
  if (!confirmPassword) {
    fieldErrors.confirmPassword = MESSAGES.validation.requiredInput('xác nhận mật khẩu mới');
  }

  if (!fieldErrors.oldPassword) {
    const oldMatched = await verifyPassword(oldPassword, account.passwordSalt, account.passwordHash);
    if (!oldMatched) {
      // AC 1.2.5 mục 3.6: Nhập sai mật khẩu cũ nhiều lần không làm khóa tài khoản
      fieldErrors.oldPassword = MESSAGES.validation.oldPasswordIncorrect;
    }
  }

  if (!fieldErrors.newPassword) {
    const policyErr = validatePasswordPolicy(newPassword);
    if (policyErr) {
      fieldErrors.newPassword = policyErr;
    } else if (oldPassword && newPassword === oldPassword) {
      fieldErrors.newPassword = MESSAGES.validation.newPasswordSameAsOld;
    }
  }

  if (!fieldErrors.confirmPassword && newPassword !== confirmPassword) {
    fieldErrors.confirmPassword = MESSAGES.validation.passwordConfirmMismatch;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const newSalt = generateSalt(16);
  const newHash = await hashPassword(newPassword, newSalt);

  account.passwordSalt = newSalt;
  account.passwordHash = newHash;
  account.isTempPassword = false;
  account.tempPasswordExpiresAt = null;
  account.updatedAt = new Date().toISOString();

  // AC 1.2.5 mục 6: Nhật ký chỉ ghi sự kiện "Đổi mật khẩu", không ghi mật khẩu
  recordAuditLog({
    actorId: account.id,
    actorName: account.fullName,
    actorCode: account.employeeCode,
    eventType: 'CHANGE_PASSWORD',
    target: account.employeeCode,
    content: 'Nhân viên thay đổi mật khẩu đăng nhập.',
  });
}

/**
 * Đồng bộ phiên đăng nhập hiện tại với dữ liệu mới nhất trong mockDb:
 * - Nếu tài khoản vừa bị khóa -> báo trạng thái bị khóa để chặn ngay (AC 1.2.3 mục 4.3, AC 2.1.1 mục 7).
 * - Nếu Chủ cửa hàng vừa đổi Bộ phận/Vai trò -> quyền mới có hiệu lực ngay ở yêu cầu kế tiếp (AC 1.2.2 mục 4.2, AC 2.1.1 mục 8).
 */
export function readLatestStaffSession(staffId: string): AuthenticatedStaff | null {
  const account = mockDb.staffAccounts.find((s) => s.id === staffId);
  if (!account) return null;
  if (account.status === 'LOCKED') return null;
  return toAuthenticatedStaff(account, account.isTempPassword);
}
