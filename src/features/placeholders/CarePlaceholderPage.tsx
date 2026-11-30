import { PlaceholderPage } from '@/components';

export default function CarePlaceholderPage() {
  return (
    <PlaceholderPage
      title="Trang phục đang xử lý"
      moduleCode="Module 3.2"
      description="Theo dõi danh sách trang phục đang giặt/sửa và xác nhận hoàn tất chuyển về Sẵn sàng."
      plannedFeatures={[
        '3.2.1 – Cập nhật trạng thái trang phục từ Đang xử lý sang Sẵn sàng',
        '3.2.2 – Xem danh sách trang phục đang xử lý',
      ]}
    />
  );
}
