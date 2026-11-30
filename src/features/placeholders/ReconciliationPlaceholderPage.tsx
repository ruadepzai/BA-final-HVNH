import { PlaceholderPage } from '@/components';

export default function ReconciliationPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Đối soát"
      moduleCode="Module 5.1.2"
      description="Đối soát ảnh bill cọc giữ lịch và các khoản chuyển khoản (Khớp / Không khớp)."
      plannedFeatures={[
        '5.1.2 – Xác nhận kết quả đối soát cọc và chuyển khoản (Kế toán thao tác; Chủ cửa hàng xem)',
        '4.2.6 – Tự động chuyển đơn sang Đã đặt khi đối soát Khớp',
      ]}
    />
  );
}
