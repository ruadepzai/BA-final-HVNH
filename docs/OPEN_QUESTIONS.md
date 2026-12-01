# Danh sách Câu hỏi mở & Mâu thuẫn tài liệu (OPEN_QUESTIONS)

Tài liệu này tổng hợp các điểm thiếu quy tắc, thiếu mô tả bố cục hoặc mâu thuẫn giữa các tài liệu trong thư mục `/docs` được phát hiện trong quá trình xây dựng FE Lượt 1 (nền tảng + Module 1.2 & Module 2.1).
Các vị trí dùng giá trị tạm trong mã nguồn đều được đánh dấu `// TODO(open-question)`.

---

## 1. Khóa tự động tài khoản nhân viên sau 5 lần nhập sai mật khẩu
- **Mâu thuẫn:**
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (sheet `PHÂN QUYỀN` dòng 13–14; sheet `NHẬP LIỆU` STT 13): ghi *"Sai mật khẩu 5 lần liên tiếp thì tài khoản Bị khóa; đếm lại khi đăng nhập đúng"*.
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (sheet `Đọc trước` dòng 10) và `docs/AC-1.2,2.1.docx` (AC 1.2.3 mục 6, AC 1.2.4 mục 3, Wireframe 1.2.3 mục 2.3): khẳng định **không khóa tự động** dù nhập sai mật khẩu bao nhiêu lần; chỉ Chủ cửa hàng khóa thủ công.
- **Giá trị tạm thời đang dùng:** Không tự động khóa tài khoản khi sai mật khẩu (theo `AC-1.2,2.1.docx` và sheet `Đọc trước`). Tham chiếu `src/services/authService.ts`.
- **Cần BA/KH xác nhận:** Chốt dứt điểm có khóa tự động sau 5 lần sai hay không.

## 2. Định dạng Mã nhân viên (`NVxxx` hay `NVxxxx`)
- **Mâu thuẫn:**
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (sheet `NHẬP LIỆU` STT 14): ghi `NVxxx` (3 chữ số).
  - `docs/AC-1.2,2.1.docx` (AC 1.2.1 mục 4, 1.2.2, 1.2.7) và `docs/[08] US.md` (1.2.1): ghi `NV + 4 chữ số (ví dụ NV0001)`.
- **Giá trị tạm thời đang dùng:** `NVxxxx` (4 chữ số, tăng dần từ `NV0001`). Tham chiếu `src/services/staffService.ts`.
- **Cần BA/KH xác nhận:** Thống nhất 3 chữ số hay 4 chữ số.

## 3. Tên menu trái nội bộ, vị trí mục "Thông báo" và lối vào "Đổi mật khẩu"
- **Mâu thuẫn / Thiếu:**
  - `docs/01_design-system.md` (ưu tiên giao diện cao nhất) quy định 4 nhóm / 7 mục menu (`Đơn thuê`, `Mẫu trang phục`, `Trang phục đang xử lý`, `Hồ sơ khách hàng`, `Đối soát`, `Tài khoản nhân viên`, `Nhật ký thao tác`), chuông Thông báo ở Header, dropdown người dùng gồm `Hồ sơ cá nhân`, `Đăng xuất` (không có `Tổng quan`).
  - `docs/AC-1.2,2.1.docx` (Wireframe 2.1.1) liệt kê `Tổng quan, Tài khoản nhân viên, Hồ sơ khách, Đơn thuê, Kho trang phục, Thu chi, Nhật ký thao tác`.
  - `docs/AC-1.1,7.1.docx` (AC 7.1.2-05) ghi menu trái có mục `"Thông báo"`.
  - `docs/AC-1.2,2.1.docx` (1.2.5) ghi "Vị trí vào chức năng trên menu" nhưng chưa chốt đặt ở menu trái, dropdown Header hay trong trang Hồ sơ cá nhân.
- **Giá trị tạm thời đang dùng:** Tuân thủ tuyệt đối `docs/01_design-system.md` cho 4 nhóm/7 mục menu + chuông thông báo ở Header; bổ sung thêm lối vào `"Đổi mật khẩu"` trong dropdown người dùng ở Header và trong trang Hồ sơ cá nhân (`src/layouts/InternalLayout.tsx`).
- **Cần BA/KH xác nhận:** Xác nhận đặt `"Đổi mật khẩu"` ở dropdown Header + Hồ sơ cá nhân và vị trí chuông Thông báo trên Header.

