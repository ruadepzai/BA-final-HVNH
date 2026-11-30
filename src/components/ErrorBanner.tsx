import { Button, Flex, Typography, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';

export interface ErrorBannerProps {
  message: string;
}

/**
 * Banner lỗi theo docs/01_design-system.md:
 * Khung đỏ đặt trên form hoặc đầu danh sách, chỉ có chữ, không có nút.
 */
export function ErrorBanner({ message }: ErrorBannerProps) {
  const { token } = theme.useToken();

  return (
    <div
      role="alert"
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
      {message}
    </div>
  );
}

export interface LoadErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

/**
 * Trạng thái lỗi tải dữ liệu có nút "Thử lại" theo AC 1.2.7 mục 7 và AC 2.1.3 mục 6.
 * TODO(open-question): Xem docs/OPEN_QUESTIONS.md mục 7 (Banner lỗi không nút vs lỗi tải danh sách có nút "Thử lại").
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
      <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
        Lỗi kết nối hoặc tải dữ liệu khác với trạng thái danh sách trống.
      </Typography.Text>
    </Flex>
  );
}
