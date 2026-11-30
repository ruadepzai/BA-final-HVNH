# Project brief – FE Tiệm Đồng Điệu

## Mục tiêu
Dựng giao diện web từ đầu cho hệ thống quản lý cho thuê trang phục "Tiệm Đồng Điệu":
- Phần nội bộ: nhân viên quản lý đơn thuê, mẫu trang phục, khách hàng, đối soát, tài khoản, nhật ký
- Phần khách: [ĐIỀN: có / không, nếu có thì gồm những gì]

## Tech stack
- React 19, Vite, TypeScript (strict)
- Ant Design (bản ổn định mới nhất tương thích React 19)
- React Router DOM (createBrowserRouter), lazy load theo route
- Chưa có backend: mock data + service layer trả Promise có độ trễ giả

## Vai trò người dùng
[ĐIỀN theo ma trận phân quyền trong docs/04]

## Trạng thái đơn thuê
Chờ cọc → Chờ xác nhận → Đã đặt → Đang thuê → Đã trả / Đã hủy
(chi tiết chuyển trạng thái xem docs/05_bpmn.md)

## Nguồn sự thật
- Giao diện (màu, font, nút, ô nhập, nhãn, layout chung): docs/01_design-system.md
- Hành vi, quy tắc, thông báo lỗi: docs/03 (AC/US) và docs/04
- Bố cục từng màn hình: docs/07_mo-ta-man-hinh.md
- Khi mâu thuẫn: 01 (giao diện) > 03 + 04 (hành vi) > 07 (bố cục) > suy đoán
- Không tự bịa quy tắc nghiệp vụ. Thiếu hoặc mâu thuẫn thì ghi vào docs/OPEN_QUESTIONS.md

## Quy ước code
- Tên file/biến/hàm bằng tiếng Anh; chuỗi hiển thị tiếng Việt có dấu, tách vào src/constants/messages.ts
- Mỗi module một thư mục src/features/<module>
- Component dùng chung trong src/components
- Không hardcode mã màu; mọi màu lấy từ src/theme/themeConfig.ts
- Function component + hooks; không dùng any