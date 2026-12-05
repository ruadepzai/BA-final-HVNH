import { Flex, Typography, theme } from 'antd';
import type { ReactNode } from 'react';
import { MESSAGES } from '@/constants/messages';

export interface EmptyStateProps {
  message?: string;
  entityName?: string;
  isFiltered?: boolean;
  action?: ReactNode;
}

/**
 * Trạng thái rỗng theo docs/01_design-system.md:
 * "Chưa có ... nào." hoặc "Không tìm thấy kết quả phù hợp. Hãy đổi từ khóa hoặc bộ lọc."
 * Hỗ trợ nút thao tác phụ (VD: "Xóa bộ lọc" theo AC 3.1.6 AC4.2).
 */
export function EmptyState({
  message,
  entityName,
  isFiltered = false,
  action,
}: EmptyStateProps) {
  const { token } = theme.useToken();

  const resolvedMessage =
    message ??
    (isFiltered
      ? MESSAGES.common.defaultEmptyFilter
      : MESSAGES.common.defaultEmptyList(entityName ?? 'dữ liệu'));

  return (
    <Flex
      vertical
      align="center"
      justify="center"
      gap={token.paddingSM}
      style={{
        padding: `${token.paddingLG * 1.5}px ${token.padding}px`,
      }}
    >
      <Typography.Text type="secondary">{resolvedMessage}</Typography.Text>
      {action}
    </Flex>
  );
}
