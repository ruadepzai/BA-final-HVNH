import { Flex, Typography, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';

export interface EmptyStateProps {
  message?: string;
  entityName?: string;
  isFiltered?: boolean;
}

/**
 * Trạng thái rỗng theo docs/01_design-system.md:
 * "Chưa có ... nào." hoặc "Không tìm thấy kết quả phù hợp. Hãy đổi từ khóa hoặc bộ lọc." (không có nút).
 */
export function EmptyState({ message, entityName, isFiltered = false }: EmptyStateProps) {
  const { token } = theme.useToken();

  const resolvedMessage =
    message ??
    (isFiltered
      ? MESSAGES.common.defaultEmptyFilter
      : MESSAGES.common.defaultEmptyList(entityName ?? 'dữ liệu'));

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        padding: `${token.paddingLG * 1.5}px ${token.padding}px`,
      }}
    >
      <Typography.Text type="secondary">{resolvedMessage}</Typography.Text>
    </Flex>
  );
}