## 4. Khoảng ngày mặc định của màn "Nhật ký thao tác" (2.1.3)
- **Thiếu quy tắc:** Trong `docs/AC-1.2,2.1.docx`, dòng ID 7 (`Khoảng ngày mặc định | Khi mở màn hình`) bị để trống nội dung.
- **Giá trị tạm thời đang dùng:** 7 ngày gần nhất (từ 6 ngày trước đến hôm nay, định dạng `dd/mm/yyyy`). Tham chiếu `src/utils/date.ts`.
- **Cần BA/KH xác nhận:** Khoảng ngày mặc định khi mở màn Nhật ký thao tác (7 ngày / 30 ngày / hôm nay).

## 5. Định dạng Thời gian ở bảng Nhật ký thao tác (2.1.3)
- **Khác biệt:** AC 2.1.3 ghi `hh:mm dd/mm/yyyy`, trong khi `docs/04` STT 35 và `AC-1.1,7.1.docx` ghi `dd/mm/yyyy hh:mm`.
- **Giá trị tạm thời đang dùng:** Dùng `HH:mm DD/MM/YYYY` tại bảng Nhật ký thao tác (đúng AC 2.1.3) và `DD/MM/YYYY HH:mm` cho các mốc thời gian khác (hạn dùng mật khẩu tạm). Tham chiếu `src/utils/date.ts`.
- **Cần BA/KH xác nhận:** Thống nhất một định dạng thời gian cho toàn hệ thống hay giữ riêng ở Nhật ký.

## 6. Số bản ghi mỗi trang (Page Size)
- **Thiếu quy tắc:** Tài liệu chưa quy định số bản ghi trên mỗi trang cho `1.2.7 – Danh sách tài khoản nhân viên` và `2.1.3 – Nhật ký thao tác`.
- **Giá trị tạm thời đang dùng:** `10` bản ghi/trang. Tham chiếu `src/services/staffService.ts` và `src/services/auditLogService.ts`.
- **Cần BA/KH xác nhận:** Chốt page size mặc định (10 / 20 / 50).

## 7. Nút "Thử lại" ở trạng thái lỗi tải dữ liệu vs Quy ước Banner lỗi
- **Mâu thuẫn:**
  - `docs/01_design-system.md`: *"Banner lỗi: khung đỏ đặt trên form hoặc đầu danh sách, chỉ có chữ, không có nút."*
  - `docs/AC-1.2,2.1.docx` (AC 1.2.7 mục 7 & AC 2.1.3 mục 6): *"Hiển thị thông báo lỗi kèm nút 'Thử lại', khác với trạng thái danh sách trống."*
- **Giá trị tạm thời đang dùng:** Component `ErrorBanner` giữ đúng chuẩn chỉ chữ, không có nút cho lỗi form/đầu danh sách; tách riêng `LoadErrorState` hiển thị `ErrorBanner` kèm nút `"Thử lại"` bên dưới cho trạng thái lỗi tải danh sách (`src/components/ErrorBanner.tsx`).
- **Cần BA/KH xác nhận:** Xác nhận tách `ErrorBanner` (không nút) và khối lỗi tải bảng (có nút `"Thử lại"`).

## 8. Thông tin liên hệ hiển thị ở Footer khách
- **Thiếu dữ liệu:** `docs/01_design-system.md` yêu cầu Footer khách có: tên tiệm, địa chỉ, giờ mở cửa, số điện thoại, link Facebook. `docs/Tài liệu KH BA final.md` mới có tên tiệm (`Tiệm Đồng Điệu`) và giờ mở cửa (`8h30 – 20h30`), chưa có địa chỉ cụ thể, SĐT hotline và URL Facebook.
- **Giá trị tạm thời đang dùng:** Dữ liệu giữ chỗ trong `src/constants/messages.ts`.
- **Cần BA/KH xác nhận:** Cung cấp địa chỉ thực, số điện thoại hotline và đường dẫn Facebook chính thức của Tiệm Đồng Điệu.

## 9. Mô tả bố cục chi tiết cho Module 1.2 và 2.1 trong `docs/07_mo-ta-man-hinh.md`
- **Thiếu mô tả bố cục:** File `docs/07_mo-ta-man-hinh.md` hiện mới có màn mẫu `MH-1.1.01 – Danh sách mẫu trang phục`, chưa có mô tả bố cục riêng cho các màn của Module 1.2 và 2.1.
- **Giá trị tạm thời đang dùng:** Áp dụng đúng khung bố cục chuẩn từ `07_mo-ta-man-hinh.md` (`tiêu đề trang + nút góc phải → hàng bộ lọc → bảng → phân trang`) kết hợp bảng Wireframe trong `AC-1.2,2.1.docx` và chuẩn quản trị Ant Design.

