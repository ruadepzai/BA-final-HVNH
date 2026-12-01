# Tổng hợp Câu hỏi mở & Hướng xử lý đã triển khai (Gửi Lead Review)

- **Dự án:** Hệ thống quản lý cho thuê trang phục **Tiệm Đồng Điệu** (FE – Giai đoạn 1, 12/12 module)
- **Mục đích:** Tổng hợp toàn bộ **32 câu hỏi mở / mâu thuẫn giữa các tài liệu** phát hiện trong quá trình dựng FE từ bộ `/docs`, kèm **hướng đề xuất và cách đã triển khai thực tế trong mã nguồn** để Lead rà soát và chốt phương án chính thức.
- **Nguyên tắc ưu tiên FE đã áp dụng khi tài liệu mâu thuẫn:**
  `01_design-system.md (giao diện)` > `AC/US + 04_phan-quyen-nhap-lieu.xlsx + 06_thong-bao-nhat-ky.xlsx (nghiệp vụ, phân quyền, thông báo)` > `07_mo-ta-man-hinh.md (bố cục)`
- **Ghi chú kỹ thuật:** Mọi vị trí dùng giá trị tạm trong code đều đã gắn thẻ `// TODO(open-question)` để dễ tìm và điều chỉnh ngay sau khi Lead chốt.

---

## 1. Thống kê nhanh theo mức độ ưu tiên

| Nhóm | Nội dung | Số lượng | Các mục |
|---|---|---:|---|
| **Nhóm A (Ưu tiên cao)** | Mâu thuẫn nghiệp vụ, phạm vi GĐ1 & ma trận phân quyền | **14** | #1, #10, #12, #13, #16, #18, #19, #21, #22, #23, #24, #25, #26, #30 |
| **Nhóm B (Ưu tiên vừa)** | Giao diện, bố cục màn hình & luồng điều hướng | **9** | #3, #7, #9, #11, #15, #17, #20, #28, #29 |
| **Nhóm C (Dữ liệu / Quy ước)** | Định dạng mã, page size, mốc thời gian & dữ liệu thật chờ KH | **9** | #2, #4, #5, #6, #8, #14, #27, #31, #32 |
| **Tổng cộng** | | **32** | |

---

## 2. Bảng tóm tắt nhanh 32 mục để Lead chấm duyệt

