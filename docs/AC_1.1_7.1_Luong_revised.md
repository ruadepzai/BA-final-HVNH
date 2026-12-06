# EPIC 1.1: QUẢN LÝ HỒ SƠ VÀ TÀI KHOẢN KHÁCH HÀNG

## 1.1.1. User story: Đăng ký tài khoản Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Truy cập website Khách hàng, chọn "Đăng ký" (từ thanh đầu trang hoặc từ liên kết ở màn Đăng nhập) | Khách hàng | |
| 2 | Hiển thị màn Đăng ký tài khoản | Hệ thống | |
| 3 | Nhập Họ và tên, Số điện thoại, Địa chỉ (nếu có), Mật khẩu, Xác nhận mật khẩu; chọn "Đăng ký" | Khách hàng | |
| 4 | Kiểm tra tính hợp lệ của các trường:<br>+ Sai: báo lỗi tại từng trường sai, quay lại bước 3<br>+ Đúng: sang bước 5 | Hệ thống | Kiểm tra định dạng dữ liệu và quy tắc mật khẩu |
| 5 | Đối chiếu Số điện thoại với hồ sơ Khách hàng hiện có:<br>+ Trùng hồ sơ đã có tài khoản: báo lỗi, quay lại bước 3<br>+ Trùng hồ sơ chưa có tài khoản (tạo tại quầy): sang bước 6<br>+ Không trùng hồ sơ nào: sang bước 7 | Hệ thống | Số điện thoại là duy nhất trên toàn hệ thống |
| 6 | Gắn tài khoản mới vào hồ sơ Khách hàng đã có (không tạo hồ sơ mới, giữ nguyên Mã khách, Họ và tên, Địa chỉ và lịch sử đơn), sang bước 8 | Hệ thống | |
| 7 | Tạo hồ sơ Khách hàng mới, tự cấp Mã khách (KHxxxx), gắn tài khoản vào hồ sơ | Hệ thống | |
| 8 | Thông báo đăng ký thành công, chuyển sang màn Đăng nhập | Hệ thống | Không tự đăng nhập; không sử dụng OTP ở giai đoạn 1 |
| 9 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.1-01 | 1.1.1 Điều kiện thực hiện | Kiểm tra quyền truy cập | 1. Khi người dùng chưa đăng nhập mở trang web Khách hàng, hệ thống hiển thị lựa chọn "Đăng ký" trên thanh đầu trang (bản Chưa đăng nhập).<br>2. Khi chọn "Đăng ký" trên thanh đầu trang hoặc liên kết "Đăng ký" ở màn Đăng nhập, hệ thống mở màn Đăng ký tài khoản.<br>3. Chức năng dành cho Khách hàng chưa có tài khoản. |
| AC-1.1.1-02 | 1.1.1 Hiển thị màn Đăng ký | B1–B2: Hiển thị form | 1. Màn hình hiển thị đủ 5 trường: Họ và tên, Số điện thoại, Địa chỉ, Mật khẩu, Xác nhận mật khẩu; nút "Đăng ký"; liên kết "Đăng nhập".<br>2. Các trường Họ và tên, Số điện thoại, Mật khẩu, Xác nhận mật khẩu có dấu bắt buộc (*). Trường Địa chỉ không bắt buộc.<br>3. Mật khẩu và Xác nhận mật khẩu hiển thị ký tự dạng ẩn (có nút bật/tắt xem mật khẩu); dưới ô Mật khẩu hiển thị gợi ý "Ít nhất 8 ký tự, gồm chữ và số.".<br>4. Khi chọn liên kết "Đăng nhập", hệ thống mở màn Đăng nhập. |
| AC-1.1.1-03 | 1.1.1 Kiểm tra dữ liệu nhập | B3–B4: Kiểm tra tính hợp lệ | 1. Khi để trống trường bắt buộc, hệ thống báo tại trường đó "Vui lòng nhập [tên trường]." và không tạo tài khoản.<br>2. Họ và tên: ít hơn 2 hoặc nhiều hơn 100 ký tự, hoặc có ký tự ngoài chữ cái và khoảng trắng thì báo "Họ tên phải từ 2 đến 100 ký tự.".<br>3. Số điện thoại: không đủ 10 chữ số hoặc không bắt đầu bằng 0 thì báo "Số điện thoại không hợp lệ.".<br>4. Địa chỉ: để trống vẫn hợp lệ; nhiều hơn 255 ký tự thì báo "Địa chỉ tối đa 255 ký tự.".<br>5. Mật khẩu: ít hơn 8 ký tự hoặc không gồm cả chữ và số thì báo "Mật khẩu ít nhất 8 ký tự, gồm chữ và số.".<br>6. Xác nhận mật khẩu: không trùng Mật khẩu thì báo "Mật khẩu xác nhận không khớp.".<br>7. Khi có ít nhất một lỗi, hiển thị lỗi tại từng trường sai và không tạo tài khoản, không tạo hồ sơ. |
| AC-1.1.1-04 | 1.1.1 Đối chiếu SĐT với hồ sơ Khách hàng | B5–B6: Xử lý trùng SĐT và gắn hồ sơ | 1. Khi SĐT trùng hồ sơ Khách hàng đã có tài khoản, hệ thống báo "Số điện thoại đã được đăng ký." tại trường Số điện thoại và không tạo tài khoản.<br>2. Khi SĐT trùng hồ sơ Khách hàng chưa có tài khoản (do Nhân viên của Tiệm tạo tại quầy), hệ thống gắn tài khoản mới vào hồ sơ đó mà không tạo hồ sơ mới; giữ nguyên Mã khách, Họ và tên, Địa chỉ và toàn bộ lịch sử đơn của hồ sơ đã có.<br>3. Khi SĐT chưa có trong hồ sơ nào, hệ thống tạo hồ sơ Khách hàng mới (Mã khách, Họ và tên, SĐT, Địa chỉ nếu có) rồi gắn tài khoản vào hồ sơ đó.<br>4. Sau khi đăng ký thành công, mỗi SĐT thuộc đúng một hồ sơ Khách hàng và tối đa một tài khoản.<br>5. Hệ thống không gửi OTP và không xác thực SĐT ở giai đoạn 1. |
| AC-1.1.1-05 | 1.1.1 Cấp Mã khách | B7: Sinh Mã khách cho hồ sơ mới | 1. Khi tạo hồ sơ Khách hàng mới, hệ thống tự cấp Mã khách theo định dạng KHxxxx (x là chữ số, ví dụ KH0006).<br>2. Mã khách là duy nhất và không sửa được với mọi vai trò.<br>3. Khi gắn tài khoản vào hồ sơ có sẵn, hệ thống giữ nguyên Mã khách cũ, không cấp mã mới. |
| AC-1.1.1-06 | 1.1.1 Kết quả đăng ký | B8: Lưu và chuyển trang | 1. Hệ thống lưu mật khẩu dưới dạng băm một chiều có salt, không lưu mật khẩu dạng rõ.<br>2. Hệ thống hiển thị thông báo "Đăng ký tài khoản thành công." và chuyển sang màn Đăng nhập; Khách hàng chưa được tự động đăng nhập.<br>3. Sau đó Khách hàng đăng nhập được bằng SĐT và Mật khẩu vừa đăng ký. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Form Đăng ký tài khoản** | | | | | |
| 1.1 | Tiêu đề "Đăng ký tài khoản" | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Họ và tên | Text | 2–100 ký tự, chỉ chữ cái và khoảng trắng | Yes | Yes | Tên Khách hàng để nhân viên gọi đúng khi giao, nhận và liên hệ |
| 1.3 | Số điện thoại | Text | 10 chữ số, bắt đầu bằng 0, duy nhất | Yes | Yes | Định danh duy nhất của Khách hàng; dùng để đăng nhập và gắn vào hồ sơ |
| 1.4 | Địa chỉ | Text | Tối đa 255 ký tự | Yes | No | Điền sẵn địa chỉ giao hàng mặc định cho các đơn Giao hàng sau này |
| 1.5 | Mật khẩu | Password | Ít nhất 8 ký tự, gồm chữ và số | Yes | Yes | Hiển thị dạng ẩn, kèm dòng gợi ý quy tắc mật khẩu |
| 1.6 | Xác nhận mật khẩu | Password | Phải trùng Mật khẩu | Yes | Yes | Tránh gõ nhầm mật khẩu |
| 1.7 | Nút "Đăng ký" | Button | No | Yes | No | Gửi thông tin, kích hoạt kiểm tra và tạo tài khoản |
| 1.8 | Liên kết "Đăng nhập" | Link | No | Yes | No | Chuyển sang màn Đăng nhập nếu Khách hàng đã có tài khoản |
| 2 | **Trạng thái** | | | | | |
| 2.1 | Thông báo lỗi tại trường | Label | No | No | No | Hiển thị ngay dưới trường nhập sai |
| 2.2 | Thông báo đăng ký thành công | Alert/Toast | No | No | No | Hiển thị "Đăng ký tài khoản thành công." trước khi chuyển sang màn Đăng nhập |

