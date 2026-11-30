import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Flex,
  Input,
  Modal,
  Row,
  Space,
  Spin,
  Typography,
  theme,
} from 'antd';
import { CheckCircleOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmModal, CostumeLineItem, ErrorBanner, StatusTag } from '@/components';
import { MAX_RETURN_NOTE_LENGTH } from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import { confirmOrderReturn, getOrderDetailById } from '@/services/handoverService';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

/**
 * 6.1.2 & 6.1.3 (Nhánh B) – Màn hình Xác nhận nhận lại trang phục (NV Kho & Trưởng BP Kho):
 * - Bám sát AC 6.1.2 (GĐ1): Giờ nhận thực tế chỉ đọc + Ghi chú không bắt buộc (<= 500 ký tự).
 *   Không có ô chọn tình trạng Bình thường/Lỗi/Mất và không tải ảnh (làm trên phiếu giấy phần C; ghi nhận điện tử thuộc 6.1.4 GĐ2).
 * - Khi xác nhận: chuyển đơn Đang thuê → Đã trả, chuyển toàn bộ SL Đang cho thuê → Đang xử lý, lưu Ghi chú gần nhất sang 3.2.2.
 * - TODO(open-question): Xem docs/OPEN_QUESTIONS.md mục 12 về mâu thuẫn AC 6.1.2 vs docs/04 & AC 6.1.3.
 */
