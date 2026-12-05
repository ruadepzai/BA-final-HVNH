# Acceptance Criteria & Mô tả thiết kế GĐ1 — Phần 1.1 & 7.1 (Lương — Bản đồng bộ US & Prototype)

> **Quy ước chung áp dụng toàn tài liệu:**
> - **Thuật ngữ:** Thống nhất dùng **"Khách hàng"** và **"Nhân viên của Tiệm"**; viết hoa chức danh (`Chủ cửa hàng`, `Trưởng bộ phận Kinh doanh`, `Nhân viên Kinh doanh`, `Nhân viên Kho`, `Trưởng bộ phận Kho`, `Kế toán`, `Thu ngân`).
> - **Quy tắc mật khẩu chung (Theme 1):** Ít nhất 8 ký tự, gồm cả chữ và số; mật khẩu mới phải khác mật khẩu cũ; xác nhận mật khẩu phải khớp; lưu dưới dạng băm một chiều có salt (SHA-256 + salt), không lưu dạng rõ.
> - **Quy tắc mật khẩu tạm chung (Theme 1):** Hệ thống sinh ngẫu nhiên định dạng `DD-` kèm 8 ký tự dễ đọc (từ tập `A–Z` bỏ `I, O` và `2–9`, có ít nhất 1 chữ và 1 số), **không giới hạn thời hạn 24 giờ**, chỉ hiển thị một lần kèm nút **Sao chép**; vô hiệu mật khẩu cũ / mật khẩu tạm trước đó ngay khi cấp và bắt buộc đổi ở lần đăng nhập kế tiếp.
> - **Phạm vi GĐ1:** Đã bỏ các trường thuộc GĐ2 / ngoài hệ thống (`Loại khách`, `Ghi chú về khách`, `Đã đối chiếu giấy tờ`). Phần tạo hồ sơ Khách hàng mới tại quầy thuộc chủ sở hữu của `4.3.1`. Không có OTP, SMS, Zalo hay email ở GĐ1.

---

# EPIC 1.1: QUẢN LÝ HỒ SƠ VÀ TÀI KHOẢN KHÁCH HÀNG

## 1.1.1. User story: Đăng ký tài khoản Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Truy cập website Khách hàng, chọn **"Đăng ký"** (từ thanh đầu trang hoặc liên kết ở màn Đăng nhập) | Khách hàng | |
| 2 | Hiển thị màn Đăng ký tài khoản (`SCR-1.1.1-01`, `/register`) | Hệ thống | |
| 3 | Nhập Họ và tên, Số điện thoại, Địa chỉ (nếu có), Mật khẩu, Xác nhận mật khẩu; chọn **"Đăng ký"** | Khách hàng | |
| 4 | Kiểm tra tính hợp lệ của các trường:<br>- Sai: báo lỗi tại từng trường sai, quay lại bước 3<br>- Đúng: sang bước 5 | Hệ thống | Quy tắc nhập liệu & quy tắc mật khẩu chung |
| 5 | Đối chiếu SĐT với hồ sơ Khách hàng hiện có:<br>- Trùng hồ sơ đã có tài khoản: báo lỗi, quay lại bước 3<br>- Trùng hồ sơ chưa có tài khoản (tạo tại quầy ở `4.3.1`): sang bước 6<br>- Không trùng hồ sơ nào: sang bước 7 | Hệ thống | SĐT duy nhất toàn hệ thống |
| 6 | Gắn tài khoản mới vào hồ sơ Khách hàng đã có (không tạo hồ sơ mới, giữ nguyên Mã khách, Họ và tên, Địa chỉ và lịch sử đơn), sang bước 8 | Hệ thống | |
| 7 | Tạo hồ sơ Khách hàng mới, tự cấp Mã khách (`KHxxxx`), gắn tài khoản vào hồ sơ | Hệ thống | |
| 8 | Thông báo đăng ký thành công, chuyển sang màn Đăng nhập (`SCR-1.1.2-01`) | Hệ thống | Không tự đăng nhập; không có OTP ở GĐ1 |
| 9 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.1-01` | 1.1.1 Điều kiện thực hiện | Kiểm tra quyền truy cập | `[SCR-1.1.1-01]`<br>1. Khi người dùng chưa đăng nhập mở trang web Khách hàng, hệ thống hiển thị lựa chọn **"Đăng ký"** trên thanh đầu trang (bản Chưa đăng nhập).<br>2. Khi chọn **"Đăng ký"** trên thanh đầu trang hoặc liên kết **"Đăng ký"** ở màn Đăng nhập, hệ thống mở màn Đăng ký tài khoản (`/register`).<br>3. Chức năng dành cho Khách hàng chưa có tài khoản. |
| `AC-1.1.1-02` | 1.1.1 Hiển thị màn Đăng ký | B1–B2: Hiển thị form | `[SCR-1.1.1-01]`<br>1. Màn hình hiển thị đủ 5 trường: **Họ và tên**, **Số điện thoại**, **Địa chỉ**, **Mật khẩu**, **Xác nhận mật khẩu**; nút **"Đăng ký"**; liên kết **"Đăng nhập"**.<br>2. Các trường **Họ và tên**, **Số điện thoại**, **Mật khẩu**, **Xác nhận mật khẩu** có dấu bắt buộc (`*`). Trường **Địa chỉ** không bắt buộc.<br>3. Mật khẩu và Xác nhận mật khẩu hiển thị ký tự dạng ẩn (có nút bật/tắt xem mật khẩu); dưới ô Mật khẩu hiển thị gợi ý `"Ít nhất 8 ký tự, gồm chữ và số."`.<br>4. Khi chọn liên kết **"Đăng nhập"**, hệ thống mở `[SCR-1.1.2-01]` (`/login`). |
| `AC-1.1.1-03` | 1.1.1 Kiểm tra dữ liệu nhập | B3–B4: Kiểm tra tính hợp lệ | `[SCR-1.1.1-01]`<br>1. Để trống trường bắt buộc: báo tại trường đó `"Vui lòng nhập [tên trường]."` và không tạo tài khoản.<br>2. **Họ và tên:** ít hơn 2 hoặc nhiều hơn 100 ký tự, hoặc có ký tự ngoài chữ cái và khoảng trắng → báo `"Họ tên phải từ 2 đến 100 ký tự."`.<br>3. **Số điện thoại:** không đủ 10 chữ số hoặc không bắt đầu bằng `0` → báo `"Số điện thoại không hợp lệ."`.<br>4. **Địa chỉ:** để trống vẫn hợp lệ; nhiều hơn 255 ký tự → báo `"Địa chỉ tối đa 255 ký tự."`.<br>5. **Mật khẩu** (quy tắc mật khẩu chung): ít hơn 8 ký tự hoặc không gồm cả chữ và số → báo `"Mật khẩu ít nhất 8 ký tự, gồm chữ và số."`.<br>6. **Xác nhận mật khẩu:** không trùng Mật khẩu → báo `"Mật khẩu xác nhận không khớp."`.<br>7. Khi có ít nhất một lỗi, hiển thị lỗi tại từng trường sai và không tạo tài khoản, không tạo hồ sơ. |
| `AC-1.1.1-04` | 1.1.1 Đối chiếu SĐT với hồ sơ Khách hàng | B5–B6: Xử lý trùng SĐT và gắn hồ sơ | `[SCR-1.1.1-01]`<br>1. Khi SĐT trùng hồ sơ Khách hàng **đã có tài khoản**, hệ thống báo `"Số điện thoại đã được đăng ký."` tại trường Số điện thoại và không tạo tài khoản.<br>2. Khi SĐT trùng hồ sơ Khách hàng **chưa có tài khoản** (do Nhân viên của Tiệm tạo tại quầy ở `4.3.1`), hệ thống gắn tài khoản mới vào hồ sơ đó mà **không tạo hồ sơ mới**; giữ nguyên Mã khách, Họ và tên, Địa chỉ và toàn bộ lịch sử đơn của hồ sơ đã có.<br>3. Khi SĐT chưa có trong hồ sơ nào, hệ thống tạo hồ sơ Khách hàng mới (Mã khách, Họ và tên, SĐT, Địa chỉ nếu có) rồi gắn tài khoản vào hồ sơ đó.<br>4. Sau khi đăng ký thành công, mỗi SĐT thuộc đúng một hồ sơ Khách hàng và tối đa một tài khoản.<br>5. Hệ thống không gửi OTP và không xác thực SĐT ở GĐ1. |
| `AC-1.1.1-05` | 1.1.1 Cấp Mã khách | B7: Sinh Mã khách cho hồ sơ mới | `[SCR-1.1.1-01]`<br>1. Khi tạo hồ sơ Khách hàng mới, hệ thống tự cấp **Mã khách** theo định dạng `KHxxxx` (`x` là chữ số, ví dụ `KH0006`).<br>2. Mã khách là duy nhất và không sửa được với mọi vai trò.<br>3. Khi gắn tài khoản vào hồ sơ có sẵn, hệ thống giữ nguyên Mã khách cũ, không cấp mã mới. |
| `AC-1.1.1-06` | 1.1.1 Kết quả đăng ký | B8: Lưu và chuyển trang | `[SCR-1.1.1-01]`<br>1. Lưu mật khẩu dưới dạng băm một chiều có salt, không lưu mật khẩu dạng rõ.<br>2. Hiển thị thông báo `"Đăng ký tài khoản thành công."` và chuyển sang màn Đăng nhập `[SCR-1.1.2-01]` (`/login`); Khách hàng chưa được tự động đăng nhập.<br>3. Sau đó Khách hàng đăng nhập được bằng SĐT và Mật khẩu vừa đăng ký (xem `1.1.2`). |

### c) Mô tả thiết kế (`SCR-1.1.1-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Tiêu đề `"Đăng ký tài khoản"` | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Họ và tên | Text | 2–100 ký tự, chỉ chữ cái và khoảng trắng | Yes | Yes | Tên Khách hàng để liên hệ và giao nhận |
| 1.3 | Số điện thoại | Text | 10 chữ số, bắt đầu bằng `0`, duy nhất | Yes | Yes | Định danh đăng nhập và đối chiếu hồ sơ |
| 1.4 | Địa chỉ | Text | Tối đa 255 ký tự | Yes | No | Địa chỉ giao hàng mặc định cho đơn Giao hàng |
| 1.5 | Mật khẩu | Password | ≥ 8 ký tự, gồm chữ và số | Yes | Yes | Hiển thị dạng ẩn, kèm dòng gợi ý quy tắc |
| 1.6 | Xác nhận mật khẩu | Password | Trùng Mật khẩu | Yes | Yes | Tránh gõ nhầm mật khẩu |
| 1.7 | Nút `"Đăng ký"` | Button | No | Yes | No | Gửi form kiểm tra và tạo tài khoản |
| 1.8 | Liên kết `"Đăng nhập"` | Link | No | Yes | No | Chuyển sang `/login` |
| 2.1 | Thông báo lỗi tại trường | Label | No | No | No | Hiển thị ngay dưới trường nhập sai |
| 2.2 | Thông báo thành công | Toast | No | No | No | `"Đăng ký tài khoản thành công."` trước khi sang `/login` |

