import {
  Button,
  Card,
  Divider,
  Flex,
  Form,
  Input,
  Space,
  Tag,
  Typography,
  theme,
} from 'antd';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ErrorBanner, PasswordInput } from '@/components';
import { getRoleDisplayLabel } from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import { DEMO_ACCOUNT_PRESETS, type DemoAccountPreset } from '@/services/mockDb';

interface LoginFormValues {
  phone: string;
  password: string;
}

const ENABLE_DEMO_LOGIN = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

/**
 * 1.2.4 – Màn hình Đăng nhập tài khoản nhân viên.
 * - Đáp ứng đầy đủ 5 kịch bản AC: thiếu trường, sai thông tin (lỗi chung, không khóa),
 *   tài khoản bị khóa, mật khẩu tạm hết hạn, mật khẩu tạm còn hạn (chuyển đổi MK bắt buộc), đăng nhập thành công.
 * - Khối chọn nhanh tài khoản demo bật/tắt bằng biến môi trường VITE_ENABLE_DEMO_LOGIN.
 */
export default function StaffLoginPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const location = useLocation();
  const { staffUser, loginStaff } = useAuth();
  const [form] = Form.useForm<LoginFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  if (staffUser) {
    if (staffUser.mustChangePassword) {
      return <Navigate to="/admin/force-change-password" replace />;
    }
    return <Navigate to="/admin/orders" replace />;
  }

  const fromPath =
    (location.state as { from?: string } | null)?.from ?? '/admin/orders';

  const submitCredentials = async (phone: string, password: string) => {
    setBannerError(null);
    setSubmitting(true);
    try {
      const authenticated = await loginStaff(phone, password);
      if (authenticated.mustChangePassword) {
        navigate('/admin/force-change-password', { replace: true });
      } else {
        navigate(fromPath, { replace: true });
      }
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          form.setFields(
            Object.entries(err.fieldErrors).map(([name, error]) => ({
              name: name as keyof LoginFormValues,
              errors: [error],
            })),
          );
        } else {
          setBannerError(err.message);
        }
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async (values: LoginFormValues) => {
    await submitCredentials(values.phone ?? '', values.password ?? '');
  };

  const handleFillDemo = (preset: DemoAccountPreset) => {
    setBannerError(null);
    form.setFieldsValue({
      phone: preset.phone,
      password: preset.demoPassword,
    });
  };

  const handleQuickDemoLogin = async (preset: DemoAccountPreset) => {
    form.setFieldsValue({
      phone: preset.phone,
      password: preset.demoPassword,
    });
    await submitCredentials(preset.phone, preset.demoPassword);
  };

  return (
    <Flex
      vertical
      align="center"
      justify="center"
      style={{
        minHeight: '100vh',
        backgroundColor: token.colorBgLayout,
        padding: token.paddingLG,
      }}
    >
      <Flex
        wrap
        justify="center"
        align="stretch"
        gap={token.paddingLG}
        style={{ width: '100%', maxWidth: 960 }}
      >
        {/* Cột nhận diện bên trái theo Wireframe 1.2.4 */}
        <Card
          style={{
            flex: '1 1 320px',
            maxWidth: 420,
            backgroundColor: token.colorPrimary,
            border: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
          styles={{
            body: {
              padding: token.paddingLG * 1.5,
              color: token.colorWhite,
            },
          }}
        >
          <Flex vertical gap={token.padding}>
            <Typography.Title
              level={2}
              style={{
                margin: 0,
                color: token.colorWhite,
                fontSize: token.fontSizeHeading2,
              }}
            >
              {MESSAGES.brand.name}
            </Typography.Title>
            <Typography.Paragraph style={{ color: token.colorWhite, opacity: 0.9, margin: 0 }}>
              Hệ thống quản lý cho thuê trang phục nội bộ – kiểm soát đơn thuê, kho trang phục,
              khách hàng, đối soát và nhật ký vận hành.
            </Typography.Paragraph>
            <Button
              type="default"
              onClick={() => navigate('/')}
              style={{ alignSelf: 'flex-start', marginTop: token.paddingSM }}
            >
              {MESSAGES.layout.internal.goToCustomerPortal}
            </Button>
          </Flex>
        </Card>

        {/* Form đăng nhập bên phải */}
        <Card style={{ flex: '1 1 360px', maxWidth: 460 }}>
          <Flex vertical gap={token.padding}>
            <div>
              <Typography.Title
                level={2}
                style={{ margin: 0, fontSize: token.fontSizeHeading2 }}
              >
                {MESSAGES.auth.loginTitle}
              </Typography.Title>
              <Typography.Text type="secondary">
                {MESSAGES.brand.staffSubtitle}
              </Typography.Text>
            </div>

            {bannerError && <ErrorBanner message={bannerError} />}

            <Form<LoginFormValues>
              form={form}
              layout="vertical"
              requiredMark
              onFinish={handleFinish}
              validateTrigger="onSubmit"
            >
              <Form.Item
                label={MESSAGES.auth.phoneLabel}
                name="phone"
                rules={[
                  {
                    required: true,
                    whitespace: true,
                    message: MESSAGES.validation.requiredInput('số điện thoại'),
                  },
                ]}
              >
                <Input
                  placeholder={MESSAGES.auth.phonePlaceholder}
                  autoComplete="username"
                  onChange={() => setBannerError(null)}
                />
              </Form.Item>

              <Form.Item
                label={MESSAGES.auth.passwordLabel}
                name="password"
                rules={[
                  {
                    required: true,
                    message: MESSAGES.validation.requiredInput('mật khẩu'),
                  },
                ]}
              >
                <PasswordInput
                  placeholder={MESSAGES.auth.passwordPlaceholder}
                  autoComplete="current-password"
                  onChange={() => setBannerError(null)}
                />
              </Form.Item>

              <Form.Item style={{ marginBottom: token.paddingSM }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  loading={submitting}
                >
                  {MESSAGES.auth.loginButton}
                </Button>
              </Form.Item>
            </Form>

            <Typography.Text
              type="secondary"
              style={{ textAlign: 'center', fontSize: token.fontSizeSM }}
            >
              {MESSAGES.auth.forgotPasswordGuide}
            </Typography.Text>
          </Flex>
        </Card>
      </Flex>

      {/* Khối chọn nhanh tài khoản demo — điều khiển qua VITE_ENABLE_DEMO_LOGIN */}
      {ENABLE_DEMO_LOGIN && (
        <Card style={{ width: '100%', maxWidth: 904, marginTop: token.paddingLG }}>
          <Flex vertical gap={token.paddingSM}>
            <Typography.Title level={4} style={{ margin: 0, fontSize: token.fontSizeHeading4 }}>
              {MESSAGES.auth.demoSectionTitle}
            </Typography.Title>
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              {MESSAGES.auth.demoSectionHint}
            </Typography.Text>
            <Divider style={{ margin: `${token.paddingSM}px 0` }} />

            <Flex vertical gap={token.paddingSM}>
              {DEMO_ACCOUNT_PRESETS.map((preset) => (
                <Flex
                  key={preset.employeeCode}
                  align="center"
                  justify="space-between"
                  wrap
                  gap={token.paddingSM}
                  style={{
                    padding: `${token.paddingSM}px ${token.padding}px`,
                    border: `1px solid ${token.colorBorder}`,
                    borderRadius: token.borderRadius,
                    backgroundColor: token.colorBgContainer,
                  }}
                >
                  <Space wrap size={token.paddingSM}>
                    <Typography.Text strong>{preset.fullName}</Typography.Text>
                    <Typography.Text type="secondary">
                      ({preset.employeeCode} · {preset.phone} · MK: {preset.demoPassword})
                    </Typography.Text>
                    <Tag color={preset.status === 'LOCKED' ? 'error' : 'processing'}>
                      {preset.scenarioTag ?? getRoleDisplayLabel(preset.department, preset.role)}
                    </Tag>
                  </Space>

                  <Space size={token.paddingSM}>
                    <Button
                      size="small"
                      type="default"
                      onClick={() => handleFillDemo(preset)}
                    >
                      {MESSAGES.auth.demoFillForm}
                    </Button>
                    <Button
                      size="small"
                      type="primary"
                      loading={submitting}
                      onClick={() => void handleQuickDemoLogin(preset)}
                    >
                      {MESSAGES.auth.demoLoginNow}
                    </Button>
                  </Space>
                </Flex>
              ))}
            </Flex>
          </Flex>
        </Card>
      )}
    </Flex>
  );
}
