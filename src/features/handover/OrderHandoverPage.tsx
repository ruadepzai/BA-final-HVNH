import {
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
import { CostumeLineItem, ErrorBanner, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { confirmOrderHandover, getOrderDetailById } from '@/services/handoverService';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

/**
 * 6.1.1 & 6.1.3 (Nhánh A) – Màn hình Xác nhận giao trang phục (NV Kho & Trưởng BP Kho):
 * - Cột trái: Thông tin đơn thuê chỉ đọc + danh sách trang phục + khung Còn phải thanh toán.
 * - Cột phải: Giờ giao thực tế (chỉ đọc, giờ hiện tại) + cảnh báo chặn giao khi Còn phải thanh toán > 0 đ
 *   (vô hiệu nút Xác nhận giao) + nhãn luồng "Sau xác nhận: Đã đặt → Đang thuê".
 * - Không có ô nhập/tải ảnh CCCD (AC 6.1.1 AC6).
 */
export default function OrderHandoverPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser } = useAuth();

  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [nowDisplay, setNowDisplay] = useState(() => formatDateTime(new Date().toISOString()));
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

  const handleConfirmHandover = async () => {
    if (!staffUser || !order || submitting) return;
    setActionError(null);
    setSubmitting(true);
    try {
      const updated = await confirmOrderHandover(staffUser.id, order.id);
      setOrder(updated);
      setSuccessOpen(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : MESSAGES.handover.atomicFailureError);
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

  const isBooked = order.status === 'BOOKED';
  const isBlockedByPayment = order.remainingAmount > 0;
  const canSubmit = isBooked && !isBlockedByPayment;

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
                  navigate('/admin/orders');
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
                  navigate(`/admin/orders/${order.id}`);
                }}
              >
                {order.orderCode}
              </a>
            ),
          },
          { title: MESSAGES.handover.handoverPageTitle },
        ]}
      />

      <div>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.handover.handoverPageTitle}
        </Typography.Title>
        <Typography.Text type="secondary">
          {MESSAGES.handover.handoverPageSubtitle}
        </Typography.Text>
      </div>

      {!isBooked && !successOpen && (
        <ErrorBanner message={MESSAGES.handover.notBookedError} />
      )}
      {actionError && <ErrorBanner message={actionError} />}

      <Row gutter={[token.paddingLG, token.paddingLG]}>
        {/* Cột trái: Khối thông tin chi tiết đơn thuê (Chỉ đọc) */}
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

              {/* Khung Còn phải thanh toán */}
              <Flex
                align="center"
                justify="space-between"
                style={{
                  padding: `${token.paddingSM}px ${token.padding}px`,
                  borderRadius: token.borderRadius,
                  border: `1px solid ${isBlockedByPayment ? token.colorError : token.colorSuccess}`,
                  backgroundColor: isBlockedByPayment
                    ? 'var(--app-color-error-bg)'
                    : 'var(--app-color-success-bg)',
                }}
              >
                <Typography.Text strong>
                  {MESSAGES.handover.orderInfoCard.remainingAmount}
                </Typography.Text>
                <Typography.Text
                  strong
                  style={{
                    fontSize: token.fontSizeHeading4,
                    color: isBlockedByPayment ? token.colorError : token.colorSuccess,
                  }}
                >
                  {formatVndNumber(order.remainingAmount)} đ
                </Typography.Text>
              </Flex>
            </Flex>
          </Card>
        </Col>

        {/* Cột phải: Khối Thông tin giao thực tế và thao tác */}
        <Col xs={24} lg={10}>
          <Card title={MESSAGES.handover.handoverPanelTitle}>
            <Flex vertical gap={token.padding}>
              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                  {MESSAGES.handover.actualHandoverAtLabel}
                </Typography.Text>
                <Input
                  value={nowDisplay}
                  disabled
                  readOnly
                  className="app-readonly-input"
                />
                <Typography.Text
                  type="secondary"
                  style={{ display: 'block', marginTop: 4, fontSize: token.fontSizeSM }}
                >
                  {MESSAGES.handover.actualHandoverAtHint}
                </Typography.Text>
              </div>

              {/* Khung cảnh báo chặn giao khi Còn phải thanh toán > 0 đ (AC 6.1.1 AC3) */}
              {isBlockedByPayment && (
                <div
                  role="alert"
                  style={{
                    padding: `${token.paddingSM}px ${token.padding}px`,
                    borderRadius: token.borderRadius,
                    borderLeft: `4px solid ${token.colorError}`,
                    backgroundColor: 'var(--app-color-error-bg)',
                    color: token.colorError,
                    fontWeight: 500,
                  }}
                >
                  {MESSAGES.handover.blockedPaymentWarning}
                </div>
              )}

              <Flex justify="end" gap={token.paddingSM}>
                <Button
                  type="default"
                  disabled={submitting}
                  onClick={() => navigate(`/admin/orders/${order.id}`)}
                >
                  {MESSAGES.common.back}
                </Button>
                <Button
                  type="primary"
                  disabled={!canSubmit}
                  loading={submitting}
                  onClick={() => void handleConfirmHandover()}
                >
                  {MESSAGES.handover.confirmHandoverButton}
                </Button>
              </Flex>

              {/* Nhãn chỉ dẫn luồng trạng thái khi đủ điều kiện giao */}
              {canSubmit && (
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
                    {MESSAGES.handover.handoverTransitionHint}
                  </Typography.Text>
                </div>
              )}
            </Flex>
          </Card>
        </Col>
      </Row>

      <Modal
        open={successOpen}
        title={
          <Space>
            <CheckCircleOutlined style={{ color: token.colorSuccess }} />
            <span>{MESSAGES.handover.handoverSuccessTitle}</span>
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
        <Typography.Text>{MESSAGES.handover.handoverSuccessDesc(order.orderCode)}</Typography.Text>
      </Modal>
    </Flex>
  );
}