---

## 1.1.2. User story: Đăng nhập tài khoản Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Mở màn Đăng nhập (từ thanh đầu trang, sau khi đăng ký, hoặc khi hệ thống chuyển sang từ thao tác cần đăng nhập) | Khách hàng | |
| 2 | Nhập Số điện thoại và Mật khẩu, chọn "Đăng nhập" | Khách hàng | |
| 3 | Kiểm tra thông tin đăng nhập:<br>+ Trống trường: báo lỗi tại trường, quay lại bước 2<br>+ Sai SĐT hoặc mật khẩu: báo lỗi chung, quay lại bước 2<br>+ Đúng: sang bước 4 | Hệ thống | Không khóa tài khoản Khách hàng |
| 4 | Kiểm tra mật khẩu đang dùng:<br>+ Là mật khẩu tạm: sang bước 5<br>+ Không phải: sang bước 6 | Hệ thống | |
| 5 | Chuyển bắt buộc sang màn Đổi mật khẩu; sau khi đổi xong sang bước 6 | Hệ thống | |
| 6 | Hoàn tất đăng nhập, chuyển về trang đích (mặc định Trang chủ), thanh đầu trang chuyển sang bản Đã đăng nhập | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.2-01 | 1.1.2 Điều kiện thực hiện | Lối vào và phạm vi | 1. Khi người dùng chưa đăng nhập chọn "Đăng nhập" trên thanh đầu trang, hoặc bấm "Thêm vào giỏ thuê" / "Thuê ngay" / mở màn hình cần đăng nhập, hệ thống chuyển sang màn Đăng nhập và ghi nhớ màn hình trước đó để quay lại sau khi đăng nhập.<br>2. Chức năng dành cho Khách hàng đã có tài khoản. Nhân viên của Tiệm đăng nhập tại cổng nhân viên. |
| AC-1.1.2-02 | 1.1.2 Hiển thị màn Đăng nhập | B1: Hiển thị form | 1. Màn hình hiển thị 2 trường bắt buộc (*): Số điện thoại, Mật khẩu (hiển thị dạng ẩn); nút "Đăng nhập"; liên kết "Đăng ký" chuyển sang màn Đăng ký tài khoản.<br>2. Hiển thị dòng hướng dẫn quên mật khẩu: "Quên mật khẩu? Vui lòng liên hệ cửa hàng để được cấp mật khẩu tạm.". |
| AC-1.1.2-03 | 1.1.2 Đăng nhập thành công | B2–B3, B6: Đăng nhập hợp lệ | 1. Khi nhập đúng SĐT và Mật khẩu của tài khoản Khách hàng (không phải mật khẩu tạm), hệ thống đăng nhập thành công và chuyển về trang đích (mặc định Trang chủ).<br>2. Thanh đầu trang chuyển sang bản Đã đăng nhập (hiển thị Giỏ thuê, Đơn của tôi, Thông báo, Hồ sơ cá nhân, Đăng xuất). |
| AC-1.1.2-04 | 1.1.2 Đăng nhập sai hoặc thiếu | B3: Báo lỗi | 1. Khi để trống Số điện thoại hoặc Mật khẩu, hệ thống báo tại trường đó "Vui lòng nhập [tên trường]." và không thực hiện đăng nhập.<br>2. Khi SĐT chưa có tài khoản hoặc Mật khẩu sai, hệ thống báo lỗi chung "Số điện thoại hoặc mật khẩu không đúng." và không cho đăng nhập.<br>3. Không tách riêng thông báo sai SĐT hay sai mật khẩu để tránh dò tài khoản. |
| AC-1.1.2-05 | 1.1.2 Không khóa tài khoản Khách hàng | B3: Nhập sai nhiều lần | 1. Khi Khách hàng nhập sai mật khẩu liên tiếp nhiều lần (kể cả từ 5 lần trở lên), hệ thống không khóa tài khoản và không hiển thị thông báo tài khoản bị khóa.<br>2. Khi nhập đúng SĐT và mật khẩu sau đó, Khách hàng vẫn đăng nhập bình thường. |
| AC-1.1.2-06 | 1.1.2 Đăng nhập bằng mật khẩu tạm | B4–B5: Chuyển hướng bắt buộc | 1. Khi Khách hàng đăng nhập đúng bằng mật khẩu tạm do cửa hàng cấp, hệ thống tự mở màn Đổi mật khẩu bắt buộc.<br>2. Cho đến khi đổi mật khẩu thành công, hệ thống không cho Khách hàng sử dụng các chức năng nghiệp vụ khác.<br>3. Khi đổi thành công, hệ thống hoàn tất đăng nhập và chuyển về trang đích như khi đăng nhập bình thường. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Form Đăng nhập** | | | | | |
| 1.1 | Tiêu đề "Đăng nhập" | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Số điện thoại | Text | Bắt buộc nhập | Yes | Yes | Số điện thoại dùng làm tên đăng nhập của Khách hàng |
| 1.3 | Mật khẩu | Password | Bắt buộc nhập | Yes | Yes | Mật khẩu tài khoản, hiển thị dạng ẩn |
| 1.4 | Nút "Đăng nhập" | Button | No | Yes | No | Gửi thông tin đăng nhập để hệ thống kiểm tra |
| 1.5 | Dòng hướng dẫn quên mật khẩu | Label | No | No | No | "Quên mật khẩu? Vui lòng liên hệ cửa hàng để được cấp mật khẩu tạm." |
| 1.6 | Liên kết "Đăng ký" | Link | No | Yes | No | Chuyển sang màn Đăng ký nếu Khách hàng chưa có tài khoản |
| 2 | **Trạng thái** | | | | | |
| 2.1 | Thông báo lỗi chung | Alert/Toast | No | No | No | Hiển thị "Số điện thoại hoặc mật khẩu không đúng." |

---

