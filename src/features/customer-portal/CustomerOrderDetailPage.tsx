import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Flex,
  Image,
  Row,
  Space,
  Spin,
  Typography,
  message,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CostumeLineItem,
  ErrorBanner,
  OrderPricingSummary,
  QrDepositBox,
  StatusTag,
} from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  cancelMyPendingDepositOrder,
  getMyOrderDetail,
} from '@/services/customerOrderService';
import { sweepExpiredPendingDepositOrders } from '@/services/depositService';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { CustomerCancelOrderModal } from './CustomerCancelOrderModal';
import { UploadBillModal } from './UploadBillModal';

function getRemainingMs(expiresAtIso: string | null): number {
  if (!expiresAtIso) return 0;
  return Math.max(0, new Date(expiresAtIso).getTime() - Date.now());
}

function formatMsAsHhMmSs(diffMs: number): string {
  if (diffMs <= 0) return '00:00:00';
  const totalSec = Math.floor(diffMs / 1000);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/**
 * 4.1.7, 4.1.8 & 4.2.1–4.2.4, 4.2.6 – Chi tiết đơn thuê phía Khách theo 6 trạng thái trên cùng MỘT trang:
 * - Chặn truy cập đơn người khác qua URL (AC 4.1.7 & 4.2.3 AC1).
 * - Chờ cọc: đồng hồ đếm ngược 3 giờ (tự làm mới sang Đã hủy khi về 00:00:00), hạn giữ chỗ, mã QR riêng, nút Tải bill (4.2.4) & Hủy đơn (4.1.8).
 * - Chờ xác nhận: ẩn đồng hồ/QR/Hủy/Tải bill, hiện thông báo "Đã tải bill, chờ Tiệm kiểm tra." + ảnh bill phóng to + thời điểm tải.
 * - Đã đặt / Đang thuê / Đã trả: chỉ đọc, ẩn QR/đồng hồ/tải bill.
 * - Đã hủy: hiện lý do hủy + thời điểm hủy, ẩn QR & nút tải bill, hiện nút "Tạo đơn mới" về danh sách mẫu.
 */
export default function CustomerOrderDetailPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { customerUser } = useAuth();

  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [topBannerError, setTopBannerError] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [uploadBillOpen, setUploadBillOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!customerUser || !id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const detail = await getMyOrderDetail(customerUser.id, id);
      setOrder(detail);
      setRemainingMs(getRemainingMs(detail.holdExpiresAt));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [customerUser, id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    if (
      !order ||
      order.status !== 'PENDING_DEPOSIT' ||
      order.billImageUrl ||
      !order.holdExpiresAt
    ) {
      return;
    }

    const tick = () => {
      const ms = getRemainingMs(order.holdExpiresAt);
      setRemainingMs(ms);
      if (ms <= 0) {
        // AC 4.2.1 AC5.3: Khi đồng hồ về 00:00:00, tự quét hủy đơn và làm mới sang trạng thái mới nhất (Đã hủy)
        sweepExpiredPendingDepositOrders();
        void loadOrder();
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [order, loadOrder]);

  const handleConfirmCancel = async () => {
    if (!customerUser || !order || cancelling) return;
    setCancelling(true);
    setTopBannerError(null);
    try {
      const updated = await cancelMyPendingDepositOrder(customerUser.id, order.id);
      setOrder(updated);
      setCancelModalOpen(false);
      message.success(MESSAGES.customerPortal.cancelSuccessToast);
    } catch (err) {
      // AC 4.1.8 AC5: Đóng popup, làm mới đơn và hiện lỗi ở banner đầu màn Chi tiết đơn
      setCancelModalOpen(false);
      setTopBannerError(
        err instanceof Error
          ? err.message
          : MESSAGES.customerPortal.cancelNotPendingDepositError,
      );
      await loadOrder();
    } finally {
      setCancelling(false);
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
    return <ErrorBanner message={loadError ?? MESSAGES.common.loadError} />;
  }

  const isPendingDeposit = order.status === 'PENDING_DEPOSIT' && !order.billImageUrl;
  const isHoldExpired = isPendingDeposit && remainingMs <= 0;
  const isPendingConfirmation = order.status === 'PENDING_CONFIRMATION';
  const isCancelled = order.status === 'CANCELLED';
  const countdownText = formatMsAsHhMmSs(remainingMs);

  return (
    <Flex vertical gap={token.padding}>
      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <Space align="center" size={token.paddingSM} wrap>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.customerPortal.orderDetailTitle} · {order.orderCode}
          </Typography.Title>
          <StatusTag status={order.status} />
        </Space>

        {isCancelled && (
          <Button type="default" onClick={() => navigate('/')}>
            {MESSAGES.deposit.createNewOrderButton}
          </Button>
        )}
      </Flex>

      {topBannerError && <ErrorBanner message={topBannerError} />}

      {/* Khối Lý do hủy đặt ngay dưới thẻ mã đơn theo Wireframe 4.1.7 mục 10 & SCR-4.2.2-03 */}
      {isCancelled && (
        <Alert
          type="error"
          showIcon
          title={`${MESSAGES.customerPortal.cancelReasonLabel}: ${
            order.cancelReason === MESSAGES.deposit.autoCancelReason
              ? MESSAGES.deposit.autoCancelCustomerBanner
              : (order.cancelReason ?? '—')
          }`}
          description={
            order.cancelledAt
              ? `${MESSAGES.customerPortal.cancelledAtLabel}: ${formatDateTime(order.cancelledAt)}`
              : undefined
          }
        />
      )}

      {/* Đồng hồ đếm ngược giữ chỗ 3 giờ + Hạn giữ chỗ (chỉ ở Chờ cọc chưa tải bill – AC 4.2.1 AC5) */}
      {isPendingDeposit && (
        <Alert
          type={isHoldExpired ? 'error' : 'warning'}
          showIcon
          title={
            <Space wrap>
              <span>{MESSAGES.customerPortal.holdCountdownLabel}:</span>
              <Typography.Text strong style={{ fontSize: token.fontSizeHeading4 }}>
                {isHoldExpired ? MESSAGES.customerPortal.holdExpiredLabel : countdownText}
              </Typography.Text>
            </Space>
          }
          description={
            order.holdExpiresAt
              ? `${MESSAGES.deposit.holdExpiresAtLabel}: ${formatDateTime(order.holdExpiresAt)}`
              : undefined
          }
        />
      )}

      {/* Thông báo đã tải bill (chỉ ở Chờ xác nhận – theo chốt Lead) */}
      {isPendingConfirmation && (
        <Alert
          type="info"
          showIcon
          title={MESSAGES.customerPortal.uploadedBillNotice}
        />
      )}

      <Row gutter={[token.paddingLG, token.paddingLG]}>
        {/* Cột trái: Trang phục + Giao nhận + Ảnh bill đã tải */}
        <Col xs={24} lg={15}>
          <Flex vertical gap={token.padding}>
            <Card size="small" title={MESSAGES.orders.detail.costumesBlockTitle}>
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
            </Card>

            <Card size="small" title="Thời gian & Giao nhận">
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.expectedPickup}>
                  {formatDateTime(order.expectedPickupAt)}
                </Descriptions.Item>
                <Descriptions.Item label={MESSAGES.handover.orderInfoCard.expectedReturn}>
                  {formatDateTime(order.expectedReturnAt)}
                </Descriptions.Item>
                <Descriptions.Item label="Phương thức nhận">
                  {MESSAGES.orders.pickupMethodLabels[order.pickupMethod]}
                </Descriptions.Item>
                <Descriptions.Item label="Người nhận">
                  {order.receiverName} – {order.receiverPhone}
                </Descriptions.Item>
                {order.pickupMethod === 'DELIVERY' && order.deliveryAddress && (
                  <Descriptions.Item label="Địa chỉ giao">
                    {order.deliveryAddress}
                  </Descriptions.Item>
                )}
              </Descriptions>
            </Card>

            {order.billImageUrl && !isPendingDeposit && (
              <Card size="small" title={MESSAGES.customerPortal.uploadedBillLabel}>
                <Flex vertical gap={token.paddingSM}>
                  {order.billUploadedAt && (
                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      {MESSAGES.deposit.billUploadedAtLabel}:{' '}
                      <strong>{formatDateTime(order.billUploadedAt)}</strong>
                    </Typography.Text>
                  )}
                  <Image
                    src={order.billImageUrl}
                    alt={MESSAGES.customerPortal.uploadedBillLabel}
                    width={240}
                    style={{
                      borderRadius: token.borderRadius,
                      border: `1px solid ${token.colorBorder}`,
                    }}
                  />
                </Flex>
              </Card>
            )}
          </Flex>
        </Col>

        {/* Cột phải: Khối Thanh toán + QR & Thao tác (chỉ Chờ cọc chưa tải bill) */}
        <Col xs={24} lg={9}>
          <Flex vertical gap={token.padding}>
            <OrderPricingSummary
              title={MESSAGES.orders.pricing.titlePayment}
              orderType={order.orderType}
              showPaymentProgress
              pricing={{
                rentalDays: order.rentalDays,
                rentalSubtotal: order.rentalSubtotal,
                discount: order.discount,
                rentalAfterDiscount: order.rentalSubtotal - order.discount,
                scheduleDeposit: order.scheduleDeposit,
                securityDeposit: order.securityDeposit,
                totalAmount: order.totalAmount,
                paidAmount: order.paidAmount,
                remainingAmount: order.remainingAmount,
              }}
            />

            {isPendingDeposit && (
              <>
                <QrDepositBox
                  orderCode={order.orderCode}
                  scheduleDeposit={order.scheduleDeposit}
                  subtitle={
                    order.orderType === 'COUNTER_PREORDER'
                      ? MESSAGES.orders.qr.counterPreorderInstruction
                      : undefined
                  }
                  expired={isHoldExpired}
                />

                {!isHoldExpired && (
                  <Card size="small">
                    <Flex vertical gap={token.paddingSM}>
                      {order.orderType === 'ONLINE' && (
                        <Button
                          type="primary"
                          block
                          onClick={() => setUploadBillOpen(true)}
                        >
                          {MESSAGES.customerPortal.uploadBillButton}
                        </Button>
                      )}

                      <Button
                        type="primary"
                        danger
                        block
                        onClick={() => setCancelModalOpen(true)}
                      >
                        {MESSAGES.customerPortal.cancelOrderButton}
                      </Button>
                    </Flex>
                  </Card>
                )}
              </>
            )}
          </Flex>
        </Col>
      </Row>

      {customerUser && (
        <UploadBillModal
          open={uploadBillOpen}
          customerId={customerUser.id}
          orderId={order.id}
          orderCode={order.orderCode}
          onClose={() => setUploadBillOpen(false)}
          onSuccess={(updated) => {
            setUploadBillOpen(false);
            setTopBannerError(null);
            setOrder(updated);
          }}
          onStateRejected={() => {
            void loadOrder();
          }}
        />
      )}

      <CustomerCancelOrderModal
        open={cancelModalOpen}
        orderCode={order.orderCode}
        loading={cancelling}
        onCancel={() => setCancelModalOpen(false)}
        onConfirm={() => void handleConfirmCancel()}
      />
    </Flex>
  );
}
