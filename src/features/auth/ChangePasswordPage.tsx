import { Alert, Button, Card, Flex, Form, Typography, theme } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorBanner, PasswordInput } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import { validatePasswordPolicy } from '@/utils/validation';

interface ChangePasswordFormValues {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordPageProps {
  forced?: boolean;
}

/**
 * 1.2.5 – Màn hình Đổi mật khẩu tài khoản nhân viên.
 * - Chế độ thường (forced=false): nằm trong InternalLayout, có nút "Hủy" và "Lưu mật khẩu".
 * - Chế độ bắt buộc (forced=true, đăng nhập bằng MK tạm còn hạn): ẩn menu trái, có khung cảnh báo bắt buộc,
 *   không có nút "Hủy", đổi xong vô hiệu MK tạm và yêu cầu đăng nhập lại bằng MK mới.
 */
export default function ChangePasswordPage({ forced = false }: ChangePasswordPageProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser, changeOwnPassword, logoutStaff } = useAuth();
  const [form] = Form.useForm<ChangePasswordFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleForcedLogout = () => {
    logoutStaff();
    navigate('/admin/login', { replace: true });
  };

  const handleFinish = async (values: ChangePasswordFormValues) => {
    setBannerError(null);
    setSuccessMessage(null);

    const fieldErrors: Partial<Record<keyof ChangePasswordFormValues, string>> = {};
    const oldPassword = values.oldPassword ?? '';
    const newPassword = values.newPassword ?? '';
    const confirmPassword = values.confirmPassword ?? '';

    if (!oldPassword) {
      fieldErrors.oldPassword = MESSAGES.validation.requiredInput('mật khẩu cũ');
    }
    const policyError = validatePasswordPolicy(newPassword);
    if (policyError) {
      fieldErrors.newPassword = policyError;
    } else if (oldPassword && newPassword === oldPassword) {
      fieldErrors.newPassword = MESSAGES.validation.newPasswordSameAsOld;
    }
    if (!confirmPassword) {
      fieldErrors.confirmPassword = MESSAGES.validation.requiredInput('xác nhận mật khẩu mới');
    } else if (confirmPassword !== newPassword) {
      fieldErrors.confirmPassword = MESSAGES.validation.passwordConfirmMismatch;
    }

    if (Object.keys(fieldErrors).length > 0) {
      form.setFields(
        Object.entries(fieldErrors).map(([name, error]) => ({
          name: name as keyof ChangePasswordFormValues,
          errors: error ? [error] : [],
        })),
      );
      return;
    }

    setSubmitting(true);
    try {
      await changeOwnPassword(oldPassword, newPassword, confirmPassword);
      form.resetFields();
      setSuccessMessage(MESSAGES.changePassword.successAlert);
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          form.setFields(
            Object.entries(err.fieldErrors).map(([name, error]) => ({
              name: name as keyof ChangePasswordFormValues,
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

  const cardContent = (
    <Card style={{ width: '100%', maxWidth: 540 }}>
      <Flex vertical gap={token.padding}>
        <div>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.changePassword.pageTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {forced && staffUser
              ? `${staffUser.fullName} (${staffUser.employeeCode} · ${staffUser.phone})`
              : MESSAGES.changePassword.pageSubtitle}
          </Typography.Text>
        </div>

        {forced && !successMessage && (
          <Alert
            type="warning"
            showIcon
            title={MESSAGES.changePassword.forcedBanner}
          />
        )}

        {bannerError && <ErrorBanner message={bannerError} />}

        {successMessage && (
          <Flex vertical gap={token.paddingSM}>
            <Alert type="success" showIcon title={successMessage} />
            {forced && (
              <Button
                type="primary"
                onClick={() => navigate('/admin/login', { replace: true })}
              >
                {MESSAGES.changePassword.forcedReloginButton}
              </Button>
            )}
          </Flex>
        )}

        {!(forced && successMessage) && (
          <Form<ChangePasswordFormValues>
            form={form}
            layout="vertical"
            requiredMark
            onFinish={handleFinish}
          >
            <Form.Item
              label={MESSAGES.changePassword.oldPasswordLabel}
              name="oldPassword"
              rules={[
                {
                  required: true,
                  message: MESSAGES.validation.requiredInput('mật khẩu cũ'),
                },
              ]}
            >
              <PasswordInput
                placeholder={
                  forced
                    ? MESSAGES.changePassword.oldPasswordForcedPlaceholder
                    : MESSAGES.changePassword.oldPasswordPlaceholder
                }
                autoComplete="current-password"
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.changePassword.newPasswordLabel}
              name="newPassword"
              rules={[
                {
                  required: true,
                  message: MESSAGES.validation.requiredInput('mật khẩu mới'),
                },
              ]}
            >
              <PasswordInput
                placeholder={MESSAGES.changePassword.newPasswordPlaceholder}
                showRuleHint
                autoComplete="new-password"
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.changePassword.confirmPasswordLabel}
              name="confirmPassword"
              rules={[
                {
                  required: true,
                  message: MESSAGES.validation.requiredInput('xác nhận mật khẩu mới'),
                },
              ]}
            >
              <PasswordInput
                placeholder={MESSAGES.changePassword.confirmPasswordPlaceholder}
                autoComplete="new-password"
              />
            </Form.Item>

            <Flex justify={forced ? 'space-between' : 'end'} gap={token.paddingSM}>
              {forced ? (
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={handleForcedLogout}
                >
                  {MESSAGES.layout.internal.menuLogout}
                </Button>
              ) : (
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={() => navigate(-1)}
                >
                  {MESSAGES.common.cancel}
                </Button>
              )}
              <Button type="primary" htmlType="submit" loading={submitting}>
                {MESSAGES.changePassword.submitButton}
              </Button>
            </Flex>
          </Form>
        )}
      </Flex>
    </Card>
  );

  if (forced) {
    return (
      <Flex
        align="center"
        justify="center"
        style={{
          minHeight: '100vh',
          backgroundColor: token.colorBgLayout,
          padding: token.paddingLG,
        }}
      >
        {cardContent}
      </Flex>
    );
  }

  return cardContent;
}
