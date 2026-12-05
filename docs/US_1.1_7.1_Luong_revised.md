# User Stories GĐ1 — Phần 1.1 & 7.1 (Lương — Bản đã rà soát)

> **Quy ước chung áp dụng cho Theme 1 (Tài khoản):**
> - **Quy tắc mật khẩu chung:** Áp dụng thống nhất cho tài khoản Khách hàng và Nhân viên của Tiệm (độ dài tối thiểu, yêu cầu kết hợp ký tự, mật khẩu mới phải khác mật khẩu hiện tại, xác nhận mật khẩu phải khớp; chi tiết quy định tại AC).
> - **Quy tắc mật khẩu tạm chung:** Do hệ thống sinh ngẫu nhiên theo định dạng chuẩn của Tiệm (chi tiết định dạng quy định tại AC), không giới hạn thời hạn sử dụng, chỉ hiển thị một lần kèm thao tác sao chép; mật khẩu cũ hết hiệu lực ngay khi cấp mới và bắt buộc đổi ở lần đăng nhập kế tiếp.

---

# THEME 1: QUẢN LÝ TÀI KHOẢN

## 1.1. Epic 1: Quản lý hồ sơ và tài khoản Khách hàng

### 1.1.1. User stories 1: Đăng ký tài khoản Khách hàng

- Là Khách hàng, tôi muốn đăng ký tài khoản bằng Họ tên, Số điện thoại, Mật khẩu (Địa chỉ không bắt buộc) trước khi tạo đơn thuê trực tuyến đầu tiên, để đặt thuê và theo dõi đơn của mình trên hệ thống.
- Là Khách hàng, tôi muốn hệ thống kiểm tra định dạng Số điện thoại và kiểm tra Mật khẩu theo quy tắc mật khẩu chung, báo lỗi ngay và không cho đăng ký khi thông tin chưa hợp lệ, để tài khoản luôn đúng định dạng và tránh nhập sai mật khẩu.
- Là Khách hàng, tôi muốn khi nhập Số điện thoại đã có tài khoản thì bị chặn lại kèm thông báo, để mỗi số điện thoại chỉ gắn với một tài khoản.
- Là Khách hàng, tôi muốn khi Số điện thoại trùng với một hồ sơ Khách hàng chưa có tài khoản (do Nhân viên của Tiệm tạo tại quầy) thì tài khoản mới tự gắn vào hồ sơ đó mà không tạo hồ sơ mới, để lịch sử các đơn thuê tại quầy trước đây hiển thị đúng trong tài khoản của tôi.
- Là Khách hàng, tôi muốn khi Số điện thoại chưa có hồ sơ nào thì hệ thống tự tạo hồ sơ Khách hàng mới và cấp Mã khách hàng, để đơn thuê trực tuyến của tôi luôn gắn với một hồ sơ mà Nhân viên của Tiệm tra cứu được.

### 1.1.2. User stories 2: Đăng nhập tài khoản Khách hàng

- Là Khách hàng, tôi muốn đăng nhập bằng Số điện thoại và Mật khẩu đã đăng ký, để đặt thuê và theo dõi đơn của mình.
- Là Khách hàng, tôi muốn khi nhập sai thông tin đăng nhập thì chỉ nhận thông báo lỗi chung, không cho biết sai Số điện thoại hay sai Mật khẩu, để người khác không dò được số nào đã có tài khoản.
- Là Khách hàng, tôi muốn tài khoản không bị khóa dù nhập sai nhiều lần, để không bị gián đoạn việc đặt thuê chỉ vì gõ nhầm.
- Là Khách hàng, tôi muốn khi đăng nhập bằng mật khẩu tạm thì bị chuyển sang đổi mật khẩu ngay trước khi sử dụng hệ thống, để mật khẩu tạm không bị dùng lâu dài.
- Là Khách hàng, tôi muốn thấy hướng dẫn liên hệ cửa hàng để được cấp mật khẩu tạm ngay tại màn hình đăng nhập, để lấy lại được tài khoản khi quên mật khẩu do hệ thống chưa có OTP.

### 1.1.3. User stories 3: Đổi mật khẩu tài khoản Khách hàng

- Là Khách hàng đã đăng nhập, tôi muốn đổi mật khẩu bằng cách nhập Mật khẩu cũ, Mật khẩu mới và Xác nhận mật khẩu, để tự bảo vệ tài khoản khi cần.
- Là Khách hàng, tôi muốn khi nhập sai Mật khẩu cũ thì bị chặn lại và được báo lỗi, để chỉ chủ tài khoản mới đổi được mật khẩu.
- Là Khách hàng, tôi muốn Mật khẩu mới và Xác nhận mật khẩu được kiểm tra theo quy tắc mật khẩu chung, báo lỗi và không lưu khi chưa đạt yêu cầu, để mật khẩu mới luôn hợp lệ và thật sự được thay đổi.

