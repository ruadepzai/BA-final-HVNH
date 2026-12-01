import {
  Badge,
  Button,
  Drawer,
  Dropdown,
  Flex,
  Grid,
  Space,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  BellOutlined,
  DownOutlined,
  MenuOutlined,
  ShoppingCartOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ALL_COSTUME_CATEGORIES,
  COSTUME_CATEGORY_LABELS,
} from '@/constants/costumes';
import { MESSAGES } from '@/constants/messages';
import { useAuth } from '@/contexts/useAuth';
import type { CustomerCatalogMenuKey } from '@/services/customerCatalogService';

/**
 * Header khách dùng chung theo docs/01_design-system.md & Wireframe 4.1.1 / 4.1.9:
 * - Menu "Danh sách mẫu" thả xuống 7 mục: Tất cả trang phục, 5 loại trang phục, vạch ngăn, Phụ kiện.
 * - Chưa đăng nhập: Đăng nhập, Đăng ký (ẩn Giỏ thuê, Chuông, Đơn của tôi).
 * - Đã đăng nhập: "Giỏ thuê · N" (ẩn số khi rỗng), Chuông thông báo, "Đơn của tôi", tên khách hàng.
 * - Responsive cho cả mobile và desktop.
 */
export function CustomerHeader() {
  const { token } = theme.useToken();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const navigate = useNavigate();
  const location = useLocation();
  const {
    customerUser,
    logoutCustomer,
    cartLineCount,
    unreadCustomerNotificationCount,
  } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateToCategory = (categoryKey: CustomerCatalogMenuKey) => {
    setMobileMenuOpen(false);
    if (categoryKey === 'ALL_CLOTHING') {
      navigate('/');
    } else {
      navigate(`/?category=${categoryKey}`);
    }
  };

  // Wireframe 4.1.1 mục 1: 7 mục = Tất cả trang phục + 5 loại + vạch ngăn + Phụ kiện
  const catalogMenuItems: MenuProps['items'] = [
    {
      key: 'ALL_CLOTHING',
      label: MESSAGES.customerPortal.allClothingLabel,
      onClick: () => navigateToCategory('ALL_CLOTHING'),
    },
    ...ALL_COSTUME_CATEGORIES.map((cat) => ({
      key: cat,
      label: COSTUME_CATEGORY_LABELS[cat],
      onClick: () => navigateToCategory(cat),
    })),
    { type: 'divider' as const },
    {
      key: 'ACCESSORY',
      label: MESSAGES.customerPortal.accessoryLabel,
      onClick: () => navigateToCategory('ACCESSORY'),
    },
  ];

  const customerDropdownItems: MenuProps['items'] = [
    {
      key: 'profile',
      label: MESSAGES.layout.customer.profile,
      onClick: () => navigate('/profile'),
    },
    {
      key: 'my-orders',
      label: MESSAGES.layout.customer.myOrders,
      onClick: () => navigate('/my-orders'),
    },
    { type: 'divider' },
    {
      key: 'logout',
      label: MESSAGES.layout.customer.logout,
      onClick: () => {
        logoutCustomer();
        navigate('/');
      },
    },
  ];

  const isCatalogActive =
    location.pathname === '/' || location.pathname.startsWith('/costumes/');
  const isCartActive =
    location.pathname === '/cart' || location.pathname === '/checkout';
  const isMyOrdersActive = location.pathname.startsWith('/my-orders');
  const isNotificationsActive = location.pathname.startsWith('/notifications');

  // Wireframe 4.1.9 mục 5: giỏ có >= 1 dòng hiện "Giỏ thuê · N", giỏ rỗng chỉ hiện "Giỏ thuê"
  const cartButtonLabel =
    cartLineCount > 0
      ? `${MESSAGES.layout.customer.cart} · ${cartLineCount}`
      : MESSAGES.layout.customer.cart;

  return (
    <header
      className="no-print"
      style={{
        backgroundColor: token.colorBgContainer,
        borderBottom: `1px solid ${token.colorBorder}`,
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <Flex
        align="center"
        justify="space-between"
        gap={token.padding}
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          padding: `${token.paddingSM}px ${token.padding}px`,
          minHeight: 64,
        }}
      >
        <Flex align="center" gap={token.paddingLG}>
          <Link
            to="/"
            style={{
              textDecoration: 'none',
              color: token.colorPrimary,
              fontWeight: 700,
              fontSize: token.fontSizeHeading4,
              whiteSpace: 'nowrap',
            }}
          >
            {MESSAGES.brand.name}
          </Link>

          {!isMobile && (
            <Dropdown menu={{ items: catalogMenuItems }} trigger={['hover', 'click']}>
              <Button
                type="text"
                onClick={() => navigateToCategory('ALL_CLOTHING')}
                style={{
                  fontWeight: isCatalogActive ? 600 : 500,
                  color: isCatalogActive ? token.colorPrimary : token.colorText,
                  backgroundColor: isCatalogActive ? token.colorPrimaryBg : 'transparent',
                }}
              >
                <Space size={4}>
                  <span>{MESSAGES.customerPortal.menuCatalog}</span>
                  <DownOutlined style={{ fontSize: 11 }} />
                </Space>
              </Button>
            </Dropdown>
          )}
        </Flex>

        {!isMobile ? (
          <Space size={token.paddingSM}>
            {customerUser ? (
              <>
                <Button
                  type="text"
                  icon={<ShoppingCartOutlined style={{ fontSize: 17 }} />}
                  onClick={() => navigate('/cart')}
                  style={{
                    fontWeight: isCartActive ? 600 : 500,
                    color: isCartActive ? token.colorPrimary : token.colorText,
                    backgroundColor: isCartActive ? token.colorPrimaryBg : 'transparent',
                  }}
                >
                  {cartButtonLabel}
                </Button>

                <Button
                  type="text"
                  onClick={() => navigate('/my-orders')}
                  style={{
                    fontWeight: isMyOrdersActive ? 600 : 500,
                    color: isMyOrdersActive ? token.colorPrimary : token.colorText,
                    backgroundColor: isMyOrdersActive ? token.colorPrimaryBg : 'transparent',
                  }}
                >
                  {MESSAGES.layout.customer.myOrders}
                </Button>

                <Tooltip title={MESSAGES.layout.customer.notifications}>
                  <Badge
                    count={unreadCustomerNotificationCount}
                    overflowCount={99}
                    size="small"
                    offset={[-4, 6]}
                  >
                    <Button
                      type="text"
                      icon={<BellOutlined style={{ fontSize: 20 }} />}
                      onClick={() => navigate('/notifications')}
                      aria-label={MESSAGES.layout.customer.notifications}
                      style={{
                        width: 38,
                        height: 38,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isNotificationsActive ? token.colorPrimary : token.colorText,
                        backgroundColor: isNotificationsActive
                          ? token.colorPrimaryBg
                          : 'transparent',
                      }}
                    />
                  </Badge>
                </Tooltip>

                <Dropdown menu={{ items: customerDropdownItems }} trigger={['click']}>
                  <Button type="default" icon={<UserOutlined />}>
                    {customerUser.fullName}
                  </Button>
                </Dropdown>
              </>
            ) : (
              <>
                <Button type="default" onClick={() => navigate('/login')}>
                  {MESSAGES.layout.customer.login}
                </Button>
                <Button type="primary" onClick={() => navigate('/register')}>
                  {MESSAGES.layout.customer.register}
                </Button>
              </>
            )}

            <Button type="link" onClick={() => navigate('/admin/login')}>
              {MESSAGES.layout.customer.staffPortal}
            </Button>
          </Space>
        ) : (
          <Button
            type="default"
            icon={<MenuOutlined />}
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Mở menu"
          />
        )}
      </Flex>

      <Drawer
        title={MESSAGES.brand.name}
        placement="right"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={290}
      >
        <Flex vertical gap={token.paddingSM}>
          <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
            {MESSAGES.customerPortal.menuCatalog}
          </Typography.Text>
          <Button block onClick={() => navigateToCategory('ALL_CLOTHING')}>
            {MESSAGES.customerPortal.allClothingLabel}
          </Button>
          {ALL_COSTUME_CATEGORIES.map((cat) => (
            <Button key={cat} block type="text" onClick={() => navigateToCategory(cat)}>
              {COSTUME_CATEGORY_LABELS[cat]}
            </Button>
          ))}
          <Button block type="text" onClick={() => navigateToCategory('ACCESSORY')}>
            {MESSAGES.customerPortal.accessoryLabel}
          </Button>

          {customerUser ? (
            <>
              <Typography.Text strong style={{ marginTop: token.paddingSM }}>
                {customerUser.fullName}
              </Typography.Text>
              <Button
                block
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/cart');
                }}
              >
                {cartButtonLabel}
              </Button>
              <Button
                block
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/my-orders');
                }}
              >
                {MESSAGES.layout.customer.myOrders}
              </Button>
              <Button
                block
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/notifications');
                }}
              >
                {MESSAGES.layout.customer.notifications}
              </Button>
              <Button
                block
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/profile');
                }}
              >
                {MESSAGES.layout.customer.profile}
              </Button>
              <Button
                block
                danger
                onClick={() => {
                  logoutCustomer();
                  setMobileMenuOpen(false);
                  navigate('/');
                }}
              >
                {MESSAGES.layout.customer.logout}
              </Button>
            </>
          ) : (
            <>
              <Button
                block
                type="default"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
              >
                {MESSAGES.layout.customer.login}
              </Button>
              <Button
                block
                type="primary"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/register');
                }}
              >
                {MESSAGES.layout.customer.register}
              </Button>
            </>
          )}

          <Button
            block
            type="link"
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('/admin/login');
            }}
          >
            {MESSAGES.layout.customer.staffPortal}
          </Button>
        </Flex>
      </Drawer>
    </header>
  );
}
