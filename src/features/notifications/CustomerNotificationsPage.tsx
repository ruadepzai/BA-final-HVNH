import { Card, Flex, Space, Spin, Tag, Typography, theme } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import {
  getCustomerNotifications,
  markCustomerNotificationRead,
} from '@/services/notificationService';
import type { CustomerNotificationItem } from '@/types/notification';
import { formatDateTime } from '@/utils/date';

/**
 * 7.1.1 (SCR-7.1.1-01) – Danh sách Thông báo của khách hàng:
 * - Hiển thị TB-K1 đến TB-K4 của riêng khách đang đăng nhập, mới nhất ở trên cùng.
 * - Phân biệt rõ Chưa đọc (nền nhạt primary, tiêu đề đậm, nhãn Chưa đọc) và Đã đọc.
 * - Trạng thái rỗng: "Chưa có thông báo."
 * - Bấm một thông báo → đánh dấu Đã đọc (giảm số chưa đọc ở chuông đi 1) và mở màn đích (4.1.6 / 4.1.7).
 */
export default function CustomerNotificationsPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { customerUser } = useAuth();

  const [items, setItems] = useState<CustomerNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!customerUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getCustomerNotifications(customerUser.id);
      setItems(list);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [customerUser]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleOpenNotification = async (item: CustomerNotificationItem) => {
    if (!customerUser) return;
    await markCustomerNotificationRead(customerUser.id, item.id);
    navigate(item.targetPath);
  };

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  return (
    <Flex justify="center">
      <Flex vertical gap={token.padding} style={{ width: '100%', maxWidth: 820 }}>
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.notifications.pageTitle}
        </Typography.Title>

        {loadError && <ErrorBanner message={loadError} />}

        <Card styles={{ body: { padding: items.length === 0 ? token.paddingLG : 0 } }}>
          {items.length === 0 ? (
            <EmptyState message={MESSAGES.notifications.emptyMessage} />
          ) : (
            <Flex vertical>
              {items.map((item, idx) => {
                const isUnread = !item.isRead;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => void handleOpenNotification(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        void handleOpenNotification(item);
                      }
                    }}
                    style={{
                      padding: token.padding,
                      cursor: 'pointer',
                      backgroundColor: isUnread
                        ? token.colorPrimaryBg
                        : token.colorBgContainer,
                      borderBottom:
                        idx < items.length - 1
                          ? `1px solid ${token.colorBorder}`
                          : 'none',
                    }}
                  >
                    <Flex justify="space-between" align="flex-start" gap={token.paddingSM} wrap>
                      <Space align="center" size={token.paddingXS}>
                        <BellOutlined
                          style={{
                            color: isUnread
                              ? token.colorPrimary
                              : token.colorTextSecondary,
                          }}
                        />
                        <Typography.Text strong={isUnread}>
                          {MESSAGES.notifications.customerEventLabels[item.code]}
                        </Typography.Text>
                        <Tag
                          style={{
                            marginInlineEnd: 0,
                            backgroundColor: isUnread
                              ? token.colorPrimary
                              : token.colorBgContainerDisabled,
                            color: isUnread
                              ? token.colorBgContainer
                              : token.colorTextSecondary,
                            border: 'none',
                            fontWeight: isUnread ? 600 : 400,
                          }}
                        >
                          {isUnread
                            ? MESSAGES.notifications.unreadBadge
                            : MESSAGES.notifications.readBadge}
                        </Tag>
                      </Space>

                      <Typography.Text
                        type="secondary"
                        style={{ fontSize: token.fontSizeSM }}
                      >
                        {formatDateTime(item.createdAt)}
                      </Typography.Text>
                    </Flex>

                    <Typography.Paragraph
                      style={{
                        marginTop: token.paddingXS,
                        marginBottom: 0,
                        fontWeight: isUnread ? 500 : 400,
                      }}
                    >
                      {item.content}
                    </Typography.Paragraph>
                  </div>
                );
              })}
            </Flex>
          )}
        </Card>
      </Flex>
    </Flex>
  );
}
