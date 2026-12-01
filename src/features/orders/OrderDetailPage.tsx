import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  Col,
  Descriptions,
  Flex,
  Image,
  Row,
  Space,
  Spin,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { PictureOutlined, PrinterOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  DataTable,
  ErrorBanner,
  OrderPricingSummary,
  QrDepositBox,
  StatusTag,
} from '@/components';
import { AUDIT_EVENT_LABELS } from '@/constants/auditEvents';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ReconcileTransactionModal } from '@/features/payments/ReconcileTransactionModal';
import { RecordPaymentModal } from '@/features/payments/RecordPaymentModal';
import { isSalesCancelApprover } from '@/services/cancelApprovalService';
import { getInternalOrderDetail } from '@/services/orderService';
import type { AuditLogEntry } from '@/types/auditLog';
import type { OrderCostumeLine, RentalOrderRecord } from '@/types/handover';
import type {
  CancelRequestRecord,
  PaymentRecord,
  ReconciliationTransaction,
} from '@/types/payment';
import { formatAuditTimestamp, formatDateTime } from '@/utils/date';
import { formatPricePerDay, formatVndNumber } from '@/utils/string';
import { CancelRequestDetailModal } from './CancelRequestDetailModal';
import { PrintableRentalSlip } from './PrintableRentalSlip';
import { ProposeCancelModal } from './ProposeCancelModal';

/**
 * 4.3.5, 4.3.6, 4.2.4, 4.4.2, 4.4.3, 5.1.1 & 5.1.2 – Chi tiết đơn thuê nội bộ:
 * - Hiển thị mã đơn, loại đơn, nhãn trạng thái (+ nhãn "Chờ duyệt hủy" / "Đã thanh toán đủ"),
 *   thông tin khách & giao nhận, khối Bill chuyển khoản (nếu có), khối Đề xuất hủy & duyệt (4.4.2–4.4.3),
 *   khối Thanh toán + Danh sách khoản thu (5.1.1), điều kiện giao cho Kho (SCR-5.1.1-03), bảng trang phục và lịch sử đơn.
 * - Mọi nút thao tác hiển thị đúng theo trạng thái đơn & phân quyền (docs/04).
 */