### 1.1.4. User stories 4: Xem hồ sơ cá nhân

- Là Khách hàng, tôi muốn xem Mã khách hàng, Họ tên, Số điện thoại và Địa chỉ trong hồ sơ của mình, để kiểm tra thông tin trước khi đặt thuê, nhất là Địa chỉ dùng để điền sẵn khi giao hàng.
- Là Khách hàng, tôi muốn Số điện thoại chỉ ở chế độ xem kèm hướng dẫn liên hệ cửa hàng khi cần đổi, để biết cách xử lý nếu tôi thay đổi số điện thoại.

### 1.1.5. User stories 5: Chỉnh sửa hồ sơ cá nhân

- Là Khách hàng, tôi muốn tự sửa Họ tên và Địa chỉ trong hồ sơ của mình, nếu nhập sai quy tắc thì được báo lỗi ngay và không lưu, để thông tin liên hệ và giao nhận luôn đúng.
- Là Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh, tôi muốn đổi Số điện thoại của tài khoản Khách hàng sau khi đã xác minh với Khách hàng, để Khách hàng đổi số vẫn giữ được tài khoản và lịch sử đơn mà người khác không tự đổi được.
- Là Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh, tôi muốn khi nhập Số điện thoại mới trùng với một hồ sơ Khách hàng khác thì bị chặn lại, để mỗi Số điện thoại là duy nhất trong toàn bộ hệ thống hồ sơ Khách hàng.
- Là Nhân viên Kinh doanh, tôi muốn sửa Họ tên, Số điện thoại và Địa chỉ của hồ sơ Khách hàng chưa có tài khoản, còn hồ sơ đã có tài khoản thì không sửa được Số điện thoại, để kịp thời chỉnh sai sót khi lập đơn tại quầy.

### 1.1.6. User stories 6: Tìm kiếm hồ sơ Khách hàng

- Là Nhân viên của Tiệm, tôi muốn tìm hồ sơ Khách hàng theo Số điện thoại hoặc Mã khách hàng, để tra cứu nhanh khi Khách hàng đến quầy hoặc liên hệ.
- Là Nhân viên của Tiệm, tôi muốn việc tìm kiếm không phân biệt chữ hoa, chữ thường, dấu tiếng Việt và hiển thị toàn bộ danh sách hồ sơ khi không nhập từ khóa, để tìm được ngay cả khi nhập không dấu.
- Là Nhân viên của Tiệm, tôi muốn khi tìm không có kết quả thì nhận thông báo rõ ràng, để biết Khách hàng chưa có hồ sơ chứ không phải do hệ thống lỗi.
- Là Nhân viên của Tiệm, tôi muốn xem chi tiết hồ sơ Khách hàng gồm Mã khách hàng, Họ tên, Số điện thoại, Địa chỉ và tình trạng đã có tài khoản hay chưa ở chế độ chỉ xem, để nắm đầy đủ thông tin khi làm việc với Khách hàng.
- Là Nhân viên của Tiệm, tôi muốn từ màn hình chi tiết hồ sơ chỉ có thể chuyển sang thao tác chỉnh sửa hồ sơ hoặc cấp mật khẩu tạm khi có phân quyền tương ứng, để thao tác đúng phạm vi nhiệm vụ.

### 1.1.7. User stories 7: Cấp mật khẩu tạm cho tài khoản Khách hàng

- Là Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh, tôi muốn cấp mật khẩu tạm cho tài khoản Khách hàng quên mật khẩu sau khi đã xác minh Số điện thoại và đơn thuê gần nhất của Khách hàng, để Khách hàng lấy lại tài khoản khi hệ thống chưa có OTP.
- Là Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh, tôi muốn hệ thống tự sinh mật khẩu tạm theo quy tắc mật khẩu tạm chung, để gửi trực tiếp cho Khách hàng an toàn mà không phải tự nghĩ và không làm mất mật khẩu.
- Là Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh, tôi muốn thao tác cấp mật khẩu tạm chỉ khả dụng với hồ sơ Khách hàng đã có tài khoản, để không cấp nhầm cho hồ sơ chưa có tài khoản đăng nhập.

---

# THEME 7: QUẢN LÝ LIÊN LẠC

## 7.1. Epic 1: Quản lý thông báo

### 7.1.1. User stories 1: Gửi thông báo cho Khách hàng

