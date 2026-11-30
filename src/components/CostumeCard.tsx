import { Card, Flex, Typography, theme } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import type { CostumeCardItem } from '@/types/common';
import { formatPricePerDay } from '@/utils/string';
import { StockTag } from './StockTag';

export interface CostumeCardProps {
  item: CostumeCardItem;
  onClick?: (item: CostumeCardItem) => void;
}

export function CostumeCard({ item, onClick }: CostumeCardProps) {
  const { token } = theme.useToken();
  const isOutOfStock = item.stockStatus === 'OUT_OF_STOCK';

  return (
    <Card
      hoverable={Boolean(onClick)}
      onClick={onClick ? () => onClick(item) : undefined}
      style={{
        opacity: isOutOfStock ? 0.55 : 1,
        overflow: 'hidden',
      }}
      styles={{ body: { padding: token.padding } }}
      cover={
        item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            style={{ width: '100%', height: 220, objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <Flex
            align="center"
            justify="center"
            style={{
              width: '100%',
              height: 220,
              backgroundColor: token.colorBgContainerDisabled,
              color: token.colorTextSecondary,
            }}
          >
            <PictureOutlined style={{ fontSize: 32 }} />
          </Flex>
        )
      }
    >
      <Flex vertical gap={token.paddingSM}>
        <Typography.Text strong className="app-costume-card-title" title={item.name}>
          {item.name}
        </Typography.Text>

        <Flex align="center" justify="space-between" gap={token.paddingSM}>
          <Typography.Text strong style={{ color: token.colorPrimary }}>
            {formatPricePerDay(item.pricePerDay)}
          </Typography.Text>
          <StockTag status={item.stockStatus} />
        </Flex>

        {!isOutOfStock && item.availableSizes && item.availableSizes.length > 0 && (
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            Size còn: {item.availableSizes.join(', ')}
          </Typography.Text>
        )}
      </Flex>
    </Card>
  );
}
