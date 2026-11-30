# Rules cho dự án FE Tiệm Đồng Điệu

## Tech stack (bắt buộc)
React 19 + Vite + TypeScript strict, Ant Design, React Router DOM. Không thêm thư viện ngoài nếu chưa nêu lý do trong plan.

## Nguồn sự thật
Tài liệu nằm trong /docs. Dự án dựng từ đầu, KHÔNG có Figma hay ảnh thiết kế.
Thứ tự ưu tiên khi mâu thuẫn:
01_design-system (giao diện) > 03 AC/US + 04 nhập liệu (hành vi, quy tắc, thông báo lỗi) > 07 mô tả màn hình (bố cục) > suy đoán.
Không tự bịa quy tắc nghiệp vụ. Thiếu hoặc mâu thuẫn thì ghi vào docs/OPEN_QUESTIONS.md, dùng giá trị tạm có đánh dấu // TODO(open-question).
Chỗ nào chưa có mô tả bố cục: dùng bố cục chuẩn của antd cho hệ thống quản trị, và ghi vào OPEN_QUESTIONS.md.

## Quy ước
- Màu, font, bo góc chỉ cấu hình ở src/theme/themeConfig.ts. Cấm hardcode mã màu trong component.
- Màu nhãn trạng thái đơn nằm duy nhất ở src/constants/orderStatus.ts.
- Chuỗi hiển thị tiếng Việt có dấu, đúng từng chữ như tài liệu, đặt ở src/constants/messages.ts.
- Mỗi module một thư mục src/features/<module>; component dùng chung ở src/components, tái sử dụng, không viết lại.
- Một màn hình có nhiều trạng thái (mặc định, lỗi, thành công, rỗng) là MỘT trang; popup là Modal.
- Chỉ làm đúng phạm vi được giao trong lượt, không làm thừa.
- Làm xong phải chạy npm run build và npm run lint sạch lỗi, rồi báo cáo AC đáp ứng / chưa đáp ứng.