- Là Khách hàng có tài khoản, tôi muốn nhận thông báo trong ứng dụng khi đơn thuê của tôi chuyển sang trạng thái Đã đặt, kèm Mã đơn, lịch nhận và số tiền còn phải thanh toán (áp dụng cả với đơn tạo tại quầy nếu tôi có tài khoản), để biết đơn đã được giữ lịch và chuẩn bị đến nhận.
- Là Khách hàng có tài khoản, tôi muốn nhận thông báo khi đơn tự hủy do quá thời hạn giữ chỗ mà chưa tải bill chuyển khoản, để biết đơn đã hủy và tạo đơn mới nếu còn nhu cầu.
- Là Khách hàng có tài khoản, tôi muốn nhận thông báo kèm lý do khi Tiệm hủy đơn của tôi, để hiểu vì sao đơn bị hủy mà không phải gọi hỏi.
- Là Khách hàng có tài khoản, tôi muốn nhận thông báo nhắc lịch trước ngày nhận trang phục theo quy định của Tiệm, kèm Mã đơn, giờ nhận và nơi nhận, để không quên đến nhận đúng hẹn.
- Là Khách hàng có tài khoản, tôi muốn khi chọn một thông báo thì mở thẳng màn hình chi tiết đơn thuê tương ứng, để xem ngay thông tin đơn mà không phải tự tìm.

### 7.1.2. User stories 2: Gửi thông báo nội bộ

- Là Kế toán, tôi muốn nhận thông báo khi Khách hàng tải bill chuyển khoản chờ đối soát, kèm Mã đơn và số tiền cọc giữ lịch, và khi chọn thông báo thì mở màn hình đối soát giao dịch tương ứng, để đối soát kịp thời và Khách hàng không phải chờ xác nhận lâu.
- Là Trưởng bộ phận Kinh doanh hoặc Chủ cửa hàng, tôi muốn nhận thông báo khi có yêu cầu hủy đơn chờ duyệt, kèm Mã đơn và lý do đề xuất, và khi chọn thông báo thì mở màn hình duyệt yêu cầu, để duyệt hoặc từ chối kịp thời.
- Là Nhân viên Kho hoặc Trưởng bộ phận Kho, tôi muốn nhận thông báo tổng hợp định kỳ mỗi ngày về các đơn đến hạn trả trong ngày và các đơn đến lịch nhận vào ngày kế tiếp, và khi chọn thông báo thì mở danh sách đơn đã lọc tương ứng, để chủ động chuẩn bị trang phục và đón trả đúng hẹn.

---

## Phụ lục: Các điểm cần đồng bộ với nhóm *(xóa phần này trước khi ghép bản nộp)*

- **Hương (`4.1`, `4.3`):**
  - `4.3.1` giữ bước tạo hồ sơ Khách hàng mới tại quầy (Lương đã bỏ khỏi `1.1.6`); bỏ câu tự gắn tài khoản khi đăng ký cùng SĐT (`TL-01`, thuộc `1.1.1`) và dẫn chiếu quy tắc SĐT duy nhất về `1.1.5` (`TL-02`).
  - `4.1.9` bổ sung trường hợp bấm *"Thuê ngay"* khi chưa đăng nhập cũng chuyển sang đăng nhập (`XD-11`).
- **Hiếu (`4.2`, `4.4`, `5.1`):**
  - `4.4.3`: bỏ ngưỡng duyệt hủy (`XD-05`) và nhận lại quy tắc *"một người đã xử lý thì người còn lại thấy đã xử lý, không duyệt hai lần"* (`TL-23`, đã bỏ khỏi `7.1.2`).
  - `4.2.x`, `4.4.x`, `5.1.2`: Khách hàng tải bill báo thẳng Kế toán; không gửi thông báo cho Nhân viên Kinh doanh khi giao dịch không khớp và không gửi thông báo cho Khách hàng khi bill sai (`XD-07`); bỏ các câu mô tả gửi thông báo để `7.1` sở hữu trọn vẹn (`TL-20`).
- **Nam (`1.2`, `2.1`):**
  - Bỏ thời hạn 24 giờ cho mật khẩu tạm ở `1.2.1`, `1.2.4`, `1.2.6`; đồng bộ dùng chung định dạng `DD-` (chi tiết ở AC) và hiển thị một lần với `1.1.7` (`XD-13`).
  - Dẫn chiếu về **Quy tắc mật khẩu chung** ở `1.2.5` (`TL-27`).
- **Cả nhóm (WBS & Thuật ngữ):**
  - Cập nhật WBS mục *Cấp mật khẩu tạm cho tài khoản Khách hàng* từ `1.1.8` thành `1.1.7` cho liền số thứ tự (`1.1.1` → `1.1.7`), và bổ sung lại tiêu đề mục `1.1` bị mất trong WBS (`WB-02`, `WB-06`).
  - Thống nhất toàn tài liệu dùng **"Khách hàng"** và **"Nhân viên của Tiệm"** (`TN-02`, `TN-03`, `TN-04`).
