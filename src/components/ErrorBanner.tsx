import { Button, Flex, theme } from 'antd';
import type { ReactNode } from 'react';
import { MESSAGES } from '@/constants/messages';

export interface ErrorBannerProps {
  message: string;
  /** Liên kết điều hướng tùy chọn (VD: "Xem đơn Chờ cọc" khi khách bị chặn đặt đơn mới) */
  action?: ReactNode;
}

/**
 * Banner lỗi đặt trên form hoặc đầu danh sách.
 */
export function ErrorBanner({ message, action }: ErrorBannerProps) {
  const { token } = theme.useToken();

  return (
    <Flex
      role="alert"
      align="center"
      justify="space-between"
      wrap
      gap={token.paddingSM}
      style={{
        padding: `${token.paddingSM}px ${token.padding}px`,
        border: `1px solid ${token.colorError}`,
        borderRadius: token.borderRadius,
        backgroundColor: 'var(--app-color-error-bg)',
        color: token.colorError,
        fontSize: token.fontSize,
        lineHeight: 1.5,
      }}
    >
      <span>{message}</span>
      {action}
    </Flex>
  );
}

export interface LoadErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

/**
 * Trạng thái lỗi tải dữ liệu có nút "Thử lại" theo AC 1.2.7 mục 7 và AC 2.1.3 mục 6.
 */
export function LoadErrorState({ message, onRetry }: LoadErrorStateProps) {
  const { token } = theme.useToken();

  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={token.padding}
      style={{
        padding: `${token.paddingLG * 1.5}px ${token.padding}px`,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: token.borderRadius,
        backgroundColor: token.colorBgContainer,
      }}
    >
      <ErrorBanner message={message ?? MESSAGES.common.loadError} />
      {onRetry && (
        <Button type="default" onClick={onRetry}>
          {MESSAGES.common.retry}
        </Button>
      )}
    </Flex>
  );
}
