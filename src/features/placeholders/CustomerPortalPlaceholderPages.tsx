import { Button, Card, Flex, Space, Tag, Typography, theme } from 'antd';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PlaceholderPage } from '@/components';
import { ENABLE_DEMO_UI } from '@/constants/featureFlags';
import { useAuth } from '@/contexts/useAuth';

const ENABLE_DEMO_LOGIN = ENABLE_DEMO_UI;

/**
 * Màn Đăng nhập tài khoản khách (Module 1.1.2 – lượt tiếp theo).
 * Bổ sung chọn nhanh khách demo (bật qua VITE_ENABLE_DEMO_LOGIN) để kiểm thử trọn luồng Module 4.1
 * bao gồm redirect quay lại đúng mẫu/giỏ và chặn xem đơn người khác.
 */
export function CustomerLoginPlaceholderPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginDemoCustomer } = useAuth();

  const redirectTo = searchParams.get('redirect') || '/';

  const handleQuickCustomerLogin = (customerId: string) => {
    loginDemoCustomer(customerId);
    navigate(redirectTo, { replace: true });
  };

  return (
    <Flex vertical gap={token.padding}>
      <PlaceholderPage
        title="Đăng nhập tài khoản khách"
        moduleCode="Module 1.1.2"
        description="Màn hình đăng nhập dành cho khách hàng đặt thuê trực tuyến (form đầy đủ thuộc lượt triển khai Module 1.1)."
      />

      {ENABLE_DEMO_LOGIN && (
        <Card title="Đăng nhập nhanh Khách hàng demo (kiểm thử Module 4.1)">
          <Flex vertical gap={token.paddingSM}>
            <Typography.Text type="secondary">
              Chọn một tài khoản khách để kiểm thử giỏ thuê, đặt đơn trực tuyến, Đơn của tôi và
              kiểm tra quyền sở hữu đơn. Sau khi chọn sẽ tự động quay lại trang trước đó.
            </Typography.Text>
            <Space wrap>
              <Button
                type="primary"
                onClick={() => handleQuickCustomerLogin('cus-1')}
              >
                Nguyễn Thảo Linh (KH0001 – có đơn Chờ xác nhận, Đã đặt, Đã hủy)
              </Button>
              <Button
                type="default"
                onClick={() => handleQuickCustomerLogin('cus-2')}
              >
                Trần Minh Quân (KH0002 – đang có 1 đơn Chờ cọc DT000106)
              </Button>
            </Space>
            <div>
              <Tag color="processing">Trang đích sau đăng nhập: {redirectTo}</Tag>
            </div>
          </Flex>
        </Card>
      )}
    </Flex>
  );
}

export function CustomerRegisterPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Đăng ký tài khoản khách"
      moduleCode="Module 1.1.1"
      description="Màn hình đăng ký tài khoản mới và tự động liên kết hồ sơ khách theo SĐT."
    />
  );
}

export function CustomerProfilePlaceholderPage() {
  return (
    <PlaceholderPage
      title="Hồ sơ cá nhân khách hàng"
      moduleCode="Module 1.1.3 · 1.1.4 · 1.1.5"
      description="Xem, chỉnh sửa thông tin cá nhân và đổi mật khẩu tài khoản khách."
    />
  );
}

export function CustomerNotificationsPlaceholderPage() {
  return (
    <PlaceholderPage
      title="Thông báo khách hàng"
      moduleCode="Module 7.1.1"
      description="Thông báo TB-K1 đến TB-K4 cho khách có tài khoản."
    />
  );
}
