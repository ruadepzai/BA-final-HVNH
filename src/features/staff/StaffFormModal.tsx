import { Button, Flex, Form, Input, Modal, Select, Typography, theme } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { ErrorBanner } from '@/components';
import {
  ALL_DEPARTMENTS,
  CREATABLE_DEPARTMENTS,
  DEPARTMENT_LABELS,
  ROLES_BY_DEPARTMENT,
  ROLE_LABELS,
} from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import { getNextEmployeeCodeSync } from '@/services/staffService';
import type { DepartmentCode, StaffRoleCode } from '@/types/auth';
import type {
  CreateStaffPayload,
  StaffAccountView,
  UpdateStaffPayload,
} from '@/types/staff';
import { validateStaffFullName, validateVietnamesePhone } from '@/utils/validation';

interface StaffFormValues {
  fullName: string;
  phone: string;
  department?: DepartmentCode;
  role?: StaffRoleCode;
}

export interface StaffFormModalProps {
  open: boolean;
  editingStaff: StaffAccountView | null;
  onCancel: () => void;
  onSubmitCreate: (payload: CreateStaffPayload) => Promise<void>;
  onSubmitEdit: (payload: UpdateStaffPayload) => Promise<void>;
}

/**
 * Form gộp Tạo tài khoản (1.2.1) và Sửa tài khoản nhân viên (1.2.2):
 * - Mã nhân viên chỉ đọc (nền xám).
 * - Vai trò chỉ hiển thị theo Bộ phận đã chọn; đổi Bộ phận tự xóa Vai trò.
 * - Tạo mới: chỉ chọn 4 bộ phận (không tạo thêm Chủ cửa hàng).
 * - Sửa Chủ cửa hàng: không đổi được Bộ phận và Vai trò.
 */
