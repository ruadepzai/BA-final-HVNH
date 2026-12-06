import { Button, Card, Flex, Form, Input, Typography, message, theme } from 'antd';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ErrorBanner, PasswordInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import {
  registerCustomer,
  validateCustomerAddress,
  validateCustomerFullName,
} from '@/services/customerAuthService';
import { ServiceError } from '@/services/delay';
import { validatePasswordPolicy, validateVietnamesePhone } from '@/utils/validation';

interface RegisterFormValues {
  fullName: string;
  phone: string;
  address?: string;
  password: string;
  confirmPassword: string;
}

/**
 * 1.1.1 (SCR-1.1.1-01) – Màn hình Đăng ký tài khoản khách:
 * - 5 trường: Họ và tên (*), Số điện thoại (*), Địa chỉ (không bắt buộc), Mật khẩu (*), Xác nhận mật khẩu (*).
 * - Tự đối chiếu SĐT: trùng hồ sơ đã có TK → báo lỗi; trùng hồ sơ chưa có TK → gắn TK giữ nguyên thông tin & lịch sử đơn; chưa có → tạo mới KHxxxx.
 * - Đăng ký thành công → thông báo "Đăng ký tài khoản thành công." và chuyển sang /login (không tự đăng nhập).
 */
export default function CustomerRegisterPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [form] = Form.useForm<RegisterFormValues>();
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async (values: RegisterFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    setBannerError(null);
    try {
      await registerCustomer({
        fullName: values.fullName ?? '',
        phone: values.phone ?? '',
        address: values.address ?? '',
        password: values.password ?? '',
        confirmPassword: values.confirmPassword ?? '',
      });
      message.success(MESSAGES.customerAccount.registerSuccessToast);
      navigate('/login', { replace: true });
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as keyof RegisterFormValues,
          errors: [error],
        }));
        form.setFields(fields);
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex justify="center" style={{ paddingBlock: token.paddingLG }}>
      <Card style={{ width: '100%', maxWidth: 500 }}>
        <Flex vertical gap={token.padding}>
          <div>
            <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
              {MESSAGES.customerAccount.registerTitle}
            </Typography.Title>
            <Typography.Text type="secondary">
              Tạo tài khoản để đặt thuê trực tuyến và theo dõi đơn của bạn.
            </Typography.Text>
          </div>

          {bannerError && <ErrorBanner message={bannerError} />}

          <Form<RegisterFormValues>
            form={form}
            layout="vertical"
            requiredMark
            validateTrigger="onSubmit"
            onValuesChange={(changedValues) => {
              const changedNames = Object.keys(changedValues) as (keyof RegisterFormValues)[];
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
              name="fullName"
              label={MESSAGES.customerAccount.fullNameLabel}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    const err = validateCustomerFullName(val ?? '');
                    if (err) throw new Error(err);
                  },
                },
              ]}
            >
              <Input placeholder="Nhập họ và tên" disabled={submitting} />
            </Form.Item>

            <Form.Item
              name="phone"
              label={MESSAGES.customerAccount.phoneLabel}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    const trimmed = (val ?? '').trim();
                    if (!trimmed) {
                      throw new Error(
                        MESSAGES.customerAccount.requiredField(
                          MESSAGES.customerAccount.phoneLabel,
                        ),
                      );
                    }
                    if (validateVietnamesePhone(trimmed)) {
                      throw new Error(MESSAGES.customerAccount.phoneInvalidError);
                    }
                  },
                },
              ]}
            >
              <Input placeholder="Nhập 10 chữ số bắt đầu bằng 0" disabled={submitting} />
            </Form.Item>

            <Form.Item
              name="address"
              label={MESSAGES.customerAccount.addressLabel}
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    const err = validateCustomerAddress(val ?? '');
                    if (err) throw new Error(err);
                  },
                },
              ]}
            >
              <Input
                placeholder="Không bắt buộc (dùng làm địa chỉ giao mặc định)"
                disabled={submitting}
              />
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
                    if (validatePasswordPolicy(val)) {
                      throw new Error(MESSAGES.customerAccount.passwordInvalidError);
                    }
                  },
                },
              ]}
            >
              <PasswordInput
                showRuleHint
                placeholder="Nhập mật khẩu"
                autoComplete="new-password"
                disabled={submitting}
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={MESSAGES.customerAccount.confirmPasswordLabel}
              dependencies={['password']}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    if (!val) {
                      throw new Error(
                        MESSAGES.customerAccount.requiredField(
                          MESSAGES.customerAccount.confirmPasswordLabel,
                        ),
                      );
                    }
                    if (val !== form.getFieldValue('password')) {
                      throw new Error(
                        MESSAGES.customerAccount.confirmPasswordMismatchError,
                      );
                    }
                  },
                },
              ]}
            >
              <PasswordInput
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                disabled={submitting}
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block loading={submitting}>
                {MESSAGES.customerAccount.registerButton}
              </Button>
            </Form.Item>
          </Form>

          <Flex justify="center" gap={6}>
            <Typography.Text type="secondary">
              {MESSAGES.customerAccount.haveAccountPrompt}
            </Typography.Text>
            <Link to="/login">{MESSAGES.customerAccount.loginButton}</Link>
          </Flex>
        </Flex>
      </Card>
    </Flex>
  );
}
