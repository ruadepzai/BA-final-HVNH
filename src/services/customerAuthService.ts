import { MESSAGES } from '@/constants/messages';
import type { DemoCustomerSession } from '@/types/auth';
import type { CustomerProfile, CustomerPublicProfile } from '@/types/customer';
import { generateSalt, hashPasswordSync } from '@/utils/security';
import {
  validatePasswordPolicy,
  validateStaffFullName,
  validateVietnamesePhone,
} from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

function toCustomerSession(profile: CustomerProfile): DemoCustomerSession {
  return {
    id: profile.id,
    customerCode: profile.customerCode,
    fullName: profile.fullName,
    phone: profile.phone,
    mustChangePassword: profile.mustChangePassword,
  };
}

function toPublicProfile(profile: CustomerProfile): CustomerPublicProfile {
  return {
    id: profile.id,
    customerCode: profile.customerCode,
    fullName: profile.fullName,
    phone: profile.phone,
    address: profile.address,
  };
}

/**
 * Validate Họ tên khách hàng theo AC-1.1.1-03.2 & STT 6:
 * 2–100 ký tự, chỉ chữ cái (kể cả tiếng Việt) và khoảng trắng.
 */
export function validateCustomerFullName(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return MESSAGES.customerAccount.requiredField(MESSAGES.customerAccount.fullNameLabel);
  }
  const baseErr = validateStaffFullName(trimmed);
  if (baseErr) {
    return MESSAGES.customerAccount.fullNameInvalidError;
  }
  // Chỉ chữ cái Unicode và khoảng trắng
  if (!/^[\p{L}\s]+$/u.test(trimmed)) {
    return MESSAGES.customerAccount.fullNameInvalidError;
  }
  return null;
}

export function validateCustomerAddress(raw: string): string | null {
  if (raw.trim().length > 255) {
    return MESSAGES.customerAccount.addressMaxError;
  }
  return null;
}

export interface RegisterCustomerPayload {
  fullName: string;
  phone: string;
  address: string;
  password: string;
  confirmPassword: string;
}

/**
 * 1.1.1 – Đăng ký tài khoản khách:
 * - Validate 5 trường theo STT 6, 7, 8, 9, 10.
 * - SĐT trùng hồ sơ ĐÃ có tài khoản → chặn "Số điện thoại đã được đăng ký."
 * - SĐT trùng hồ sơ CHƯA có tài khoản → gắn tài khoản vào hồ sơ đó, giữ nguyên Mã khách, Họ tên, Địa chỉ & lịch sử đơn (AC-1.1.1-04.2 ĐX-02).
 * - SĐT chưa có hồ sơ → tạo hồ sơ mới KHxxxx, Loại khách "Cá nhân", gắn tài khoản.
 * - Lưu mật khẩu dạng băm một chiều có salt; không tự đăng nhập (AC-1.1.1-06.2).
 */
