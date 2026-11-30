import {
  Breadcrumb,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Divider,
  Flex,
  Form,
  Input,
  Select,
  Space,
  Spin,
  Tag,
  Typography,
  message,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getCustomerDetailForStaff,
  updateCustomerByStaff,
  type StaffCustomerView,
} from '@/services/customerAdminService';
import {
  validateCustomerAddress,
  validateCustomerFullName,
} from '@/services/customerAuthService';
import { ServiceError } from '@/services/delay';
import type {
  CustomerType,
  StaffCustomerEditPermissions,
} from '@/types/customer';
import { validateVietnamesePhone } from '@/utils/validation';
import { CustomerTempPasswordModal } from './CustomerTempPasswordModal';

interface StaffEditCustomerFormValues {
  fullName: string;
  phone: string;
  address: string;
  customerType: CustomerType;
  internalNote: string;
  idVerified: boolean;
}

/**
 * 1.1.6 (SCR-1.1.6-02), 1.1.5 Nhân viên sửa (SCR-1.1.5-02) & 1.1.8 Cấp MK tạm – Gộp trên MỘT trang:
 * - Mọi vai trò nội bộ đều xem được đủ 8 trường (kể cả 3 trường nội bộ: Loại khách, Ghi chú về khách, Đã đối chiếu giấy tờ).
 * - Nút "Chỉnh sửa" chỉ hiện với Chủ cửa hàng, Trưởng BP Kinh doanh, NV Kinh doanh.
 * - Nút "Cấp mật khẩu tạm" chỉ hiện với Chủ cửa hàng, Trưởng BP Kinh doanh khi hồ sơ đã có tài khoản.
 * - Form chỉnh sửa mở/khóa chính xác từng trường theo ma trận quyền 4 vai trò × 2 trạng thái tài khoản.
 */
