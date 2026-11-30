import {
  Button,
  Descriptions,
  Flex,
  Form,
  Image,
  Input,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
  message,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal, ErrorBanner, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { ServiceError } from '@/services/delay';
import {
  getReconciliationDetail,
  reconcileTransaction,
  type ReconciliationDetailResult,
} from '@/services/paymentService';
import type { RentalOrderRecord } from '@/types/handover';
import type { ReconciliationTransaction } from '@/types/payment';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface ReconcileTransactionModalProps {
  open: boolean;
  callerId: string;
  transactionId: string | null;
  canPerformReconciliation: boolean;
  onClose: () => void;
  onReconciled: (result: ReconciliationDetailResult) => void;
}

/**
 * 5.1.2 (SCR-5.1.2-02 & SCR-5.1.2-03) – Modal Chi tiết giao dịch & Xác nhận đối soát:
 * - Online bill: hiển thị ảnh bill (phóng to), thời điểm tải, số tiền cần thu, nội dung chuyển khoản đúng.
 * - Chuyển khoản tại quầy: hiển thị hình thức, người thu và thời gian thu thay cho ảnh bill.
 * - Chỉ Kế toán (canPerformReconciliation = true) mới thấy nút "Khớp" & "Không khớp".
 * - Chủ cửa hàng chỉ xem (read-only).
 */
export function ReconcileTransactionModal({
  open,
  callerId,
  transactionId,
  canPerformReconciliation,
  onClose,
  onReconciled,
}: ReconcileTransactionModalProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [form] = Form.useForm<{ note: string }>();

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [tx, setTx] = useState<ReconciliationTransaction | null>(null);
  const [order, setOrder] = useState<RentalOrderRecord | null>(null);

  const [matchConfirmOpen, setMatchConfirmOpen] = useState(false);
  const [mismatchMode, setMismatchMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!open || !transactionId) return;
    setLoading(true);
    setLoadError(null);
    setBannerError(null);
    setMismatchMode(false);
    setMatchConfirmOpen(false);
    form.resetFields();
    try {
      const res = await getReconciliationDetail(callerId, transactionId);
      setTx(res.transaction);
      setOrder(res.order);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [open, callerId, transactionId, form]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleClose = () => {
    if (submitting) return;
    setMismatchMode(false);
    setMatchConfirmOpen(false);
    setBannerError(null);
    form.resetFields();
    onClose();
  };

  const handleConfirmMatch = async () => {
    if (!tx || submitting) return;
    setSubmitting(true);
    setBannerError(null);
    try {
      const res = await reconcileTransaction(callerId, {
        transactionId: tx.id,
        result: 'MATCHED',
      });
      setMatchConfirmOpen(false);
      setTx(res.transaction);
      setOrder(res.order);
      message.success(MESSAGES.reconciliation.matchSuccessToast);
      onReconciled(res);
    } catch (err) {
      setMatchConfirmOpen(false);
      setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      void loadDetail();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmMismatch = async () => {
    if (!tx || submitting) return;
    setBannerError(null);
    let values: { note: string };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSubmitting(true);
    try {
      const res = await reconcileTransaction(callerId, {
        transactionId: tx.id,
        result: 'MISMATCHED',
        note: values.note,
      });
      setMismatchMode(false);
      setTx(res.transaction);
      setOrder(res.order);
      message.success(MESSAGES.reconciliation.mismatchSuccessToast);
      onReconciled(res);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors?.note) {
        form.setFields([{ name: 'note', errors: [err.fieldErrors.note] }]);
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const canActOnTransaction =
    canPerformReconciliation && tx !== null && tx.status !== 'MATCHED';

  const statusBg =
    tx?.status === 'MATCHED'
      ? token.colorSuccess
      : tx?.status === 'MISMATCHED'
        ? token.colorError
        : token.colorWarning;
  const statusFg = tx?.status === 'PENDING' ? token.colorText : token.colorBgContainer;

  const renderFooter = () => {
    if (!canActOnTransaction) {
      return (
        <Button type="default" onClick={handleClose}>
          {MESSAGES.common.close}
        </Button>
      );
    }

    if (mismatchMode) {
      return (
        <Flex justify="end" gap={token.paddingSM}>
          <Button
            type="default"
            disabled={submitting}
            onClick={() => {
              form.resetFields();
              setMismatchMode(false);
            }}
          >
            {MESSAGES.common.cancel}
          </Button>
          <Button
            type="primary"
            loading={submitting}
            onClick={() => void handleConfirmMismatch()}
          >
            {MESSAGES.reconciliation.mismatchConfirmButton}
          </Button>
        </Flex>
      );
    }

    return (
      <Flex justify="space-between" align="center" wrap gap={token.paddingSM}>
        <Button type="default" onClick={handleClose}>
          {MESSAGES.common.close}
        </Button>
        <Space>
          <Button
            type="default"
            onClick={() => {
              form.setFieldsValue({ note: tx.note ?? '' });
              setBannerError(null);
              setMismatchMode(true);
            }}
          >
            {MESSAGES.reconciliation.mismatchButton}
          </Button>
          <Button type="primary" onClick={() => setMatchConfirmOpen(true)}>
            {MESSAGES.reconciliation.matchButton}
          </Button>
        </Space>
      </Flex>
    );
  };

  return (
    <>
      <Modal
        open={open}
        title={MESSAGES.reconciliation.detailModalTitle}
        onCancel={handleClose}
        destroyOnHidden
        maskClosable={!submitting}
        width={680}
        footer={renderFooter()}
      >
        {loading ? (
          <Flex align="center" justify="center" style={{ minHeight: 160 }}>
            <Spin />
          </Flex>
        ) : loadError || !tx || !order ? (
          <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />
        ) : (
          <Flex vertical gap={token.padding}>
            {bannerError && <ErrorBanner message={bannerError} />}

            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="Mã đơn">
                <Button
                  type="link"
                  style={{ padding: 0, height: 'auto', fontWeight: 600 }}
                  onClick={() => {
                    handleClose();
                    navigate(`/admin/orders/${order.id}`);
                  }}
                >
                  {order.orderCode}
                </Button>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái đơn">
                <StatusTag status={order.status} />
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.reconciliation.expectedAmountLabel}>
                <Typography.Text strong style={{ color: token.colorPrimary }}>
                  {formatVndNumber(tx.expectedAmount)} đ
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.reconciliation.transferContentLabel}>
                <Typography.Text strong>{tx.transferContent}</Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái đối soát">
                <Tag
                  style={{
                    marginInlineEnd: 0,
                    backgroundColor: statusBg,
                    color: statusFg,
                    border: 'none',
                    fontWeight: 600,
                  }}
                >
                  {MESSAGES.reconciliation.statusLabels[tx.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Nguồn giao dịch">
                {tx.source === 'ONLINE_BILL'
                  ? 'Bill chuyển khoản trực tuyến'
                  : MESSAGES.reconciliation.sourceCounterLabel}
              </Descriptions.Item>

              {tx.source === 'ONLINE_BILL' ? (
                <Descriptions.Item label={MESSAGES.deposit.billUploadedAtLabel} span={2}>
                  {tx.billUploadedAt ? formatDateTime(tx.billUploadedAt) : '—'}
                </Descriptions.Item>
              ) : (
                <>
                  <Descriptions.Item label={MESSAGES.payments.methodLabel}>
                    {tx.paymentMethod
                      ? MESSAGES.payments.methodLabels[tx.paymentMethod]
                      : MESSAGES.payments.methodLabels.BANK_TRANSFER}
                  </Descriptions.Item>
                  <Descriptions.Item label={MESSAGES.payments.collectorLabel}>
                    {tx.collectedByStaffName ?? '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label={MESSAGES.payments.collectedAtLabel} span={2}>
                    {tx.collectedAt ? formatDateTime(tx.collectedAt) : '—'}
                  </Descriptions.Item>
                </>
              )}

              {tx.reconciledByStaffName && (
                <>
                  <Descriptions.Item label={MESSAGES.reconciliation.reconciledByLabel}>
                    {tx.reconciledByStaffName} ({tx.reconciledByStaffCode})
                  </Descriptions.Item>
                  <Descriptions.Item label={MESSAGES.reconciliation.reconciledAtLabel}>
                    {tx.reconciledAt ? formatDateTime(tx.reconciledAt) : '—'}
                  </Descriptions.Item>
                </>
              )}

              {tx.note && (
                <Descriptions.Item label={MESSAGES.reconciliation.noteDisplayLabel} span={2}>
                  <Typography.Text type="danger">{tx.note}</Typography.Text>
                </Descriptions.Item>
              )}
            </Descriptions>

            {tx.source === 'ONLINE_BILL' && tx.billImageUrl && (
              <Flex vertical gap={token.paddingXS}>
                <Typography.Text strong>Ảnh bill khách tải lên (bấm để phóng to):</Typography.Text>
                <Image
                  src={tx.billImageUrl}
                  alt={`Bill đơn ${tx.orderCode}`}
                  width={260}
                  style={{
                    borderRadius: token.borderRadius,
                    border: `1px solid ${token.colorBorder}`,
                  }}
                />
              </Flex>
            )}

            {canActOnTransaction && mismatchMode && (
              <Form form={form} layout="vertical" requiredMark>
                <Form.Item
                  name="note"
                  label={MESSAGES.reconciliation.mismatchNoteLabel}
                  required
                  rules={[
                    {
                      validator: async (_, val: string | undefined) => {
                        const trimmed = (val ?? '').trim();
                        if (!trimmed) {
                          throw new Error(MESSAGES.reconciliation.mismatchNoteRequired);
                        }
                        if (trimmed.length > 500) {
                          throw new Error(MESSAGES.reconciliation.mismatchNoteMax);
                        }
                      },
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={3}
                    maxLength={500}
                    showCount
                    placeholder={MESSAGES.reconciliation.mismatchNotePlaceholder}
                    disabled={submitting}
                  />
                </Form.Item>
              </Form>
            )}
          </Flex>
        )}
      </Modal>

      <ConfirmModal
        open={matchConfirmOpen}
        title={MESSAGES.reconciliation.matchConfirmTitle}
        confirmText={MESSAGES.common.confirm}
        cancelText={MESSAGES.common.cancel}
        loading={submitting}
        onCancel={() => setMatchConfirmOpen(false)}
        onConfirm={() => void handleConfirmMatch()}
      >
        <Typography.Text>{MESSAGES.reconciliation.matchConfirmContent}</Typography.Text>
      </ConfirmModal>
    </>
  );
}