---

## 1.1.2. User story: Đăng nhập tài khoản Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Mở màn Đăng nhập (`SCR-1.1.2-01`, `/login`) từ thanh đầu trang, sau khi đăng ký, hoặc khi bị chuyển hướng từ thao tác cần đăng nhập (`4.1.9`) | Khách hàng | |
| 2 | Nhập Số điện thoại và Mật khẩu, chọn **"Đăng nhập"** | Khách hàng | |
| 3 | Kiểm tra thông tin đăng nhập:<br>- Trống trường: báo lỗi tại trường, quay lại bước 2<br>- Sai SĐT hoặc MK: báo lỗi chung, quay lại bước 2<br>- Đúng: sang bước 4 | Hệ thống | Không khóa tài khoản Khách hàng |
| 4 | Kiểm tra mật khẩu đang dùng:<br>- Là mật khẩu tạm: sang bước 5<br>- Không phải: sang bước 6 | Hệ thống | |
| 5 | Chuyển bắt buộc sang màn Đổi mật khẩu (`/force-change-password`, xem `1.1.3`); đổi thành công thì sang bước 6 | Hệ thống | |
| 6 | Hoàn tất đăng nhập, chuyển về trang đích (mặc định Trang chủ `/`), thanh đầu trang chuyển sang bản Đã đăng nhập | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.2-01` | 1.1.2 Điều kiện thực hiện | Lối vào và phạm vi | `[SCR-1.1.2-01]`<br>1. Khi người dùng chưa đăng nhập chọn **"Đăng nhập"** trên thanh đầu trang, hoặc bấm **"Thêm vào giỏ thuê"** / **"Thuê ngay"** / mở trang cần đăng nhập, hệ thống chuyển sang màn Đăng nhập (`/login`, kèm tham số `redirect` để quay lại trang đích sau khi đăng nhập).<br>2. Chức năng dành cho Khách hàng đã có tài khoản. Nhân viên của Tiệm đăng nhập tại cổng nhân viên (`1.2.4`). |
| `AC-1.1.2-02` | 1.1.2 Hiển thị màn Đăng nhập | B1: Hiển thị form | `[SCR-1.1.2-01]`<br>1. Hiển thị 2 trường bắt buộc (`*`): **Số điện thoại**, **Mật khẩu** (dạng ẩn); nút **"Đăng nhập"**; liên kết **"Đăng ký"** chuyển sang `[SCR-1.1.1-01]` (`/register`).<br>2. Hiển thị dòng hướng dẫn quên mật khẩu: `"Quên mật khẩu? Vui lòng liên hệ cửa hàng để được cấp mật khẩu tạm."`. |
| `AC-1.1.2-03` | 1.1.2 Đăng nhập thành công | B2–B3, B6: Đăng nhập hợp lệ | `[SCR-1.1.2-01]`<br>1. Khi nhập đúng SĐT và Mật khẩu của tài khoản Khách hàng (không phải mật khẩu tạm), hệ thống đăng nhập thành công và chuyển về trang đích (mặc định Trang chủ `/`).<br>2. Thanh đầu trang chuyển sang bản Đã đăng nhập (hiển thị Giỏ thuê, Đơn của tôi, Thông báo, Hồ sơ cá nhân, Đăng xuất). |
| `AC-1.1.2-04` | 1.1.2 Đăng nhập sai hoặc thiếu | B3: Báo lỗi | `[SCR-1.1.2-01]`<br>1. Khi để trống Số điện thoại hoặc Mật khẩu, báo tại trường đó `"Vui lòng nhập [tên trường]."` và không gửi đăng nhập.<br>2. Khi SĐT chưa có tài khoản hoặc Mật khẩu sai, hệ thống hiển thị thông báo lỗi chung `"Số điện thoại hoặc mật khẩu không đúng."` và không cho đăng nhập.<br>3. Không tách riêng thông báo sai SĐT hay sai mật khẩu để tránh dò tài khoản. |
| `AC-1.1.2-05` | 1.1.2 Không khóa tài khoản Khách hàng | B3: Nhập sai nhiều lần | `[SCR-1.1.2-01]`<br>1. Khi Khách hàng nhập sai mật khẩu liên tiếp nhiều lần (kể cả từ 5 lần trở lên), hệ thống **không khóa tài khoản** và không hiển thị thông báo tài khoản bị khóa.<br>2. Ngay sau đó khi nhập đúng SĐT và mật khẩu, Khách hàng vẫn đăng nhập bình thường. |
| `AC-1.1.2-06` | 1.1.2 Đăng nhập bằng mật khẩu tạm | B4–B5: Chuyển hướng bắt buộc | `[SCR-1.1.2-01]` → `[SCR-1.1.3-01]`<br>1. Khi Khách hàng đăng nhập đúng bằng mật khẩu tạm (cấp ở `1.1.7`), hệ thống tự chuyển sang màn **Đổi mật khẩu bắt buộc** (`/force-change-password`).<br>2. Cho đến khi đổi mật khẩu thành công, Khách hàng không truy cập được các chức năng nghiệp vụ khác.<br>3. Sau khi đổi thành công, hệ thống hoàn tất đăng nhập và đưa về trang đích như `AC-1.1.2-03`. |

### c) Mô tả thiết kế (`SCR-1.1.2-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Tiêu đề `"Đăng nhập"` | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Số điện thoại | Text | Bắt buộc nhập | Yes | Yes | SĐT đăng nhập của Khách hàng |
| 1.3 | Mật khẩu | Password | Bắt buộc nhập | Yes | Yes | Mật khẩu hiển thị dạng ẩn |
| 1.4 | Nút `"Đăng nhập"` | Button | No | Yes | No | Gửi thông tin xác thực |
| 1.5 | Dòng hướng dẫn quên mật khẩu | Label | No | No | No | `"Quên mật khẩu? Vui lòng liên hệ cửa hàng để được cấp mật khẩu tạm."` |
| 1.6 | Liên kết `"Đăng ký"` | Link | No | Yes | No | Chuyển sang `/register` cho Khách hàng chưa có tài khoản |
| 2.1 | Banner thông báo lỗi chung | Alert | No | No | No | `"Số điện thoại hoặc mật khẩu không đúng."` |

---