## 10. Quan hệ giữa cột `Kế toán` và cột `Trưởng bộ phận` trong ma trận `docs/04`
- **Điểm chưa rõ:**
  - Ghi chú đầu sheet `PHÂN QUYỀN` (`docs/04_phan-quyen-nhap-lieu.xlsx`) nêu: *"Kế toán = Trưởng bộ phận Tài chính và kế toán; Thu ngân = Nhân viên Tài chính và kế toán."*
  - Tuy nhiên bảng ma trận lại tách thành hai cột riêng biệt (`Trưởng bộ phận` và `Kế toán`), trong đó cột `Kế toán` **không** được đánh dấu `X` ở `3.2.2 – Xem danh sách trang phục đang xử lý` và `4.4.3 – Duyệt yêu cầu theo thẩm quyền` (cột `Trưởng bộ phận` có đánh dấu `X` và cột O ghi "Mọi Trưởng bộ phận").
- **Giá trị tạm thời đang dùng:** Áp dụng nghiêm theo đúng 6 cột vai trò trong ma trận `docs/04` (`Kế toán` chỉ có các quyền được tick ở cột `Kế toán`, không tự suy ghép quyền cột `Trưởng bộ phận`). Tham chiếu `src/constants/permissions.ts`.
- **Cần BA/KH xác nhận:** Xác nhận `Kế toán` chỉ dùng quyền ở cột `Kế toán` hay có kế thừa cột `Trưởng bộ phận`.

## 11. Trang mặc định sau khi đăng nhập nội bộ
- **Thiếu quy tắc:** `docs/01_design-system.md` không có mục `Tổng quan`, chưa nêu rõ sau khi đăng nhập nội bộ mỗi vai trò sẽ vào màn hình nào đầu tiên.
- **Giá trị tạm thời đang dùng:** Điều hướng mặc định về `/admin/orders` (`Đơn thuê`, màn hình duy nhất mọi vai trò nội bộ đều có quyền xem theo `docs/04`). Tham chiếu `src/routes/router.tsx`.
- **Cần BA/KH xác nhận:** Xác nhận trang đích mặc định sau khi đăng nhập cho từng vai trò.


---

# Bổ sung Lượt 2 – Module 3.1, 3.2, 6.1

## 12. Ghi nhận tình trạng Bình thường / Lỗi / Mất & ảnh minh chứng ở 6.1.2 vs 6.1.3 & `docs/04`
- **Mâu thuẫn:**
  - `docs/AC-3.1,3.2,6.1.docx` (**AC 6.1.2** – AC2 mục 4, AC3, AC8): khẳng định ở Giai đoạn 1 màn hình Xác nhận nhận lại **KHÔNG có** ô chọn tình trạng (`Bình thường`, `Lỗi`, `Mất`), khung tải ảnh minh chứng hay ô nhập số lượng theo tình trạng (điền tay trên phiếu giấy phần C; ghi nhận điện tử chuyển sang 6.1.4 GĐ2); chỉ có `Giờ nhận thực tế` và `Ghi chú` không bắt buộc (≤ 500 ký tự), toàn bộ số lượng đơn chuyển `Đang cho thuê → Đang xử lý`.
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (`PHÂN QUYỀN` R54, `NHẬP LIỆU` STT 62–64), `docs/[08] US.md` và **AC 6.1.3** (AC3 & AC4) trong cùng file `AC-3.1,3.2,6.1.docx`: mô tả phân nhánh `Bình thường` / `Lỗi` (bắt buộc ghi chú + 1–5 ảnh) / `Mất` (bắt buộc ghi chú, tự trừ Tổng số lượng).
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Giao diện 6.1.2 tuân thủ đúng **AC 6.1.2** (chỉ Giờ nhận thực tế + Ghi chú ≤ 500 ký tự); tầng service 6.1.3 (`src/services/handoverService.ts` & `src/services/costumeService.ts`) đã cài đặt sẵn nhánh `RETURN_LOST` để kích hoạt ngay khi lên GĐ2 hoặc khi BA thống nhất lại.
- **Cần BA/KH xác nhận:** Chốt dứt điểm phân loại `Bình thường / Lỗi / Mất` ở GĐ1 hay GĐ2 và cập nhật đồng nhất giữa 6.1.2, 6.1.3 và `docs/04`.