| # | Module | Vấn đề / Mâu thuẫn chính | Hướng FE đã đề xuất & triển khai | Lead duyệt |
|---:|---|---|---|---|
| **1** | 1.2 | Có khóa tự động NV sau 5 lần nhập sai MK không? (`04` ghi Có vs `AC-1.2` & sheet `Đọc trước` ghi Không) | **Không khóa tự động**, chỉ Chủ cửa hàng khóa thủ công | `[ ] OK` / `[ ] Sửa` |
| **2** | 1.2 | Mã nhân viên `NVxxx` (`04`) hay `NVxxxx` (`AC-1.2`, `US`) | Dùng **`NVxxxx`** (4 chữ số, từ `NV0001`) | `[ ] OK` / `[ ] Sửa` |
| **3** | Chung / 7.1 | Menu trái không có `Tổng quan` & `Thông báo`; lối vào `Đổi mật khẩu` chưa rõ | Giữ đúng **4 nhóm / 7 mục** theo `01_design-system`, chuông Thông báo ở Header; đặt `Đổi mật khẩu` ở dropdown Header + Hồ sơ cá nhân | `[ ] OK` / `[ ] Sửa` |
| **4** | 2.1 | Khoảng ngày mặc định màn Nhật ký thao tác bị bỏ trống trong AC | Mặc định **7 ngày gần nhất** (`dd/mm/yyyy`) | `[ ] OK` / `[ ] Sửa` |
| **5** | 2.1 | Định dạng giờ ở Nhật ký (`hh:mm dd/mm/yyyy`) khác các màn khác (`dd/mm/yyyy hh:mm`) | Giữ **`HH:mm DD/MM/YYYY`** tại bảng Nhật ký (đúng AC 2.1.3), còn lại dùng **`DD/MM/YYYY HH:mm`** | `[ ] OK` / `[ ] Sửa` |
| **6** | 1.2 / 2.1 | Chưa quy định số dòng/trang cho DS nhân viên (1.2.7) & Nhật ký (2.1.3) | Dùng tạm **10 dòng/trang** | `[ ] OK` / `[ ] Sửa` |
| **7** | Chung | `01_design-system` ghi Banner lỗi không có nút vs AC cần nút `"Thử lại"` khi lỗi tải bảng | Giữ `ErrorBanner` chỉ chữ (không nút); tách `LoadErrorState` kèm nút `"Thử lại"` riêng cho lỗi tải danh sách | `[ ] OK` / `[ ] Sửa` |
| **8** | Layout khách | Thiếu địa chỉ thực, SĐT hotline, link Facebook ở Footer khách | Dùng dữ liệu giữ chỗ trong `messages.ts`, chờ KH cung cấp | `[ ] OK` / `[ ] Sửa` |
| **9** | Chung | `07_mo-ta-man-hinh.md` mới có 1 màn mẫu `MH-1.1.01` | Áp dụng khung chuẩn Ant Design + bảng Wireframe trong từng file AC | `[ ] OK` / `[ ] Sửa` |
| **10** | 2.1 | Ghi chú `04` viết `Kế toán = Trưởng BP Tài chính`, nhưng bảng ma trận tách 2 cột riêng (`Kế toán` không có tick ở 3.2.2, 4.4.3) | Bám nghiêm **6 cột vai trò** trong `04`, không tự suy ghép cột `Trưởng bộ phận` sang `Kế toán` | `[ ] OK` / `[ ] Sửa` |
| **11** | Chung | Không có màn `Tổng quan`, chưa chốt trang mặc định sau khi đăng nhập nội bộ | Điều hướng mặc định về **`/admin/orders`** (mọi vai trò đều có quyền xem) | `[ ] OK` / `[ ] Sửa` |
| **12** | 6.1 | 6.1.2 bỏ chọn `Bình thường / Lỗi / Mất` & ảnh (điền giấy ở GĐ1) vs `04`, `US`, `6.1.3` vẫn có phân nhánh | UI 6.1.2 chỉ có `Giờ nhận` + `Ghi chú` (theo **AC 6.1.2**); service đã viết sẵn nhánh `RETURN_LOST` chờ bật ở GĐ2 | `[ ] OK` / `[ ] Sửa` |
| **13** | 3.1 | Quyền sửa mẫu (3.1.2) của NV Kho: `AC-3.1.2` ẩn nút Sửa hoàn toàn vs `04` cho sửa trừ Giá & Cọc | Ẩn nút `"Sửa"` với NV Kho, chỉ **Trưởng BP Kho** được sửa (theo **AC 3.1.2 AC1**) | `[ ] OK` / `[ ] Sửa` |
| **14** | 3.1 | Danh mục Size chuẩn theo loại trang phục đang chờ KH chốt (Q-01) | Gợi ý `XS, S, M, L, XL, XXL, Freesize` + cho nhập tự do qua ComboBox | `[ ] OK` / `[ ] Sửa` |
| **15** | 3.1 | Đóng dialog thêm mẫu thành công (3.1.1): AC chuyển sang 3.1.4 vs Wireframe về danh sách | Ưu tiên AC: điều hướng thẳng sang **3.1.4 Thiết lập số lượng** (`/admin/costumes/:id/inventory`) | `[ ] OK` / `[ ] Sửa` |
| **16** | 3.1 / 4.1 | Phía Khách (4.1) có mục `Phụ kiện` tách riêng vs `04` & `3.1` chỉ có 5 loại trang phục cố định | Thêm mã `'ACCESSORY'` + seed 2 mẫu phụ kiện để test 4.1; giữ 5 loại cố định ở form 3.1 | `[ ] OK` / `[ ] Sửa` |
| **17** | 4.1 | Thẻ mẫu `"Hết"` trên danh sách Khách: `01_design-system` làm mờ vs `AC-4.1.1` giữ rõ | **Đã chốt (theo AC 4.1.1):** **Không làm mờ**, hiển thị rõ bình thường kèm nhãn `"Hết"` | `[x] Đã chốt` |
| **18** | 4.3 / 6.1 | Đơn `Đã đặt` còn nợ `> 0 đ`: `AC-4.3.5` ẩn nút `"Xác nhận giao"` vs `AC-6.1.1` vào màn xem cảnh báo chặn giao | Ẩn nút ở 4.3.5 kèm dòng cảnh báo điều kiện giao; vẫn mở trực tiếp URL `/admin/orders/:id/handover` để test 6.1.1 | `[ ] OK` / `[ ] Sửa` |
| **19** | 4.2 / 4.4 / 5.1 | `4.2.5`, `4.4.1`, `5.1.3` còn trong `AC-4.2,4.4,5.1` nhưng bị loại khỏi GĐ1 ở `01`, `04`, `06` | **Không triển khai** `4.2.5`, `4.4.1`, `5.1.3`; tải bill ở `4.2.4` tự chuyển `Chờ xác nhận` | `[ ] OK` / `[ ] Sửa` |
| **20** | 4.4 | `01_design-system` cấm đặt mục `"Yêu cầu chờ duyệt"` trên menu trái vs `AC-4.4.3` cần danh sách duyệt | Giữ nguyên menu trái; đặt **Tab `"Chờ duyệt hủy"`** ngay trong màn `Đơn thuê` (`/admin/orders`) + nút duyệt trực tiếp trên Chi tiết đơn | `[ ] OK` / `[ ] Sửa` |
| **21** | 4.4 | Trạng thái được `"Đề xuất hủy"` (4.4.2): `AC-4.4.2` chỉ `Chờ xác nhận` vs `04`, `4.3.5`, `4.4.3` cho cả `Đã đặt` | Cho phép đề xuất hủy cả **`Chờ xác nhận` và `Đã đặt`** (chưa giao) | `[ ] OK` / `[ ] Sửa` |
| **22** | 4.4 | Khi Duyệt hủy (4.4.3): `04` bắt buộc `Lý do` + `Ghi chú xử lý cọc` (nếu đã cọc) + lỗi `"Yêu cầu đã được xử lý."` vs `AC-4.4.3` không bắt buộc lý do duyệt, không có ghi chú cọc | Theo **`docs/04` STT 51–52**: bắt buộc đầy đủ cả `Lý do` và `Ghi chú xử lý cọc` (khi đã thu cọc), chặn trùng `"Yêu cầu đã được xử lý."` | `[ ] OK` / `[ ] Sửa` |
| **23** | 4.4 | Thẩm quyền duyệt hủy giữa Trưởng BP KD và Chủ: `AC-4.4.3` nhắc "ngưỡng tiền" chưa có số vs `04` ghi "ai xem trước duyệt trước" | Theo **`docs/04` R49–R50**: cả Chủ và Trưởng BP KD cùng xử lý, ai duyệt trước xong trước | `[ ] OK` / `[ ] Sửa` |
| **24** | 5.1 | Quyền `"Ghi nhận khoản thu"` (5.1.1): `AC-5.1.1` chỉ nêu Thu ngân vs `04` tick `NV KD`, `Kế toán`, `Thu ngân` (cột O trống) | Bám đúng 3 cột được tick trong `04` (**NV Kinh doanh, Kế toán, Thu ngân**); chưa kế thừa cho Trưởng BP KD | `[ ] OK` / `[ ] Sửa` |
| **25** | 5.1 | Đối soát `Không khớp` (5.1.2): `04` & `06` bắt buộc `Ghi chú` ≤ 500 ký tự và không gửi thông báo vs `AC-5.1.2` không bắt buộc (≤ 255) và có gửi thông báo | Theo **`docs/04` STT 58 & `docs/06` R14**: bắt buộc `Ghi chú` ≤ 500 ký tự, không gửi thông báo tự động (hiện ghi chú trên Chi tiết đơn 4.3.5) | `[ ] OK` / `[ ] Sửa` |
| **26** | 4.2 / 7.1 | Người nhận `TB-N1` (`06` ghi Kế toán vs `AC-4.2.4` ghi NV KD) và nhật ký tải bill 4.2.4 (`Cân nhắc`) | Gửi `TB-N1` cho **Kế toán** (hợp lý vì 4.2.5 đã bỏ) và **bật ghi nhật ký** `UPLOAD_BILL` | `[ ] OK` / `[ ] Sửa` |
| **27** | 4.2 | Thông tin tài khoản ngân hàng & cú pháp chuyển khoản QR (`ĐĐ [mã đơn]`) chờ KH chốt | Dùng tạm `Vietcombank · 0123456789 · TIEM DONG DIEU` và cú pháp `ĐĐ [mã đơn]` | `[ ] OK` / `[ ] Sửa` |
| **28** | 1.1 | 3 trường nội bộ khách (`Loại khách`, `Ghi chú`, `Đã đối chiếu giấy tờ`) có trong `AC-1.1` & `US` nhưng thiếu trong `docs/04` | Triển khai đầy đủ 3 trường cho nhân viên, **ẩn hoàn toàn phía khách** | `[ ] OK` / `[ ] Sửa` |
| **29** | 7.1 | Đích mở `TB-N1`: `06` & `AC-7.1.2` mở `4.3.4` lọc `Chờ xác nhận` vs `5.1.2` có màn `Đối soát` riêng | Trỏ về **`/admin/orders?status=PENDING_CONFIRMATION`** đúng theo `AC-7.1.2` & `docs/06` R10 | `[ ] OK` / `[ ] Sửa` |
| **30** | 7.1 | Trưởng BP Kho có nhận thông báo tổng hợp hằng ngày `TB-N3` không (ĐX-26) | Gửi cho **`NV Kho`** theo đúng cột Người nhận trong `docs/06` R12 | `[ ] OK` / `[ ] Sửa` |
| **31** | 1.1 | Mật khẩu tạm của Khách (1.1.8) không có hạn 24h như Nhân viên (1.2.6) | Làm đúng **`AC-1.1.7-04.4`**: MK tạm khách không đặt hạn theo giờ (dùng tới khi đổi xong) | `[ ] OK` / `[ ] Sửa` |
| **32** | 7.1 | Mốc gửi `TB-K4` (trước 24 giờ) và giờ tổng hợp `TB-N3` (08:30) là giả định chờ KH chốt | Dùng mốc **24 giờ** cho `TB-K4` và tổng hợp theo ngày hiện tại cho `TB-N3` | `[ ] OK` / `[ ] Sửa` |