export async function registerCustomer(
  payload: RegisterCustomerPayload,
): Promise<CustomerPublicProfile> {
  await simulateNetworkDelay();

  const fieldErrors: Record<string, string> = {};

  const trimmedName = payload.fullName.trim();
  if (!trimmedName) {
    fieldErrors.fullName = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.fullNameLabel,
    );
  } else {
    const nameErr = validateCustomerFullName(trimmedName);
    if (nameErr) fieldErrors.fullName = nameErr;
  }

  const trimmedPhone = payload.phone.trim();
  if (!trimmedPhone) {
    fieldErrors.phone = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.phoneLabel,
    );
  } else if (validateVietnamesePhone(trimmedPhone)) {
    fieldErrors.phone = MESSAGES.customerAccount.phoneInvalidError;
  }

  const addrErr = validateCustomerAddress(payload.address);
  if (addrErr) {
    fieldErrors.address = addrErr;
  }

  if (!payload.password) {
    fieldErrors.password = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.passwordLabel,
    );
  } else if (validatePasswordPolicy(payload.password)) {
    fieldErrors.password = MESSAGES.customerAccount.passwordInvalidError;
  }

  if (!payload.confirmPassword) {
    fieldErrors.confirmPassword = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.confirmPasswordLabel,
    );
  } else if (payload.confirmPassword !== payload.password) {
    fieldErrors.confirmPassword = MESSAGES.customerAccount.confirmPasswordMismatchError;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const existing = mockDb.customers.find((c) => c.phone === trimmedPhone);
  if (existing && existing.hasLoginAccount) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerAccount.phoneAlreadyRegisteredError,
      { phone: MESSAGES.customerAccount.phoneAlreadyRegisteredError },
    );
  }

  const salt = generateSalt();
  const passwordHash = hashPasswordSync(payload.password, salt);

  if (existing && !existing.hasLoginAccount) {
    // AC-1.1.1-04.2 (ĐX-02): Gắn tài khoản vào hồ sơ có sẵn, giữ nguyên Mã khách, Họ tên, Địa chỉ và lịch sử đơn
    existing.hasLoginAccount = true;
    existing.passwordSalt = salt;
    existing.passwordHash = passwordHash;
    existing.mustChangePassword = false;
    return toPublicProfile(existing);
  }

  const customerCode = `KH${String(mockDb.nextCustomerSequence).padStart(4, '0')}`;
  const created: CustomerProfile = {
    id: `cus-${mockDb.nextCustomerSequence}`,
    customerCode,
    fullName: trimmedName,
    phone: trimmedPhone,
    address: payload.address.trim(),
    hasLoginAccount: true,
    customerType: 'INDIVIDUAL',
    internalNote: '',
    idVerified: false,
    passwordHash,
    passwordSalt: salt,
    mustChangePassword: false,
    createdAt: new Date().toISOString(),
  };
  mockDb.nextCustomerSequence += 1;
  mockDb.customers.push(created);

  return toPublicProfile(created);
}

/**
 * 1.1.2 – Đăng nhập tài khoản khách:
 * - Báo lỗi chung "Số điện thoại hoặc mật khẩu không đúng." khi sai SĐT hoặc sai MK.
 * - Tuyệt đối KHÔNG khóa tài khoản khách dù sai bao nhiêu lần (AC-1.1.2-05).
 * - Nếu mustChangePassword = true → chuyển bắt buộc đổi mật khẩu (1.1.3).
 */
export async function loginCustomer(
  phone: string,
  password: string,
): Promise<DemoCustomerSession> {
  await simulateNetworkDelay();

  const fieldErrors: Record<string, string> = {};
  const trimmedPhone = phone.trim();
  if (!trimmedPhone) {
    fieldErrors.phone = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.phoneLabel,
    );
  }
  if (!password) {
    fieldErrors.password = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.passwordLabel,
    );
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const customer = mockDb.customers.find(
    (c) => c.phone === trimmedPhone && c.hasLoginAccount,
  );
  if (!customer || !customer.passwordHash || !customer.passwordSalt) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.customerAccount.invalidLoginError);
  }

  const computedHash = hashPasswordSync(password, customer.passwordSalt);
  if (computedHash !== customer.passwordHash) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.customerAccount.invalidLoginError);
  }

  return toCustomerSession(customer);
}

export function readLatestCustomerSession(customerId: string): DemoCustomerSession | null {
  const found = mockDb.customers.find((c) => c.id === customerId && c.hasLoginAccount);
  return found ? toCustomerSession(found) : null;
}

/**
 * 1.1.3 – Đổi mật khẩu tài khoản khách (tự nguyện và bắt buộc từ mật khẩu tạm):
 * - Validate 3 trường bắt buộc, MK cũ đúng, MK mới ≥ 8 gồm chữ & số, khác MK cũ, khớp xác nhận.
 * - Cập nhật băm có salt mới, vô hiệu MK cũ/MK tạm, xóa cờ mustChangePassword.
 */