## 1.1.3. User story: Đổi mật khẩu tài khoản Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Từ màn Hồ sơ cá nhân chọn **"Đổi mật khẩu"** (`/change-password`), hoặc được hệ thống chuyển bắt buộc khi đăng nhập bằng mật khẩu tạm (`/force-change-password`) | Khách hàng | |
| 2 | Hiển thị màn Đổi mật khẩu (`SCR-1.1.3-01`) theo chế độ thường hoặc chế độ bắt buộc | Hệ thống | |
| 3 | Nhập Mật khẩu cũ, Mật khẩu mới, Xác nhận mật khẩu mới; chọn **"Đổi mật khẩu"** | Khách hàng | Chế độ thường có nút "Hủy"; chế độ bắt buộc có nút "Đăng xuất" |
| 4 | Kiểm tra tính hợp lệ:<br>- Sai: báo lỗi tại trường, giữ nguyên mật khẩu cũ, quay lại bước 3<br>- Đúng: sang bước 5 | Hệ thống | Quy tắc mật khẩu chung |
| 5 | Lưu mật khẩu mới (băm có salt mới), vô hiệu mật khẩu cũ / mật khẩu tạm, xóa cờ bắt buộc đổi mật khẩu | Hệ thống | |
| 6 | Thông báo `"Đổi mật khẩu thành công."`, giữ trạng thái đăng nhập và chuyển về Hồ sơ cá nhân (chế độ thường) hoặc trang đích (chế độ bắt buộc) | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.3-01` | 1.1.3 Điều kiện thực hiện và lối vào | Kiểm tra quyền truy cập | `[SCR-1.1.4-01]` → `[SCR-1.1.3-01]`<br>1. Chức năng dành cho Khách hàng đã đăng nhập; khi chưa đăng nhập truy cập trực tiếp sẽ bị chuyển về `/login`.<br>2. Chế độ thường: mở từ nút **"Đổi mật khẩu"** trên Hồ sơ cá nhân (`/change-password`).<br>3. Chế độ bắt buộc: mở tự động khi đăng nhập bằng mật khẩu tạm (`/force-change-password`, xem `AC-1.1.2-06`). |
| `AC-1.1.3-02` | 1.1.3 Hiển thị màn Đổi mật khẩu (chế độ thường) | B1–B2: Hiển thị form thường | `[SCR-1.1.3-01]`<br>1. Hiển thị tiêu đề `"Đổi mật khẩu"`, 3 trường bắt buộc (`*`): **Mật khẩu cũ**, **Mật khẩu mới** (kèm gợi ý quy tắc mật khẩu), **Xác nhận mật khẩu mới**; nút **"Hủy"** và nút **"Đổi mật khẩu"**.<br>2. Cả 3 trường hiển thị ký tự dạng ẩn.<br>3. Khi chọn **"Hủy"**, hệ thống quay lại Hồ sơ cá nhân (`/profile`) và không thay đổi mật khẩu. |
| `AC-1.1.3-03` | 1.1.3 Kiểm tra dữ liệu nhập | B3–B4: Validate mật khẩu | `[SCR-1.1.3-01]`<br>1. Để trống trường nào: báo tại trường đó `"Vui lòng nhập [tên trường]."`.<br>2. **Mật khẩu cũ** không khớp mật khẩu hiện tại: báo `"Mật khẩu cũ không đúng."`.<br>3. **Mật khẩu mới** vi phạm quy tắc mật khẩu chung (< 8 ký tự hoặc không gồm cả chữ và số): báo `"Mật khẩu ít nhất 8 ký tự, gồm chữ và số."`.<br>4. **Mật khẩu mới** trùng Mật khẩu cũ: báo `"Mật khẩu mới phải khác mật khẩu cũ."`.<br>5. **Xác nhận mật khẩu mới** không khớp Mật khẩu mới: báo `"Mật khẩu xác nhận không khớp."`.<br>6. Khi có bất kỳ lỗi nào, mật khẩu hiện tại giữ nguyên không đổi. |
| `AC-1.1.3-04` | 1.1.3 Đổi mật khẩu thành công | B5–B6: Cập nhật và điều hướng | `[SCR-1.1.3-01]`<br>1. Khi hợp lệ, cập nhật mật khẩu mới (băm một chiều có salt mới) và hiển thị toast `"Đổi mật khẩu thành công."`.<br>2. Mật khẩu cũ không còn đăng nhập được; lần đăng nhập tiếp theo dùng mật khẩu mới.<br>3. Khách hàng vẫn giữ trạng thái đăng nhập: chế độ thường quay về `/profile`, chế độ bắt buộc chuyển về trang đích (mặc định Trang chủ `/`). |
| `AC-1.1.3-05` | 1.1.3 Chế độ bắt buộc từ mật khẩu tạm | B1'–B2': Bắt buộc đổi mật khẩu | `[SCR-1.1.3-01]`<br>1. Tiêu đề hiển thị `"Đổi mật khẩu bắt buộc"` kèm khung cảnh báo `"Bạn đang đăng nhập bằng mật khẩu tạm. Vui lòng đổi sang mật khẩu cá nhân trước khi tiếp tục sử dụng."`.<br>2. Trường **Mật khẩu cũ** nhận mật khẩu tạm vừa dùng đăng nhập; các quy tắc kiểm tra áp dụng như `AC-1.1.3-03`.<br>3. **Ẩn nút "Hủy"** và chặn điều hướng sang các chức năng nghiệp vụ khác; hiển thị nút **"Đăng xuất"** để Khách hàng có thể thoát phiên về `/login`.<br>4. Sau khi đổi thành công, mật khẩu tạm hết hiệu lực và Khách hàng sử dụng hệ thống bình thường. |

### c) Mô tả thiết kế (`SCR-1.1.3-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Tiêu đề `"Đổi mật khẩu"` / `"Đổi mật khẩu bắt buộc"` | Label | No | No | No | Kèm khung cảnh báo ở chế độ bắt buộc |
| 1.2 | Mật khẩu cũ | Password | Đúng mật khẩu hiện tại / mật khẩu tạm | Yes | Yes | Xác thực chủ tài khoản |
| 1.3 | Mật khẩu mới | Password | ≥ 8 ký tự, gồm chữ & số, khác mật khẩu cũ | Yes | Yes | Kèm dòng gợi ý quy tắc |
| 1.4 | Xác nhận mật khẩu mới | Password | Khớp Mật khẩu mới | Yes | Yes | Tránh gõ nhầm |
| 1.5 | Nút `"Đổi mật khẩu"` | Button | No | Yes | No | Gửi form cập nhật mật khẩu |
| 1.6 | Nút `"Hủy"` | Button | No | Yes | No | Chỉ hiển thị ở chế độ thường, quay lại `/profile` |
| 1.7 | Nút `"Đăng xuất"` | Button | No | Yes | No | Chỉ hiển thị ở chế độ bắt buộc, thoát phiên về `/login` |
| 2.1 | Thông báo thành công | Toast | No | No | No | `"Đổi mật khẩu thành công."` |

---

## 1.1.4. User story: Xem hồ sơ cá nhân

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Đăng nhập tài khoản Khách hàng | Khách hàng | Xem `1.1.2` |
| 2 | Chọn **"Hồ sơ cá nhân"** trên thanh đầu trang (`/profile`) | Khách hàng | |
| 3 | Hiển thị 4 trường thông tin hồ sơ của chính Khách hàng đang đăng nhập | Hệ thống | Từ đây có thể chuyển sang Chỉnh sửa (`1.1.5`) hoặc Đổi mật khẩu (`1.1.3`) |
| 4 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.4-01` | 1.1.4 Điều kiện thực hiện | Kiểm tra quyền truy cập | `[SCR-1.1.4-01]`<br>1. Chức năng dành cho Khách hàng đã đăng nhập. Khi chưa đăng nhập, thanh đầu trang không hiện **"Hồ sơ cá nhân"** và truy cập trực tiếp `/profile` sẽ chuyển về `/login`.<br>2. Khách hàng chỉ xem được hồ sơ gắn với tài khoản của chính mình. |
| `AC-1.1.4-02` | 1.1.4 Hiển thị hồ sơ cá nhân | B2–B3: Hiển thị thông tin | `[SCR-1.1.4-01]`<br>1. Hiển thị đúng **4 trường**: **Mã khách** (định dạng `KHxxxx`), **Họ và tên**, **Số điện thoại**, **Địa chỉ**.<br>2. Dữ liệu khớp hồ sơ đang lưu (bao gồm hồ sơ đã gắn sẵn từ đơn tại quầy ở `1.1.1`).<br>3. Khi chưa có Địa chỉ, hiển thị để trống và không báo lỗi. |
| `AC-1.1.4-03` | 1.1.4 Quy tắc hiển thị & lối điều hướng | B3: Chỉ đọc và nút thao tác | `[SCR-1.1.4-01]`<br>1. **Mã khách** và **Số điện thoại** ở chế độ chỉ đọc; dưới Số điện thoại hiển thị dòng hướng dẫn `"Liên hệ cửa hàng để đổi"`.<br>2. Nút **"Chỉnh sửa"** chuyển sang chế độ chỉnh sửa `[SCR-1.1.5-01]` ngay trên trang `/profile`; nút **"Đổi mật khẩu"** mở `[SCR-1.1.3-01]` (`/change-password`). |

### c) Mô tả thiết kế (`SCR-1.1.4-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Tiêu đề `"Hồ sơ cá nhân"` | Label | No | No | No | Tiêu đề chính |
| 1.2 | Mã khách | Label | Định dạng `KHxxxx` | No | No | Mã định danh hệ thống cấp |
| 1.3 | Họ và tên | Label | No | No | No | Họ và tên Khách hàng |
| 1.4 | Số điện thoại | Label | No | No | No | Chỉ đọc, kèm dòng `"Liên hệ cửa hàng để đổi"` |
| 1.5 | Địa chỉ | Label | No | No | No | Địa chỉ mặc định cho đơn Giao hàng |
| 2.1 | Nút `"Chỉnh sửa"` | Button | No | Yes | No | Chuyển sang chế độ chỉnh sửa hồ sơ |
| 2.2 | Nút `"Đổi mật khẩu"` | Button | No | Yes | No | Mở `/change-password` |

