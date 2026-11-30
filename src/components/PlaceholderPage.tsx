import { Card, Flex, Space, Tag, Typography, theme } from 'antd';
import { MESSAGES } from '@/constants/messages';

export interface PlaceholderPageProps {
  title: string;
  moduleCode: string;
  description: string;
  plannedFeatures?: string[];
}

export function PlaceholderPage({
  title,
  moduleCode,
  description,
  plannedFeatures,
}: PlaceholderPageProps) {
  const { token } = theme.useToken();

  return (
    <Flex vertical gap={token.padding}>
      <div>
        <Space align="center" size={token.paddingSM} wrap>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {title}
          </Typography.Title>
          <Tag color="processing">{moduleCode}</Tag>
        </Space>
        <Typography.Paragraph type="secondary" style={{ marginTop: 4, marginBottom: 0 }}>
          {description}
        </Typography.Paragraph>
      </div>

      <Card>
        <Flex vertical gap={token.paddingSM}>
          <Typography.Text strong>{MESSAGES.common.inConstructionTitle}</Typography.Text>
          <Typography.Text type="secondary">{MESSAGES.common.inConstructionDesc}</Typography.Text>
          {plannedFeatures && plannedFeatures.length > 0 && (
            <ul style={{ margin: `${token.paddingSM}px 0 0`, paddingLeft: 20 }}>
              {plannedFeatures.map((feat) => (
                <li key={feat}>
                  <Typography.Text>{feat}</Typography.Text>
                </li>
              ))}
            </ul>
          )}
        </Flex>
      </Card>
    </Flex>
  );
}