export default function CustomerDetailPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser, customerUser, refreshCustomerSession } = useAuth();
  const [form] = Form.useForm<StaffEditCustomerFormValues>();

  const [customer, setCustomer] = useState<StaffCustomerView | null>(null);
  const [permissions, setPermissions] = useState<StaffCustomerEditPermissions | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [tempModalOpen, setTempModalOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!staffUser || !id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getCustomerDetailForStaff(staffUser.id, id);
      setCustomer(res.customer);
      setPermissions(res.permissions);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [staffUser, id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleStartEdit = () => {
    if (!customer) return;
    setSaveError(null);
    form.setFieldsValue({
      fullName: customer.fullName,
      phone: customer.phone,
      address: customer.address,
      customerType: customer.customerType,
      internalNote: customer.internalNote,
      idVerified: customer.idVerified,
    });
    setEditing(true);
  };

  const handleCancelEdit = () => {
    if (saving) return;
    form.resetFields();
    setSaveError(null);
    setEditing(false);
  };

  const handleSave = async (values: StaffEditCustomerFormValues) => {
    if (!staffUser || !customer || !permissions || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await updateCustomerByStaff(staffUser.id, customer.id, {
        fullName: permissions.canEditFullName ? values.fullName : undefined,
        phone: permissions.canEditPhone ? values.phone : undefined,
        address: permissions.canEditAddress ? values.address : undefined,
        customerType: permissions.canEditInternalFields ? values.customerType : undefined,
        internalNote: permissions.canEditInternalFields ? values.internalNote : undefined,
        idVerified: permissions.canEditInternalFields ? values.idVerified : undefined,
      });
      setCustomer(res.customer);
      setPermissions(res.permissions);
      if (customerUser && customerUser.id === res.customer.id) {
        refreshCustomerSession();
      }
      setEditing(false);
      message.success(MESSAGES.customerAccount.updateProfileSuccessToast);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as keyof StaffEditCustomerFormValues,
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

  if (loadError || !customer || !permissions) {
    return (
      <Flex vertical gap={token.padding}>
        <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />
        <div>
          <Button type="default" onClick={() => navigate('/admin/customers')}>
            {MESSAGES.common.back}
          </Button>
        </div>
      </Flex>
    );
  }

  const readOnlyInputStyle = {
    backgroundColor: token.colorBgContainerDisabled,
    color: token.colorTextSecondary,
  };

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.customersAdmin.breadcrumbRoot },
          {
            title: (
              <a
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/admin/customers');
                }}
              >
                {MESSAGES.customersAdmin.listTitle}
              </a>
            ),
          },
          { title: customer.customerCode },
        ]}
      />

      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <Space align="center" wrap>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {editing
              ? MESSAGES.customersAdmin.editTitle
              : `${MESSAGES.customersAdmin.detailTitle} · ${customer.customerCode}`}
          </Typography.Title>
          <Tag
            style={{
              marginInlineEnd: 0,
              backgroundColor: customer.hasLoginAccount
                ? token.colorSuccess
                : token.colorBgContainerDisabled,
              color: customer.hasLoginAccount
                ? token.colorBgContainer
                : token.colorTextSecondary,
              border: 'none',
              fontWeight: 600,
            }}
          >
            {MESSAGES.customersAdmin.accountStatusLabel}:{' '}
            {customer.hasLoginAccount
              ? MESSAGES.customersAdmin.accountHasLogin
              : MESSAGES.customersAdmin.accountNoLogin}
          </Tag>
        </Space>

        {!editing && (
          <Space wrap>
            <Button type="default" onClick={() => navigate('/admin/customers')}>
              {MESSAGES.common.back}
            </Button>
            {permissions.canIssueTempPassword && (
              <Button type="default" onClick={() => setTempModalOpen(true)}>
                {MESSAGES.customersAdmin.issueTempPasswordButton}
              </Button>
            )}
            {permissions.canEdit && (
              <Button type="primary" onClick={handleStartEdit}>
                {MESSAGES.customerAccount.editProfileButton}
              </Button>
            )}
          </Space>
        )}
      </Flex>

      {saveError && <ErrorBanner message={saveError} />}

      {!editing ? (
        <Flex vertical gap={token.padding}>
          <Card size="small" title="Thông tin khách hàng">
            <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
              <Descriptions.Item label={MESSAGES.customerAccount.customerCodeLabel}>
                <Typography.Text strong>{customer.customerCode}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customersAdmin.accountStatusLabel}>
                {customer.hasLoginAccount
                  ? MESSAGES.customersAdmin.accountHasLogin
                  : MESSAGES.customersAdmin.accountNoLogin}
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.fullNameLabel}>
                {customer.fullName}
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.phoneLabel}>
                {customer.phone}
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customerAccount.addressLabel} span={2}>
                {customer.address || '—'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card size="small" title={MESSAGES.customersAdmin.internalSectionTitle}>
            <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
              <Descriptions.Item label={MESSAGES.customersAdmin.customerTypeLabel}>
                <Tag style={{ marginInlineEnd: 0 }}>
                  {MESSAGES.customersAdmin.customerTypeLabels[customer.customerType]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customersAdmin.idVerifiedLabel}>
                <Tag
                  style={{
                    marginInlineEnd: 0,
                    backgroundColor: customer.idVerified
                      ? token.colorSuccess
                      : token.colorBgContainerDisabled,
                    color: customer.idVerified
                      ? token.colorBgContainer
                      : token.colorTextSecondary,
                    border: 'none',
                    fontWeight: 600,
                  }}
                >
                  {customer.idVerified
                    ? MESSAGES.customersAdmin.idVerifiedYes
                    : MESSAGES.customersAdmin.idVerifiedNo}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.customersAdmin.internalNoteLabel} span={2}>
                <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                  {customer.internalNote || '—'}
                </Typography.Paragraph>
              </Descriptions.Item>
            </Descriptions>
          </Card>
        </Flex>
      ) : (
        <Card>
          <Form<StaffEditCustomerFormValues>
            form={form}
            layout="vertical"
            requiredMark
            onFinish={(vals) => void handleSave(vals)}
          >
            <Form.Item label={MESSAGES.customerAccount.customerCodeLabel}>
              <Input value={customer.customerCode} readOnly style={readOnlyInputStyle} />
            </Form.Item>

            <Form.Item
              name="fullName"
              label={MESSAGES.customerAccount.fullNameLabel}
              required={permissions.canEditFullName}
              rules={
                permissions.canEditFullName
                  ? [
                      {
                        validator: async (_, val: string | undefined) => {
                          const err = validateCustomerFullName(val ?? '');
                          if (err) {
                            throw new Error(MESSAGES.customerAccount.fullNameInvalidError);
                          }
                        },
                      },
                    ]
                  : []
              }
            >
              <Input
                readOnly={!permissions.canEditFullName}
                style={!permissions.canEditFullName ? readOnlyInputStyle : undefined}
                disabled={saving}
              />
            </Form.Item>

            <Form.Item
              name="phone"
              label={MESSAGES.customerAccount.phoneLabel}
              required={permissions.canEditPhone}
              extra={
                permissions.canEditPhone && customer.hasLoginAccount
                  ? 'Lưu ý: Đổi SĐT của hồ sơ đã có tài khoản sẽ cập nhật luôn SĐT đăng nhập (xác minh khách ngoài hệ thống trước khi đổi).'
                  : !permissions.canEditPhone
                    ? 'Chỉ Chủ cửa hàng hoặc Trưởng bộ phận Kinh doanh mới được đổi SĐT của hồ sơ đã có tài khoản.'
                    : undefined
              }
              rules={
                permissions.canEditPhone
                  ? [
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
                    ]
                  : []
              }
            >
              <Input
                readOnly={!permissions.canEditPhone}
                style={!permissions.canEditPhone ? readOnlyInputStyle : undefined}
                disabled={saving}
              />
            </Form.Item>

            <Form.Item
              name="address"
              label={MESSAGES.customerAccount.addressLabel}
              rules={
                permissions.canEditAddress
                  ? [
                      {
                        validator: async (_, val: string | undefined) => {
                          const err = validateCustomerAddress(val ?? '');
                          if (err) throw new Error(err);
                        },
                      },
                    ]
                  : []
              }
            >
              <Input
                readOnly={!permissions.canEditAddress}
                style={!permissions.canEditAddress ? readOnlyInputStyle : undefined}
                disabled={saving}
              />
            </Form.Item>

            <Divider plain>
              {MESSAGES.customersAdmin.internalSectionTitle}
            </Divider>

            <Form.Item
              name="customerType"
              label={MESSAGES.customersAdmin.customerTypeLabel}
            >
              <Select
                disabled={!permissions.canEditInternalFields || saving}
                options={[
                  {
                    value: 'INDIVIDUAL',
                    label: MESSAGES.customersAdmin.customerTypeLabels.INDIVIDUAL,
                  },
                  {
                    value: 'GROUP',
                    label: MESSAGES.customersAdmin.customerTypeLabels.GROUP,
                  },
                  {
                    value: 'ORGANIZATION',
                    label: MESSAGES.customersAdmin.customerTypeLabels.ORGANIZATION,
                  },
                ]}
              />
            </Form.Item>

            <Form.Item
              name="internalNote"
              label={MESSAGES.customersAdmin.internalNoteLabel}
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    if ((val ?? '').trim().length > 500) {
                      throw new Error(MESSAGES.customersAdmin.internalNoteMaxError);
                    }
                  },
                },
              ]}
            >
              <Input.TextArea
                rows={4}
                maxLength={500}
                showCount
                placeholder={MESSAGES.customersAdmin.internalNotePlaceholder}
                disabled={!permissions.canEditInternalFields || saving}
              />
            </Form.Item>

            <Form.Item
              name="idVerified"
              valuePropName="checked"
              extra={MESSAGES.customersAdmin.idVerifiedHint}
            >
              <Checkbox disabled={!permissions.canEditInternalFields || saving}>
                {MESSAGES.customersAdmin.idVerifiedLabel}
              </Checkbox>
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
        </Card>
      )}

      {staffUser && (
        <CustomerTempPasswordModal
          open={tempModalOpen}
          callerId={staffUser.id}
          customerId={customer.id}
          customerCode={customer.customerCode}
          customerName={customer.fullName}
          onClose={() => setTempModalOpen(false)}
          onIssued={() => {
            if (customerUser && customerUser.id === customer.id) {
              refreshCustomerSession();
            }
          }}
        />
      )}
    </Flex>
  );
}
