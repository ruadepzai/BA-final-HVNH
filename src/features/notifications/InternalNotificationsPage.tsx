import { Button, Card, Flex, Space, Spin, Tag, Typography, theme } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import { ServiceError } from '@/services/delay';
import {
  getInternalNotificationsForStaff,
  markInternalNotificationRead,
} from '@/services/notificationService';
import type { InternalNotificationItem } from '@/types/notification';
import { formatDateTime } from '@/utils/date';

/**
 * 7.1.2 (SCR-7.1.2-01) – Danh sách Thông báo nội bộ:
 * - Mỗi nhân viên chỉ thấy thông báo của đúng vai trò mình (TB-N1: Kế toán; TB-N2: Chủ & Trưởng BP Kinh doanh; TB-N3: NV Kho).
 * - Mới nhất ở trên cùng; phân biệt rõ Chưa đọc / Đã đọc; rỗng hiển thị "Chưa có thông báo."
 * - Bấm dòng (hoặc bấm từng số liệu trên TB-N3) → đánh dấu Đã đọc (giảm số chuông Header đi 1) và mở màn đích đã lọc sẵn.
 */
export default function InternalNotificationsPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const { staffUser, refreshStaffSession } = useAuth();

  const [items, setItems] = useState<InternalNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!staffUser) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getInternalNotificationsForStaff(staffUser.id);
      setItems(list);
    } catch (err) {
      if (err instanceof ServiceError && err.code === 'LOCKED') {
        refreshStaffSession();
        return;
      }
      setLoadError(err instanceof Error ? err.message : MESSAGES.common.loadError);
    } finally {
      setLoading(false);
    }
  }, [staffUser, refreshStaffSession]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleOpenTarget = async (item: InternalNotificationItem, targetPath: string) => {
    if (!staffUser) return;
    await markInternalNotificationRead(staffUser.id, item.id);
    navigate(targetPath);
  };

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: 240 }}>
        <Spin size="large" />
      </Flex>
    );
  }

  return (
    <Flex vertical gap={token.padding}>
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
                  onClick={() => void handleOpenTarget(item, item.targetPath)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      void handleOpenTarget(item, item.targetPath);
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
                        {MESSAGES.notifications.internalEventLabels[item.code]}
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
                      marginBottom: item.secondaryLinks?.length ? token.paddingXS : 0,
                      fontWeight: isUnread ? 500 : 400,
                    }}
                  >
                    {item.content}
                  </Typography.Paragraph>

                  {/* TB-N3: 2 lối mở bộ lọc riêng cho đơn đến hạn trả hôm nay & đơn đến lấy ngày mai (AC-7.1.2-04.3) */}
                  {item.secondaryLinks && item.secondaryLinks.length > 0 && (
                    <Space wrap>
                      {item.secondaryLinks.map((link) => (
                        <Button
                          key={link.targetPath}
                          type="default"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleOpenTarget(item, link.targetPath);
                          }}
                        >
                          {link.label}
                        </Button>
                      ))}
                    </Space>
                  )}
                </div>
              );
            })}
          </Flex>
        )}
      </Card>
    </Flex>
  );
}