---

## 3. Chi tiết từng nhóm để Lead thẩm định

### Nhóm A – Mâu thuẫn nghiệp vụ, phạm vi GĐ1 & phân quyền (14 mục)

#### A1. Khóa tự động tài khoản nhân viên sau 5 lần nhập sai mật khẩu (#1 – Module 1.2)
- **Mâu thuẫn:** `docs/04` (sheet `PHÂN QUYỀN` R13–14, `NHẬP LIỆU` STT 13) ghi sai 5 lần tự khóa; nhưng `docs/04` (sheet `Đọc trước` R10) và `AC-1.2,2.1.docx` (AC 1.2.3 mục 6, AC 1.2.4 mục 3) khẳng định **không khóa tự động**, chỉ Chủ khóa thủ công.
- **Đã triển khai:** Không tự động khóa (`src/services/authService.ts`).
- **Lý do:** Bản `AC-1.2,2.1` và sheet `Đọc trước` là bản cập nhật chốt sau.
- **Lead chốt:** `[ ] Đồng ý không khóa tự động` | `[ ] Đổi sang tự khóa sau 5 lần sai`

#### A2. Quan hệ cột `Kế toán` và cột `Trưởng bộ phận` trong ma trận phân quyền (#10 – Module 2.1)
- **Mâu thuẫn:** Ghi chú đầu bảng `docs/04` ghi `Kế toán = Trưởng bộ phận Tài chính và kế toán`, nhưng bảng ma trận lại tách riêng 2 cột (`Trưởng bộ phận` và `Kế toán`), trong đó cột `Kế toán` không có tick `X` ở `3.2.2` và `4.4.3`.
- **Đã triển khai:** Map đúng 6 cột vai trò riêng biệt; `Kế toán` chỉ có quyền được tick ở cột `Kế toán` (`src/constants/permissions.ts`).
- **Lý do:** Tránh cấp nhầm quyền vận hành kho/duyệt đơn kinh doanh cho Kế toán.
- **Lead chốt:** `[ ] Đồng ý tách riêng 6 cột` | `[ ] Cho Kế toán kế thừa cột Trưởng bộ phận`