---

## 1.1.5. User story: Chỉnh sửa hồ sơ cá nhân

### Ma trận quyền chỉnh sửa hồ sơ Khách hàng (đồng bộ US `1.1.5` & Prototype)

| Vai trò | Hồ sơ đã có tài khoản | Hồ sơ chưa có tài khoản |
| --- | --- | --- |
| **Khách hàng** (`SCR-1.1.5-01`) | Tự sửa **Họ và tên**, **Địa chỉ** của chính mình (Mã khách, SĐT chỉ đọc) | Không áp dụng |
| **Chủ cửa hàng** (`SCR-1.1.5-02`) | Sửa **Họ và tên**, **Số điện thoại** (sau xác minh ngoài hệ thống), **Địa chỉ** | Sửa **Họ và tên**, **Số điện thoại**, **Địa chỉ** |
| **Trưởng bộ phận Kinh doanh** (`SCR-1.1.5-02`) | Chỉ sửa **Số điện thoại** (sau xác minh ngoài hệ thống); Họ và tên, Địa chỉ chỉ đọc | Sửa **Họ và tên**, **Số điện thoại**, **Địa chỉ** |
| **Nhân viên Kinh doanh** (`SCR-1.1.5-02`) | **Chỉ xem** (ẩn nút `"Chỉnh sửa"`, không sửa được SĐT, Họ và tên hay Địa chỉ) | Sửa **Họ và tên**, **Số điện thoại**, **Địa chỉ** |
| **Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác** | **Chỉ xem & tìm kiếm** (`1.1.6`), ẩn nút `"Chỉnh sửa"` | **Chỉ xem & tìm kiếm** (`1.1.6`), ẩn nút `"Chỉnh sửa"` |