## 1.1.3. User story: Đổi mật khẩu tài khoản Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Từ màn Hồ sơ cá nhân chọn "Đổi mật khẩu", hoặc được hệ thống chuyển sang bắt buộc khi đăng nhập bằng mật khẩu tạm | Khách hàng | |
| 2 | Hiển thị màn Đổi mật khẩu (chế độ thường hoặc chế độ bắt buộc) | Hệ thống | |
| 3 | Nhập Mật khẩu cũ, Mật khẩu mới, Xác nhận mật khẩu mới; chọn "Đổi mật khẩu" | Khách hàng | Chế độ thường có nút "Hủy"; chế độ bắt buộc có nút "Đăng xuất" |
| 4 | Kiểm tra tính hợp lệ:<br>+ Sai: báo lỗi tại trường, giữ nguyên mật khẩu cũ, quay lại bước 3<br>+ Đúng: sang bước 5 | Hệ thống | Kiểm tra quy tắc mật khẩu |
| 5 | Lưu mật khẩu mới (băm có salt mới), vô hiệu mật khẩu cũ hoặc mật khẩu tạm | Hệ thống | |
| 6 | Hiển thị thông báo "Đổi mật khẩu thành công.", giữ trạng thái đăng nhập và chuyển về màn Hồ sơ cá nhân (chế độ thường) hoặc trang đích (chế độ bắt buộc) | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.3-01 | 1.1.3 Điều kiện thực hiện và lối vào | Kiểm tra quyền truy cập | 1. Chức năng dành cho Khách hàng đã đăng nhập; khi chưa đăng nhập truy cập trực tiếp sẽ bị chuyển về màn Đăng nhập.<br>2. Chế độ thường: mở khi Khách hàng chọn "Đổi mật khẩu" trên màn Hồ sơ cá nhân.<br>3. Chế độ bắt buộc: mở tự động khi Khách hàng đăng nhập bằng mật khẩu tạm. |
| AC-1.1.3-02 | 1.1.3 Hiển thị màn Đổi mật khẩu (chế độ thường) | B1–B2: Hiển thị form thường | 1. Hiển thị tiêu đề "Đổi mật khẩu", 3 trường bắt buộc (*): Mật khẩu cũ, Mật khẩu mới (kèm gợi ý quy tắc mật khẩu), Xác nhận mật khẩu mới; nút "Hủy" và nút "Đổi mật khẩu".<br>2. Cả 3 trường hiển thị ký tự dạng ẩn.<br>3. Khi chọn "Hủy", hệ thống quay lại màn Hồ sơ cá nhân và không thay đổi mật khẩu. |
| AC-1.1.3-03 | 1.1.3 Kiểm tra dữ liệu nhập | B3–B4: Kiểm tra mật khẩu | 1. Khi để trống trường nào, hệ thống báo tại trường đó "Vui lòng nhập [tên trường].".<br>2. Mật khẩu cũ không đúng mật khẩu hiện tại: báo "Mật khẩu cũ không đúng.".<br>3. Mật khẩu mới ít hơn 8 ký tự hoặc không gồm cả chữ và số: báo "Mật khẩu ít nhất 8 ký tự, gồm chữ và số.".<br>4. Mật khẩu mới trùng Mật khẩu cũ: báo "Mật khẩu mới phải khác mật khẩu cũ.".<br>5. Xác nhận mật khẩu mới không trùng Mật khẩu mới: báo "Mật khẩu xác nhận không khớp.".<br>6. Khi có bất kỳ lỗi nào, mật khẩu hiện tại giữ nguyên không đổi. |
| AC-1.1.3-04 | 1.1.3 Đổi mật khẩu thành công | B5–B6: Cập nhật và điều hướng | 1. Khi dữ liệu hợp lệ, hệ thống cập nhật mật khẩu mới (lưu băm một chiều có salt mới) và hiển thị thông báo "Đổi mật khẩu thành công.".<br>2. Mật khẩu cũ không còn đăng nhập được; lần đăng nhập tiếp theo Khách hàng dùng mật khẩu mới.<br>3. Khách hàng vẫn giữ trạng thái đăng nhập: chế độ thường quay về màn Hồ sơ cá nhân, chế độ bắt buộc chuyển về trang đích (mặc định Trang chủ). |
| AC-1.1.3-05 | 1.1.3 Chế độ bắt buộc từ mật khẩu tạm | B1'–B2': Bắt buộc đổi mật khẩu | 1. Tiêu đề hiển thị "Đổi mật khẩu bắt buộc" kèm khung cảnh báo "Bạn đang đăng nhập bằng mật khẩu tạm. Vui lòng đổi sang mật khẩu cá nhân trước khi tiếp tục sử dụng.".<br>2. Trường Mật khẩu cũ nhận mật khẩu tạm vừa dùng đăng nhập; các quy tắc kiểm tra mật khẩu áp dụng giống chế độ thường.<br>3. Hệ thống ẩn nút "Hủy" và không cho rời màn hình này sang các chức năng nghiệp vụ khác; hiển thị nút "Đăng xuất" để Khách hàng có thể thoát phiên và quay về màn Đăng nhập.<br>4. Sau khi đổi thành công, mật khẩu tạm hết hiệu lực và Khách hàng sử dụng hệ thống bình thường. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Form Đổi mật khẩu** | | | | | |
| 1.1 | Tiêu đề "Đổi mật khẩu" / "Đổi mật khẩu bắt buộc" | Label | No | No | No | Tiêu đề chính của màn hình; bản bắt buộc có thêm khung cảnh báo đổi mật khẩu tạm |
| 1.2 | Mật khẩu cũ | Password | Phải đúng mật khẩu hiện tại hoặc mật khẩu tạm | Yes | Yes | Xác thực người đổi đúng là chủ tài khoản |
| 1.3 | Mật khẩu mới | Password | Ít nhất 8 ký tự, gồm chữ và số; khác mật khẩu cũ | Yes | Yes | Mật khẩu mới của tài khoản, kèm dòng gợi ý quy tắc |
| 1.4 | Xác nhận mật khẩu mới | Password | Phải trùng Mật khẩu mới | Yes | Yes | Tránh gõ nhầm mật khẩu mới |
| 1.5 | Nút "Đổi mật khẩu" | Button | No | Yes | No | Gửi thông tin để kiểm tra và cập nhật mật khẩu |
| 1.6 | Nút "Hủy" | Button | No | Yes | No | Quay lại màn Hồ sơ cá nhân; ẩn khi ở chế độ bắt buộc |
| 1.7 | Nút "Đăng xuất" | Button | No | Yes | No | Chỉ hiển thị ở chế độ bắt buộc; thoát phiên và quay về màn Đăng nhập |
| 2 | **Trạng thái** | | | | | |
| 2.1 | Thông báo lỗi tại trường | Label | No | No | No | Hiển thị ngay dưới trường nhập sai |
| 2.2 | Thông báo thành công | Alert/Toast | No | No | No | Hiển thị "Đổi mật khẩu thành công." |

---

## 1.1.4. User story: Xem hồ sơ cá nhân

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Đăng nhập tài khoản Khách hàng | Khách hàng | |
| 2 | Chọn "Hồ sơ cá nhân" trên thanh đầu trang | Khách hàng | |
| 3 | Hiển thị 4 trường thông tin hồ sơ của chính Khách hàng đang đăng nhập | Hệ thống | Từ màn này Khách hàng có thể chọn Chỉnh sửa hoặc Đổi mật khẩu |
| 4 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.4-01 | 1.1.4 Điều kiện thực hiện | Kiểm tra quyền truy cập | 1. Chức năng dành cho Khách hàng đã đăng nhập. Khi chưa đăng nhập, thanh đầu trang không hiện mục "Hồ sơ cá nhân" và nếu truy cập trực tiếp sẽ bị chuyển về màn Đăng nhập.<br>2. Khách hàng chỉ xem được hồ sơ gắn với tài khoản của chính mình, không xem được hồ sơ của Khách hàng khác. |
| AC-1.1.4-02 | 1.1.4 Hiển thị hồ sơ cá nhân | B2–B3: Hiển thị thông tin | 1. Màn hình hiển thị đúng 4 thông tin: Mã khách (định dạng KHxxxx), Họ và tên, Số điện thoại, Địa chỉ.<br>2. Dữ liệu hiển thị đúng với hồ sơ đang lưu (kể cả hồ sơ được gắn sẵn từ đơn tại quầy khi đăng ký tài khoản).<br>3. Khi hồ sơ chưa có Địa chỉ, hệ thống hiển thị để trống và không báo lỗi. |
| AC-1.1.4-03 | 1.1.4 Quy tắc hiển thị & lối điều hướng | B3: Chỉ đọc và nút thao tác | 1. Mã khách và Số điện thoại hiển thị ở chế độ chỉ đọc; dưới Số điện thoại có dòng hướng dẫn "Liên hệ cửa hàng để đổi".<br>2. Khi chọn "Chỉnh sửa", hệ thống chuyển sang chế độ chỉnh sửa ngay trên màn Hồ sơ cá nhân; khi chọn "Đổi mật khẩu", hệ thống mở màn Đổi mật khẩu. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Thông tin hồ sơ** | | | | | |
| 1.1 | Tiêu đề "Hồ sơ cá nhân" | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Mã khách | Label | Định dạng KHxxxx | No | No | Mã định danh Khách hàng do hệ thống tự cấp |
| 1.3 | Họ và tên | Label | No | No | No | Hiển thị họ và tên đang lưu |
| 1.4 | Số điện thoại | Label | No | No | No | Chỉ đọc; Khách hàng không tự đổi được |
| 1.5 | Dòng "Liên hệ cửa hàng để đổi" | Label | No | No | No | Hướng dẫn đổi số điện thoại, đặt ngay dưới Số điện thoại |
| 1.6 | Địa chỉ | Label | No | No | No | Địa chỉ giao hàng mặc định cho đơn Giao hàng |
| 2 | **Điều hướng** | | | | | |
| 2.1 | Nút "Chỉnh sửa" | Button | No | Yes | No | Chuyển sang chế độ chỉnh sửa hồ sơ cá nhân |
| 2.2 | Nút "Đổi mật khẩu" | Button | No | Yes | No | Mở màn Đổi mật khẩu |

---

## 1.1.5. User story: Chỉnh sửa hồ sơ cá nhân

### Ma trận quyền chỉnh sửa hồ sơ Khách hàng

| Vai trò | Hồ sơ đã có tài khoản | Hồ sơ chưa có tài khoản |
| --- | --- | --- |
| **Khách hàng** | Tự sửa Họ và tên, Địa chỉ của chính mình (Mã khách, SĐT chỉ đọc) | Không áp dụng |
| **Chủ cửa hàng** | Sửa Họ và tên, Số điện thoại (sau xác minh ngoài hệ thống), Địa chỉ | Sửa Họ và tên, Số điện thoại, Địa chỉ |
| **Trưởng bộ phận Kinh doanh** | Chỉ sửa Số điện thoại (sau xác minh ngoài hệ thống); Họ và tên, Địa chỉ chỉ đọc | Sửa Họ và tên, Số điện thoại, Địa chỉ |
| **Nhân viên Kinh doanh** | Chỉ xem (ẩn nút "Chỉnh sửa", không sửa được SĐT, Họ và tên hay Địa chỉ) | Sửa Họ và tên, Số điện thoại, Địa chỉ |
| **Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác** | Chỉ xem và tìm kiếm, ẩn nút "Chỉnh sửa" | Chỉ xem và tìm kiếm, ẩn nút "Chỉnh sửa" |