#### A3. Nhận lại trang phục: chọn `Bình thường / Lỗi / Mất` & ảnh minh chứng ở GĐ1 hay GĐ2 (#12 – Module 6.1)
- **Mâu thuẫn:** `AC-6.1.2` khẳng định GĐ1 không có chọn tình trạng/tải ảnh (điền tay phần C trên phiếu giấy, chuyển sang 6.1.4 GĐ2); nhưng `docs/04` STT 62–64, `US` và `AC-6.1.3` vẫn mô tả phân nhánh `Bình thường / Lỗi / Mất`.
- **Đã triển khai:** Giao diện 6.1.2 chỉ có `Giờ nhận thực tế` + `Ghi chú` ≤ 500 ký tự, chuyển toàn bộ sang `Đang xử lý` (`src/features/handover/OrderReturnPage.tsx`); tầng service đã viết sẵn nhánh `RETURN_LOST` (`src/services/handoverService.ts`) để bật nhanh nếu cần.
- **Lead chốt:** `[ ] Giữ GĐ1 gọn theo AC 6.1.2` | `[ ] Bật luôn form Bình thường/Lỗi/Mất + ảnh ở GĐ1`

#### A4. Nhân viên Kho có được sửa thông tin mô tả mẫu trang phục không (#13 – Module 3.1)
- **Mâu thuẫn:** `AC-3.1.2` AC1 & `AC-3.1.8` AC1 ẩn nút `"Sửa"` hoàn toàn với NV Kho (chỉ Trưởng BP Kho sửa); còn `docs/04` R22 & STT 24–25 cho NV Kho sửa mô tả nhưng khóa Giá thuê & Mức cọc.
- **Đã triển khai:** Chỉ **Trưởng bộ phận Kho** có quyền `EDIT_COSTUME_INFO`, ẩn nút `"Sửa"` với NV Kho (`src/constants/permissions.ts`).
- **Lead chốt:** `[ ] Giữ theo AC 3.1.2 (chỉ Trưởng BP Kho sửa)` | `[ ] Cho NV Kho sửa trừ Giá & Cọc`