export async function changeCustomerPassword(
  customerId: string,
  oldPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<DemoCustomerSession> {
  await simulateNetworkDelay();

  const customer = mockDb.customers.find(
    (c) => c.id === customerId && c.hasLoginAccount,
  );
  if (!customer || !customer.passwordHash || !customer.passwordSalt) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.customerAccount.invalidLoginError);
  }

  const fieldErrors: Record<string, string> = {};
  if (!oldPassword) {
    fieldErrors.oldPassword = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.oldPasswordLabel,
    );
  }
  if (!newPassword) {
    fieldErrors.newPassword = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.newPasswordLabel,
    );
  }
  if (!confirmPassword) {
    fieldErrors.confirmPassword = MESSAGES.customerAccount.requiredField(
      MESSAGES.customerAccount.confirmNewPasswordLabel,
    );
  }
  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const oldComputed = hashPasswordSync(oldPassword, customer.passwordSalt);
  if (oldComputed !== customer.passwordHash) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerAccount.oldPasswordIncorrectError,
      { oldPassword: MESSAGES.customerAccount.oldPasswordIncorrectError },
    );
  }

  if (validatePasswordPolicy(newPassword)) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerAccount.passwordInvalidError,
      { newPassword: MESSAGES.customerAccount.passwordInvalidError },
    );
  }

  if (newPassword === oldPassword) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerAccount.newPasswordSameAsOldError,
      { newPassword: MESSAGES.customerAccount.newPasswordSameAsOldError },
    );
  }

  if (confirmPassword !== newPassword) {
    throw new ServiceError(
      'VALIDATION',
      MESSAGES.customerAccount.confirmPasswordMismatchError,
      { confirmPassword: MESSAGES.customerAccount.confirmPasswordMismatchError },
    );
  }

  const nextSalt = generateSalt();
  customer.passwordSalt = nextSalt;
  customer.passwordHash = hashPasswordSync(newPassword, nextSalt);
  customer.mustChangePassword = false;

  return toCustomerSession(customer);
}

/**
 * 1.1.4 – Xem hồ sơ cá nhân của chính khách đang đăng nhập (chỉ 4 trường, không lộ trường nội bộ).
 */
export async function getCustomerOwnProfile(
  customerId: string,
): Promise<CustomerPublicProfile> {
  await simulateNetworkDelay(120);
  const customer = mockDb.customers.find(
    (c) => c.id === customerId && c.hasLoginAccount,
  );
  if (!customer) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }
  return toPublicProfile(customer);
}

/**
 * 1.1.5 (Khách tự chỉnh sửa) – Chỉ cho phép sửa Họ và tên và Địa chỉ; không sửa SĐT/Mã khách; không đổi đơn đã tạo.
 */
export async function updateCustomerOwnProfile(
  customerId: string,
  payload: { fullName: string; address: string },
): Promise<CustomerPublicProfile> {
  await simulateNetworkDelay();

  const customer = mockDb.customers.find(
    (c) => c.id === customerId && c.hasLoginAccount,
  );
  if (!customer) {
    throw new ServiceError('NOT_FOUND', MESSAGES.common.loadError);
  }

  const fieldErrors: Record<string, string> = {};
  const trimmedName = payload.fullName.trim();
  const nameErr = validateCustomerFullName(trimmedName);
  if (nameErr) {
    fieldErrors.fullName = MESSAGES.customerAccount.fullNameInvalidError;
  }

  const trimmedAddress = payload.address.trim();
  const addrErr = validateCustomerAddress(trimmedAddress);
  if (addrErr) {
    fieldErrors.address = addrErr;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const changes: string[] = [];
  if (customer.fullName !== trimmedName) {
    changes.push(`Họ tên: "${customer.fullName}" → "${trimmedName}"`);
    customer.fullName = trimmedName;
  }
  if (customer.address !== trimmedAddress) {
    changes.push(`Địa chỉ: "${customer.address || '(trống)'}" → "${trimmedAddress || '(trống)'}"`);
    customer.address = trimmedAddress;
  }

  if (changes.length > 0) {
    recordAuditLog({
      actorId: customer.id,
      actorCode: customer.customerCode,
      actorName: customer.fullName,
      eventType: 'UPDATE_CUSTOMER_PROFILE',
      target: customer.customerCode,
      content: `Khách tự cập nhật hồ sơ ${customer.customerCode}: ${changes.join('; ')}.`,
    });
  }

  return toPublicProfile(customer);
}
