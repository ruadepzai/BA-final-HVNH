import { Button, Flex, InputNumber, Modal, Typography, theme } from 'antd';
import { useEffect, useState } from 'react';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { moveProcessingToReady } from '@/services/careService';
import { ServiceError } from '@/services/delay';
import type { InventoryRowView } from '@/types/costume';

export interface MoveToReadyModalProps {
  open: boolean;
  item: InventoryRowView | null;
  onClose: (didUpdate: boolean) => void;
}

/**
 * 3.2.1 – Popup "Chuyển sang Sẵn sàng" (chỉ NV Kho & Trưởng BP Kho):
 * - Mặc định điền sẵn 1; validate 1 <= N <= SL đang xử lý.
 * - Thành công: hiển thị khung thông báo viền trái xanh ngay trong popup, khóa ô nhập,
 *   đổi cụm nút thành "Đóng"; đóng popup sẽ làm mới danh sách bên ngoài.
 */
export function MoveToReadyModal({ open, item, onClose }: MoveToReadyModalProps) {
  const { token } = theme.useToken();
  const { staffUser } = useAuth();
  const [quantity, setQuantity] = useState<number | null>(1);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    movedQuantity: number;
    size: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setQuantity(1);
      setFieldError(null);
      setBannerError(null);
      setSuccessInfo(null);
    }
  }, [open, item?.id]);

  if (!item) return null;

  const isCompleted = Boolean(successInfo);

  const handleClose = () => {
    onClose(isCompleted);
  };

  const handleConfirm = async () => {
    if (!staffUser) return;
    setFieldError(null);
    setBannerError(null);

    if (quantity === null || !Number.isInteger(quantity) || quantity <= 0) {
      setFieldError(MESSAGES.care.modal.invalidQuantityError(item.processing));
      return;
    }

    if (quantity > item.processing) {
      setFieldError(MESSAGES.care.modal.exceedError(item.processing));
      return;
    }

    setSubmitting(true);
    try {
      const res = await moveProcessingToReady(staffUser.id, item.id, quantity);
      setSuccessInfo({
        movedQuantity: res.movedQuantity,
        size: res.size,
      });
    } catch (err) {
      if (err instanceof ServiceError) {
        if (err.fieldErrors?.quantity) {
          setFieldError(err.fieldErrors.quantity);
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

  return (
    <Modal
      open={open}
      title={MESSAGES.care.modal.title}
      onCancel={handleClose}
      destroyOnHidden
      width={480}
      footer={
        isCompleted ? (
          <Flex justify="end">
            <Button type="primary" onClick={handleClose}>
              {MESSAGES.common.close}
            </Button>
          </Flex>
        ) : (
          <Flex justify="end" gap={token.paddingSM}>
            <Button type="default" onClick={handleClose} disabled={submitting}>
              {MESSAGES.common.cancel}
            </Button>
            <Button
              type="primary"
              loading={submitting}
              onClick={() => void handleConfirm()}
            >
              {MESSAGES.care.modal.confirmButton}
            </Button>
          </Flex>
        )
      }
    >
      <Flex vertical gap={token.padding} style={{ marginTop: token.paddingSM }}>
        <Typography.Text strong>
          {item.costumeName} · Size {item.size}
        </Typography.Text>

        {/* Thẻ chỉ đọc Số lượng đang xử lý */}
        <Flex
          align="center"
          justify="space-between"
          style={{
            padding: `${token.paddingSM}px ${token.padding}px`,
            borderRadius: token.borderRadius,
            backgroundColor: token.colorBgContainerDisabled,
          }}
        >
          <Typography.Text type="secondary">
            {MESSAGES.care.modal.processingCountLabel}
          </Typography.Text>
          <Typography.Text strong>{item.processing} bộ</Typography.Text>
        </Flex>

        {bannerError && <ErrorBanner message={bannerError} />}

        {/* Ô nhập Số lượng chuyển * */}
        <div>
          <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
            {MESSAGES.care.modal.quantityLabel}{' '}
            <Typography.Text type="danger">*</Typography.Text>
          </Typography.Text>
          <InputNumber<number>
            value={quantity}
            disabled={isCompleted || submitting}
            precision={0}
            status={fieldError ? 'error' : undefined}
            onChange={(val) => {
              setQuantity(val);
              setFieldError(null);
            }}
            style={{ width: '100%' }}
          />
          {fieldError ? (
            <Typography.Text
              type="danger"
              style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
            >
              {fieldError}
            </Typography.Text>
          ) : (
            <Typography.Text
              type="secondary"
              style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
            >
              {MESSAGES.care.modal.quantityHint}
            </Typography.Text>
          )}
        </div>

        {/* Khung thông báo thành công ngay trên popup theo AC 3.2.1 AC5.2 */}
        {successInfo && (
          <div
            role="status"
            style={{
              padding: `${token.paddingSM}px ${token.padding}px`,
              borderRadius: token.borderRadius,
              backgroundColor: token.colorPrimaryBg,
              borderLeft: `4px solid ${token.colorPrimary}`,
              color: token.colorPrimary,
              fontWeight: 500,
            }}
          >
            {MESSAGES.care.modal.successMessage(
              successInfo.movedQuantity,
              successInfo.size,
            )}
          </div>
        )}
      </Flex>
    </Modal>
  );
}