*(Mã khách luôn ở chế độ chỉ đọc với mọi vai trò.)*

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| **A. Khách hàng tự sửa** | | | |
| A1 | Mở màn Hồ sơ cá nhân, chọn "Chỉnh sửa" | Khách hàng | |
| A2 | Hiển thị form chỉnh sửa (Họ và tên, Địa chỉ sửa được; Mã khách, SĐT chỉ đọc) | Hệ thống | |
| A3 | Sửa thông tin, chọn "Lưu" (hoặc "Hủy" để bỏ qua) | Khách hàng | Sang bước C1 |
| **B. Nhân viên của Tiệm sửa** | | | |
| B1 | Tìm hồ sơ Khách hàng, mở màn Chi tiết hồ sơ, chọn "Chỉnh sửa" | Chủ cửa hàng / TBP Kinh doanh / NV Kinh doanh (nếu chưa có TK) | Nút "Chỉnh sửa" hiển thị theo ma trận quyền |
| B2 | Nếu đổi SĐT của hồ sơ đã có tài khoản: xác minh Khách hàng (SĐT và đơn gần nhất) | Chủ cửa hàng / TBP Kinh doanh | Xác minh ngoài hệ thống |
| B3 | Hiển thị form chỉnh sửa, chỉ mở quyền sửa các trường theo ma trận vai trò và trạng thái tài khoản | Hệ thống | Trường ngoài quyền hiển thị chỉ đọc |
| B4 | Sửa thông tin, chọn "Lưu" (hoặc "Hủy") | Nhân viên có quyền | Sang bước C1 |
| **C. Xử lý chung** | | | |
| C1 | Kiểm tra tính hợp lệ (Họ tên, SĐT & trùng SĐT, Địa chỉ):<br>+ Sai: báo lỗi tại trường, không lưu, quay lại bước nhập<br>+ Đúng: sang bước C2 | Hệ thống | Số điện thoại là duy nhất trên toàn hệ thống |
| C2 | Lưu thay đổi, ghi nhật ký thao tác; nếu đổi SĐT hồ sơ có tài khoản thì cập nhật luôn SĐT đăng nhập | Hệ thống | Không ảnh hưởng các đơn thuê đã tạo trước đó |
| C3 | Hiển thị thông báo "Cập nhật hồ sơ thành công." và quay lại chế độ xem với dữ liệu mới | Hệ thống | |
| C4 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.5-01 | 1.1.5 Phân quyền chỉnh sửa | Kiểm tra nút và phạm vi trường | 1. Trên màn Chi tiết hồ sơ nội bộ, nút "Chỉnh sửa" hiển thị với Chủ cửa hàng, Trưởng bộ phận Kinh doanh (mọi hồ sơ), và Nhân viên Kinh doanh (chỉ khi hồ sơ chưa có tài khoản).<br>2. Với hồ sơ đã có tài khoản, Nhân viên Kinh doanh không thấy nút "Chỉnh sửa". Nhân viên Kho, Kế toán, Thu ngân và Trưởng bộ phận khác không thấy nút "Chỉnh sửa" ở mọi hồ sơ.<br>3. Khi mở form chỉnh sửa nội bộ, hệ thống chỉ cho sửa các trường theo ma trận quyền; các trường ngoài quyền hiển thị ở chế độ chỉ đọc.<br>4. Mã khách không sửa được với mọi vai trò. |
| AC-1.1.5-02 | 1.1.5 Khách hàng tự chỉnh sửa | A1–A3, C1–C3 | 1. Form cho sửa Họ và tên, Địa chỉ; Mã khách và Số điện thoại chỉ đọc (dưới SĐT có dòng "Liên hệ cửa hàng để đổi").<br>2. Họ và tên: để trống, ít hơn 2 hoặc nhiều hơn 100 ký tự, hoặc chứa ký tự ngoài chữ cái và khoảng trắng thì báo "Họ tên phải từ 2 đến 100 ký tự." và không lưu.<br>3. Địa chỉ: để trống vẫn hợp lệ; nhiều hơn 255 ký tự thì báo "Địa chỉ tối đa 255 ký tự." và không lưu.<br>4. Khi dữ liệu hợp lệ, hệ thống lưu thay đổi, ghi nhật ký thao tác, hiển thị "Cập nhật hồ sơ thành công." và quay lại chế độ xem với dữ liệu mới.<br>5. Khi chọn "Hủy", hệ thống không lưu thay đổi và quay lại chế độ xem. |
| AC-1.1.5-03 | 1.1.5 Nhân viên Kinh doanh sửa hồ sơ chưa có tài khoản | B1–B4 (NV Kinh doanh) | 1. Khi hồ sơ chưa có tài khoản, Nhân viên Kinh doanh thấy nút "Chỉnh sửa" và sửa được Họ và tên, Số điện thoại, Địa chỉ.<br>2. Số điện thoại: để trống báo "Vui lòng nhập Số điện thoại."; không đủ 10 chữ số hoặc không bắt đầu bằng 0 báo "Số điện thoại không hợp lệ."; trùng SĐT của hồ sơ Khách hàng khác báo "Số điện thoại đã được đăng ký." và không lưu.<br>3. Họ và tên, Địa chỉ áp dụng quy tắc kiểm tra như khi Khách hàng tự sửa.<br>4. Khi hồ sơ đã có tài khoản, Nhân viên Kinh doanh không được sửa (ẩn nút "Chỉnh sửa").<br>5. Khi lưu thành công, hệ thống ghi nhật ký thao tác và hiển thị "Cập nhật hồ sơ thành công.". |
| AC-1.1.5-04 | 1.1.5 Chủ cửa hàng & Trưởng bộ phận Kinh doanh đổi SĐT hồ sơ có tài khoản | B1–B4, C2 (đổi SĐT) | 1. Với hồ sơ đã có tài khoản, chỉ Chủ cửa hàng và Trưởng bộ phận Kinh doanh sửa được Số điện thoại (kèm dòng lưu ý xác minh Khách hàng ngoài hệ thống và SĐT đăng nhập sẽ đổi theo).<br>2. Việc xác minh Khách hàng (SĐT, đơn thuê gần nhất) thực hiện ngoài hệ thống; không yêu cầu OTP.<br>3. SĐT mới phải đủ 10 chữ số bắt đầu bằng 0 và không trùng hồ sơ Khách hàng khác; nếu vi phạm hệ thống báo lỗi tại trường và không lưu.<br>4. Khi lưu thành công, SĐT đăng nhập đổi sang SĐT mới (Khách hàng đăng nhập được bằng SĐT mới, không đăng nhập được bằng SĐT cũ); Mã khách và lịch sử đơn giữ nguyên; hệ thống ghi nhật ký thao tác. |
| AC-1.1.5-05 | 1.1.5 Chủ cửa hàng & Trưởng bộ phận Kinh doanh sửa các trường còn lại | B1–B4 (Chủ & TBP Kinh doanh) | 1. Chủ cửa hàng sửa được Họ và tên, Số điện thoại, Địa chỉ của mọi hồ sơ (có hoặc chưa có tài khoản).<br>2. Trưởng bộ phận Kinh doanh sửa được Họ và tên, Số điện thoại, Địa chỉ của hồ sơ chưa có tài khoản; với hồ sơ đã có tài khoản thì Họ và tên và Địa chỉ hiển thị chỉ đọc, chỉ sửa được Số điện thoại.<br>3. Quy tắc kiểm tra dữ liệu và ghi nhật ký thao tác áp dụng thống nhất cho tất cả các trường được sửa. |
| AC-1.1.5-06 | 1.1.5 Hủy thao tác và không ảnh hưởng đơn cũ | Hủy / Toàn vẹn dữ liệu | 1. Khi chọn "Hủy", hệ thống không lưu thay đổi và quay lại màn trước với dữ liệu cũ.<br>2. Lưu thay đổi hồ sơ không làm thay đổi thông tin trên các đơn thuê đã tạo trước đó. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Form chỉnh sửa hồ sơ** | | | | | |
| 1.1 | Mã khách | Label | Định dạng KHxxxx | No | No | Hệ thống tự cấp, không sửa được |
| 1.2 | Họ và tên | Text | 2–100 ký tự, chỉ chữ cái và khoảng trắng | Theo ma trận quyền | Khi được sửa: Yes | Hiển thị chỉ đọc nếu ngoài phạm vi quyền |
| 1.3 | Số điện thoại | Text | 10 chữ số, bắt đầu bằng 0, duy nhất | Theo ma trận quyền | Khi được sửa: Yes | Kèm dòng lưu ý khi đổi SĐT hồ sơ đã có tài khoản |
| 1.4 | Địa chỉ | Text | Tối đa 255 ký tự | Theo ma trận quyền | No | Địa chỉ giao hàng mặc định cho đơn Giao hàng |
| 2 | **Điều hướng và trạng thái** | | | | | |
| 2.1 | Nút "Lưu" | Button | No | Yes | No | Kiểm tra tính hợp lệ và lưu thay đổi |
| 2.2 | Nút "Hủy" | Button | No | Yes | No | Bỏ thay đổi, quay lại màn trước với dữ liệu cũ |
| 2.3 | Thông báo lỗi tại trường | Label | No | No | No | Hiển thị ngay dưới trường nhập sai |
| 2.4 | Thông báo thành công | Alert/Toast | No | No | No | Hiển thị "Cập nhật hồ sơ thành công." |

