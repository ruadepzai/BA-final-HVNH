import { Flex, Typography, theme } from 'antd';
import { ConfirmModal } from '@/components';
import { MESSAGES } from '@/constants/messages';

export interface CustomerCancelOrderModalProps {
  open: boolean;
  orderCode: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 4.1.8 (L3-10) – Popup "Hủy đơn thuê?" dành cho Khách khi đơn đang Chờ cọc.
 */
export function CustomerCancelOrderModal({
  open,
  orderCode,
  loading = false,
  onCancel,
  onConfirm,
}: CustomerCancelOrderModalProps) {
  const { token } = theme.useToken();

  return (
    <ConfirmModal
      open={open}
      title={MESSAGES.customerPortal.cancelModalTitle}
      confirmText={MESSAGES.customerPortal.cancelModalConfirm}
      cancelText={MESSAGES.customerPortal.cancelModalNo}
      danger
      loading={loading}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <Flex vertical gap={token.paddingSM}>
        <Typography.Text strong>
          {MESSAGES.customerPortal.cancelModalQuestion(orderCode)}
        </Typography.Text>
        <Typography.Text type="secondary">
          {MESSAGES.customerPortal.cancelModalWarning}
        </Typography.Text>
      </Flex>
    </ConfirmModal>
  );
}
