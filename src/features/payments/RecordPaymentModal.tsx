import {
  Alert,
  Button,
  Descriptions,
  Flex,
  Form,
  Input,
  Modal,
  Select,
  Typography,
  message,
  theme,
} from 'antd';
import { useState } from 'react';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import {
  recordOrderPayment,
  type RecordPaymentResult,
} from '@/services/paymentService';
import type { RentalOrderRecord } from '@/types/handover';
import type { PaymentMethod } from '@/types/payment';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface RecordPaymentModalProps {
  open: boolean;
  callerId: string;
  collectorDisplayName: string;
  order: RentalOrderRecord;
  onClose: () => void;
  onSuccess: (result: RecordPaymentResult) => void;
}

interface RecordPaymentFormValues {
  amountText: string;
  method?: PaymentMethod;
}

function parseStrictAmountText(raw: string): {
  value: number | null;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { value: null, error: MESSAGES.payments.amountRequired };
  }
  // Cho phép nhập dấu chấm ngăn nghìn hoặc số nguyên; từ chối dấu phẩy thập phân / chữ cái
  const normalized = trimmed.replace(/\./g, '');
  if (!/^-?\d+$/.test(normalized)) {
    return { value: null, error: MESSAGES.payments.amountInvalid };
  }
  const num = Number(normalized);
  if (!Number.isSafeInteger(num)) {
    return { value: null, error: MESSAGES.payments.amountInvalid };
  }
  if (num <= 0) {
    return { value: null, error: MESSAGES.payments.amountMustBePositive };
  }
  return { value: num, error: null };
}

/**
 * 5.1.1 (SCR-5.1.1-01) – Modal Ghi nhận khoản thu:
 * - Số còn phải thanh toán chỉ đọc để đối chiếu.
 * - Ô Số tiền (*) bắt buộc: số nguyên > 0, ≤ số còn phải thanh toán.
 * - Dropdown Hình thức thanh toán (*) bắt buộc: Tiền mặt hoặc Chuyển khoản.
 * - Thời gian thu và Người thu tự động, chỉ đọc (nền #E9E9E9 qua token.colorBgContainerDisabled).
 */
export function RecordPaymentModal({
  open,
  callerId,
  collectorDisplayName,
  order,
  onClose,
  onSuccess,
}: RecordPaymentModalProps) {
  const { token } = theme.useToken();
  const [form] = Form.useForm<RecordPaymentFormValues>();
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClose = () => {
    if (submitting) return;
    form.resetFields();
    setBannerError(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setBannerError(null);

    let values: RecordPaymentFormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    const parsed = parseStrictAmountText(values.amountText ?? '');
    if (parsed.error || parsed.value === null) {
      form.setFields([{ name: 'amountText', errors: [parsed.error ?? MESSAGES.payments.amountInvalid] }]);
      return;
    }

    if (!values.method) {
      form.setFields([{ name: 'method', errors: [MESSAGES.payments.methodRequired] }]);
      return;
    }

    setSubmitting(true);
    try {
      const result = await recordOrderPayment(callerId, {
        orderId: order.id,
        amount: parsed.value,
        method: values.method,
      });
      message.success(MESSAGES.payments.successToast);
      form.resetFields();
      setBannerError(null);
      onSuccess(result);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields: Array<{ name: keyof RecordPaymentFormValues; errors: string[] }> = [];
        if (err.fieldErrors.amount) {
          fields.push({ name: 'amountText', errors: [err.fieldErrors.amount] });
        }
        if (err.fieldErrors.method) {
          fields.push({ name: 'method', errors: [err.fieldErrors.method] });
        }
        if (fields.length > 0) {
          form.setFields(fields);
        } else {
          setBannerError(err.message);
        }
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isCounterPreorderDeposit =
    order.orderType === 'COUNTER_PREORDER' && order.status === 'PENDING_DEPOSIT';

  return (
    <Modal
      open={open}
      title={`${MESSAGES.payments.modalTitle} · ${order.orderCode}`}
      onCancel={handleClose}
      destroyOnHidden
      maskClosable={!submitting}
      width={540}
      footer={
        <Flex justify="end" gap={token.paddingSM}>
          <Button type="default" onClick={handleClose} disabled={submitting}>
            {MESSAGES.common.cancel}
          </Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={() => void handleSubmit()}
          >
            {MESSAGES.payments.submitButton}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={token.padding}>
        {bannerError && <ErrorBanner message={bannerError} />}

        <Descriptions column={1} bordered size="small">
          <Descriptions.Item label={MESSAGES.payments.remainingLabel}>
            <Typography.Text strong style={{ color: token.colorPrimary }}>
              {formatVndNumber(order.remainingAmount)} đ
            </Typography.Text>
          </Descriptions.Item>
          {isCounterPreorderDeposit && (
            <Descriptions.Item label={MESSAGES.orders.pricing.scheduleDeposit}>
              <Typography.Text strong>
                {formatVndNumber(order.scheduleDeposit)} đ
              </Typography.Text>
            </Descriptions.Item>
          )}
        </Descriptions>

        {isCounterPreorderDeposit && (
          <Alert
            type="info"
            showIcon
            title={`Đơn đặt trước tại quầy: ghi nhận đủ cọc giữ lịch (${formatVndNumber(order.scheduleDeposit)} đ) hệ thống sẽ tự chuyển đơn sang Đã đặt.`}
          />
        )}

        <Form form={form} layout="vertical" requiredMark>
          <Form.Item
            name="amountText"
            label={MESSAGES.payments.amountLabel}
            required
            rules={[
              {
                validator: async (_, val: string | undefined) => {
                  const parsed = parseStrictAmountText(val ?? '');
                  if (parsed.error || parsed.value === null) {
                    throw new Error(parsed.error ?? MESSAGES.payments.amountInvalid);
                  }
                  if (parsed.value > order.remainingAmount) {
                    throw new Error(MESSAGES.payments.amountExceedsRemaining);
                  }
                },
              },
            ]}
          >
            <Input
              placeholder={MESSAGES.payments.amountPlaceholder}
              suffix="đ"
              disabled={submitting}
            />
          </Form.Item>

          <Form.Item
            name="method"
            label={MESSAGES.payments.methodLabel}
            required
            rules={[
              {
                required: true,
                message: MESSAGES.payments.methodRequired,
              },
            ]}
          >
            <Select
              placeholder={MESSAGES.payments.methodPlaceholder}
              disabled={submitting}
              options={[
                { value: 'CASH', label: MESSAGES.payments.methodLabels.CASH },
                {
                  value: 'BANK_TRANSFER',
                  label: MESSAGES.payments.methodLabels.BANK_TRANSFER,
                },
              ]}
            />
          </Form.Item>

          <Form.Item label={MESSAGES.payments.collectedAtLabel}>
            <Input
              value={formatDateTime(new Date().toISOString())}
              readOnly
              style={{
                backgroundColor: token.colorBgContainerDisabled,
                color: token.colorTextSecondary,
              }}
            />
          </Form.Item>

          <Form.Item label={MESSAGES.payments.collectorLabel} style={{ marginBottom: 0 }}>
            <Input
              value={collectorDisplayName}
              readOnly
              style={{
                backgroundColor: token.colorBgContainerDisabled,
                color: token.colorTextSecondary,
              }}
            />
          </Form.Item>
        </Form>
      </Flex>
    </Modal>
  );
}