## 13. Quyền chỉnh sửa mẫu trang phục (3.1.2) của Nhân viên Kho
- **Mâu thuẫn:**
  - `docs/AC-3.1,3.2,6.1.docx` (AC 3.1.1 AC1, AC 3.1.2 AC1, AC 3.1.8 AC1) và US bản 1: sau khi thêm mẫu, **NV Kho không có quyền sửa mẫu** (ẩn nút `"Sửa"`), chỉ **Trưởng bộ phận Kho** được sửa mẫu (toàn bộ trường).
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (`PHÂN QUYỀN` R22, `NHẬP LIỆU` STT 24–25) và US bản 2: NV Kho được sửa thông tin mô tả (Tên, Loại, Mô tả, Ảnh) nhưng bị khóa 2 ô Giá thuê & Mức cọc; Trưởng BP Kho sửa được tất cả.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Theo **AC 3.1.2 AC1** — cấp quyền `EDIT_COSTUME_INFO` riêng cho **Trưởng bộ phận Kho** (`src/constants/permissions.ts`), ẩn nút `"Sửa"` với NV Kho.
- **Cần BA/KH xác nhận:** Xác nhận NV Kho bị ẩn nút Sửa hoàn toàn hay được sửa trừ Giá thuê & Mức cọc.

## 14. Danh mục Size chuẩn theo từng loại trang phục (Q-01 trong AC 3.1.4)
- **Thiếu quy tắc:** `docs/04` STT 27 và AC 3.1.4 AC2 ghi danh mục size theo từng loại đang chờ KH xác nhận (Q-01).
- **Giá trị tạm thời đang dùng:** Gợi ý `XS, S, M, L, XL, XXL, Freesize` kèm cho phép nhập tự do qua ComboBox (`src/constants/costumes.ts`).
- **Cần BA/KH xác nhận:** Chốt danh mục size chuẩn theo từng loại trang phục (áo dài, váy, vest, giày, phụ kiện).

## 15. Điều hướng sau khi đóng Dialog "Thêm mẫu trang phục thành công!" (3.1.1)
- **Mâu thuẫn:**
  - `docs/AC-3.1,3.2,6.1.docx` (BPMN bước 14 & AC 3.1.1 AC3.6): bấm `"Đóng"` → điều hướng thẳng sang màn **`Thiết lập số lượng - [Mã mẫu]` (3.1.4)**.
  - Wireframe 3.1.1 mục 5.2 (cùng file): ghi bấm `"Đóng"` → điều hướng về danh sách Mẫu trang phục.
- **Giá trị tạm thời đang dùng:** Ưu tiên AC (`AC > Wireframe`) — tự động điều hướng sang `/admin/costumes/:id/inventory` (3.1.4) (`src/features/costumes/CostumeFormPage.tsx`).
- **Cần BA/KH xác nhận:** Xác nhận luồng chuyển thẳng sang 3.1.4 sau khi thêm mẫu mới.


---

# Bổ sung Lượt 3 – Module 4.1 & 4.3

## 16. Loại "Phụ kiện" ở phía Khách (4.1.1–4.1.3) vs 5 loại trang phục cố định ở `docs/04` STT 22 & Module 3.1
- **Mâu thuẫn:**
  - `docs/04_phan-quyen-nhap-lieu.xlsx` (sheet `NHẬP LIỆU` STT 22) và `AC-3.1,3.2,6.1.docx` (3.1.1, 3.1.2) quy định cố định 5 loại trang phục (`Áo dài`, `Váy dự tiệc`, `Vest`, `Trang phục diễn`, `Trang phục chụp ảnh`).
  - `docs/AC-4.1,4.3.docx` (4.1.1 AC2–AC3, 4.1.2 Wireframe 2.3/2.5, 4.1.3 AC3.5) yêu cầu menu 7 mục có thêm `Phụ kiện` tách riêng khỏi `"Tất cả trang phục"`, giá `"đ/món/ngày"` và ẩn bộ lọc Size/Giá khi xem Phụ kiện.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Bổ sung mã loại `'ACCESSORY'` (`Phụ kiện`) trong `src/types/costume.ts` & seed 2 mẫu phụ kiện (`MTP0007` giày size `36–38`, `MTP0008` quạt lụa size `Free`) trong `mockDb.ts` để kiểm thử đủ Module 4.1; giữ nguyên 5 loại cố định ở form thêm/sửa 3.1.
- **Cần BA/KH xác nhận:** Xác nhận form thêm/sửa mẫu (3.1.1, 3.1.2) có bổ sung lựa chọn `"Phụ kiện"` không.

## 17. Hiển thị thẻ mẫu "Hết" trên danh sách Khách (4.1.1 vs `docs/01_design-system.md`) — ĐÃ CHỐT
- **Mâu thuẫn:**
  - `docs/01_design-system.md`: *"Thẻ mẫu: ... thẻ Hết hiển thị mờ."*
  - `docs/AC-4.1,4.3.docx` (4.1.1 Wireframe mục 7): *"Thẻ 'Hết' vẫn hiển thị rõ như thẻ 'Còn', vẫn bấm xem chi tiết."*