---

## 1.1.6. User story: Tìm kiếm hồ sơ Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Đăng nhập cổng nhân viên | Nhân viên của Tiệm | Mọi vai trò nội bộ đều có quyền xem và tìm kiếm |
| 2 | Chọn "Hồ sơ khách hàng" ở thanh menu bên trái | Nhân viên của Tiệm | |
| 3 | Hiển thị danh sách toàn bộ hồ sơ Khách hàng (10 dòng mỗi trang) | Hệ thống | |
| 4 | Nhập từ khóa (Số điện thoại hoặc Mã khách hàng), chọn "Tìm kiếm" | Nhân viên của Tiệm | Không tìm theo Họ tên; không phân biệt hoa thường và dấu |
| 5 | Kiểm tra độ dài từ khóa (tối đa 255 ký tự), truy vấn và hiển thị danh sách kết quả hoặc thông báo không có kết quả | Hệ thống | |
| 6 | Chọn một dòng hồ sơ để xem chi tiết | Nhân viên của Tiệm | |
| 7 | Hiển thị màn Chi tiết hồ sơ Khách hàng ở chế độ chỉ xem kèm các nút thao tác theo phân quyền | Hệ thống | Nút "Chỉnh sửa" và "Cấp mật khẩu tạm" hiển thị theo phân quyền |
| 8 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.6-01 | 1.1.6 Điều kiện thực hiện | Kiểm tra quyền truy cập | 1. Mọi Nhân viên của Tiệm đã đăng nhập (Chủ cửa hàng, Trưởng bộ phận các bộ phận, Nhân viên Kinh doanh, Nhân viên Kho, Kế toán, Thu ngân) đều thấy mục menu "Hồ sơ khách hàng" và truy cập được màn danh sách và chi tiết hồ sơ.<br>2. Tài khoản nhân viên đang bị khóa không truy cập được.<br>3. Khách hàng không có quyền truy cập mục Hồ sơ khách hàng nội bộ. |
| AC-1.1.6-02 | 1.1.6 Hiển thị danh sách hồ sơ | B2–B3: Bảng và phân trang | 1. Màn hình hiển thị ô tìm kiếm (gợi ý nhập "Tìm theo số điện thoại hoặc mã khách hàng"), nút "Tìm kiếm" và bảng danh sách gồm 4 cột: Mã khách, Họ và tên, Số điện thoại, Tài khoản (Đã có / Chưa có).<br>2. Khi số hồ sơ vượt quá một trang, hệ thống phân trang 10 dòng mỗi trang; ẩn thanh phân trang khi chỉ có 1 trang.<br>3. Khi chưa có hồ sơ nào, hiển thị "Không tìm thấy hồ sơ khách phù hợp.". |
| AC-1.1.6-03 | 1.1.6 Tìm kiếm theo SĐT hoặc Mã khách hàng | B4–B5: Quy tắc lọc từ khóa | 1. Hệ thống chỉ tìm theo Số điện thoại hoặc Mã khách hàng (không tìm theo Họ và tên để tránh trùng tên). Ví dụ: nhập "0988" trả các hồ sơ có SĐT chứa "0988"; nhập "kh0001" trả hồ sơ KH0001; nhập tên "Linh" không trả kết quả.<br>2. Tìm kiếm không phân biệt chữ hoa, chữ thường và không phân biệt dấu tiếng Việt.<br>3. Khi từ khóa dài hơn 255 ký tự, hệ thống báo lỗi ngay khi nhập "Từ khóa tối đa 255 ký tự." ngay dưới ô tìm kiếm và không thực hiện tìm kiếm.<br>4. Khi để trống hoặc xóa trắng từ khóa, hệ thống hiển thị lại toàn bộ danh sách hồ sơ (cả hồ sơ đã có và chưa có tài khoản). |
| AC-1.1.6-04 | 1.1.6 Không có kết quả | B5: Trạng thái rỗng | 1. Khi không có hồ sơ nào khớp từ khóa, hiển thị "Không tìm thấy hồ sơ khách phù hợp." thay cho bảng dữ liệu.<br>2. Khi xóa trắng từ khóa, hệ thống tải lại toàn bộ danh sách hồ sơ. |
| AC-1.1.6-05 | 1.1.6 Xem chi tiết hồ sơ Khách hàng | B6–B7: Hiển thị chi tiết | 1. Khi chọn một dòng trong bảng, hệ thống mở màn Chi tiết hồ sơ Khách hàng ở chế độ chỉ xem, hiển thị 5 trường: Mã khách, Tài khoản (Đã có / Chưa có), Họ và tên, Số điện thoại, Địa chỉ.<br>2. Khi hồ sơ chưa có Địa chỉ, hiển thị dấu "—".<br>3. Mọi Nhân viên của Tiệm đều xem được màn Chi tiết hồ sơ này. |
| AC-1.1.6-06 | 1.1.6 Hiển thị nút thao tác theo quyền | B7: Nút điều hướng | 1. Nút "Quay lại" hiển thị với mọi Nhân viên của Tiệm để quay về danh sách Hồ sơ khách hàng.<br>2. Nút "Chỉnh sửa" chỉ hiển thị với Chủ cửa hàng, Trưởng bộ phận Kinh doanh (mọi hồ sơ), và Nhân viên Kinh doanh (chỉ khi hồ sơ chưa có tài khoản); khi chọn sẽ mở chế độ chỉnh sửa.<br>3. Nút "Cấp mật khẩu tạm" chỉ hiển thị với Chủ cửa hàng và Trưởng bộ phận Kinh doanh khi hồ sơ đã có tài khoản; khi chọn sẽ mở hộp thoại cấp mật khẩu tạm.<br>4. Với Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác (và Nhân viên Kinh doanh khi hồ sơ đã có tài khoản), hệ thống chỉ hiển thị nút "Quay lại". |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Tìm kiếm** | | | | | |
| 1.1 | Tiêu đề "Hồ sơ khách hàng" | Label | No | No | No | Tiêu đề chính của màn hình |
| 1.2 | Ô tìm kiếm | Text | Tối đa 255 ký tự (báo lỗi ngay khi nhập vượt quá); không phân biệt hoa thường và dấu tiếng Việt | Yes | No | Gợi ý nhập "Tìm theo số điện thoại hoặc mã khách hàng"; để trống hiển thị toàn bộ |
| 1.3 | Nút "Tìm kiếm" | Button | No | Yes | No | Thực hiện lọc danh sách hồ sơ theo SĐT hoặc Mã khách hàng |
| 2 | **Danh sách kết quả** | | | | | |
| 2.1 | Cột Mã khách | Label | Định dạng KHxxxx | No | No | Mã định danh Khách hàng |
| 2.2 | Cột Họ và tên | Label | No | No | No | Họ và tên Khách hàng |
| 2.3 | Cột Số điện thoại | Label | No | No | No | Số điện thoại Khách hàng |
| 2.4 | Cột Tài khoản | Label | No | No | No | Hiển thị trạng thái "Đã có" hoặc "Chưa có" tài khoản |
| 2.5 | Thông báo không có kết quả | Label | No | No | No | Hiển thị "Không tìm thấy hồ sơ khách phù hợp." |
| 2.6 | Phân trang | Button | No | Yes | No | Số trang, nút "Trước", "Sau" (10 dòng/trang; ẩn khi chỉ có 1 trang) |
| 3 | **Chi tiết hồ sơ** | | | | | |
| 3.1 | Mã khách, Họ và tên, Số điện thoại, Địa chỉ | Label | Theo quy tắc hiển thị hồ sơ | No | No | Thông tin hồ sơ ở chế độ chỉ đọc; Địa chỉ trống hiển thị "—" |
| 3.2 | Tài khoản | Label | No | No | No | Trạng thái "Đã có" hoặc "Chưa có" tài khoản |
| 3.3 | Nút "Quay lại" | Button | No | Yes | No | Quay lại màn Danh sách hồ sơ khách hàng |
| 3.4 | Nút "Chỉnh sửa" | Button | No | Yes | No | Hiển thị với Chủ cửa hàng, TBP Kinh doanh (mọi hồ sơ) và NV Kinh doanh (chỉ hồ sơ chưa có tài khoản) |
| 3.5 | Nút "Cấp mật khẩu tạm" | Button | No | Yes | No | Chỉ hiển thị với Chủ cửa hàng, TBP Kinh doanh khi hồ sơ đã có tài khoản |

---

