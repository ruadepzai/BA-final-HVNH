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
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner, PasswordInput } from '@/components';
import { ENABLE_DEMO_UI } from '@/constants/featureFlags';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import {
  DEFAULT_CUSTOMER_DEMO_PASSWORD,
  TEMP_CUSTOMER_DEMO_PASSWORD,
} from '@/services/mockDb';

const ENABLE_DEMO_LOGIN = ENABLE_DEMO_UI;

interface LoginFormValues {
  phone: string;
  password: string;
}

/**
 * 1.1.2 (SCR-1.1.2-01) – Màn hình Đăng nhập tài khoản khách:
 * - Số điện thoại (*), Mật khẩu (*), nút "Đăng nhập", liên kết "Đăng ký".
 * - Hướng dẫn quên mật khẩu: "Quên mật khẩu? Vui lòng liên hệ cửa hàng để được cấp mật khẩu tạm."
 * - Sai SĐT hoặc MK: báo lỗi chung "Số điện thoại hoặc mật khẩu không đúng.", KHÔNG khóa tài khoản dù sai ≥ 5 lần.
 * - Nếu đăng nhập bằng MK tạm → chuyển bắt buộc sang /force-change-password.
 */
export default function CustomerLoginPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginCustomerAccount } = useAuth();
  const [form] = Form.useForm<LoginFormValues>();
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = searchParams.get('redirect') || '/';

  const submitCredentials = async (phone: string, password: string) => {
    if (submitting) return;
    setSubmitting(true);
    setBannerError(null);
    try {
      const session = await loginCustomerAccount(phone, password);
      if (session.mustChangePassword) {
        navigate(`/force-change-password?redirect=${encodeURIComponent(redirectTo)}`, {
          replace: true,
        });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as keyof LoginFormValues,
          errors: [error],
        }));
        form.setFields(fields);
      } else {
        setBannerError(
          err instanceof Error
            ? err.message
            : MESSAGES.customerAccount.invalidLoginError,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async (values: LoginFormValues) => {
    await submitCredentials(values.phone ?? '', values.password ?? '');
  };

  const handleDemoFillAndLogin = async (phone: string, password: string) => {
    form.setFieldsValue({ phone, password });
    await submitCredentials(phone, password);
  };

  return (
    <Flex justify="center" style={{ paddingBlock: token.paddingLG }}>
      <Flex vertical gap={token.padding} style={{ width: '100%', maxWidth: 460 }}>
        <Card>
          <Flex vertical gap={token.padding}>
            <div>
              <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
                {MESSAGES.customerAccount.loginTitle}
              </Typography.Title>
              <Typography.Text type="secondary">
                Đăng nhập tài khoản khách hàng Tiệm Đồng Điệu.
              </Typography.Text>
            </div>

            {bannerError && <ErrorBanner message={bannerError} />}

            <Form<LoginFormValues>
              form={form}
              layout="vertical"
              requiredMark
              validateTrigger="onSubmit"
              onValuesChange={(changedValues) => {
                setBannerError(null);
                const changedNames = Object.keys(changedValues) as (keyof LoginFormValues)[];
                if (changedNames.length > 0) {
                  form.setFields(
                    changedNames.map((name) => ({
                      name,
                      errors: [],
                    })),
                  );
                }
              }}
              onFinish={(vals) => void handleFinish(vals)}
            >
              <Form.Item
                name="phone"
                label={MESSAGES.customerAccount.phoneLabel}
                required
                rules={[
                  {
                    validator: async (_, val: string | undefined) => {
                      if (!(val ?? '').trim()) {
                        throw new Error(
                          MESSAGES.customerAccount.requiredField(
                            MESSAGES.customerAccount.phoneLabel,
                          ),
                        );
                      }
                    },
                  },
                ]}
              >
                <Input placeholder="Nhập số điện thoại" disabled={submitting} />
              </Form.Item>

              <Form.Item
                name="password"
                label={MESSAGES.customerAccount.passwordLabel}
                required
                rules={[
                  {
                    validator: async (_, val: string | undefined) => {
                      if (!val) {
                        throw new Error(
                          MESSAGES.customerAccount.requiredField(
                            MESSAGES.customerAccount.passwordLabel,
                          ),
                        );
                      }
                    },
                  },
                ]}
              >
                <PasswordInput placeholder="Nhập mật khẩu" disabled={submitting} />
              </Form.Item>

              <Form.Item style={{ marginBottom: token.paddingSM }}>
                <Button type="primary" htmlType="submit" block loading={submitting}>
                  {MESSAGES.customerAccount.loginButton}
                </Button>
              </Form.Item>
            </Form>

            <Typography.Text
              type="secondary"
              style={{ fontSize: token.fontSizeSM, textAlign: 'center' }}
            >
              {MESSAGES.customerAccount.forgotPasswordGuide}
            </Typography.Text>

            <Divider style={{ margin: 0 }} />

            <Flex justify="center" gap={6}>
              <Typography.Text type="secondary">
                {MESSAGES.customerAccount.noAccountPrompt}
              </Typography.Text>
              <Link to="/register">{MESSAGES.customerAccount.registerButton}</Link>
            </Flex>
          </Flex>
        </Card>

        {ENABLE_DEMO_LOGIN && (
          <Card size="small" title={MESSAGES.customerAccount.demoQuickLoginTitle}>
            <Flex vertical gap={token.paddingSM}>
              <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                {MESSAGES.customerAccount.demoQuickLoginDesc}
              </Typography.Text>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Button
                  block
                  type="default"
                  disabled={submitting}
                  onClick={() =>
                    void handleDemoFillAndLogin(
                      '0988123456',
                      DEFAULT_CUSTOMER_DEMO_PASSWORD,
                    )
                  }
                >
                  KH0001 · Nguyễn Thảo Linh (0988123456)
                </Button>
                <Button
                  block
                  type="default"
                  disabled={submitting}
                  onClick={() =>
                    void handleDemoFillAndLogin(
                      '0977234567',
                      DEFAULT_CUSTOMER_DEMO_PASSWORD,
                    )
                  }
                >
                  KH0002 · Trần Minh Quân (0977234567 – có đơn Chờ cọc)
                </Button>
                <Button
                  block
                  type="default"
                  disabled={submitting}
                  onClick={() =>
                    void handleDemoFillAndLogin(
                      '0944567890',
                      TEMP_CUSTOMER_DEMO_PASSWORD,
                    )
                  }
                >
                  KH0005 · Vũ Khánh Linh (MK tạm {TEMP_CUSTOMER_DEMO_PASSWORD})
                </Button>
              </Space>
              {redirectTo !== '/' && (
                <div>
                  <Tag style={{ marginInlineEnd: 0 }}>Trang đích: {redirectTo}</Tag>
                </div>
              )}
            </Flex>
          </Card>
        )}
      </Flex>
    </Flex>
  );
}
