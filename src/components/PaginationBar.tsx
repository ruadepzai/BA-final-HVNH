import { Button, Flex, Typography, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}

/**
 * Phân trang theo docs/01_design-system.md:
 * "Trước", "Sau", "Trang x/y"
 */
export function PaginationBar({
  page,
  totalPages,
  totalItems,
  onPageChange,
  disabled = false,
}: PaginationBarProps) {
  const { token } = theme.useToken();
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);

  return (
    <Flex
      align="center"
      justify="space-between"
      wrap
      gap={token.paddingSM}
      style={{ marginTop: token.padding }}
    >
      <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
        {typeof totalItems === 'number' ? `Tổng ${totalItems} bản ghi` : ''}
      </Typography.Text>

      <Flex align="center" gap={token.paddingSM}>
        <Button
          type="default"
          disabled={disabled || safePage <= 1}
          onClick={() => {
            if (safePage > 1) onPageChange(safePage - 1);
          }}
        >
          {MESSAGES.common.previous}
        </Button>

        <Typography.Text
          style={{
            minWidth: 88,
            textAlign: 'center',
            fontWeight: 500,
          }}
        >
          {MESSAGES.common.pageOf(safePage, safeTotalPages)}
        </Typography.Text>

        <Button
          type="default"
          disabled={disabled || safePage >= safeTotalPages}
          onClick={() => {
            if (safePage < safeTotalPages) onPageChange(safePage + 1);
          }}
        >
          {MESSAGES.common.next}
        </Button>
      </Flex>
    </Flex>
  );
}
