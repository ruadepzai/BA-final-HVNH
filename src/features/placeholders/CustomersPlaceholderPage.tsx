import { PlaceholderPage } from '@/components';

export default function CustomersPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Hồ sơ khách hàng"
      moduleCode="Module 1.1"
      description="Tra cứu hồ sơ khách hàng, chỉnh sửa thông tin hồ sơ và cấp mật khẩu tạm cho tài khoản khách."
      plannedFeatures={[
        '1.1.5 – Chỉnh sửa hồ sơ khách hàng (theo phân quyền)',
        '1.1.6 – Tìm kiếm hồ sơ khách hàng theo mã khách, họ tên, SĐT',
        '1.1.8 – Cấp mật khẩu tạm cho tài khoản khách sau khi xác minh',
      ]}
    />
  );
}