- **Quyết định đã chốt bởi người dùng:** **Không làm mờ** thẻ mẫu `"Hết"` — hiển thị rõ bình thường kèm nhãn đỏ `"Hết"` (`src/components/CostumeCard.tsx`), khớp với `AC-4.1.1` Wireframe mục 7.

## 18. Hiển thị nút "Xác nhận giao" ở Chi tiết đơn `Đã đặt` còn nợ `> 0 đ` (4.3.5 vs 6.1.1)
- **Mâu thuẫn:**
  - `docs/AC-4.1,4.3.docx` (4.3.5 AC7.2 & Wireframe 7.3): chỉ khi `Còn phải thanh toán = 0` Kho mới thấy nút `"Xác nhận giao"` (khi còn nợ > 0 thì ẩn nút).
  - `docs/AC-3.1,3.2,6.1.docx` (6.1.1 AC3): kiểm thử trường hợp bấm `"Xác nhận giao"` trên đơn `Đã đặt` còn nợ `> 0` để vào màn 6.1.1 xem khung cảnh báo chặn giao và nút bị vô hiệu hóa.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Trên màn `4.3.5 Chi tiết đơn thuê` (`src/features/orders/OrderDetailPage.tsx`), tuân thủ AC 4.3.5 AC7.2 (ẩn nút `"Xác nhận giao"` khi còn nợ > 0 kèm thông báo nhắc cần thu đủ tiền); vẫn có thể mở trực tiếp URL `/admin/orders/:id/handover` để kiểm thử trạng thái chặn giao của 6.1.1.
- **Cần BA/KH xác nhận:** Chốt ẩn nút ở 4.3.5 hay vẫn hiện nút dẫn vào màn 6.1.1 ở trạng thái vô hiệu.



---

# Bổ sung Lượt 4 – Module 4.2, 4.4 & 5.1

## 19. Phạm vi GĐ1 của `4.2.5`, `4.4.1` và `5.1.3`
- **Mâu thuẫn:**
  - `docs/AC-4.2,4.4,5.1.docx` và `docs/[08] US.md` vẫn còn nội dung cho `4.2.5` (NV Kinh doanh kiểm tra bill và chuyển sang Chờ xác nhận), `4.4.1` (Chỉnh sửa đơn thuê có phê duyệt) và `5.1.3` (Chốt tiền mặt theo ca).
  - Tuy nhiên các tài liệu baseline chốt GĐ1 loại bỏ hẳn các mục này: `docs/06` (`Quy ước AC và US` dòng 16) ghi *"1.1.7 và 4.2.5 bỏ hẳn"*; `docs/04` (`PHÂN QUYỀN` R41, R50 và `NHẬP LIỆU` STT 49) ghi *"tải bill thì đơn tự sang Chờ xác nhận"* và *"GĐ1 chỉ duyệt yêu cầu hủy đơn; duyệt yêu cầu sửa đơn ở GĐ2 (4.4.1)"*; `docs/01_design-system.md` cấm đặt mục `"Chốt tiền mặt"` trên menu và `5.1.3` không nằm trong 54 chức năng GĐ1.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Không triển khai `4.2.5`, `4.4.1`, `5.1.3` ở GĐ1; khách tải bill ở `4.2.4` tự chuyển đơn sang `Chờ xác nhận` (`src/services/depositService.ts`).
- **Cần BA/KH xác nhận:** Cập nhật đồng bộ lại `AC-4.2,4.4,5.1.docx` và `[08] US.md` cho khớp baseline GĐ1.

## 20. Vị trí lối vào màn Duyệt yêu cầu hủy đơn (`4.4.3`)
- **Mâu thuẫn:**
  - `docs/01_design-system.md` (ưu tiên cao nhất về giao diện) quy định menu trái **KHÔNG có mục `"Yêu cầu chờ duyệt"`**.
  - `docs/AC-4.2,4.4,5.1.docx` (4.4.3 AC1–AC2 & SCR-4.4.3-01) mô tả mục menu `"Duyệt yêu cầu"` trong nhóm `VẬN HÀNH`.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Giữ nguyên 4 nhóm / 7 mục menu trái theo `docs/01_design-system.md`; đặt Tab `"Chờ duyệt hủy"` ngay trong màn `Đơn thuê` (`/admin/orders`, chỉ hiện với Chủ cửa hàng & Trưởng BP Kinh doanh), hỗ trợ đường dẫn từ thông báo `TB-N2` (`/admin/orders?tab=cancel-requests&requestId=...`) và gắn nút duyệt/từ chối trực tiếp trên `Chi tiết đơn thuê` (`/admin/orders/:id`). Tham chiếu `src/features/orders/OrderListPage.tsx`.
