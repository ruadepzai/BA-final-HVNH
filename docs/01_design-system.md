# Design system – Tiệm Đồng Điệu

## Design tokens (map vào antd ConfigProvider theme.token)
- colorPrimary: #315C91 | nền nhạt của primary (menu active, hover): #EAF0F7
- Xanh dương trạng thái: #2474BF | Tím: #7B5EA7
- colorSuccess: #2E8B57 | colorWarning: #E0A800 | colorError: #C0392B
- colorText: #333333 | colorTextSecondary: #666666
- colorBgLayout (nền trang): #FAFAFA | colorBgContainer: #FFFFFF
- Nền vô hiệu / chỉ đọc: #E9E9E9 (chữ #666666) | Viền: #C8C8C8
- Font: Inter. Cỡ chữ: 24, 18, 14, 12. Spacing: 8, 16, 24. borderRadius: 8.

## Nút (3 loại x 2 trạng thái)
- Chính: nền #315C91, chữ trắng
- Phụ: nền trắng, viền + chữ #315C91
- Nguy hiểm: nền #C0392B, chữ trắng
- Vô hiệu (cả 3 loại): nền #E9E9E9, chữ #666666

## Ô nhập liệu
- Văn bản, Mật khẩu (icon mắt, dòng gợi ý "Ít nhất 8 ký tự, gồm chữ và số."), Ngày giờ, Danh sách chọn
- Trạng thái: Bình thường, Lỗi (viền #C0392B + dòng lỗi đỏ dưới ô), Chỉ đọc (nền #E9E9E9)
- Nhãn trường bắt buộc có dấu * đỏ
- Ô tìm kiếm: có nút x bên phải khi đã nhập chữ
- Mọi Danh sách chọn dùng làm bộ lọc có sẵn lựa chọn đầu tiên "Tất cả ..."

## Nhãn trạng thái đơn (Tag, nền màu + chữ trắng, riêng "Chờ cọc" chữ #333333)
Chờ cọc #E0A800 | Chờ xác nhận #2474BF | Đã đặt #7B5EA7 | Đang thuê #2E8B57 | Đã trả #666666 | Đã hủy #C0392B

## Component dùng chung
- Nhãn tồn kho: "Còn" (nền #2E8B57) / "Hết" (nền #C0392B), chữ trắng
- Thẻ mẫu: ảnh, tên (tối đa 2 dòng), giá dạng "300.000 đ/ngày", nhãn Còn/Hết; thẻ Hết hiển thị mờ
- Dòng trang phục: ảnh nhỏ, tên mẫu, "Mã mẫu – Size" (vd MTP0001 – M), số lượng
- Bảng dữ liệu: dòng tiêu đề nền #E9E9E9 chữ đậm; dòng dữ liệu kẻ đường #C8C8C8
- Phân trang: "Trước", "Sau", "Trang x/y"
- Banner lỗi: khung đỏ đặt trên form hoặc đầu danh sách, chỉ có chữ, không có nút
- Popup xác nhận: dùng nút Nguy hiểm cho hành động thêm bản "Nguy hiểm" (xác nhận)
- Trạng thái rỗng: "Chưa có ... nào." và "Không tìm thấy kết quả phù hợp. Hãy đổi từ khóa hoặc bộ lọc." (không có nút)

## Layout nội bộ
- Header: tên tiệm, chuông kèm số thông báo, tên người dùng có dropdown (Hồ sơ cá nhân, Đăng xuất). KHÔNG ghi vai trò ở header.
- Menu trái (luôn hiển thị đầy đủ, không thu gọn):
  - Đầu menu: "Vai trò: <tên vai trò>" (bỏ dòng phụ "Chức năng theo quyền")
  - VẬN HÀNH: Đơn thuê, Mẫu trang phục, Trang phục đang xử lý
  - KHÁCH HÀNG: Hồ sơ khách hàng
  - TÀI CHÍNH: Đối soát
  - HỆ THỐNG: Tài khoản nhân viên, Nhật ký thao tác
  - KHÔNG có mục "Chốt tiền mặt" và "Yêu cầu chờ duyệt"
  - Mục đang mở: màu #315C91 (nền #EAF0F7 nếu menu sáng), không dùng đỏ
- Menu chỉ hiện nhóm/mục mà vai trò hiện tại có quyền (theo ma trận phân quyền)

## Layout khách
- Header khách dùng chung component
- Footer khách: tên tiệm, địa chỉ, giờ mở cửa, số điện thoại, link Facebook