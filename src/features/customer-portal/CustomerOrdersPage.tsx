import { Button, Card, Flex, Space, Spin, Typography, theme } from 'antd';
import dayjs from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoadErrorState, StatusTag } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { getMyOrders } from '@/services/customerOrderService';
import type { RentalOrderRecord } from '@/types/handover';
import { DATE_DISPLAY_FORMAT } from '@/utils/date';
import { formatVndNumber } from '@/utils/string';

/**
 * 4.1.6 (L3-12) – Màn hình "Đơn của tôi":
 * - Hiển thị mọi đơn của chính khách ở tất cả 6 trạng thái, mới nhất lên trên, cuộn không phân trang.
 * - "Tổng tiền" trên thẻ là tiền thuê sau chiết khấu (không gồm cọc bảo đảm) theo AC 4.1.6 AC2.3.
 */
export default function CustomerOrdersPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { customerUser } = useAuth();

  const [orders, setOrders] = useState<RentalOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!customerUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getMyOrders(customerUser.id);
      setOrders(list);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [customerUser]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  return (
    <Flex vertical gap={token.padding}>
      <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
        {MESSAGES.customerPortal.myOrdersTitle}
      </Typography.Title>

      {loadError ? (
        <LoadErrorState message={loadError} onRetry={() => void fetchOrders()} />
      ) : loading ? (
        <Flex align="center" justify="center" style={{ minHeight: 220 }}>
          <Spin size="large" />
        </Flex>
      ) : orders.length === 0 ? (
        <Card>
          <Flex
            vertical
            align="center"
            gap={token.padding}
            style={{ padding: `${token.paddingLG * 1.5}px 0` }}
          >
            <Typography.Text type="secondary">
              {MESSAGES.customerPortal.myOrdersEmpty}
            </Typography.Text>
            <Button type="primary" onClick={() => navigate('/')}>
              {MESSAGES.customerPortal.viewCatalogButton}
            </Button>
          </Flex>
        </Card>
      ) : (
        <Flex vertical gap={token.paddingSM}>
          {orders.map((order) => {
            const firstItem = order.items[0];
            const otherCount = Math.max(0, order.items.length - 1);
            const rentalAfterDiscount = order.rentalSubtotal - order.discount;
            const dateRangeText = `${dayjs(order.expectedPickupAt).format(DATE_DISPLAY_FORMAT)} đến ${dayjs(order.expectedReturnAt).format(DATE_DISPLAY_FORMAT)}`;

            return (
              <Card key={order.id} styles={{ body: { padding: token.padding } }}>
                <Flex wrap align="center" justify="space-between" gap={token.padding}>
                  <Flex vertical gap={4} style={{ flex: '1 1 300px' }}>
                    <Space size={token.paddingSM} wrap>
                      <Typography.Text strong style={{ fontSize: token.fontSizeHeading4 }}>
                        {order.orderCode}
                      </Typography.Text>
                      <StatusTag status={order.status} />
                    </Space>

                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      Ngày thuê: {dateRangeText}
                    </Typography.Text>

                    <Typography.Text>
                      {firstItem ? firstItem.costumeName : '—'}
                      {otherCount > 0 ? ` ${MESSAGES.customerPortal.andMoreModels(otherCount)}` : ''}
                    </Typography.Text>
                  </Flex>

                  <Flex vertical align="end" gap={4}>
                    <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
                      {MESSAGES.customerPortal.myOrdersTotalLabel}
                    </Typography.Text>
                    <Typography.Text
                      strong
                      style={{ color: token.colorPrimary, fontSize: token.fontSizeHeading4 }}
                    >
                      {formatVndNumber(rentalAfterDiscount)} đ
                    </Typography.Text>
                    <Link
                      to={`/my-orders/${order.id}`}
                      style={{ color: token.colorPrimary, fontWeight: 500 }}
                    >
                      {MESSAGES.handover.viewDetailAction}
                    </Link>
                  </Flex>
                </Flex>
              </Card>
            );
          })}
        </Flex>
      )}
    </Flex>
  );
}