## 1.1.7. User story: Cấp mật khẩu tạm cho tài khoản Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Liên hệ cửa hàng, báo quên mật khẩu | Khách hàng | Ngoài hệ thống |
| 2 | Xác minh Khách hàng bằng Số điện thoại và đơn thuê gần nhất | Chủ cửa hàng / TBP Kinh doanh | Ngoài hệ thống |
| 3 | Tìm hồ sơ Khách hàng, mở Chi tiết hồ sơ, chọn "Cấp mật khẩu tạm" | Chủ cửa hàng / TBP Kinh doanh | Chỉ hiện khi hồ sơ đã có tài khoản |
| 4 | Hiển thị hộp thoại xác nhận cấp mật khẩu tạm | Hệ thống | |
| 5 | Chọn xác nhận:<br>+ Hủy: đóng hộp thoại, không thay đổi mật khẩu<br>+ Đồng ý: sang bước 6 | Chủ cửa hàng / TBP Kinh doanh | |
| 6 | Sinh mật khẩu tạm (DD- kèm 8 ký tự dễ đọc), vô hiệu mật khẩu cũ, đặt yêu cầu bắt buộc đổi mật khẩu, ghi nhật ký (không lưu mật khẩu), hiển thị hộp thoại kết quả một lần kèm nút Sao chép | Hệ thống | |
| 7 | Đọc hoặc gửi trực tiếp mật khẩu tạm cho Khách hàng | Chủ cửa hàng / TBP Kinh doanh | Ngoài hệ thống; không gửi SMS, Zalo, email |
| 8 | Đăng nhập bằng mật khẩu tạm và đổi sang mật khẩu cá nhân mới | Khách hàng | |
| 9 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-1.1.7-01 | 1.1.7 Phân quyền & điều kiện | Kiểm tra quyền và trạng thái tài khoản | 1. Chỉ Chủ cửa hàng và Trưởng bộ phận Kinh doanh có quyền cấp mật khẩu tạm cho tài khoản Khách hàng.<br>2. Các vai trò khác (Nhân viên Kinh doanh, Nhân viên Kho, Kế toán, Thu ngân, Trưởng bộ phận khác) không thấy nút "Cấp mật khẩu tạm" và không thể thao tác.<br>3. Khi hồ sơ Khách hàng chưa có tài khoản, hệ thống không hiển thị nút "Cấp mật khẩu tạm" (nếu thao tác trái quy định báo "Hồ sơ khách hàng chưa có tài khoản đăng nhập nên không thể cấp mật khẩu tạm."). |
| AC-1.1.7-02 | 1.1.7 Xác nhận trước khi cấp | B3–B5: Hộp thoại xác nhận | 1. Khi chọn "Cấp mật khẩu tạm", hệ thống mở hộp thoại tiêu đề "Xác nhận cấp mật khẩu tạm", nội dung "Bạn có chắc chắn muốn cấp mật khẩu tạm cho khách hàng [Mã khách – Họ và tên]?" kèm 2 nút "Hủy", "Đồng ý".<br>2. Khi chọn "Hủy", hệ thống đóng hộp thoại, không sinh mật khẩu tạm và giữ nguyên mật khẩu hiện tại của Khách hàng.<br>3. Việc xác minh SĐT và đơn thuê gần nhất thực hiện ngoài hệ thống; hệ thống không chặn thao tác xác nhận. |
| AC-1.1.7-03 | 1.1.7 Sinh và hiển thị mật khẩu tạm | B6: Sinh mã và hiển thị 1 lần | 1. Khi chọn "Đồng ý", hệ thống sinh mật khẩu tạm ngẫu nhiên theo định dạng DD- kèm 8 ký tự dễ đọc (chữ hoa từ A đến Z bỏ I, O và chữ số từ 2 đến 9, có ít nhất 1 chữ và 1 số).<br>2. Hệ thống hiển thị hộp thoại kết quả (tiêu đề "Mật khẩu tạm của khách hàng") gồm: thông tin [Mã khách – Họ và tên], ô mật khẩu tạm chỉ đọc kèm nút "Sao chép", khung cảnh báo "Mật khẩu chỉ hiển thị một lần. Khách hàng bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo.", nút "Đóng" và thông báo "Đã cấp mật khẩu tạm cho tài khoản khách hàng.".<br>3. Mật khẩu tạm chỉ hiển thị một lần duy nhất; sau khi bấm "Đóng" hoặc mở lại hồ sơ không thể xem lại.<br>4. Hệ thống không gửi mật khẩu tạm qua SMS, Zalo hay email ở giai đoạn 1. |
| AC-1.1.7-04 | 1.1.7 Hiệu lực và nhật ký | B6–B8: Vô hiệu mật khẩu cũ & ghi nhật ký | 1. Ngay khi cấp thành công, mật khẩu cũ của Khách hàng không còn đăng nhập được.<br>2. Khách hàng đăng nhập được bằng SĐT và mật khẩu tạm và bị bắt buộc đổi mật khẩu ngay ở lần đăng nhập đó.<br>3. Nếu cấp lại lần nữa trước khi Khách hàng đổi, mật khẩu tạm mới thay thế mật khẩu tạm trước đó (mật khẩu tạm cũ hết hiệu lực ngay).<br>4. Mật khẩu tạm có hiệu lực cho tới khi Khách hàng đổi mật khẩu thành công hoặc được cấp lại mật khẩu tạm mới.<br>5. Hệ thống ghi nhật ký thao tác "Cấp mật khẩu tạm cho tài khoản khách hàng" và tuyệt đối không lưu mật khẩu tạm trong nhật ký. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Hộp thoại xác nhận** | | | | | |
| 1.1 | Tiêu đề và nội dung xác nhận | Label | No | No | No | "Bạn có chắc chắn muốn cấp mật khẩu tạm cho khách hàng [Mã khách – Họ và tên]?" |
| 1.2 | Nút "Hủy" | Button | No | Yes | No | Đóng hộp thoại, không cấp mật khẩu tạm |
| 1.3 | Nút "Đồng ý" | Button | No | Yes | No | Kích hoạt sinh mật khẩu tạm cho tài khoản |
| 2 | **Hộp thoại kết quả** | | | | | |
| 2.1 | Thông tin Khách hàng | Label | No | No | No | Hiển thị Mã khách và Họ và tên của Khách hàng vừa được cấp |
| 2.2 | Mật khẩu tạm | Text (chỉ đọc) | Định dạng DD- kèm 8 ký tự dễ đọc (gồm chữ và số) | No | Hệ thống | Mật khẩu để người cấp đọc hoặc gửi trực tiếp cho Khách hàng |
| 2.3 | Nút "Sao chép" | Button | No | Yes | No | Sao chép nhanh mật khẩu tạm để gửi cho Khách hàng |
| 2.4 | Dòng lưu ý | Alert/Toast | No | No | No | "Mật khẩu chỉ hiển thị một lần. Khách hàng bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo." |
| 2.5 | Nút "Đóng" | Button | No | Yes | No | Đóng hộp thoại kết quả |

---

# EPIC 7.1: QUẢN LÝ THÔNG BÁO

> **Nguyên tắc chung:** Hệ thống chỉ gửi thông báo trong ứng dụng, không gửi SMS, Zalo hay email ở giai đoạn 1. Khi sự kiện hoặc tác vụ định kỳ chạy lặp, hệ thống không tạo thông báo trùng cho cùng một người nhận.