*(Mã khách chỉ đọc với mọi vai trò. Đã bỏ các trường nội bộ GĐ2: Loại khách, Ghi chú về khách, Đã đối chiếu giấy tờ.)*

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| **A. Khách hàng tự sửa** | | | |
| A1 | Mở Hồ sơ cá nhân (`/profile`), chọn **"Chỉnh sửa"** | Khách hàng | |
| A2 | Hiển thị form chỉnh sửa (`SCR-1.1.5-01`: Họ và tên, Địa chỉ sửa được; Mã khách, SĐT chỉ đọc) | Hệ thống | |
| A3 | Sửa thông tin, chọn **"Lưu"** (hoặc **"Hủy"** để bỏ qua) | Khách hàng | Sang bước C1 |
| **B. Nhân viên của Tiệm sửa** | | | |
| B1 | Tìm hồ sơ (`1.1.6`), mở Chi tiết hồ sơ (`/admin/customers/:id`), chọn **"Chỉnh sửa"** | Chủ cửa hàng / TBP Kinh doanh / NV Kinh doanh (nếu chưa có TK) | Nút `"Chỉnh sửa"` hiển thị theo ma trận quyền |
| B2 | Nếu đổi SĐT của hồ sơ đã có tài khoản: xác minh Khách hàng (SĐT và đơn gần nhất) | Chủ cửa hàng / TBP Kinh doanh | Xác minh ngoài hệ thống |
| B3 | Hiển thị form chỉnh sửa (`SCR-1.1.5-02`) chỉ mở quyền sửa các trường theo ma trận vai trò × trạng thái tài khoản | Hệ thống | Trường ngoài quyền hiển thị chỉ đọc |
| B4 | Sửa thông tin, chọn **"Lưu"** (hoặc **"Hủy"**) | Nhân viên có quyền | Sang bước C1 |
| **C. Xử lý chung** | | | |
| C1 | Kiểm tra tính hợp lệ (Họ tên, SĐT & trùng SĐT, Địa chỉ):<br>- Sai: báo lỗi tại trường, không lưu, quay lại bước nhập<br>- Đúng: sang bước C2 | Hệ thống | Quy tắc SĐT duy nhất toàn hệ thống |
| C2 | Lưu thay đổi, ghi nhật ký thao tác (`UPDATE_CUSTOMER_PROFILE`); nếu đổi SĐT hồ sơ có tài khoản thì cập nhật luôn SĐT đăng nhập | Hệ thống | Không ảnh hưởng đơn thuê đã tạo trước đó |
| C3 | Hiển thị `"Cập nhật hồ sơ thành công."` và quay lại chế độ xem với dữ liệu mới | Hệ thống | |
| C4 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.5-01` | 1.1.5 Phân quyền chỉnh sửa | Kiểm tra nút và phạm vi trường | `[SCR-1.1.5-01]`, `[SCR-1.1.5-02]`<br>1. Trên Chi tiết hồ sơ nội bộ (`/admin/customers/:id`), nút **"Chỉnh sửa"** hiển thị với **Chủ cửa hàng**, **Trưởng bộ phận Kinh doanh** (mọi hồ sơ), và **Nhân viên Kinh doanh** (chỉ khi hồ sơ **chưa có tài khoản**).<br>2. Với hồ sơ **đã có tài khoản**, Nhân viên Kinh doanh không thấy nút **"Chỉnh sửa"**. Nhân viên Kho, Kế toán, Thu ngân và Trưởng bộ phận khác không thấy nút **"Chỉnh sửa"** ở mọi hồ sơ.<br>3. Khi mở form chỉnh sửa nội bộ, hệ thống chỉ cho sửa các trường trong ma trận quyền; trường ngoài quyền hiển thị ở chế độ chỉ đọc và bị bỏ qua nếu gửi yêu cầu trực tiếp.<br>4. **Mã khách** không sửa được với mọi vai trò. |
| `AC-1.1.5-02` | 1.1.5 Khách hàng tự chỉnh sửa | A1–A3, C1–C3 | `[SCR-1.1.5-01]`<br>1. Form cho sửa **Họ và tên**, **Địa chỉ**; **Mã khách** và **Số điện thoại** chỉ đọc (SĐT kèm dòng `"Liên hệ cửa hàng để đổi"`).<br>2. **Họ và tên:** trống, < 2 hoặc > 100 ký tự, hoặc chứa ký tự ngoài chữ cái và khoảng trắng → báo `"Họ tên phải từ 2 đến 100 ký tự."` và không lưu.<br>3. **Địa chỉ:** trống vẫn hợp lệ; > 255 ký tự → báo `"Địa chỉ tối đa 255 ký tự."` và không lưu.<br>4. Dữ liệu hợp lệ → lưu thay đổi, ghi nhật ký thao tác, báo `"Cập nhật hồ sơ thành công."` và quay lại chế độ xem hồ sơ với dữ liệu mới.<br>5. Chọn **"Hủy"** → không lưu thay đổi và quay lại chế độ xem. |
| `AC-1.1.5-03` | 1.1.5 Nhân viên Kinh doanh sửa hồ sơ chưa có tài khoản | B1–B4 (NV Kinh doanh) | `[SCR-1.1.5-02]`<br>1. Khi hồ sơ **chưa có tài khoản**, Nhân viên Kinh doanh thấy nút **"Chỉnh sửa"** và sửa được **Họ và tên**, **Số điện thoại**, **Địa chỉ**.<br>2. **Số điện thoại:** để trống → `"Vui lòng nhập Số điện thoại."`; sai định dạng 10 chữ số bắt đầu bằng `0` → `"Số điện thoại không hợp lệ."`; trùng SĐT của hồ sơ Khách hàng khác → `"Số điện thoại đã được đăng ký."` và không lưu.<br>3. **Họ và tên**, **Địa chỉ** kiểm tra theo quy tắc như `AC-1.1.5-02`.<br>4. Khi hồ sơ **đã có tài khoản**, Nhân viên Kinh doanh không được sửa (ẩn nút **"Chỉnh sửa"**).<br>5. Lưu thành công → ghi nhật ký thao tác (`UPDATE_CUSTOMER_PROFILE`) và báo `"Cập nhật hồ sơ thành công."`. |
| `AC-1.1.5-04` | 1.1.5 Chủ cửa hàng & Trưởng bộ phận Kinh doanh đổi SĐT hồ sơ có tài khoản | B1–B4, C2 (đổi SĐT) | `[SCR-1.1.5-02]`<br>1. Với hồ sơ **đã có tài khoản**, chỉ **Chủ cửa hàng** và **Trưởng bộ phận Kinh doanh** sửa được **Số điện thoại** (hiển thị lưu ý xác minh Khách hàng ngoài hệ thống và SĐT đăng nhập sẽ đổi theo).<br>2. Việc xác minh Khách hàng (SĐT, đơn thuê gần nhất) thực hiện ngoài hệ thống; không yêu cầu OTP.<br>3. SĐT mới phải hợp lệ và không trùng hồ sơ Khách hàng khác (quy tắc SĐT duy nhất toàn hệ thống); vi phạm báo lỗi như `AC-1.1.5-03` và không lưu.<br>4. Lưu thành công → SĐT đăng nhập đổi sang SĐT mới (Khách hàng đăng nhập được bằng SĐT mới, không đăng nhập được bằng SĐT cũ); Mã khách và lịch sử đơn giữ nguyên; ghi nhật ký thao tác. |
| `AC-1.1.5-05` | 1.1.5 Chủ cửa hàng & Trưởng bộ phận Kinh doanh sửa các trường còn lại | B1–B4 (Chủ & TBP Kinh doanh) | `[SCR-1.1.5-02]`<br>1. **Chủ cửa hàng** sửa được **Họ và tên**, **Số điện thoại**, **Địa chỉ** của mọi hồ sơ (có hoặc chưa có tài khoản).<br>2. **Trưởng bộ phận Kinh doanh** sửa được **Họ và tên**, **Số điện thoại**, **Địa chỉ** của hồ sơ chưa có tài khoản; với hồ sơ đã có tài khoản thì **Họ và tên** và **Địa chỉ** hiển thị chỉ đọc, chỉ sửa được **Số điện thoại**.<br>3. Quy tắc kiểm tra dữ liệu và ghi nhật ký áp dụng như `AC-1.1.5-03` và `AC-1.1.5-04`. |
| `AC-1.1.5-06` | 1.1.5 Hủy thao tác và không ảnh hưởng đơn cũ | Hủy / Toàn vẹn dữ liệu | `[SCR-1.1.5-01]`, `[SCR-1.1.5-02]`<br>1. Khi chọn **"Hủy"**, hệ thống không lưu thay đổi và quay lại màn trước với dữ liệu cũ.<br>2. Lưu thay đổi hồ sơ không làm thay đổi thông tin trên các đơn thuê đã tạo trước đó. |

### c) Mô tả thiết kế (`SCR-1.1.5-01` & `SCR-1.1.5-02`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Mã khách | Text (chỉ đọc) | Định dạng `KHxxxx` | No | No | Hệ thống cấp, không sửa |
| 1.2 | Họ và tên | Text | 2–100 ký tự, chỉ chữ và khoảng trắng | Theo ma trận quyền | Khi được sửa: Yes | Hiển thị chỉ đọc nếu ngoài phạm vi quyền |
| 1.3 | Số điện thoại | Text | 10 chữ số bắt đầu bằng `0`, duy nhất | Theo ma trận quyền | Khi được sửa: Yes | Kèm dòng lưu ý khi đổi SĐT hồ sơ có tài khoản |
| 1.4 | Địa chỉ | Text | Tối đa 255 ký tự | Theo ma trận quyền | No | Địa chỉ giao hàng mặc định |
| 2.1 | Nút `"Lưu"` | Button | No | Yes | No | Kiểm tra và lưu thay đổi |
| 2.2 | Nút `"Hủy"` | Button | No | Yes | No | Hủy chỉnh sửa, giữ dữ liệu cũ |
| 2.3 | Thông báo thành công | Toast | No | No | No | `"Cập nhật hồ sơ thành công."` |

---

## 1.1.6. User story: Tìm kiếm hồ sơ Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Đăng nhập cổng nhân viên | Nhân viên của Tiệm | Mọi vai trò nội bộ đều có quyền xem & tìm kiếm |
| 2 | Chọn **"Hồ sơ khách hàng"** ở menu trái (`/admin/customers`) | Nhân viên của Tiệm | |
| 3 | Hiển thị danh sách toàn bộ hồ sơ Khách hàng (`SCR-1.1.6-01`, 10 dòng/trang) | Hệ thống | |
| 4 | Nhập từ khóa (Số điện thoại hoặc Mã khách hàng), chọn **"Tìm kiếm"** | Nhân viên của Tiệm | Không tìm theo Họ tên; không phân biệt hoa thường & dấu |
| 5 | Kiểm tra độ dài từ khóa (≤ 255 ký tự), truy vấn và hiển thị kết quả hoặc thông báo không có kết quả | Hệ thống | |
| 6 | Chọn một dòng hồ sơ để xem chi tiết | Nhân viên của Tiệm | |
| 7 | Hiển thị Chi tiết hồ sơ Khách hàng (`SCR-1.1.6-02`, `/admin/customers/:id`) ở chế độ chỉ xem kèm nút thao tác theo phân quyền | Hệ thống | Nút `"Chỉnh sửa"` (`1.1.5`) và `"Cấp mật khẩu tạm"` (`1.1.7`) theo ma trận quyền |
| 8 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.6-01` | 1.1.6 Điều kiện thực hiện | Kiểm tra quyền truy cập | `[SCR-1.1.6-01]`<br>1. Mọi **Nhân viên của Tiệm** đã đăng nhập (**Chủ cửa hàng**, **Trưởng bộ phận** các bộ phận, **Nhân viên Kinh doanh**, **Nhân viên Kho**, **Kế toán**, **Thu ngân**) đều thấy mục menu **"Hồ sơ khách hàng"** và truy cập được màn danh sách & chi tiết hồ sơ.<br>2. Tài khoản nhân viên đang bị khóa không truy cập được.<br>3. Khách hàng không có quyền truy cập đường dẫn `/admin/customers`. |
| `AC-1.1.6-02` | 1.1.6 Hiển thị danh sách hồ sơ | B2–B3: Bảng và phân trang | `[SCR-1.1.6-01]`<br>1. Hiển thị ô tìm kiếm (placeholder `"Tìm theo số điện thoại hoặc mã khách hàng"`), nút **"Tìm kiếm"** và bảng danh sách gồm **4 cột**: **Mã khách**, **Họ và tên**, **Số điện thoại**, **Tài khoản** (`Đã có` / `Chưa có`).<br>2. Phân trang **10 dòng/trang**; ẩn thanh phân trang khi chỉ có 1 trang.<br>3. Khi chưa có hồ sơ nào, hiển thị `"Không tìm thấy hồ sơ khách phù hợp."`. |
| `AC-1.1.6-03` | 1.1.6 Tìm kiếm theo SĐT hoặc Mã khách hàng | B4–B5: Quy tắc lọc từ khóa | `[SCR-1.1.6-01]`<br>1. **Chỉ tìm theo Số điện thoại hoặc Mã khách hàng** (không tìm theo Họ và tên để tránh trùng tên). Ví dụ: nhập `"0988"` trả các hồ sơ có SĐT chứa `"0988"`; nhập `"kh0001"` trả hồ sơ `KH0001`; nhập `"Linh"` không trả kết quả.<br>2. Không phân biệt chữ hoa, chữ thường và dấu tiếng Việt (áp dụng chuẩn tìm kiếm chung của hệ thống).<br>3. Khi từ khóa vượt quá **255 ký tự**, báo lỗi realtime `"Từ khóa tối đa 255 ký tự."` ngay dưới ô tìm kiếm và không thực hiện tìm kiếm.<br>4. Khi để trống hoặc xóa trắng từ khóa, hiển thị lại toàn bộ danh sách hồ sơ (cả đã có và chưa có tài khoản). |
| `AC-1.1.6-04` | 1.1.6 Không có kết quả | B5: Trạng thái rỗng | `[SCR-1.1.6-01]`<br>1. Khi không có hồ sơ nào khớp từ khóa, hiển thị `"Không tìm thấy hồ sơ khách phù hợp."` thay cho bảng dữ liệu.<br>2. Khi xóa trắng từ khóa, hệ thống tải lại toàn bộ danh sách hồ sơ. |
| `AC-1.1.6-05` | 1.1.6 Xem chi tiết hồ sơ Khách hàng | B6–B7: Hiển thị chi tiết | `[SCR-1.1.6-02]`<br>1. Khi chọn một dòng trong bảng, mở màn Chi tiết hồ sơ (`/admin/customers/:id`) ở chế độ **chỉ xem**, hiển thị **5 trường**: **Mã khách**, **Tài khoản** (`Đã có` / `Chưa có`), **Họ và tên**, **Số điện thoại**, **Địa chỉ**.<br>2. Khi hồ sơ chưa có Địa chỉ, hiển thị dấu `"—"`.<br>3. Mọi Nhân viên của Tiệm đều xem được màn Chi tiết hồ sơ này. |
| `AC-1.1.6-06` | 1.1.6 Hiển thị nút thao tác theo quyền | B7: Nút điều hướng | `[SCR-1.1.6-02]`<br>1. Nút **"Quay lại"** hiển thị với mọi Nhân viên của Tiệm để quay về `/admin/customers`.<br>2. Nút **"Chỉnh sửa"** chỉ hiển thị với **Chủ cửa hàng**, **Trưởng bộ phận Kinh doanh** (mọi hồ sơ), và **Nhân viên Kinh doanh** (chỉ khi hồ sơ **chưa có tài khoản**); bấm vào mở chế độ chỉnh sửa `[SCR-1.1.5-02]`.<br>3. Nút **"Cấp mật khẩu tạm"** chỉ hiển thị với **Chủ cửa hàng** và **Trưởng bộ phận Kinh doanh** khi hồ sơ **đã có tài khoản**; bấm vào mở hộp thoại `[SCR-1.1.7-01]`.<br>4. Với Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác (và Nhân viên Kinh doanh khi hồ sơ đã có tài khoản), hệ thống chỉ hiển thị nút **"Quay lại"**. |

