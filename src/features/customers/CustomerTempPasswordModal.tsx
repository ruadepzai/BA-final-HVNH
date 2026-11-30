import { Alert, Button, Flex, Input, Modal, Typography, message, theme } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import {
  issueCustomerTempPassword,
  type IssueCustomerTempPasswordResult,
} from '@/services/customerAdminService';

export interface CustomerTempPasswordModalProps {
  open: boolean;
  callerId: string;
  customerId: string;
  customerCode: string;
  customerName: string;
  onClose: () => void;
  onIssued: () => void;
}

/**
 * 1.1.8 (AC 1.1.7 – SCR-1.1.7-01) – Modal 2 bước Cấp mật khẩu tạm cho tài khoản khách:
 * - Bước 1 (Xác nhận): "Bạn có chắc chắn muốn cấp mật khẩu tạm cho khách [Mã khách – Họ và tên]?" với nút "Hủy", "Đồng ý".
 * - Bước 2 (Kết quả): hiển thị mật khẩu tạm 1 lần duy nhất kèm nút "Sao chép", lưu ý "Mật khẩu chỉ hiển thị một lần. Khách bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo." và nút "Đóng".
 */
export function CustomerTempPasswordModal({
  open,
  callerId,
  customerId,
  customerCode,
  customerName,
  onClose,
  onIssued,
}: CustomerTempPasswordModalProps) {
  const { token } = theme.useToken();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IssueCustomerTempPasswordResult | null>(null);

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    setResult(null);
    onClose();
  };

  const handleConfirmIssue = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const issued = await issueCustomerTempPassword(callerId, customerId);
      setResult(issued);
      message.success(MESSAGES.customersAdmin.issueTempSuccessToast);
      onIssued();
    } catch (err) {
      setError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.tempPassword);
      message.success('Đã sao chép mật khẩu tạm.');
    } catch {
      message.info('Vui lòng chọn và sao chép thủ công mật khẩu tạm.');
    }
  };

  return (
    <Modal
      open={open}
      title={
        result
          ? MESSAGES.customersAdmin.issueTempResultTitle
          : MESSAGES.customersAdmin.issueTempConfirmTitle
      }
      onCancel={handleClose}
      destroyOnHidden
      maskClosable={!submitting && !result}
      footer={
        result ? (
          <Flex justify="end">
            <Button type="primary" onClick={handleClose}>
              {MESSAGES.common.close}
            </Button>
          </Flex>
        ) : (
          <Flex justify="end" gap={token.paddingSM}>
            <Button type="default" disabled={submitting} onClick={handleClose}>
              {MESSAGES.common.cancel}
            </Button>
            <Button
              type="primary"
              loading={submitting}
              onClick={() => void handleConfirmIssue()}
            >
              {MESSAGES.customersAdmin.issueTempConfirmOk}
            </Button>
          </Flex>
        )
      }
    >
      <Flex vertical gap={token.padding}>
        {error && <ErrorBanner message={error} />}

        {!result ? (
          <Typography.Text>
            {MESSAGES.customersAdmin.issueTempConfirmContent(customerCode, customerName)}
          </Typography.Text>
        ) : (
          <Flex vertical gap={token.paddingSM}>
            <Typography.Text>
              Khách hàng:{' '}
              <strong>
                {result.customerCode} – {result.customerName}
              </strong>
            </Typography.Text>

            <Flex gap={token.paddingSM}>
              <Input
                value={result.tempPassword}
                readOnly
                style={{
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  backgroundColor: token.colorBgContainerDisabled,
                  color: token.colorText,
                }}
              />
              <Button icon={<CopyOutlined />} onClick={() => void handleCopy()}>
                {MESSAGES.common.copy}
              </Button>
            </Flex>

            <Alert
              type="warning"
              showIcon
              title={MESSAGES.customersAdmin.issueTempResultNote}
            />
          </Flex>
        )}
      </Flex>
    </Modal>
  );
}