#### A5. Danh mục `"Phụ kiện"` ở phía Khách vs 5 loại trang phục cố định ở Nội bộ (#16 – Module 3.1 & 4.1)
- **Mâu thuẫn:** `AC-4.1.1` yêu cầu menu 7 mục có `Phụ kiện` tách riêng (`đ/món/ngày`, ẩn lọc Size/Giá); còn `docs/04` STT 22 & `AC-3.1.1/3.1.2` quy định cố định 5 loại trang phục.
- **Đã triển khai:** Thêm mã `'ACCESSORY'` (`src/types/costume.ts`) và seed 2 mẫu phụ kiện (`MTP0007`, `MTP0008`) để phía Khách kiểm thử đủ 4.1; giữ 5 loại cố định ở form thêm/sửa 3.1.
- **Lead chốt:** `[ ] Giữ như hiện tại` | `[ ] Thêm lựa chọn "Phụ kiện" vào form thêm/sửa 3.1`

#### A6. Nút `"Xác nhận giao"` ở Chi tiết đơn `Đã đặt` còn nợ `> 0 đ` (#18 – Module 4.3 & 6.1)
- **Mâu thuẫn:** `AC-4.3.5` AC7.2 yêu cầu ẩn nút `"Xác nhận giao"` khi còn nợ `> 0`; còn `AC-6.1.1` AC3 test bấm vào màn 6.1.1 để thấy cảnh báo chặn giao.
- **Đã triển khai:** Trên Chi tiết đơn (`src/features/orders/OrderDetailPage.tsx`) ẩn nút `"Xác nhận giao"` kèm khung cảnh báo đỏ *"Chưa đủ điều kiện giao: đơn còn số tiền phải thanh toán."*; vẫn mở được `/admin/orders/:id/handover` trực tiếp để kiểm thử màn chặn 6.1.1.
- **Lead chốt:** `[ ] Giữ ẩn nút ở 4.3.5` | `[ ] Hiện nút ở trạng thái vô hiệu / cho bấm vào màn 6.1.1`

