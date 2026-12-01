import {
  Badge,
  Button,
  Dropdown,
  Flex,
  Layout,
  Menu,
  Space,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { MenuProps } from 'antd';
import {
  AuditOutlined,
  BellOutlined,
  DownOutlined,
  KeyOutlined,
  LogoutOutlined,
  ShoppingOutlined,
  SkinOutlined,
  SolutionOutlined,
  TeamOutlined,
  ToolOutlined,
  UserOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { getRoleDisplayLabel } from '@/constants/departments';
import { MESSAGES } from '@/constants/messages';
import { INTERNAL_MENU_GROUPS } from '@/constants/permissions';
import { useAuth } from '@/contexts/useAuth';

const { Header, Sider, Content } = Layout;

const MENU_ICONS: Record<string, ReactNode> = {
  '/admin/orders': <ShoppingOutlined />,
  '/admin/costumes': <SkinOutlined />,
  '/admin/care': <ToolOutlined />,
  '/admin/customers': <SolutionOutlined />,
  '/admin/reconciliation': <WalletOutlined />,
  '/admin/staff': <TeamOutlined />,
  '/admin/audit-logs': <AuditOutlined />,
};

/**
 * Layout nội bộ theo đúng docs/01_design-system.md:
 * - Header: tên tiệm, chuông kèm số thông báo, tên người dùng có dropdown (Hồ sơ cá nhân, Đổi mật khẩu, Đăng xuất). KHÔNG ghi vai trò ở header.
 * - Menu trái (luôn hiển thị đầy đủ, không thu gọn):
 *   + Đầu menu: "Vai trò: <tên vai trò>" (bỏ dòng phụ "Chức năng theo quyền")
 *   + Chỉ hiển thị nhóm/mục mà vai trò hiện tại có quyền theo ma trận phân quyền
 *   + Mục đang mở: màu #315C91, nền #EAF0F7 (cấu hình trong themeConfig.ts)
 */
export function InternalLayout() {
  const { token } = theme.useToken();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    staffUser,
    hasStaffPermission,
    logoutStaff,
    refreshStaffSession,
    unreadInternalNotificationCount,
  } = useAuth();

  // Kiểm tra trạng thái khóa & quyền mới nhất mỗi lần chuyển trang (AC 1.2.2 mục 4.2, AC 1.2.3 mục 4.3, AC 2.1.1 mục 7-8)
  useEffect(() => {
    refreshStaffSession();
  }, [location.pathname, refreshStaffSession]);

  const menuItems = useMemo<MenuProps['items']>(() => {
    if (!staffUser) return [];

    return INTERNAL_MENU_GROUPS.map((group) => {
      const allowedItems = group.items.filter((item) =>
        hasStaffPermission(item.requiredPermission),
      );
      if (allowedItems.length === 0) return null;

      return {
        type: 'group' as const,
        key: group.key,
        label: (
          <Typography.Text
            type="secondary"
            style={{
              fontSize: token.fontSizeSM,
              fontWeight: 600,
              letterSpacing: '0.04em',
            }}
          >
            {group.label}
          </Typography.Text>
        ),
        children: allowedItems.map((item) => ({
          key: item.key,
          icon: MENU_ICONS[item.key],
          label: item.label,
        })),
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [staffUser, hasStaffPermission, token.fontSizeSM]);

  // TODO(open-question): Bổ sung lối vào "Đổi mật khẩu" trong dropdown Header cùng "Hồ sơ cá nhân" và "Đăng xuất" (docs/OPEN_QUESTIONS.md mục 3).
  const userDropdownItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: MESSAGES.layout.internal.menuProfile,
      onClick: () => navigate('/admin/profile'),
    },
    {
      key: 'change-password',
      icon: <KeyOutlined />,
      label: MESSAGES.layout.internal.menuChangePassword,
      onClick: () => navigate('/admin/change-password'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: MESSAGES.layout.internal.menuLogout,
      onClick: () => {
        logoutStaff();
        navigate('/admin/login', { replace: true });
      },
    },
  ];

  const selectedKeys = useMemo(() => {
    const match = INTERNAL_MENU_GROUPS.flatMap((g) => g.items).find((item) =>
      location.pathname.startsWith(item.path),
    );
    return match ? [match.key] : [];
  }, [location.pathname]);

  if (!staffUser) return null;

  const roleLabel = getRoleDisplayLabel(staffUser.department, staffUser.role);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          height: 60,
          lineHeight: 'normal',
          padding: `0 ${token.paddingLG}px`,
          backgroundColor: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}
      >
        <Flex align="center" gap={token.padding}>
          <Typography.Title
            level={4}
            style={{
              margin: 0,
              color: token.colorPrimary,
              cursor: 'pointer',
              fontWeight: 700,
            }}
            onClick={() => navigate('/admin/orders')}
          >
            {MESSAGES.brand.name}
          </Typography.Title>
        </Flex>

        <Space size={token.padding}>
          <Button type="link" size="small" onClick={() => navigate('/')}>
            {MESSAGES.layout.internal.goToCustomerPortal}
          </Button>

          <Tooltip title={MESSAGES.layout.internal.notificationsTooltip}>
            <Badge
              count={unreadInternalNotificationCount}
              overflowCount={99}
              size="small"
              offset={[-4, 6]}
            >
              <Button
                type="text"
                icon={<BellOutlined style={{ fontSize: 20 }} />}
                onClick={() => navigate('/admin/notifications')}
                aria-label={MESSAGES.layout.internal.notificationsTooltip}
                style={{
                  width: 38,
                  height: 38,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: location.pathname.startsWith('/admin/notifications')
                    ? token.colorPrimary
                    : token.colorText,
                  backgroundColor: location.pathname.startsWith('/admin/notifications')
                    ? token.colorPrimaryBg
                    : 'transparent',
                }}
              />
            </Badge>
          </Tooltip>

          <Dropdown menu={{ items: userDropdownItems }} trigger={['click']}>
            <Button type="text" style={{ height: 'auto', padding: '4px 8px' }}>
              <Space size={6}>
                <UserOutlined />
                {/* Không ghi vai trò ở Header theo docs/01_design-system.md */}
                <Typography.Text strong>{staffUser.fullName}</Typography.Text>
                <DownOutlined style={{ fontSize: 12 }} />
              </Space>
            </Button>
          </Dropdown>
        </Space>
      </Header>

      <Layout>
        <Sider
          width={256}
          collapsible={false}
          style={{
            backgroundColor: token.colorBgContainer,
            borderRight: `1px solid ${token.colorBorder}`,
            paddingTop: token.padding,
          }}
        >
          <div
            style={{
              padding: `0 ${token.padding}px ${token.padding}px`,
              marginBottom: token.paddingSM,
              borderBottom: `1px solid ${token.colorBorder}`,
            }}
          >
            <Typography.Text strong style={{ color: token.colorPrimary, display: 'block' }}>
              {MESSAGES.layout.internal.rolePrefix} {roleLabel}
            </Typography.Text>
          </div>

          <Menu
            mode="inline"
            selectedKeys={selectedKeys}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            style={{ borderInlineEnd: 'none', paddingInline: token.paddingSM }}
          />
        </Sider>

        <Content
          style={{
            padding: token.paddingLG,
            backgroundColor: token.colorBgLayout,
            minHeight: 'calc(100vh - 60px)',
          }}
        >
          <div style={{ maxWidth: 1280, margin: '0 auto' }}>
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}
