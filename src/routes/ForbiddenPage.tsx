import { Button, Card, Flex, Typography, theme } from 'antd';
import { StopOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { ErrorBanner } from '@/components';
import { MESSAGES } from '@/constants/messages';

/**
 * Trang 403 – Hiển thị khi người dùng truy cập chức năng hoặc URL ngoài quyền (AC 2.1.1 mục 6).
 */
export default function ForbiddenPage() {
  const { token } = theme.useToken();
  const navigate = useNavigate();

  return (
    <Card style={{ maxWidth: 560, margin: `${token.paddingLG}px auto` }}>
      <Flex vertical align="center" gap={token.padding}>
        <StopOutlined style={{ fontSize: 40, color: token.colorError }} />
        <Typography.Title level={2} style={{ margin: 0, fontSize: token.fontSizeHeading2 }}>
          {MESSAGES.auth.forbiddenTitle}
        </Typography.Title>
        <div style={{ width: '100%' }}>
          <ErrorBanner message={MESSAGES.auth.forbiddenMessage} />
        </div>
        <Button type="primary" onClick={() => navigate('/admin/orders', { replace: true })}>
          {MESSAGES.auth.backToAllowedPage}
        </Button>
      </Flex>
    </Card>
  );
}