#### A7. Phạm vi cắt GĐ1: bỏ `4.2.5`, đẩy `4.4.1` và `5.1.3` sang GĐ2 (#19 – Module 4.2, 4.4, 5.1)
- **Mâu thuẫn:** File `AC-4.2,4.4,5.1.docx` và `[08] US.md` vẫn còn nội dung 3 chức năng này; nhưng `docs/06` R16 ghi *"4.2.5 bỏ hẳn"*, `docs/04` R50 ghi *"4.4.1 ở GĐ2"*, `docs/01` cấm đặt `"Chốt tiền mặt"` trên menu và `5.1.3` không có trong 54 chức năng GĐ1.
- **Đã triển khai:** Không làm `4.2.5`, `4.4.1`, `5.1.3`; tải bill ở `4.2.4` tự chuyển đơn `Chờ cọc → Chờ xác nhận` (`src/services/depositService.ts`).
- **Lead chốt:** `[ ] Đồng ý cắt đúng baseline GĐ1` | `[ ] Cần làm thêm chức năng: ...`

#### A8. Trạng thái đơn được phép `"Đề xuất hủy"` (#21 – Module 4.4.2)
- **Mâu thuẫn:** `AC-4.4.2` AC1.3 chỉ cho `Chờ xác nhận`; còn `docs/04` STT 50, `AC-4.3.5` và `AC-4.4.3` AC3.3–3.4 cho cả `Chờ xác nhận` và `Đã đặt` (chưa giao).
- **Đã triển khai:** Cho phép đề xuất hủy cả **`Chờ xác nhận` và `Đã đặt`** (`src/services/cancelApprovalService.ts`), khi duyệt sẽ trả đúng kho (`Đang giữ chỗ → Sẵn sàng` hoặc `Đã để riêng → Sẵn sàng`).
- **Lead chốt:** `[ ] Đồng ý cả Chờ xác nhận & Đã đặt` | `[ ] Chỉ cho Chờ xác nhận`

#### A9. Trường bắt buộc & thông báo lỗi trùng khi Duyệt/Từ chối hủy (#22 – Module 4.4.3)
- **Mâu thuẫn:** `docs/04` STT 51–52 bắt buộc `Lý do` cho cả Duyệt & Từ chối, bắt buộc `Ghi chú xử lý cọc` nếu đơn đã thu cọc, và báo `"Yêu cầu đã được xử lý."`; còn `AC-4.4.3` cho lý do duyệt không bắt buộc, không có ghi chú xử lý cọc và báo `"Yêu cầu không còn ở trạng thái chờ duyệt."`.
- **Đã triển khai:** Bắt buộc đủ theo **`docs/04` STT 51–52** (`src/features/orders/CancelRequestDetailModal.tsx`).
- **Lead chốt:** `[ ] Đồng ý theo docs/04 STT 51–52` | `[ ] Đổi theo AC-4.4.3`

#### A10. Thẩm quyền duyệt hủy giữa Trưởng BP Kinh doanh và Chủ cửa hàng (#23 – Module 4.4.3)
- **Mâu thuẫn / Thiếu:** `AC-4.4.3` nói đến ngưỡng phân cấp thẩm quyền nhưng không có số tiền cụ thể; `docs/04` R49–R50 chốt *"người duyệt xem trước thì xử lý trước"*.
- **Đã triển khai:** Cả Chủ cửa hàng và Trưởng BP Kinh doanh đều duyệt được theo cơ chế ai thao tác trước xong trước (`src/services/cancelApprovalService.ts`).
- **Lead chốt:** `[ ] Đồng ý xem trước duyệt trước` | `[ ] Áp ngưỡng cụ thể: ... VNĐ`

#### A11. Quyền `"Ghi nhận khoản thu"` (5.1.1) & kế thừa của Trưởng BP Kinh doanh (#24 – Module 5.1)
- **Mâu thuẫn:** `AC-5.1.1` chỉ nêu Thu ngân; `docs/04` R51 tick 3 vai trò `NV Kinh doanh`, `Kế toán`, `Thu ngân` và để trống cột O (kế thừa Trưởng BP).
- **Đã triển khai:** Cấp `RECORD_PAYMENT` đúng cho 3 vai trò được tick (`NV Kinh doanh`, `Kế toán`, `Thu ngân`) trong `src/constants/permissions.ts`.
- **Lead chốt:** `[ ] Giữ đúng 3 vai trò theo ma trận 04` | `[ ] Bổ sung thêm Trưởng BP Kinh doanh`

