import {
  Alert,
  Button,
  Descriptions,
  Flex,
  Modal,
  Space,
  Typography,
  message,
  theme,
} from 'antd';
import { CheckOutlined, CopyOutlined, ReloadOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { ConfirmModal } from '@/components';
import { MESSAGES } from '@/constants/messages';
import type { TempPasswordResult } from '@/types/staff';
import { formatDateTime } from '@/utils/date';

export interface TempPasswordModalProps {
  open: boolean;
  mode: 'created' | 'issued';
  result: TempPasswordResult | null;
  reissueLoading?: boolean;
  onReissueRequest?: () => void;
  onClose: () => void;
}

/**
 * Cửa sổ hiển thị mật khẩu tạm một lần theo AC 1.2.1 (mục 5–6) & AC 1.2.6 (mục 5–6):
 * - Chỉ đóng khi bấm nút Đóng, KHÔNG đóng khi bấm ra ngoài (maskClosable=false, closable=false).
 * - Nếu chưa bấm Sao chép, khi bấm Đóng sẽ hiện hộp xác nhận:
 *   "Mật khẩu sẽ không xem lại được. Bạn đã ghi lại chưa?" với 2 nút "Quay lại" và "Đã ghi lại".
 */
export function TempPasswordModal({
  open,
  mode,
  result,
  reissueLoading = false,
  onReissueRequest,
  onClose,
}: TempPasswordModalProps) {
  const { token } = theme.useToken();
  const [hasCopied, setHasCopied] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  // Mỗi lần có mật khẩu tạm mới (ví dụ sau khi Cấp lại), đặt lại trạng thái chưa sao chép
  useEffect(() => {
    setHasCopied(false);
    setConfirmCloseOpen(false);
  }, [result?.tempPassword, open]);

  if (!result) return null;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(result.tempPassword);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = result.tempPassword;
        tempInput.style.position = 'fixed';
        tempInput.style.opacity = '0';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setHasCopied(true);
      message.success(MESSAGES.common.copied);
    } catch {
      message.warning(MESSAGES.common.copyFailed);
    }
  };

  const handleCloseClick = () => {
    if (!hasCopied) {
      setConfirmCloseOpen(true);
      return;
    }
    onClose();
  };

  const title =
    mode === 'created'
      ? MESSAGES.staff.tempPassword.createdTitle
      : MESSAGES.staff.tempPassword.issuedTitle;

  return (
    <>
      <Modal
        open={open}
        title={title}
        closable={false}
        maskClosable={false}
        keyboard={false}
        width={540}
        footer={
          <Flex justify="space-between" align="center" wrap gap={token.paddingSM}>
            <div>
              {mode === 'issued' && onReissueRequest && (
                <Button
                  type="default"
                  icon={<ReloadOutlined />}
                  loading={reissueLoading}
                  onClick={onReissueRequest}
                >
                  {MESSAGES.staff.tempPassword.reissueButton}
                </Button>
              )}
            </div>

            <Button type="primary" onClick={handleCloseClick}>
              {MESSAGES.common.close}
            </Button>
          </Flex>
        }
      >
        <Flex vertical gap={token.padding}>
          <Alert
            type="warning"
            showIcon
            title={MESSAGES.staff.tempPassword.oneTimeNotice}
          />

          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label={MESSAGES.staff.columns.employeeCode}>
              <Typography.Text strong>{result.employeeCode}</Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.staff.columns.fullName}>
              {result.fullName}
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.staff.tempPassword.loginPhoneLabel}>
              {result.phone}
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.staff.tempPassword.tempPasswordLabel}>
              <Space align="center">
                <Typography.Text
                  strong
                  code
                  style={{ fontSize: token.fontSizeHeading4, letterSpacing: '0.06em' }}
                >
                  {result.tempPassword}
                </Typography.Text>
                <Button
                  size="small"
                  type={hasCopied ? 'default' : 'primary'}
                  icon={hasCopied ? <CheckOutlined /> : <CopyOutlined />}
                  onClick={() => void handleCopy()}
                >
                  {hasCopied ? MESSAGES.common.copied : MESSAGES.common.copy}
                </Button>
              </Space>
            </Descriptions.Item>
            {result.expiresAt && (
              <Descriptions.Item label={MESSAGES.staff.tempPassword.expiresAtLabel}>
                {formatDateTime(result.expiresAt)}
              </Descriptions.Item>
            )}
          </Descriptions>

          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {MESSAGES.staff.tempPassword.mustChangeHint}
          </Typography.Text>
        </Flex>
      </Modal>

      <ConfirmModal
        open={confirmCloseOpen}
        title={MESSAGES.staff.tempPassword.closeConfirmTitle}
        confirmText={MESSAGES.staff.tempPassword.closeConfirmDone}
        cancelText={MESSAGES.staff.tempPassword.closeConfirmBack}
        maskClosable={false}
        onCancel={() => setConfirmCloseOpen(false)}
        onConfirm={() => {
          setConfirmCloseOpen(false);
          onClose();
        }}
      >
        <Typography.Text>{MESSAGES.staff.tempPassword.closeConfirmMessage}</Typography.Text>
      </ConfirmModal>
    </>
  );
}
