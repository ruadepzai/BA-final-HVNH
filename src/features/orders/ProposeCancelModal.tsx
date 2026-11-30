import {
  Button,
  Descriptions,
  Flex,
  Form,
  Input,
  Modal,
  Typography,
  message,
  theme,
} from 'antd';
import { useState } from 'react';
import { ConfirmModal, ErrorBanner, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { proposeCancelOrder } from '@/services/cancelApprovalService';
import { ServiceError } from '@/services/delay';
import type { RentalOrderRecord } from '@/types/handover';
import type { CancelRequestRecord } from '@/types/payment';
import { formatVndNumber } from '@/utils/string';

export interface ProposeCancelModalProps {
  open: boolean;
  callerId: string;
  order: RentalOrderRecord;
  onClose: () => void;
  onSuccess: (request: CancelRequestRecord) => void;
}

/**
 * 4.4.2 (SCR-4.4.2-01) – Modal Đề xuất hủy đơn:
 * - Mã đơn, trạng thái đơn, khách hàng và cọc giữ lịch hiển thị chỉ đọc.
 * - Ô Lý do (*) bắt buộc, tối đa 500 ký tự kèm bộ đếm 0/500.
 * - Đã nhập dữ liệu mà nhấn Quay lại / đóng → hỏi xác nhận thoát (AC 4.4.2 AC2.2).
 * - Nút Nguy hiểm "Gửi đề xuất", chặn bấm đúp.
 */
export function ProposeCancelModal({
  open,
  callerId,
  order,
  onClose,
  onSuccess,
}: ProposeCancelModalProps) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<{ reason: string }>();
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const resetAndClose = () => {
    form.resetFields();
    setBannerError(null);
    setExitConfirmOpen(false);
    onClose();
  };

  const handleRequestClose = () => {
    if (submitting) return;
    const currentReason = form.getFieldValue('reason') as string | undefined;
    if (currentReason && currentReason.trim().length > 0) {
      setExitConfirmOpen(true);
      return;
    }
    resetAndClose();
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setBannerError(null);

    let values: { reason: string };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSubmitting(true);
    try {
      const created = await proposeCancelOrder(callerId, order.id, values.reason);
      message.success(MESSAGES.cancelApproval.proposeSuccessToast);
      form.resetFields();
      setBannerError(null);
      onSuccess(created);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors?.reason) {
        form.setFields([{ name: 'reason', errors: [err.fieldErrors.reason] }]);
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        title={MESSAGES.cancelApproval.proposeModalTitle}
        onCancel={handleRequestClose}
        destroyOnHidden
        maskClosable={!submitting}
        width={580}
        footer={
          <Flex justify="end" gap={token.paddingSM}>
            <Button type="default" onClick={handleRequestClose} disabled={submitting}>
              {MESSAGES.common.back}
            </Button>
            <Button
              type="primary"
              danger
              loading={submitting}
              onClick={() => void handleSubmit()}
            >
              {MESSAGES.cancelApproval.proposeSubmitButton}
            </Button>
          </Flex>
        }
      >
        <Flex vertical gap={token.padding}>
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {MESSAGES.cancelApproval.proposeModalSubtitle}
          </Typography.Text>

          {bannerError && <ErrorBanner message={bannerError} />}

          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="Mã đơn">
              <Typography.Text strong>{order.orderCode}</Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <StatusTag status={order.status} />
            </Descriptions.Item>
            <Descriptions.Item label="Khách hàng">
              {order.customerName} ({order.customerCode})
            </Descriptions.Item>
            <Descriptions.Item label="Cọc giữ lịch">
              {formatVndNumber(order.scheduleDeposit)} đ
            </Descriptions.Item>
          </Descriptions>

          <Form form={form} layout="vertical" requiredMark>
            <Form.Item
              name="reason"
              label={MESSAGES.cancelApproval.proposeReasonLabel}
              rules={[
                {
                  validator: async (_, val: string | undefined) => {
                    const trimmed = (val ?? '').trim();
                    if (!trimmed) {
                      throw new Error(MESSAGES.cancelApproval.proposeReasonRequired);
                    }
                    if (trimmed.length > 500) {
                      throw new Error(MESSAGES.cancelApproval.proposeReasonMax);
                    }
                  },
                },
              ]}
              required
            >
              <Input.TextArea
                rows={4}
                maxLength={500}
                showCount
                placeholder={MESSAGES.cancelApproval.proposeReasonPlaceholder}
                disabled={submitting}
              />
            </Form.Item>
          </Form>
        </Flex>
      </Modal>

      <ConfirmModal
        open={exitConfirmOpen}
        title={MESSAGES.cancelApproval.unsavedExitTitle}
        confirmText="Có"
        cancelText="Không"
        danger
        onCancel={() => setExitConfirmOpen(false)}
        onConfirm={resetAndClose}
      >
        <Typography.Text>{MESSAGES.cancelApproval.unsavedExitContent}</Typography.Text>
      </ConfirmModal>
    </>
  );
}