#### A12. `Ghi chú` & thông báo khi Đối soát `Không khớp` (#25 – Module 5.1.2)
- **Mâu thuẫn:** `docs/04` STT 58 & `docs/06` R14 quy định `Ghi chú` **bắt buộc** (≤ 500 ký tự) và **không gửi thông báo tự động**; còn `AC-5.1.2` AC5 ghi không bắt buộc (≤ 255 ký tự) và có gửi thông báo cho NV Kinh doanh.
- **Đã triển khai:** Bắt buộc nhập `Ghi chú` ≤ 500 ký tự, lưu lên đơn để NV Kinh doanh đọc trên Chi tiết đơn 4.3.5, không gửi thông báo tự động (`src/services/paymentService.ts`).
- **Lead chốt:** `[ ] Đồng ý theo docs/04 & docs/06` | `[ ] Đổi theo AC-5.1.2`

#### A13. Người nhận thông báo `TB-N1` và ghi nhật ký tải bill (#26 – Module 4.2.4 & 7.1.2)
- **Mâu thuẫn / Chưa chốt:** `docs/06` R10 gửi `TB-N1` cho `Kế toán`; `AC-4.2.4` gửi cho `NV Kinh doanh` (do viết trước khi bỏ 4.2.5). Nhật ký 4.2.4 đang ở trạng thái `"Cân nhắc"`.
- **Đã triển khai:** Gửi `TB-N1` cho **Kế toán** và bật ghi nhật ký `UPLOAD_BILL` (`src/services/depositService.ts`).
- **Lead chốt:** `[ ] Đồng ý gửi Kế toán & bật nhật ký` | `[ ] Điều chỉnh: ...`

#### A14. Trưởng bộ phận Kho có nhận `TB-N3` (tổng hợp hằng ngày cho Kho) không (#30 – Module 7.1.2)
- **Chưa chốt (ĐX-26):** `docs/06` R12 ghi người nhận là `NV Kho`; `AC-7.1.2-04.5` ghi *"Trưởng bộ phận Kho có nhận hay không: chờ xác nhận"*.
- **Đã triển khai:** Chỉ gửi cho `NV Kho` (`src/services/notificationService.ts`).
- **Lead chốt:** `[ ] Chỉ gửi NV Kho` | `[ ] Gửi cả Trưởng bộ phận Kho`

---

### Nhóm B – Giao diện, bố cục & điều hướng (9 mục)

