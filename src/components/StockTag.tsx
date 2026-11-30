import { Tag, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';
import type { StockStatus } from '@/types/common';

export interface StockTagProps {
  status: StockStatus;
}

export function StockTag({ status }: StockTagProps) {
  const { token } = theme.useToken();
  const isAvailable = status === 'AVAILABLE';

  return (
    <Tag
      style={{
        backgroundColor: isAvailable ? token.colorSuccess : token.colorError,
        color: token.colorWhite,
        border: 'none',
        fontWeight: 500,
        marginInlineEnd: 0,
      }}
    >
      {isAvailable ? MESSAGES.stock.available : MESSAGES.stock.outOfStock}
    </Tag>
  );
}
