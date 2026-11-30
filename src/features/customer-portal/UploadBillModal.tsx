import { Button, Flex, Image, Modal, Typography, Upload, message, theme } from 'antd';
import type { UploadProps } from 'antd';
import { CloseOutlined, UploadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import { uploadOrderBill, validateBillFileMeta } from '@/services/depositService';
import type { RentalOrderRecord } from '@/types/handover';

export interface UploadBillModalProps {
  open: boolean;
  customerId: string;
  orderId: string;
  orderCode: string;
  onClose: () => void;
  onSuccess: (updatedOrder: RentalOrderRecord) => void;
  onStateRejected: () => void;
}

interface SelectedBillFile {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.readAsDataURL(file);
  });
}

/**
 * 4.2.4 (SCR-4.2.4-01 & SCR-4.2.4-02) – Modal Tải bill chuyển khoản phía Khách:
 * - Nhận 1 ảnh JPG hoặc PNG tối đa 5 MB, hiển thị xem trước + tên file + nút bỏ chọn (X).
 * - Nút "Gửi bill" vô hiệu khi chưa chọn file; khóa khi đang gửi để chống bấm đúp.
 * - Lỗi định dạng/dung lượng hiển thị chữ đỏ ngay dưới khung chọn file; lỗi trạng thái đơn hiển thị ErrorBanner đầu modal.
 */
export function UploadBillModal({
  open,
  customerId,
  orderId,
  orderCode,
  onClose,
  onSuccess,
  onStateRejected,
}: UploadBillModalProps) {
  const { token } = theme.useToken();
  const [selectedFile, setSelectedFile] = useState<SelectedBillFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetState = () => {
    setSelectedFile(null);
    setFileError(null);
    setBannerError(null);
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    resetState();
    onClose();
  };

  const handleBeforeUpload: UploadProps['beforeUpload'] = (file) => {
    setBannerError(null);
    const err = validateBillFileMeta({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (err) {
      setFileError(err);
      setSelectedFile(null);
      return Upload.LIST_IGNORE;
    }

    setFileError(null);
    void readFileAsDataUrl(file)
      .then((dataUrl) => {
        setSelectedFile({
          fileName: file.name,
          mimeType: file.type || 'image/jpeg',
          sizeBytes: file.size,
          dataUrl,
        });
      })
      .catch(() => {
        setFileError(MESSAGES.deposit.fileInvalidError);
      });

    return false;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!selectedFile) {
      setFileError(MESSAGES.deposit.fileRequiredError);
      return;
    }

    setSubmitting(true);
    setFileError(null);
    setBannerError(null);

    try {
      const updated = await uploadOrderBill(customerId, orderId, selectedFile);
      message.success(MESSAGES.deposit.uploadSuccessToast);
      resetState();
      onSuccess(updated);
    } catch (err) {
      if (err instanceof ServiceError && err.code === 'VALIDATION') {
        setFileError(err.message);
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
        onStateRejected();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={`${MESSAGES.deposit.uploadModalTitle} · ${orderCode}`}
      onCancel={handleClose}
      destroyOnHidden
      maskClosable={!submitting}
      footer={
        <Flex justify="end" gap={token.paddingSM}>
          <Button type="default" onClick={handleClose} disabled={submitting}>
            {MESSAGES.common.cancel}
          </Button>
          <Button
            type="primary"
            onClick={() => void handleSubmit()}
            disabled={!selectedFile}
            loading={submitting}
          >
            {MESSAGES.deposit.submitBillButton}
          </Button>
        </Flex>
      }
    >
      <Flex vertical gap={token.padding}>
        {bannerError && <ErrorBanner message={bannerError} />}

        <Flex vertical gap={token.paddingXS}>
          <Typography.Text strong>
            {MESSAGES.deposit.uploadFieldLabel}{' '}
            <span style={{ color: token.colorError }}>*</span>
          </Typography.Text>

          {!selectedFile ? (
            <Upload
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              showUploadList={false}
              maxCount={1}
              beforeUpload={handleBeforeUpload}
              disabled={submitting}
            >
              <Flex
                vertical
                align="center"
                justify="center"
                gap={token.paddingXS}
                style={{
                  width: '100%',
                  minWidth: 320,
                  padding: token.paddingLG,
                  borderRadius: token.borderRadius,
                  border: `1px dashed ${fileError ? token.colorError : token.colorBorder}`,
                  backgroundColor: token.colorBgLayout,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                }}
              >
                <UploadOutlined style={{ fontSize: 24, color: token.colorPrimary }} />
                <Typography.Text strong style={{ color: token.colorPrimary }}>
                  {MESSAGES.deposit.chooseFileButton}
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                  {MESSAGES.deposit.uploadHint}
                </Typography.Text>
              </Flex>
            </Upload>
          ) : (
            <Flex
              align="center"
              justify="space-between"
              gap={token.paddingSM}
              style={{
                padding: token.paddingSM,
                borderRadius: token.borderRadius,
                border: `1px solid ${token.colorBorder}`,
                backgroundColor: token.colorBgLayout,
              }}
            >
              <Flex align="center" gap={token.paddingSM}>
                <Image
                  src={selectedFile.dataUrl}
                  alt={selectedFile.fileName}
                  width={72}
                  height={72}
                  style={{
                    objectFit: 'cover',
                    borderRadius: token.borderRadius,
                  }}
                />
                <Flex vertical>
                  <Typography.Text strong>{selectedFile.fileName}</Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                    {(selectedFile.sizeBytes / 1024).toFixed(0)} KB
                  </Typography.Text>
                </Flex>
              </Flex>

              <Button
                type="text"
                icon={<CloseOutlined />}
                aria-label="Bỏ file đã chọn"
                disabled={submitting}
                onClick={() => {
                  setSelectedFile(null);
                  setFileError(null);
                }}
              />
            </Flex>
          )}

          {fileError && (
            <Typography.Text type="danger" style={{ fontSize: token.fontSizeSM }}>
              {fileError}
            </Typography.Text>
          )}
        </Flex>
      </Flex>
    </Modal>
  );
}
