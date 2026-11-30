import { Flex, Typography, theme } from 'antd';
import { useState } from 'react';
import { ConfirmModal, ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import type { StaffAccountView } from '@/types/staff';

export interface UnlockStaffModalProps {
  open: boolean;
  staff: StaffAccountView | null;
  onCancel: () => void;
  onConfirmUnlock: (staffId: string) => Promise<void>;
}

/**
 * 1.2.3 – Cửa sổ Mở khóa tài khoản nhân viên:
 * - Nêu họ tên và mã nhân viên; KHÔNG có ô Lý do; KHÔNG có khung khóa tự động.
 */
export function UnlockStaffModal({
  open,
  staff,
  onCancel,
  onConfirmUnlock,
}: UnlockStaffModalProps) {
  const { token } = theme.useToken();
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  if (!staff) return null;

  const handleConfirm = async () => {
    setBannerError(null);
    setSubmitting(true);
    try {
      await onConfirmUnlock(staff.id);
    } catch (error) {
      if (error instanceof ServiceError) {
        setBannerError(error.message);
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
      title={MESSAGES.staff.unlock.title}
      confirmText={MESSAGES.staff.unlock.confirmButton}
      loading={submitting}
      onCancel={onCancel}
      onConfirm={() => void handleConfirm()}
    >
      <Flex vertical gap={token.paddingSM}>
        <Typography.Text>
          {MESSAGES.staff.unlock.question(staff.fullName, staff.employeeCode)}
        </Typography.Text>
        {bannerError && <ErrorBanner message={bannerError} />}
      </Flex>
    </ConfirmModal>
  );
}
