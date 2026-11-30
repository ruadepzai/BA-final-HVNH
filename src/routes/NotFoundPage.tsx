import { Button, Card, Flex, Space, Typography, theme } from 'antd';
import { useNavigate } from 'react-router-dom';
import { MESSAGES } from '@/constants/messages';

export default function NotFoundPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();

  return (
    <Flex
      align="center"
      justify="center"
      style={{
        minHeight: '100vh',
        backgroundColor: token.colorBgLayout,
        padding: token.paddingLG,
      }}
    >
      <Card style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
        <Flex vertical align="center" gap={token.padding}>
          <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
            {MESSAGES.auth.notFoundTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            {MESSAGES.auth.notFoundMessage}
          </Typography.Text>
          <Space>
            <Button type="default" onClick={() => navigate('/')}>
              {MESSAGES.layout.internal.goToCustomerPortal}
            </Button>
            <Button type="primary" onClick={() => navigate('/admin/login')}>
              {MESSAGES.layout.customer.staffPortal}
            </Button>
          </Space>
        </Flex>
      </Card>
    </Flex>
  );
}
