import { PlaceholderPage } from '@/components';

export default function OrdersPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Đơn thuê"
      moduleCode="Module 4.3 · 4.4 · 5.1.1 · 6.1"
      description="Quản lý danh sách đơn thuê, tạo đơn đặt trước / thuê trực tiếp tại quầy, tính tiền tự động, ghi nhận khoản thu, đề xuất & duyệt hủy đơn, giao nhận trang phục."
      plannedFeatures={[
        '4.3.1 & 4.3.2 – Tạo đơn đặt trước & đơn thuê trực tiếp tại quầy',
        '4.3.3 – Tính tiền tự động trên đơn thuê',
        '4.3.4, 4.3.5, 4.3.6 – Tìm kiếm, xem chi tiết và in phiếu thuê',
        '4.4.2 & 4.4.3 – Đề xuất hủy đơn và duyệt yêu cầu hủy theo thẩm quyền',
        '5.1.1 – Ghi nhận khoản thu (tiền mặt / chuyển khoản)',
        '6.1.1 & 6.1.2 – Xác nhận giao trang phục và nhận lại trang phục',
      ]}
    />
  );
}