## 7.1.1. User story: Gửi thông báo cho Khách hàng

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Xảy ra 1 trong 4 sự kiện: đơn chuyển sang Đã đặt; cọc hết hạn đơn tự hủy; Tiệm duyệt hủy đơn; đến mốc nhắc nhận trang phục | Hệ thống | TB-K1 đến TB-K4 |
| 2 | Kiểm tra Khách hàng của đơn có tài khoản không:<br>+ Không có: kết thúc (Tiệm báo ngoài hệ thống)<br>+ Có: sang bước 3 | Hệ thống | |
| 3 | Tạo thông báo tương ứng ở trạng thái "Chưa đọc", gắn liên kết mở thẳng màn Chi tiết đơn thuê của đơn đó | Hệ thống | Không tạo thông báo trùng khi sự kiện chạy lặp |
| 4 | Hiển thị số thông báo chưa đọc trên thanh đầu trang của Khách hàng | Hệ thống | Ẩn số khi bằng 0 |
| 5 | Mở danh sách Thông báo, chọn một thông báo | Khách hàng | |
| 6 | Đánh dấu "Đã đọc" (giảm số chưa đọc đi 1) và mở thẳng màn Chi tiết đơn thuê tương ứng | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-7.1.1-01 | 7.1.1 Điều kiện và đối tượng nhận | Kiểm tra người nhận & chống trùng | 1. Khi một trong 4 sự kiện TB-K1 đến TB-K4 xảy ra với đơn của Khách hàng có tài khoản, hệ thống tự tạo thông báo trong ứng dụng cho đúng tài khoản đó, không cần nhân viên thao tác.<br>2. Khi Khách hàng của đơn chưa có tài khoản, hệ thống không tạo thông báo (Tiệm thông báo ngoài hệ thống).<br>3. Hệ thống không gửi thông báo qua SMS, Zalo hay email ở giai đoạn 1.<br>4. Mỗi sự kiện chỉ tạo đúng một thông báo cho mỗi người nhận; khi tác vụ chạy lặp không tạo thông báo trùng. |
| AC-7.1.1-02 | 7.1.1 TB-K1: Đơn được xác nhận (Đã đặt) | Khi đơn chuyển sang Đã đặt | 1. Khi đơn chuyển sang Đã đặt (sau đối soát Khớp với đơn trực tuyến, hoặc sau ghi nhận đủ cọc giữ lịch với đơn đặt trước tại quầy), hệ thống tạo TB-K1 cho Khách hàng có tài khoản của đơn.<br>2. Nội dung gồm: Mã đơn (DTxxxxxx), lịch nhận (dd/mm/yyyy hh:mm), số tiền còn phải thanh toán (định dạng 1.250.000 đ).<br>3. Khi Khách hàng chọn TB-K1, hệ thống mở thẳng màn Chi tiết đơn thuê của đúng đơn đó.<br>4. Với đơn tại quầy của Khách hàng chưa có tài khoản, hệ thống không tạo TB-K1. |
| AC-7.1.1-03 | 7.1.1 TB-K2: Cọc hết hạn, đơn tự hủy | Khi đơn quá 3 giờ chưa tải bill | 1. Khi đơn Chờ cọc tự hủy do quá 3 giờ chưa tải bill, hệ thống tạo TB-K2 cho Khách hàng có tài khoản.<br>2. Nội dung nêu Mã đơn đã bị hủy do quá 3 giờ chưa tải bill và gợi ý Khách hàng có thể tạo đơn mới nếu còn nhu cầu.<br>3. Khi Khách hàng chọn TB-K2, hệ thống mở thẳng màn Chi tiết đơn thuê của đúng đơn đó, hiển thị trạng thái Đã hủy, lý do và thời điểm hủy. |
| AC-7.1.1-04 | 7.1.1 TB-K3: Tiệm hủy đơn | Khi Tiệm duyệt yêu cầu hủy đơn | 1. Khi người có thẩm quyền duyệt yêu cầu hủy đơn và đơn chuyển sang Đã hủy, hệ thống tạo TB-K3 cho Khách hàng có tài khoản.<br>2. Nội dung gồm: Mã đơn, thông báo đơn đã hủy kèm lý do đề xuất hủy (không hiển thị lý do duyệt nội bộ).<br>3. Khi yêu cầu hủy bị từ chối hoặc khi Khách hàng tự hủy đơn Chờ cọc, hệ thống không tạo thông báo.<br>4. Khi Khách hàng chọn TB-K3, hệ thống mở thẳng màn Chi tiết đơn thuê của đúng đơn đó. |
| AC-7.1.1-05 | 7.1.1 TB-K4: Nhắc nhận trang phục trước 1 ngày | Tác vụ định kỳ đến mốc nhắc | 1. Khi đơn ở trạng thái Đã đặt và còn ≤ 24 giờ tới Thời điểm nhận (và đơn được tạo/xác nhận khi còn ≥ 24 giờ tới Thời điểm nhận), hệ thống tạo TB-K4 cho Khách hàng có tài khoản.<br>2. Nội dung gồm: Mã đơn, giờ nhận (dd/mm/yyyy hh:mm), nơi nhận ("Tại tiệm" nếu nhận tại tiệm, hoặc Địa chỉ giao hàng nếu Giao hàng).<br>3. Khi đơn đã hủy trước mốc nhắc thì không tạo TB-K4; nếu đơn được tạo/xác nhận khi còn dưới 24 giờ tới giờ nhận thì chỉ tạo TB-K1, không tạo TB-K4.<br>4. Khi Khách hàng chọn TB-K4, hệ thống mở thẳng màn Chi tiết đơn thuê của đúng đơn đó.<br>5. Không gửi thông báo nhắc trả trang phục cho Khách hàng ở giai đoạn 1. |
| AC-7.1.1-06 | 7.1.1 Xem danh sách thông báo | Hiển thị danh sách & số chưa đọc | 1. Khi Khách hàng đã đăng nhập, thanh đầu trang hiển thị mục "Thông báo" kèm số chưa đọc; ẩn số khi bằng 0.<br>2. Chọn "Thông báo" mở danh sách thông báo của riêng Khách hàng đó, mới nhất ở trên cùng.<br>3. Mỗi dòng gồm: tên sự kiện ("Đơn được xác nhận", "Cọc hết hạn, đơn tự hủy", "Tiệm hủy đơn", "Nhắc nhận trang phục"), nhãn "Chưa đọc" / "Đã đọc", nội dung chính, thời điểm tạo (dd/mm/yyyy hh:mm).<br>4. Khi chưa có thông báo nào, hiển thị "Chưa có thông báo.".<br>5. Khách hàng chưa đăng nhập không truy cập được màn Thông báo (chuyển về màn Đăng nhập). |
| AC-7.1.1-07 | 7.1.1 Mở thông báo & đánh dấu đã đọc | B5–B6: Điều hướng và cập nhật trạng thái | 1. Khi Khách hàng chọn bất kỳ thông báo nào (TB-K1 đến TB-K4), hệ thống mở thẳng màn Chi tiết đơn thuê của đúng đơn liên quan.<br>2. Nếu thông báo đang ở trạng thái Chưa đọc, hệ thống chuyển sang Đã đọc và giảm số chưa đọc trên thanh đầu trang đi 1.<br>3. Khi quay lại danh sách, thông báo vẫn nằm trong danh sách ở trạng thái Đã đọc. |
| AC-7.1.1-08 | 7.1.1 Trường hợp không gửi | Rà soát phạm vi | 1. Hệ thống không tạo thông báo cho Khách hàng khi: đơn mới tạo ở Chờ cọc; bill sai hoặc đối soát Không khớp; Khách hàng tự hủy đơn Chờ cọc; yêu cầu hủy bị từ chối.<br>2. Không có loại thông báo Khách hàng nào ngoài 4 loại TB-K1 đến TB-K4 ở giai đoạn 1. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Thanh đầu trang (bản Đã đăng nhập)** | | | | | |
| 1.1 | Biểu tượng "Thông báo" kèm số chưa đọc | Icon Button | Số chưa đọc ≥ 0; ẩn khi bằng 0 | Yes | No | Lối vào danh sách thông báo của Khách hàng |
| 2 | **Danh sách thông báo của Khách hàng** | | | | | |
| 2.1 | Tiêu đề "Thông báo" | Label | No | No | No | Tiêu đề chính của màn hình |
| 2.2 | Dòng thông báo | List item | Theo TB-K1 đến TB-K4 | Yes | No | Gồm tên sự kiện, nội dung chính, thời điểm (dd/mm/yyyy hh:mm); bấm vào để mở thẳng Chi tiết đơn thuê |
| 2.3 | Dấu Chưa đọc / Đã đọc | Label | No | No | No | Phân biệt thông báo đã xem hay chưa xem |
| 2.4 | Thông báo rỗng | Label | No | No | No | Hiển thị "Chưa có thông báo." khi chưa có thông báo nào |
| 3 | **Nội dung theo mã thông báo** | | | | | |
| 3.1 | TB-K1 | Nội dung | Mã đơn DTxxxxxx; số tiền định dạng 1.250.000 đ | No | No | Mã đơn, lịch nhận, số tiền còn phải thanh toán; mở thẳng màn Chi tiết đơn thuê |
| 3.2 | TB-K2 | Nội dung | Quá 3 giờ chưa tải bill | No | No | Mã đơn đã hủy do hết hạn giữ chỗ, gợi ý tạo đơn mới; mở thẳng màn Chi tiết đơn thuê |
| 3.3 | TB-K3 | Nội dung | Lý do hủy tối đa 500 ký tự | No | No | Mã đơn đã hủy kèm lý do; mở thẳng màn Chi tiết đơn thuê |
| 3.4 | TB-K4 | Nội dung | Giờ nhận (dd/mm/yyyy hh:mm), nơi nhận | No | No | Mã đơn, giờ nhận, nơi nhận (Tại tiệm hoặc Địa chỉ giao); mở thẳng màn Chi tiết đơn thuê |

---

## 7.1.2. User story: Gửi thông báo nội bộ

### a) BPMN — Mô tả quy trình

