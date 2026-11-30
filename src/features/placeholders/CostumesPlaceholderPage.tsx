import { PlaceholderPage } from '@/components';

export default function CostumesPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Mẫu trang phục"
      moduleCode="Module 3.1"
      description="Quản lý danh mục mẫu trang phục và tồn kho theo cặp mẫu + size."
      plannedFeatures={[
        '3.1.1 & 3.1.2 – Thêm và chỉnh sửa thông tin mẫu trang phục',
        '3.1.4 – Thiết lập tổng số lượng theo mẫu và size',
        '3.1.5 – Xem số lượng trang phục theo trạng thái (Sẵn sàng, Đang giữ chỗ, Đã để riêng, Đang cho thuê, Đang xử lý)',
        '3.1.8 – Tìm kiếm mẫu trang phục nội bộ',
      ]}
    />
  );
}
