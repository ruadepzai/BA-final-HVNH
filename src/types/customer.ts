export type CustomerType = 'INDIVIDUAL' | 'GROUP' | 'ORGANIZATION';

export interface CustomerProfile {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  address: string;
  hasLoginAccount: boolean;
  /** 3 trường nội bộ chỉ hiển thị cho nhân viên, ẩn hoàn toàn phía khách (AC-1.1.4-03 & AC-1.1.5-06) */
  customerType: CustomerType;
  internalNote: string;
  idVerified: boolean;
  /** Thông tin xác thực băm một chiều có salt (chỉ có khi hasLoginAccount = true) */
  passwordHash: string | null;
  passwordSalt: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

/**
 * Dữ liệu trả ra cho chính khách hàng trên màn Hồ sơ cá nhân (1.1.4 & 1.1.5):
 * tuyệt đối không chứa 3 trường nội bộ hay thông tin băm mật khẩu.
 */
export interface CustomerPublicProfile {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  address: string;
}

export interface StaffCustomerEditPermissions {
  canEdit: boolean;
  canEditFullName: boolean;
  canEditPhone: boolean;
  canEditAddress: boolean;
  canEditInternalFields: boolean;
  canIssueTempPassword: boolean;
}
