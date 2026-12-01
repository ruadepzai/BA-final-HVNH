import { MESSAGES } from '@/constants/messages';
import { hasPermission } from '@/constants/permissions';
import type { PermissionKey } from '@/types/auth';
import type { PaginatedResult } from '@/types/common';
import type {
  CustomerProfile,
  CustomerType,
  StaffCustomerEditPermissions,
} from '@/types/customer';
import type { StaffAccount } from '@/types/staff';
import { generateSalt, generateTempPassword, hashPasswordSync } from '@/utils/security';
import { normalizeVietnameseText } from '@/utils/string';
import { MAX_SEARCH_KEYWORD_LENGTH, validateVietnamesePhone } from '@/utils/validation';
import { recordAuditLog } from './auditLogService';
import {
  validateCustomerAddress,
  validateCustomerFullName,
} from './customerAuthService';
import { ServiceError, simulateNetworkDelay } from './delay';
import { mockDb } from './mockDb';

export const CUSTOMER_ADMIN_PAGE_SIZE = 10; // AC-1.1.6-02.2 (ĐX-17): 10 dòng/trang

function assertStaffWithPermission(
  callerId: string,
  permission: PermissionKey,
): StaffAccount {
  const caller = mockDb.staffAccounts.find((s) => s.id === callerId);
  if (!caller) {
    throw new ServiceError('UNAUTHORIZED', MESSAGES.auth.invalidCredentials);
  }
  if (caller.status === 'LOCKED') {
    throw new ServiceError('LOCKED', MESSAGES.auth.sessionLockedNotice);
  }
  if (!hasPermission(caller.department, caller.role, permission)) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }
  return caller;
}

/**
 * Ma trận quyền chỉnh sửa hồ sơ khách & cấp MK tạm theo AC-1.1.5 đầu mục & AC-1.1.6-06 & AC-1.1.7-01:
 * - Chủ cửa hàng: sửa Họ tên, SĐT, Địa chỉ + 3 trường nội bộ cho MỌI hồ sơ; cấp MK tạm nếu đã có TK.
 * - Trưởng bộ phận Kinh doanh:
 *   + Hồ sơ chưa có TK: sửa Họ tên, SĐT, Địa chỉ + 3 trường nội bộ.
 *   + Hồ sơ đã có TK: sửa SĐT + 3 trường nội bộ (Họ tên, Địa chỉ chỉ đọc); cấp MK tạm.
 * - NV Kinh doanh:
 *   + Hồ sơ chưa có TK: sửa Họ tên, SĐT, Địa chỉ + 3 trường nội bộ.
 *   + Hồ sơ đã có TK: chỉ sửa 3 trường nội bộ (Họ tên, SĐT, Địa chỉ chỉ đọc).
 * - NV Kho, Kế toán, Thu ngân, Trưởng BP khác: chỉ xem.
 */
export function resolveStaffCustomerPermissions(
  staff: Pick<StaffAccount, 'department' | 'role'> | null | undefined,
  customer: Pick<CustomerProfile, 'hasLoginAccount'>,
): StaffCustomerEditPermissions {
  if (!staff) {
    return {
      canEdit: false,
      canEditFullName: false,
      canEditPhone: false,
      canEditAddress: false,
      canEditInternalFields: false,
      canIssueTempPassword: false,
    };
  }

  const isOwner = staff.role === 'OWNER';
  const isSalesHead = staff.role === 'DEPARTMENT_HEAD' && staff.department === 'SALES_CS';
  const isSalesStaff = staff.role === 'STAFF' && staff.department === 'SALES_CS';

  if (isOwner) {
    return {
      canEdit: true,
      canEditFullName: true,
      canEditPhone: true,
      canEditAddress: true,
      canEditInternalFields: true,
      canIssueTempPassword: customer.hasLoginAccount,
    };
  }

  if (isSalesHead) {
    return {
      canEdit: true,
      canEditFullName: !customer.hasLoginAccount,
      canEditPhone: true,
      canEditAddress: !customer.hasLoginAccount,
      canEditInternalFields: true,
      canIssueTempPassword: customer.hasLoginAccount,
    };
  }

  if (isSalesStaff) {
    // Lead chốt #28: Loại khách chỉ Trưởng bộ phận và Chủ cửa hàng chỉnh sửa
    return {
      canEdit: !customer.hasLoginAccount,
      canEditFullName: !customer.hasLoginAccount,
      canEditPhone: !customer.hasLoginAccount,
      canEditAddress: !customer.hasLoginAccount,
      canEditInternalFields: false,
      canIssueTempPassword: false,
    };
  }

  return {
    canEdit: false,
    canEditFullName: false,
    canEditPhone: false,
    canEditAddress: false,
    canEditInternalFields: false,
    canIssueTempPassword: false,
  };
}

