import { Alert, Button, Card, Flex, Space, Typography, theme } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getOrdersForHandoverDemo } from '@/services/handoverService';
import type { OrderStatus } from '@/types/common';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

/**
 * Trang /admin/orders (điểm vào kiểm thử Module 6.1 – Bàn giao và nhận lại trang phục).
 * Các chức năng tạo/sửa/hủy đơn và thu tiền (4.3, 4.4, 5.1) triển khai ở lượt sau.
 */
export default function OrderHandoverEntryPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser, hasStaffPermission } = useAuth();
  const canHandover = hasStaffPermission('CONFIRM_HANDOVER');
  const canReturn = hasStaffPermission('CONFIRM_RETURN');

  const [orders, setOrders] = useState<RentalOrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!staffUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getOrdersForHandoverDemo(staffUser.id);
      setOrders(list);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [staffUser]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const columns: ColumnsType<RentalOrderRecord> = [
    {
      title: 'Mã đơn',
      dataIndex: 'orderCode',
      key: 'orderCode',
      width: 120,
      render: (code: string) => <Typography.Text strong>{code}</Typography.Text>,
    },
    {
      title: MESSAGES.handover.orderInfoCard.customer,
      key: 'customer',
      width: 220,
      render: (_, record) => (
        <Flex vertical>
          <Typography.Text strong>{record.customerName}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {record.customerCode} · {record.customerPhone}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: MESSAGES.handover.orderInfoCard.expectedPickup,
      dataIndex: 'expectedPickupAt',
      key: 'expectedPickupAt',
      width: 155,
      render: (iso: string) => formatDateTime(iso),
    },
    {
      title: MESSAGES.handover.orderInfoCard.expectedReturn,
      dataIndex: 'expectedReturnAt',
      key: 'expectedReturnAt',
      width: 155,
      render: (iso: string) => formatDateTime(iso),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      width: 135,
      render: (status: OrderStatus) => <StatusTag status={status} />,
    },
    {
      title: MESSAGES.handover.orderInfoCard.remainingAmount,
      dataIndex: 'remainingAmount',
      key: 'remainingAmount',
      width: 165,
      align: 'right',
      render: (val: number) => (
        <Typography.Text
          strong
          style={{ color: val > 0 ? token.colorError : token.colorSuccess }}
        >
          {formatVndNumber(val)} đ
        </Typography.Text>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 240,
      render: (_, record) => (
        <Space size={4} wrap>
          <Button
            type="link"
            size="small"
            onClick={() => navigate(`/admin/orders/${record.id}`)}
          >
            {MESSAGES.handover.viewDetailAction}
          </Button>
          {canHandover && record.status === 'BOOKED' && (
            <Button
              type="primary"
              size="small"
              onClick={() => navigate(`/admin/orders/${record.id}/handover`)}
            >
              {MESSAGES.handover.confirmHandoverButton}
            </Button>
          )}
          {canReturn && record.status === 'RENTING' && (
            <Button
              type="primary"
              size="small"
              onClick={() => navigate(`/admin/orders/${record.id}/return`)}
            >
              {MESSAGES.handover.confirmReturnButton}
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Flex vertical gap={token.padding}>
      <div>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.handover.ordersListTitle}
        </Typography.Title>
        <Typography.Text type="secondary">
          {MESSAGES.handover.ordersListSubtitle}
        </Typography.Text>
      </div>

      <Alert
        type="info"
        showIcon
        title="Gợi ý kiểm thử Module 6.1 (đăng nhập vai trò NV Kho hoặc Trưởng BP Kho): DT000101 (Đã đặt, còn nợ 0 đ → giao được), DT000102 (Đã đặt, còn nợ 1.850.000 đ → bị chặn giao), DT000103 & DT000104 (Đang thuê → xác nhận nhận lại)."
      />

      <Card styles={{ body: { padding: token.padding } }}>
        <DataTable<RentalOrderRecord>
          rowKey="id"
          columns={columns}
          dataSource={orders}
          loading={loading}
          loadError={loadError}
          onRetry={() => void loadOrders()}
          emptyMessage="Chưa có đơn thuê nào."
        />
      </Card>
    </Flex>
  );
}
