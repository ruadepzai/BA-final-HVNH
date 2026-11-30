import {
  Alert,
  Button,
  Descriptions,
  Flex,
  Form,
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
import { ErrorBanner, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import {
  getCancelRequestDetail,
  reviewCancelRequest,
} from '@/services/cancelApprovalService';
import { ServiceError } from '@/services/delay';
import type { RentalOrderRecord } from '@/types/handover';
import type { CancelRequestRecord } from '@/types/payment';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

export interface CancelRequestDetailModalProps {
  open: boolean;
  callerId: string;
  requestId: string | null;
  initialAction?: 'VIEW' | 'APPROVE' | 'REJECT';
  onClose: () => void;
  onProcessed: (updatedRequest: CancelRequestRecord, updatedOrder: RentalOrderRecord) => void;
}

/**
 * 4.4.3 (SCR-4.4.3-02 & SCR-4.4.3-03) – Modal Chi tiết & Duyệt / Từ chối yêu cầu hủy đơn:
 * - Chủ cửa hàng và Trưởng bộ phận Kinh doanh xử lý theo nguyên tắc xem trước duyệt trước.
 * - Duyệt hủy: cảnh báo hậu quả, bắt buộc Lý do duyệt (*) ≤ 500 ký tự, và bắt buộc Ghi chú xử lý cọc (*) nếu đơn đã thu cọc (docs/04 STT 51–52), nút Nguy hiểm "Xác nhận duyệt".
 * - Từ chối: bắt buộc Lý do từ chối (*) ≤ 500 ký tự, nút "Xác nhận từ chối".
 * - Xử lý trùng bởi người khác → hiện ErrorBanner "Yêu cầu đã được xử lý."
 */
export function CancelRequestDetailModal({
  open,
  callerId,
  requestId,
  initialAction = 'VIEW',
  onClose,
  onProcessed,
}: CancelRequestDetailModalProps) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const [form] = Form.useForm<{ reviewReason: string; depositHandlingNote?: string }>();

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [request, setRequest] = useState<CancelRequestRecord | null>(null);
  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [actionMode, setActionMode] = useState<'VIEW' | 'APPROVE' | 'REJECT'>('VIEW');
  const [submitting, setSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!open || !requestId) return;
    setLoading(true);
    setLoadError(null);
    setBannerError(null);
    form.resetFields();
    try {
      const res = await getCancelRequestDetail(callerId, requestId);
      setRequest(res.request);
      setOrder(res.order);
      setActionMode(res.request.status === 'PENDING' ? initialAction : 'VIEW');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [open, callerId, requestId, initialAction, form]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleClose = () => {
    if (submitting) return;
    form.resetFields();
    setBannerError(null);
    setActionMode('VIEW');
    onClose();
  };

  const handleSubmitDecision = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!request || submitting) return;
    setBannerError(null);

    let values: { reviewReason: string; depositHandlingNote?: string };
    try {
      values = await form.validateFields();
    } catch {
      return;
    }

    setSubmitting(true);
    try {
      const res = await reviewCancelRequest(callerId, {
        requestId: request.id,
        decision,
        reviewReason: values.reviewReason,
        depositHandlingNote: values.depositHandlingNote,
      });
      message.success(
        decision === 'APPROVED'
          ? MESSAGES.cancelApproval.approveSuccessToast
          : MESSAGES.cancelApproval.rejectSuccessToast,
      );
      setRequest(res.request);
      setOrder(res.order);
      setActionMode('VIEW');
      onProcessed(res.request, res.order);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors) {
        const fields = Object.entries(err.fieldErrors).map(([name, error]) => ({
          name: name as 'reviewReason' | 'depositHandlingNote',
          errors: [error],
        }));
        form.setFields(fields);
      } else {
        setBannerError(err instanceof Error ? err.message : MESSAGES.common.loadError);
        // Làm mới dữ liệu để phản ánh trạng thái mới nhất nếu yêu cầu đã bị người khác xử lý
        void loadDetail();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const hasPaidDeposit = (order?.paidAmount ?? 0) > 0;
  const isPending = request?.status === 'PENDING';

  const statusTagColor =
    request?.status === 'APPROVED'
      ? token.colorSuccess
      : request?.status === 'REJECTED'
        ? token.colorError
        : token.colorWarning;
  const statusTagTextColor =
    request?.status === 'PENDING' ? token.colorText : token.colorBgContainer;

  const renderFooter = () => {
    if (!request || !isPending) {
      return (
        <Button type="default" onClick={handleClose}>
          {MESSAGES.common.close}
        </Button>
      );
    }

    if (actionMode === 'VIEW') {
      return (
        <Flex justify="space-between" align="center" wrap gap={token.paddingSM}>
          <Button type="default" onClick={handleClose}>
            {MESSAGES.common.close}
          </Button>
          <Space>
            <Button
              type="default"
              onClick={() => {
                form.resetFields();
                setBannerError(null);
                setActionMode('REJECT');
              }}
            >
              {MESSAGES.cancelApproval.rejectButton}
            </Button>
            <Button
              type="primary"
              onClick={() => {
                form.resetFields();
                setBannerError(null);
                setActionMode('APPROVE');
              }}
            >
              {MESSAGES.cancelApproval.approveButton}
            </Button>
          </Space>
        </Flex>
      );
    }

    if (actionMode === 'APPROVE') {
      return (
        <Flex justify="end" gap={token.paddingSM}>
          <Button
            type="default"
            disabled={submitting}
            onClick={() => {
              form.resetFields();
              setBannerError(null);
              setActionMode('VIEW');
            }}
          >
            {MESSAGES.common.cancel}
          </Button>
          <Button
            type="primary"
            danger
            loading={submitting}
            onClick={() => void handleSubmitDecision('APPROVED')}
          >
            {MESSAGES.cancelApproval.confirmApproveButton}
          </Button>
        </Flex>
      );
    }

    return (
      <Flex justify="end" gap={token.paddingSM}>
        <Button
          type="default"
          disabled={submitting}
          onClick={() => {
            form.resetFields();
            setBannerError(null);
            setActionMode('VIEW');
          }}
        >
          {MESSAGES.common.cancel}
        </Button>
        <Button
          type="primary"
          loading={submitting}
          onClick={() => void handleSubmitDecision('REJECTED')}
        >
          {MESSAGES.cancelApproval.confirmRejectButton}
        </Button>
      </Flex>
    );
  };

  return (
    <Modal
      open={open}
      title={
        actionMode === 'APPROVE'
          ? MESSAGES.cancelApproval.approveConfirmTitle
          : actionMode === 'REJECT'
            ? MESSAGES.cancelApproval.rejectModalTitle
            : MESSAGES.cancelApproval.detailModalTitle
      }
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
      ) : loadError || !request || !order ? (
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
            <Descriptions.Item label="Loại yêu cầu">
              <Tag style={{ marginInlineEnd: 0 }}>
                {MESSAGES.cancelApproval.requestTypeCancel}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Trạng thái yêu cầu">
              <Tag
                style={{
                  marginInlineEnd: 0,
                  backgroundColor: statusTagColor,
                  color: statusTagTextColor,
                  border: 'none',
                  fontWeight: 600,
                }}
              >
                {MESSAGES.cancelApproval.statusLabels[request.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.cancelApproval.proposerLabel}>
              {request.proposedByStaffName} ({request.proposedByStaffCode})
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.cancelApproval.proposedAtLabel}>
              {formatDateTime(request.proposedAt)}
            </Descriptions.Item>
            <Descriptions.Item label="Khách hàng">
              {order.customerName} ({order.customerCode})
            </Descriptions.Item>
            <Descriptions.Item label="Đã thu / Cọc giữ lịch">
              <Typography.Text strong>
                {formatVndNumber(order.paidAmount)} đ
              </Typography.Text>{' '}
              <Typography.Text type="secondary">
                (Cọc lịch: {formatVndNumber(order.scheduleDeposit)} đ)
              </Typography.Text>
            </Descriptions.Item>
            <Descriptions.Item label={MESSAGES.cancelApproval.proposeReasonDisplayLabel} span={2}>
              {request.reason}
            </Descriptions.Item>

            {request.status !== 'PENDING' && (
              <>
                <Descriptions.Item label={MESSAGES.cancelApproval.reviewerLabel}>
                  {request.reviewedByStaffName} ({request.reviewedByStaffCode})
                </Descriptions.Item>
                <Descriptions.Item label={MESSAGES.cancelApproval.reviewedAtLabel}>
                  {request.reviewedAt ? formatDateTime(request.reviewedAt) : '—'}
                </Descriptions.Item>
                <Descriptions.Item
                  label={MESSAGES.cancelApproval.reviewReasonDisplayLabel}
                  span={2}
                >
                  {request.reviewReason ?? '—'}
                </Descriptions.Item>
                {request.depositHandlingNote && (
                  <Descriptions.Item
                    label={MESSAGES.cancelApproval.depositHandlingDisplayLabel}
                    span={2}
                  >
                    {request.depositHandlingNote}
                  </Descriptions.Item>
                )}
              </>
            )}
          </Descriptions>

          {isPending && actionMode === 'APPROVE' && (
            <Flex vertical gap={token.paddingSM}>
              <Alert
                type="error"
                showIcon
                title={MESSAGES.cancelApproval.approveConfirmWarning}
              />

              <Form form={form} layout="vertical" requiredMark>
                <Form.Item
                  name="reviewReason"
                  label={MESSAGES.cancelApproval.approveReasonLabel}
                  required
                  rules={[
                    {
                      validator: async (_, val: string | undefined) => {
                        const trimmed = (val ?? '').trim();
                        if (!trimmed) {
                          throw new Error(MESSAGES.cancelApproval.approveReasonRequired);
                        }
                        if (trimmed.length > 500) {
                          throw new Error(MESSAGES.cancelApproval.proposeReasonMax);
                        }
                      },
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={3}
                    maxLength={500}
                    showCount
                    placeholder={MESSAGES.cancelApproval.approveReasonPlaceholder}
                    disabled={submitting}
                  />
                </Form.Item>

                <Form.Item
                  name="depositHandlingNote"
                  label={MESSAGES.cancelApproval.depositHandlingLabel}
                  required={hasPaidDeposit}
                  extra={
                    hasPaidDeposit
                      ? 'Đơn đã thu cọc — bắt buộc ghi nhận cách xử lý cọc ngoài hệ thống (hoàn, giữ lại, thỏa thuận khác).'
                      : 'Không bắt buộc vì đơn chưa có khoản cọc đã thu.'
                  }
                  rules={[
                    {
                      validator: async (_, val: string | undefined) => {
                        const trimmed = (val ?? '').trim();
                        if (hasPaidDeposit && !trimmed) {
                          throw new Error(MESSAGES.cancelApproval.depositHandlingRequired);
                        }
                        if (trimmed.length > 500) {
                          throw new Error(MESSAGES.cancelApproval.depositHandlingMax);
                        }
                      },
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={3}
                    maxLength={500}
                    showCount
                    placeholder={MESSAGES.cancelApproval.depositHandlingPlaceholder}
                    disabled={submitting}
                  />
                </Form.Item>
              </Form>
            </Flex>
          )}

          {isPending && actionMode === 'REJECT' && (
            <Form form={form} layout="vertical" requiredMark>
              <Form.Item
                name="reviewReason"
                label={MESSAGES.cancelApproval.rejectReasonLabel}
                required
                rules={[
                  {
                    validator: async (_, val: string | undefined) => {
                      const trimmed = (val ?? '').trim();
                      if (!trimmed) {
                        throw new Error(MESSAGES.cancelApproval.rejectReasonRequired);
                      }
                      if (trimmed.length > 500) {
                        throw new Error(MESSAGES.cancelApproval.proposeReasonMax);
                      }
                    },
                  },
                ]}
              >
                <Input.TextArea
                  rows={3}
                  maxLength={500}
                  showCount
                  placeholder={MESSAGES.cancelApproval.rejectReasonPlaceholder}
                  disabled={submitting}
                />
              </Form.Item>
            </Form>
          )}
        </Flex>
      )}
    </Modal>
  );
}