### c) Mô tả thiết kế (`SCR-1.1.6-01` & `SCR-1.1.6-02`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Tiêu đề `"Hồ sơ khách hàng"` | Label | No | No | No | Tiêu đề chính |
| 1.2 | Ô tìm kiếm | Text | Tối đa 255 ký tự (báo lỗi realtime); không phân biệt hoa thường & dấu | Yes | No | Placeholder `"Tìm theo số điện thoại hoặc mã khách hàng"`; trống hiển thị toàn bộ |
| 1.3 | Nút `"Tìm kiếm"` | Button | No | Yes | No | Lọc danh sách theo SĐT hoặc Mã khách hàng |
| 2.1 | Bảng 4 cột (`Mã khách`, `Họ và tên`, `Số điện thoại`, `Tài khoản`) | Table | No | No | No | Bấm vào dòng mở `/admin/customers/:id`; phân trang 10 dòng/trang |
| 2.2 | Trạng thái rỗng | Empty | No | No | No | `"Không tìm thấy hồ sơ khách phù hợp."` |
| 3.1 | Khối Chi tiết hồ sơ (`SCR-1.1.6-02`) | Descriptions | No | No | No | 5 trường chỉ đọc: Mã khách, Tài khoản, Họ và tên, Số điện thoại, Địa chỉ |
| 3.2 | Nút `"Quay lại"` | Button | No | Yes | No | Quay lại `/admin/customers` |
| 3.3 | Nút `"Chỉnh sửa"` | Button | No | Yes | No | Hiển thị theo ma trận quyền `1.1.5` |
| 3.4 | Nút `"Cấp mật khẩu tạm"` | Button | No | Yes | No | Chỉ hiện với Chủ cửa hàng, TBP Kinh doanh khi hồ sơ đã có tài khoản |

---

## 1.1.7. User story: Cấp mật khẩu tạm cho tài khoản Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Liên hệ cửa hàng, báo quên mật khẩu | Khách hàng | Ngoài hệ thống |
| 2 | Xác minh Khách hàng bằng Số điện thoại và đơn thuê gần nhất | Chủ cửa hàng / TBP Kinh doanh | Ngoài hệ thống |
| 3 | Tìm hồ sơ Khách hàng (`1.1.6`), mở Chi tiết hồ sơ, chọn **"Cấp mật khẩu tạm"** | Chủ cửa hàng / TBP Kinh doanh | Chỉ hiện khi hồ sơ đã có tài khoản |
| 4 | Hiển thị hộp thoại xác nhận (`SCR-1.1.7-01` bước 1) | Hệ thống | |
| 5 | Chọn xác nhận:<br>- **Hủy:** đóng hộp thoại, không thay đổi mật khẩu<br>- **Đồng ý:** sang bước 6 | Chủ cửa hàng / TBP Kinh doanh | |
| 6 | Sinh mật khẩu tạm (`DD-` + 8 ký tự dễ đọc), vô hiệu mật khẩu cũ, đặt cờ bắt buộc đổi mật khẩu, ghi nhật ký (không lưu mật khẩu), hiển thị hộp thoại kết quả 1 lần kèm nút **Sao chép** | Hệ thống | Không giới hạn thời hạn 24 giờ |
| 7 | Đọc hoặc gửi trực tiếp mật khẩu tạm cho Khách hàng | Chủ cửa hàng / TBP Kinh doanh | Ngoài hệ thống; không gửi SMS/Zalo/email |
| 8 | Đăng nhập bằng mật khẩu tạm và đổi sang mật khẩu cá nhân mới | Khách hàng | Xem `1.1.2`, `1.1.3` |
| 9 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-1.1.7-01` | 1.1.7 Phân quyền & điều kiện | Kiểm tra quyền và trạng thái tài khoản | `[SCR-1.1.6-02]`<br>1. Chỉ **Chủ cửa hàng** và **Trưởng bộ phận Kinh doanh** có quyền cấp mật khẩu tạm cho tài khoản Khách hàng.<br>2. Các vai trò khác (Nhân viên Kinh doanh, Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác) không thấy nút **"Cấp mật khẩu tạm"** và bị chặn nếu gọi trực tiếp.<br>3. Khi hồ sơ Khách hàng **chưa có tài khoản**, không hiển thị nút **"Cấp mật khẩu tạm"** (nếu gọi trực tiếp báo `"Hồ sơ khách hàng chưa có tài khoản đăng nhập nên không thể cấp mật khẩu tạm."`). |
| `AC-1.1.7-02` | 1.1.7 Xác nhận trước khi cấp | B3–B5: Hộp thoại xác nhận | `[SCR-1.1.7-01]`<br>1. Khi chọn **"Cấp mật khẩu tạm"**, mở hộp thoại tiêu đề `"Xác nhận cấp mật khẩu tạm"`, nội dung `"Bạn có chắc chắn muốn cấp mật khẩu tạm cho khách hàng [Mã khách – Họ và tên]?"` kèm 2 nút **"Hủy"**, **"Đồng ý"**.<br>2. Khi chọn **"Hủy"**, đóng hộp thoại, không sinh mật khẩu tạm, mật khẩu hiện tại của Khách hàng giữ nguyên.<br>3. Việc xác minh SĐT và đơn thuê gần nhất thực hiện ngoài hệ thống; hệ thống không chặn thao tác xác nhận. |
| `AC-1.1.7-03` | 1.1.7 Sinh và hiển thị mật khẩu tạm | B6: Sinh mã và hiển thị 1 lần | `[SCR-1.1.7-01]`<br>1. Khi chọn **"Đồng ý"**, hệ thống sinh mật khẩu tạm ngẫu nhiên theo **quy tắc mật khẩu tạm chung**: định dạng **`DD-` + 8 ký tự** từ tập 32 ký tự dễ đọc (`A–Z` bỏ `I, O` và `2–9`, có ít nhất 1 chữ và 1 số).<br>2. Hiển thị hộp thoại kết quả (tiêu đề `"Mật khẩu tạm của khách hàng"`) gồm: thông tin `[Mã khách – Họ và tên]`, ô mật khẩu tạm chỉ đọc kèm nút **"Sao chép"**, khung cảnh báo `"Mật khẩu chỉ hiển thị một lần. Khách hàng bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo."`, nút **"Đóng"** và toast `"Đã cấp mật khẩu tạm cho tài khoản khách hàng."`.<br>3. Mật khẩu tạm **chỉ hiển thị một lần duy nhất**; sau khi bấm **"Đóng"** hoặc mở lại hồ sơ không thể xem lại.<br>4. Hệ thống không gửi mật khẩu tạm qua SMS, Zalo hay email ở GĐ1. |
| `AC-1.1.7-04` | 1.1.7 Hiệu lực và nhật ký | B6–B8: Vô hiệu mật khẩu cũ & ghi log | `[SCR-1.1.7-01]`, `[SCR-1.1.2-01]`<br>1. Ngay khi cấp thành công, mật khẩu cũ của Khách hàng không còn đăng nhập được.<br>2. Khách hàng đăng nhập được bằng SĐT và mật khẩu tạm và bị bắt buộc đổi mật khẩu ngay (xem `AC-1.1.2-06`, `AC-1.1.3-05`).<br>3. Nếu cấp lại lần nữa trước khi Khách hàng đổi, mật khẩu tạm mới thay thế mật khẩu tạm trước đó (mật khẩu tạm cũ hết hiệu lực ngay).<br>4. Mật khẩu tạm **không đặt thời hạn 24 giờ** (dùng được cho tới khi Khách hàng đổi mật khẩu thành công hoặc được cấp lại).<br>5. Hệ thống ghi nhật ký thao tác (`ISSUE_CUSTOMER_TEMP_PASSWORD`) và **tuyệt đối không lưu mật khẩu tạm** trong nhật ký. |

### c) Mô tả thiết kế (`SCR-1.1.7-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Nội dung xác nhận (Bước 1) | Label | No | No | No | `"Bạn có chắc chắn muốn cấp mật khẩu tạm cho khách hàng [Mã khách – Họ và tên]?"` |
| 1.2 | Nút `"Hủy"` / `"Đồng ý"` (Bước 1) | Button | No | Yes | No | Hủy đóng modal; Đồng ý sinh mật khẩu tạm |
| 2.1 | Ô Mật khẩu tạm (Bước 2) | Text (chỉ đọc) | Định dạng `DD-` + 8 ký tự dễ đọc | No | Hệ thống | Chỉ hiển thị 1 lần |
| 2.2 | Nút `"Sao chép"` (Bước 2) | Button | No | Yes | No | Sao chép mật khẩu tạm vào bộ nhớ tạm |
| 2.3 | Khung cảnh báo (Bước 2) | Alert | No | No | No | `"Mật khẩu chỉ hiển thị một lần. Khách hàng bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo."` |
| 2.4 | Nút `"Đóng"` (Bước 2) | Button | No | Yes | No | Đóng hộp thoại kết quả |

---

# EPIC 7.1: QUẢN LÝ THÔNG BÁO

> **Nguyên tắc chung Epic 7.1:** `7.1` sở hữu toàn bộ định nghĩa thông báo trong hệ thống (các US khác chỉ kích hoạt sự kiện). Chỉ gửi thông báo **trong ứng dụng**, không gửi SMS, Zalo hay email ở GĐ1. Chống tạo trùng thông báo (`dedupKey`) khi sự kiện hoặc tác vụ định kỳ chạy lặp.

