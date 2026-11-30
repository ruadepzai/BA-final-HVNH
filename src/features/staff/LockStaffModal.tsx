import { Alert, Flex, Form, Input, Typography, theme } from 'antd';
import { useEffect, useState } from 'react';
import { ConfirmModal, ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import type { StaffAccountView } from '@/types/staff';
import { MAX_LOCK_REASON_LENGTH, validateLockReason } from '@/utils/validation';

interface LockFormValues {
  reason: string;
}

export interface LockStaffModalProps {
  open: boolean;
  staff: StaffAccountView | null;
  onCancel: () => void;
  onConfirmLock: (staffId: string, reason: string) => Promise<void>;
}

/**
 * 1.2.3 – Cửa sổ Khóa tài khoản nhân viên:
 * - Nêu họ tên và mã nhân viên, cảnh báo "Nhân viên sẽ không thể đăng nhập sau khi bị khóa."
 * - Lý do bắt buộc, tối đa 500 ký tự; nút Nguy hiểm "Khóa tài khoản".
 */
export function LockStaffModal({
  open,
  staff,
  onCancel,
  onConfirmLock,
}: LockStaffModalProps) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<LockFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      form.resetFields();
      setBannerError(null);
    }
  }, [open, form]);

  if (!staff) return null;

  const handleConfirm = async () => {
    setBannerError(null);
    const reason = form.getFieldValue('reason') ?? '';
    const err = validateLockReason(reason);
    if (err) {
      form.setFields([{ name: 'reason', errors: [err] }]);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirmLock(staff.id, reason.trim());
    } catch (error) {
      if (error instanceof ServiceError) {
        if (error.fieldErrors?.reason) {
          form.setFields([{ name: 'reason', errors: [error.fieldErrors.reason] }]);
        } else {
          setBannerError(error.message);
        }
      } else {
        setBannerError(MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ConfirmModal
      open={open}
      title={MESSAGES.staff.lock.title}
      confirmText={MESSAGES.staff.lock.confirmButton}
      danger
      loading={submitting}
      onCancel={onCancel}
      onConfirm={() => void handleConfirm()}
      width={500}
    >
      <Flex vertical gap={token.padding}>
        <Typography.Text strong>
          {MESSAGES.staff.lock.question(staff.fullName, staff.employeeCode)}
        </Typography.Text>

        <Alert type="warning" showIcon title={MESSAGES.staff.lock.warning} />

        {bannerError && <ErrorBanner message={bannerError} />}

        <Form<LockFormValues> form={form} layout="vertical" requiredMark>
          <Form.Item
            label={MESSAGES.staff.lock.reasonLabel}
            name="reason"
            required
            style={{ marginBottom: 0 }}
          >
            <Input.TextArea
              rows={3}
              showCount
              maxLength={MAX_LOCK_REASON_LENGTH}
              placeholder={MESSAGES.staff.lock.reasonPlaceholder}
            />
          </Form.Item>
        </Form>
      </Flex>
    </ConfirmModal>
  );
}
