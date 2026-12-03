import { Alert, Button, Card, Flex, Form, Typography, message, theme } from 'antd';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ErrorBanner, PasswordInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import { validatePasswordPolicy } from '@/utils/validation';

export interface CustomerChangePasswordPageProps {
  forced?: boolean;
}

interface ChangePasswordFormValues {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * 1.1.3 (SCR-1.1.3-01) – Màn hình Đổi mật khẩu tài khoản khách:
 * - Chế độ bình thường (forced = false): mở từ Hồ sơ cá nhân, có nút "Hủy" quay lại /profile.
 * - Chế độ bắt buộc (forced = true): mở khi đăng nhập bằng MK tạm, ẨN nút "Hủy", không cho rời trang trước khi đổi xong.
 * - Đổi thành công → báo "Đổi mật khẩu thành công.", giữ trạng thái đăng nhập (AC-1.1.3-04.3).
 */
export default function CustomerChangePasswordPage({
  forced = false,
}: CustomerChangePasswordPageProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { changeOwnCustomerPassword, logoutCustomer } = useAuth();
  const [form] = Form.useForm<ChangePasswordFormValues>();
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = searchParams.get('redirect') || '/';

  const handleForcedLogout = () => {
    logoutCustomer();
    navigate('/login', { replace: true });
  };

  const handleFinish = async (values: ChangePasswordFormValues) => {
    if (submitting) return;
    setSubmitting(true);
    setBannerError(null);
    try {
      await changeOwnCustomerPassword(
        values.oldPassword ?? '',
        values.newPassword ?? '',
        values.confirmPassword ?? '',
      );
      message.success(MESSAGES.customerAccount.changePasswordSuccessToast);
      if (forced) {
        navigate(redirectTo, { replace: true });
      } else {
        navigate('/profile', { replace: true });
      }
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as keyof ChangePasswordFormValues,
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
      <Card style={{ width: '100%', maxWidth: 480 }}>
        <Flex vertical gap={token.padding}>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {forced
              ? MESSAGES.customerAccount.forceChangePasswordTitle
              : MESSAGES.customerAccount.changePasswordTitle}
          </Typography.Title>

          {forced && (
            <Alert
              type="warning"
              showIcon
              title={MESSAGES.customerAccount.forceChangePasswordNotice}
            />
          )}

          {bannerError && <ErrorBanner message={bannerError} />}

          <Form<ChangePasswordFormValues>
            form={form}
            layout="vertical"
            requiredMark
            onFinish={(vals) => void handleFinish(vals)}
          >
            <Form.Item
              name="oldPassword"
              label={MESSAGES.customerAccount.oldPasswordLabel}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    if (!val) {
                      throw new Error(
                        MESSAGES.customerAccount.requiredField(
                          MESSAGES.customerAccount.oldPasswordLabel,
                        ),
                      );
                    }
                  },
                },
              ]}
            >
              <PasswordInput
                placeholder={
                  forced ? 'Nhập mật khẩu tạm vừa dùng để đăng nhập' : 'Nhập mật khẩu hiện tại'
                }
                disabled={submitting}
              />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label={MESSAGES.customerAccount.newPasswordLabel}
              dependencies={['oldPassword']}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    if (!val) {
                      throw new Error(
                        MESSAGES.customerAccount.requiredField(
                          MESSAGES.customerAccount.newPasswordLabel,
                        ),
                      );
                    }
                    if (validatePasswordPolicy(val)) {
                      throw new Error(MESSAGES.customerAccount.passwordInvalidError);
                    }
                    if (val === form.getFieldValue('oldPassword')) {
                      throw new Error(
                        MESSAGES.customerAccount.newPasswordSameAsOldError,
                      );
                    }
                  },
                },
              ]}
            >
              <PasswordInput
                showRuleHint
                placeholder="Nhập mật khẩu mới"
                disabled={submitting}
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={MESSAGES.customerAccount.confirmNewPasswordLabel}
              dependencies={['newPassword']}
              required
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    if (!val) {
                      throw new Error(
                        MESSAGES.customerAccount.requiredField(
                          MESSAGES.customerAccount.confirmNewPasswordLabel,
                        ),
                      );
                    }
                    if (val !== form.getFieldValue('newPassword')) {
                      throw new Error(
                        MESSAGES.customerAccount.confirmPasswordMismatchError,
                      );
                    }
                  },
                },
              ]}
            >
              <PasswordInput
                placeholder="Nhập lại mật khẩu mới"
                disabled={submitting}
              />
            </Form.Item>

            <Flex justify={forced ? 'space-between' : 'end'} gap={token.paddingSM}>
              {forced ? (
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={handleForcedLogout}
                >
                  {MESSAGES.layout.customer.logout}
                </Button>
              ) : (
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={() => navigate('/profile')}
                >
                  {MESSAGES.common.cancel}
                </Button>
              )}
              <Button
                type="primary"
                htmlType="submit"
                loading={submitting}
              >
                {MESSAGES.customerAccount.changePasswordButton}
              </Button>
            </Flex>
          </Form>
        </Flex>
      </Card>
    </Flex>
  );
}
