import { Flex, Layout, Typography, theme } from 'antd';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { CustomerHeader } from '@/components/CustomerHeader';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';

const { Content, Footer } = Layout;

/**
 * Layout khách theo docs/01_design-system.md:
 * - Header khách dùng chung component CustomerHeader
 * - Footer khách: tên tiệm, địa chỉ, giờ mở cửa, số điện thoại, link Facebook
 * - Responsive cho cả mobile và desktop.
 * - Khi khách đang bắt buộc đổi mật khẩu tạm (AC-1.1.2-06.2): chặn toàn bộ màn khác, đưa về /force-change-password.
 */
export function CustomerLayout() {
  const { token } = theme.useToken();
  const { customerUser } = useAuth();
  const location = useLocation();

  if (customerUser?.mustChangePassword && location.pathname !== '/force-change-password') {
    return <Navigate to="/force-change-password" replace />;
  }

  return (
    <Layout style={{ minHeight: '100vh', backgroundColor: token.colorBgLayout }}>
      <CustomerHeader />

      <Content
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 1200,
          margin: '0 auto',
          padding: `${token.paddingLG}px ${token.padding}px`,
        }}
      >
        <Outlet />
      </Content>

      <Footer
        style={{
          backgroundColor: token.colorBgContainer,
          borderTop: `1px solid ${token.colorBorder}`,
          padding: `${token.paddingLG}px ${token.padding}px`,
        }}
      >
        <Flex
          vertical
          gap={token.paddingSM}
          style={{ maxWidth: 1200, margin: '0 auto' }}
        >
          <Typography.Title
            level={4}
            style={{ margin: 0, color: token.colorPrimary, fontSize: token.fontSizeHeading4 }}
          >
            {MESSAGES.brand.name}
          </Typography.Title>

          <Flex wrap gap={token.paddingLG}>
            <Typography.Text>
              <strong>{MESSAGES.layout.customer.footerAddressLabel}</strong>{' '}
              {MESSAGES.brand.address}
            </Typography.Text>
            <Typography.Text>
              <strong>{MESSAGES.layout.customer.footerHoursLabel}</strong>{' '}
              {MESSAGES.brand.openingHours}
            </Typography.Text>
            <Typography.Text>
              <strong>{MESSAGES.layout.customer.footerPhoneLabel}</strong>{' '}
              {MESSAGES.brand.hotline}
            </Typography.Text>
            <Typography.Text>
              <strong>{MESSAGES.layout.customer.footerSocialLabel}</strong>{' '}
              <a
                href={MESSAGES.brand.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: token.colorPrimary }}
              >
                {MESSAGES.brand.facebookLabel}
              </a>
            </Typography.Text>
          </Flex>
        </Flex>
      </Footer>
    </Layout>
  );
}