- **Cần BA/KH xác nhận:** Xác nhận đặt danh sách duyệt hủy dạng Tab trong `Đơn thuê`.

## 21. Trạng thái đơn được phép `"Đề xuất hủy"` (`4.4.2`)
- **Mâu thuẫn:**
  - `docs/AC-4.2,4.4,5.1.docx` (4.4.2 AC1.3) quy định nút `"Đề xuất hủy"` chỉ hiện khi đơn ở `Chờ xác nhận`.
  - `docs/04` (`NHẬP LIỆU` STT 50), `docs/AC-4.1,4.3.docx` (4.3.5 AC5.3, AC6.2, AC7.4) và chính `AC-4.4.3` (AC3.3–AC3.4) cho phép đề xuất và duyệt hủy cả đơn `Chờ xác nhận` lẫn `Đã đặt` (chưa giao).
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Cho phép `"Đề xuất hủy"` với cả đơn `Chờ xác nhận` và `Đã đặt` (`src/services/cancelApprovalService.ts`).
- **Cần BA/KH xác nhận:** Thống nhất lại câu chữ trong 4.4.2 AC1.3.

## 22. Trường bắt buộc và câu thông báo lỗi khi Duyệt/Từ chối hủy (`4.4.3`)
- **Mâu thuẫn:**
  - `docs/04` (`NHẬP LIỆU` STT 51–52): bắt buộc nhập `Lý do duyệt hoặc từ chối` (≤ 500 ký tự, lỗi `"Vui lòng nhập lý do."`), bắt buộc `Ghi chú xử lý cọc` nếu đơn đã có cọc giữ lịch (≤ 500 ký tự, lỗi `"Vui lòng ghi cách xử lý cọc."`), và lỗi xử lý trùng `"Yêu cầu đã được xử lý."`.
  - `docs/AC-4.2,4.4,5.1.docx` (4.4.3 BPMN bước 5, AC3.6, AC4.1): ghi lý do duyệt không bắt buộc, không nhắc `Ghi chú xử lý cọc`, và dùng thông báo `"Yêu cầu không còn ở trạng thái chờ duyệt."`.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Tuân thủ `docs/04` STT 51–52 (bắt buộc nhập lý do ở cả Duyệt và Từ chối, bắt buộc `Ghi chú xử lý cọc` khi đơn đã thu cọc `paidAmount > 0`, lỗi xử lý trùng `"Yêu cầu đã được xử lý."`). Tham chiếu `src/services/cancelApprovalService.ts` & `src/features/orders/CancelRequestDetailModal.tsx`.
- **Cần BA/KH xác nhận:** Chốt đồng bộ trường bắt buộc và câu thông báo lỗi giữa `docs/04` và `AC-4.4.3`.

## 23. Ngưỡng phân cấp thẩm quyền duyệt hủy giữa Trưởng BP Kinh doanh và Chủ cửa hàng (`4.4.3`)
- **Mâu thuẫn / Thiếu:**
  - `docs/AC-4.2,4.4,5.1.docx` (4.4.3 AC1 & AC6) nêu Trưởng bộ phận duyệt yêu cầu không vượt ngưỡng, Chủ cửa hàng duyệt yêu cầu vượt ngưỡng hoặc sự cố đặc biệt, nhưng chưa có giá trị ngưỡng cụ thể.
  - `docs/04` (`PHÂN QUYỀN` R49–R50 & `NHẬP LIỆU` STT 51) chốt: *"Chủ cửa hàng và Trưởng bộ phận Kinh doanh duyệt (4.4.3), người duyệt xem trước thì xử lý trước."*
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Cả Chủ cửa hàng và Trưởng BP Kinh doanh đều xem và xử lý được yêu cầu hủy đơn theo cơ chế ai duyệt trước xong trước (`src/services/cancelApprovalService.ts`).
- **Cần BA/KH xác nhận:** Xác nhận dùng cơ chế xem trước duyệt trước hay bổ sung ngưỡng tiền cụ thể ở GĐ2.

## 24. Vai trò được phép `"Ghi nhận khoản thu"` (`5.1.1`) và kế thừa của Trưởng BP Kinh doanh
- **Mâu thuẫn / Chưa rõ:**
  - `docs/AC-4.2,4.4,5.1.docx` (5.1.1 AC1) chỉ nêu vai trò `Thu ngân` ("theo ma trận phân quyền").
  - `docs/04` (`PHÂN QUYỀN` R51) tick `X` ở 3 cột `NV Kinh doanh`, `Kế toán`, `Thu ngân`, đồng thời để trống cột O (kế thừa của Trưởng bộ phận).
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Áp dụng đúng 3 cột được tick `X` trong ma trận `docs/04` (`NV Kinh doanh`, `Kế toán`, `Thu ngân`) trong `src/constants/permissions.ts`.
- **Cần BA/KH xác nhận:** Xác nhận Trưởng BP Kinh doanh có kế thừa quyền `Ghi nhận khoản thu` hay không.