export function StaffFormModal({
  open,
  editingStaff,
  onCancel,
  onSubmitCreate,
  onSubmitEdit,
}: StaffFormModalProps) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<StaffFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [nextEmployeeCode, setNextEmployeeCode] = useState<string>(() => getNextEmployeeCodeSync());
  const selectedDepartment = Form.useWatch('department', form);

  const isEditMode = Boolean(editingStaff);
  const isEditingOwner = editingStaff?.role === 'OWNER';

  useEffect(() => {
    if (!open) return;
    setBannerError(null);
    if (editingStaff) {
      form.setFieldsValue({
        fullName: editingStaff.fullName,
        phone: editingStaff.phone,
        department: editingStaff.department,
        role: editingStaff.role,
      });
    } else {
      setNextEmployeeCode(getNextEmployeeCodeSync());
      form.resetFields();
    }
  }, [open, editingStaff, form]);

  const departmentOptions = useMemo(() => {
    const list = isEditingOwner ? ALL_DEPARTMENTS : CREATABLE_DEPARTMENTS;
    return list.map((dept) => ({
      value: dept,
      label: DEPARTMENT_LABELS[dept],
    }));
  }, [isEditingOwner]);

  const roleOptions = useMemo(() => {
    if (!selectedDepartment) return [];
    const roles = ROLES_BY_DEPARTMENT[selectedDepartment] ?? [];
    return roles.map((role) => ({
      value: role,
      label: ROLE_LABELS[role],
    }));
  }, [selectedDepartment]);

  const handleDepartmentChange = () => {
    // AC 1.2.1 mục 2.4 & AC 1.2.2 mục 4.1: Đổi Bộ phận thì Vai trò đã chọn bị xóa, phải chọn lại
    form.setFieldValue('role', undefined);
  };

  const handleFinish = async (values: StaffFormValues) => {
    setBannerError(null);

    const fieldErrors: Partial<Record<keyof StaffFormValues, string>> = {};
    const nameErr = validateStaffFullName(values.fullName ?? '');
    if (nameErr) fieldErrors.fullName = nameErr;

    const phoneErr = validateVietnamesePhone(values.phone ?? '');
    if (phoneErr) fieldErrors.phone = phoneErr;

    if (!values.department) {
      fieldErrors.department = MESSAGES.validation.requiredSelect('bộ phận');
    }
    if (!values.role) {
      fieldErrors.role = MESSAGES.validation.requiredSelect('vai trò');
    }

    if (Object.keys(fieldErrors).length > 0) {
      form.setFields(
        Object.entries(fieldErrors).map(([name, error]) => ({
          name: name as keyof StaffFormValues,
          errors: error ? [error] : [],
        })),
      );
      return;
    }

    setSubmitting(true);
    try {
      if (editingStaff) {
        await onSubmitEdit({
          id: editingStaff.id,
          fullName: values.fullName.trim(),
          phone: values.phone.trim(),
          department: values.department as DepartmentCode,
          role: values.role as StaffRoleCode,
        });
      } else {
        await onSubmitCreate({
          fullName: values.fullName.trim(),
          phone: values.phone.trim(),
          department: values.department as DepartmentCode,
          role: values.role as StaffRoleCode,
        });
      }
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors) {
          form.setFields(
            Object.entries(err.fieldErrors).map(([name, error]) => ({
              name: name as keyof StaffFormValues,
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

  const modalTitle = isEditMode && editingStaff
    ? MESSAGES.staff.form.editTitle(editingStaff.employeeCode)
    : MESSAGES.staff.form.createTitle;

  return (
    <Modal
      open={open}
      title={
        <div>
          <Typography.Title level={4} style={{ margin: 0, fontSize: token.fontSizeHeading4 }}>
            {modalTitle}
          </Typography.Title>
          {!isEditMode && (
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM, fontWeight: 400 }}>
              {MESSAGES.staff.form.createSubtitle}
            </Typography.Text>
          )}
        </div>
      }
      onCancel={onCancel}
      destroyOnHidden
      width={540}
      footer={
        <Flex justify="end" gap={token.paddingSM}>
          <Button type="default" onClick={onCancel} disabled={submitting}>
            {MESSAGES.common.cancel}
          </Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={() => form.submit()}
          >
            {isEditMode ? MESSAGES.common.saveChanges : MESSAGES.staff.form.createSubmit}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={token.padding} style={{ marginTop: token.paddingSM }}>
        {bannerError && <ErrorBanner message={bannerError} />}

        <Form<StaffFormValues>
          form={form}
          layout="vertical"
          requiredMark
          onFinish={handleFinish}
        >
          <Form.Item label={MESSAGES.staff.columns.employeeCode}>
            <Input
              value={
                isEditMode && editingStaff
                  ? editingStaff.employeeCode
                  : nextEmployeeCode
              }
              disabled
              readOnly
              className="app-readonly-input"
            />
          </Form.Item>

          <Form.Item
            label={MESSAGES.staff.columns.fullName}
            name="fullName"
            rules={[
              {
                required: true,
                whitespace: true,
                message: MESSAGES.validation.requiredInput('họ tên'),
              },
            ]}
          >
            <Input
              placeholder={MESSAGES.staff.form.fullNamePlaceholder}
              maxLength={105}
            />
          </Form.Item>

          <Form.Item
            label={MESSAGES.staff.columns.phone}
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
              placeholder={MESSAGES.staff.form.phonePlaceholder}
              maxLength={15}
            />
          </Form.Item>

          <Form.Item
            label={MESSAGES.staff.columns.department}
            name="department"
            rules={[
              {
                required: true,
                message: MESSAGES.validation.requiredSelect('bộ phận'),
              },
            ]}
            extra={
              isEditingOwner ? (
                <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                  {MESSAGES.staff.form.ownerRoleReadonlyHint}
                </Typography.Text>
              ) : undefined
            }
          >
            <Select
              options={departmentOptions}
              placeholder={MESSAGES.staff.form.departmentPlaceholder}
              disabled={isEditingOwner}
              className={isEditingOwner ? 'app-readonly-input' : undefined}
              onChange={handleDepartmentChange}
            />
          </Form.Item>

          <Form.Item
            label={MESSAGES.staff.columns.role}
            name="role"
            rules={[
              {
                required: true,
                message: MESSAGES.validation.requiredSelect('vai trò'),
              },
            ]}
            extra={
              !isEditingOwner ? (
                <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                  {MESSAGES.staff.form.roleHint}
                </Typography.Text>
              ) : undefined
            }
          >
            <Select
              options={roleOptions}
              placeholder={MESSAGES.staff.form.rolePlaceholder}
              disabled={isEditingOwner || !selectedDepartment}
              className={isEditingOwner ? 'app-readonly-input' : undefined}
            />
          </Form.Item>
        </Form>
      </Flex>
    </Modal>
  );
}