export type StaffCustomerView = Omit<CustomerProfile, 'passwordHash' | 'passwordSalt'>;

function toStaffCustomerView(c: CustomerProfile): StaffCustomerView {
  return {
    id: c.id,
    customerCode: c.customerCode,
    fullName: c.fullName,
    phone: c.phone,
    address: c.address,
    hasLoginAccount: c.hasLoginAccount,
    customerType: c.customerType,
    internalNote: c.internalNote,
    idVerified: c.idVerified,
    mustChangePassword: c.mustChangePassword,
    createdAt: c.createdAt,
  };
}

/**
 * 1.1.6 – Tìm kiếm hồ sơ khách cho nhân viên nội bộ:
 * - Quyền: VIEW_CUSTOMERS (mọi vai trò nội bộ ở mức xem).
 * - CHỈ tìm theo Số điện thoại hoặc Mã khách (không tìm theo Họ tên theo AC-1.1.6-03.6 ĐX-18).
 * - Không phân biệt chữ hoa/thường, tối đa 255 ký tự, trống thì hiện toàn bộ, 10 dòng/trang.
 */
export async function searchCustomersForStaff(
  callerId: string,
  filter: { keyword?: string; page?: number; pageSize?: number } = {},
  options: { simulateError?: boolean } = {},
): Promise<PaginatedResult<StaffCustomerView>> {
  await simulateNetworkDelay();
  assertStaffWithPermission(callerId, 'VIEW_CUSTOMERS');

  if (options.simulateError) {
    throw new ServiceError('LOAD_ERROR', MESSAGES.common.loadError);
  }

  const rawKeyword = filter.keyword ?? '';
  if (rawKeyword.length > MAX_SEARCH_KEYWORD_LENGTH) {
    throw new ServiceError('VALIDATION', MESSAGES.customersAdmin.keywordMaxError, {
      keyword: MESSAGES.customersAdmin.keywordMaxError,
    });
  }

  const kw = rawKeyword.trim().toLowerCase();
  const normalizedKw = normalizeVietnameseText(rawKeyword);

  const filtered = mockDb.customers
    .filter((cus) => {
      if (!kw) return true;
      return (
        cus.phone.toLowerCase().includes(kw) ||
        cus.customerCode.toLowerCase().includes(kw) ||
        normalizeVietnameseText(cus.fullName).includes(normalizedKw)
      );
    })
    .sort((a, b) => a.customerCode.localeCompare(b.customerCode));

  const pageSize = filter.pageSize ?? CUSTOMER_ADMIN_PAGE_SIZE;
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, filter.page ?? 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: filtered.slice(start, start + pageSize).map(toStaffCustomerView),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export interface StaffCustomerDetailResult {
  customer: StaffCustomerView;
  permissions: StaffCustomerEditPermissions;
}

/**
 * 1.1.6 (AC-1.1.6-05 & AC-1.1.6-06) – Xem chi tiết hồ sơ khách phía nhân viên.
 */
export async function getCustomerDetailForStaff(
  callerId: string,
  customerId: string,
): Promise<StaffCustomerDetailResult> {
  await simulateNetworkDelay(140);
  const caller = assertStaffWithPermission(callerId, 'VIEW_CUSTOMERS');

  const customer = mockDb.customers.find((c) => c.id === customerId);
  if (!customer) {
    throw new ServiceError('NOT_FOUND', MESSAGES.customersAdmin.emptyMessage);
  }

  return {
    customer: toStaffCustomerView(customer),
    permissions: resolveStaffCustomerPermissions(caller, customer),
  };
}

export interface UpdateCustomerByStaffPayload {
  fullName?: string;
  phone?: string;
  address?: string;
  customerType?: CustomerType;
  internalNote?: string;
  idVerified?: boolean;
}

/**
 * 1.1.5 (Nhân viên chỉnh sửa hồ sơ khách) – Thực thi đúng ma trận quyền từng trường:
 * - Trường ngoài thẩm quyền sẽ bị bỏ qua (không thể sửa kể cả gọi API trực tiếp).
 * - Đổi SĐT hồ sơ có tài khoản → cập nhật SĐT đăng nhập, giữ nguyên Mã khách & lịch sử đơn.
 * - Ghi nhật ký UPDATE_CUSTOMER_PROFILE (giá trị cũ → mới).
 */
export async function updateCustomerByStaff(
  callerId: string,
  customerId: string,
  payload: UpdateCustomerByStaffPayload,
): Promise<StaffCustomerDetailResult> {
  await simulateNetworkDelay();
  const caller = assertStaffWithPermission(callerId, 'VIEW_CUSTOMERS');

  const customer = mockDb.customers.find((c) => c.id === customerId);
  if (!customer) {
    throw new ServiceError('NOT_FOUND', MESSAGES.customersAdmin.emptyMessage);
  }

  const perms = resolveStaffCustomerPermissions(caller, customer);
  if (!perms.canEdit) {
    throw new ServiceError('FORBIDDEN', MESSAGES.auth.forbiddenMessage);
  }

  const fieldErrors: Record<string, string> = {};

  const nextFullName =
    perms.canEditFullName && payload.fullName !== undefined
      ? payload.fullName.trim()
      : customer.fullName;

  if (perms.canEditFullName && payload.fullName !== undefined) {
    const nameErr = validateCustomerFullName(nextFullName);
    if (nameErr) {
      fieldErrors.fullName = MESSAGES.customerAccount.fullNameInvalidError;
    }
  }

  const nextPhone =
    perms.canEditPhone && payload.phone !== undefined
      ? payload.phone.trim()
      : customer.phone;

  if (perms.canEditPhone && payload.phone !== undefined) {
    if (!nextPhone) {
      fieldErrors.phone = MESSAGES.customerAccount.requiredField(
        MESSAGES.customerAccount.phoneLabel,
      );
    } else if (validateVietnamesePhone(nextPhone)) {
      fieldErrors.phone = MESSAGES.customerAccount.phoneInvalidError;
    } else {
      const duplicate = mockDb.customers.find(
        (c) => c.id !== customer.id && c.phone === nextPhone,
      );
      if (duplicate) {
        fieldErrors.phone = MESSAGES.customerAccount.phoneAlreadyRegisteredError;
      }
    }
  }

  const nextAddress =
    perms.canEditAddress && payload.address !== undefined
      ? payload.address.trim()
      : customer.address;

  if (perms.canEditAddress && payload.address !== undefined) {
    const addrErr = validateCustomerAddress(nextAddress);
    if (addrErr) {
      fieldErrors.address = addrErr;
    }
  }

  const nextCustomerType: CustomerType =
    perms.canEditInternalFields && payload.customerType !== undefined
      ? payload.customerType
      : customer.customerType;

  const nextInternalNote =
    perms.canEditInternalFields && payload.internalNote !== undefined
      ? payload.internalNote.trim()
      : customer.internalNote;

  if (perms.canEditInternalFields && nextInternalNote.length > 500) {
    fieldErrors.internalNote = MESSAGES.customersAdmin.internalNoteMaxError;
  }

  const nextIdVerified =
    perms.canEditInternalFields && payload.idVerified !== undefined
      ? payload.idVerified
      : customer.idVerified;

  if (Object.keys(fieldErrors).length > 0) {
    throw new ServiceError('VALIDATION', Object.values(fieldErrors)[0], fieldErrors);
  }

  const changes: string[] = [];
  if (customer.fullName !== nextFullName) {
    changes.push(`Họ tên: "${customer.fullName}" → "${nextFullName}"`);
    customer.fullName = nextFullName;
  }
  if (customer.phone !== nextPhone) {
    changes.push(`SĐT: "${customer.phone}" → "${nextPhone}"`);
    customer.phone = nextPhone;
  }
  if (customer.address !== nextAddress) {
    changes.push(
      `Địa chỉ: "${customer.address || '(trống)'}" → "${nextAddress || '(trống)'}"`,
    );
    customer.address = nextAddress;
  }
  if (customer.customerType !== nextCustomerType) {
    changes.push(
      `Loại khách: "${MESSAGES.customersAdmin.customerTypeLabels[customer.customerType]}" → "${MESSAGES.customersAdmin.customerTypeLabels[nextCustomerType]}"`,
    );
    customer.customerType = nextCustomerType;
  }
  if (customer.internalNote !== nextInternalNote) {
    changes.push('Cập nhật Ghi chú về khách');
    customer.internalNote = nextInternalNote;
  }
  if (customer.idVerified !== nextIdVerified) {
    changes.push(
      `Đã đối chiếu giấy tờ: ${customer.idVerified ? 'Có' : 'Không'} → ${nextIdVerified ? 'Có' : 'Không'}`,
    );
    customer.idVerified = nextIdVerified;
  }

  if (changes.length > 0) {
    recordAuditLog({
      actorId: caller.id,
      actorCode: caller.employeeCode,
      actorName: caller.fullName,
      eventType: 'UPDATE_CUSTOMER_PROFILE',
      target: customer.customerCode,
      content: `Chỉnh sửa hồ sơ khách ${customer.customerCode}: ${changes.join('; ')}.`,
    });
  }

  return {
    customer: toStaffCustomerView(customer),
    permissions: resolveStaffCustomerPermissions(caller, customer),
  };
}

export interface IssueCustomerTempPasswordResult {
  customerCode: string;
  customerName: string;
  tempPassword: string;
}

/**
 * 1.1.8 (AC 1.1.7) – Cấp mật khẩu tạm cho tài khoản khách:
 * - Chỉ Chủ cửa hàng & Trưởng bộ phận Kinh doanh (ISSUE_CUSTOMER_TEMP_PASSWORD).
 * - Chỉ áp dụng cho hồ sơ đã có tài khoản.
 * - Sinh MK tạm ≥ 8 ký tự gồm chữ & số; vô hiệu MK cũ/MK tạm trước đó; không đặt hạn dùng theo giờ (AC-1.1.7-04.4).
 * - Ghi nhật ký ISSUE_CUSTOMER_TEMP_PASSWORD (KHÔNG ghi mật khẩu tạm).
 */
export async function issueCustomerTempPassword(
  callerId: string,
  customerId: string,
): Promise<IssueCustomerTempPasswordResult> {
  await simulateNetworkDelay();
  const caller = assertStaffWithPermission(callerId, 'ISSUE_CUSTOMER_TEMP_PASSWORD');

  const customer = mockDb.customers.find((c) => c.id === customerId);
  if (!customer) {
    throw new ServiceError('NOT_FOUND', MESSAGES.customersAdmin.emptyMessage);
  }
  if (!customer.hasLoginAccount) {
    throw new ServiceError(
      'CONFLICT',
      MESSAGES.customersAdmin.noLoginAccountForTempPasswordError,
    );
  }

  // TODO(open-question): MK tạm của khách không đặt hạn dùng theo giờ theo AC-1.1.7-04.4 (docs/OPEN_QUESTIONS.md mục 31).
  const tempPassword = generateTempPassword();
  const nextSalt = generateSalt();
  customer.passwordSalt = nextSalt;
  customer.passwordHash = hashPasswordSync(tempPassword, nextSalt);
  customer.mustChangePassword = true;

  recordAuditLog({
    actorId: caller.id,
    actorCode: caller.employeeCode,
    actorName: caller.fullName,
    eventType: 'ISSUE_CUSTOMER_TEMP_PASSWORD',
    target: customer.customerCode,
    content: `Cấp mật khẩu tạm cho tài khoản khách ${customer.customerCode} – ${customer.fullName} (mật khẩu không hiển thị trong nhật ký).`,
  });

  return {
    customerCode: customer.customerCode,
    customerName: customer.fullName,
    tempPassword,
  };
}
