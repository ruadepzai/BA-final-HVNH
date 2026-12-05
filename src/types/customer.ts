export interface CustomerProfile {
  id: string;
  customerCode: string;
  fullName: string;
  phone: string;
  address: string;
  hasLoginAccount: boolean;
  /** Thông tin xác thực băm một chiều có salt (chỉ có khi hasLoginAccount = true) */
  passwordHash: string | null;
  passwordSalt: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

/**
 * Dữ liệu trả ra cho chính khách hàng trên màn Hồ sơ cá nhân (1.1.4 & 1.1.5):
 * tuyệt đối không chứa thông tin băm mật khẩu.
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
  canIssueTempPassword: boolean;
}