## 25. `Ghi chú` và thông báo khi Đối soát `Không khớp` (`5.1.2`)
- **Mâu thuẫn:**
  - `docs/04` (`NHẬP LIỆU` STT 58, `PHÂN QUYỀN` R52) và `docs/06` (`Thông báo` R14): `Ghi chú` **bắt buộc** khi `Không khớp` (tối đa 500 ký tự, lỗi `"Vui lòng nhập ghi chú."`) và **KHÔNG có thông báo tự động trong hệ thống** (Kế toán báo trực tiếp cho NV Kinh doanh; NV Kinh doanh xem ghi chú trên Chi tiết đơn 4.3.5).
  - `docs/AC-4.2,4.4,5.1.docx` (5.1.2 AC5): nêu ghi chú không bắt buộc (tối đa 255 ký tự) và gửi thông báo cho NV Kinh doanh.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Tuân thủ `docs/04` STT 58 & `docs/06` R14 (`Ghi chú` bắt buộc ≤ 500 ký tự, không gửi thông báo tự động, hiển thị ghi chú trên Chi tiết đơn 4.3.5). Tham chiếu `src/services/paymentService.ts`.
- **Cần BA/KH xác nhận:** Chốt dứt điểm bắt buộc ghi chú 500 ký tự và không gửi thông báo tự động khi Không khớp.

## 26. Người nhận thông báo `TB-N1` và ghi nhật ký tải bill (`4.2.4`)
- **Mâu thuẫn / Chưa chốt:**
  - `docs/06` (`Thông báo` R10) gửi `TB-N1` cho **`Kế toán`** (phù hợp vì 4.2.5 đã bỏ); `AC-4.2.4` gửi cho `NV Kinh doanh` và ghi chú *"cần thống nhất"*.
  - `docs/06` (`Nhật ký thao tác` R43) đánh dấu ghi nhật ký 4.2.4 ở trạng thái `"Cân nhắc"`.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Gửi `TB-N1` cho `Kế toán` và bật ghi nhật ký `UPLOAD_BILL` (`src/services/depositService.ts`).
- **Cần BA/KH xác nhận:** Xác nhận chốt người nhận `TB-N1` là `Kế toán` và chốt `"Có"` cho nhật ký 4.2.4.

## 27. Thông tin tài khoản ngân hàng nhận cọc và cú pháp chuyển khoản trên QR (`4.2.3`)
- **Thiếu dữ liệu:** `AC-4.2.3` (AC3.2 & Wireframe 3.2/3.4) ghi cú pháp `"ĐĐ [mã đơn]"` là đề xuất, và tên ngân hàng / số tài khoản / chủ tài khoản đang chờ KH cung cấp.
- **Giá trị tạm thời đang dùng:** `Vietcombank · 0123456789 · TIEM DONG DIEU` và cú pháp `ĐĐ [mã đơn]` trong `src/constants/messages.ts` và `src/components/QrDepositBox.tsx`.
- **Cần BA/KH xác nhận:** Cung cấp thông tin tài khoản ngân hàng chính thức và xác nhận cú pháp chuyển khoản.



---

# Bổ sung Lượt 5 – Module 1.1 & 7.1

## 28. Ba trường nội bộ của hồ sơ khách (`Loại khách`, `Ghi chú về khách`, `Đã đối chiếu giấy tờ`) chưa có trong `docs/04`
- **Thiếu quy tắc trong `docs/04`:** Sheet `NHẬP LIỆU` của `docs/04_phan-quyen-nhap-lieu.xlsx` chỉ liệt kê `Mã khách`, `Tài khoản`, `Họ tên`, `SĐT`, `Địa chỉ`, trong khi `docs/AC-1.1,7.1.docx` (AC-1.1.5-06, AC-1.1.6-02/05, ĐX-15, ĐX-16) và `docs/[08] US.md` yêu cầu thêm 3 trường nội bộ (`Loại khách`: Cá nhân/Nhóm/Tổ chức; `Ghi chú về khách`: ≤ 500 ký tự; `Đã đối chiếu giấy tờ`: Có/Không, không lưu số hay ảnh giấy tờ).
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Triển khai đầy đủ 3 trường nội bộ trên màn hình nhân viên (`src/features/customers/CustomerListPage.tsx`, `CustomerDetailPage.tsx`), ẩn hoàn toàn khỏi phía khách (`src/features/customer-account/CustomerProfilePage.tsx`).
- **Cần BA/KH xác nhận:** Cập nhật bổ sung 3 trường nội bộ này vào `docs/04_phan-quyen-nhap-lieu.xlsx`.