export default function OrderReturnPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser } = useAuth();

  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [returnNote, setReturnNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [nowDisplay, setNowDisplay] = useState(() => formatDateTime(new Date().toISOString()));
  const [unsavedConfirmOpen, setUnsavedConfirmOpen] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!staffUser || !id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const detail = await getOrderDetailById(staffUser.id, id);
      setOrder(detail);
      setNowDisplay(formatDateTime(new Date().toISOString()));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [staffUser, id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowDisplay(formatDateTime(new Date().toISOString()));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const handleRequestExit = () => {
    if (returnNote.trim() !== '') {
      setUnsavedConfirmOpen(true);
      return;
    }
    navigate(order ? `/admin/orders/${order.id}` : '/admin/orders');
  };

  const handleConfirmReturn = async () => {
    if (!staffUser || !order || submitting) return;
    setNoteError(null);
    setActionError(null);

    if (returnNote.length > MAX_RETURN_NOTE_LENGTH) {
      setNoteError(MESSAGES.handover.returnNoteMaxError);
      return;
    }

    setSubmitting(true);
    try {
      const updated = await confirmOrderReturn(staffUser.id, {
        orderId: order.id,
        returnNote,
      });
      setOrder(updated);
      setSuccessOpen(true);
    } catch (err) {
      if (err instanceof ServiceError && err.fieldErrors?.returnNote) {
        setNoteError(err.fieldErrors.returnNote);
      } else {
        setActionError(err instanceof Error ? err.message : MESSAGES.handover.atomicFailureError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (loadError || !order) {
    return (
      <Flex vertical gap={token.padding}>
        <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />
        <div>
          <Button type="default" onClick={() => navigate('/admin/orders')}>
            {MESSAGES.common.back}
          </Button>
        </div>
      </Flex>
    );
  }

  const isRenting = order.status === 'RENTING';

  return (
    <Flex vertical gap={token.padding}>
      <Breadcrumb
        items={[
          { title: MESSAGES.costumes.breadcrumbRoot },
          {
            title: (
              <a
                onClick={(e) => {
                  e.preventDefault();
                  handleRequestExit();
                }}
              >
                {MESSAGES.handover.ordersListTitle}
              </a>
            ),
          },
          {
            title: (
              <a
                onClick={(e) => {
                  e.preventDefault();
                  handleRequestExit();
                }}
              >
                {order.orderCode}
              </a>
            ),
          },
          { title: MESSAGES.handover.returnPageTitle },
        ]}
      />

      <div>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.handover.returnPageTitle}
        </Typography.Title>
        <Typography.Text type="secondary">
          {MESSAGES.handover.returnPageSubtitle}
        </Typography.Text>
      </div>

      {!isRenting && !successOpen && (
        <ErrorBanner message={MESSAGES.handover.notRentingError} />
      )}
      {actionError && <ErrorBanner message={actionError} />}

      <Row gutter={[token.paddingLG, token.paddingLG]}>
        {/* Cột trái: Thông tin đơn thuê chỉ đọc */}
        <Col xs={24} lg={14}>
          <Card
            title={
              <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
                <Typography.Title level={4} style={{ margin: 0, fontSize: token.fontSizeHeading4 }}>
                  {order.orderCode}
                </Typography.Title>
                <StatusTag status={order.status} />
              </Flex>
            }
          >
            <Flex vertical gap={token.padding}>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.customer}>
                  {order.customerName} · {order.customerCode}
                </Descriptions.Item>
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.phone}>
                  {order.customerPhone}
                </Descriptions.Item>
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.expectedPickup}>
                  {formatDateTime(order.expectedPickupAt)}
                </Descriptions.Item>
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.expectedReturn}>
                  {formatDateTime(order.expectedReturnAt)}
                </Descriptions.Item>
              </Descriptions>

              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: token.paddingSM }}>
                  {MESSAGES.handover.orderInfoCard.costumeList}
                </Typography.Text>
                <Flex vertical gap={token.paddingSM}>
                  {order.items.map((item) => (
                    <CostumeLineItem
                      key={item.id}
                      item={{
                        id: item.id,
                        code: item.costumeCode,
                        name: item.costumeName,
                        size: item.size,
                        quantity: item.quantity,
                        imageUrl: item.thumbnailUrl,
                      }}
                    />
                  ))}
                </Flex>
              </div>

              <Flex
                align="center"
                justify="space-between"
                style={{
                  padding: `${token.paddingSM}px ${token.padding}px`,
                  borderRadius: token.borderRadius,
                  border: `1px solid ${token.colorBorder}`,
                  backgroundColor: token.colorBgLayout,
                }}
              >
                <Typography.Text strong>
                  {MESSAGES.handover.orderInfoCard.remainingAmount}
                </Typography.Text>
                <Typography.Text strong style={{ fontSize: token.fontSizeHeading4 }}>
                  {formatVndNumber(order.remainingAmount)} đ
                </Typography.Text>
              </Flex>
            </Flex>
          </Card>
        </Col>

        {/* Cột phải: Khối Thông tin nhận lại */}
        <Col xs={24} lg={10}>
          <Card title={MESSAGES.handover.returnPanelTitle}>
            <Flex vertical gap={token.padding}>
              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                  {MESSAGES.handover.actualReturnAtLabel}
                </Typography.Text>
                <Input
                  value={nowDisplay}
                  disabled
                  readOnly
                  className="app-readonly-input"
                />
              </div>

              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                  {MESSAGES.handover.returnNoteLabel}
                </Typography.Text>
                <Input.TextArea
                  rows={4}
                  value={returnNote}
                  disabled={!isRenting || submitting}
                  status={noteError ? 'error' : undefined}
                  placeholder={MESSAGES.handover.returnNotePlaceholder}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setReturnNote(nextVal);
                    if (nextVal.length > MAX_RETURN_NOTE_LENGTH) {
                      setNoteError(MESSAGES.handover.returnNoteMaxError);
                    } else {
                      setNoteError(null);
                    }
                  }}
                />
                <Flex justify="space-between" style={{ marginTop: 4 }}>
                  <div>
                    {noteError && (
                      <Typography.Text type="danger" style={{ fontSize: token.fontSizeSM }}>
                        {noteError}
                      </Typography.Text>
                    )}
                  </div>
                  <Typography.Text
                    type={returnNote.length > MAX_RETURN_NOTE_LENGTH ? 'danger' : 'secondary'}
                    style={{ fontSize: token.fontSizeSM }}
                  >
                    {returnNote.length}/{MAX_RETURN_NOTE_LENGTH}
                  </Typography.Text>
                </Flex>
              </div>

              <Alert
                type="info"
                showIcon
                title={MESSAGES.handover.phase1ReturnNotice}
              />

              <Flex justify="end" gap={token.paddingSM}>
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={handleRequestExit}
                >
                  {MESSAGES.common.back}
                </Button>
                <Button
                  type="primary"
                  disabled={!isRenting}
                  loading={submitting}
                  onClick={() => void handleConfirmReturn()}
                >
                  {MESSAGES.handover.confirmReturnButton}
                </Button>
              </Flex>

              <div
                style={{
                  padding: `${token.paddingSM}px ${token.padding}px`,
                  borderRadius: token.borderRadius,
                  border: `1px dashed ${token.colorBorder}`,
                  backgroundColor: token.colorBgLayout,
                  textAlign: 'center',
                }}
              >
                <Typography.Text type="secondary">
                  {MESSAGES.handover.returnTransitionHint}
                </Typography.Text>
              </div>
            </Flex>
          </Card>
        </Col>
      </Row>

      <ConfirmModal
        open={unsavedConfirmOpen}
        title={MESSAGES.costumes.unsavedConfirm.title}
        confirmText={MESSAGES.costumes.unsavedConfirm.yes}
        cancelText={MESSAGES.costumes.unsavedConfirm.no}
        danger
        onCancel={() => setUnsavedConfirmOpen(false)}
        onConfirm={() => {
          setUnsavedConfirmOpen(false);
          navigate(`/admin/orders/${order.id}`);
        }}
      >
        <Typography.Text>{MESSAGES.costumes.unsavedConfirm.message}</Typography.Text>
      </ConfirmModal>

      <Modal
        open={successOpen}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: token.colorSuccess }} />
            <span>{MESSAGES.handover.returnSuccessTitle}</span>
          </Space>
        }
        onCancel={() => {
          setSuccessOpen(false);
          navigate(`/admin/orders/${order.id}`, { replace: true });
        }}
        maskClosable={false}
        footer={
          <Button
            type="primary"
            onClick={() => {
              setSuccessOpen(false);
              navigate(`/admin/orders/${order.id}`, { replace: true });
            }}
          >
            {MESSAGES.common.close}
          </Button>
        }
      >
        <Typography.Text>{MESSAGES.handover.returnSuccessDesc(order.orderCode)}</Typography.Text>
      </Modal>
    </Flex>
  );
}