| Bước | Mô tả | Người thực hiện | Ghi chú |
| --- | --- | --- | --- |
| 1 | Xảy ra 1 trong 3 sự kiện: Khách hàng tải bill chờ đối soát; có yêu cầu hủy chờ duyệt; đến giờ tổng hợp hằng ngày cho Kho | Hệ thống | TB-N1 đến TB-N3 |
| 2 | Xác định đúng vai trò nhận (TB-N1: Kế toán; TB-N2: Chủ cửa hàng và Trưởng bộ phận Kinh doanh; TB-N3: Nhân viên Kho và Trưởng bộ phận Kho) | Hệ thống | |
| 3 | Tạo thông báo ở trạng thái "Chưa đọc", gắn liên kết tới màn đích tương ứng | Hệ thống | Không tạo thông báo trùng cho cùng một nhóm vai trò |
| 4 | Hiển thị biểu tượng chuông "Thông báo nội bộ" kèm số chưa đọc trên thanh trên (Header) nội bộ | Hệ thống | Ẩn số khi bằng 0 |
| 5 | Mở danh sách Thông báo nội bộ, chọn một thông báo (hoặc nút liên kết trên TB-N3) | Nhân viên của Tiệm | |
| 6 | Đánh dấu "Đã đọc" (giảm số chưa đọc đi 1) và mở đúng màn đích tương ứng | Hệ thống | |
| 7 | Kết thúc quy trình | | |

### b) Acceptance Criteria

| ID | Feature | Description | Acceptance Criteria |
| --- | --- | --- | --- |
| AC-7.1.2-01 | 7.1.2 Điều kiện và đối tượng nhận | Kiểm tra người nhận & phạm vi | 1. Khi một sự kiện thuộc TB-N1 đến TB-N3 xảy ra, hệ thống tự tạo thông báo trong tài khoản của đúng vai trò nhận, không cần người dùng thao tác.<br>2. Nhân viên của Tiệm chỉ thấy thông báo gửi cho vai trò mình; không thấy thông báo của vai trò khác.<br>3. Chỉ gửi trong ứng dụng; không gửi SMS, Zalo hay email ở giai đoạn 1.<br>4. Mỗi sự kiện chỉ tạo tối đa một thông báo cho mỗi nhóm vai trò nhận. |
| AC-7.1.2-02 | 7.1.2 TB-N1: Có bill chờ đối soát | Khi Khách hàng tải bill | 1. Khi Khách hàng tải bill chuyển khoản và đơn chuyển sang Chờ xác nhận, hệ thống tạo TB-N1 cho vai trò Kế toán (không gửi thông báo tải bill cho Nhân viên Kinh doanh).<br>2. Nội dung gồm: Mã đơn (DTxxxxxx), số tiền cọc giữ lịch (định dạng 1.250.000 đ).<br>3. Khi Kế toán chọn TB-N1, hệ thống mở màn hình Đối soát giao dịch (mặc định lọc sẵn trạng thái "Chưa đối soát").<br>4. Không tạo TB-N1 cho đơn tại quầy.<br>5. Khi đối soát có kết quả Không khớp, hệ thống không tạo thông báo cho Nhân viên Kinh doanh hay Khách hàng (trao đổi ngoài hệ thống). |
| AC-7.1.2-03 | 7.1.2 TB-N2: Có yêu cầu hủy chờ duyệt | Khi có đề xuất hủy đơn | 1. Khi có đề xuất hủy đơn mới ở trạng thái chờ duyệt, hệ thống tạo TB-N2 cho cả Trưởng bộ phận Kinh doanh và Chủ cửa hàng.<br>2. Nếu chính Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh là người tạo đề xuất hủy thì hệ thống không tạo TB-N2 cho chính người đó.<br>3. Nội dung gồm: Mã đơn, lý do đề xuất hủy.<br>4. Khi người nhận chọn TB-N2, hệ thống mở màn Đơn thuê tại tab "Chờ duyệt hủy" và mở thẳng đúng yêu cầu hủy đó.<br>5. Khi một người đã duyệt hoặc từ chối, người còn lại mở yêu cầu sẽ thấy trạng thái đã xử lý và không thể duyệt lại. |
| AC-7.1.2-04 | 7.1.2 TB-N3: Tổng hợp hằng ngày cho Kho | Tác vụ tổng hợp hằng ngày | 1. Hằng ngày vào mốc 08:30, hệ thống tạo một TB-N3 cho Nhân viên Kho và Trưởng bộ phận Kho.<br>2. Nội dung gồm 2 số liệu: số đơn Đang thuê đến hạn trả trong ngày hôm nay và số đơn Đã đặt có lịch nhận vào ngày mai.<br>3. Trên dòng TB-N3 hiển thị các nút liên kết trực tiếp cho số liệu lớn hơn 0: chọn "[X] đơn đến hạn trả hôm nay" sẽ mở Danh sách đơn thuê lọc sẵn Ngày trả = hôm nay; chọn "[Y] đơn đến lấy ngày mai" sẽ mở Danh sách đơn thuê lọc sẵn Ngày nhận = ngày mai.<br>4. Khi cả hai số đều bằng 0, hệ thống không tạo TB-N3. |
| AC-7.1.2-05 | 7.1.2 Xem danh sách thông báo nội bộ | Hiển thị danh sách & đánh dấu đã đọc | 1. Thanh trên (Header) nội bộ có biểu tượng chuông "Thông báo nội bộ" kèm số chưa đọc; ẩn số khi bằng 0.<br>2. Chọn biểu tượng chuông mở danh sách thông báo của riêng vai trò đang đăng nhập, mới nhất ở trên cùng; mỗi dòng gồm tên sự kiện, nhãn "Chưa đọc" / "Đã đọc", nội dung chính, thời điểm tạo (dd/mm/yyyy hh:mm).<br>3. Khi chưa có thông báo (bao gồm các vai trò không thuộc TB-N1 đến TB-N3 như Nhân viên Kinh doanh, Thu ngân, Trưởng bộ phận Chăm sóc trang phục), hiển thị "Chưa có thông báo.".<br>4. Khi chọn một thông báo chưa đọc (hoặc bấm nút liên kết trên TB-N3), hệ thống chuyển thông báo sang Đã đọc, giảm số chưa đọc đi 1 (vẫn giữ thông báo trong danh sách) và mở đúng màn đích tương ứng. |
| AC-7.1.2-06 | 7.1.2 Trường hợp không gửi | Rà soát phạm vi | 1. Hệ thống không tạo thông báo nội bộ khi: đơn mới tạo ở Chờ cọc; đối soát Không khớp; đơn bị hủy do Khách hàng tự hủy.<br>2. Không có loại thông báo nội bộ nào ngoài 3 loại TB-N1 đến TB-N3 ở giai đoạn 1. |

### c) Wireframe và Mô tả thiết kế

| ID | Component | Type | Validation | Editable | Required | Description |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | **Thanh trên (Header) nội bộ** | | | | | |
| 1.1 | Biểu tượng chuông "Thông báo nội bộ" kèm số chưa đọc | Icon Button | Số chưa đọc ≥ 0; ẩn khi bằng 0 | Yes | No | Đặt trên Header (góc phải, cạnh tên nhân viên); lối vào danh sách thông báo nội bộ |
| 2 | **Danh sách thông báo nội bộ** | | | | | |
| 2.1 | Tiêu đề "Thông báo" | Label | No | No | No | Tiêu đề chính của màn hình |
| 2.2 | Dòng thông báo | List item | Theo TB-N1 đến TB-N3 | Yes | No | Gồm tên sự kiện, nội dung chính, thời điểm (dd/mm/yyyy hh:mm); bấm vào để mở màn đích tương ứng |
| 2.3 | Dấu Chưa đọc / Đã đọc | Label | No | No | No | Phân biệt thông báo đã xem hay chưa xem |
| 2.4 | Thông báo rỗng | Label | No | No | No | Hiển thị "Chưa có thông báo." khi chưa có thông báo nào |
| 3 | **Nội dung theo mã thông báo** | | | | | |
| 3.1 | TB-N1 (Kế toán) | Nội dung | Mã đơn DTxxxxxx; số tiền định dạng 1.250.000 đ | No | No | Mã đơn, số tiền cọc giữ lịch; bấm vào mở màn Đối soát giao dịch (mặc định lọc trạng thái Chưa đối soát) |
| 3.2 | TB-N2 (Trưởng bộ phận Kinh doanh, Chủ cửa hàng) | Nội dung | Lý do đề xuất tối đa 500 ký tự | No | No | Mã đơn, lý do đề xuất hủy; bấm vào mở tab "Chờ duyệt hủy" tại màn Đơn thuê và mở đúng yêu cầu đó |
| 3.3 | TB-N3 (Nhân viên Kho, Trưởng bộ phận Kho) | Nội dung | Hai số nguyên ≥ 0 | No | No | Số đơn đến hạn trả hôm nay, số đơn đến lấy ngày mai kèm 2 nút liên kết mở Danh sách đơn thuê lọc sẵn Ngày trả hôm nay / Ngày nhận ngày mai |
