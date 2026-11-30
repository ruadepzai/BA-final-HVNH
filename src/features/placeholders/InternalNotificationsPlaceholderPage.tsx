import { PlaceholderPage } from '@/components';

export default function InternalNotificationsPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Thông báo nội bộ"
      moduleCode="Module 7.1.2"
      description="Danh sách thông báo theo vai trò: bill chờ đối soát (TB-N1), yêu cầu hủy chờ duyệt (TB-N2), tổng hợp hằng ngày cho Kho (TB-N3)."
      plannedFeatures={[
        'TB-N1 – Có bill chờ đối soát (Kế toán)',
        'TB-N2 – Có yêu cầu hủy chờ duyệt (Trưởng bộ phận Kinh doanh, Chủ cửa hàng)',
        'TB-N3 – Tổng hợp hằng ngày đơn đến hạn trả / đến lấy (NV Kho)',
      ]}
    />
  );
}
