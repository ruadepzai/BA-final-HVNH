import { Flex, Typography, theme } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { MESSAGES } from '@/constants/messages';
import type { CostumeLineData } from '@/types/common';

export interface CostumeLineItemProps {
  item: CostumeLineData;
}

export function CostumeLineItem({ item }: CostumeLineItemProps) {
  const { token } = theme.useToken();

  return (
    <Flex
      align="center"
      gap={token.paddingSM}
      style={{
        padding: token.paddingSM,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: token.borderRadius,
        backgroundColor: token.colorBgContainer,
      }}
    >
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          style={{
            width: 48,
            height: 48,
            objectFit: 'cover',
            borderRadius: token.borderRadius,
            flexShrink: 0,
          }}
        />
      ) : (
        <Flex
          align="center"
          justify="center"
          style={{
            width: 48,
            height: 48,
            borderRadius: token.borderRadius,
            backgroundColor: token.colorBgContainerDisabled,
            color: token.colorTextSecondary,
            flexShrink: 0,
          }}
        >
          <PictureOutlined />
        </Flex>
      )}

      <Flex vertical style={{ flex: 1, minWidth: 0 }}>
        <Typography.Text strong ellipsis>
          {item.name}
        </Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
          {item.code} – {item.size}
        </Typography.Text>
      </Flex>

      <Typography.Text strong style={{ whiteSpace: 'nowrap' }}>
        {MESSAGES.common.quantityPrefix} {item.quantity}
      </Typography.Text>
    </Flex>
  );
}