- **#3 – Menu trái, chuông Thông báo và lối vào `"Đổi mật khẩu"`:** `01_design-system.md` quy định cứng 4 nhóm / 7 mục menu trái + chuông thông báo trên Header (không có `Tổng quan`, không đặt `Thông báo` ở menu trái). FE đã giữ đúng chuẩn `01_design-system` và đặt `"Đổi mật khẩu"` ở dropdown Header + Hồ sơ cá nhân (`src/layouts/InternalLayout.tsx`).
- **#7 – Banner lỗi vs nút `"Thử lại"`:** Giữ `ErrorBanner` thuần chữ không nút cho lỗi form/nghiệp vụ (đúng `01_design-system`), tách riêng `LoadErrorState` kèm nút `"Thử lại"` cho trạng thái lỗi tải bảng (đáp ứng `AC-1.2.7` & `AC-2.1.3`).
- **#9 – Bố cục màn hình chưa có trong `07_mo-ta-man-hinh.md`:** Toàn bộ màn hình áp dụng chung khung bố cục quản trị Ant Design nhất quán với `MH-1.1.01` (`Tiêu đề + nút chính góc phải → hàng bộ lọc → bảng → phân trang`) và bám bảng Wireframe của từng file AC.
- **#11 – Trang mặc định sau khi đăng nhập nội bộ:** Điều hướng về `/admin/orders` (`Đơn thuê`) vì đây là màn duy nhất cả 6 vai trò đều có quyền xem (`src/routes/router.tsx`).
- **#15 – Điều hướng sau khi thêm mẫu trang phục thành công (3.1.1):** Ưu tiên AC hơn Wireframe — bấm `"Đóng"` chuyển thẳng sang màn `3.1.4 Thiết lập số lượng` (`/admin/costumes/:id/inventory`) để Kho khai báo size & số lượng luôn.
- **#17 – Thẻ mẫu `"Hết"` phía Khách (4.1.1) [ĐÃ CHỐT]:** Đã cập nhật theo quyết định mới — thẻ `"Hết"` **không làm mờ**, hiển thị rõ bình thường kèm nhãn đỏ `"Hết"` và vẫn bấm xem chi tiết được (`src/components/CostumeCard.tsx`), khớp với Wireframe 4.1.1 mục 7.
- **#20 – Lối vào màn Duyệt yêu cầu hủy (4.4.3):** Tuân thủ `01_design-system` (cấm thêm `"Yêu cầu chờ duyệt"` vào menu trái) bằng cách đặt **Tab `"Chờ duyệt hủy"`** (có badge đếm số yêu cầu chờ) ngay trong màn `Đơn thuê` (`/admin/orders`) cho Chủ & Trưởng BP Kinh doanh, kèm nút Duyệt/Từ chối trực tiếp trên `Chi tiết đơn thuê` (`/admin/orders/:id`) và link từ `TB-N2`.
- **#28 – Ba trường nội bộ của hồ sơ khách (`Loại khách`, `Ghi chú`, `Đã đối chiếu giấy tờ`):** Đã triển khai đủ theo `AC-1.1.5` & `1.1.6` trên màn nhân viên và ẩn hoàn toàn khỏi màn khách; cần BA bổ sung vào `docs/04`.
- **#29 – Đích mở khi Kế toán bấm `TB-N1`:** Đang trỏ về `/admin/orders?status=PENDING_CONFIRMATION` đúng theo `AC-7.1.2-02.3` & `docs/06` R10 (Lead cân nhắc có muốn đổi sang mở thẳng `/admin/reconciliation` hay giữ nguyên).

---

### Nhóm C – Quy ước dữ liệu, định dạng & thông tin chờ KH cung cấp (9 mục)

- **#2 – Định dạng Mã nhân viên:** Đang dùng `NVxxxx` (4 chữ số theo AC & US) thay vì `NVxxx` (`docs/04`).
- **#4 – Khoảng ngày mặc định Nhật ký thao tác (2.1.3):** Đang dùng **7 ngày gần nhất** (chờ chốt 7 / 30 / hôm nay).
- **#5 – Định dạng Thời gian:** Dùng `HH:mm DD/MM/YYYY` tại bảng Nhật ký (đúng AC 2.1.3) và `DD/MM/YYYY HH:mm` cho các màn khác (chờ chốt có gộp thành 1 định dạng duy nhất không).
- **#6 – Số dòng mỗi trang (1.2.7 & 2.1.3):** Đang dùng **10 dòng/trang** (chờ chốt 10 / 20 / 50).
- **#8 – Thông tin liên hệ ở Footer khách:** Đang dùng dữ liệu giữ chỗ; cần KH cung cấp địa chỉ thực, SĐT hotline và URL Facebook chính thức.
- **#14 – Danh mục Size chuẩn (Q-01):** Đang gợi ý `XS, S, M, L, XL, XXL, Freesize` kèm cho nhập tự do; cần KH chốt danh mục size chuẩn theo từng loại trang phục/giày/phụ kiện.
- **#27 – Tài khoản ngân hàng & cú pháp QR cọc giữ lịch (4.2.3):** Đang dùng tạm `Vietcombank · 0123456789 · TIEM DONG DIEU` và cú pháp `ĐĐ [mã đơn]`; cần KH cung cấp STK chính thức.
- **#31 – Hạn dùng mật khẩu tạm của Khách (1.1.8) vs Nhân viên (1.2.6):** MK tạm khách đang không đặt hạn giờ theo `AC-1.1.7-04.4` (khác với MK tạm nhân viên hết hạn sau 24 giờ); cần xác nhận có đồng nhất 24 giờ không.
- **#32 – Mốc lịch thông báo `TB-K4` & `TB-N3`:** Đang dùng mốc **24 giờ trước giờ nhận** cho `TB-K4` và tổng hợp theo ngày hiện tại cho `TB-N3` (giả định chờ KH xác nhận).