## 7.1.1. User story: Gửi thông báo cho Khách hàng

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Xảy ra 1 trong 4 sự kiện: đơn chuyển sang `Đã đặt`; cọc hết hạn đơn tự hủy; Tiệm duyệt hủy đơn; đến mốc nhắc nhận trang phục | Hệ thống | `TB-K1` đến `TB-K4` |
| 2 | Kiểm tra Khách hàng của đơn có tài khoản không:<br>- Không có: kết thúc (Tiệm báo ngoài hệ thống)<br>- Có: sang bước 3 | Hệ thống | |
| 3 | Tạo thông báo tương ứng ở trạng thái **"Chưa đọc"**, gắn đường dẫn mở thẳng **Chi tiết đơn thuê** (`/my-orders/:orderId`) | Hệ thống | Chống tạo trùng theo `dedupKey` |
| 4 | Cập nhật số thông báo chưa đọc trên thanh đầu trang của Khách hàng | Hệ thống | Ẩn số khi bằng 0 |
| 5 | Mở danh sách Thông báo (`/notifications`), chọn một thông báo | Khách hàng | |
| 6 | Đánh dấu **"Đã đọc"** (giảm số chưa đọc đi 1) và mở thẳng **Chi tiết đơn thuê** (`/my-orders/:orderId`) | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-7.1.1-01` | 7.1.1 Điều kiện và đối tượng nhận | Kiểm tra người nhận & chống trùng | `[SCR-7.1.1-01]`<br>1. Khi một trong 4 sự kiện `TB-K1` đến `TB-K4` xảy ra với đơn của Khách hàng **có tài khoản**, hệ thống tự tạo thông báo trong ứng dụng cho đúng tài khoản đó.<br>2. Khi Khách hàng của đơn **chưa có tài khoản**, hệ thống không tạo thông báo (Tiệm thông báo ngoài hệ thống).<br>3. Không gửi SMS, Zalo hay email ở GĐ1.<br>4. Mỗi sự kiện chỉ tạo đúng một thông báo cho mỗi người nhận; khi tác vụ chạy lặp không tạo thông báo trùng. |
| `AC-7.1.1-02` | 7.1.1 `TB-K1`: Đơn được xác nhận (`Đã đặt`) | Khi `4.2.6` chuyển đơn sang `Đã đặt` | `[SCR-7.1.1-01]`<br>1. Khi đơn chuyển sang `Đã đặt` (sau đối soát Khớp với đơn trực tuyến, hoặc sau ghi nhận đủ cọc giữ lịch với đơn đặt trước tại quầy), hệ thống tạo `TB-K1` cho Khách hàng có tài khoản của đơn.<br>2. Nội dung gồm: Mã đơn (`DTxxxxxx`), lịch nhận (`dd/mm/yyyy hh:mm`), số tiền còn phải thanh toán (định dạng `1.250.000 đ`).<br>3. Khi Khách hàng chọn `TB-K1`, hệ thống mở thẳng **Chi tiết đơn thuê** (`4.1.7`, `/my-orders/:orderId`).<br>4. Với đơn tại quầy của Khách hàng chưa có tài khoản, không tạo `TB-K1`. |
| `AC-7.1.1-03` | 7.1.1 `TB-K2`: Cọc hết hạn, đơn tự hủy | Khi `4.2.2` tự hủy đơn quá 3 giờ chưa tải bill | `[SCR-7.1.1-01]`<br>1. Khi đơn `Chờ cọc` tự hủy do quá 3 giờ chưa tải bill, hệ thống tạo `TB-K2` cho Khách hàng có tài khoản.<br>2. Nội dung nêu Mã đơn đã bị hủy do quá 3 giờ chưa tải bill và gợi ý Khách hàng có thể tạo đơn mới nếu còn nhu cầu.<br>3. Khi Khách hàng chọn `TB-K2`, hệ thống mở thẳng **Chi tiết đơn thuê** (`4.1.7`, `/my-orders/:orderId`) hiển thị trạng thái `Đã hủy`, lý do và thời điểm hủy. |
| `AC-7.1.1-04` | 7.1.1 `TB-K3`: Tiệm hủy đơn | Khi `4.4.3` duyệt yêu cầu hủy đơn | `[SCR-7.1.1-01]`<br>1. Khi người có thẩm quyền duyệt yêu cầu hủy đơn ở `4.4.3` và đơn chuyển sang `Đã hủy`, hệ thống tạo `TB-K3` cho Khách hàng có tài khoản.<br>2. Nội dung gồm: Mã đơn, thông báo đơn đã hủy kèm lý do hủy (lý do đề xuất ở `4.4.2`; không hiển thị lý do duyệt nội bộ).<br>3. Khi yêu cầu hủy bị từ chối hoặc khi Khách hàng tự hủy đơn `Chờ cọc` (`4.1.8`), hệ thống không tạo thông báo.<br>4. Khi Khách hàng chọn `TB-K3`, hệ thống mở thẳng **Chi tiết đơn thuê** (`4.1.7`, `/my-orders/:orderId`). |
| `AC-7.1.1-05` | 7.1.1 `TB-K4`: Nhắc nhận trang phục trước 1 ngày | Tác vụ định kỳ đến mốc nhắc | `[SCR-7.1.1-01]`<br>1. Khi đơn ở trạng thái `Đã đặt` và còn ≤ 24 giờ tới Thời điểm nhận (và đơn được tạo/xác nhận khi còn ≥ 24 giờ tới Thời điểm nhận), hệ thống tạo `TB-K4` cho Khách hàng có tài khoản.<br>2. Nội dung gồm: Mã đơn, giờ nhận (`dd/mm/yyyy hh:mm`), nơi nhận (`"Tại tiệm"` nếu nhận tại tiệm, hoặc Địa chỉ giao hàng nếu Giao hàng).<br>3. Khi đơn đã hủy trước mốc nhắc thì không tạo `TB-K4`; nếu đơn được tạo/xác nhận khi còn dưới 24 giờ tới giờ nhận thì chỉ tạo `TB-K1`, không tạo `TB-K4`.<br>4. Khi Khách hàng chọn `TB-K4`, hệ thống mở thẳng **Chi tiết đơn thuê** (`4.1.7`, `/my-orders/:orderId`).<br>5. Không gửi thông báo nhắc trả trang phục cho Khách hàng (thuộc GĐ2). |
| `AC-7.1.1-06` | 7.1.1 Xem danh sách thông báo | Hiển thị danh sách & số chưa đọc | `[SCR-7.1.1-01]`<br>1. Khi Khách hàng đã đăng nhập, thanh đầu trang hiển thị mục **"Thông báo"** kèm số chưa đọc; ẩn số khi bằng `0`.<br>2. Chọn **"Thông báo"** mở màn `/notifications` hiển thị danh sách thông báo của riêng Khách hàng đó, mới nhất ở trên cùng.<br>3. Mỗi dòng gồm: tên sự kiện (`Đơn được xác nhận`, `Cọc hết hạn, đơn tự hủy`, `Tiệm hủy đơn`, `Nhắc nhận trang phục`), nhãn `"Chưa đọc"` / `"Đã đọc"`, nội dung chính, thời điểm (`dd/mm/yyyy hh:mm`).<br>4. Khi chưa có thông báo nào, hiển thị `"Chưa có thông báo."`.<br>5. Khách hàng chưa đăng nhập không truy cập được màn Thông báo (chuyển về `/login`). |
| `AC-7.1.1-07` | 7.1.1 Mở thông báo & đánh dấu đã đọc | B5–B6: Điều hướng và cập nhật trạng thái | `[SCR-7.1.1-01]`<br>1. Khi Khách hàng chọn bất kỳ thông báo nào (`TB-K1` đến `TB-K4`), hệ thống mở thẳng **Chi tiết đơn thuê** (`/my-orders/:orderId`) của đúng đơn liên quan.<br>2. Nếu thông báo đang ở trạng thái **Chưa đọc**, hệ thống chuyển sang **Đã đọc** và giảm số chưa đọc trên thanh đầu trang đi 1.<br>3. Khi quay lại danh sách, thông báo vẫn nằm trong danh sách ở trạng thái **Đã đọc**. |
| `AC-7.1.1-08` | 7.1.1 Trường hợp không gửi | Rà soát phạm vi GĐ1 | 1. Không tạo thông báo cho Khách hàng khi: đơn mới tạo ở `Chờ cọc`; bill sai / đối soát `Không khớp`; Khách hàng tự hủy đơn `Chờ cọc`; yêu cầu hủy bị từ chối.<br>2. Không có loại thông báo Khách hàng nào ngoài `TB-K1` đến `TB-K4` ở GĐ1. |

### c) Mô tả thiết kế (`SCR-7.1.1-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Biểu tượng `"Thông báo"` kèm số chưa đọc | Icon Button | Số chưa đọc ≥ 0; ẩn khi bằng 0 | Yes | No | Đặt trên thanh đầu trang bản Đã đăng nhập |
| 2.1 | Tiêu đề `"Thông báo"` | Label | No | No | No | Tiêu đề chính màn `/notifications` |
| 2.2 | Dòng thông báo (`TB-K1`–`TB-K4`) | List Item | No | Yes | No | Tên sự kiện, nhãn `Chưa đọc`/`Đã đọc`, thời điểm (`dd/mm/yyyy hh:mm`), nội dung; bấm mở `/my-orders/:orderId` |
| 2.3 | Trạng thái rỗng | Empty | No | No | No | `"Chưa có thông báo."` |