## 29. Đích mở của thông báo `TB-N1` (`4.3.4` lọc `Chờ xác nhận` vs `5.1.2` màn `Đối soát`)
- **Mâu thuẫn / Chưa thống nhất:** `docs/06` (`Thông báo` R10) và `docs/AC-1.1,7.1.docx` (AC-7.1.2-02.3) quy định bấm `TB-N1` mở `4.3.4` lọc trạng thái `Chờ xác nhận`, đồng thời ghi chú ĐX-24 nhắc việc có màn riêng `5.1.2 Đối soát`.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Trỏ `TB-N1` về `/admin/orders?status=PENDING_CONFIRMATION` đúng theo `AC-7.1.2-02.3` và `docs/06` R10 (`src/services/depositService.ts`, `src/services/mockDb.ts`).
- **Cần BA/KH xác nhận:** Chốt `TB-N1` mở danh sách Đơn thuê lọc `Chờ xác nhận` hay mở thẳng màn `Đối soát`.

## 30. Trưởng bộ phận Kho có nhận thông báo tổng hợp hằng ngày `TB-N3` không (ĐX-26)
- **Điểm chưa rõ:** `docs/06` (`Thông báo` R12) ghi người nhận `TB-N3` là `NV Kho`; `docs/AC-1.1,7.1.docx` (AC-7.1.2-04.5) ghi *"Trưởng bộ phận Kho có nhận TB-N3 hay không: chờ xác nhận (ĐX-26)"*.
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Gửi `TB-N3` cho `NV Kho` đúng theo cột Người nhận trong `docs/06` (`src/services/notificationService.ts`, `src/services/mockDb.ts`).
- **Cần BA/KH xác nhận:** Xác nhận Trưởng bộ phận Kho có nhận `TB-N3` hay không.

## 31. Hạn dùng mật khẩu tạm của Khách (`1.1.8`) vs Nhân viên (`1.2.6`)
- **Khác biệt:** Mật khẩu tạm nhân viên (`1.2.6`) có hạn dùng 24 giờ, trong khi `docs/AC-1.1,7.1.docx` (AC-1.1.7-04.4, ĐX-19) quy định mật khẩu tạm khách dùng cho đến khi khách đổi xong (không đặt hạn dùng theo giờ).
- **Giá trị tạm thời đang dùng (đã được người dùng xác nhận):** Mật khẩu tạm khách không đặt hạn dùng theo giờ (`src/services/customerAdminService.ts`).
- **Cần BA/KH xác nhận:** Xác nhận có giữ khác biệt này hay áp dụng chung hạn 24 giờ cho cả khách và nhân viên.

## 32. Mốc gửi `TB-K4` (trước 24 giờ) và giờ gửi `TB-N3` (08:30 hằng ngày)
- **Giả định chờ KH xác nhận:** `docs/06` (R9, R12) và `docs/AC-1.1,7.1.docx` (AC-7.1.1-05, AC-7.1.2-04, ĐX-22, ĐX-26) ghi mốc nhắc nhận trước 1 ngày (24 giờ) và giờ tổng hợp 08:30 hằng ngày đều là giả định.
- **Giá trị tạm thời đang dùng:** Mốc 24 giờ cho `TB-K4` và tổng hợp theo ngày hiện tại cho `TB-N3` trong `src/services/notificationService.ts`.
- **Cần BA/KH xác nhận:** Chốt mốc thời gian nhắc nhận và khung giờ tổng hợp hằng ngày cho Kho.

## 33. Giới hạn đặt trước tối đa cho "Thời điểm nhận" (90 ngày)
- **Thiếu quy tắc trong `/docs`:** `docs/AC-4.1,4.3.docx` (4.1.5, 4.3.1) mới chốt `Thời điểm nhận ≥ hiện tại` và `thời gian thuê tối đa 7 ngày`, chưa có giới hạn số ngày đặt trước tối đa.
- **Giá trị tạm thời đang dùng (do người dùng chốt):** Giới hạn đặt trước tối đa **90 ngày** tính từ hôm nay (khóa năm/tháng/ngày vượt quá trên `RentalDateTimePicker` và validate trong `src/utils/pricing.ts`).
- **Cần BA/KH xác nhận:** Bổ sung giới hạn đặt trước tối đa (30 / 60 / 90 ngày) và câu thông báo lỗi tương ứng vào `AC-4.1.5` & `AC-4.3.1`.
