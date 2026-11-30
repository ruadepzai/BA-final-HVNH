import {
  Breadcrumb,
  Button,
  Card,
  Descriptions,
  Flex,
  Space,
  Spin,
  Typography,
  theme,
} from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CostumeLineItem, ErrorBanner, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getOrderDetailById } from '@/services/handoverService';
import type { RentalOrderRecord } from '@/types/handover';
import { formatDateTime } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

/**
 * Màn Chi tiết đơn thuê tối giản (/admin/orders/:id) làm điểm nối vào 6.1.1 & 6.1.2
 * và hiển thị kết quả Giờ giao thực tế / Giờ nhận thực tế sau khi xác nhận.
 */
export default function OrderDetailHandoverPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { staffUser, hasStaffPermission } = useAuth();

  const canHandover = hasStaffPermission('CONFIRM_HANDOVER');
  const canReturn = hasStaffPermission('CONFIRM_RETURN');

  const [order, setOrder] = useState<RentalOrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!staffUser || !id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const detail = await getOrderDetailById(staffUser.id, id);
      setOrder(detail);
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
          { title: order.orderCode },
        ]}
      />

      <Flex align="center" justify="space-between" wrap gap={token.paddingSM}>
        <Space align="center" size={token.paddingSM}>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.handover.orderDetailTitle(order.orderCode)}
          </Typography.Title>
          <StatusTag status={order.status} />
        </Space>

        <Space>
          <Button type="default" onClick={() => navigate('/admin/orders')}>
            {MESSAGES.common.back}
          </Button>
          {canHandover && order.status === 'BOOKED' && (
            <Button
              type="primary"
              onClick={() => navigate(`/admin/orders/${order.id}/handover`)}
            >
              {MESSAGES.handover.confirmHandoverButton}
            </Button>
          )}
          {canReturn && order.status === 'RENTING' && (
            <Button
              type="primary"
              onClick={() => navigate(`/admin/orders/${order.id}/return`)}
            >
              {MESSAGES.handover.confirmReturnButton}
            </Button>
          )}
        </Space>
      </Flex>

      <Card>
        <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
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
          <Descriptions.Item label={MESSAGES.handover.orderInfoCard.remainingAmount}>
            <Typography.Text
              strong
              style={{
                color: order.remainingAmount > 0 ? token.colorError : token.colorSuccess,
              }}
            >
              {formatVndNumber(order.remainingAmount)} đ
            </Typography.Text>
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.handover.orderInfoCard.actualHandoverAt}>
            {order.actualHandoverAt
              ? `${formatDateTime(order.actualHandoverAt)} (${order.handoverByStaffName} – ${order.handoverByStaffCode})`
              : '—'}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.handover.orderInfoCard.actualReturnAt}>
            {order.actualReturnAt
              ? `${formatDateTime(order.actualReturnAt)} (${order.returnByStaffName} – ${order.returnByStaffCode})`
              : '—'}
          </Descriptions.Item>
          <Descriptions.Item label={MESSAGES.handover.orderInfoCard.returnNote}>
            {order.returnNote ?? '—'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title={MESSAGES.handover.orderInfoCard.costumeList}>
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
    </Flex>
  );
}