export default function OrderDetailPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser, hasStaffPermission } = useAuth();

  const canRecordPayment = hasStaffPermission('RECORD_PAYMENT');
  const canReconcile = hasStaffPermission('PERFORM_RECONCILIATION');
  const canProposeCancel = hasStaffPermission('PROPOSE_CANCEL_ORDER');
  const canApproveCancel = isSalesCancelApprover(staffUser);
  const canHandover = hasStaffPermission('CONFIRM_HANDOVER');
  const canReturn = hasStaffPermission('CONFIRM_RETURN');
  const canPrintSlip = hasStaffPermission('PRINT_RENTAL_SLIP');

  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [history, setHistory] = useState<AuditLogEntry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [latestCancelRequest, setLatestCancelRequest] =
    useState<CancelRequestRecord | null>(null);
  const [latestReconciliation, setLatestReconciliation] =
    useState<ReconciliationTransaction | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [recordPaymentOpen, setRecordPaymentOpen] = useState(false);
  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [proposeCancelOpen, setProposeCancelOpen] = useState(false);
  const [cancelDetailModalState, setCancelDetailModalState] = useState<{
    open: boolean;
    initialAction: 'VIEW' | 'APPROVE' | 'REJECT';
  }>({ open: false, initialAction: 'VIEW' });

  const loadOrder = useCallback(async () => {
    if (!staffUser || !id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getInternalOrderDetail(staffUser.id, id);
      setOrder(res.order);
      setHistory(res.history);
      setPayments(res.payments);
      setLatestCancelRequest(res.latestCancelRequest);
      setLatestReconciliation(res.latestReconciliation);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [staffUser, id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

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

  const hasPendingCancelRequest = latestCancelRequest?.status === 'PENDING';

  // 5.1.1: Ẩn khi Đã hủy hoặc đơn Online đang Chờ cọc/Chờ xác nhận; hiện vô hiệu khi đã thanh toán đủ (AC 5.1.1 AC4.5)
  const isOnlineDepositPending =
    order.orderType === 'ONLINE' &&
    (order.status === 'PENDING_DEPOSIT' || order.status === 'PENDING_CONFIRMATION');
  const showRecordPaymentButton =
    canRecordPayment && order.status !== 'CANCELLED' && !isOnlineDepositPending;
  const isPaidInFull = order.status !== 'CANCELLED' && order.remainingAmount === 0;

  // 5.1.2: Kế toán thấy nút Đối soát khi có giao dịch chưa khớp của đơn
  const showReconcileButton =
    canReconcile &&
    latestReconciliation !== null &&
    latestReconciliation.status !== 'MATCHED' &&
    order.status !== 'CANCELLED';

  // 4.4.2: Chỉ hiện khi đơn Chờ xác nhận hoặc Đã đặt và chưa có yêu cầu hủy chờ duyệt
  const showProposeCancelButton =
    canProposeCancel &&
    (order.status === 'PENDING_CONFIRMATION' || order.status === 'BOOKED') &&
    !hasPendingCancelRequest;

  // AC 4.3.5 AC7.2 & SCR-5.1.1-03: Kho thấy điều kiện giao ở đơn Đã đặt
  const showHandoverButton =
    canHandover && order.status === 'BOOKED' && order.remainingAmount === 0;
  const showHandoverConditionBlock = canHandover && order.status === 'BOOKED';

  const showReturnButton = canReturn && order.status === 'RENTING';

  // AC 4.3.6 AC2 & Lead chốt: Chỉ NV Kinh doanh, Trưởng BP Kinh doanh, Chủ cửa hàng mới in được phiếu ở trạng thái Đã đặt
  const showPrintButton = canPrintSlip && order.status === 'BOOKED';

  const costumeColumns: ColumnsType<OrderCostumeLine> = [
    {
      title: 'Ảnh',
      key: 'image',
      width: 64,
      render: (_, record) =>
        record.thumbnailUrl ? (
          <img
            src={record.thumbnailUrl}
            alt={record.costumeName}
            style={{
              width: 44,
              height: 44,
              objectFit: 'cover',
              borderRadius: token.borderRadius,
              display: 'block',
            }}
          />
        ) : (
          <Flex
            align="center"
            justify="center"
            style={{
              width: 44,
              height: 44,
              borderRadius: token.borderRadius,
              backgroundColor: token.colorBgContainerDisabled,
              color: token.colorTextSecondary,
            }}
          >
            <PictureOutlined />
          </Flex>
        ),
    },
    {
      title: 'Mẫu trang phục',
      key: 'costume',
      render: (_, record) => (
        <Flex vertical>
          <Typography.Text strong>{record.costumeName}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {record.costumeCode}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: 'Size',
      dataIndex: 'size',
      key: 'size',
      width: 90,
      render: (size: string) => <Tag style={{ marginInlineEnd: 0 }}>{size}</Tag>,
    },
    {
      title: 'SL',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 70,
      align: 'right',
      render: (qty: number) => <Typography.Text strong>{qty}</Typography.Text>,
    },
    {
      title: 'Giá/ngày',
      dataIndex: 'unitPricePerDay',
      key: 'unitPricePerDay',
      width: 145,
      align: 'right',
      render: (val: number) => formatPricePerDay(val),
    },
  ];

  const paymentColumns: ColumnsType<PaymentRecord> = [
    {
      title: 'Thời gian',
      dataIndex: 'collectedAt',
      key: 'collectedAt',
      width: 145,
      render: (iso: string) => formatDateTime(iso),
    },
    {
      title: 'Số tiền',
      dataIndex: 'amount',
      key: 'amount',
      width: 130,
      align: 'right',
      render: (val: number) => (
        <Typography.Text strong>{formatVndNumber(val)} đ</Typography.Text>
      ),
    },
    {
      title: 'Hình thức',
      dataIndex: 'method',
      key: 'method',
      width: 120,
      render: (method: PaymentRecord['method']) => (
        <Tag style={{ marginInlineEnd: 0 }}>{MESSAGES.payments.methodLabels[method]}</Tag>
      ),
    },
    {
      title: 'Người thu',
      key: 'collector',
      render: (_, record) =>
        `${record.collectedByStaffName} (${record.collectedByStaffCode})`,
    },
  ];

  const historyColumns: ColumnsType<AuditLogEntry> = [
    {
      title: MESSAGES.auditLogs.columns.timestamp,
      dataIndex: 'timestamp',
      key: 'timestamp',
      width: 160,
      render: (iso: string) => formatAuditTimestamp(iso),
    },
    {
      title: 'Người thao tác',
      key: 'actor',
      width: 190,
      render: (_, record) => `${record.actorName} (${record.actorCode})`,
    },
    {
      title: 'Thao tác',
      dataIndex: 'eventType',
      key: 'eventType',
      width: 185,
      render: (evt: AuditLogEntry['eventType']) => (
        <Tag style={{ marginInlineEnd: 0 }}>{AUDIT_EVENT_LABELS[evt]}</Tag>
      ),
    },
    {
      title: MESSAGES.auditLogs.columns.content,
      dataIndex: 'content',
      key: 'content',
    },
  ];

  const transferContent = `${MESSAGES.orders.qr.transferContentPrefix} ${order.orderCode}`;

  return (
    <>
      <Flex vertical gap={token.padding} className="no-print">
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
                  {MESSAGES.orders.listTitle}
                </a>
              ),
            },
            { title: order.orderCode },
          ]}
        />

        {/* Đầu đơn + Khu vực nút thao tác theo trạng thái & vai trò */}
        <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
          <Space align="center" wrap size={token.paddingSM}>
            <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
              {order.orderCode}
            </Typography.Title>
            <Tag style={{ marginInlineEnd: 0 }}>
              {MESSAGES.orders.orderTypeLabels[order.orderType]}
            </Tag>
            <StatusTag status={order.status} />
            {hasPendingCancelRequest && (
              <Tag
                style={{
                  marginInlineEnd: 0,
                  backgroundColor: token.colorWarning,
                  color: token.colorText,
                  border: 'none',
                  fontWeight: 600,
                }}
              >
                {MESSAGES.cancelApproval.pendingCancelBadge}
              </Tag>
            )}
            {isPaidInFull && (
              <Tag
                style={{
                  marginInlineEnd: 0,
                  backgroundColor: token.colorSuccess,
                  color: token.colorBgContainer,
                  border: 'none',
                  fontWeight: 600,
                }}
              >
                {MESSAGES.payments.paidInFullBadge}
              </Tag>
            )}
          </Space>

          <Space wrap>
            <Button type="default" onClick={() => navigate('/admin/orders')}>
              {MESSAGES.common.back}
            </Button>

            {showPrintButton && (
              <Button
                type="default"
                icon={<PrinterOutlined />}
                onClick={() => window.print()}
              >
                {MESSAGES.orders.detail.printSlipButton}
              </Button>
            )}

            {showRecordPaymentButton && (
              <Tooltip title={isPaidInFull ? MESSAGES.payments.noRemainingReason : undefined}>
                <Button
                  type="primary"
                  disabled={isPaidInFull}
                  onClick={() => setRecordPaymentOpen(true)}
                >
                  {MESSAGES.payments.recordButton}
                </Button>
              </Tooltip>
            )}

            {showReconcileButton && (
              <Button type="primary" onClick={() => setReconcileOpen(true)}>
                {MESSAGES.orders.detail.reconcileButton}
              </Button>
            )}

            {showHandoverButton && (
              <Button
                type="primary"
                onClick={() => navigate(`/admin/orders/${order.id}/handover`)}
              >
                {MESSAGES.handover.confirmHandoverButton}
              </Button>
            )}

            {showReturnButton && (
              <Button
                type="primary"
                onClick={() => navigate(`/admin/orders/${order.id}/return`)}
              >
                {MESSAGES.handover.confirmReturnButton}
              </Button>
            )}

            {showProposeCancelButton && (
              <Button
                type="primary"
                danger
                onClick={() => setProposeCancelOpen(true)}
              >
                {MESSAGES.orders.detail.proposeCancelButton}
              </Button>
            )}
          </Space>
        </Flex>

        {showRecordPaymentButton && isPaidInFull && (
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {MESSAGES.payments.noRemainingReason}
          </Typography.Text>
        )}

        {/* Khối điều kiện giao cho Nhân viên Kho (SCR-5.1.1-03) */}
        {showHandoverConditionBlock && (
          <Alert
            type={order.remainingAmount === 0 ? 'success' : 'warning'}
            showIcon
            title={
              order.remainingAmount === 0
                ? MESSAGES.payments.handoverEligibleText
                : MESSAGES.payments.handoverBlockedText
            }
            description={
              order.remainingAmount > 0
                ? `${MESSAGES.payments.remainingLabel}: ${formatVndNumber(order.remainingAmount)} đ.`
                : undefined
            }
          />
        )}

        {/* Ghi chú đối soát Không khớp (4.3.5 & 5.1.2) */}
        {order.reconciliationStatus === 'MISMATCHED' && order.reconciliationNote && (
          <Alert
            type="error"
            showIcon
            title={MESSAGES.orders.detail.reconciliationNoteTitle}
            description={order.reconciliationNote}
          />
        )}

        {/* Khối thông tin hủy đơn (4.2.2 SCR-4.2.2-01 & 4.4.3) */}
        {order.status === 'CANCELLED' && (
          <Alert
            type="error"
            showIcon
            title={`${MESSAGES.customerPortal.cancelReasonLabel}: ${order.cancelReason ?? '—'}`}
            description={
              <Flex vertical gap={2}>
                <span>
                  {MESSAGES.cancelApproval.cancelledByLabel}:{' '}
                  <strong>{order.cancelledBy ?? '—'}</strong>
                </span>
                {order.cancelledAt && (
                  <span>
                    {MESSAGES.customerPortal.cancelledAtLabel}:{' '}
                    <strong>{formatDateTime(order.cancelledAt)}</strong>
                  </span>
                )}
              </Flex>
            }
          />
        )}

        {/* Khối Đề xuất hủy & Phê duyệt (4.4.2 SCR-4.4.2-02 & 4.4.3) */}
        {latestCancelRequest && (
          <Card
            size="small"
            title={
              <Space>
                <span>Yêu cầu hủy đơn</span>
                <Tag
                  style={{
                    marginInlineEnd: 0,
                    backgroundColor:
                      latestCancelRequest.status === 'APPROVED'
                        ? token.colorSuccess
                        : latestCancelRequest.status === 'REJECTED'
                          ? token.colorError
                          : token.colorWarning,
                    color:
                      latestCancelRequest.status === 'PENDING'
                        ? token.colorText
                        : token.colorBgContainer,
                    border: 'none',
                    fontWeight: 600,
                  }}
                >
                  {MESSAGES.cancelApproval.statusLabels[latestCancelRequest.status]}
                </Tag>
              </Space>
            }
            extra={
              hasPendingCancelRequest && canApproveCancel ? (
                <Space>
                  <Button
                    type="default"
                    size="small"
                    onClick={() =>
                      setCancelDetailModalState({ open: true, initialAction: 'REJECT' })
                    }
                  >
                    {MESSAGES.cancelApproval.rejectButton}
                  </Button>
                  <Button
                    type="primary"
                    size="small"
                    onClick={() =>
                      setCancelDetailModalState({ open: true, initialAction: 'APPROVE' })
                    }
                  >
                    {MESSAGES.cancelApproval.approveButton}
                  </Button>
                </Space>
              ) : undefined
            }
          >
            <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
              <Descriptions.Item label={MESSAGES.cancelApproval.proposerLabel}>
                {latestCancelRequest.proposedByStaffName} (
                {latestCancelRequest.proposedByStaffCode})
              </Descriptions.Item>
              <Descriptions.Item label={MESSAGES.cancelApproval.proposedAtLabel}>
                {formatDateTime(latestCancelRequest.proposedAt)}
              </Descriptions.Item>
              <Descriptions.Item
                label={MESSAGES.cancelApproval.proposeReasonDisplayLabel}
                span={2}
              >
                {latestCancelRequest.reason}
              </Descriptions.Item>

              {latestCancelRequest.status !== 'PENDING' && (
                <>
                  <Descriptions.Item label={MESSAGES.cancelApproval.reviewerLabel}>
                    {latestCancelRequest.reviewedByStaffName} (
                    {latestCancelRequest.reviewedByStaffCode})
                  </Descriptions.Item>
                  <Descriptions.Item label={MESSAGES.cancelApproval.reviewedAtLabel}>
                    {latestCancelRequest.reviewedAt
                      ? formatDateTime(latestCancelRequest.reviewedAt)
                      : '—'}
                  </Descriptions.Item>
                  <Descriptions.Item
                    label={MESSAGES.cancelApproval.reviewReasonDisplayLabel}
                    span={2}
                  >
                    {latestCancelRequest.reviewReason ?? '—'}
                  </Descriptions.Item>
                  {latestCancelRequest.depositHandlingNote && (
                    <Descriptions.Item
                      label={MESSAGES.cancelApproval.depositHandlingDisplayLabel}
                      span={2}
                    >
                      {latestCancelRequest.depositHandlingNote}
                    </Descriptions.Item>
                  )}
                </>
              )}
            </Descriptions>
          </Card>
        )}

        <Row gutter={[token.paddingLG, token.paddingLG]}>
          {/* Cột trái: Khách hàng + Trang phục + Khoản thu + Lịch sử đơn */}
          <Col xs={24} lg={15}>
            <Flex vertical gap={token.padding}>
              <Card size="small" title={MESSAGES.orders.detail.customerBlockTitle}>
                <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
                  <Descriptions.Item label="Khách hàng">
                    {order.customerName} ({order.customerCode})
                  </Descriptions.Item>
                  <Descriptions.Item label="SĐT khách hàng">
                    {order.customerPhone}
                  </Descriptions.Item>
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
                    <Descriptions.Item label="Địa chỉ giao" span={2}>
                      {order.deliveryAddress}
                    </Descriptions.Item>
                  )}
                  {order.createdByStaffName && (
                    <Descriptions.Item label="Người tạo đơn" span={2}>
                      {order.createdByStaffName} ({order.createdByStaffCode})
                    </Descriptions.Item>
                  )}
                  {order.actualHandoverAt && (
                    <Descriptions.Item
                      label={MESSAGES.handover.orderInfoCard.actualHandoverAt}
                      span={2}
                    >
                      {formatDateTime(order.actualHandoverAt)} ({order.handoverByStaffName} –{' '}
                      {order.handoverByStaffCode})
                    </Descriptions.Item>
                  )}
                  {order.actualReturnAt && (
                    <Descriptions.Item
                      label={MESSAGES.handover.orderInfoCard.actualReturnAt}
                      span={2}
                    >
                      {formatDateTime(order.actualReturnAt)} ({order.returnByStaffName} –{' '}
                      {order.returnByStaffCode})
                    </Descriptions.Item>
                  )}
                  {order.returnNote && (
                    <Descriptions.Item
                      label={MESSAGES.handover.orderInfoCard.returnNote}
                      span={2}
                    >
                      {order.returnNote}
                    </Descriptions.Item>
                  )}
                </Descriptions>
              </Card>

              <Card size="small" title={MESSAGES.orders.detail.costumesBlockTitle}>
                <DataTable<OrderCostumeLine>
                  rowKey="id"
                  columns={costumeColumns}
                  dataSource={order.items}
                  size="small"
                />
              </Card>

              <Card size="small" title={MESSAGES.payments.paymentHistoryTitle}>
                <DataTable<PaymentRecord>
                  rowKey="id"
                  columns={paymentColumns}
                  dataSource={payments}
                  size="small"
                  emptyMessage={MESSAGES.payments.paymentHistoryEmpty}
                />
              </Card>

              <Card size="small" title={MESSAGES.orders.detail.historyBlockTitle}>
                <DataTable<AuditLogEntry>
                  rowKey="id"
                  columns={historyColumns}
                  dataSource={history}
                  size="small"
                  emptyMessage={MESSAGES.orders.detail.emptyHistory}
                />
              </Card>
            </Flex>
          </Col>

          {/* Cột phải: Khối Thanh toán + Bill chuyển khoản (4.2.4) + QR đặt trước tại quầy */}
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

              {/* Khối bill chuyển khoản (SCR-4.2.4-04 — chỉ hiện khi đơn đã có bill) */}
              {order.billImageUrl && (
                <Card size="small" title={MESSAGES.deposit.billBlockTitle}>
                  <Flex vertical gap={token.paddingSM}>
                    <Image
                      src={order.billImageUrl}
                      alt={`Bill ${order.orderCode}`}
                      width="100%"
                      style={{
                        maxHeight: 240,
                        objectFit: 'contain',
                        borderRadius: token.borderRadius,
                        border: `1px solid ${token.colorBorder}`,
                      }}
                    />
                    <Descriptions column={1} size="small" bordered>
                      {order.billUploadedAt && (
                        <Descriptions.Item label={MESSAGES.deposit.billUploadedAtLabel}>
                          {formatDateTime(order.billUploadedAt)}
                        </Descriptions.Item>
                      )}
                      <Descriptions.Item label={MESSAGES.deposit.billRequiredDepositLabel}>
                        <Typography.Text strong>
                          {formatVndNumber(order.scheduleDeposit)} đ
                        </Typography.Text>
                      </Descriptions.Item>
                      <Descriptions.Item label={MESSAGES.deposit.billTransferContentLabel}>
                        <Typography.Text strong>{transferContent}</Typography.Text>
                      </Descriptions.Item>
                    </Descriptions>
                  </Flex>
                </Card>
              )}

              {order.status === 'PENDING_DEPOSIT' &&
                order.orderType === 'COUNTER_PREORDER' && (
                  <QrDepositBox
                    orderCode={order.orderCode}
                    scheduleDeposit={order.scheduleDeposit}
                    subtitle={MESSAGES.orders.create.preorderHoldDesc}
                  />
                )}
            </Flex>
          </Col>
        </Row>
      </Flex>

      {/* Mẫu in A4 ẩn trên màn hình, chỉ hiển thị khi in (AC 4.3.6) */}
      {showPrintButton && <PrintableRentalSlip order={order} />}

      {staffUser && (
        <>
          <RecordPaymentModal
            open={recordPaymentOpen}
            callerId={staffUser.id}
            collectorDisplayName={`${staffUser.fullName} (${staffUser.employeeCode})`}
            order={order}
            onClose={() => setRecordPaymentOpen(false)}
            onSuccess={() => {
              setRecordPaymentOpen(false);
              void loadOrder();
            }}
          />

          <ReconcileTransactionModal
            open={reconcileOpen}
            callerId={staffUser.id}
            transactionId={latestReconciliation?.id ?? null}
            canPerformReconciliation={canReconcile}
            onClose={() => setReconcileOpen(false)}
            onReconciled={() => {
              setReconcileOpen(false);
              void loadOrder();
            }}
          />

          <ProposeCancelModal
            open={proposeCancelOpen}
            callerId={staffUser.id}
            order={order}
            onClose={() => setProposeCancelOpen(false)}
            onSuccess={() => {
              setProposeCancelOpen(false);
              void loadOrder();
            }}
          />

          <CancelRequestDetailModal
            open={cancelDetailModalState.open}
            callerId={staffUser.id}
            requestId={latestCancelRequest?.id ?? null}
            initialAction={cancelDetailModalState.initialAction}
            onClose={() =>
              setCancelDetailModalState((prev) => ({ ...prev, open: false }))
            }
            onProcessed={() => {
              setCancelDetailModalState((prev) => ({ ...prev, open: false }));
              void loadOrder();
            }}
          />
        </>
      )}
    </>
  );
}