---

## 7.1.2. User story: Gửi thông báo nội bộ

### a) Mô tả quy trình (BPMN)

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Xảy ra 1 trong 3 sự kiện: Khách hàng tải bill chờ đối soát; có yêu cầu hủy chờ duyệt; đến giờ tổng hợp hằng ngày cho Kho | Hệ thống | `TB-N1` đến `TB-N3` |
| 2 | Xác định đúng vai trò nhận (`TB-N1`: Kế toán; `TB-N2`: Chủ cửa hàng và Trưởng bộ phận Kinh doanh; `TB-N3`: Nhân viên Kho và Trưởng bộ phận Kho) | Hệ thống | |
| 3 | Tạo thông báo ở trạng thái **"Chưa đọc"** kèm đường dẫn màn đích tương ứng | Hệ thống | Chống tạo trùng theo `dedupKey` |
| 4 | Hiển thị biểu tượng chuông **"Thông báo nội bộ"** kèm số chưa đọc trên thanh đầu trang (Header) nội bộ | Hệ thống | Ẩn số khi bằng 0 |
| 5 | Mở danh sách Thông báo nội bộ (`/admin/notifications`), chọn một thông báo (hoặc nút liên kết trên `TB-N3`) | Nhân viên của Tiệm | |
| 6 | Đánh dấu **"Đã đọc"** (giảm số chưa đọc đi 1) và mở đúng màn đích tương ứng | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| `AC-7.1.2-01` | 7.1.2 Điều kiện và đối tượng nhận | Kiểm tra người nhận & phạm vi | `[SCR-7.1.2-01]`<br>1. Khi một sự kiện thuộc `TB-N1` đến `TB-N3` xảy ra, hệ thống tự tạo thông báo trong tài khoản của đúng vai trò nhận.<br>2. Nhân viên của Tiệm chỉ thấy thông báo của vai trò mình; không thấy thông báo của vai trò khác.<br>3. Chỉ gửi trong ứng dụng; không gửi SMS, Zalo hay email ở GĐ1.<br>4. Mỗi sự kiện chỉ tạo tối đa một thông báo cho mỗi nhóm vai trò nhận (`dedupKey`). |
| `AC-7.1.2-02` | 7.1.2 `TB-N1`: Có bill chờ đối soát | Khi `4.2.4` Khách hàng tải bill | `[SCR-7.1.2-01]`<br>1. Khi Khách hàng tải bill chuyển khoản và đơn chuyển sang `Chờ xác nhận`, hệ thống tạo `TB-N1` cho vai trò **Kế toán** (không gửi thông báo tải bill cho Nhân viên Kinh doanh).<br>2. Nội dung gồm: Mã đơn (`DTxxxxxx`), số tiền cọc giữ lịch (định dạng `1.250.000 đ`).<br>3. Khi Kế toán chọn `TB-N1`, hệ thống mở **màn hình Đối soát giao dịch** (`5.1.2`, `/admin/reconciliation` — mặc định lọc trạng thái `"Chưa đối soát"`).<br>4. Không tạo `TB-N1` cho đơn tại quầy (ghi nhận thu trực tiếp ở `5.1.1`).<br>5. Khi đối soát có kết quả `Không khớp`, hệ thống **không tạo thông báo** cho Nhân viên Kinh doanh hay Khách hàng (trao đổi ngoài hệ thống). |
| `AC-7.1.2-03` | 7.1.2 `TB-N2`: Có yêu cầu hủy chờ duyệt | Khi `4.4.2` đề xuất hủy đơn | `[SCR-7.1.2-01]`<br>1. Khi có đề xuất hủy đơn mới ở trạng thái chờ duyệt, hệ thống tạo `TB-N2` cho cả **Trưởng bộ phận Kinh doanh** và **Chủ cửa hàng** (đã bỏ quy tắc chia ngưỡng duyệt hủy).<br>2. Nếu chính Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh là người tạo đề xuất hủy thì không tạo `TB-N2` cho chính người đó.<br>3. Nội dung gồm: Mã đơn, lý do đề xuất hủy.<br>4. Khi người nhận chọn `TB-N2`, hệ thống mở màn Đơn thuê tại tab `"Chờ duyệt hủy"` và mở đúng yêu cầu hủy đó (`/admin/orders?tab=cancel-requests&requestId=...`).<br>5. Quy tắc chống duyệt trùng khi một người đã xử lý thuộc sở hữu của `4.4.3` (khi người còn lại mở yêu cầu đã xử lý, hệ thống hiển thị trạng thái đã xử lý và không cho duyệt lại). |
| `AC-7.1.2-04` | 7.1.2 `TB-N3`: Tổng hợp hằng ngày cho Kho | Tác vụ tổng hợp hằng ngày | `[SCR-7.1.2-01]`<br>1. Hằng ngày vào mốc `08:30`, hệ thống tạo một `TB-N3` cho **Nhân viên Kho** và **Trưởng bộ phận Kho**.<br>2. Nội dung gồm 2 số liệu: số đơn `Đang thuê` đến hạn trả trong ngày hôm nay và số đơn `Đã đặt` có lịch nhận vào ngày mai.<br>3. Trên dòng `TB-N3` hiển thị các nút liên kết trực tiếp cho số liệu > 0: `"[X] đơn đến hạn trả hôm nay"` mở `/admin/orders?returnDate=today`; `"[Y] đơn đến lấy ngày mai"` mở `/admin/orders?pickupDate=tomorrow`.<br>4. Khi cả hai số đều bằng `0`, hệ thống không tạo `TB-N3`. |
| `AC-7.1.2-05` | 7.1.2 Xem danh sách thông báo nội bộ | Hiển thị danh sách & đánh dấu đã đọc | `[SCR-7.1.2-01]`<br>1. Thanh đầu trang (Header) nội bộ có biểu tượng chuông **"Thông báo nội bộ"** kèm số chưa đọc; ẩn số khi bằng `0`.<br>2. Chọn biểu tượng chuông mở `/admin/notifications`, hiển thị danh sách thông báo của riêng vai trò đang đăng nhập, mới nhất ở trên cùng; mỗi dòng gồm tên sự kiện, nhãn `"Chưa đọc"` / `"Đã đọc"`, nội dung, thời điểm (`dd/mm/yyyy hh:mm`).<br>3. Khi chưa có thông báo (bao gồm các vai trò không thuộc `TB-N1`–`TB-N3` như Nhân viên Kinh doanh, Thu ngân, Trưởng bộ phận Chăm sóc trang phục), hiển thị `"Chưa có thông báo."`.<br>4. Khi chọn một thông báo chưa đọc (hoặc bấm nút liên kết trên `TB-N3`), hệ thống đánh dấu **Đã đọc**, giảm số chưa đọc đi 1 (vẫn giữ thông báo trong danh sách) và mở đúng màn đích. |
| `AC-7.1.2-06` | 7.1.2 Trường hợp không gửi | Rà soát phạm vi GĐ1 | 1. Không tạo thông báo nội bộ khi: đơn mới tạo ở `Chờ cọc`; đối soát `Không khớp`; đơn bị hủy do Khách hàng tự hủy.<br>2. Không có loại thông báo nội bộ nào ngoài `TB-N1` đến `TB-N3` ở GĐ1. |

### c) Mô tả thiết kế (`SCR-7.1.2-01`)

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Chuông `"Thông báo nội bộ"` kèm số chưa đọc | Icon Button | Số chưa đọc ≥ 0; ẩn khi bằng 0 | Yes | No | Đặt trên Header nội bộ; mở `/admin/notifications` |
| 2.1 | Tiêu đề `"Thông báo"` | Label | No | No | No | Tiêu đề chính |
| 2.2 | Dòng thông báo (`TB-N1`–`TB-N3`) | List Item | No | Yes | No | Tên sự kiện, nhãn `Chưa đọc`/`Đã đọc`, thời điểm, nội dung; riêng `TB-N3` có nút mở bộ lọc Ngày trả hôm nay / Ngày nhận ngày mai |
| 2.3 | Trạng thái rỗng | Empty | No | No | No | `"Chưa có thông báo."` |
| 3.1 | Đích mở `TB-N1` (Kế toán) | Route | `/admin/reconciliation` | No | No | Màn hình Đối soát giao dịch (mặc định lọc `Chưa đối soát`) |
| 3.2 | Đích mở `TB-N2` (Chủ cửa hàng, TBP Kinh doanh) | Route | `/admin/orders?tab=cancel-requests&requestId=...` | No | No | Tab `"Chờ duyệt hủy"` và mở đúng yêu cầu hủy |
| 3.3 | Đích mở `TB-N3` (NV Kho, TBP Kho) | Route | `/admin/orders?returnDate=today` / `?pickupDate=tomorrow` | No | No | Danh sách đơn thuê lọc sẵn theo ngày trả / ngày nhận |
