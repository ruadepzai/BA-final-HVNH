import {
  Button,
  Card,
  Descriptions,
  Flex,
  Form,
  Input,
  Space,
  Spin,
  Typography,
  message,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getCustomerOwnProfile,
  updateCustomerOwnProfile,
  validateCustomerAddress,
  validateCustomerFullName,
} from '@/services/customerAuthService';
import { ServiceError } from '@/services/delay';
import type { CustomerPublicProfile } from '@/types/customer';

interface EditProfileValues {
  fullName: string;
  address: string;
}

/**
 * 1.1.4 (SCR-1.1.4-01) & 1.1.5 Khách tự sửa (SCR-1.1.5-01) – Gộp trên MỘT trang:
 * - Chế độ xem: hiển thị đúng 4 trường (Mã khách, Họ và tên, Số điện thoại chỉ đọc kèm "Liên hệ cửa hàng để đổi", Địa chỉ).
 *   Tuyệt đối không hiển thị 3 trường nội bộ (Loại khách, Ghi chú về khách, Đã đối chiếu giấy tờ).
 * - Chế độ chỉnh sửa: chỉ cho sửa Họ và tên và Địa chỉ; Mã khách và SĐT giữ chỉ đọc; nút "Lưu" và "Hủy".
 * - Nút "Đổi mật khẩu" dẫn sang /change-password (1.1.3).
 */
export default function CustomerProfilePage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { customerUser, refreshCustomerSession } = useAuth();
  const [form] = Form.useForm<EditProfileValues>();

  const [profile, setProfile] = useState<CustomerPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!customerUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getCustomerOwnProfile(customerUser.id);
      setProfile(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [customerUser]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleStartEdit = () => {
    if (!profile) return;
    setSaveError(null);
    form.setFieldsValue({
      fullName: profile.fullName,
      address: profile.address,
    });
    setEditing(true);
  };

  const handleCancelEdit = () => {
    if (saving) return;
    form.resetFields();
    setSaveError(null);
    setEditing(false);
  };

  const handleSave = async (values: EditProfileValues) => {
    if (!customerUser || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateCustomerOwnProfile(customerUser.id, {
        fullName: values.fullName ?? '',
        address: values.address ?? '',
      });
      setProfile(updated);
      refreshCustomerSession();
      setEditing(false);
      message.success(MESSAGES.customerAccount.updateProfileSuccessToast);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as keyof EditProfileValues,
          errors: [error],
        }));
        form.setFields(fields);
      } else {
        setSaveError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (loadError || !profile) {
    return <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />;
  }

  return (
    <Flex justify="center">
      <Card style={{ width: '100%', maxWidth: 640 }}>
        <Flex vertical gap={token.padding}>
          <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
            <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
              {MESSAGES.customerAccount.profileTitle}
            </Typography.Title>

            {!editing && (
              <Space>
                <Button type="default" onClick={() => navigate('/change-password')}>
                  {MESSAGES.customerAccount.changePasswordButton}
                </Button>
                <Button type="primary" onClick={handleStartEdit}>
                  {MESSAGES.customerAccount.editProfileButton}
                </Button>
              </Space>
            )}
          </Flex>

          {saveError && <ErrorBanner message={saveError} />}

          {!editing ? (
            <Descriptions column={1} bordered size="middle">
              <Descriptions.Item label={MESSAGES.customerAccount.customerCodeLabel}>
                <Typography.Text strong>{profile.customerCode}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.fullNameLabel}>
                {profile.fullName}
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.phoneLabel}>
                <Flex vertical gap={2}>
                  <Typography.Text>{profile.phone}</Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                    {MESSAGES.customerAccount.contactStoreToChangePhone}
                  </Typography.Text>
                </Flex>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.addressLabel}>
                {profile.address || ''}
              </Descriptions.Item>
            </Descriptions>
          ) : (
            <Form<EditProfileValues>
              form={form}
              layout="vertical"
              requiredMark
              onFinish={(vals) => void handleSave(vals)}
            >
              <Form.Item label={MESSAGES.customerAccount.customerCodeLabel}>
                <Input
                  value={profile.customerCode}
                  readOnly
                  style={{
                    backgroundColor: token.colorBgContainerDisabled,
                    color: token.colorTextSecondary,
                  }}
                />
              </Form.Item>

              <Form.Item
                name="fullName"
                label={MESSAGES.customerAccount.fullNameLabel}
                required
                rules={[
                  {
                    validator: async (_, val: string | undefined) => {
                      const err = validateCustomerFullName(val ?? '');
                      if (err) {
                        throw new Error(MESSAGES.customerAccount.fullNameInvalidError);
                      }
                    },
                  },
                ]}
              >
                <Input disabled={saving} />
              </Form.Item>

              <Form.Item
                label={MESSAGES.customerAccount.phoneLabel}
                extra={MESSAGES.customerAccount.contactStoreToChangePhone}
              >
                <Input
                  value={profile.phone}
                  readOnly
                  style={{
                    backgroundColor: token.colorBgContainerDisabled,
                    color: token.colorTextSecondary,
                  }}
                />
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
                  placeholder="Nhập địa chỉ giao hàng mặc định (không bắt buộc)"
                  disabled={saving}
                />
              </Form.Item>

              <Flex justify="end" gap={token.paddingSM}>
                <Button type="default" disabled={saving} onClick={handleCancelEdit}>
                  {MESSAGES.common.cancel}
                </Button>
                <Button type="primary" htmlType="submit" loading={saving}>
                  {MESSAGES.customerAccount.saveProfileButton}
                </Button>
              </Flex>
            </Form>
          )}
        </Flex>
      </Card>
    </Flex>
  );
}
